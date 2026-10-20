import { useEffect, useMemo, useState } from 'react';
import {
    Table,
    Input,
    Button,
    Space,
    Avatar,
    Typography,
    Drawer,
    Descriptions,
    Spin,
    Select,
    Modal,
    message,
    Tabs,
    Segmented,
    Tooltip,
    DatePicker,
    Alert,
} from 'antd';
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table';
import {
    SearchOutlined,
    UserOutlined,
    EyeOutlined,
    FilterOutlined,
    ExclamationCircleOutlined,
} from '@ant-design/icons';
import {
    getWallets,
    getWalletTransactions,
    getWalletStats,
    getPendingWithdrawalQueue,
    approveWalletWithdrawal,
    rejectWalletWithdrawal,
    approveWalletWithdrawalsBatch,
    rejectWalletWithdrawalsBatch,
    type WalletInfo,
    type WalletTransaction,
    type WalletStats,
    type PaginationInfo,
    type PendingWithdrawalQueueItem,
    type PendingWithdrawalQueueSummary,
} from './shared/admin-api';
import { useTranslation } from 'react-i18next';
import dayjs, { type Dayjs } from 'dayjs';
import { PageHeader } from './shared/PageHeader';
import { StatusPill } from './shared/StatusPill';
import { KpiStrip } from './shared/KpiStrip';

const { Text } = Typography;
const { Option } = Select;
const { RangePicker } = DatePicker;

const TX_TYPE_MAP: Record<string, { color: string }> = {
    DEPOSIT: { color: 'success' },
    WITHDRAW: { color: 'default' },
    TRANSFER: { color: 'default' },
    PREORDER: { color: 'default' },
    REFUND: { color: 'default' },
    PAYMENT: { color: 'default' },
};

const TX_STATUS_MAP: Record<string, { color: string }> = {
    PENDING: { color: 'warning' },
    SUCCESS: { color: 'success' },
    FAILED: { color: 'error' },
    CANCELLED: { color: 'default' },
};

