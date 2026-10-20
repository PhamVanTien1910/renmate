import { useEffect, useState } from 'react';
import { Spin } from 'antd';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
} from 'recharts';
import { useTranslation } from 'react-i18next';
import { KpiStrip, type Kpi } from './shared/KpiStrip';
import { getAdminStats, getRentalStats, type AdminStats, type RentalStats } from './shared/admin-api';

export function AdminDashboardPage() {
    const { t, i18n } = useTranslation();
    const [adminStats, setAdminStats] = useState<AdminStats | null>(null);
    const [rentalStats, setRentalStats] = useState<RentalStats | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadStats = async () => {
            setLoading(true);
            const [admin, rental] = await Promise.all([getAdminStats(), getRentalStats()]);
            setAdminStats(admin);
            setRentalStats(rental);
            setLoading(false);
        };
        loadStats();
    }, []);

    if (loading) {
        return (
            <div className="py-17 text-center">
                <Spin />
                <p className="mt-4 text-sm text-muted-foreground">{t('common.loading')}</p>
            </div>
        );
    }

    const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN';
    const currencySuffix = i18n.resolvedLanguage === 'en' ? ' VND' : ' đ';

    const fmt = (n: number) => n.toLocaleString(locale);

    const userRoleData = adminStats
        ? [
            { name: t('admin.dashboard.roles.admin'), value: adminStats.users.byRole.admins },
            { name: t('admin.dashboard.roles.moderator'), value: adminStats.users.byRole.moderators },
            { name: t('admin.dashboard.roles.landlord'), value: adminStats.users.byRole.landlords },
            { name: t('admin.dashboard.roles.tenant'), value: adminStats.users.byRole.tenants },
        ]
        : [];
    const maxRole = Math.max(1, ...userRoleData.map((d) => d.value));

    const rentalStatusData = rentalStats
        ? [
            { name: t('admin.dashboard.rentalStatus.available'), value: rentalStats.byStatus.available },
            { name: t('admin.dashboard.rentalStatus.unavailable'), value: rentalStats.byStatus.unavailable },
            { name: t('admin.dashboard.rentalStatus.hidden'), value: rentalStats.byStatus.hidden },
            { name: t('admin.dashboard.rentalStatus.violate'), value: rentalStats.byStatus.violate },
            { name: t('admin.dashboard.rentalStatus.pending'), value: rentalStats.byStatus.pending },
            { name: t('admin.dashboard.rentalStatus.suspend'), value: rentalStats.byStatus.suspend },
        ]
        : [];

    const primaryKpis: Kpi[] = [
        { label: t('admin.dashboard.kpis.totalUsers'), value: fmt(adminStats?.users.total || 0) },
        { label: t('admin.dashboard.kpis.activeUsers'), value: fmt(adminStats?.users.byStatus.active || 0) },
        { label: t('admin.dashboard.kpis.totalRentals'), value: fmt(rentalStats?.total || 0) },
        { label: t('admin.dashboard.kpis.thisMonthRentals'), value: fmt(rentalStats?.thisMonth || 0) },
    ];
    const secondaryKpis: Kpi[] = [
        { label: t('admin.dashboard.kpis.totalWallets'), value: fmt(adminStats?.wallets?.total || 0) },
        {
            label: t('admin.dashboard.kpis.totalBalance'),
            value: Number(adminStats?.wallets?.totalBalance || 0).toLocaleString(locale) + currencySuffix,
        },
        { label: t('admin.dashboard.kpis.totalFeedback'), value: fmt(adminStats?.feedback?.total || 0) },
        { label: t('admin.dashboard.kpis.totalPreorders'), value: fmt(adminStats?.preorders?.total || 0) },
    ];

    return (
        <div className="space-y-6.5">
            <div>
                <h1 className="m-0 text-xl font-semibold tracking-tight text-foreground sm:text-[1.375rem]">{t('admin.dashboard.title')}</h1>
                <p className="mt-0.5 mb-0 text-xs text-muted-foreground sm:text-sm">{t('admin.dashboard.subtitle')}</p>
            </div>

            <div className="space-y-4">
                <KpiStrip items={primaryKpis} />
                <KpiStrip items={secondaryKpis} />
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <section className="rounded-lg border border-border bg-card p-5">
                    <h2 className="m-0 text-sm font-semibold text-foreground sm:text-base">{t('admin.dashboard.charts.usersByRole')}</h2>
                    <ul className="m-0 mt-4 list-none space-y-4 p-0">
                        {userRoleData.map((row) => (
                            <li key={row.name}>
                                <div className="flex items-baseline justify-between text-sm">
                                    <span className="text-foreground">{row.name}</span>
                                    <span className="tabular-nums text-foreground">{fmt(row.value)}</span>
                                </div>
                                <div className="mt-1.5 h-1.5 rounded-full bg-muted">
                                    <div
                                        className="h-1.5 rounded-full bg-primary"
                                        style={{ width: `${(row.value / maxRole) * 100}%` }}
                                    />
                                </div>
                            </li>
                        ))}
                    </ul>
                    <div className="mt-6.5 flex items-baseline justify-between border-t border-border pt-4 text-sm">
                        <span className="text-muted-foreground">{t('admin.dashboard.systemStatus.bannedUsers')}</span>
                        <span className="tabular-nums text-foreground">{fmt(adminStats?.users.byStatus.banned || 0)}</span>
                    </div>
                </section>

                <section className="rounded-lg border border-border bg-card p-5">
                    <h2 className="m-0 text-sm font-semibold text-foreground sm:text-base">{t('admin.dashboard.charts.rentalsByStatus')}</h2>
                    <div className="mt-4">
                        <ResponsiveContainer width="100%" height={240}>
                            <BarChart data={rentalStatusData} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 0 }}>
                                <CartesianGrid horizontal={false} stroke="#EFEFF1" />
                                <XAxis
                                    type="number"
                                    allowDecimals={false}
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fontSize: 12, fill: '#5C5C66' }}
                                />
                                <YAxis
                                    dataKey="name"
                                    type="category"
                                    width={110}
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fontSize: 12, fill: '#5C5C66' }}
                                />
                                <Tooltip cursor={{ fill: '#F7F7F8' }} />
                                <Bar
                                    dataKey="value"
                                    name={t('admin.dashboard.charts.count')}
                                    fill="#1F3D99"
                                    barSize={14}
                                    radius={[0, 2, 2, 0]}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </section>
            </div>
        </div>
    );
}
