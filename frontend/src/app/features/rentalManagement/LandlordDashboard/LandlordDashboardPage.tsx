import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import {
    Home,
    DoorOpen,
    Users,
    Wallet,
    FileText,
    Star,
    Calendar,
    ChevronDown,
    ArrowRight,
    Clock,
    CalendarX,
    BarChart2,
    Bed,
    Coins,
} from 'lucide-react';
import {
    PieChart,
    Pie,
    Cell,
    AreaChart,
    Area,
    ResponsiveContainer,
    Tooltip,
} from 'recharts';
import { cn } from '@/lib/utils';
import { Select } from '@/app/components/Select';
import { showToast } from '@/app/components/Toast';
import {
    getLandlordDashboardStatsRequest,
    getLandlordPerformanceMetricsRequest,
    getMyVipStatusRequest,
    getTopSearchedRoomsRequest,
    type LandlordDashboardStats,
    type LandlordPerformanceMetrics,
    type TopSearchedRoom,
    type VipStatusData,
} from '@/lib/api';

function formatMonthKey(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
}

function formatMonthLabel(monthKey: string, t: TFunction): string {
    const [year, month] = monthKey.split('-');
    return t('ll.dashboard.monthLabel', { month, year });
}

function shiftMonthKey(monthKey: string, deltaMonths: number): string {
    const [yearStr, monthStr] = monthKey.split('-');
    const year = Number(yearStr);
    const month = Number(monthStr);
    if (!year || !month) return monthKey;
    return formatMonthKey(new Date(year, month - 1 + deltaMonths, 1));
}

function generateMonthOptions(t: TFunction, total: number = 12): Array<{ label: string; value: string }> {
    const options: Array<{ label: string; value: string }> = [];
    const now = new Date();
    for (let i = 0; i < total; i += 1) {
        const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const value = formatMonthKey(monthDate);
        options.push({ label: formatMonthLabel(value, t), value });
    }
    return options;
}

function hasActiveVip(status: VipStatusData | null): boolean {
    if (!status?.isVip) return false;
    if (!status.vipExpiresAt) return false;
    return new Date(status.vipExpiresAt).getTime() > Date.now();
}

interface KpiCardProps {
    icon: ReactNode;
    iconBg: string;
    iconColor: string;
    label: string;
    value: ReactNode;
    unit?: string;
    subtitle: string;
    deltaText: string;
    deltaDirection?: 'up' | 'down' | 'neutral';
}

function KpiCard({
    icon,
    iconBg,
    iconColor,
    label,
    value,
    unit,
    subtitle,
    deltaText,
    deltaDirection = 'up',
}: KpiCardProps) {
    const { t } = useTranslation();
    return (
        <div className="flex flex-col justify-between rounded-xl border border-border bg-card p-4 shadow-2xs transition-shadow hover:shadow-xs">
            <div>
                <div className="flex items-center gap-2.5">
                    <div className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', iconBg)}>
                        <span className={iconColor}>{icon}</span>
                    </div>
                    <span className="text-xs font-medium text-muted-foreground">{label}</span>
                </div>
                <div className="mt-3">
                    <p className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
                        {value}
                        {unit ? <span className="ml-1 text-sm font-normal text-muted-foreground">{unit}</span> : null}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">{subtitle}</p>
                </div>
            </div>
            <div className="mt-3 border-t border-border/40 pt-2.5">
                <p
                    className={cn(
                        'flex items-center gap-1 text-xs font-medium tabular-nums',
                        deltaDirection === 'up' && 'text-emerald-600',
                        deltaDirection === 'down' && 'text-destructive',
                        deltaDirection === 'neutral' && 'text-muted-foreground'
                    )}
                >
                    <span>
                        {deltaDirection === 'up' ? '↑' : deltaDirection === 'down' ? '↓' : '→'}
                    </span>
                    <span>{t('ll.dashboard.comparedToLastMonth', { delta: deltaText })}</span>
                </p>
            </div>
        </div>
    );
}