export function AdminWalletsPage() {
    const { t, i18n } = useTranslation();
    const [activeTab, setActiveTab] = useState('queue');

    // Queue-first states
    const [queueItems, setQueueItems] = useState<PendingWithdrawalQueueItem[]>([]);
    const [queueSummary, setQueueSummary] = useState<PendingWithdrawalQueueSummary>({
        pendingCount: 0,
        pendingAmount: 0,
        avgWaitingHours: 0,
        overdueCount: 0,
        slaHours: 12,
        priorityAmountThreshold: 3000000,
    });
    const [queuePagination, setQueuePagination] = useState<PaginationInfo>({
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 0,
    });
    const [queueLoading, setQueueLoading] = useState(true);
    const [queueSearch, setQueueSearch] = useState('');
    const [queueAppliedSearch, setQueueAppliedSearch] = useState('');
    const [queueSort, setQueueSort] = useState<'createdAt_desc' | 'createdAt_asc' | 'amount_desc' | 'amount_asc'>('createdAt_desc');
    const [queueDateRange, setQueueDateRange] = useState<[Dayjs | null, Dayjs | null] | null>(null);
    const [queueQuickFilter, setQueueQuickFilter] = useState<'ALL' | 'LT24' | 'GT24' | 'AMOUNT_HIGH'>('ALL');
    const [selectedQueueIds, setSelectedQueueIds] = useState<string[]>([]);

    // Rejection states
    const [rejectModalOpen, setRejectModalOpen] = useState(false);
    const [rejectReason, setRejectReason] = useState('');
    const [selectedRejectTemplate, setSelectedRejectTemplate] = useState<string | undefined>();
    const [rejectTargetIds, setRejectTargetIds] = useState<string[]>([]);
    const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

    // Overview + explorer states
    const [wallets, setWallets] = useState<WalletInfo[]>([]);
    const [stats, setStats] = useState<WalletStats | null>(null);
    const [pagination, setPagination] = useState<PaginationInfo>({
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0,
    });
    const [loading, setLoading] = useState(true);

    // Wallet explorer filters
    const [search, setSearch] = useState('');
    const [appliedSearch, setAppliedSearch] = useState('');

    // Transaction drawer
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [txLoading, setTxLoading] = useState(false);
    const [selectedWallet, setSelectedWallet] = useState<{
        id: string;
        balance: string;
        user: { id: string; fullName: string; email: string; role: string };
    } | null>(null);
    const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
    const [txPagination, setTxPagination] = useState<PaginationInfo>({
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 0,
    });
    const [txTypeFilter, setTxTypeFilter] = useState<string | undefined>();
    const [txStatusFilter, setTxStatusFilter] = useState<string | undefined>();
    const [selectedRejectTx, setSelectedRejectTx] = useState<WalletTransaction | null>(null);

    const rejectTemplates = useMemo(
        () => [
            t('admin.wallets.rejectTemplates.bankInfoInvalid'),
            t('admin.wallets.rejectTemplates.identityMismatch'),
            t('admin.wallets.rejectTemplates.riskDetected'),
            t('admin.wallets.rejectTemplates.duplicateRequest'),
            t('admin.wallets.rejectTemplates.contactSupport'),
        ],
        [t]
    );

    useEffect(() => {
        getWalletStats().then(setStats);
    }, []);

    useEffect(() => {
        loadPendingQueue(1);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [queueAppliedSearch, queueSort, queueQuickFilter, queueDateRange]);

    // Load wallets
    useEffect(() => {
        let cancelled = false;
        const fetchData = async () => {
            setLoading(true);
            const result = await getWallets({
                page: 1,
                limit: 10,
                search: appliedSearch || undefined,
            });
            if (!cancelled) {
                setWallets(result.data);
                setPagination(result.pagination);
                setLoading(false);
            }
        };
        fetchData();
        return () => { cancelled = true; };
    }, [appliedSearch]);

    const loadWallets = async (page = 1) => {
        setLoading(true);
        const result = await getWallets({
            page,
            limit: 10,
            search: appliedSearch || undefined,
        });
        setWallets(result.data);
        setPagination(result.pagination);
        setLoading(false);
    };

    const handleSearch = () => {
        setAppliedSearch(search);
    };

    const handleQueueSearch = () => {
        setQueueAppliedSearch(queueSearch.trim());
    };

    const loadPendingQueue = async (page = 1) => {
        setQueueLoading(true);
        const [sortBy, order] = queueSort.split('_') as ['createdAt' | 'amount', 'asc' | 'desc'];

        let createdAfter: string | undefined;
        let createdBefore: string | undefined;
        let minAmount: number | undefined;

        if (queueQuickFilter === 'LT24') {
            createdAfter = dayjs().subtract(24, 'hour').toISOString();
        }
        if (queueQuickFilter === 'GT24') {
            createdBefore = dayjs().subtract(24, 'hour').toISOString();
        }
        if (queueQuickFilter === 'AMOUNT_HIGH') {
            minAmount = queueSummary.priorityAmountThreshold || 3000000;
        }
        if (queueDateRange?.[0] && queueDateRange?.[1]) {
            createdAfter = queueDateRange[0].startOf('day').toISOString();
            createdBefore = queueDateRange[1].endOf('day').toISOString();
        }

        const result = await getPendingWithdrawalQueue({
            page,
            limit: queuePagination.limit || 20,
            search: queueAppliedSearch || undefined,
            sortBy,
            order,
            minAmount,
            createdAfter,
            createdBefore,
        });

        setQueueItems(result.data);
        setQueueSummary(result.summary);
        setQueuePagination(result.pagination);
        setQueueLoading(false);
    };

    const handleTableChange = (pag: TablePaginationConfig) => {
        loadWallets(pag.current || 1);
    };

    const handleQueueTableChange = (pag: TablePaginationConfig) => {
        loadPendingQueue(pag.current || 1);
    };

    const openTransactions = async (wallet: WalletInfo) => {
        setDrawerOpen(true);
        setTxLoading(true);
        setTxTypeFilter(undefined);
        setTxStatusFilter(undefined);

        const result = await getWalletTransactions(wallet.id);
        setSelectedWallet(result.wallet);
        setTransactions(result.transactions);
        setTxPagination(result.pagination);
        setTxLoading(false);
    };

    const loadTransactions = async (page = 1) => {
        if (!selectedWallet) return;
        setTxLoading(true);
        const result = await getWalletTransactions(selectedWallet.id, {
            page,
            limit: 20,
            type: txTypeFilter,
            status: txStatusFilter,
        });
        setSelectedWallet(result.wallet);
        setTransactions(result.transactions);
        setTxPagination(result.pagination);
        setTxLoading(false);
    };

    const refreshWalletData = async () => {
        await Promise.all([
            loadTransactions(txPagination.page || 1),
            loadWallets(pagination.page || 1),
            loadPendingQueue(queuePagination.page || 1),
        ]);
        const latestStats = await getWalletStats();
        setStats(latestStats);
    };

    const handleApproveWithdrawal = async (txId: string) => {
        setActionLoadingId(txId);
        const result = await approveWalletWithdrawal(txId);
        if (result.success) {
            message.success(result.message);
            await refreshWalletData();
            setSelectedQueueIds((prev) => prev.filter((id) => id !== txId));
        } else {
            message.error(result.message);
        }
        setActionLoadingId(null);
    };

    const handleBatchApprove = async () => {
        if (selectedQueueIds.length === 0) return;
        setActionLoadingId('batch-approve');
        const result = await approveWalletWithdrawalsBatch(selectedQueueIds);
        if (result.success) {
            message.success(result.message);
            setSelectedQueueIds([]);
            await refreshWalletData();
            if (result.failed.length > 0) {
                message.warning(t('admin.wallets.queue.messages.partialFailed', { count: result.failed.length }));
            }
        } else {
            message.error(result.message);
        }
        setActionLoadingId(null);
    };

    const openRejectModalForIds = (ids: string[]) => {
        setRejectTargetIds(ids);
        setSelectedRejectTx(null);
        setRejectReason('');
        setSelectedRejectTemplate(undefined);
        setRejectModalOpen(true);
    };

    const openRejectModal = (tx: WalletTransaction) => {
        setSelectedRejectTx(tx);
        openRejectModalForIds([tx.id]);
    };

    const handleRejectWithdrawal = async () => {
        const reason = rejectReason.trim();
        if (rejectTargetIds.length === 0) return;
        setActionLoadingId(rejectTargetIds.length > 1 ? 'batch-reject' : rejectTargetIds[0]);

        const result = rejectTargetIds.length > 1
            ? await rejectWalletWithdrawalsBatch(rejectTargetIds, reason)
            : await rejectWalletWithdrawal(rejectTargetIds[0], reason);

        if (result.success) {
            message.success(result.message);
            setRejectModalOpen(false);
            setSelectedRejectTx(null);
            setRejectReason('');
            setSelectedRejectTemplate(undefined);
            setSelectedQueueIds((prev) => prev.filter((id) => !rejectTargetIds.includes(id)));
            setRejectTargetIds([]);
            await refreshWalletData();
            const failed =
                'failed' in result && Array.isArray((result as { failed?: unknown }).failed)
                    ? (result as { failed: unknown[] }).failed
                    : [];
            if (failed.length > 0) {
                message.warning(t('admin.wallets.queue.messages.partialFailed', { count: failed.length }));
            }
        } else {
            message.error(result.message);
        }
        setActionLoadingId(null);
    };

    const applyPendingWithdrawPreset = () => {
        setTxTypeFilter('WITHDRAW');
        setTxStatusFilter('PENDING');
    };

    const clearTransactionFilters = () => {
        setTxTypeFilter(undefined);
        setTxStatusFilter(undefined);
    };

    const handleQuickViewPendingWithdrawals = () => {
        setActiveTab('queue');
    };

    // Reload transactions when filters change
    useEffect(() => {
        if (drawerOpen && selectedWallet) {
            loadTransactions(1);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [txTypeFilter, txStatusFilter]);

    const formatMoney = (value: string | number | null | undefined) => {
        const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN';
        return new Intl.NumberFormat(locale, {
            style: 'currency',
            currency: 'VND',
            maximumFractionDigits: 0,
        }).format(Number(value || 0));
    };

    const formatDate = (dateStr: string | null | undefined) => {
        if (!dateStr) return '-';
        const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN';
        return new Date(dateStr).toLocaleDateString(locale, {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    const formatAge = (waitingHours: number) => {
        if (waitingHours < 1) return t('admin.wallets.queue.age.lessThanHour');
        if (waitingHours < 24) return t('admin.wallets.queue.age.hours', { value: waitingHours.toFixed(1) });
        return t('admin.wallets.queue.age.days', { value: (waitingHours / 24).toFixed(1) });
    };

    const walletColumns: ColumnsType<WalletInfo> = [
        {
            title: t('admin.wallets.table.user'),
            key: 'user',
            render: (_, record) => (
                <Space>
                    <Avatar
                        size={32}
                        src={record.user.avatarUrl}
                        icon={!record.user.avatarUrl && <UserOutlined />}
                    />
                    <div className="min-w-0">
                        <div className="truncate font-medium text-foreground">{record.user.fullName}</div>
                        <div className="truncate text-xs text-muted-foreground">{record.user.email}</div>
                    </div>
                </Space>
            ),
        },
        {
            title: t('admin.wallets.table.role'),
            key: 'role',
            render: (_, record) => (
                <span className="text-sm text-foreground">{record.user.role}</span>
            ),
            width: 120,
        },
        {
            title: t('admin.wallets.table.balance'),
            key: 'balance',
            align: 'right',
            render: (_, record) => (
                <span className="whitespace-nowrap font-medium tabular-nums text-foreground">
                    {formatMoney(record.balance)}
                </span>
            ),
            sorter: (a, b) => Number(a.balance) - Number(b.balance),
        },
        {
            title: t('admin.wallets.table.createdAt'),
            key: 'createdAt',
            align: 'right',
            render: (_, record) => <span className="whitespace-nowrap tabular-nums">{formatDate(record.createdAt)}</span>,
        },
        {
            title: '',
            key: 'actions',
            align: 'right',
            width: 80,
            render: (_, record) => (
                <Button
                    type="text"
                    size="small"
                    icon={<EyeOutlined />}
                    onClick={() => openTransactions(record)}
                    title={t('admin.wallets.actions.viewTransactions')}
                >
                    {t('admin.wallets.actions.transactions')}
                </Button>
            ),
        },
    ];

    const txColumns: ColumnsType<WalletTransaction> = [
        {
            title: t('admin.wallets.txTable.type'),
            dataIndex: 'transaction_type',
            key: 'type',
            width: 120,
            render: (type) => {
                const info = TX_TYPE_MAP[type];
                return info ? (
                    <StatusPill tone={info.color}>{t(`admin.wallets.txType.${type}`)}</StatusPill>
                ) : (
                    <StatusPill>{type}</StatusPill>
                );
            },
        },
        {
            title: t('admin.wallets.txTable.amount'),
            dataIndex: 'amount',
            key: 'amount',
            width: 150,
            align: 'right',
            ellipsis: true,
            render: (amount) => (
                <span className="whitespace-nowrap font-medium tabular-nums text-foreground">{formatMoney(amount)}</span>
            ),
            onCell: () => ({
                style: {
                    whiteSpace: 'nowrap',
                },
            }),
        },
        {
            title: t('admin.wallets.txTable.status'),
            dataIndex: 'status',
            key: 'status',
            width: 120,
            render: (status) => {
                const info = TX_STATUS_MAP[status];
                return info ? (
                    <StatusPill tone={info.color}>{t(`admin.wallets.txStatus.${status}`)}</StatusPill>
                ) : (
                    <StatusPill>{status}</StatusPill>
                );
            },
        },
        {
            title: t('admin.wallets.txTable.description'),
            dataIndex: 'description',
            key: 'description',
            width: 240,
            render: (desc) => (
                <span className="whitespace-nowrap">{desc || '-'}</span>
            ),
            ellipsis: true,
            onCell: () => ({
                style: {
                    whiteSpace: 'nowrap',
                },
            }),
        },
        {
            title: t('admin.wallets.txTable.time'),
            dataIndex: 'createdAt',
            key: 'createdAt',
            width: 160,
            align: 'right',
            render: (date) => <span className="whitespace-nowrap tabular-nums">{formatDate(date)}</span>,
        },
        {
            title: t('admin.wallets.txTable.actions'),
            key: 'actions',
            width: 220,
            align: 'right',
            render: (_, record) => {
                const isPendingWithdraw =
                    record.transaction_type === 'WITHDRAW' && record.status === 'PENDING';

                if (!isPendingWithdraw) {
                    return <span className="text-muted-foreground">-</span>;
                }

                return (
                    <Space size={4}>
                        <Button
                            size="small"
                            loading={actionLoadingId === record.id}
                            onClick={() => handleApproveWithdrawal(record.id)}
                        >
                            {t('admin.wallets.actions.approve')}
                        </Button>
                        <Button
                            danger
                            type="text"
                            size="small"
                            loading={actionLoadingId === record.id}
                            onClick={() => openRejectModal(record)}
                        >
                            {t('admin.wallets.actions.reject')}
                        </Button>
                    </Space>
                );
            },
        },
    ];

    const queueColumns: ColumnsType<PendingWithdrawalQueueItem> = [
        {
            title: t('admin.wallets.queue.table.user'),
            key: 'user',
            render: (_, record) => (
                <Space>
                    <Avatar size={32} src={record.user.avatarUrl} icon={!record.user.avatarUrl && <UserOutlined />} />
                    <div className="min-w-0">
                        <div className="truncate font-medium text-foreground">{record.user.fullName}</div>
                        <div className="truncate text-xs text-muted-foreground">{record.user.email}</div>
                    </div>
                </Space>
            ),
        },
        {
            title: t('admin.wallets.queue.table.amount'),
            dataIndex: 'amount',
            key: 'amount',
            width: 160,
            align: 'right',
            render: (amount: string) => (
                <span className="whitespace-nowrap font-medium tabular-nums text-foreground">
                    {formatMoney(amount)}
                </span>
            ),
        },
        {
            title: t('admin.wallets.queue.table.status'),
            key: 'status',
            width: 140,
            render: (_, record) => (
                <StatusPill tone={record.isOverdue ? 'error' : 'warning'}>
                    {record.isOverdue
                        ? t('admin.wallets.queue.status.overdue')
                        : t('admin.wallets.queue.status.pending')}
                </StatusPill>
            ),
        },
        {
            title: t('admin.wallets.queue.table.waitingAge'),
            dataIndex: 'waitingHours',
            key: 'waitingHours',
            width: 140,
            align: 'right',
            render: (hours: number, record) => (
                <span className={`whitespace-nowrap tabular-nums ${record.isOverdue ? 'text-red-700' : 'text-foreground'}`}>
                    {formatAge(hours)}
                </span>
            ),
        },
        {
            title: t('admin.wallets.queue.table.priority'),
            key: 'priority',
            width: 130,
            render: (_, record) => (
                <StatusPill tone={record.priority === 'HIGH' ? 'error' : 'default'}>
                    {t(`admin.wallets.queue.priority.${record.priority}`)}
                </StatusPill>
            ),
        },
        {
            title: t('admin.wallets.queue.table.description'),
            key: 'description',
            width: 70,
            render: (_, record) => (
                record.description ? (
                    <Tooltip title={record.description}>
                        <ExclamationCircleOutlined className="text-muted-foreground" />
                    </Tooltip>
                ) : <span className="text-muted-foreground">-</span>
            ),
        },
        {
            title: t('admin.wallets.queue.table.actions'),
            key: 'actions',
            width: 180,
            align: 'right',
            render: (_, record) => (
                <Space size={4}>
                    <Button
                        size="small"
                        loading={actionLoadingId === record.id}
                        onClick={() => handleApproveWithdrawal(record.id)}
                    >
                        {t('admin.wallets.actions.approve')}
                    </Button>
                    <Button
                        danger
                        type="text"
                        size="small"
                        loading={actionLoadingId === record.id}
                        onClick={() => openRejectModalForIds([record.id])}
                    >
                        {t('admin.wallets.actions.reject')}
                    </Button>
                </Space>
            ),
        },
    ];

    const queueRowSelection = {
        selectedRowKeys: selectedQueueIds,
        onChange: (keys: React.Key[]) => setSelectedQueueIds(keys.map(String)),
    };

    const queueTab = (
        <Space orientation="vertical" size={16} style={{ width: '100%' }}>
            <Alert
                type="info"
                showIcon
                title={t('admin.wallets.queue.notice')}
            />

            <KpiStrip
                items={[
                    { label: t('admin.wallets.queue.kpis.pendingCount'), value: queueSummary.pendingCount },
                    { label: t('admin.wallets.queue.kpis.pendingAmount'), value: formatMoney(queueSummary.pendingAmount) },
                    { label: t('admin.wallets.queue.kpis.avgWaiting'), value: formatAge(queueSummary.avgWaitingHours) },
                    {
                        label: t('admin.wallets.queue.kpis.overdueCount', { sla: queueSummary.slaHours }),
                        value: (
                            <span className={queueSummary.overdueCount > 0 ? 'text-red-700' : undefined}>
                                {queueSummary.overdueCount}
                            </span>
                        ),
                    },
                ]}
            />

            <div className="space-y-2.5">
                <Segmented
                    value={queueQuickFilter}
                    onChange={(val) => setQueueQuickFilter(val as typeof queueQuickFilter)}
                    options={[
                        { value: 'ALL', label: t('admin.wallets.queue.quickFilters.all') },
                        { value: 'LT24', label: t('admin.wallets.queue.quickFilters.lt24h') },
                        { value: 'GT24', label: t('admin.wallets.queue.quickFilters.gt24h') },
                        {
                            value: 'AMOUNT_HIGH',
                            label: t('admin.wallets.queue.quickFilters.amountOver', {
                                amount: formatMoney(queueSummary.priorityAmountThreshold),
                            }),
                        },
                    ]}
                />

                <Space wrap>
                    <Input
                        prefix={<SearchOutlined />}
                        placeholder={t('admin.wallets.queue.searchPlaceholder')}
                        value={queueSearch}
                        onChange={(e) => setQueueSearch(e.target.value)}
                        onPressEnter={handleQueueSearch}
                        className="w-[280px] max-w-full"
                        allowClear
                    />
                    <Button onClick={handleQueueSearch}>
                        {t('admin.wallets.queue.searchButton')}
                    </Button>
                    <Select
                        value={queueSort}
                        onChange={setQueueSort}
                        style={{ width: 240 }}
                        suffixIcon={<FilterOutlined />}
                    >
                        <Option value="createdAt_desc">{t('admin.wallets.queue.sort.newest')}</Option>
                        <Option value="createdAt_asc">{t('admin.wallets.queue.sort.oldest')}</Option>
                        <Option value="amount_desc">{t('admin.wallets.queue.sort.amountDesc')}</Option>
                        <Option value="amount_asc">{t('admin.wallets.queue.sort.amountAsc')}</Option>
                    </Select>
                    <RangePicker
                        value={queueDateRange}
                        onChange={(range) => setQueueDateRange(range)}
                    />
                    <Button
                        onClick={() => {
                            setQueueSearch('');
                            setQueueAppliedSearch('');
                            setQueueDateRange(null);
                            setQueueQuickFilter('ALL');
                            setQueueSort('createdAt_desc');
                        }}
                    >
                        {t('admin.wallets.queue.resetFilters')}
                    </Button>
                </Space>
            </div>

            {selectedQueueIds.length > 0 && (
                <Alert
                    type="warning"
                    showIcon
                    title={t('admin.wallets.queue.selectedText', { count: selectedQueueIds.length })}
                    action={
                        <Space>
                            <Button
                                type="primary"
                                size="small"
                                loading={actionLoadingId === 'batch-approve'}
                                onClick={handleBatchApprove}
                            >
                                {t('admin.wallets.queue.batch.approve')}
                            </Button>
                            <Button
                                danger
                                size="small"
                                loading={actionLoadingId === 'batch-reject'}
                                onClick={() => openRejectModalForIds(selectedQueueIds)}
                            >
                                {t('admin.wallets.queue.batch.reject')}
                            </Button>
                        </Space>
                    }
                />
            )}

            <Table
                    rowSelection={queueRowSelection}
                    columns={queueColumns}
                    dataSource={queueItems}
                    rowKey="id"
                    loading={queueLoading}
                    pagination={{
                        current: queuePagination.page,
                        pageSize: queuePagination.limit,
                        total: queuePagination.total,
                        showSizeChanger: false,
                        showTotal: (total) => t('admin.wallets.queue.totalText', { total }),
                    }}
                    locale={{
                        emptyText: t('admin.wallets.queue.empty'),
                    }}
                    onChange={handleQueueTableChange}
                    scroll={{ x: 920 }}
                />
        </Space>
    );

    const overviewTab = (
        <Space orientation="vertical" size={16} style={{ width: '100%' }}>
            <KpiStrip
                items={[
                    { label: t('admin.wallets.queue.kpis.pendingCount'), value: queueSummary.pendingCount },
                    { label: t('admin.wallets.queue.kpis.pendingAmount'), value: formatMoney(queueSummary.pendingAmount) },
                    { label: t('admin.wallets.queue.kpis.avgWaiting'), value: formatAge(queueSummary.avgWaitingHours) },
                    {
                        label: t('admin.wallets.queue.kpis.overdueCount', { sla: queueSummary.slaHours }),
                        value: (
                            <span className={queueSummary.overdueCount > 0 ? 'text-red-700' : undefined}>
                                {queueSummary.overdueCount}
                            </span>
                        ),
                    },
                ]}
            />

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border p-4">
                <span className="text-sm text-foreground">{t('admin.wallets.overview.subtitle')}</span>
                <Button type="primary" onClick={handleQuickViewPendingWithdrawals}>
                    {t('admin.wallets.overview.goToQueue')}
                </Button>
            </div>

            {stats && (
                <KpiStrip
                    items={[
                        { label: t('admin.wallets.stats.totalWallets'), value: stats.totalWallets },
                        { label: t('admin.wallets.stats.totalBalance'), value: formatMoney(stats.totalBalance) },
                        { label: t('admin.wallets.stats.avgBalance'), value: formatMoney(stats.avgBalance) },
                        { label: t('admin.wallets.stats.maxBalance'), value: formatMoney(stats.maxBalance) },
                    ]}
                />
            )}
        </Space>
    );

    const explorerTab = (
        <Space orientation="vertical" size={16} style={{ width: '100%' }}>
            <Space wrap>
                <Input
                    placeholder={t('admin.wallets.searchPlaceholder')}
                    prefix={<SearchOutlined />}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onPressEnter={handleSearch}
                    className="w-[280px] max-w-full"
                    allowClear
                />
                <Button icon={<SearchOutlined />} onClick={handleSearch}>
                    {t('admin.wallets.searchButton')}
                </Button>
            </Space>

            <Table
                    columns={walletColumns}
                    dataSource={wallets}
                    rowKey="id"
                    loading={loading}
                    pagination={{
                        current: pagination.page,
                        pageSize: pagination.limit,
                        total: pagination.total,
                        showSizeChanger: false,
                        showTotal: (total) => t('admin.wallets.totalWalletsText', { total }),
                    }}
                    onChange={handleTableChange}
                    scroll={{ x: 'max-content' }}
                />
        </Space>
    );

    return (
        <div>
            <PageHeader title={t('admin.wallets.title')} />

            <Tabs
                activeKey={activeTab}
                onChange={setActiveTab}
                items={[
                    {
                        key: 'overview',
                        label: t('admin.wallets.tabs.overview'),
                        children: overviewTab,
                    },
                    {
                        key: 'queue',
                        label: (
                            <span className="inline-flex items-center gap-1.5">
                                {t('admin.wallets.tabs.withdrawalQueue')}
                                {queueSummary.pendingCount > 0 && (
                                    <StatusPill tone="warning">{queueSummary.pendingCount}</StatusPill>
                                )}
                            </span>
                        ),
                        children: queueTab,
                    },
                    {
                        key: 'explorer',
                        label: t('admin.wallets.tabs.walletExplorer'),
                        children: explorerTab,
                    },
                ]}
            />

            {/* Transaction Drawer */}
            <Drawer
                title={t('admin.wallets.drawer.title')}
                open={drawerOpen}
                onClose={() => { setDrawerOpen(false); setSelectedWallet(null); }}
                size="large"
            >
                {selectedWallet && (
                    <>
                        <Descriptions bordered size="small" column={2} className="mb-4">
                            <Descriptions.Item label={t('admin.wallets.drawer.owner')}>
                                {selectedWallet.user.fullName}
                            </Descriptions.Item>
                            <Descriptions.Item label={t('admin.wallets.drawer.email')}>
                                {selectedWallet.user.email}
                            </Descriptions.Item>
                            <Descriptions.Item label={t('admin.wallets.drawer.role')}>
                                {selectedWallet.user.role}
                            </Descriptions.Item>
                            <Descriptions.Item label={t('admin.wallets.drawer.currentBalance')}>
                                <span className="font-semibold tabular-nums text-foreground">
                                    {formatMoney(selectedWallet.balance)}
                                </span>
                            </Descriptions.Item>
                        </Descriptions>

                        {/* Transaction filters */}
                        <Space wrap className="mb-4">
                            <Button onClick={applyPendingWithdrawPreset}>
                                {t('admin.wallets.filters.pendingWithdraw')}
                            </Button>
                            <Button onClick={clearTransactionFilters}>
                                {t('admin.wallets.filters.allTransactions')}
                            </Button>
                            <Select
                                placeholder={t('admin.wallets.filters.byType')}
                                value={txTypeFilter}
                                onChange={setTxTypeFilter}
                                style={{ width: 150 }}
                                allowClear
                            >
                                {Object.entries(TX_TYPE_MAP).map(([key]) => (
                                    <Option key={key} value={key}>
                                        {t(`admin.wallets.txType.${key}`)}
                                    </Option>
                                ))}
                            </Select>
                            <Select
                                placeholder={t('admin.wallets.filters.byStatus')}
                                value={txStatusFilter}
                                onChange={setTxStatusFilter}
                                style={{ width: 150 }}
                                allowClear
                            >
                                {Object.entries(TX_STATUS_MAP).map(([key]) => (
                                    <Option key={key} value={key}>
                                        {t(`admin.wallets.txStatus.${key}`)}
                                    </Option>
                                ))}
                            </Select>
                        </Space>

                        {txLoading ? (
                            <div className="py-10.5 text-center">
                                <Spin />
                            </div>
                        ) : (
                            <Table
                                columns={txColumns}
                                dataSource={transactions}
                                rowKey="id"
                                size="small"
                                scroll={{ x: 1020 }}
                                pagination={{
                                    current: txPagination.page,
                                    pageSize: txPagination.limit,
                                    total: txPagination.total,
                                    showSizeChanger: false,
                                    showTotal: (total) => t('admin.wallets.totalTransactionsText', { total }),
                                }}
                                onChange={(pag) => loadTransactions(pag.current || 1)}
                            />
                        )}
                    </>
                )}
            </Drawer>

            <Modal
                title={t('admin.wallets.rejectModal.title')}
                open={rejectModalOpen}
                onCancel={() => {
                    setRejectModalOpen(false);
                    setSelectedRejectTx(null);
                    setRejectTargetIds([]);
                    setRejectReason('');
                    setSelectedRejectTemplate(undefined);
                }}
                onOk={handleRejectWithdrawal}
                confirmLoading={
                    actionLoadingId === 'batch-reject' ||
                    Boolean(selectedRejectTx && actionLoadingId === selectedRejectTx.id)
                }
                okText={t('admin.wallets.rejectModal.confirm')}
                cancelText={t('admin.wallets.rejectModal.cancel')}
            >
                <Text type="secondary">
                    {t('admin.wallets.rejectModal.description')}
                </Text>
                <div className="mt-4">
                    <div className="text-sm font-medium text-foreground">{t('admin.wallets.rejectModal.templateLabel')}</div>
                    <Select
                        value={selectedRejectTemplate}
                        onChange={(val) => {
                            setSelectedRejectTemplate(val);
                            setRejectReason(val);
                        }}
                        className="mt-2 w-full"
                        placeholder={t('admin.wallets.rejectModal.templatePlaceholder')}
                        allowClear
                    >
                        {rejectTemplates.map((template) => (
                            <Option key={template} value={template}>
                                {template}
                            </Option>
                        ))}
                    </Select>
                </div>
                <Input.TextArea
                    rows={4}
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder={t('admin.wallets.rejectModal.placeholder')}
                    maxLength={300}
                    className="mt-4"
                    showCount
                />
            </Modal>
        </div>
    );
}
