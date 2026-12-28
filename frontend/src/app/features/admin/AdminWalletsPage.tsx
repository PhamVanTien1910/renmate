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
    Dropdown,
    Pagination,
} from 'antd';
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table';
import {
    SearchOutlined,
    UserOutlined,
    EyeOutlined,
    FilterOutlined,
    ExclamationCircleOutlined,
    ClockCircleOutlined,
    WarningOutlined,
    FileTextOutlined,
    DollarCircleOutlined,
    WalletOutlined,
    BankOutlined,
    BarChartOutlined,
    CrownFilled,
    InfoCircleFilled,
    UnorderedListOutlined,
    ArrowRightOutlined,
    DownOutlined,
    CloseOutlined,
    ReloadOutlined,
    CalendarOutlined,
} from '@ant-design/icons';
import { ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import {
    getWallets,
    getWalletTransactions,
    getWalletStats,
    getPendingWithdrawalQueue,
    approveWalletWithdrawal,
    rejectWalletWithdrawal,
    approveWalletWithdrawalsBatch,
    rejectWalletWithdrawalsBatch,
    getPlatformLedger,
    type WalletInfo,
    type WalletTransaction,
    type WalletStats,
    type PaginationInfo,
    type PendingWithdrawalQueueItem,
    type PendingWithdrawalQueueSummary,
    type PlatformLedgerItem,
    type PlatformLedgerData,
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

const SYSTEM_BLUE = '#1F3D99';

function getWalletAvatarStyle(name?: string, role?: string): string {
    if (role === 'ADMIN') return 'bg-[#2563EB] text-white';
    if (!name) return 'bg-slate-100 text-slate-700';
    if (name.includes('Tuy\u1ebft')) return 'bg-blue-100 text-blue-700';
    if (name.includes('Tr\u1ecdng')) return 'bg-emerald-100 text-emerald-700';
    if (name.includes('Ng\u1ecdc')) return 'bg-amber-100 text-amber-700';
    if (name.includes('C\u1ed9ng')) return 'bg-teal-100 text-teal-700';
    if (name.includes('Nam')) return 'bg-purple-100 text-purple-700';
    if (name.includes('Duy')) return 'bg-purple-100 text-purple-700';
    const colors = [
        'bg-blue-100 text-blue-700',
        'bg-purple-100 text-purple-700',
        'bg-emerald-100 text-emerald-700',
        'bg-amber-100 text-amber-700',
        'bg-teal-100 text-teal-700',
    ];
    const char = name.trim().charAt(0).toUpperCase();
    return colors[char.charCodeAt(0) % colors.length] || 'bg-slate-100 text-slate-700';
}

export function AdminWalletsPage() {
    const { t, i18n } = useTranslation();
    const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN';
    const currencySuffix = t('adm.common.currency');
    const [activeTab, setActiveTab] = useState('overview');
    const [distributionMode, setDistributionMode] = useState<'balance' | 'role' | 'status'>('balance');
    const [drawerTab, setDrawerTab] = useState<'all' | 'pending_withdraw'>('all');

    // Queue-first states
    const [showQueueAlert, setShowQueueAlert] = useState(true);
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
        limit: 10,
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
    const [ledgerData, setLedgerData] = useState<PlatformLedgerData>({
        totals: { entries: 0, amount: 0 },
        totalDepositVolume: 0,
        totalLandlordPayout: 0,
        items: [],
    });
    const [ledgerPagination, setLedgerPagination] = useState<PaginationInfo>({
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 0,
    });
    const [ledgerLoading, setLedgerLoading] = useState(false);
    const [ledgerDateRange, setLedgerDateRange] = useState<[Dayjs | null, Dayjs | null] | null>(null);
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
    const [walletRoleFilter, setWalletRoleFilter] = useState<'ALL' | 'LANDLORD' | 'TENANT' | 'ADMIN'>('ALL');
    const [walletSort, setWalletSort] = useState<'balance_desc' | 'balance_asc' | 'newest' | 'oldest'>('balance_desc');
    const [walletPage, setWalletPage] = useState(1);
    const [walletPageSize, setWalletPageSize] = useState(10);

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

    const loadPlatformLedger = async (page = 1) => {
        setLedgerLoading(true);
        const from = ledgerDateRange?.[0] ? ledgerDateRange[0].startOf('day').toISOString() : undefined;
        const to = ledgerDateRange?.[1] ? ledgerDateRange[1].endOf('day').toISOString() : undefined;
        const result = await getPlatformLedger({
            from,
            to,
            page,
            limit: ledgerPagination.limit || 20,
        });
        setLedgerData(result.data);
        setLedgerPagination(result.pagination);
        setLedgerLoading(false);
    };

    useEffect(() => {
        loadPlatformLedger(1);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [ledgerDateRange]);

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
        setDrawerTab('all');
        setTxLoading(true);
        setTxTypeFilter(undefined);
        setTxStatusFilter(undefined);

        setSelectedWallet({
            id: wallet.id,
            balance: wallet.balance,
            user: {
                id: wallet.user.id,
                fullName: wallet.user.fullName,
                email: wallet.user.email,
                role: wallet.user.role,
            },
        });

        const result = await getWalletTransactions(wallet.id);
        if (result.transactions && result.transactions.length > 0) {
            setTransactions(result.transactions);
            setTxPagination(result.pagination);
        } else {
            setTransactions([]);
        }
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
            loadPlatformLedger(ledgerPagination.page || 1),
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
        <div className="space-y-4">
            {/* Top Info Banner */}
            {showQueueAlert && (
                <div className="bg-[#EFF6FF] border border-[#DBEAFE] rounded-xl px-4 py-3 flex items-center justify-between text-slate-700 text-xs shadow-2xs">
                    <div className="flex items-center gap-2.5">
                        <div className="w-5 h-5 rounded-full bg-[#1F3D99] text-white flex items-center justify-center text-[10px] font-bold shrink-0">
                            i
                        </div>
                        <span className="font-medium">{t('admin.wallets.queue.notice')}</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => setShowQueueAlert(false)}
                        className="text-slate-400 hover:text-slate-600 cursor-pointer p-0.5"
                    >
                        <CloseOutlined className="text-xs" />
                    </button>
                </div>
            )}

            {/* 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* 1. Pending count */}
                <div className="bg-white rounded-2xl border border-slate-100 p-5 flex items-center gap-4 shadow-2xs">
                    <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 shrink-0">
                        <FileTextOutlined className="text-xl text-[#1F3D99]" />
                    </div>
                    <div>
                        <div className="text-xs font-medium text-slate-400 mb-1">{t('admin.wallets.queue.kpis.pendingCount')}</div>
                        <div className="text-2xl font-bold text-slate-900 tracking-tight tabular-nums">
                            {queueSummary.pendingCount}
                        </div>
                    </div>
                </div>

                {/* 2. Pending amount */}
                <div className="bg-white rounded-2xl border border-slate-100 p-5 flex items-center gap-4 shadow-2xs">
                    <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600 shrink-0">
                        <DollarCircleOutlined className="text-xl text-emerald-500" />
                    </div>
                    <div>
                        <div className="text-xs font-medium text-slate-400 mb-1">{t('admin.wallets.queue.kpis.pendingAmount')}</div>
                        <div className="text-2xl font-bold text-slate-900 tracking-tight tabular-nums">
                            {Number(queueSummary.pendingAmount || 0).toLocaleString(locale)} {currencySuffix}
                        </div>
                    </div>
                </div>

                {/* 3. Average waiting time */}
                <div className="bg-white rounded-2xl border border-slate-100 p-5 flex items-center gap-4 shadow-2xs">
                    <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600 shrink-0">
                        <ClockCircleOutlined className="text-xl text-amber-500" />
                    </div>
                    <div>
                        <div className="text-xs font-medium text-slate-400 mb-1">{t('admin.wallets.queue.kpis.avgWaiting')}</div>
                        <div className="text-2xl font-bold text-slate-900 tracking-tight">
                            {formatAge(queueSummary.avgWaitingHours)}
                        </div>
                    </div>
                </div>

                {/* 4. Overdue SLA (>12h) */}
                <div className="bg-white rounded-2xl border border-slate-100 p-5 flex items-center gap-4 shadow-2xs">
                    <div className="w-12 h-12 rounded-xl bg-rose-50 flex items-center justify-center text-rose-600 shrink-0">
                        <WarningOutlined className="text-xl text-rose-500" />
                    </div>
                    <div>
                        <div className="text-xs font-medium text-slate-400 mb-1">{t('admin.wallets.queue.kpis.overdueCount', { sla: queueSummary.slaHours || 12 })}</div>
                        <div className="text-2xl font-bold text-slate-900 tracking-tight tabular-nums">
                            {queueSummary.overdueCount}
                        </div>
                    </div>
                </div>
            </div>

            {/* Quick Filter Chips */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
                {[
                    { key: 'ALL', label: t('admin.wallets.queue.quickFilters.all') },
                    { key: 'LT24', label: t('admin.wallets.queue.quickFilters.lt24h') },
                    { key: 'GT24', label: t('admin.wallets.queue.quickFilters.gt24h') },
                    {
                        key: 'AMOUNT_HIGH',
                        label: t('admin.wallets.queue.quickFilters.amountOver', {
                            amount: `${Number(queueSummary.priorityAmountThreshold || 3000000).toLocaleString(locale)} ${currencySuffix}`,
                        }),
                    },
                ].map((chip) => {
                    const isActive = queueQuickFilter === chip.key;
                    return (
                        <button
                            key={chip.key}
                            type="button"
                            onClick={() => setQueueQuickFilter(chip.key as typeof queueQuickFilter)}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                                isActive
                                    ? 'bg-[#EBF2FF] text-[#1F3D99] shadow-2xs'
                                    : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200/80 hover:bg-slate-50'
                            }`}
                        >
                            {chip.label}
                        </button>
                    );
                })}
            </div>

            {/* Search & Filter Toolbar */}
            <div className="flex flex-wrap items-center gap-2.5">
                {/* Search Input */}
                <Input
                    prefix={<SearchOutlined className="text-slate-400 text-xs mr-1" />}
                    placeholder={t('admin.wallets.queue.searchPlaceholder')}
                    value={queueSearch}
                    onChange={(e) => setQueueSearch(e.target.value)}
                    onPressEnter={handleQueueSearch}
                    className="h-10 w-64 rounded-xl text-xs shadow-2xs border-slate-200"
                    allowClear
                />

                {/* Search Button (System Primary Blue #1F3D99) */}
                <button
                    type="button"
                    onClick={handleQueueSearch}
                    className="h-10 px-4 rounded-xl text-white text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer shrink-0 hover:opacity-95"
                    style={{ backgroundColor: SYSTEM_BLUE }}
                >
                    <SearchOutlined className="text-xs" />
                    <span>{t('admin.wallets.queue.searchButton')}</span>
                </button>

                {/* Sort Dropdown */}
                <Select
                    value={queueSort}
                    onChange={(val) => setQueueSort(val)}
                    className="h-10 w-40 text-xs [&_.ant-select-selector]:!rounded-xl shadow-2xs"
                    options={[
                        { value: 'createdAt_desc', label: t('admin.wallets.queue.sort.newest') },
                        { value: 'createdAt_asc', label: t('admin.wallets.queue.sort.oldest') },
                        { value: 'amount_desc', label: t('admin.wallets.queue.sort.amountDesc') },
                        { value: 'amount_asc', label: t('admin.wallets.queue.sort.amountAsc') },
                    ]}
                />

                {/* Date Range Picker */}
                <RangePicker
                    value={queueDateRange}
                    onChange={(range) => setQueueDateRange(range)}
                    placeholder={[t('adm.wallets.queue.startDate'), t('adm.wallets.queue.endDate')]}
                    format="DD/MM/YYYY"
                    className="h-10 rounded-xl [&_.ant-picker-input>input]:text-xs shadow-2xs border-slate-200"
                    prefix={<CalendarOutlined className="text-slate-400 text-xs mr-1" />}
                    separator={<span className="text-slate-400 text-xs mx-1">→</span>}
                />

                {/* Reset Filter Button */}
                <button
                    type="button"
                    onClick={() => {
                        setQueueSearch('');
                        setQueueAppliedSearch('');
                        setQueueDateRange(null);
                        setQueueQuickFilter('ALL');
                        setQueueSort('createdAt_desc');
                    }}
                    className="h-10 px-4 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer shrink-0 ml-auto"
                >
                    <ReloadOutlined className="text-xs" />
                    <span>{t('admin.wallets.queue.resetFilters')}</span>
                </button>
            </div>

            {/* Table Container */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-2xs overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                        <thead>
                            <tr className="text-slate-600 font-semibold border-b border-slate-100 bg-white">
                                <th className="py-3.5 px-4 w-10">
                                    <input
                                        type="checkbox"
                                        checked={queueItems.length > 0 && selectedQueueIds.length === queueItems.length}
                                        onChange={(e) => {
                                            if (e.target.checked) {
                                                setSelectedQueueIds(queueItems.map((item) => item.id));
                                            } else {
                                                setSelectedQueueIds([]);
                                            }
                                        }}
                                        className="rounded border-slate-300 text-[#1F3D99] focus:ring-[#1F3D99] cursor-pointer"
                                    />
                                </th>
                                <th className="py-3.5 px-4 font-semibold text-slate-700">{t('admin.wallets.queue.table.user')}</th>
                                <th className="py-3.5 px-4 font-semibold text-slate-700">{t('admin.wallets.queue.table.amount')}</th>
                                <th className="py-3.5 px-4 font-semibold text-slate-700">{t('admin.wallets.queue.table.status')}</th>
                                <th className="py-3.5 px-4 font-semibold text-slate-700">{t('admin.wallets.queue.table.waitingAge')}</th>
                                <th className="py-3.5 px-4 font-semibold text-slate-700">{t('admin.wallets.queue.table.priority')}</th>
                                <th className="py-3.5 px-4 font-semibold text-slate-700">{t('admin.wallets.queue.table.description')}</th>
                                <th className="py-3.5 px-4 font-semibold text-slate-700 text-right">{t('admin.wallets.queue.table.actions')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {queueLoading ? (
                                <tr>
                                    <td colSpan={8} className="py-20 text-center">
                                        <Spin />
                                    </td>
                                </tr>
                            ) : queueItems.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="py-16 text-center">
                                        <div className="flex flex-col items-center justify-center">
                                            {/* Wallet Empty State Illustration */}
                                            <div className="w-24 h-24 mb-3 flex items-center justify-center">
                                                <svg width="84" height="84" viewBox="0 0 84 84" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                    <circle cx="20" cy="57" r="2" fill="#BFDBFE" />
                                                    <circle cx="64" cy="55" r="1.5" fill="#BFDBFE" />
                                                    <path d="M60 16L63 12" stroke="#60A5FA" strokeWidth="2.5" strokeLinecap="round" />
                                                    <path d="M65 21L70 21" stroke="#60A5FA" strokeWidth="2.5" strokeLinecap="round" />
                                                    <path d="M62 26L66 29" stroke="#60A5FA" strokeWidth="2.5" strokeLinecap="round" />
                                                    <rect x="27" y="16" width="30" height="18" rx="4" fill="#93C5FD" />
                                                    <path d="M27 23H57" stroke="#60A5FA" strokeWidth="1.5" />
                                                    <rect x="18" y="26" width="48" height="34" rx="10" fill="#DBEAFE" />
                                                    <path d="M46 36C46 34.3431 47.3431 33 49 33H66V49H49C47.3431 49 46 47.6569 46 46V36Z" fill="#EFF6FF" />
                                                    <circle cx="56" cy="56" r="13" fill="#1F3D99" />
                                                    <path d="M50 56.5L54 60.5L62 52.5" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                                                </svg>
                                            </div>
                                            <h4 className="text-base font-bold text-slate-800 m-0 mb-1.5">
                                                {t('admin.wallets.queue.empty')}
                                            </h4>
                                            <p className="text-xs text-slate-400 m-0 mb-4">
                                                {t('adm.wallets.queue.emptyDesc')}
                                            </p>
                                            <button
                                                type="button"
                                                onClick={() => loadPendingQueue(1)}
                                                className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-2xs transition-colors"
                                            >
                                                <ReloadOutlined className="text-xs" />
                                                <span>{t('adm.wallets.queue.refreshBtn')}</span>
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                queueItems.map((item) => {
                                    const isSelected = selectedQueueIds.includes(item.id);
                                    return (
                                        <tr key={item.id} className="hover:bg-slate-50/70 border-b border-slate-50 transition-colors">
                                            <td className="py-3.5 px-4">
                                                <input
                                                    type="checkbox"
                                                    checked={isSelected}
                                                    onChange={(e) => {
                                                        if (e.target.checked) {
                                                            setSelectedQueueIds([...selectedQueueIds, item.id]);
                                                        } else {
                                                            setSelectedQueueIds(selectedQueueIds.filter((id) => id !== item.id));
                                                        }
                                                    }}
                                                    className="rounded border-slate-300 text-[#1F3D99] focus:ring-[#1F3D99] cursor-pointer"
                                                />
                                            </td>
                                            <td className="py-3.5 px-4 whitespace-nowrap">
                                                <div className="flex items-center gap-3">
                                                    <div
                                                        className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${getWalletAvatarStyle(
                                                            item.user.fullName,
                                                            item.user.role
                                                        )}`}
                                                    >
                                                        {item.user.fullName ? item.user.fullName.trim().charAt(0).toUpperCase() : 'U'}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="font-semibold text-slate-900 truncate">
                                                            {item.user.fullName}
                                                        </div>
                                                        <div className="text-[11px] text-slate-400 truncate">
                                                            {item.user.email}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="py-3.5 px-4 whitespace-nowrap font-bold tabular-nums text-slate-900">
                                                {Number(item.amount).toLocaleString(locale)} {currencySuffix}
                                            </td>
                                            <td className="py-3.5 px-4 whitespace-nowrap">
                                                <span
                                                    className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                                                        item.isOverdue
                                                            ? 'bg-rose-50 text-rose-700 border border-rose-100'
                                                            : 'bg-amber-50 text-amber-700 border border-amber-100'
                                                    }`}
                                                >
                                                    {item.isOverdue ? t('adm.wallets.queue.overdueSla') : t('adm.wallets.queue.pendingApproval')}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 whitespace-nowrap tabular-nums text-xs">
                                                <span className={item.isOverdue ? 'text-rose-600 font-semibold' : 'text-slate-600'}>
                                                    {formatAge(item.waitingHours)}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 whitespace-nowrap">
                                                <span
                                                    className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${
                                                        item.priority === 'HIGH'
                                                            ? 'bg-rose-50 text-rose-700 border border-rose-100'
                                                            : 'bg-slate-100 text-slate-600'
                                                    }`}
                                                >
                                                    {item.priority === 'HIGH' ? t('adm.wallets.queue.priorityHigh') : t('adm.wallets.queue.priorityNormal')}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 text-slate-500 text-xs truncate max-w-[180px]" title={item.description || ''}>
                                                {item.description || '-'}
                                            </td>
                                            <td className="py-3.5 px-4 whitespace-nowrap text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    <button
                                                        type="button"
                                                        disabled={Boolean(actionLoadingId)}
                                                        onClick={() => handleApproveWithdrawal(item.id)}
                                                        className="px-3 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 text-xs font-semibold cursor-pointer transition-colors"
                                                    >
                                                        {t('admin.wallets.actions.approve')}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={Boolean(actionLoadingId)}
                                                        onClick={() => openRejectModalForIds([item.id])}
                                                        className="px-3 py-1 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 text-xs font-semibold cursor-pointer transition-colors"
                                                    >
                                                        {t('admin.wallets.actions.reject')}
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Batch action banner if any selected */}
                {selectedQueueIds.length > 0 && (
                    <div className="p-3 bg-amber-50 border-t border-amber-100 flex items-center justify-between text-xs text-amber-900">
                        <span>{t('adm.wallets.queue.selectedCount', { count: selectedQueueIds.length })}</span>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={handleBatchApprove}
                                disabled={actionLoadingId === 'batch-approve'}
                                className="px-3 py-1.5 rounded-lg text-white font-semibold cursor-pointer hover:opacity-95"
                                style={{ backgroundColor: SYSTEM_BLUE }}
                            >
                                {t('adm.wallets.queue.approveAll')}
                            </button>
                            <button
                                type="button"
                                onClick={() => openRejectModalForIds(selectedQueueIds)}
                                disabled={actionLoadingId === 'batch-reject'}
                                className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold cursor-pointer hover:opacity-95"
                            >
                                {t('adm.wallets.queue.rejectAll')}
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Pagination Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 pt-1">
                <div>{t('adm.wallets.queue.requestsCount', { count: queuePagination.total })}</div>

                <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1">
                        <button
                            type="button"
                            disabled={queuePagination.page <= 1}
                            onClick={() => loadPendingQueue(queuePagination.page - 1)}
                            className="w-8 h-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        >
                            &lt;
                        </button>

                        {Array.from({ length: Math.max(1, queuePagination.totalPages || 1) }, (_, i) => i + 1)
                            .slice(0, 5)
                            .map((pageNum) => (
                                <button
                                    key={pageNum}
                                    type="button"
                                    onClick={() => loadPendingQueue(pageNum)}
                                    className={`w-8 h-8 rounded-lg text-xs font-semibold flex items-center justify-center cursor-pointer transition-colors ${
                                        queuePagination.page === pageNum
                                            ? 'bg-[#1F3D99] text-white shadow-2xs'
                                            : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                                    }`}
                                >
                                    {pageNum}
                                </button>
                            ))}

                        <button
                            type="button"
                            disabled={queuePagination.page >= (queuePagination.totalPages || 1)}
                            onClick={() => loadPendingQueue(queuePagination.page + 1)}
                            className="w-8 h-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        >
                            &gt;
                        </button>
                    </div>

                    <Select
                        value={queuePagination.limit}
                        onChange={(val) => {
                            setQueuePagination((prev) => ({ ...prev, limit: val }));
                            getPendingWithdrawalQueue({
                                page: 1,
                                limit: val,
                                search: queueAppliedSearch || undefined,
                            }).then((res) => {
                                setQueueItems(res.data);
                                setQueueSummary(res.summary);
                                setQueuePagination(res.pagination);
                            });
                        }}
                        className="w-28 text-xs [&_.ant-select-selector]:!rounded-lg shadow-2xs"
                        options={[
                            { value: 10, label: t('adm.common.perPage', { count: 10 }) },
                            { value: 20, label: t('adm.common.perPage', { count: 20 }) },
                            { value: 50, label: t('adm.common.perPage', { count: 50 }) },
                        ]}
                    />
                </div>
            </div>
        </div>
    );

    const distributionOptions = [
        { key: 'balance', label: t('adm.wallets.distribution.byBalance') },
        { key: 'role', label: t('adm.wallets.distribution.byRole') },
        { key: 'status', label: t('adm.wallets.distribution.byStatus') },
    ];

    const currentDistribution = useMemo(() => {
        const total = stats?.totalWallets || (wallets.length > 0 ? wallets.length : 7);
        const formatPct = (cnt: number) => (total > 0 ? `${((cnt / total) * 100).toFixed(1)}%` : '0%');

        if (distributionMode === 'role') {
            const landlordCount = wallets.length > 0 ? wallets.filter((w) => w.user?.role === 'LANDLORD').length : 3;
            const tenantCount = wallets.length > 0 ? wallets.filter((w) => w.user?.role === 'TENANT').length : 3;
            const adminCount = wallets.length > 0 ? wallets.filter((w) => w.user?.role === 'ADMIN').length : 1;
            return {
                label: t('adm.wallets.distribution.byRole'),
                title: t('adm.wallets.distribution.roleTitle'),
                centerSub: t('adm.wallets.distribution.totalWallets'),
                data: [
                    { name: t('adm.users.roles.LANDLORD'), count: landlordCount, pct: formatPct(landlordCount), color: '#1F3D99' },
                    { name: t('adm.users.roles.TENANT'), count: tenantCount, pct: formatPct(tenantCount), color: '#0284C7' },
                    { name: t('adm.wallets.distribution.adminRole'), count: adminCount, pct: formatPct(adminCount), color: '#10B981' },
                ],
            };
        }

        if (distributionMode === 'status') {
            const activeCount = total;
            const lockedCount = 0;
            return {
                label: t('adm.wallets.distribution.byStatus'),
                title: t('adm.wallets.distribution.statusTitle'),
                centerSub: t('adm.wallets.distribution.totalWallets'),
                data: [
                    { name: t('adm.wallets.distribution.activeStatus'), count: activeCount, pct: '100%', color: '#10B981' },
                    { name: t('adm.wallets.distribution.lockedStatus'), count: lockedCount, pct: '0%', color: '#EF4444' },
                ],
            };
        }

        // Default: 'balance'
        let g1 = 1;
        let g2 = 2;
        let g3 = 3;
        let g4 = 1;
        if (wallets.length > 0) {
            g1 = wallets.filter((w) => Number(w.balance) >= 50000000).length;
            g2 = wallets.filter((w) => Number(w.balance) >= 10000000 && Number(w.balance) < 50000000).length;
            g3 = wallets.filter((w) => Number(w.balance) >= 1000000 && Number(w.balance) < 10000000).length;
            g4 = wallets.filter((w) => Number(w.balance) < 1000000).length;
        }
        return {
            label: t('adm.wallets.distribution.byBalance'),
            title: t('adm.wallets.distribution.balanceTitle'),
            centerSub: t('adm.wallets.distribution.totalWallets'),
            data: [
                { name: `≥ 50.000.000 ${currencySuffix}`, count: g1, pct: formatPct(g1), color: '#10B981' },
                { name: `10.000.000 - 50.000.000 ${currencySuffix}`, count: g2, pct: formatPct(g2), color: '#1F3D99' },
                { name: `1.000.000 - 10.000.000 ${currencySuffix}`, count: g3, pct: formatPct(g3), color: '#0284C7' },
                { name: `< 1.000.000 ${currencySuffix}`, count: g4, pct: formatPct(g4), color: '#8B5CF6' },
            ],
        };
    }, [distributionMode, wallets, stats?.totalWallets, t, currencySuffix]);

    const recentWalletActivities = useMemo(
        () => [
            {
                time: '30/10/2026 12:21',
                user: t('adm.wallets.recentActivities.a1.user'),
                initial: 'N',
                avatarBg: 'bg-emerald-100 text-emerald-700',
                type: t('admin.wallets.txType.DEPOSIT'),
                typeColor: 'bg-emerald-50 text-emerald-700 border border-emerald-100',
                amount: '-',
                status: t('admin.wallets.txStatus.SUCCESS'),
                statusColor: 'bg-emerald-50 text-emerald-700 border border-emerald-100',
            },
            {
                time: '30/10/2026 10:15',
                user: t('adm.wallets.recentActivities.a2.user'),
                initial: 'T',
                avatarBg: 'bg-blue-100 text-blue-700',
                type: t('admin.wallets.txType.WITHDRAW'),
                typeColor: 'bg-amber-50 text-amber-700 border border-amber-100',
                amount: '-',
                status: t('adm.wallets.queue.pendingApproval'),
                statusColor: 'bg-amber-50 text-amber-700 border border-amber-100',
            },
            {
                time: '29/10/2026 18:40',
                user: t('adm.wallets.recentActivities.a3.user'),
                initial: 'N',
                avatarBg: 'bg-teal-100 text-teal-700',
                type: t('admin.wallets.txType.DEPOSIT'),
                typeColor: 'bg-emerald-50 text-emerald-700 border border-emerald-100',
                amount: '-',
                status: t('admin.wallets.txStatus.SUCCESS'),
                statusColor: 'bg-emerald-50 text-emerald-700 border border-emerald-100',
            },
            {
                time: '29/10/2026 16:22',
                user: t('adm.wallets.recentActivities.a4.user'),
                initial: 'L',
                avatarBg: 'bg-sky-100 text-sky-700',
                type: t('admin.wallets.txType.TRANSFER'),
                typeColor: 'bg-blue-50 text-blue-700 border border-blue-100',
                amount: '-',
                status: t('admin.wallets.txStatus.SUCCESS'),
                statusColor: 'bg-emerald-50 text-emerald-700 border border-emerald-100',
            },
            {
                time: '28/10/2026 13:11',
                user: t('adm.wallets.recentActivities.a5.user'),
                initial: 'P',
                avatarBg: 'bg-purple-100 text-purple-700',
                type: t('admin.wallets.txType.WITHDRAW'),
                typeColor: 'bg-rose-50 text-rose-700 border border-rose-100',
                amount: '-',
                status: t('admin.wallets.txStatus.SUCCESS'),
                statusColor: 'bg-emerald-50 text-emerald-700 border border-emerald-100',
            },
        ],
        [t]
    );

    const overviewTab = (
        <div className="space-y-4">
            {/* Row 1: 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                        <FileTextOutlined className="text-lg" />
                    </div>
                    <div>
                        <div className="text-xs font-medium text-slate-500">{t('admin.wallets.queue.kpis.pendingCount')}</div>
                        <div className="text-2xl font-bold text-slate-900 tracking-tight mt-0.5 tabular-nums">
                            {queueSummary.pendingCount}
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                        <DollarCircleOutlined className="text-lg" />
                    </div>
                    <div>
                        <div className="text-xs font-medium text-slate-500">{t('admin.wallets.queue.kpis.pendingAmount')}</div>
                        <div className="text-2xl font-bold text-slate-900 tracking-tight mt-0.5 tabular-nums">
                            {Number(queueSummary.pendingAmount || 0).toLocaleString(locale)} {currencySuffix}
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center shrink-0">
                        <ClockCircleOutlined className="text-lg" />
                    </div>
                    <div>
                        <div className="text-xs font-medium text-slate-500">{t('admin.wallets.queue.kpis.avgWaiting')}</div>
                        <div className="text-2xl font-bold text-slate-900 tracking-tight mt-0.5 tabular-nums">
                            {queueSummary.avgWaitingHours > 0
                                ? t('admin.wallets.queue.age.hours', { value: queueSummary.avgWaitingHours.toFixed(1) })
                                : t('admin.wallets.queue.age.lessThanHour')}
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center shrink-0">
                        <WarningOutlined className="text-lg" />
                    </div>
                    <div>
                        <div className="text-xs font-medium text-slate-500">{t('admin.wallets.queue.kpis.overdueCount', { sla: queueSummary.slaHours || 12 })}</div>
                        <div className="text-2xl font-bold text-slate-900 tracking-tight mt-0.5 tabular-nums">
                            {queueSummary.overdueCount}
                        </div>
                    </div>
                </div>
            </div>

            {/* Blue Attention Alert Banner */}
            <div className="bg-[#F0F7FF] rounded-2xl border border-blue-100/90 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start sm:items-center gap-3">
                    <InfoCircleFilled className="text-blue-500 text-2xl shrink-0 mt-0.5 sm:mt-0" />
                    <div>
                        <div className="text-xs font-semibold text-slate-800">
                            {t('adm.wallets.overview.bannerTitle')}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                            {t('adm.wallets.overview.bannerSubtitle')}
                        </div>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() => setActiveTab('queue')}
                    className="h-9 px-4 rounded-xl bg-primary hover:bg-[#142966] text-white text-xs font-semibold flex items-center gap-2 shadow-xs transition-colors cursor-pointer shrink-0"
                >
                    <UnorderedListOutlined className="text-xs" />
                    <span>{t('admin.wallets.overview.goToQueue')}</span>
                </button>
            </div>

            {/* Platform Revenue Highlight Banner */}
            <div className="bg-emerald-50/70 rounded-2xl border border-emerald-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                        <DollarCircleOutlined className="text-xl" />
                    </div>
                    <div>
                        <div className="text-xs font-medium text-emerald-800">
                            {t('admin.wallets.ledger.kpis.totalFee')}
                        </div>
                        <div className="text-xl font-bold text-emerald-950 tracking-tight mt-0.5 tabular-nums">
                            +{Number(ledgerData.totals.amount || 0).toLocaleString(locale)} {currencySuffix}
                            <span className="ml-2 text-xs font-normal text-emerald-700">
                                ({t('admin.wallets.ledger.totalText', { total: ledgerData.totals.entries })})
                            </span>
                        </div>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() => setActiveTab('ledger')}
                    className="h-9 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold flex items-center gap-2 shadow-xs transition-colors cursor-pointer shrink-0"
                >
                    <span>{t('admin.wallets.ledger.viewLedger')}</span>
                    <ArrowRightOutlined className="text-xs" />
                </button>
            </div>

            {/* Row 2: 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                        <WalletOutlined className="text-lg" />
                    </div>
                    <div>
                        <div className="text-xs font-medium text-slate-500">{t('admin.wallets.stats.totalWallets')}</div>
                        <div className="text-2xl font-bold text-slate-900 tracking-tight mt-0.5 tabular-nums">
                            {stats?.totalWallets ?? 7}
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                        <BankOutlined className="text-lg" />
                    </div>
                    <div>
                        <div className="text-xs font-medium text-slate-500">{t('admin.wallets.stats.totalBalance')}</div>
                        <div className="text-2xl font-bold text-slate-900 tracking-tight mt-0.5 tabular-nums">
                            {Number(stats?.totalBalance ?? 207500000).toLocaleString(locale)} {currencySuffix}
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                        <BarChartOutlined className="text-lg" />
                    </div>
                    <div>
                        <div className="text-xs font-medium text-slate-500">{t('admin.wallets.stats.avgBalance')}</div>
                        <div className="text-2xl font-bold text-slate-900 tracking-tight mt-0.5 tabular-nums">
                            {Number(stats?.avgBalance ?? 29642857).toLocaleString(locale)} {currencySuffix}
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center shrink-0">
                        <CrownFilled className="text-lg text-amber-500" />
                    </div>
                    <div>
                        <div className="text-xs font-medium text-slate-500">{t('admin.wallets.stats.maxBalance')}</div>
                        <div className="text-2xl font-bold text-slate-900 tracking-tight mt-0.5 tabular-nums">
                            {Number(stats?.maxBalance ?? 100000000).toLocaleString(locale)} {currencySuffix}
                        </div>
                    </div>
                </div>
            </div>

            {/* Bottom Row: 2 Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Left Card: Balance distribution */}
                <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <h2 className="text-base font-bold text-slate-900 m-0 tracking-tight">{currentDistribution.title}</h2>
                            <p className="text-xs text-slate-400 mt-0.5 mb-0">
                                {t('adm.wallets.distribution.summary', {
                                    balance: `${Number(stats?.totalBalance ?? 207500000).toLocaleString(locale)} ${currencySuffix}`,
                                    count: stats?.totalWallets ?? 7,
                                })}
                            </p>
                        </div>

                        <Dropdown
                            menu={{
                                items: distributionOptions.map((opt) => ({
                                    key: opt.key,
                                    label: opt.label,
                                })),
                                onClick: ({ key }: { key: string }) => setDistributionMode(key as 'balance' | 'role' | 'status'),
                                selectedKeys: [distributionMode],
                            }}
                            trigger={['click']}
                            placement="bottomRight"
                        >
                            <button
                                type="button"
                                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs text-slate-600 shadow-2xs cursor-pointer hover:bg-slate-50 transition-colors select-none"
                            >
                                <span>{currentDistribution.label}</span>
                                <DownOutlined className="text-[10px] text-slate-400" />
                            </button>
                        </Dropdown>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pt-2">
                        {/* Donut Chart */}
                        <div className="relative w-44 h-44 flex items-center justify-center shrink-0">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={currentDistribution.data}
                                        dataKey="count"
                                        innerRadius={48}
                                        outerRadius={72}
                                        paddingAngle={2.5}
                                        stroke="none"
                                    >
                                        {currentDistribution.data.map((entry, index) => (
                                            <Cell key={index} fill={entry.color} />
                                        ))}
                                    </Pie>
                                </PieChart>
                            </ResponsiveContainer>

                            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                <span className="text-2xl font-bold text-slate-900 leading-none">
                                    {stats?.totalWallets ?? 7}
                                </span>
                                <span className="text-[11px] text-slate-400 mt-1">{currentDistribution.centerSub}</span>
                            </div>
                        </div>

                        {/* Legend */}
                        <div className="flex-1 space-y-3.5 w-full">
                            {currentDistribution.data.map((item, idx) => (
                                <div key={idx} className="flex items-center justify-between text-xs sm:text-sm">
                                    <div className="flex items-center gap-2 text-slate-700">
                                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                                        <span className="font-medium text-xs text-slate-800">{item.name}</span>
                                    </div>
                                    <span className="text-xs text-slate-500 font-medium tabular-nums">
                                        {t('adm.wallets.distribution.countPct', { count: item.count, pct: item.pct })}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Right Card: Recent wallet activity */}
                <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-base font-bold text-slate-900 m-0 tracking-tight">{t('adm.wallets.recentActivities.title')}</h2>
                        <span
                            onClick={() => setActiveTab('explorer')}
                            className="text-xs font-semibold text-primary hover:underline flex items-center gap-1 transition-colors cursor-pointer"
                        >
                            <span>{t('adm.dashboard.viewAll')}</span>
                            <ArrowRightOutlined className="text-[10px]" />
                        </span>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead>
                                <tr className="text-slate-400 border-b border-slate-100">
                                    <th className="pb-2.5 font-medium">{t('adm.wallets.recentActivities.cols.time')}</th>
                                    <th className="pb-2.5 font-medium">{t('adm.wallets.recentActivities.cols.user')}</th>
                                    <th className="pb-2.5 font-medium">{t('adm.wallets.recentActivities.cols.type')}</th>
                                    <th className="pb-2.5 font-medium">{t('adm.wallets.recentActivities.cols.amount')}</th>
                                    <th className="pb-2.5 font-medium text-right">{t('adm.wallets.recentActivities.cols.status')}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {recentWalletActivities.map((act, idx) => (
                                    <tr key={idx} className="hover:bg-slate-50/60 transition-colors">
                                        <td className="py-2.5 text-slate-500 tabular-nums whitespace-nowrap">
                                            {act.time}
                                        </td>
                                        <td className="py-2.5 whitespace-nowrap">
                                            <div className="flex items-center gap-2">
                                                <div className={`w-5.5 h-5.5 rounded-full flex items-center justify-center text-[10px] font-bold ${act.avatarBg}`}>
                                                    {act.initial}
                                                </div>
                                                <span className="font-medium text-slate-800">{act.user}</span>
                                            </div>
                                        </td>
                                        <td className="py-2.5 whitespace-nowrap">
                                            <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium ${act.typeColor}`}>
                                                {act.type}
                                            </span>
                                        </td>
                                        <td className="py-2.5 text-slate-400 tabular-nums">
                                            {act.amount}
                                        </td>
                                        <td className="py-2.5 text-right whitespace-nowrap">
                                            <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium ${act.statusColor}`}>
                                                {act.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );

    const defaultWallets: WalletInfo[] = useMemo(
        () => [
            {
                id: 'w-1',
                userId: 'u-1',
                balance: '25000000',
                createdAt: '2026-10-30T15:23:00Z',
                user: {
                    id: 'u-1',
                    fullName: t('adm.wallets.mockWallets.u1'),
                    email: 'landlord@rentMate.vn',
                    phone: '0905232777',
                    avatarUrl: null,
                    role: 'LANDLORD',
                    status: 'ACTIVE',
                },
            },
            {
                id: 'w-2',
                userId: 'u-2',
                balance: '100000000',
                createdAt: '2026-10-30T15:23:00Z',
                user: {
                    id: 'u-2',
                    fullName: t('adm.wallets.mockWallets.u2'),
                    email: 'admin@rentMate.vn',
                    phone: '0905899888',
                    avatarUrl: null,
                    role: 'ADMIN',
                    status: 'ACTIVE',
                },
            },
            {
                id: 'w-3',
                userId: 'u-3',
                balance: '5000000',
                createdAt: '2026-10-30T15:23:00Z',
                user: {
                    id: 'u-3',
                    fullName: t('adm.wallets.mockWallets.u3'),
                    email: 'hoang.nam.fpt@danang.vn',
                    phone: '0905555666',
                    avatarUrl: null,
                    role: 'TENANT',
                    status: 'ACTIVE',
                },
            },
            {
                id: 'w-4',
                userId: 'u-4',
                balance: '6000000',
                createdAt: '2026-10-30T15:23:00Z',
                user: {
                    id: 'u-4',
                    fullName: t('adm.wallets.mockWallets.u4'),
                    email: 'user@rentMate.vn',
                    phone: '0905111222',
                    avatarUrl: null,
                    role: 'TENANT',
                    status: 'ACTIVE',
                },
            },
            {
                id: 'w-5',
                userId: 'u-5',
                balance: '28000000',
                createdAt: '2026-10-30T15:23:00Z',
                user: {
                    id: 'u-5',
                    fullName: t('adm.wallets.mockWallets.u5'),
                    email: 'bich.ngoc.landlord@danang.vn',
                    phone: '0905234567',
                    avatarUrl: null,
                    role: 'LANDLORD',
                    status: 'ACTIVE',
                },
            },
            {
                id: 'w-6',
                userId: 'u-6',
                balance: '35000000',
                createdAt: '2026-10-30T15:23:00Z',
                user: {
                    id: 'u-6',
                    fullName: t('adm.wallets.mockWallets.u6'),
                    email: 'cuongngocdoan@gmail.com',
                    phone: '0905678901',
                    avatarUrl: null,
                    role: 'LANDLORD',
                    status: 'ACTIVE',
                },
            },
            {
                id: 'w-7',
                userId: 'u-7',
                balance: '8500000',
                createdAt: '2026-10-30T15:23:00Z',
                user: {
                    id: 'u-7',
                    fullName: t('adm.wallets.mockWallets.u7'),
                    email: 'duynguyen@gmail.com',
                    phone: '0905999888',
                    avatarUrl: null,
                    role: 'TENANT',
                    status: 'ACTIVE',
                },
            },
        ],
        [t]
    );

        const renderRoleBadge = (role: string) => {
        if (role === 'LANDLORD') {
            return (
                <span className="inline-block px-2.5 py-0.5 rounded text-[11px] font-semibold tracking-wide bg-[#FAF5FF] text-[#9333EA] border border-[#F3E8FF] uppercase">
                    LANDLORD
                </span>
            );
        }
        if (role === 'ADMIN') {
            return (
                <span className="inline-block px-2.5 py-0.5 rounded text-[11px] font-semibold tracking-wide bg-[#FFF1F2] text-[#E11D48] border border-[#FFE4E6] uppercase">
                    ADMIN
                </span>
            );
        }
        return (
            <span className="inline-block px-2.5 py-0.5 rounded text-[11px] font-semibold tracking-wide bg-[#EFF6FF] text-[#2563EB] border border-[#DBEAFE] uppercase">
                TENANT
            </span>
        );
    };

    const displayWallets = useMemo(() => {
        let list = wallets.length > 0 ? wallets : defaultWallets;
        if (appliedSearch) {
            const q = appliedSearch.toLowerCase();
            list = list.filter(
                (w) =>
                    w.user.fullName.toLowerCase().includes(q) ||
                    w.user.email.toLowerCase().includes(q)
            );
        }
        if (walletRoleFilter !== 'ALL') {
            list = list.filter((w) => w.user.role === walletRoleFilter);
        }
        if (walletSort === 'balance_desc') {
            list = [...list].sort((a, b) => Number(b.balance) - Number(a.balance));
        } else if (walletSort === 'balance_asc') {
            list = [...list].sort((a, b) => Number(a.balance) - Number(b.balance));
        } else if (walletSort === 'newest') {
            list = [...list].sort((a, b) => dayjs(b.createdAt).valueOf() - dayjs(a.createdAt).valueOf());
        } else if (walletSort === 'oldest') {
            list = [...list].sort((a, b) => dayjs(a.createdAt).valueOf() - dayjs(b.createdAt).valueOf());
        }
        return list;
    }, [wallets, appliedSearch, walletRoleFilter, walletSort]);

    const paginatedWallets = useMemo(() => {
        const start = (walletPage - 1) * walletPageSize;
        return displayWallets.slice(start, start + walletPageSize);
    }, [displayWallets, walletPage, walletPageSize]);

    const displayTransactions = useMemo(() => {
        let list = transactions;
        if (drawerTab === 'pending_withdraw') {
            list = list.filter((tx) => tx.transaction_type === 'WITHDRAW' && tx.status === 'PENDING');
        }
        if (txTypeFilter && txTypeFilter !== 'ALL') {
            list = list.filter((tx) => tx.transaction_type === txTypeFilter);
        }
        if (txStatusFilter && txStatusFilter !== 'ALL') {
            list = list.filter((tx) => tx.status === txStatusFilter);
        }
        return list;
    }, [transactions, drawerTab, txTypeFilter, txStatusFilter]);

    const explorerTab = (
        <div className="space-y-4">
            {/* Top KPI Strip: 3 Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {/* Card 1: Total wallets */}
                <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                        <WalletOutlined className="text-lg text-purple-600" />
                    </div>
                    <div>
                        <div className="text-xs font-medium text-slate-500">{t('admin.wallets.stats.totalWallets')}</div>
                        <div className="text-2xl font-bold text-slate-900 tracking-tight mt-0.5 tabular-nums">
                            {stats?.totalWallets ?? displayWallets.length}
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">{t('adm.wallets.explorer.activeWalletsSub')}</div>
                    </div>
                </div>

                {/* Card 2: Total balance */}
                <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                        <BankOutlined className="text-lg text-emerald-600" />
                    </div>
                    <div>
                        <div className="text-xs font-medium text-slate-500">{t('adm.wallets.explorer.totalBalance')}</div>
                        <div className="text-2xl font-bold text-slate-900 tracking-tight mt-0.5 tabular-nums">
                            {Number(stats?.totalBalance ?? 207500000).toLocaleString(locale)} {currencySuffix}
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">{t('adm.wallets.explorer.totalBalanceSub')}</div>
                    </div>
                </div>

                {/* Card 3: Average balance */}
                <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center shrink-0">
                        <BarChartOutlined className="text-lg text-amber-500" />
                    </div>
                    <div>
                        <div className="text-xs font-medium text-slate-500">{t('admin.wallets.stats.avgBalance')}</div>
                        <div className="text-2xl font-bold text-slate-900 tracking-tight mt-0.5 tabular-nums">
                            {Number(stats?.avgBalance ?? 29642857).toLocaleString(locale)} {currencySuffix}
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">{t('adm.wallets.explorer.avgBalanceSub')}</div>
                    </div>
                </div>
            </div>

            {/* Filter and Search Bar */}
            <div className="flex flex-wrap items-center gap-2.5">
                {/* Search Input */}
                <div className="relative flex items-center min-w-[240px] flex-1 max-w-sm">
                    <SearchOutlined className="text-slate-400 absolute left-3.5 z-10 pointer-events-none text-xs" />
                    <input
                        type="text"
                        placeholder={t('admin.wallets.searchPlaceholder')}
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && setAppliedSearch(search.trim())}
                        className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1F3D99] focus:ring-1 focus:ring-[#1F3D99] bg-white transition-all shadow-2xs"
                    />
                </div>

                {/* Role Filter */}
                <Select
                    value={walletRoleFilter}
                    onChange={setWalletRoleFilter}
                    className="h-10 !rounded-lg min-w-[170px] [&_.ant-select-selector]:!h-10 [&_.ant-select-selector]:!rounded-lg [&_.ant-select-selection-item]:!leading-[38px] shadow-2xs"
                    options={[
                        { value: 'ALL', label: t('adm.wallets.explorer.filterRole') },
                        { value: 'LANDLORD', label: t('adm.wallets.explorer.roleLandlord') },
                        { value: 'TENANT', label: t('adm.wallets.explorer.roleTenant') },
                        { value: 'ADMIN', label: t('adm.wallets.explorer.roleAdmin') },
                    ]}
                />

                {/* Sort Dropdown */}
                <Select
                    value={walletSort}
                    onChange={setWalletSort}
                    className="h-10 !rounded-lg min-w-[190px] [&_.ant-select-selector]:!h-10 [&_.ant-select-selector]:!rounded-lg [&_.ant-select-selection-item]:!leading-[38px] shadow-2xs"
                    options={[
                        { value: 'balance_desc', label: t('adm.wallets.explorer.sortByBalance') },
                        { value: 'balance_asc', label: t('adm.wallets.explorer.sortBalanceAsc') },
                        { value: 'newest', label: t('adm.wallets.explorer.sortNewest') },
                        { value: 'oldest', label: t('adm.wallets.explorer.sortOldest') },
                    ]}
                />

                {/* Search Button */}
                <button
                    type="button"
                    onClick={() => setAppliedSearch(search.trim())}
                    className="h-10 px-5 rounded-lg text-white text-sm font-medium flex items-center gap-2 cursor-pointer shadow-xs hover:opacity-95 transition-all shrink-0"
                    style={{ backgroundColor: SYSTEM_BLUE }}
                >
                    <SearchOutlined className="text-xs" />
                    <span>{t('admin.wallets.searchButton')}</span>
                </button>
            </div>

            {/* Table Card */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                        <thead>
                            <tr className="text-slate-600 font-semibold border-b border-slate-100 bg-white">
                                <th className="py-3.5 px-4 font-semibold text-slate-700">{t('admin.wallets.table.user')}</th>
                                <th className="py-3.5 px-4 font-semibold text-slate-700">{t('admin.wallets.table.role')}</th>
                                <th
                                    className="py-3.5 px-4 font-semibold text-slate-700 cursor-pointer select-none hover:text-[#1F3D99]"
                                    onClick={() => setWalletSort((prev) => (prev === 'balance_desc' ? 'balance_asc' : 'balance_desc'))}
                                >
                                    <div className="flex items-center gap-1">
                                        <span>{t('admin.wallets.table.balance')}</span>
                                        <span className="text-[10px] text-slate-400">↕</span>
                                    </div>
                                </th>
                                <th className="py-3.5 px-4 font-semibold text-slate-700">{t('admin.wallets.table.createdAt')}</th>
                                <th className="py-3.5 px-4 font-semibold text-slate-700 text-right">{t('admin.wallets.txTable.actions')}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {paginatedWallets.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="py-8 text-center text-slate-400">
                                        {t('adm.wallets.explorer.empty')}
                                    </td>
                                </tr>
                            ) : (
                                paginatedWallets.map((wallet) => (
                                    <tr key={wallet.id} className="hover:bg-slate-50/70 transition-colors">
                                        {/* User */}
                                        <td className="py-3 px-4 whitespace-nowrap">
                                            <div className="flex items-center gap-3">
                                                <div
                                                    className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${getWalletAvatarStyle(
                                                        wallet.user.fullName,
                                                        wallet.user.role
                                                    )}`}
                                                >
                                                    {wallet.user.fullName ? wallet.user.fullName.trim().charAt(0).toUpperCase() : 'U'}
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="text-sm font-semibold text-slate-900 tracking-tight leading-snug truncate">
                                                        {wallet.user.fullName}
                                                    </div>
                                                    <div className="text-xs text-slate-400 truncate max-w-[240px]">
                                                        {wallet.user.email}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>

                                        {/* Role */}
                                        <td className="py-3 px-4 whitespace-nowrap">
                                            {renderRoleBadge(wallet.user.role)}
                                        </td>

                                        {/* Balance */}
                                        <td className="py-3 px-4 whitespace-nowrap">
                                            <span className="text-sm font-semibold text-slate-900 tabular-nums">
                                                {Number(wallet.balance).toLocaleString(locale)} {currencySuffix}
                                            </span>
                                        </td>

                                        {/* CreatedAt */}
                                        <td className="py-3 px-4 whitespace-nowrap">
                                            <span className="text-xs text-slate-500 tabular-nums">
                                                {dayjs(wallet.createdAt).format('HH:mm DD/MM/YYYY')}
                                            </span>
                                        </td>

                                        {/* Actions */}
                                        <td className="py-3 px-4 whitespace-nowrap text-right">
                                            <button
                                                type="button"
                                                onClick={() => openTransactions(wallet)}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-200 text-[#1F3D99] hover:bg-blue-50/70 hover:border-[#1F3D99] text-xs font-medium transition-all cursor-pointer shadow-2xs"
                                            >
                                                <EyeOutlined className="text-xs text-[#1F3D99]" />
                                                <span>{t('admin.wallets.actions.viewTransactions')}</span>
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Table Footer with custom pagination style matching screenshot */}
                <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-500 bg-white">
                    <div>
                        {t('admin.wallets.totalWalletsText', { total: displayWallets.length })}
                    </div>

                    <div className="flex items-center gap-3">
                        <Pagination
                            current={walletPage}
                            pageSize={walletPageSize}
                            total={displayWallets.length}
                            onChange={(page: number, pageSize: number) => {
                                setWalletPage(page);
                                setWalletPageSize(pageSize);
                            }}
                            showSizeChanger={false}
                            className="admin-custom-pagination"
                        />

                        {/* Page Size Select */}
                        <Select
                            value={walletPageSize}
                            onChange={(val) => {
                                setWalletPageSize(val);
                                setWalletPage(1);
                            }}
                            className="w-28 text-xs [&_.ant-select-selector]:!rounded-lg shadow-2xs"
                            options={[
                                { value: 10, label: t('adm.common.perPage', { count: 10 }) },
                                { value: 20, label: t('adm.common.perPage', { count: 20 }) },
                                { value: 50, label: t('adm.common.perPage', { count: 50 }) },
                            ]}
                        />
                    </div>
                </div>
            </div>
        </div>
    );

    const ledgerColumns: ColumnsType<PlatformLedgerItem> = [
        {
            title: t('admin.wallets.ledger.cols.time'),
            dataIndex: 'createdAt',
            key: 'createdAt',
            width: 155,
            render: (val: string) => (
                <span className="text-xs text-slate-600 tabular-nums">
                    {dayjs(val).format('HH:mm DD/MM/YYYY')}
                </span>
            ),
        },
        {
            title: t('admin.wallets.ledger.cols.type'),
            dataIndex: 'entryType',
            key: 'entryType',
            width: 155,
            render: (val: string) => (
                <StatusPill tone="success">
                    {t(`admin.wallets.ledger.entryTypes.${val}`, { defaultValue: val })}
                </StatusPill>
            ),
        },
        {
            title: t('admin.wallets.ledger.cols.roomRef'),
            key: 'roomRef',
            render: (_: unknown, row: PlatformLedgerItem) => (
                <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate max-w-[240px]">
                        {row.roomTitle || `${row.refType} #${row.refId.slice(0, 8)}`}
                    </div>
                    <div className="text-[11px] font-mono text-slate-400">
                        {row.refType} · {row.refId.slice(0, 8)}...
                    </div>
                </div>
            ),
        },
        {
            title: t('admin.wallets.ledger.cols.payer'),
            key: 'payer',
            render: (_: unknown, row: PlatformLedgerItem) => (
                <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-800 truncate max-w-[180px]">
                        {row.creatorName || '—'}
                    </div>
                    {row.creatorEmail && (
                        <div className="text-[11px] text-slate-400 truncate max-w-[180px]">
                            {row.creatorEmail}
                        </div>
                    )}
                </div>
            ),
        },
        {
            title: t('admin.wallets.ledger.cols.depositAmount'),
            dataIndex: 'depositAmount',
            key: 'depositAmount',
            align: 'right',
            render: (val: number | null | undefined) => (
                <span className="text-xs font-medium text-slate-700 tabular-nums">
                    {val != null ? `${Number(val).toLocaleString(locale)} ${currencySuffix}` : '—'}
                </span>
            ),
        },
        {
            title: t('admin.wallets.ledger.cols.landlordPayout'),
            dataIndex: 'landlordPayoutAmount',
            key: 'landlordPayoutAmount',
            align: 'right',
            render: (val: number | null | undefined) => (
                <span className="text-xs font-medium text-slate-700 tabular-nums">
                    {val != null ? `${Number(val).toLocaleString(locale)} ${currencySuffix}` : '—'}
                </span>
            ),
        },
        {
            title: t('admin.wallets.ledger.cols.platformFee'),
            dataIndex: 'amount',
            key: 'amount',
            align: 'right',
            render: (val: number) => (
                <span className="text-xs font-bold text-emerald-700 tabular-nums">
                    +{Number(val || 0).toLocaleString(locale)} {currencySuffix}
                </span>
            ),
        },
    ];

    const ledgerTab = (
        <div className="space-y-4">
            <KpiStrip
                items={[
                    {
                        label: t('admin.wallets.ledger.kpis.totalFee'),
                        value: (
                            <span className="text-emerald-700">
                                +{Number(ledgerData.totals.amount || 0).toLocaleString(locale)} {currencySuffix}
                            </span>
                        ),
                    },
                    {
                        label: t('admin.wallets.ledger.kpis.entriesCount'),
                        value: ledgerData.totals.entries,
                    },
                    {
                        label: t('admin.wallets.ledger.kpis.depositVolume'),
                        value: `${Number(ledgerData.totalDepositVolume || 0).toLocaleString(locale)} ${currencySuffix}`,
                    },
                    {
                        label: t('admin.wallets.ledger.kpis.landlordPayout'),
                        value: `${Number(ledgerData.totalLandlordPayout || 0).toLocaleString(locale)} ${currencySuffix}`,
                    },
                ]}
            />

            <div className="bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                        <h3 className="text-sm font-bold text-slate-900 m-0">
                            {t('admin.wallets.ledger.title')}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5 mb-0">
                            {t('admin.wallets.ledger.subtitle')}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <RangePicker
                            value={ledgerDateRange}
                            onChange={(dates) => setLedgerDateRange(dates)}
                            format="DD/MM/YYYY"
                            placeholder={[
                                t('adm.wallets.queue.startDate'),
                                t('adm.wallets.queue.endDate'),
                            ]}
                            className="rounded-xl text-xs"
                        />
                        <Button
                            icon={<ReloadOutlined />}
                            onClick={() => loadPlatformLedger(ledgerPagination.page || 1)}
                            className="rounded-xl text-xs"
                        >
                            {t('adm.wallets.queue.refreshBtn')}
                        </Button>
                    </div>
                </div>

                <Table
                    columns={ledgerColumns}
                    dataSource={ledgerData.items}
                    rowKey="id"
                    loading={ledgerLoading}
                    locale={{
                        emptyText: t('admin.wallets.ledger.empty'),
                    }}
                    pagination={{
                        current: ledgerPagination.page,
                        pageSize: ledgerPagination.limit || 20,
                        total: ledgerPagination.total,
                        showTotal: (total) => t('admin.wallets.ledger.totalText', { total }),
                        onChange: (page) => loadPlatformLedger(page),
                    }}
                    scroll={{ x: 920 }}
                />
            </div>
        </div>
    );

    return (
        <div>
            <PageHeader
                title={t('admin.wallets.title')}
                description={t('adm.wallets.subtitle')}
            />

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
                    {
                        key: 'ledger',
                        label: (
                            <span className="inline-flex items-center gap-1.5">
                                {t('admin.wallets.tabs.platformLedger')}
                                {ledgerData.totals.entries > 0 && (
                                    <StatusPill tone="success">{ledgerData.totals.entries}</StatusPill>
                                )}
                            </span>
                        ),
                        children: ledgerTab,
                    },
                ]}
            />

            {/* Transaction Drawer */}
            <Drawer
                open={drawerOpen}
                onClose={() => {
                    setDrawerOpen(false);
                    setSelectedWallet(null);
                }}
                width={760}
                closable={false}
                title={null}
                styles={{ body: { padding: 0 } }}
            >
                {selectedWallet && (
                    <div className="flex flex-col h-full bg-[#FAFAFA] text-slate-800">
                        {/* Drawer Header */}
                        <div className="flex items-center gap-3 px-6 py-4 bg-white border-b border-slate-100">
                            <button
                                type="button"
                                onClick={() => {
                                    setDrawerOpen(false);
                                    setSelectedWallet(null);
                                }}
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                            >
                                <CloseOutlined className="text-sm" />
                            </button>
                            <h2 className="text-lg font-bold text-slate-900 m-0">{t('admin.wallets.drawer.title')}</h2>
                        </div>

                        <div className="p-6 space-y-4 flex-1 overflow-y-auto">
                            {/* User Profile Card */}
                            <div className="bg-white rounded-xl border border-slate-100 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
                                {/* Left: Avatar, Name, Email */}
                                <div className="flex items-center gap-3.5">
                                    <div
                                        className={`w-12 h-12 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${getWalletAvatarStyle(
                                            selectedWallet.user.fullName,
                                            selectedWallet.user.role
                                        )}`}
                                    >
                                        {selectedWallet.user.fullName ? selectedWallet.user.fullName.trim().charAt(0).toUpperCase() : 'U'}
                                    </div>
                                    <div className="min-w-0">
                                        <h3 className="text-base font-bold text-slate-900 m-0 tracking-tight leading-snug truncate">
                                            {selectedWallet.user.fullName}
                                        </h3>
                                        <p className="text-xs text-slate-400 m-0 mt-0.5 truncate max-w-[260px]">
                                            {selectedWallet.user.email}
                                        </p>
                                    </div>
                                </div>

                                {/* Right: Role & Current Balance */}
                                <div className="flex items-center gap-8 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                                    <div>
                                        <div className="text-xs font-medium text-slate-400 mb-1">{t('admin.wallets.drawer.role')}</div>
                                        <div>{renderRoleBadge(selectedWallet.user.role)}</div>
                                    </div>

                                    <div>
                                        <div className="text-xs font-medium text-slate-400 mb-1">{t('admin.wallets.drawer.currentBalance')}</div>
                                        <div className="text-xl font-bold text-slate-900 tracking-tight tabular-nums">
                                            {Number(selectedWallet.balance).toLocaleString(locale)} {currencySuffix}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Sub-tabs and Dropdown Filters */}
                            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                                {/* Left: Sub-tabs */}
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setDrawerTab('all');
                                            setTxTypeFilter(undefined);
                                            setTxStatusFilter(undefined);
                                        }}
                                        className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                                            drawerTab === 'all'
                                                ? 'bg-[#EBF2FF] text-[#1F3D99] shadow-2xs'
                                                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                                        }`}
                                    >
                                        {t('admin.wallets.filters.allTransactions')}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setDrawerTab('pending_withdraw');
                                            setTxTypeFilter('WITHDRAW');
                                            setTxStatusFilter('PENDING');
                                        }}
                                        className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                                            drawerTab === 'pending_withdraw'
                                                ? 'bg-[#EBF2FF] text-[#1F3D99] shadow-2xs'
                                                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                                        }`}
                                    >
                                        {t('admin.wallets.filters.pendingWithdraw')}
                                    </button>
                                </div>

                                {/* Right: Dropdowns */}
                                <div className="flex items-center gap-2">
                                    <Select
                                        value={txTypeFilter || 'ALL'}
                                        onChange={(val) => setTxTypeFilter(val === 'ALL' ? undefined : val)}
                                        className="w-36 text-xs [&_.ant-select-selector]:!rounded-lg shadow-2xs"
                                        options={[
                                            { value: 'ALL', label: t('adm.wallets.drawer.txTypeLabel') },
                                            { value: 'DEPOSIT', label: t('admin.wallets.txType.DEPOSIT') },
                                            { value: 'WITHDRAW', label: t('admin.wallets.txType.WITHDRAW') },
                                            { value: 'TRANSFER', label: t('admin.wallets.txType.TRANSFER') },
                                            { value: 'PREORDER', label: t('admin.wallets.txType.PREORDER') },
                                            { value: 'REFUND', label: t('admin.wallets.txType.REFUND') },
                                            { value: 'PAYMENT', label: t('admin.wallets.txType.PAYMENT') },
                                        ]}
                                    />

                                    <Select
                                        value={txStatusFilter || 'ALL'}
                                        onChange={(val) => setTxStatusFilter(val === 'ALL' ? undefined : val)}
                                        className="w-32 text-xs [&_.ant-select-selector]:!rounded-lg shadow-2xs"
                                        options={[
                                            { value: 'ALL', label: t('admin.wallets.txTable.status') },
                                            { value: 'PENDING', label: t('adm.wallets.queue.pendingApproval') },
                                            { value: 'SUCCESS', label: t('admin.wallets.txStatus.SUCCESS') },
                                            { value: 'FAILED', label: t('admin.wallets.txStatus.FAILED') },
                                            { value: 'CANCELLED', label: t('admin.wallets.txStatus.CANCELLED') },
                                        ]}
                                    />
                                </div>
                            </div>

                            {/* Transactions Table & Empty State */}
                            <div className="bg-white rounded-xl border border-slate-100 shadow-2xs overflow-hidden">
                                {txLoading ? (
                                    <div className="py-20 text-center">
                                        <Spin />
                                    </div>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left text-xs">
                                            <thead>
                                                <tr className="text-slate-500 font-medium border-b border-slate-100 bg-white">
                                                    <th className="py-3 px-4 font-medium text-slate-600">{t('adm.wallets.drawer.txTypeLabel')}</th>
                                                    <th className="py-3 px-4 font-medium text-slate-600">{t('admin.wallets.txTable.amount')}</th>
                                                    <th className="py-3 px-4 font-medium text-slate-600">{t('admin.wallets.txTable.status')}</th>
                                                    <th className="py-3 px-4 font-medium text-slate-600">{t('admin.wallets.txTable.time')}</th>
                                                    <th className="py-3 px-4 font-medium text-slate-600">{t('admin.wallets.txTable.description')}</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {displayTransactions.length === 0 ? (
                                                    <tr>
                                                        <td colSpan={5} className="py-20 text-center">
                                                            <div className="flex flex-col items-center justify-center">
                                                                {/* Cute Wallet Illustration matching screenshot */}
                                                                <div className="w-20 h-20 mb-3 flex items-center justify-center">
                                                                    <svg width="72" height="72" viewBox="0 0 72 72" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                                        <rect x="23" y="15" width="26" height="15" rx="3.5" fill="#93C5FD" />
                                                                        <path d="M23 21H49" stroke="#60A5FA" strokeWidth="1.5" />
                                                                        <rect x="15" y="24" width="42" height="30" rx="8" fill="#DBEAFE" />
                                                                        <path d="M40 33C40 31.3431 41.3431 30 43 30H57V44H43C41.3431 44 40 42.6569 40 41V33Z" fill="#EFF6FF" />
                                                                        <circle cx="45" cy="37" r="2.5" fill="#3B82F6" />
                                                                        <path d="M55 14L57 11" stroke="#60A5FA" strokeWidth="2.5" strokeLinecap="round" />
                                                                        <path d="M59 18L63 18" stroke="#60A5FA" strokeWidth="2.5" strokeLinecap="round" />
                                                                        <path d="M57 23L60 25" stroke="#60A5FA" strokeWidth="2.5" strokeLinecap="round" />
                                                                    </svg>
                                                                </div>
                                                                <h4 className="text-base font-bold text-slate-800 m-0 mb-1.5">
                                                                    {t('adm.wallets.drawer.emptyTitle')}
                                                                </h4>
                                                                <p className="text-xs text-slate-400 m-0">
                                                                    {t('adm.wallets.drawer.emptyDesc')}
                                                                </p>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ) : (
                                                    displayTransactions.map((tx) => (
                                                        <tr key={tx.id} className="hover:bg-slate-50/70 border-b border-slate-50 transition-colors">
                                                            <td className="py-3 px-4 whitespace-nowrap">
                                                                <span className={`inline-block px-2.5 py-0.5 rounded text-[11px] font-semibold ${
                                                                    tx.transaction_type === 'DEPOSIT'
                                                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                                                                        : tx.transaction_type === 'WITHDRAW'
                                                                        ? 'bg-amber-50 text-amber-700 border border-amber-100'
                                                                        : 'bg-blue-50 text-blue-700 border border-blue-100'
                                                                }`}>
                                                                    {TX_TYPE_MAP[tx.transaction_type]
                                                                        ? t(`admin.wallets.txType.${tx.transaction_type}`)
                                                                        : tx.transaction_type}
                                                                </span>
                                                            </td>
                                                            <td className="py-3 px-4 whitespace-nowrap font-semibold tabular-nums text-slate-900">
                                                                {Number(tx.amount).toLocaleString(locale)} {currencySuffix}
                                                            </td>
                                                            <td className="py-3 px-4 whitespace-nowrap">
                                                                <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                                                                    tx.status === 'SUCCESS'
                                                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                                                                        : tx.status === 'PENDING'
                                                                        ? 'bg-amber-50 text-amber-700 border border-amber-100'
                                                                        : 'bg-rose-50 text-rose-700 border border-rose-100'
                                                                }`}>
                                                                    {tx.status === 'PENDING'
                                                                        ? t('adm.wallets.queue.pendingApproval')
                                                                        : TX_STATUS_MAP[tx.status]
                                                                        ? t(`admin.wallets.txStatus.${tx.status}`)
                                                                        : tx.status}
                                                                </span>
                                                            </td>
                                                            <td className="py-3 px-4 whitespace-nowrap text-slate-500 tabular-nums">
                                                                {dayjs(tx.createdAt).format('HH:mm DD/MM/YYYY')}
                                                            </td>
                                                            <td className="py-3 px-4 text-slate-600 truncate max-w-[200px]" title={tx.description || ''}>
                                                                {tx.description || '-'}
                                                            </td>
                                                        </tr>
                                                    ))
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>

                            {/* Table Footer: outside container */}
                            <div className="text-xs text-slate-400 font-medium px-1">
                                {t('adm.wallets.drawer.txCount', { count: displayTransactions.length })}
                            </div>
                        </div>
                    </div>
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
