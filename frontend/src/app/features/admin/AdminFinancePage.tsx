import { useEffect, useMemo, useState } from 'react';
import {
    App,
    Alert,
    Button,
    Drawer,
    Grid,
    Input,
    Modal,
    Select,
    Space,
    Table,
    Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useTranslation } from 'react-i18next';
import {
    Bar,
    BarChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import {
    cancelPendingPaymentOrder,
    getFinanceReconciliation,
    getFinanceSummary,
    getPendingPaymentOrders,
    runPreorderReconciliationNow,
    type FinanceSummaryData,
    type PendingOrderPurpose,
    type PendingPaymentOrderItem,
    type ReconciliationItem,
} from './shared/admin-api';
import { PageHeader } from './shared/PageHeader';
import { StatusPill } from './shared/StatusPill';
import { KpiStrip } from './shared/KpiStrip';

const { Text } = Typography;

function formatMoney(value: number | string | null | undefined) {
    const amount = Number(value || 0);
    return `${amount.toLocaleString('vi-VN')} đ`;
}

export function AdminFinancePage() {
    const { t } = useTranslation();
    const { message } = App.useApp();
    const screens = Grid.useBreakpoint();
    const [from, setFrom] = useState('');
    const [to, setTo] = useState('');

    const [summary, setSummary] = useState<FinanceSummaryData | null>(null);
    const [mismatches, setMismatches] = useState<ReconciliationItem[]>([]);
    const [summaryByType, setSummaryByType] = useState<Record<string, number>>({});
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(20);
    const [total, setTotal] = useState(0);
    const [pendingPurpose, setPendingPurpose] = useState<PendingOrderPurpose>('ALL');
    const [pendingSearch, setPendingSearch] = useState('');
    const [pendingOrders, setPendingOrders] = useState<PendingPaymentOrderItem[]>([]);
    const [pendingPage, setPendingPage] = useState(1);
    const [pendingPageSize, setPendingPageSize] = useState(10);
    const [pendingTotal, setPendingTotal] = useState(0);
    const [pendingByPurpose, setPendingByPurpose] = useState<Record<string, { count: number; amount: number }>>({});
    const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
    const [reconcileLoading, setReconcileLoading] = useState(false);
    const [cancelModalOpen, setCancelModalOpen] = useState(false);
    const [cancelReason, setCancelReason] = useState('');
    const [cancelTarget, setCancelTarget] = useState<PendingPaymentOrderItem | null>(null);
    const [pendingDrawerOpen, setPendingDrawerOpen] = useState(false);

    const loadData = async (nextPage = page, nextPageSize = pageSize) => {
        setLoading(true);
        const [summaryData, reconcileData] = await Promise.all([
            getFinanceSummary({ from: from || undefined, to: to || undefined }),
            getFinanceReconciliation({
                from: from || undefined,
                to: to || undefined,
                page: nextPage,
                limit: nextPageSize,
            }),
        ]);
        setSummary(summaryData);
        setMismatches(reconcileData.data?.mismatches || []);
        setSummaryByType(reconcileData.data?.summary.byType || {});
        setTotal(reconcileData.pagination.total || 0);
        setLoading(false);
    };

    const loadPendingData = async (nextPage = pendingPage, nextPageSize = pendingPageSize) => {
        setLoading(true);
        const pendingData = await getPendingPaymentOrders({
            page: nextPage,
            limit: nextPageSize,
            purpose: pendingPurpose,
            search: pendingSearch || undefined,
            sortBy: 'createdAt',
            order: 'desc',
            createdAfter: from || undefined,
            createdBefore: to || undefined,
        });
        setPendingOrders(pendingData.data?.items || []);
        setPendingByPurpose(pendingData.data?.summary.byPurpose || {});
        setPendingTotal(pendingData.pagination.total || 0);
        setLoading(false);
    };

    useEffect(() => {
        void loadData(1, pageSize);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        setPendingPage(1);
        void loadPendingData(1, pendingPageSize);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pendingPurpose]);

    const mismatchTypeTags = useMemo(
        () =>
            Object.entries(summaryByType).map(([type, count]) => (
                <StatusPill key={type} tone="warning">
                    {type}: {count}
                </StatusPill>
            )),
        [summaryByType]
    );

    const paymentStatusTags = useMemo(() => {
        const byStatus = summary?.kpis.paymentOrdersByStatus || {};
        return Object.entries(byStatus).map(([status, payload]) => (
            <StatusPill key={status} tone={status === 'SUCCESS' ? 'success' : status === 'PENDING' ? 'warning' : 'default'}>
                <span className="tabular-nums">{status}: {payload.count} | {formatMoney(payload.amount)}</span>
            </StatusPill>
        ));
    }, [summary]);

    const chartData = useMemo(() => {
        if (!summary) return [];
        return [
            {
                name: t('admin.finance.charts.deposit'),
                amount: Number(summary.kpis.preorderDeposits.successAmount || 0),
            },
            {
                name: t('admin.finance.charts.topup'),
                amount: Number(summary.kpis.walletTopups.successAmount || 0),
            },
            {
                name: t('admin.finance.charts.vip'),
                amount: Number(summary.kpis.vipPurchases.successAmount || 0),
            },
            {
                name: t('admin.finance.charts.platformFee'),
                amount: Number(summary.kpis.platformFees.amount || 0),
            },
            {
                name: t('admin.finance.charts.refund'),
                amount: Number(summary.kpis.refunds.completedAmount || 0),
            },
        ];
    }, [summary, t]);

    const pendingDrawerSize = useMemo(() => (screens.lg ? 'large' : 'default'), [screens.lg]);

    const columns: ColumnsType<ReconciliationItem> = [
        {
            title: 'Mismatch',
            dataIndex: 'type',
            key: 'type',
            width: 280,
            render: (value: string) => <StatusPill tone="error">{value}</StatusPill>,
        },
        {
            title: t('admin.finance.table.preorder'),
            key: 'preorder',
            render: (_, row) =>
                row.preorder ? (
                    <div className="text-sm">
                        <div className="font-mono text-xs">ID: {row.preorder.id}</div>{/* taste-skill-ignore: transaction IDs/refs are monospace by spec */}
                        <div>Status: {row.preorder.status}</div>
                        <div>Payment: {row.preorder.payment_status}</div>
                        <div className="tabular-nums">Deposit: {formatMoney(row.preorder.deposit_amount)}</div>
                    </div>
                ) : (
                    <Text type="secondary">N/A</Text>
                ),
        },
        {
            title: t('admin.finance.table.paymentOrder'),
            key: 'order',
            render: (_, row) =>
                row.order ? (
                    <div className="text-sm">
                        <div className="font-mono text-xs">TxnRef: {row.order.vnp_txn_ref}</div>{/* taste-skill-ignore: transaction IDs/refs are monospace by spec */}
                        <div>Status: {row.order.status}</div>
                        <div className="tabular-nums">Amount: {formatMoney(row.order.amount)}</div>
                        <div>Ref: {row.order.ref_type || 'N/A'} / {row.order.ref_id || 'N/A'}</div>
                    </div>
                ) : (
                    <Text type="secondary">N/A</Text>
                ),
        },
    ];

    const pendingColumns: ColumnsType<PendingPaymentOrderItem> = [
        {
            title: 'Loại đơn',
            key: 'purpose',
            width: 170,
            render: (_, row) => (
                <Space orientation="vertical" size={0}>
                    <StatusPill>{row.purpose}</StatusPill>
                    <Text type="secondary">{row.source}</Text>
                </Space>
            ),
        },
        {
            title: 'Người dùng',
            key: 'user',
            render: (_, row) => (
                <Space orientation="vertical" size={0}>
                    <Text strong>{row.user.fullName || 'N/A'}</Text>
                    <Text type="secondary">{row.user.email || 'N/A'}</Text>
                </Space>
            ),
        },
        {
            title: 'Mã giao dịch',
            key: 'txn',
            render: (_, row) => (
                <Space orientation="vertical" size={0}>
                    <Text className="font-mono text-xs">{row.orderCode || row.id}</Text>{/* taste-skill-ignore: transaction IDs/refs are monospace by spec */}
                    <Text type="secondary">
                        {row.refType ? `${row.refType}/${row.refId || 'N/A'}` : row.walletId || 'N/A'}
                    </Text>
                </Space>
            ),
        },
        {
            title: 'Số tiền',
            dataIndex: 'amount',
            key: 'amount',
            width: 150,
            align: 'right',
            render: (value: number) => <span className="whitespace-nowrap tabular-nums">{formatMoney(value)}</span>,
        },
        {
            title: 'Trạng thái',
            key: 'status',
            width: 180,
            render: (_, row) => (
                <Space orientation="vertical" size={0}>
                    <StatusPill tone="warning">{row.status}</StatusPill>
                    <Text type="secondary">
                        {row.waitingHours}h · {row.agingBucket}
                    </Text>
                </Space>
            ),
        },
        {
            title: 'Thao tác',
            key: 'actions',
            width: 160,
            align: 'right',
            render: (_, row) => (
                <Button
                    size="small"
                    type="text"
                    danger
                    loading={actionLoadingId === row.id}
                    onClick={() => {
                        setCancelTarget(row);
                        setCancelReason('');
                        setCancelModalOpen(true);
                    }}
                >
                    Hủy pending
                </Button>
            ),
        },
    ];

    return (
        <div>
            <PageHeader title={t('admin.finance.title')} description={t('admin.finance.subtitle')} />

            <div className="mb-6.5 flex flex-wrap items-center gap-2.5">
                <Input
                    type="date"
                    value={from}
                    onChange={(e) => setFrom(e.target.value)}
                    placeholder={t('admin.finance.filters.from')}
                    className="w-[180px]"
                />
                <Input
                    type="date"
                    value={to}
                    onChange={(e) => setTo(e.target.value)}
                    placeholder={t('admin.finance.filters.to')}
                    className="w-[180px]"
                />
                <Button
                    type="primary"
                    onClick={() => {
                        setPage(1);
                        void loadData(1, pageSize);
                        if (pendingDrawerOpen) {
                            setPendingPage(1);
                            void loadPendingData(1, pendingPageSize);
                        }
                    }}
                    loading={loading}
                >
                    {t('admin.finance.filters.apply')}
                </Button>
            </div>

            <div className="space-y-4">
                <KpiStrip
                    items={[
                        { label: t('admin.finance.kpis.platformFees'), value: formatMoney(summary?.kpis.platformFees.amount) },
                        { label: t('admin.finance.kpis.preorderDeposits'), value: formatMoney(summary?.kpis.preorderDeposits.successAmount) },
                        { label: t('admin.finance.kpis.walletTopups'), value: formatMoney(summary?.kpis.walletTopups.successAmount) },
                    ]}
                />
                <KpiStrip
                    items={[
                        { label: t('admin.finance.kpis.refunds'), value: formatMoney(summary?.kpis.refunds.completedAmount) },
                        {
                            label: t('admin.finance.kpis.pendingOrders'),
                            value: formatMoney(summary?.kpis.pendingPaymentAmount || 0),
                            sub: (
                                <span className="flex flex-wrap items-center gap-x-2.5">
                                    <span className="tabular-nums">Số đơn đang chờ: {summary?.kpis.pendingPaymentOrders || 0}</span>
                                    <Button
                                        type="link"
                                        size="small"
                                        className="!px-0"
                                        onClick={() => {
                                            setPendingDrawerOpen(true);
                                            setPendingPage(1);
                                            void loadPendingData(1, pendingPageSize);
                                        }}
                                    >
                                        Xem pending payments
                                    </Button>
                                </span>
                            ),
                        },
                        { label: t('admin.finance.kpis.vipPurchases'), value: formatMoney(summary?.kpis.vipPurchases.successAmount) },
                    ]}
                />
            </div>

            <section className="mt-6.5 rounded-lg border border-border p-5">
                <h2 className="m-0 text-sm font-semibold text-foreground sm:text-base">Trạng thái thanh toán</h2>
                <div className="mt-4">
                    {paymentStatusTags.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">{paymentStatusTags}</div>
                    ) : (
                        <p className="m-0 text-sm text-muted-foreground">Chưa có dữ liệu trạng thái trong khoảng thời gian đã chọn.</p>
                    )}
                </div>
            </section>

            <section className="mt-4 rounded-lg border border-border p-5">
                <h2 className="m-0 text-sm font-semibold text-foreground sm:text-base">{t('admin.finance.charts.title')}</h2>
                <div className="mt-4">
                    <ResponsiveContainer width="100%" height={260}>
                        <BarChart data={chartData} margin={{ top: 4, right: 8, bottom: 0, left: 8 }}>
                            <CartesianGrid vertical={false} stroke="#EFEFF1" />
                            <XAxis
                                dataKey="name"
                                axisLine={{ stroke: '#D4D4D8' }}
                                tickLine={false}
                                tick={{ fontSize: 12, fill: '#5C5C66' }}
                            />
                            <YAxis
                                axisLine={false}
                                tickLine={false}
                                width={72}
                                tick={{ fontSize: 12, fill: '#5C5C66' }}
                                tickFormatter={(v: number) => Number(v).toLocaleString('vi-VN')}
                            />
                            <Tooltip cursor={{ fill: '#F7F7F8' }} formatter={(value) => formatMoney(Number(value || 0))} />
                            <Bar dataKey="amount" name={t('admin.finance.charts.amount')} fill="#1F3D99" maxBarSize={42} radius={[2, 2, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </section>

            <section className="mt-6.5">
                <h2 className="m-0 mb-3 text-sm font-semibold text-foreground sm:text-base">{t('admin.finance.reconciliation.title')}</h2>
                {mismatchTypeTags.length > 0 ? (
                    <div className="mb-4 flex flex-wrap gap-1.5">{mismatchTypeTags}</div>
                ) : (
                    <Alert type="success" showIcon title={t('admin.finance.reconciliation.noMismatch')} className="mb-4" />
                )}

                <Table
                    rowKey={(row) => `${row.type}-${row.order?.id || 'no-order'}-${row.preorder?.id || 'no-preorder'}`}
                    columns={columns}
                    dataSource={mismatches}
                    loading={loading}
                    pagination={{
                        current: page,
                        pageSize,
                        total,
                        showSizeChanger: true,
                        onChange: (nextPage, nextPageSize) => {
                            setPage(nextPage);
                            setPageSize(nextPageSize);
                            void loadData(nextPage, nextPageSize);
                        },
                    }}
                    scroll={{ x: 960 }}
                />
            </section>

            <Drawer
                title="Pending Payments"
                placement="right"
                size={pendingDrawerSize}
                onClose={() => setPendingDrawerOpen(false)}
                open={pendingDrawerOpen}
                extra={
                    <Button
                        loading={reconcileLoading}
                        onClick={async () => {
                            setReconcileLoading(true);
                            const res = await runPreorderReconciliationNow(100);
                            if (res.success) {
                                const summary = res.data?.summary;
                                message.success(
                                    summary
                                        ? `Reconcile xong: scanned=${summary.scanned}, fixed=${summary.fixed}, skipped=${summary.skipped}, errors=${summary.errors}`
                                        : res.message
                                );
                                void loadData(page, pageSize);
                                void loadPendingData(pendingPage, pendingPageSize);
                            } else {
                                message.error(res.message);
                            }
                            setReconcileLoading(false);
                        }}
                    >
                        Chạy Reconcile Ngay
                    </Button>
                }
            >
                <Space wrap className="mb-4">
                    <Select
                        value={pendingPurpose}
                        onChange={(value) => setPendingPurpose(value)}
                        style={{ width: 220 }}
                        options={[
                            { value: 'ALL', label: 'Tất cả' },
                            { value: 'PREORDER_DEPOSIT', label: 'Preorder Deposit' },
                            { value: 'WALLET_TOPUP', label: 'Wallet Topup' },
                            { value: 'WITHDRAWAL', label: 'Withdrawal' },
                            { value: 'VIP_PURCHASE', label: 'VIP Purchase' },
                        ]}
                    />
                    <Input.Search
                        value={pendingSearch}
                        onChange={(e) => setPendingSearch(e.target.value)}
                        onSearch={() => {
                            setPendingPage(1);
                            void loadPendingData(1, pendingPageSize);
                        }}
                        placeholder="Tìm theo user/email/mã giao dịch"
                        style={{ width: 320, maxWidth: '100%' }}
                        allowClear
                    />
                    <Button
                        onClick={() => {
                            setPendingPage(1);
                            void loadPendingData(1, pendingPageSize);
                        }}
                    >
                        Refresh
                    </Button>
                </Space>

                <div className="mb-4 flex flex-wrap gap-1.5">
                    {Object.entries(pendingByPurpose).map(([type, payload]) => (
                        <StatusPill key={type} tone="warning">
                            <span className="tabular-nums">{type}: {payload.count} | {formatMoney(payload.amount)}</span>
                        </StatusPill>
                    ))}
                </div>

                <Table
                    rowKey={(row) => `${row.source}-${row.id}`}
                    columns={pendingColumns}
                    dataSource={pendingOrders}
                    loading={loading}
                    pagination={{
                        current: pendingPage,
                        pageSize: pendingPageSize,
                        total: pendingTotal,
                        showSizeChanger: true,
                        onChange: (nextPage, nextPageSize) => {
                            setPendingPage(nextPage);
                            setPendingPageSize(nextPageSize);
                            void loadPendingData(nextPage, nextPageSize);
                        },
                    }}
                    scroll={{ x: 960 }}
                />
            </Drawer>

            <Modal
                title="Xác nhận hủy đơn pending"
                open={cancelModalOpen}
                onCancel={() => {
                    if (actionLoadingId) return;
                    setCancelModalOpen(false);
                    setCancelTarget(null);
                    setCancelReason('');
                }}
                onOk={async () => {
                    if (!cancelTarget) return;
                    setActionLoadingId(cancelTarget.id);
                    const source = cancelTarget.source === 'PAYMENT_ORDER' ? 'PAYMENT_ORDER' : 'WALLET_TRANSACTION';
                    const res = await cancelPendingPaymentOrder(source, cancelTarget.id, cancelReason);
                    if (res.success) {
                        message.success(res.message);
                        setCancelModalOpen(false);
                        setCancelTarget(null);
                        setCancelReason('');
                        void loadPendingData(pendingPage, pendingPageSize);
                        void loadData(page, pageSize);
                    } else {
                        message.error(res.message);
                    }
                    setActionLoadingId(null);
                }}
                okText="Xác nhận hủy"
                cancelText="Đóng"
                okButtonProps={{ danger: true, loading: Boolean(actionLoadingId) }}
                destroyOnHidden
            >
                <Space orientation="vertical" style={{ width: '100%' }}>
                    <Text>
                        Bạn sắp hủy đơn: <Text strong>{cancelTarget?.orderCode || cancelTarget?.id || 'N/A'}</Text>
                    </Text>
                    <Input.TextArea
                        value={cancelReason}
                        onChange={(e) => setCancelReason(e.target.value)}
                        placeholder="Nhập lý do hủy (không bắt buộc)"
                        maxLength={180}
                        showCount
                        autoSize={{ minRows: 3, maxRows: 5 }}
                    />
                </Space>
            </Modal>
        </div>
    );
}