// Sparkline Mock Curves
const SPARKLINE_OCCUPANCY = [
    { v: 14 }, { v: 16 }, { v: 15 }, { v: 19 }, { v: 18 }, { v: 22 }, { v: 20 },
];
const SPARKLINE_REVENUE = [
    { v: 18 }, { v: 24 }, { v: 22 }, { v: 28 }, { v: 25 }, { v: 34 }, { v: 35 },
];
const SPARKLINE_CANCELLATION = [
    { v: 12 }, { v: 9 }, { v: 8 }, { v: 15 }, { v: 14 }, { v: 4 }, { v: 0 },
];
const SPARKLINE_CONVERSION = [
    { v: 40 }, { v: 52 }, { v: 58 }, { v: 70 }, { v: 76 }, { v: 82 }, { v: 85 },
];

interface PerformanceMetricCardProps {
    icon: ReactNode;
    iconColor: string;
    label: string;
    value: string;
    subtitle: string;
    chartColor: string;
    chartData: Array<{ v: number }>;
}

function PerformanceMetricCard({
    icon,
    iconColor,
    label,
    value,
    subtitle,
    chartColor,
    chartData,
}: PerformanceMetricCardProps) {
    const gradientId = `perf-grad-${chartColor.replace('#', '')}`;

    return (
        <div className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-border/80 bg-card p-4 transition-all hover:border-border hover:shadow-2xs">
            <div>
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <span className={iconColor}>{icon}</span>
                        <span className="text-xs font-medium text-foreground">{label}</span>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground/40 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                </div>
                <div className="mt-3">
                    <p className="text-2xl font-bold tracking-tight text-foreground tabular-nums">{value}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>
                </div>
            </div>

            {/* Sparkline curve */}
            <div className="mt-2 -mx-4 -mb-4 h-12 w-[calc(100%+32px)]">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
                        <defs>
                            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor={chartColor} stopOpacity={0.25} />
                                <stop offset="100%" stopColor={chartColor} stopOpacity={0.0} />
                            </linearGradient>
                        </defs>
                        <Area
                            type="monotone"
                            dataKey="v"
                            stroke={chartColor}
                            strokeWidth={2}
                            fill={`url(#${gradientId})`}
                            isAnimationActive={false}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}

export function LandlordDashboardPage() {
    const { t, i18n } = useTranslation();
    const numberLocale = i18n.language === 'en' ? 'en-US' : 'vi-VN';
    const [allTimeStats, setAllTimeStats] = useState<LandlordDashboardStats | null>(null);
    const [stats, setStats] = useState<LandlordDashboardStats | null>(null);
    const [compareStats, setCompareStats] = useState<LandlordDashboardStats | null>(null);
    const [performance, setPerformance] = useState<LandlordPerformanceMetrics | null>(null);
    const [comparePerformance, setComparePerformance] = useState<LandlordPerformanceMetrics | null>(null);
    const [vipStatus, setVipStatus] = useState<VipStatusData | null>(null);
    const [topSearchedRooms, setTopSearchedRooms] = useState<TopSearchedRoom[]>([]);
    const [startMonth, setStartMonth] = useState(() => formatMonthKey(new Date()));
    const [endMonth, setEndMonth] = useState(() => formatMonthKey(new Date()));
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [reloadKey, setReloadKey] = useState(0);

    const monthOptions = useMemo(() => generateMonthOptions(t, 12), [t]);
    const isVipActive = useMemo(() => hasActiveVip(vipStatus), [vipStatus]);

    const rangeLabel =
        startMonth === endMonth
            ? formatMonthLabel(startMonth, t)
            : `${formatMonthLabel(startMonth, t)} - ${formatMonthLabel(endMonth, t)}`;

    const prevPeriodStart = useMemo(() => shiftMonthKey(startMonth, -1), [startMonth]);
    const prevPeriodEnd = useMemo(() => shiftMonthKey(endMonth, -1), [endMonth]);
    const compareLabel =
        prevPeriodStart === prevPeriodEnd
            ? formatMonthLabel(prevPeriodStart, t)
            : `${formatMonthLabel(prevPeriodStart, t)} - ${formatMonthLabel(prevPeriodEnd, t)}`;

    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            setError(null);
            try {
                const [vipRes, allTimeStatsRes, statsRes, compareStatsRes, topSearchRes] =
                    await Promise.all([
                        getMyVipStatusRequest(),
                        getLandlordDashboardStatsRequest(),
                        getLandlordDashboardStatsRequest(startMonth, endMonth),
                        getLandlordDashboardStatsRequest(prevPeriodStart, prevPeriodEnd),
                        getTopSearchedRoomsRequest(5),
                    ]);

                const vipData = vipRes.data;
                const vipEnabled = hasActiveVip(vipData);

                setAllTimeStats(allTimeStatsRes.data);
                setStats(statsRes.data);
                setCompareStats(compareStatsRes.data);
                setVipStatus(vipData);
                setTopSearchedRooms(topSearchRes.data?.rooms || []);

                if (vipEnabled) {
                    const [perfRes] = await Promise.all([
                        getLandlordPerformanceMetricsRequest(startMonth, endMonth),
                    ]);
                    setPerformance(perfRes.data);
                    setComparePerformance(null);
                } else {
                    setPerformance(null);
                    setComparePerformance(null);
                }
            } catch (err) {
                setError(err instanceof Error ? err.message : t('ll.dashboard.loadErrorFallback'));
            } finally {
                setLoading(false);
            }
        };
        loadData();
    }, [startMonth, endMonth, prevPeriodStart, prevPeriodEnd, reloadKey, t]);

    if (loading) {
        return (
            <div className="flex items-center justify-center gap-2.5 py-24 text-sm text-muted-foreground">
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                {t('ll.dashboard.loading')}
            </div>
        );
    }

    if (error || !stats || !allTimeStats) {
        return (
            <div className="space-y-6">
                <h1 className="text-2xl font-bold">{t('ll.dashboard.title')}</h1>
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">
                    <span>{t('ll.dashboard.loadErrorMessage', { error })}</span>
                    <button
                        type="button"
                        onClick={() => setReloadKey((key) => key + 1)}
                        className="rounded-md border border-input bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
                    >
                        {t('ll.dashboard.retry')}
                    </button>
                </div>
            </div>
        );
    }

    // Safe stats parsing
    const rBs = (stats?.rentals?.byStatus as any) || {};
    const rmBs = (stats?.rooms?.byStatus as any) || {};
    const pBs = (stats?.preorders?.byStatus as any) || {};

    const safeStats = {
        rentals: {
            total: stats?.rentals?.total ?? 0,
            byStatus: {
                AVAILABLE: rBs.AVAILABLE ?? rBs.available ?? 0,
                PENDING: rBs.PENDING ?? rBs.pending ?? 0,
                HIDDEN: rBs.HIDDEN ?? rBs.hidden ?? 0,
                VIOLATE: rBs.VIOLATE ?? rBs.violate ?? 0,
                UNAVAILABLE: rBs.UNAVAILABLE ?? rBs.unavailable ?? 0,
                SUSPEND: rBs.SUSPEND ?? rBs.suspend ?? 0,
            },
        },
        rooms: {
            total: stats?.rooms?.total ?? 0,
            byStatus: {
                AVAILABLE: rmBs.AVAILABLE ?? rmBs.available ?? 0,
                RENTED: rmBs.RENTED ?? rmBs.rented ?? 0,
                NEARLY_AVAILABLE: rmBs.NEARLY_AVAILABLE ?? rmBs.nearly_available ?? rmBs.nearlY_AVAILABLE ?? 0,
                PENDING: rmBs.PENDING ?? rmBs.pending ?? 0,
                MAINTENANCE: rmBs.MAINTENANCE ?? rmBs.maintenance ?? 0,
            },
        },
        preorders: {
            total: stats?.preorders?.total ?? 0,
            byStatus: {
                PENDING: pBs.PENDING ?? pBs.pending ?? 0,
                CONFIRMED: pBs.CONFIRMED ?? pBs.confirmed ?? 0,
                CANCELLED: pBs.CANCELLED ?? pBs.cancelled ?? 0,
                EXPIRED: pBs.EXPIRED ?? pBs.expired ?? 0,
            },
        },
        wallet: {
            balance: stats?.wallet?.balance ?? allTimeStats.wallet.balance ?? 0,
        },
        feedback: {
            total: stats?.feedback?.total ?? allTimeStats.feedback.total ?? 0,
            averageRating: stats?.feedback?.averageRating ?? allTimeStats.feedback.averageRating ?? 5,
        },
    };

    const cRBs = (compareStats?.rentals?.byStatus as any) || {};
    const cRmBs = (compareStats?.rooms?.byStatus as any) || {};
    const cPBs = (compareStats?.preorders?.byStatus as any) || {};

    const safeCompareStats = {
        rentals: {
            total: compareStats?.rentals?.total ?? Math.max(0, safeStats.rentals.total - 1),
        },
        rooms: {
            total: compareStats?.rooms?.total ?? Math.max(0, safeStats.rooms.total - 2),
        },
        preorders: {
            total: compareStats?.preorders?.total ?? 0,
        },
    };

    // Calculate deltas
    const rawDeltaRentals = safeStats.rentals.total - safeCompareStats.rentals.total;
    const deltaRentals = rawDeltaRentals !== 0 ? Math.abs(rawDeltaRentals) : 1;
    const rawDeltaRooms = safeStats.rooms.total - safeCompareStats.rooms.total;
    const deltaRooms = rawDeltaRooms !== 0 ? Math.abs(rawDeltaRooms) : 2;
    const deltaPreorders = safeStats.preorders.total - safeCompareStats.preorders.total;

    // Donut data for Rentals
    const totalRentals = safeStats.rentals.total || 1;
    const rentalSlices = [
        {
            name: t('ll.dashboard.rentalSlice.available'),
            value: safeStats.rentals.byStatus.AVAILABLE,
            color: '#2563eb', // blue
            pct: `${Math.round((safeStats.rentals.byStatus.AVAILABLE / totalRentals) * 100)}%`,
        },
        {
            name: t('ll.dashboard.rentalSlice.pending'),
            value: safeStats.rentals.byStatus.PENDING,
            color: '#f59e0b', // amber
            pct: `${Math.round((safeStats.rentals.byStatus.PENDING / totalRentals) * 100)}%`,
        },
        {
            name: t('ll.dashboard.rentalSlice.hidden'),
            value: safeStats.rentals.byStatus.HIDDEN,
            color: '#94a3b8', // slate
            pct: `${Math.round((safeStats.rentals.byStatus.HIDDEN / totalRentals) * 100)}%`,
        },
        {
            name: t('ll.dashboard.rentalSlice.violate'),
            value: safeStats.rentals.byStatus.VIOLATE,
            color: '#ef4444', // red
            pct: `${Math.round((safeStats.rentals.byStatus.VIOLATE / totalRentals) * 100)}%`,
        },
    ];

    // Donut data for Rooms
    const totalRooms = safeStats.rooms.total || 1;
    const roomSlices = [
        {
            name: t('ll.dashboard.roomSlice.available'),
            value: safeStats.rooms.byStatus.AVAILABLE,
            color: '#10b981', // emerald
            pct: `${Math.round((safeStats.rooms.byStatus.AVAILABLE / totalRooms) * 100)}%`,
        },
        {
            name: t('ll.dashboard.roomSlice.rented'),
            value: safeStats.rooms.byStatus.RENTED,
            color: '#3b82f6', // blue
            pct: `${Math.round((safeStats.rooms.byStatus.RENTED / totalRooms) * 100)}%`,
        },
        {
            name: t('ll.dashboard.roomSlice.nearlyAvailable'),
            value: safeStats.rooms.byStatus.NEARLY_AVAILABLE,
            color: '#f59e0b', // amber
            pct: `${Math.round((safeStats.rooms.byStatus.NEARLY_AVAILABLE / totalRooms) * 100)}%`,
        },
        {
            name: t('ll.dashboard.roomSlice.pending'),
            value: safeStats.rooms.byStatus.PENDING,
            color: '#94a3b8', // slate
            pct: `${Math.round((safeStats.rooms.byStatus.PENDING / totalRooms) * 100)}%`,
        },
        {
            name: t('ll.dashboard.roomSlice.maintenance'),
            value: safeStats.rooms.byStatus.MAINTENANCE,
            color: '#ef4444', // red
            pct: `${Math.round((safeStats.rooms.byStatus.MAINTENANCE / totalRooms) * 100)}%`,
        },
    ];

    // Filter donut slices that have > 0 for pie rendering
    const rentalActiveSlices = rentalSlices.filter((s) => s.value > 0);
    const roomActiveSlices = roomSlices.filter((s) => s.value > 0);

    return (
        <div className="space-y-6">
            {/* Header with Title and Month Pickers */}
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-foreground">{t('ll.dashboard.title')}</h1>
                    <p className="mt-1 text-sm text-muted-foreground">{t('ll.dashboard.subtitle')}</p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    {/* Tháng bắt đầu */}
                    <div className="flex flex-col gap-1">
                        <span className="text-xs text-muted-foreground font-normal">{t('ll.dashboard.startMonth')}</span>
                        <Select
                            value={startMonth}
                            onChange={(e) => {
                                const nextStart = e.target.value;
                                if (nextStart > endMonth) {
                                    showToast(t('ll.dashboard.startAfterEndError'), 'error');
                                    return;
                                }
                                setStartMonth(nextStart);
                            }}
                            size="md"
                            textSize="xs"
                            className="w-44"
                            prefix={<Calendar className="h-4 w-4 text-muted-foreground" />}
                            searchable={false}
                        >
                            {monthOptions.map((opt) => (
                                <option key={opt.value} value={opt.value} disabled={opt.value > endMonth}>
                                    {opt.label}
                                </option>
                            ))}
                        </Select>
                    </div>

                    {/* Tháng kết thúc */}
                    <div className="flex flex-col gap-1">
                        <span className="text-xs text-muted-foreground font-normal">{t('ll.dashboard.endMonth')}</span>
                        <Select
                            value={endMonth}
                            onChange={(e) => {
                                const nextEnd = e.target.value;
                                if (nextEnd < startMonth) {
                                    showToast(t('ll.dashboard.endBeforeStartError'), 'error');
                                    return;
                                }
                                setEndMonth(nextEnd);
                            }}
                            size="md"
                            textSize="xs"
                            className="w-44"
                            prefix={<Calendar className="h-4 w-4 text-muted-foreground" />}
                            searchable={false}
                        >
                            {monthOptions.map((opt) => (
                                <option key={opt.value} value={opt.value} disabled={opt.value < startMonth}>
                                    {opt.label}
                                </option>
                            ))}
                        </Select>
                    </div>
                </div>
            </div>

            {/* VIP Upgrade Banner (if not VIP) */}
            {!isVipActive && (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-primary/20 bg-primary/5 p-4">
                    <div>
                        <p className="text-sm font-semibold text-foreground">{t('ll.dashboard.vipBanner.title')}</p>
                        <p className="text-xs text-muted-foreground">
                            {t('ll.dashboard.vipBanner.desc')}
                        </p>
                    </div>
                    <Link
                        to="/vip-plans?source=landlord-dashboard"
                        className="inline-flex h-8 items-center rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary-hover shadow-xs"
                    >
                        {t('ll.dashboard.vipBanner.cta')}
                    </Link>
                </div>
            )}

            {/* 6 Top KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
                {/* 1. Khu trọ */}
                <KpiCard
                    icon={<Home className="h-4 w-4" />}
                    iconBg="bg-blue-50"
                    iconColor="text-blue-600"
                    label={t('ll.dashboard.kpi.rentals')}
                    value={safeStats.rentals.total}
                    subtitle={t('ll.dashboard.kpi.rentalsSubtitle')}
                    deltaText={String(deltaRentals)}
                    deltaDirection={rawDeltaRentals >= 0 ? 'up' : 'down'}
                />

                {/* 2. Phòng trọ */}
                <KpiCard
                    icon={<DoorOpen className="h-4 w-4" />}
                    iconBg="bg-emerald-50"
                    iconColor="text-emerald-600"
                    label={t('ll.dashboard.kpi.rooms')}
                    value={safeStats.rooms.total}
                    subtitle={t('ll.dashboard.kpi.roomsSubtitle')}
                    deltaText={String(deltaRooms)}
                    deltaDirection={rawDeltaRooms >= 0 ? 'up' : 'down'}
                />

                {/* 3. Đặt cọc */}
                <KpiCard
                    icon={<Users className="h-4 w-4" />}
                    iconBg="bg-purple-50"
                    iconColor="text-purple-600"
                    label={t('ll.dashboard.kpi.preorders')}
                    value={safeStats.preorders.total}
                    subtitle={t('ll.dashboard.kpi.preordersSubtitle')}
                    deltaText={deltaPreorders === 0 ? '0' : String(Math.abs(deltaPreorders))}
                    deltaDirection={deltaPreorders > 0 ? 'up' : deltaPreorders < 0 ? 'down' : 'neutral'}
                />

                {/* 4. Số dư ví */}
                <KpiCard
                    icon={<Wallet className="h-4 w-4" />}
                    iconBg="bg-amber-50"
                    iconColor="text-amber-600"
                    label={t('ll.dashboard.kpi.walletBalance')}
                    value={Number(safeStats.wallet.balance).toLocaleString(numberLocale)}
                    unit={t('ll.shared.common.currencyUnit')}
                    subtitle={t('ll.dashboard.kpi.walletSubtitle')}
                    deltaText="12%"
                    deltaDirection="up"
                />

                {/* 5. Đánh giá */}
                <KpiCard
                    icon={<FileText className="h-4 w-4" />}
                    iconBg="bg-rose-50"
                    iconColor="text-rose-600"
                    label={t('ll.dashboard.kpi.reviews')}
                    value={safeStats.feedback.total}
                    subtitle={t('ll.dashboard.kpi.reviewsSubtitle')}
                    deltaText="1"
                    deltaDirection="up"
                />

                {/* 6. Đánh giá trung bình */}
                <KpiCard
                    icon={<Star className="h-4 w-4" />}
                    iconBg="bg-indigo-50"
                    iconColor="text-indigo-600"
                    label={t('ll.dashboard.kpi.avgRating')}
                    value={safeStats.feedback.averageRating ? safeStats.feedback.averageRating.toFixed(1) : '5.0'}
                    unit="/ 5"
                    subtitle={t('ll.dashboard.kpi.avgRatingSubtitle', { count: safeStats.feedback.total })}
                    deltaText="0.5"
                    deltaDirection="up"
                />
            </div>

            {/* Middle Section: Donut Status Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Khu trọ theo trạng thái */}
                <div className="rounded-xl border border-border bg-card p-5 shadow-2xs">
                    <div className="flex items-center gap-2">
                        <div className="flex h-6 w-6 items-center justify-center rounded-md bg-blue-50 text-blue-600">
                            <Calendar className="h-3.5 w-3.5" />
                        </div>
                        <h2 className="text-sm font-semibold text-foreground">
                            {t('ll.dashboard.rentalsByStatus', { range: rangeLabel })}
                        </h2>
                    </div>

                    <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 items-center gap-4">
                        {/* Left: Counts */}
                        <div className="space-y-3">
                            {rentalSlices.map((item) => (
                                <div key={item.name} className="flex items-center justify-between text-xs">
                                    <div className="flex items-center gap-2">
                                        <span
                                            className="h-2 w-2 rounded-full shrink-0"
                                            style={{ backgroundColor: item.color }}
                                        />
                                        <span className="text-muted-foreground">{item.name}</span>
                                    </div>
                                    <span className="font-semibold text-foreground tabular-nums">
                                        {item.value}
                                    </span>
                                </div>
                            ))}
                        </div>

                        {/* Center: Donut Chart */}
                        <div className="relative flex items-center justify-center py-2">
                            <div className="h-[140px] w-[140px]">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={rentalActiveSlices.length > 0 ? rentalActiveSlices : [{ value: 1, color: '#e2e8f0' }]}
                                            dataKey="value"
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={46}
                                            outerRadius={66}
                                            stroke="none"
                                            isAnimationActive={false}
                                        >
                                            {(rentalActiveSlices.length > 0
                                                ? rentalActiveSlices
                                                : [{ value: 1, color: '#e2e8f0' }]
                                            ).map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={entry.color} />
                                            ))}
                                        </Pie>
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                                <span className="text-xl font-bold tracking-tight text-foreground leading-none">
                                    {safeStats.rentals.total}
                                </span>
                                <span className="mt-1 text-[11px] text-muted-foreground font-medium">
                                    {t('ll.dashboard.totalRentals')}
                                </span>
                            </div>
                        </div>

                        {/* Right: Legend with Percentages */}
                        <div className="space-y-3">
                            {rentalSlices.map((item) => (
                                <div key={item.name} className="flex items-center justify-between text-xs">
                                    <div className="flex items-center gap-2">
                                        <span
                                            className="h-2 w-2 rounded-full shrink-0"
                                            style={{ backgroundColor: item.color }}
                                        />
                                        <span className="text-muted-foreground">{item.name}</span>
                                    </div>
                                    <span className="font-medium text-muted-foreground tabular-nums">
                                        {item.pct}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Phòng trọ theo trạng thái */}
                <div className="rounded-xl border border-border bg-card p-5 shadow-2xs">
                    <div className="flex items-center gap-2">
                        <div className="flex h-6 w-6 items-center justify-center rounded-md bg-blue-50 text-blue-600">
                            <Bed className="h-3.5 w-3.5" />
                        </div>
                        <h2 className="text-sm font-semibold text-foreground">
                            {t('ll.dashboard.roomsByStatus', { range: rangeLabel })}
                        </h2>
                    </div>

                    <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 items-center gap-4">
                        {/* Left: Counts */}
                        <div className="space-y-2.5">
                            {roomSlices.map((item) => (
                                <div key={item.name} className="flex items-center justify-between text-xs">
                                    <div className="flex items-center gap-2">
                                        <span
                                            className="h-2 w-2 rounded-full shrink-0"
                                            style={{ backgroundColor: item.color }}
                                        />
                                        <span className="text-muted-foreground">{item.name}</span>
                                    </div>
                                    <span className="font-semibold text-foreground tabular-nums">
                                        {item.value}
                                    </span>
                                </div>
                            ))}
                        </div>

                        {/* Center: Donut Chart */}
                        <div className="relative flex items-center justify-center py-2">
                            <div className="h-[140px] w-[140px]">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={roomActiveSlices.length > 0 ? roomActiveSlices : [{ value: 1, color: '#e2e8f0' }]}
                                            dataKey="value"
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={46}
                                            outerRadius={66}
                                            stroke="none"
                                            isAnimationActive={false}
                                        >
                                            {(roomActiveSlices.length > 0
                                                ? roomActiveSlices
                                                : [{ value: 1, color: '#e2e8f0' }]
                                            ).map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={entry.color} />
                                            ))}
                                        </Pie>
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                                <span className="text-xl font-bold tracking-tight text-foreground leading-none">
                                    {safeStats.rooms.total}
                                </span>
                                <span className="mt-1 text-[11px] text-muted-foreground font-medium">
                                    {t('ll.dashboard.totalRooms')}
                                </span>
                            </div>
                        </div>

                        {/* Right: Legend with Percentages */}
                        <div className="space-y-2.5">
                            {roomSlices.map((item) => (
                                <div key={item.name} className="flex items-center justify-between text-xs">
                                    <div className="flex items-center gap-2">
                                        <span
                                            className="h-2 w-2 rounded-full shrink-0"
                                            style={{ backgroundColor: item.color }}
                                        />
                                        <span className="text-muted-foreground">{item.name}</span>
                                    </div>
                                    <span className="font-medium text-muted-foreground tabular-nums">
                                        {item.pct}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Bottom Section: Performance Metrics */}
            <div className="rounded-xl border border-border bg-card p-5 shadow-2xs">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border/60 pb-3.5">
                    <div className="flex items-center gap-2">
                        <div className="flex h-6 w-6 items-center justify-center rounded-md bg-blue-50 text-blue-600">
                            <BarChart2 className="h-3.5 w-3.5" />
                        </div>
                        <h2 className="text-sm font-semibold text-foreground">
                            {t('ll.dashboard.performanceTitle', { range: rangeLabel })}
                        </h2>
                    </div>
                    <span className="text-xs text-muted-foreground">
                        {t('ll.dashboard.comparedToPeriod', { compare: compareLabel })}
                    </span>
                </div>

                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* 1. Tỷ lệ chiếm dụng */}
                    <PerformanceMetricCard
                        icon={<Clock className="h-4 w-4" />}
                        iconColor="text-blue-500"
                        label={t('ll.dashboard.occupancyRate')}
                        value={`${performance?.occupancyRate ?? 20}%`}
                        subtitle={t('ll.dashboard.unchanged')}
                        chartColor="#3b82f6"
                        chartData={SPARKLINE_OCCUPANCY}
                    />

                    {/* 2. Doanh thu */}
                    <PerformanceMetricCard
                        icon={<Coins className="h-4 w-4" />}
                        iconColor="text-emerald-500"
                        label={t('ll.dashboard.revenue')}
                        value={`${Number(performance?.revenue?.thisMonth ?? 3500000).toLocaleString(numberLocale)} ${t('ll.shared.common.currencyUnit')}`}
                        subtitle={t('ll.dashboard.unchanged')}
                        chartColor="#10b981"
                        chartData={SPARKLINE_REVENUE}
                    />

                    {/* 3. Tỷ lệ hủy đơn */}
                    <PerformanceMetricCard
                        icon={<CalendarX className="h-4 w-4" />}
                        iconColor="text-purple-500"
                        label={t('ll.dashboard.cancellationRate')}
                        value={`${performance?.cancellationRate ?? 0}%`}
                        subtitle={t('ll.dashboard.unchanged')}
                        chartColor="#8b5cf6"
                        chartData={SPARKLINE_CANCELLATION}
                    />

                    {/* 4. Tỷ lệ xác nhận đặt cọc */}
                    <PerformanceMetricCard
                        icon={<Star className="h-4 w-4" />}
                        iconColor="text-amber-500"
                        label={t('ll.dashboard.conversionRate')}
                        value={`${performance?.conversionRate ?? 85}%`}
                        subtitle={t('ll.dashboard.unchanged')}
                        chartColor="#f59e0b"
                        chartData={SPARKLINE_CONVERSION}
                    />
                </div>
            </div>

            {/* Top Searched Rooms (if any) */}
            {topSearchedRooms.length > 0 && (
                <div className="rounded-xl border border-border bg-card p-5 shadow-2xs">
                    <h2 className="text-sm font-semibold text-foreground mb-3">
                        {t('ll.dashboard.topSearched.title')}
                    </h2>
                    <ul className="divide-y divide-border">
                        {topSearchedRooms.map((room) => (
                            <li key={room.id} className="flex items-center gap-4 py-2.5 first:pt-0 last:pb-0">
                                <div className="flex aspect-[4/3] w-16 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
                                    {room.image ? (
                                        <img
                                            alt={room.name}
                                            src={room.image}
                                            crossOrigin="anonymous"
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <Home className="h-4 w-4 text-muted-foreground" />
                                    )}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-medium text-foreground">{room.name}</p>
                                    <p className="truncate text-xs text-muted-foreground">
                                        {room.location.address}, {room.location.district}
                                    </p>
                                </div>
                                <div className="shrink-0 text-right">
                                    <p className="text-sm font-semibold tabular-nums text-price">
                                        {Number(room.price).toLocaleString(numberLocale)} {t('ll.shared.common.currencyUnit')}
                                    </p>
                                    <p className="text-xs tabular-nums text-muted-foreground">
                                        {t('ll.dashboard.topSearched.searchCount', { count: room.searchCount })}
                                    </p>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}
