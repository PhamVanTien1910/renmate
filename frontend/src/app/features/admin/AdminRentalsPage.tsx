import { useEffect, useState } from 'react';
import {
    Table,
    Input,
    Select,
    Button,
    Space,
    Modal,
    message,
    Popconfirm,
    Tooltip,
    Descriptions,
} from 'antd';
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table';
import {
    SearchOutlined,
    EyeOutlined,
    DeleteOutlined,
} from '@ant-design/icons';
import {
    getRentals,
    getRentalById,
    updateRentalStatus,
    deleteRental,
    getRentalStats,
    type Rental,
    type RentalStats,
    type PaginationInfo,
} from './shared/admin-api';
import { useTranslation } from 'react-i18next';
import { PageHeader } from './shared/PageHeader';
import { StatusPill } from './shared/StatusPill';
import { KpiStrip } from './shared/KpiStrip';

const { Option } = Select;

const STATUS_OPTIONS = [
    { value: 'AVAILABLE', color: 'success' },
    { value: 'UNAVAILABLE', color: 'processing' },
    { value: 'HIDDEN', color: 'default' },
    { value: 'VIOLATE', color: 'error' },
    { value: 'PENDING', color: 'warning' },
    { value: 'SUSPEND', color: 'default' },
];

export function AdminRentalsPage() {
    const { t } = useTranslation();
    const [rentals, setRentals] = useState<Rental[]>([]);
    const [stats, setStats] = useState<RentalStats | null>(null);
    const [pagination, setPagination] = useState<PaginationInfo>({
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0,
    });
    const [loading, setLoading] = useState(true);

    // Filters
    const [search, setSearch] = useState('');
    const [appliedSearch, setAppliedSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<string | undefined>();

    // Detail Modal
    const [viewingRental, setViewingRental] = useState<Rental | null>(null);
    const [detailLoading, setDetailLoading] = useState(false);

    // Initial load and filter changes
    useEffect(() => {
        let cancelled = false;
        const fetchData = async () => {
            setLoading(true);
            const [rentalsResult, statsData] = await Promise.all([
                getRentals({
                    page: 1,
                    limit: 10,
                    search: appliedSearch || undefined,
                    status: statusFilter,
                }),
                getRentalStats(),
            ]);
            if (!cancelled) {
                setRentals(rentalsResult.data);
                setPagination(rentalsResult.pagination);
                setStats(statsData);
                setLoading(false);
            }
        };
        fetchData();
        return () => { cancelled = true; };
    }, [appliedSearch, statusFilter]);

    const loadRentals = async (page = 1) => {
        setLoading(true);
        const result = await getRentals({
            page,
            limit: 10,
            search: appliedSearch || undefined,
            status: statusFilter,
        });
        setRentals(result.data);
        setPagination(result.pagination);
        setLoading(false);
    };

    const refreshStats = async () => {
        const data = await getRentalStats();
        setStats(data);
    };

    const handleSearch = () => {
        setAppliedSearch(search);
    };

    const handleTableChange = (pag: TablePaginationConfig) => {
        loadRentals(pag.current || 1);
    };

    const handleViewDetail = async (rental: Rental) => {
        setDetailLoading(true);
        try {
            const detail = await getRentalById(rental.id);
            setViewingRental(detail);
        } catch {
            message.error(t('admin.rentals.messages.loadDetailFailed'));
        }
        setDetailLoading(false);
    };

    const statusLabel = (status: string) => t(`admin.rentals.status.${status}`);

    const handleStatusChange = async (rentalId: string, newStatus: string) => {
        const result = await updateRentalStatus(rentalId, newStatus);
        if (result.success) {
            message.success(result.message);
            loadRentals(pagination.page);
            refreshStats();
        } else {
            message.error(result.message);
        }
    };

    const handleDelete = async (rental: Rental) => {
        const result = await deleteRental(rental.id);
        if (result.success) {
            message.success(result.message);
            loadRentals(pagination.page);
            refreshStats();
        } else {
            message.error(result.message);
        }
    };

    const columns: ColumnsType<Rental> = [
        {
            title: t('admin.rentals.table.title'),
            dataIndex: 'title',
            key: 'title',
            render: (title) => (
                <div className="max-w-[260px] truncate font-medium text-foreground">{title}</div>
            ),
        },
        {
            title: t('admin.rentals.table.owner'),
            key: 'owner',
            render: (_, record) => record.owner?.fullName || '-',
        },
        {
            title: t('admin.rentals.table.roomCount'),
            key: 'roomCount',
            align: 'right',
            className: 'tabular-nums',
            render: (_, record) => record.roomCount || record.rooms?.length || 0,
        },
        {
            title: t('admin.rentals.table.location'),
            key: 'location',
            render: (_, record) => {
                const loc = record.location;
                if (!loc) return '-';
                return `${loc.address || ''}${loc.district ? ', ' + loc.district : ''}`;
            },
        },
        {
            title: t('admin.rentals.table.status'),
            dataIndex: 'status',
            key: 'status',
            render: (status, record) => {
                return (
                    <Select
                        value={status}
                        onChange={(val) => handleStatusChange(record.id, val)}
                        className="w-[150px]"
                        size="small"
                    >
                        {STATUS_OPTIONS.map((opt) => (
                            <Option key={opt.value} value={opt.value}>
                                <StatusPill tone={opt.color}>{statusLabel(opt.value)}</StatusPill>
                            </Option>
                        ))}
                    </Select>
                );
            },
        },
        {
            title: t('admin.rentals.table.actions'),
            key: 'actions',
            align: 'right',
            width: 96,
            render: (_, record) => (
                <Space size={4}>
                    <Tooltip title={t('admin.rentals.actions.viewDetail')}>
                        <Button
                            type="text"
                            icon={<EyeOutlined />}
                            onClick={() => handleViewDetail(record)}
                            loading={detailLoading}
                            aria-label={t('admin.rentals.actions.viewDetail')}
                        />
                    </Tooltip>
                    <Popconfirm
                        title={t('admin.rentals.actions.confirmDeleteTitle')}
                        description={t('admin.rentals.actions.confirmDeleteDescription')}
                        onConfirm={() => handleDelete(record)}
                        okText={t('admin.rentals.actions.delete')}
                        cancelText={t('admin.rentals.actions.cancel')}
                        okButtonProps={{ danger: true }}
                    >
                        <Tooltip title={t('admin.rentals.actions.delete')}>
                            <Button
                                type="text"
                                danger
                                icon={<DeleteOutlined />}
                                aria-label={t('admin.rentals.actions.delete')}
                            />
                        </Tooltip>
                    </Popconfirm>
                </Space>
            ),
        },
    ];

    return (
        <div>
            <PageHeader title={t('admin.rentals.title')} />

            {/* Stats */}
            {stats && (
                <KpiStrip
                    className="mb-6.5"
                    items={[
                        { label: t('admin.rentals.stats.total'), value: stats.total },
                        { label: statusLabel('AVAILABLE'), value: stats.byStatus.available || 0 },
                        { label: statusLabel('UNAVAILABLE'), value: stats.byStatus.unavailable || 0 },
                        { label: statusLabel('PENDING'), value: stats.byStatus.pending || 0 },
                        { label: statusLabel('VIOLATE'), value: stats.byStatus.violate || 0 },
                        { label: statusLabel('HIDDEN'), value: stats.byStatus.hidden || 0 },
                    ]}
                />
            )}

            {/* Filters */}
            <div className="mb-4">
                <Space wrap>
                    <Input
                        placeholder={t('admin.rentals.filters.searchPlaceholder')}
                        prefix={<SearchOutlined />}
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        onPressEnter={handleSearch}
                        className="w-[280px] max-w-full"
                        allowClear
                    />
                    <Select
                        placeholder={t('admin.rentals.filters.statusPlaceholder')}
                        value={statusFilter}
                        onChange={setStatusFilter}
                        style={{ width: 180 }}
                        allowClear
                    >
                        {STATUS_OPTIONS.map((opt) => (
                            <Option key={opt.value} value={opt.value}>
                                {statusLabel(opt.value)}
                            </Option>
                        ))}
                    </Select>
                    <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>
                        {t('admin.rentals.filters.searchButton')}
                    </Button>
                </Space>
            </div>

            {/* Table */}
            <Table
                    columns={columns}
                    dataSource={rentals}
                    rowKey="id"
                    loading={loading}
                    pagination={{
                        current: pagination.page,
                        pageSize: pagination.limit,
                        total: pagination.total,
                        showSizeChanger: false,
                        showTotal: (total) => t('admin.rentals.totalText', { total }),
                    }}
                    onChange={handleTableChange}
                    scroll={{ x: 'max-content' }}
                />

            {/* Detail Modal */}
            <Modal
                title={viewingRental?.title}
                open={!!viewingRental}
                onCancel={() => setViewingRental(null)}
                footer={null}
                width={700}
            >
                {viewingRental && (
                    <div>
                        <Descriptions
                            bordered
                            column={2}
                            className="mt-4"
                            size="small"
                        >
                            <Descriptions.Item label={t('admin.rentals.detail.owner')}>
                                {viewingRental.owner?.fullName || '-'}
                            </Descriptions.Item>
                            <Descriptions.Item label={t('admin.rentals.detail.phone')}>
                                {viewingRental.owner?.phone || '-'}
                            </Descriptions.Item>
                            <Descriptions.Item label={t('admin.rentals.detail.location')} span={2}>
                                {viewingRental.location?.address || '-'}
                                {viewingRental.location?.district && `, ${viewingRental.location.district}`}
                                {viewingRental.location?.city && `, ${viewingRental.location.city}`}
                            </Descriptions.Item>
                            <Descriptions.Item label={t('admin.rentals.detail.roomCount')}>
                                {viewingRental.roomCount || viewingRental.rooms?.length || 0}
                            </Descriptions.Item>
                            <Descriptions.Item label={t('admin.rentals.detail.status')}>
                                <StatusPill tone={STATUS_OPTIONS.find(s => s.value === viewingRental.status)?.color}>
                                    {statusLabel(viewingRental.status)}
                                </StatusPill>
                            </Descriptions.Item>
                            <Descriptions.Item label={t('admin.rentals.detail.description')} span={2}>
                                {viewingRental.description || '-'}
                            </Descriptions.Item>
                        </Descriptions>
                    </div>
                )}
            </Modal>
        </div>
    );
}
