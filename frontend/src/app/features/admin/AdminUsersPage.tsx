import { useEffect, useState } from 'react';
import {
    Table,
    Input,
    Select,
    Button,
    Space,
    Avatar,
    Modal,
    Drawer,
    Descriptions,
    Spin,
    message,
    Typography,
    Popconfirm,
    Tooltip,
    Divider,
    List,
} from 'antd';
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table';
import {
    SearchOutlined,
    UserOutlined,
    EditOutlined,
    StopOutlined,
    CheckOutlined,
    EyeOutlined,
    CrownOutlined,
} from '@ant-design/icons';
import {
    getUsers,
    getUserDetail,
    updateUserRole,
    updateUserStatus,
    deleteUser,
    type User,
    type UserDetail,
    type PaginationInfo,
} from './shared/admin-api';
import { useTranslation } from 'react-i18next';
import { PageHeader } from './shared/PageHeader';
import { StatusPill } from './shared/StatusPill';

const { Text } = Typography;
const { Option } = Select;

const ROLE_OPTIONS = [
    { value: 'ADMIN', color: 'default' },
    { value: 'MODERATOR', color: 'default' },
    { value: 'LANDLORD', color: 'default' },
    { value: 'TENANT', color: 'default' },
    { value: 'GUEST', color: 'default' },
];

const STATUS_OPTIONS = [
    { value: 'ACTIVE', color: 'success' },
    { value: 'INACTIVE', color: 'default' },
    { value: 'SUSPENDED', color: 'warning' },
    { value: 'BANNED', color: 'error' },
];

const RENTAL_STATUS_MAP: Record<string, { color: string }> = {
    AVAILABLE: { color: 'success' },
    UNAVAILABLE: { color: 'processing' },
    HIDDEN: { color: 'default' },
    VIOLATE: { color: 'error' },
    PENDING: { color: 'warning' },
    SUSPEND: { color: 'default' },
};

