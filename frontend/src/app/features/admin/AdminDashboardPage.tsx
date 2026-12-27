import { useEffect, useMemo, useState } from 'react';
import { Dropdown, Spin } from 'antd';
import { useTranslation } from 'react-i18next';
import {
    ResponsiveContainer,
    AreaChart,
    Area,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
} from 'recharts';
import {
    UserOutlined,
    FileTextOutlined,
    EyeOutlined,
    ShopOutlined,
    WalletOutlined,
    StarOutlined,
    SafetyCertificateOutlined,
    DownOutlined,
    ArrowRightOutlined,
    WifiOutlined,
    TeamOutlined,
} from '@ant-design/icons';
import { Link } from 'react-router-dom';
import { getAdminStats, getRentalStats, type AdminStats, type RentalStats } from './shared/admin-api';

interface ActivityItem {
    time: string;
    user: string;
    initial: string;
    avatarBg: string;
    action: string;
    actionBg: string;
    content: string;
}

const growthData30 = [
    { date: '01/10', users: 0, rentals: 0, deposits: 0 },
    { date: '05/10', users: 3, rentals: 1, deposits: 0 },
    { date: '10/10', users: 4, rentals: 0, deposits: 0 },
    { date: '15/10', users: 5, rentals: 1, deposits: 0 },
    { date: '20/10', users: 13, rentals: 4, deposits: 1 },
    { date: '25/10', users: 9, rentals: 1, deposits: 0 },
    { date: '31/10', users: 17, rentals: 7, deposits: 1 },
];

const growthData7 = [
    { date: '25/10', users: 9, rentals: 1, deposits: 0 },
    { date: '26/10', users: 11, rentals: 3, deposits: 0 },
    { date: '27/10', users: 12, rentals: 4, deposits: 1 },
    { date: '28/10', users: 14, rentals: 5, deposits: 1 },
    { date: '29/10', users: 15, rentals: 6, deposits: 1 },
    { date: '30/10', users: 16, rentals: 6, deposits: 1 },
    { date: '31/10', users: 17, rentals: 7, deposits: 1 },
];

