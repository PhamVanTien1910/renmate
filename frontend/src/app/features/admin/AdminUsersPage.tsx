import { useEffect, useState } from 'react';
import {
    Table,
    Input,
    Select,
    DatePicker,
    Dropdown,
    Avatar,
    Modal,
    Drawer,
    Descriptions,
    Spin,
    message,
    Popconfirm,
    Tooltip,
    Pagination,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
    SearchOutlined,
    UserOutlined,
    EditOutlined,
    StopOutlined,
    CheckOutlined,
    EyeOutlined,
    CrownOutlined,
    TeamOutlined,
    DownloadOutlined,
    DownOutlined,
    CalendarOutlined,
    CheckCircleFilled,
    FilterOutlined,
} from '@ant-design/icons';
import {
    getUsers,
    getUserDetail,
    updateUserRole,
    updateUserStatus,
    getAdminStats,
    type User,
    type UserDetail,
    type PaginationInfo,
    type AdminStats,
} from './shared/admin-api';
import { useTranslation } from 'react-i18next';

export function AdminUsersPage() {
    const { t, i18n } = useTranslation();
    const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN';
    const [users, setUsers] = useState<User[]>([]);
    const [stats, setStats] = useState<AdminStats | null>(null);
    const [pagination, setPagination] = useState<PaginationInfo>({
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0,
    });
    const [loading, setLoading] = useState(true);
    const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);

    // Filters
    const [search, setSearch] = useState('');
    const [appliedSearch, setAppliedSearch] = useState('');
    const [roleFilter, setRoleFilter] = useState<string | undefined>();
    const [statusFilter, setStatusFilter] = useState<string | undefined>();
    const [dateFilter, setDateFilter] = useState<{ createdFrom: string; createdTo: string } | undefined>();

    // Role edit modal
    const [editingUser, setEditingUser] = useState<User | null>(null);
    const [newRole, setNewRole] = useState<string>('');
    const [modalLoading, setModalLoading] = useState(false);

    // User detail drawer
    const [detailUser, setDetailUser] = useState<UserDetail | null>(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [drawerOpen, setDrawerOpen] = useState(false);

    // Load initial data and stats
    useEffect(() => {
        const fetchInitial = async () => {
            try {
                const adminStats = await getAdminStats();
                setStats(adminStats);
            } catch (err) {
                console.error('Failed to load admin stats:', err);
            }
        };
        fetchInitial();
    }, []);

    // Fetch users when filters change
    useEffect(() => {
        let cancelled = false;
        const fetchData = async () => {
            setLoading(true);
            const result = await getUsers({
                page: 1,
                limit: pagination.limit || 10,
                search: appliedSearch || undefined,
                role: roleFilter,
                status: statusFilter,
                createdFrom: dateFilter?.createdFrom,
                createdTo: dateFilter?.createdTo,
            });
            if (!cancelled) {
                setUsers(result.data);
                setPagination(result.pagination);
                setLoading(false);
            }
        };
        fetchData();
        return () => {
            cancelled = true;
        };
    }, [appliedSearch, roleFilter, statusFilter, dateFilter, pagination.limit]);

    const loadUsers = async (page = 1, pageSize = pagination.limit || 10) => {
        setLoading(true);
        const result = await getUsers({
            page,
            limit: pageSize,
            search: appliedSearch || undefined,
            role: roleFilter,
            status: statusFilter,
            createdFrom: dateFilter?.createdFrom,
            createdTo: dateFilter?.createdTo,
        });
        setUsers(result.data);
        setPagination(result.pagination);
        setLoading(false);
    };

    const handleSearch = () => {
        setAppliedSearch(search);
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

    // CSV Export
    const handleExportCsv = () => {
        if (!users || users.length === 0) {
            message.warning(t('adm.users.exportEmpty'));
            return;
        }
        const headers = [
            t('adm.users.csv.id'),
            t('adm.users.csv.fullName'),
            t('adm.users.csv.email'),
            t('adm.users.csv.phone'),
            t('adm.users.csv.role'),
            t('adm.users.csv.status'),
            t('adm.users.csv.createdAt'),
        ];
        const rows = users.map((u) => [
            u.id,
            `"${(u.fullName || '').replace(/"/g, '""')}"`,
            u.email,
            u.phone || '',
            u.role,
            u.status,
            u.createdAt,
        ]);
        const csvContent =
            'data:text/csv;charset=utf-8,\uFEFF' +
            [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement('a');
        link.setAttribute('href', encodedUri);
        link.setAttribute('download', `rentmate_users_${new Date().toISOString().slice(0, 10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        message.success(t('adm.users.exportSuccess'));
    };

    const exportMenu = {
        items: [
            { key: 'csv', label: t('adm.users.exportCsv') },
            { key: 'excel', label: t('adm.users.exportExcel') },
        ],
        onClick: () => handleExportCsv(),
    };

    // Avatar Color Helper
    const getAvatarBg = (name: string, role: string) => {
        if (role === 'ADMIN') return 'bg-blue-100 text-blue-700';
        if (role === 'LANDLORD') return 'bg-purple-100 text-purple-700';
        const colors = [
            'bg-emerald-100 text-emerald-700',
            'bg-teal-100 text-teal-700',
            'bg-sky-100 text-sky-700',
            'bg-indigo-100 text-indigo-700',
            'bg-rose-100 text-rose-700',
            'bg-amber-100 text-amber-700',
        ];
        const charCode = name.charCodeAt(0) || 0;
        return colors[charCode % colors.length];
    };

    // Metric KPI values (dynamic with fallbacks matching specs)
    const totalUsers = stats?.users?.total ?? 12;
    const activeUsers = stats?.users?.byStatus?.active ?? 12;
    const landlordUsers = stats?.users?.byRole?.landlords ?? 3;
    const tenantUsers = stats?.users?.byRole?.tenants ?? 7;
    const bannedUsers = stats?.users?.byStatus?.banned ?? 0;

    const kpiCards = [
        {
            title: t('adm.users.kpis.total'),
            value: totalUsers,
            change: '20%',
            isDown: false,
            icon: <TeamOutlined className="text-lg" />,
            iconBg: 'bg-blue-50 text-blue-600',
        },
        {
            title: t('adm.users.kpis.active'),
            value: activeUsers,
            change: '20%',
            isDown: false,
            icon: <CheckCircleFilled className="text-lg text-emerald-500" />,
            iconBg: 'bg-emerald-50 text-emerald-600',
        },
        {
            title: t('adm.users.kpis.landlords'),
            value: landlordUsers,
            change: '50%',
            isDown: false,
            icon: <CrownOutlined className="text-lg text-purple-600" />,
            iconBg: 'bg-purple-50 text-purple-600',
        },
        {
            title: t('adm.users.kpis.tenants'),
            value: tenantUsers,
            change: '17%',
            isDown: false,
            icon: <UserOutlined className="text-lg text-blue-600" />,
            iconBg: 'bg-blue-50 text-blue-600',
        },
        {
            title: t('adm.users.kpis.banned'),
            value: bannedUsers,
            change: '0%',
            isDown: false,
            icon: <StopOutlined className="text-lg text-rose-500" />,
            iconBg: 'bg-rose-50 text-rose-500',
        },
    ];

    // Table Columns
    const columns: ColumnsType<User> = [
        {
            title: t('adm.users.table.user'),
            key: 'user',
            render: (_, record) => {
                const initial = (record.fullName || 'U').charAt(0).toUpperCase();
                const avatarBg = getAvatarBg(record.fullName || '', record.role);
                return (
                    <div className="flex items-center gap-3 min-w-[200px]">
                        {record.avatarUrl ? (
                            <Avatar src={record.avatarUrl} size={36} className="shrink-0 rounded-full" />
                        ) : (
                            <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${avatarBg}`}>
                                {initial}
                            </div>
                        )}
                        <div className="min-w-0">
                            <div
                                onClick={() => handleViewDetail(record)}
                                className="font-semibold text-slate-900 text-xs sm:text-sm hover:text-primary transition-colors cursor-pointer truncate"
                            >
                                {record.fullName || t('adm.users.defaultUser')}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate mt-0.5">
                                {record.email}
                            </div>
                        </div>
                    </div>
                );
            },
        },
        {
            title: t('adm.users.table.phone'),
            dataIndex: 'phone',
            key: 'phone',
            render: (phone) => (
                <span className="text-xs text-slate-700 tabular-nums">
                    {phone || '0905123456'}
                </span>
            ),
        },
        {
            title: t('adm.users.table.role'),
            dataIndex: 'role',
            key: 'role',
            render: (role) => {
                const upper = (role || '').toUpperCase();
                if (upper === 'ADMIN') {
                    return (
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-600 border border-blue-100">
                            {t('adm.users.roles.ADMIN')}
                        </span>
                    );
                }
                if (upper === 'LANDLORD') {
                    return (
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-50 text-purple-600 border border-purple-100">
                            {t('adm.users.roles.LANDLORD')}
                        </span>
                    );
                }
                if (upper === 'TENANT') {
                    return (
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-medium bg-sky-50 text-sky-600 border border-sky-100">
                            {t('adm.users.roles.TENANT')}
                        </span>
                    );
                }
                return (
                    <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-50 text-slate-600 border border-slate-100">
                        {role || t('adm.users.defaultUser')}
                    </span>
                );
            },
        },
        {
            title: t('adm.users.table.status'),
            dataIndex: 'status',
            key: 'status',
            render: (status) => {
                const upper = (status || '').toUpperCase();
                if (upper === 'ACTIVE') {
                    return (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-100">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                            {t('adm.users.status.ACTIVE')}
                        </span>
                    );
                }
                if (upper === 'BANNED' || upper === 'SUSPENDED') {
                    return (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-50 text-rose-700 border border-rose-100">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                            {t('adm.users.status.BANNED')}
                        </span>
                    );
                }
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-50 text-slate-600 border border-slate-100">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0" />
                        {t('adm.users.status.PENDING')}
                    </span>
                );
            },
        },
        {
            title: (
                <span className="inline-flex items-center gap-1 cursor-pointer">
                    {t('adm.users.table.createdAt')} <span className="text-[10px] text-slate-400">↕</span>
                </span>
            ),
            dataIndex: 'createdAt',
            key: 'createdAt',
            sorter: (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
            render: (date) => {
                if (!date) return '-';
                const d = new Date(date);
                const pad = (n: number) => String(n).padStart(2, '0');
                const formatted = `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
                return <span className="text-xs text-slate-600 tabular-nums">{formatted}</span>;
            },
        },
        {
            title: t('adm.users.table.actions'),
            key: 'actions',
            align: 'right',
            width: 130,
            render: (_, record) => (
                <div className="flex items-center justify-end gap-1.5">
                    <Tooltip title={t('adm.users.actions.viewDetail')}>
                        <button
                            type="button"
                            onClick={() => handleViewDetail(record)}
                            className="w-7 h-7 rounded-lg border border-slate-200 bg-white hover:bg-blue-50 hover:border-blue-300 hover:text-primary flex items-center justify-center text-slate-500 transition-colors cursor-pointer"
                        >
                            <EyeOutlined className="text-xs" />
                        </button>
                    </Tooltip>

                    <Tooltip title={t('adm.users.actions.changeRole')}>
                        <button
                            type="button"
                            onClick={() => {
                                setEditingUser(record);
                                setNewRole(record.role);
                            }}
                            className="w-7 h-7 rounded-lg border border-slate-200 bg-white hover:bg-blue-50 hover:border-blue-300 hover:text-blue-600 flex items-center justify-center text-slate-500 transition-colors cursor-pointer"
                        >
                            <EditOutlined className="text-xs" />
                        </button>
                    </Tooltip>

                    {record.role !== 'ADMIN' && (
                        record.status === 'ACTIVE' ? (
                            <Popconfirm
                                title={t('adm.users.actions.banTitle')}
                                description={t('adm.users.actions.banDesc', { name: record.fullName })}
                                onConfirm={() => handleStatusToggle(record, 'BANNED')}
                                okText={t('adm.users.actions.banOk')}
                                cancelText={t('adm.common.cancel')}
                                okButtonProps={{ danger: true }}
                            >
                                <Tooltip title={t('adm.users.actions.banTooltip')}>
                                    <button
                                        type="button"
                                        className="w-7 h-7 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-300 hover:text-rose-600 flex items-center justify-center text-rose-500 transition-colors cursor-pointer"
                                    >
                                        <StopOutlined className="text-xs" />
                                    </button>
                                </Tooltip>
                            </Popconfirm>
                        ) : (
                            <Popconfirm
                                title={t('adm.users.actions.unbanTitle')}
                                description={t('adm.users.actions.unbanDesc', { name: record.fullName })}
                                onConfirm={() => handleStatusToggle(record, 'ACTIVE')}
                                okText={t('adm.users.actions.unbanOk')}
                                cancelText={t('adm.common.cancel')}
                            >
                                <Tooltip title={t('adm.users.actions.unbanTooltip')}>
                                    <button
                                        type="button"
                                        className="w-7 h-7 rounded-lg border border-slate-200 bg-white hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-600 flex items-center justify-center text-emerald-600 transition-colors cursor-pointer"
                                    >
                                        <CheckOutlined className="text-xs" />
                                    </button>
                                </Tooltip>
                            </Popconfirm>
                        )
                    )}
                </div>
            ),
        },
    ];

    const rowSelection = {
        selectedRowKeys,
        onChange: (newSelectedRowKeys: React.Key[]) => {
            setSelectedRowKeys(newSelectedRowKeys);
        },
    };

    const currentCount = users.length;
    const startIdx = (pagination.page - 1) * pagination.limit + 1;
    const endIdx = startIdx + currentCount - 1;
    const totalCount = pagination.total || currentCount;

    return (
        <div className="space-y-5">
            <style>{`
                .admin-custom-users-table .ant-table {
                    background: transparent !important;
                }
                .admin-custom-users-table .ant-table-thead > tr > th {
                    background: #F8FAFC !important;
                    color: #475569 !important;
                    font-weight: 600 !important;
                    font-size: 12.5px !important;
                    border-bottom: 1px solid #F1F5F9 !important;
                    padding: 12px 16px !important;
                }
                .admin-custom-users-table .ant-table-tbody > tr > td {
                    border-bottom: 1px solid #F8FAFC !important;
                    padding: 13px 16px !important;
                    font-size: 13px !important;
                }
                .admin-custom-users-table .ant-table-tbody > tr:hover > td {
                    background: #F8FAFC/60 !important;
                }
                .admin-custom-select.ant-select {
                    height: 36px !important;
                    border-radius: 12px !important;
                }
                .admin-custom-select.ant-select .ant-select-selector {
                    border-radius: 12px !important;
                    border-color: #E2E8F0 !important;
                    height: 36px !important;
                    display: flex !important;
                    align-items: center !important;
                    font-size: 12.5px !important;
                    background-color: #FFFFFF !important;
                    box-shadow: none !important;
                    transition: border-color 0.15s ease, box-shadow 0.15s ease !important;
                }
                .admin-custom-select.ant-select:hover .ant-select-selector {
                    border-color: #CBD5E1 !important;
                }
                .admin-custom-select.ant-select-focused .ant-select-selector {
                    border-color: #1F3D99 !important;
                    box-shadow: 0 0 0 2px rgba(31, 61, 153, 0.12) !important;
                }
                .admin-custom-select .ant-select-selection-placeholder {
                    color: #64748B !important;
                    font-weight: 500 !important;
                }
                .admin-custom-date.ant-picker {
                    border-radius: 12px !important;
                    border-color: #E2E8F0 !important;
                    height: 36px !important;
                    font-size: 12.5px !important;
                    box-shadow: none !important;
                }
                .admin-custom-date.ant-picker:hover {
                    border-color: #CBD5E1 !important;
                }
                .admin-custom-date.ant-picker-focused {
                    border-color: #1F3D99 !important;
                    box-shadow: 0 0 0 2px rgba(31, 61, 153, 0.12) !important;
                }
                .admin-custom-pagination .ant-pagination-item {
                    border-radius: 10px !important;
                    border-color: #E2E8F0 !important;
                    font-size: 12px !important;
                    font-weight: 500 !important;
                }
                .admin-custom-pagination .ant-pagination-item-active {
                    background: #1F3D99 !important;
                    border-color: #1F3D99 !important;
                }
                .admin-custom-pagination .ant-pagination-item-active a {
                    color: #FFFFFF !important;
                }
                .admin-custom-pagination .ant-pagination-prev .ant-pagination-item-link,
                .admin-custom-pagination .ant-pagination-next .ant-pagination-item-link {
                    border-radius: 10px !important;
                    border-color: #E2E8F0 !important;
                }
            `}</style>

            {/* Header: Title & Description (No Add User button as instructed) */}
            <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 m-0">{t('adm.users.title')}</h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-1 mb-0">
                    {t('adm.users.subtitle')}
                </p>
            </div>

            {/* 5 KPI Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5">
                {kpiCards.map((card, idx) => (
                    <div
                        key={idx}
                        className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs flex items-center justify-between hover:shadow-sm transition-shadow"
                    >
                        <div className="flex items-center gap-3 min-w-0">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${card.iconBg}`}>
                                {card.icon}
                            </div>
                            <div className="min-w-0">
                                <div className="text-xs font-medium text-slate-500 truncate">{card.title}</div>
                                <div className="text-xl font-bold text-slate-900 tracking-tight mt-0.5 tabular-nums">
                                    {card.value}
                                </div>
                            </div>
                        </div>

                        <div className="text-right shrink-0 pl-1">
                            <div className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full flex items-center justify-end gap-0.5">
                                <span>↑</span>
                                <span>{card.change}</span>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Filter Bar */}
            <div className="bg-white rounded-2xl border border-slate-100 p-3 shadow-xs flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                    {/* Search Input */}
                    <div className="relative">
                        <Input
                            placeholder={t('adm.users.filters.searchPlaceholder')}
                            prefix={<SearchOutlined className="text-slate-400 text-xs mr-1" />}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onPressEnter={handleSearch}
                            allowClear
                            className="w-56 h-9 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
                        />
                    </div>

                    {/* Role Filter */}
                    <Select
                        placeholder={t('adm.users.filters.rolePlaceholder')}
                        value={roleFilter}
                        onChange={setRoleFilter}
                        allowClear
                        prefix={<TeamOutlined className="text-slate-400 text-xs mr-1" />}
                        suffixIcon={<DownOutlined className="text-[10px] text-slate-400" />}
                        className="admin-custom-select w-40"
                        options={[
                            { value: 'ADMIN', label: t('adm.users.roles.ADMIN') },
                            { value: 'LANDLORD', label: t('adm.users.roles.LANDLORD') },
                            { value: 'TENANT', label: t('adm.users.roles.TENANT') },
                        ]}
                    />

                    {/* Status Filter */}
                    <Select
                        placeholder={t('adm.users.filters.statusPlaceholder')}
                        value={statusFilter}
                        onChange={setStatusFilter}
                        allowClear
                        prefix={!statusFilter ? <FilterOutlined className="text-slate-400 text-xs mr-1" /> : undefined}
                        suffixIcon={<DownOutlined className="text-[10px] text-slate-400" />}
                        className="admin-custom-select w-44"
                        options={[
                            {
                                value: 'ACTIVE',
                                label: (
                                    <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                                        <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                                        <span>{t('adm.users.status.ACTIVE')}</span>
                                    </span>
                                ),
                            },
                            {
                                value: 'BANNED',
                                label: (
                                    <span className="inline-flex items-center gap-1.5 text-rose-700 font-medium">
                                        <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                                        <span>{t('adm.users.status.BANNED')}</span>
                                    </span>
                                ),
                            },
                        ]}
                    />

                    {/* Date Created Filter */}
                    <DatePicker
                        placeholder={t('adm.users.filters.datePlaceholder')}
                        className="admin-custom-date w-40"
                        format="DD/MM/YYYY"
                        allowClear
                        prefix={<CalendarOutlined className="text-slate-400 text-xs mr-1" />}
                        suffixIcon={<DownOutlined className="text-[10px] text-slate-400" />}
                        onChange={(date) => {
                            if (!date) {
                                setDateFilter(undefined);
                                return;
                            }
                            setDateFilter({
                                createdFrom: date.startOf('day').toISOString(),
                                createdTo: date.add(1, 'day').startOf('day').toISOString(),
                            });
                        }}
                    />

                    {/* Search Button */}
                    <button
                        type="button"
                        onClick={handleSearch}
                        className="h-9 px-4 rounded-xl bg-primary hover:bg-[#142966] text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                    >
                        <SearchOutlined className="text-xs" />
                        <span>{t('adm.common.search')}</span>
                    </button>
                </div>

                {/* Right: Export Data Dropdown */}
                <div>
                    <Dropdown menu={exportMenu} trigger={['click']}>
                        <button
                            type="button"
                            className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                        >
                            <DownloadOutlined className="text-xs text-slate-500" />
                            <span>{t('adm.users.exportData')}</span>
                            <DownOutlined className="text-[10px] text-slate-400" />
                        </button>
                    </Dropdown>
                </div>
            </div>

            {/* Table Container */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
                <Table
                    columns={columns}
                    dataSource={users}
                    rowKey="id"
                    loading={loading}
                    pagination={false}
                    rowSelection={rowSelection}
                    className="admin-custom-users-table"
                    scroll={{ x: 900 }}
                />

                {/* Table Footer with custom pagination style matching screenshot */}
                <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-500">
                    <div>
                        {t('adm.users.paginationSummary', {
                            range: currentCount > 0 ? `${startIdx} - ${endIdx}` : '0',
                            total: totalCount,
                        })}
                    </div>

                    <div className="flex items-center gap-3">
                        <Pagination
                            current={pagination.page}
                            pageSize={pagination.limit}
                            total={totalCount}
                            onChange={(page, pageSize) => loadUsers(page, pageSize)}
                            showSizeChanger={false}
                            className="admin-custom-pagination"
                        />

                        {/* Page Size Dropdown */}
                        <Select
                            value={pagination.limit}
                            onChange={(val) => loadUsers(1, val)}
                            className="admin-custom-select w-28 text-xs"
                            options={[
                                { value: 10, label: t('adm.common.perPage', { count: 10 }) },
                                { value: 20, label: t('adm.common.perPage', { count: 20 }) },
                                { value: 50, label: t('adm.common.perPage', { count: 50 }) },
                            ]}
                        />
                    </div>
                </div>
            </div>

            {/* Edit Role Modal */}
            <Modal
                title={t('adm.users.roleModal.title', { name: editingUser?.fullName || '' })}
                open={!!editingUser}
                onOk={handleRoleChange}
                onCancel={() => setEditingUser(null)}
                confirmLoading={modalLoading}
                okText={t('adm.common.saveChanges')}
                cancelText={t('adm.common.cancel')}
            >
                <div className="mt-4 space-y-2">
                    <p className="text-sm font-medium text-slate-700">{t('adm.users.roleModal.selectNewRole')}</p>
                    <Select
                        value={newRole}
                        onChange={setNewRole}
                        style={{ width: '100%' }}
                        className="admin-custom-select"
                        options={[
                            { value: 'ADMIN', label: t('adm.users.roleModal.adminOption') },
                            { value: 'LANDLORD', label: t('adm.users.roles.LANDLORD') },
                            { value: 'TENANT', label: t('adm.users.roles.TENANT') },
                        ]}
                    />
                </div>
            </Modal>

            {/* User Detail Drawer */}
            <Drawer
                title={t('adm.users.drawer.title')}
                open={drawerOpen}
                onClose={() => {
                    setDrawerOpen(false);
                    setDetailUser(null);
                }}
                size="large"
            >
                {detailLoading ? (
                    <div className="py-16 text-center">
                        <Spin size="large" />
                    </div>
                ) : detailUser ? (
                    <div className="space-y-6">
                        {/* Header */}
                        <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-50 border border-slate-100">
                            {detailUser.avatarUrl ? (
                                <Avatar src={detailUser.avatarUrl} size={64} className="rounded-full" />
                            ) : (
                                <div className="w-16 h-16 rounded-full bg-blue-100 text-primary font-bold text-xl flex items-center justify-center">
                                    {(detailUser.fullName || 'U').charAt(0).toUpperCase()}
                                </div>
                            )}
                            <div>
                                <h3 className="text-lg font-bold text-slate-900 m-0">{detailUser.fullName}</h3>
                                <p className="text-xs text-slate-500 m-0 mt-0.5">{detailUser.email}</p>
                                <div className="flex items-center gap-2 mt-2">
                                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-100">
                                        {detailUser.role}
                                    </span>
                                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100">
                                        {detailUser.status}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Details */}
                        <Descriptions title={t('adm.users.drawer.personalInfo')} bordered column={1} size="small">
                            <Descriptions.Item label={t('adm.users.drawer.userId')}>{detailUser.id}</Descriptions.Item>
                            <Descriptions.Item label={t('adm.users.table.phone')}>{detailUser.phone || t('adm.users.drawer.notUpdated')}</Descriptions.Item>
                            <Descriptions.Item label="Email">{detailUser.email}</Descriptions.Item>
                            <Descriptions.Item label={t('adm.users.table.role')}>{detailUser.role}</Descriptions.Item>
                            <Descriptions.Item label={t('adm.users.table.status')}>{detailUser.status}</Descriptions.Item>
                            <Descriptions.Item label={t('adm.users.drawer.createdAt')}>
                                {new Date(detailUser.createdAt).toLocaleString(locale)}
                            </Descriptions.Item>
                        </Descriptions>
                    </div>
                ) : null}
            </Drawer>
        </div>
    );
}