export function AdminUsersPage() {
    const { t, i18n } = useTranslation();
    const [users, setUsers] = useState<User[]>([]);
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
    const [roleFilter, setRoleFilter] = useState<string | undefined>();
    const [statusFilter, setStatusFilter] = useState<string | undefined>();

    // Role edit modal
    const [editingUser, setEditingUser] = useState<User | null>(null);
    const [newRole, setNewRole] = useState<string>('');
    const [modalLoading, setModalLoading] = useState(false);

    // User detail drawer
    const [detailUser, setDetailUser] = useState<UserDetail | null>(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [drawerOpen, setDrawerOpen] = useState(false);

    // Fetch users when filters change
    useEffect(() => {
        let cancelled = false;
        const fetchData = async () => {
            setLoading(true);
            const result = await getUsers({
                page: 1,
                limit: 10,
                search: appliedSearch || undefined,
                role: roleFilter,
                status: statusFilter,
            });
            if (!cancelled) {
                setUsers(result.data);
                setPagination(result.pagination);
                setLoading(false);
            }
        };
        fetchData();
        return () => { cancelled = true; };
    }, [appliedSearch, roleFilter, statusFilter]);

    const loadUsers = async (page = 1) => {
        setLoading(true);
        const result = await getUsers({
            page,
            limit: 10,
            search: appliedSearch || undefined,
            role: roleFilter,
            status: statusFilter,
        });
        setUsers(result.data);
        setPagination(result.pagination);
        setLoading(false);
    };

    const handleSearch = () => {
        setAppliedSearch(search);
    };

    const handleTableChange = (pag: TablePaginationConfig) => {
        loadUsers(pag.current || 1);
    };

    const handleRoleChange = async () => {
        if (!editingUser || !newRole) return;

        setModalLoading(true);
        const result = await updateUserRole(editingUser.id, newRole);
        setModalLoading(false);

        if (result.success) {
            message.success(result.message);
            setEditingUser(null);
            loadUsers(pagination.page);
        } else {
            message.error(result.message);
        }
    };


    const handleDeleteUser = async (user: User) => {
        const result = await deleteUser(user.id);
        if (result.success) {
            message.success(result.message);
            loadUsers(pagination.page);
        } else {
            message.error(result.message);
        }
    };

    const handleStatusToggle = async (user: User, newStatus: 'ACTIVE' | 'BANNED') => {
        const result = await updateUserStatus(user.id, newStatus);
        if (result.success) {
            message.success(result.message);
            loadUsers(pagination.page);
        } else {
            message.error(result.message);
        }
    };

    const handleViewDetail = async (user: User) => {
        setDrawerOpen(true);
        setDetailLoading(true);
        const detail = await getUserDetail(user.id);
        setDetailUser(detail);
        setDetailLoading(false);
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

    const formatMoney = (value: string | number | null | undefined) => {
        if (value == null) return '-';
        const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN';
        return new Intl.NumberFormat(locale, {
            style: 'currency',
            currency: 'VND',
            maximumFractionDigits: 0,
        }).format(Number(value || 0));
    };

    const roleLabel = (role: string) => t(`admin.users.role.${role}`);
    const statusLabel = (status: string) => t(`admin.users.status.${status}`);
    const rentalStatusLabel = (status: string) => t(`admin.users.rentalStatus.${status}`);

    const columns: ColumnsType<User> = [
        {
            title: t('admin.users.table.user'),
            key: 'user',
            render: (_, record) => (
                <Space>
                    <Avatar
                        size={32}
                        src={record.avatarUrl}
                        icon={!record.avatarUrl && <UserOutlined />}
                    />
                    <div className="min-w-0">
                        <div className="truncate font-medium text-foreground">{record.fullName}</div>
                        <div className="truncate text-xs text-muted-foreground">{record.email}</div>
                    </div>
                </Space>
            ),
        },
        {
            title: t('admin.users.table.phone'),
            dataIndex: 'phone',
            key: 'phone',
            render: (phone) => <span className="tabular-nums">{phone || '-'}</span>,
        },
        {
            title: t('admin.users.table.role'),
            dataIndex: 'role',
            key: 'role',
            render: (role) => {
                return <span className="text-sm text-foreground">{roleLabel(role)}</span>;
            },
        },
        {
            title: t('admin.users.table.status'),
            dataIndex: 'status',
            key: 'status',
            render: (status) => {
                const option = STATUS_OPTIONS.find((s) => s.value === status);
                return <StatusPill tone={option?.color}>{statusLabel(status)}</StatusPill>;
            },
        },
        {
            title: t('admin.users.table.createdAt'),
            dataIndex: 'createdAt',
            key: 'createdAt',
            align: 'right',
            className: 'tabular-nums',
            render: (date) =>
                new Date(date).toLocaleDateString(i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                }),
        },
        {
            title: t('admin.users.table.actions'),
            key: 'actions',
            align: 'right',
            width: 120,
            render: (_, record) => (
                <Space size={4}>
                    <Tooltip title={t('admin.users.actions.viewDetail')}>
                        <Button
                            type="text"
                            icon={<EyeOutlined />}
                            onClick={() => handleViewDetail(record)}
                            aria-label={t('admin.users.actions.viewDetail')}
                        />
                    </Tooltip>
                    <Tooltip title={t('admin.users.actions.changeRole')}>
                        <Button
                            type="text"
                            icon={<EditOutlined />}
                            onClick={() => {
                                setEditingUser(record);
                                setNewRole(record.role);
                            }}
                            aria-label={t('admin.users.actions.changeRole')}
                        />
                    </Tooltip>
                    {record.role !== 'ADMIN' && (
                        record.status === 'ACTIVE' ? (
                            <Popconfirm
                                title={t('admin.users.actions.confirmBanTitle')}
                                description={t('admin.users.actions.confirmBanDesc', { name: record.fullName })}
                                onConfirm={() => handleStatusToggle(record, 'BANNED')}
                                okText={t('admin.users.actions.ban')}
                                cancelText={t('admin.users.actions.cancel')}
                                okButtonProps={{ danger: true }}
                            >
                                <Tooltip title={t('admin.users.actions.banUser')}>
                                    <Button
                                        type="text"
                                        danger
                                        icon={<StopOutlined />}
                                        aria-label={t('admin.users.actions.banUser')}
                                    />
                                </Tooltip>
                            </Popconfirm>
                        ) : (
                            <Popconfirm
                                title={t('admin.users.actions.confirmUnbanTitle')}
                                description={t('admin.users.actions.confirmUnbanDesc', { name: record.fullName })}
                                onConfirm={() => handleStatusToggle(record, 'ACTIVE')}
                                okText={t('admin.users.actions.unban')}
                                cancelText={t('admin.users.actions.cancel')}
                            >
                                <Tooltip title={t('admin.users.actions.unbanUser')}>
                                    <Button
                                        type="text"
                                        icon={<CheckOutlined />}
                                        aria-label={t('admin.users.actions.unbanUser')}
                                    />
                                </Tooltip>
                            </Popconfirm>
                        )
                    )}
                </Space>
            ),
        },
    ];

    return (
        <div>
            <PageHeader title={t('admin.users.title')} />

            {/* Filters */}
            <div className="mb-4">
                <Space wrap>
                    <Input
                        placeholder={t('admin.users.filters.searchPlaceholder')}
                        prefix={<SearchOutlined />}
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        onPressEnter={handleSearch}
                        className="w-[280px] max-w-full"
                        allowClear
                    />
                    <Select
                        placeholder={t('admin.users.filters.rolePlaceholder')}
                        value={roleFilter}
                        onChange={setRoleFilter}
                        style={{ width: 150 }}
                        allowClear
                    >
                        {ROLE_OPTIONS.map((opt) => (
                            <Option key={opt.value} value={opt.value}>
                                {roleLabel(opt.value)}
                            </Option>
                        ))}
                    </Select>
                    <Select
                        placeholder={t('admin.users.filters.statusPlaceholder')}
                        value={statusFilter}
                        onChange={setStatusFilter}
                        style={{ width: 150 }}
                        allowClear
                    >
                        {STATUS_OPTIONS.map((opt) => (
                            <Option key={opt.value} value={opt.value}>
                                {statusLabel(opt.value)}
                            </Option>
                        ))}
                    </Select>
                    <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>
                        {t('admin.users.filters.searchButton')}
                    </Button>
                </Space>
            </div>

            {/* Table */}
            <Table
                    columns={columns}
                    dataSource={users}
                    rowKey="id"
                    loading={loading}
                    pagination={{
                        current: pagination.page,
                        pageSize: pagination.limit,
                        total: pagination.total,
                        showSizeChanger: false,
                        showTotal: (total) => t('admin.users.totalUsersText', { total }),
                    }}
                    onChange={handleTableChange}
                    scroll={{ x: 'max-content' }}
                />

            {/* Edit Role Modal */}
            <Modal
                title={t('admin.users.roleModal.title', { name: editingUser?.fullName || '' })}
                open={!!editingUser}
                onOk={handleRoleChange}
                onCancel={() => setEditingUser(null)}
                confirmLoading={modalLoading}
                okText={t('admin.users.roleModal.save')}
                cancelText={t('admin.users.roleModal.cancel')}
            >
                <div className="mt-4">
                    <p className="mb-2 text-sm text-foreground">{t('admin.users.roleModal.selectNewRole')}</p>
                    <Select
                        value={newRole}
                        onChange={setNewRole}
                        style={{ width: '100%' }}
                    >
                        {ROLE_OPTIONS.map((opt) => (
                            <Option key={opt.value} value={opt.value}>
                                {roleLabel(opt.value)}
                            </Option>
                        ))}
                    </Select>
                </div>
            </Modal>

            {/* User Detail Drawer */}
            <Drawer
                title={t('admin.users.drawer.title')}
                open={drawerOpen}
                onClose={() => { setDrawerOpen(false); setDetailUser(null); }}
                size="large"
            >
                {detailLoading ? (
                    <div className="py-10.5 text-center">
                        <Spin />
                    </div>
                ) : detailUser ? (
                    <div>
                        {/* User header */}
                        <div className="mb-6.5 flex gap-4">
                            <Avatar
                                src={detailUser.avatarUrl}
                                icon={!detailUser.avatarUrl && <UserOutlined />}
                                size={64}
                                className="!bg-muted !text-muted-foreground"
                            />
                            <div className="min-w-0">
                                <div className="flex items-center gap-2 text-base font-semibold text-foreground">
                                    {detailUser.fullName}
                                    {detailUser.isVip && (
                                        <CrownOutlined
                                            className="text-base text-amber-700"
                                            title={t('admin.users.drawer.vip')}
                                        />
                                    )}
                                </div>
                                <div className="text-sm text-muted-foreground">{detailUser.email}</div>
                                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                    <StatusPill>{roleLabel(detailUser.role)}</StatusPill>
                                    <StatusPill tone={STATUS_OPTIONS.find((s) => s.value === detailUser.status)?.color}>
                                        {statusLabel(detailUser.status)}
                                    </StatusPill>
                                </div>
                            </div>
                        </div>

                        {/* Basic info */}
                        <Descriptions bordered size="small" column={2}>
                            <Descriptions.Item label={t('admin.users.drawer.id')}>
                                <Text copyable className="font-mono text-xs">{detailUser.id}</Text>{/* taste-skill-ignore: transaction IDs/refs are monospace by spec */}
                            </Descriptions.Item>
                            <Descriptions.Item label={t('admin.users.drawer.phone')}>
                                {detailUser.phone || '-'}
                            </Descriptions.Item>
                            <Descriptions.Item label={t('admin.users.drawer.createdAt')}>
                                {formatDate(detailUser.createdAt)}
                            </Descriptions.Item>
                            <Descriptions.Item label={t('admin.users.drawer.lastUpdated')}>
                                {formatDate(detailUser.updated_at)}
                            </Descriptions.Item>
                        </Descriptions>

                        {/* Stats summary */}
                        <Divider titlePlacement="left">{t('admin.users.drawer.stats')}</Divider>
                        <div className="grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-border bg-border">
                            {[
                                { label: t('admin.users.drawer.rentals'), value: detailUser.stats.totalRentals },
                                { label: t('admin.users.drawer.favorites'), value: detailUser.stats.totalFavorites },
                                { label: t('admin.users.drawer.preorders'), value: detailUser.stats.totalPreorders },
                            ].map((item) => (
                                <div key={item.label} className="bg-card px-4 py-2.5">
                                    <div className="text-sm text-muted-foreground">{item.label}</div>
                                    <div className="text-lg font-semibold tabular-nums text-foreground sm:text-xl">{item.value}</div>
                                </div>
                            ))}
                        </div>

                        {/* Wallet info (read-only) */}
                        {detailUser.wallet && (
                            <>
                                <Divider titlePlacement="left">{t('admin.users.drawer.wallet')}</Divider>
                                <Descriptions bordered size="small" column={1}>
                                    <Descriptions.Item label={t('admin.users.drawer.balance')}>
                                        <span className="font-semibold tabular-nums text-foreground">
                                            {formatMoney(detailUser.wallet.balance)}
                                        </span>
                                    </Descriptions.Item>
                                    <Descriptions.Item label={t('admin.users.drawer.walletCreatedAt')}>
                                        {formatDate(detailUser.wallet.createdAt)}
                                    </Descriptions.Item>
                                </Descriptions>
                            </>
                        )}

                        {/* Preferences */}
                        {detailUser.preference && (
                            <>
                                <Divider titlePlacement="left">{t('admin.users.drawer.preferences')}</Divider>
                                <Descriptions bordered size="small" column={2}>
                                    <Descriptions.Item label={t('admin.users.drawer.budget')}>
                                        {detailUser.preference.budget_min && detailUser.preference.budget_max
                                            ? `${formatMoney(detailUser.preference.budget_min)} - ${formatMoney(detailUser.preference.budget_max)}`
                                            : '-'}
                                    </Descriptions.Item>
                                    <Descriptions.Item label={t('admin.users.drawer.roomType')}>
                                        {detailUser.preference.room_type || '-'}
                                    </Descriptions.Item>
                                    <Descriptions.Item label={t('admin.users.drawer.location')} span={2}>
                                        {detailUser.preference.preferredLocation || '-'}
                                    </Descriptions.Item>
                                </Descriptions>
                            </>
                        )}

                        {/* Lifestyle profile */}
                        {detailUser.lifestyleProfile && (
                            <>
                                <Divider titlePlacement="left">{t('admin.users.drawer.lifestyle')}</Divider>
                                <Descriptions bordered size="small" column={2}>
                                    <Descriptions.Item label={t('admin.users.drawer.occupation')}>
                                        {detailUser.lifestyleProfile.occupation_type || '-'}
                                    </Descriptions.Item>
                                    <Descriptions.Item label={t('admin.users.drawer.personality')}>
                                        {detailUser.lifestyleProfile.personalityType || '-'}
                                    </Descriptions.Item>
                                </Descriptions>
                            </>
                        )}

                        {/* Landlord: rentals list */}
                        {detailUser.role === 'LANDLORD' && detailUser.rentals.length > 0 && (
                            <>
                                <Divider titlePlacement="left">
                                    {t('admin.users.drawer.rentalPosts', { count: detailUser.rentals.length })}
                                </Divider>
                                <List
                                    size="small"
                                    dataSource={detailUser.rentals}
                                    renderItem={(rental) => (
                                        <List.Item>
                                            <List.Item.Meta
                                                title={rental.title}
                                                description={
                                                    <Space>
                                                        <StatusPill tone={RENTAL_STATUS_MAP[rental.status]?.color || 'default'}>
                                                            {rentalStatusLabel(rental.status)}
                                                        </StatusPill>
                                                        <Text type="secondary">{t('admin.users.drawer.roomsCount', { count: rental.rooms.length })}</Text>
                                                        <Text type="secondary">{formatDate(rental.createdAt)}</Text>
                                                    </Space>
                                                }
                                            />
                                        </List.Item>
                                    )}
                                />
                            </>
                        )}

                        {/* Preorders */}
                        {detailUser.preorders.length > 0 && (
                            <>
                                <Divider titlePlacement="left">{t('admin.users.drawer.recentPreorders')}</Divider>
                                <List
                                    size="small"
                                    dataSource={detailUser.preorders}
                                    renderItem={(preorder) => (
                                        <List.Item>
                                            <List.Item.Meta
                                                description={
                                                    <Space>
                                                        <StatusPill>{preorder.status}</StatusPill>
                                                        <StatusPill tone={preorder.payment_status === 'PAID' ? 'success' : 'warning'}>
                                                            {preorder.payment_status}
                                                        </StatusPill>
                                                        {preorder.deposit_amount && (
                                                            <span className="tabular-nums">{formatMoney(preorder.deposit_amount)}</span>
                                                        )}
                                                        <Text type="secondary">{formatDate(preorder.createdAt)}</Text>
                                                    </Space>
                                                }
                                            />
                                        </List.Item>
                                    )}
                                />
                            </>
                        )}

                        {/* Warning note for landlord data */}
                        {detailUser.role === 'LANDLORD' && (
                            <div className="mt-6.5 rounded-md bg-amber-50 px-4 py-2.5 text-sm font-medium text-amber-800">
                                {t('admin.users.drawer.landlordWarning')}
                            </div>
                        )}
                    </div>
                ) : (
                    <Text type="secondary">{t('admin.users.drawer.notFound')}</Text>
                )}
            </Drawer>
        </div>
    );
}