export function AdminDashboardPage() {
    const { t, i18n } = useTranslation();
    const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN';
    const [adminStats, setAdminStats] = useState<AdminStats | null>(null);
    const [rentalStats, setRentalStats] = useState<RentalStats | null>(null);
    const [loading, setLoading] = useState(true);
    const [growthPeriod, setGrowthPeriod] = useState<'7' | '30' | '90' | '365'>('30');

    const recentActivities: ActivityItem[] = useMemo(
        () => [
            {
                time: '30/10/2026 12:21',
                user: t('adm.dashboard.activities.u1.user'),
                initial: 'N',
                avatarBg: 'bg-emerald-100 text-emerald-700',
                action: t('adm.dashboard.activities.u1.action'),
                actionBg: 'bg-blue-50 text-blue-600 border border-blue-100',
                content: t('adm.dashboard.activities.u1.content'),
            },
            {
                time: '30/10/2026 10:15',
                user: t('adm.dashboard.activities.u2.user'),
                initial: 'T',
                avatarBg: 'bg-blue-100 text-blue-700',
                action: t('adm.dashboard.activities.u2.action'),
                actionBg: 'bg-blue-50 text-blue-600 border border-blue-100',
                content: t('adm.dashboard.activities.u2.content'),
            },
            {
                time: '29/10/2026 18:40',
                user: t('adm.dashboard.activities.u3.user'),
                initial: 'N',
                avatarBg: 'bg-teal-100 text-teal-700',
                action: t('adm.dashboard.activities.u3.action'),
                actionBg: 'bg-emerald-50 text-emerald-600 border border-emerald-100',
                content: t('adm.dashboard.activities.u3.content'),
            },
            {
                time: '29/10/2026 16:22',
                user: t('adm.dashboard.activities.u4.user'),
                initial: 'L',
                avatarBg: 'bg-sky-100 text-sky-700',
                action: t('adm.dashboard.activities.u4.action'),
                actionBg: 'bg-amber-50 text-amber-600 border border-amber-100',
                content: t('adm.dashboard.activities.u4.content'),
            },
            {
                time: '28/10/2026 13:11',
                user: t('adm.dashboard.activities.u5.user'),
                initial: 'P',
                avatarBg: 'bg-purple-100 text-purple-700',
                action: t('adm.dashboard.activities.u5.action'),
                actionBg: 'bg-rose-50 text-rose-600 border border-rose-100',
                content: t('adm.dashboard.activities.u5.content'),
            },
        ],
        [t]
    );

    useEffect(() => {
        const loadStats = async () => {
            setLoading(true);
            try {
                const [admin, rental] = await Promise.all([getAdminStats(), getRentalStats()]);
                setAdminStats(admin);
                setRentalStats(rental);
            } catch (err) {
                console.error('Failed to load admin stats:', err);
            } finally {
                setLoading(false);
            }
        };
        loadStats();
    }, []);

    if (loading) {
        return (
            <div className="py-24 text-center">
                <Spin size="large" />
                <p className="mt-4 text-sm text-slate-500">{t('adm.dashboard.loading')}</p>
            </div>
        );
    }

    // Role Distribution Calculations (Moderator removed as requested)
    const adminsCount = adminStats?.users?.byRole?.admins ?? 2;
    const landlordsCount = adminStats?.users?.byRole?.landlords ?? 3;
    const tenantsCount = adminStats?.users?.byRole?.tenants ?? 7;
    const bannedCount = adminStats?.users?.byStatus?.banned ?? 0;

    const totalCalculatedUsers = adminsCount + landlordsCount + tenantsCount || 12;

    const roleData = [
        {
            name: t('adm.dashboard.roles.admin'),
            icon: <UserOutlined className="text-slate-400 text-xs" />,
            count: adminsCount,
            pct: ((adminsCount / totalCalculatedUsers) * 100).toFixed(1),
        },
        {
            name: t('adm.dashboard.roles.landlord'),
            icon: <ShopOutlined className="text-slate-400 text-xs" />,
            count: landlordsCount,
            pct: ((landlordsCount / totalCalculatedUsers) * 100).toFixed(1),
        },
        {
            name: t('adm.dashboard.roles.tenant'),
            icon: <TeamOutlined className="text-slate-400 text-xs" />,
            count: tenantsCount,
            pct: ((tenantsCount / totalCalculatedUsers) * 100).toFixed(1),
        },
        {
            name: t('adm.dashboard.roles.banned'),
            icon: <UserOutlined className="text-slate-400 text-xs" />,
            count: bannedCount,
            pct: ((bannedCount / totalCalculatedUsers) * 100).toFixed(1),
        },
    ];

    // Rental Status Bar Chart Data
    const rentalStatusData = [
        {
            name: t('adm.dashboard.rentalStatus.available'),
            value: rentalStats?.byStatus?.available ?? 8,
            color: '#10B981', // green dot
        },
        {
            name: t('adm.dashboard.rentalStatus.suspend'),
            value: rentalStats?.byStatus?.suspend ?? 0,
            color: '#F59E0B', // amber dot
        },
        {
            name: t('adm.dashboard.rentalStatus.hidden'),
            value: rentalStats?.byStatus?.hidden ?? 0,
            color: '#94A3B8', // slate dot
        },
        {
            name: t('adm.dashboard.rentalStatus.violate'),
            value: rentalStats?.byStatus?.violate ?? 0,
            color: '#EF4444', // red dot
        },
        {
            name: t('adm.dashboard.rentalStatus.pending'),
            value: rentalStats?.byStatus?.pending ?? 0,
            color: '#EAB308', // yellow dot
        },
        {
            name: t('adm.dashboard.rentalStatus.unavailable'),
            value: rentalStats?.byStatus?.unavailable ?? 0,
            color: '#CBD5E1', // light slate dot
        },
    ];

    // 8 KPI cards configuration
    const kpiCards = [
        {
            title: t('adm.dashboard.kpis.totalUsers'),
            value: String(adminStats?.users?.total ?? 12),
            icon: <UserOutlined className="text-lg" />,
            iconBg: 'bg-blue-50 text-blue-600',
            change: '20%',
            isDown: false,
        },
        {
            title: t('adm.dashboard.kpis.activeUsers'),
            value: String(adminStats?.users?.byStatus?.active ?? 12),
            icon: <WifiOutlined className="text-lg" />,
            iconBg: 'bg-emerald-50 text-emerald-600',
            change: '20%',
            isDown: false,
        },
        {
            title: t('adm.dashboard.kpis.totalRentals'),
            value: String(rentalStats?.total ?? 8),
            icon: <FileTextOutlined className="text-lg" />,
            iconBg: 'bg-purple-50 text-purple-600',
            change: '14%',
            isDown: false,
        },
        {
            title: t('adm.dashboard.kpis.thisMonthRentals'),
            value: String(rentalStats?.thisMonth ?? 8),
            icon: <EyeOutlined className="text-lg" />,
            iconBg: 'bg-amber-50 text-amber-600',
            change: '33%',
            isDown: false,
        },
        {
            title: t('adm.dashboard.kpis.totalWallets'),
            value: String(adminStats?.wallets?.total ?? 7),
            icon: <ShopOutlined className="text-lg" />,
            iconBg: 'bg-rose-50 text-rose-500',
            change: '17%',
            isDown: false,
        },
        {
            title: t('adm.dashboard.kpis.totalBalance'),
            value: `${Number(adminStats?.wallets?.totalBalance ?? 207500000).toLocaleString(locale)}\u00A0${t('adm.common.currency')}`,
            icon: <WalletOutlined className="text-lg" />,
            iconBg: 'bg-emerald-50 text-emerald-600',
            change: '12%',
            isDown: false,
        },
        {
            title: t('adm.dashboard.kpis.totalFeedback'),
            value: String(adminStats?.feedback?.total ?? 5),
            icon: <StarOutlined className="text-lg" />,
            iconBg: 'bg-amber-50 text-amber-500',
            change: '25%',
            isDown: false,
        },
        {
            title: t('adm.dashboard.kpis.totalPreorders'),
            value: String(adminStats?.preorders?.total ?? 2),
            icon: <SafetyCertificateOutlined className="text-lg" />,
            iconBg: 'bg-blue-50 text-blue-600',
            change: '33%',
            isDown: true,
        },
    ];

    const currentGrowthData = growthPeriod === '7' ? growthData7 : growthData30;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 m-0">{t('adm.dashboard.title')}</h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-1 mb-0">{t('adm.dashboard.subtitle')}</p>
            </div>

            {/* 8 KPI Cards (2 rows of 4 cards) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {kpiCards.map((card, idx) => (
                    <div
                        key={idx}
                        className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs flex items-center justify-between hover:shadow-sm transition-shadow"
                    >
                        <div className="flex items-center gap-3.5 min-w-0">
                            <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${card.iconBg}`}>
                                {card.icon}
                            </div>
                            <div className="min-w-0">
                                <div className="text-xs font-medium text-slate-500 truncate">{card.title}</div>
                                <div className={`font-bold text-slate-900 tracking-tight mt-0.5 tabular-nums whitespace-nowrap ${
                                    card.value.length > 10 ? 'text-lg sm:text-xl xl:text-2xl' : 'text-xl sm:text-2xl'
                                }`}>
                                    {card.value}
                                </div>
                            </div>
                        </div>

                        <div className="text-right shrink-0 pl-2">
                            <div className={`text-xs font-semibold flex items-center justify-end gap-0.5 px-2 py-0.5 rounded-full ${card.isDown ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'}`}>
                                <span>{card.isDown ? '↓' : '↑'}</span>
                                <span>{card.change}</span>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Middle Section: Role Distribution & Rental Status */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Left: Phân bố Users theo Role */}
                <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs flex flex-col justify-between">
                    <div>
                        <h2 className="text-base font-bold text-slate-900 m-0 mb-4 tracking-tight">
                            {t('adm.dashboard.roleDistTitle')}
                        </h2>

                        <div className="space-y-4">
                            {roleData.map((role, idx) => {
                                const countNum = role.count;
                                const pctNum = Number(role.pct);
                                return (
                                    <div key={idx} className="space-y-1.5">
                                        <div className="flex items-center justify-between text-xs sm:text-sm">
                                            <div className="flex items-center gap-2 text-slate-700">
                                                {role.icon}
                                                <span className="font-medium">{role.name}</span>
                                            </div>
                                            <div className="flex items-center gap-6 tabular-nums">
                                                <span className="font-semibold text-slate-900">{countNum}</span>
                                                <span className="text-xs text-slate-400 w-12 text-right">{role.pct}%</span>
                                            </div>
                                        </div>

                                        <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                                            <div
                                                className="h-full rounded-full bg-[#1F3D99] transition-all duration-500"
                                                style={{ width: `${pctNum}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Right: Rental status */}
                <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs">
                    <h2 className="text-base font-bold text-slate-900 m-0 mb-4 tracking-tight">
                        {t('adm.dashboard.rentalStatusTitle')}
                    </h2>

                    <div className="w-full h-64">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                                data={rentalStatusData}
                                layout="vertical"
                                margin={{ top: 5, right: 30, bottom: 5, left: 35 }}
                            >
                                <CartesianGrid horizontal={false} stroke="#F1F5F9" />
                                <XAxis
                                    type="number"
                                    domain={[0, 8]}
                                    ticks={[0, 2, 4, 6, 8]}
                                    axisLine={{ stroke: '#E2E8F0' }}
                                    tickLine={false}
                                    tick={{ fontSize: 11, fill: '#94A3B8' }}
                                />
                                <YAxis
                                    dataKey="name"
                                    type="category"
                                    width={95}
                                    axisLine={false}
                                    tickLine={false}
                                    tick={({ x, y, payload }) => {
                                        const item = rentalStatusData.find((d) => d.name === payload.value);
                                        return (
                                            <g transform={`translate(${x},${y})`}>
                                                <circle cx="-85" cy="0" r="3.5" fill={item?.color || '#94A3B8'} />
                                                <text
                                                    x="-74"
                                                    y="4"
                                                    fill="#475569"
                                                    fontSize="11.5"
                                                    fontWeight="500"
                                                    textAnchor="start"
                                                >
                                                    {payload.value}
                                                </text>
                                            </g>
                                        );
                                    }}
                                />
                                <Tooltip
                                    cursor={{ fill: '#F8FAFC' }}
                                    contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                                />
                                <Bar
                                    dataKey="value"
                                    name={t('adm.dashboard.chartCount')}
                                    fill="#1F3D99"
                                    barSize={10}
                                    radius={[0, 3, 3, 0]}
                                    label={{ position: 'right', fill: '#64748B', fontSize: 11, offset: 6 }}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* Bottom Section: Recent Activity & Growth Analytics */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Left: Recent activity */}
                <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-base font-bold text-slate-900 m-0 tracking-tight">
                            {t('adm.dashboard.recentActivityTitle')}
                        </h2>
                        <Link
                            to="/admin/rentals"
                            className="text-xs font-semibold text-primary hover:underline flex items-center gap-1 transition-colors"
                        >
                            <span>{t('adm.dashboard.viewAll')}</span>
                            <ArrowRightOutlined className="text-[10px]" />
                        </Link>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead>
                                <tr className="text-slate-400 border-b border-slate-100">
                                    <th className="pb-2.5 font-medium">{t('adm.dashboard.activityCols.time')}</th>
                                    <th className="pb-2.5 font-medium">{t('adm.dashboard.activityCols.user')}</th>
                                    <th className="pb-2.5 font-medium">{t('adm.dashboard.activityCols.action')}</th>
                                    <th className="pb-2.5 font-medium">{t('adm.dashboard.activityCols.content')}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {recentActivities.map((act, idx) => (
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
                                            <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium ${act.actionBg}`}>
                                                {act.action}
                                            </span>
                                        </td>
                                        <td className="py-2.5 text-slate-600 truncate max-w-[200px]" title={act.content}>
                                            {act.content}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Right: Growth analytics */}
                <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs">
                    <div className="flex items-center justify-between mb-2">
                        <h2 className="text-base font-bold text-slate-900 m-0 tracking-tight">
                            {t('adm.dashboard.growthTitle')}
                        </h2>

                        <Dropdown
                            menu={{
                                items: [
                                    { key: '7', label: t('adm.dashboard.periods.7') },
                                    { key: '30', label: t('adm.dashboard.periods.30') },
                                    { key: '90', label: t('adm.dashboard.periods.90') },
                                    { key: '365', label: t('adm.dashboard.periods.365') },
                                ],
                                onClick: ({ key }: { key: string }) => setGrowthPeriod(key as '7' | '30' | '90' | '365'),
                            }}
                            trigger={['click']}
                        >
                            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs text-slate-600 shadow-2xs cursor-pointer hover:bg-slate-50 transition-colors">
                                <span>
                                    {t(`adm.dashboard.periods.${growthPeriod}`)}
                                </span>
                                <DownOutlined className="text-[10px] text-slate-400" />
                            </div>
                        </Dropdown>
                    </div>

                    {/* Legend */}
                    <div className="flex items-center gap-4 text-xs text-slate-600 mb-3">
                        <div className="flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-[#1F3D99]" />
                            <span>{t('adm.dashboard.growthSeries.users')}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-[#10b981]" />
                            <span>{t('adm.dashboard.growthSeries.rentals')}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-[#f97316]" />
                            <span>{t('adm.dashboard.growthSeries.deposits')}</span>
                        </div>
                    </div>

                    {/* Smooth Area Chart */}
                    <div className="w-full h-56">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={currentGrowthData} margin={{ top: 10, right: 10, bottom: 0, left: -20 }}>
                                <defs>
                                    <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#1F3D99" stopOpacity={0.25} />
                                        <stop offset="95%" stopColor="#1F3D99" stopOpacity={0.0} />
                                    </linearGradient>
                                    <linearGradient id="colorRentals" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                                        <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                                    </linearGradient>
                                    <linearGradient id="colorDeposits" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#f97316" stopOpacity={0.25} />
                                        <stop offset="95%" stopColor="#f97316" stopOpacity={0.0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                                <XAxis
                                    dataKey="date"
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fontSize: 11, fill: '#94A3B8' }}
                                />
                                <YAxis
                                    axisLine={false}
                                    tickLine={false}
                                    domain={[0, 20]}
                                    ticks={[0, 5, 10, 15, 20]}
                                    tick={{ fontSize: 11, fill: '#94A3B8' }}
                                />
                                <Tooltip
                                    contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                                />
                                <Area
                                    type="monotone"
                                    dataKey="users"
                                    name={t('adm.dashboard.growthSeries.users')}
                                    stroke="#1F3D99"
                                    strokeWidth={2}
                                    fillOpacity={1}
                                    fill="url(#colorUsers)"
                                />
                                <Area
                                    type="monotone"
                                    dataKey="rentals"
                                    name={t('adm.dashboard.growthSeries.rentals')}
                                    stroke="#10b981"
                                    strokeWidth={2}
                                    fillOpacity={1}
                                    fill="url(#colorRentals)"
                                />
                                <Area
                                    type="monotone"
                                    dataKey="deposits"
                                    name={t('adm.dashboard.growthSeries.deposits')}
                                    stroke="#f97316"
                                    strokeWidth={2}
                                    fillOpacity={1}
                                    fill="url(#colorDeposits)"
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>
        </div>
    );
}
