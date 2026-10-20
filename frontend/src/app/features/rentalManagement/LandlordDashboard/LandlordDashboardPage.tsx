import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Button, Select, Spin } from 'antd';
import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
} from 'recharts';
import { cn } from '@/lib/utils';
import { getLandlordDashboardStatsRequest, getLandlordPerformanceMetricsRequest, getMyVipStatusRequest, getTopSearchedRoomsRequest, type LandlordDashboardStats, type LandlordPerformanceMetrics, type TopSearchedRoom, type VipStatusData } from '@/lib/api';

type DeltaOptions = {
    inverse?: boolean;
    isPercent?: boolean;
};

const CHART_MAIN = '#1F3D99';
const CHART_COMPARE = '#D4D4D8';
const CHART_GRID = '#EFEFF1';
const CHART_TICK = { fontSize: 12, fill: '#5C5C66' };

function formatMonthKey(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
}

function formatMonthLabel(monthKey: string): string {
    const [year, month] = monthKey.split('-');
    return `Tháng ${month}/${year}`;
}

function generateMonthOptions(total: number = 12): Array<{ label: string; value: string }> {
    const options: Array<{ label: string; value: string }> = [];
    const now = new Date();
    for (let i = 0; i < total; i += 1) {
        const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const value = formatMonthKey(monthDate);
        options.push({ label: formatMonthLabel(value), value });
    }
    return options;
}

function renderDelta(current: number, previous: number, options?: DeltaOptions) {
    const diff = current - previous;
    const isIncrease = diff > 0;
    const isDecrease = diff < 0;
    const inverse = options?.inverse ?? false;
    const percentText = options?.isPercent ? '%' : '';
    const directionGood = inverse ? isDecrease : isIncrease;

    const diffValue = Math.abs(diff).toLocaleString('vi-VN', {
        minimumFractionDigits: options?.isPercent ? 2 : 0,
        maximumFractionDigits: options?.isPercent ? 2 : 0,
    });

    return (
        <span
            className={cn(
                'text-xs tabular-nums',
                diff === 0 ? 'text-muted-foreground' : directionGood ? 'text-positive' : 'text-destructive'
            )}
        >
            {diff === 0 ? 'Không đổi' : `${isIncrease ? '+' : '-'}${diffValue}${percentText}`}
        </span>
    );
}

function Kpi({ label, value, unit, extra }: { label: string; value: ReactNode; unit?: string; extra?: ReactNode }) {
    return (
        <div className="bg-card p-4">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
                {value}
                {unit ? <span className="ml-1 text-sm font-normal text-muted-foreground">{unit}</span> : null}
            </p>
            {extra ? <div className="mt-1">{extra}</div> : null}
        </div>
    );
}

function Panel({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
    return (
        <section className={cn('rounded-lg border border-border bg-card', className)}>
            <h2 className="border-b border-border px-4 py-2.5 text-sm font-semibold">{title}</h2>
            <div className="p-4">{children}</div>
        </section>
    );
}

function StatusList({ rows }: { rows: Array<{ label: string; value: number; alert?: boolean; extra?: ReactNode }> }) {
    return (
        <dl className="divide-y divide-border">
            {rows.map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-4 py-2 text-sm first:pt-0 last:pb-0">
                    <dt className="text-muted-foreground">{row.label}</dt>
                    <dd className="flex items-baseline gap-2.5">
                        {row.extra}
                        <span className={cn('font-medium tabular-nums', row.alert && row.value > 0 ? 'text-destructive' : 'text-foreground')}>
                            {row.value.toLocaleString('vi-VN')}
                        </span>
                    </dd>
                </div>
            ))}
        </dl>
    );
}

function StatusBarChart({ data, currentLabel, previousLabel }: { data: Array<{ name: string; current: number; previous: number }>; currentLabel: string; previousLabel: string }) {
    return (
        <ResponsiveContainer width="100%" height={260}>
            <BarChart data={data} barGap={2} margin={{ top: 4, right: 0, bottom: 0, left: -20 }}>
                <CartesianGrid stroke={CHART_GRID} vertical={false} />
                <XAxis dataKey="name" tick={CHART_TICK} axisLine={false} tickLine={false} interval={0} />
                <YAxis tick={CHART_TICK} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip cursor={{ fill: '#F7F7F8' }} />
                <Legend iconType="square" iconSize={10} wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="current" fill={CHART_MAIN} name={currentLabel} radius={[3, 3, 0, 0]} maxBarSize={24} />
                <Bar dataKey="previous" fill={CHART_COMPARE} name={previousLabel} radius={[3, 3, 0, 0]} maxBarSize={24} />
            </BarChart>
        </ResponsiveContainer>
    );
}

function hasActiveVip(status: VipStatusData | null): boolean {
    if (!status?.isVip) return false;
    if (!status.vipExpiresAt) return false;
    return new Date(status.vipExpiresAt).getTime() > Date.now();
}

export function LandlordDashboardPage() {
    const [allTimeStats, setAllTimeStats] = useState<LandlordDashboardStats | null>(null);
    const [stats, setStats] = useState<LandlordDashboardStats | null>(null);
    const [compareStats, setCompareStats] = useState<LandlordDashboardStats | null>(null);
    const [performance, setPerformance] = useState<LandlordPerformanceMetrics | null>(null);
    const [comparePerformance, setComparePerformance] = useState<LandlordPerformanceMetrics | null>(null);
    const [vipStatus, setVipStatus] = useState<VipStatusData | null>(null);
    const [topSearchedRooms, setTopSearchedRooms] = useState<TopSearchedRoom[]>([]);
    const [selectedMonth, setSelectedMonth] = useState(() => formatMonthKey(new Date()));
    const [compareMonth, setCompareMonth] = useState(() => formatMonthKey(new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1)));
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [reloadKey, setReloadKey] = useState(0);
    const monthOptions = useMemo(() => generateMonthOptions(12), []);
    const isVipActive = useMemo(() => hasActiveVip(vipStatus), [vipStatus]);

    const selectedMonthLabel = formatMonthLabel(selectedMonth);
    const compareMonthLabel = formatMonthLabel(compareMonth);

    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            setError(null);
            try {
                const [vipRes, allTimeStatsRes, statsRes, topSearchRes] = await Promise.all([
                    getMyVipStatusRequest(),
                    getLandlordDashboardStatsRequest(),
                    getLandlordDashboardStatsRequest(selectedMonth),
                    getTopSearchedRoomsRequest(5),
                ]);

                const vipData = vipRes.data;
                const vipEnabled = hasActiveVip(vipData);

                setAllTimeStats(allTimeStatsRes.data);
                setStats(statsRes.data);
                setVipStatus(vipData);
                setTopSearchedRooms(topSearchRes.data.rooms);

                if (vipEnabled) {
                    const [perfRes, compareStatsRes, comparePerfRes] = await Promise.all([
                        getLandlordPerformanceMetricsRequest(selectedMonth),
                        getLandlordDashboardStatsRequest(compareMonth),
                        getLandlordPerformanceMetricsRequest(compareMonth),
                    ]);
                    setPerformance(perfRes.data);
                    setCompareStats(compareStatsRes.data);
                    setComparePerformance(comparePerfRes.data);
                } else {
                    setPerformance(null);
                    setCompareStats(null);
                    setComparePerformance(null);
                }
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Lỗi khi tải dữ liệu');
            } finally {
                setLoading(false);
            }
        };
        loadData();
    }, [selectedMonth, compareMonth, reloadKey]);

    if (loading) {
        return (
            <div className="flex items-center justify-center gap-2.5 py-17 text-sm text-muted-foreground">
                <Spin />
                Đang tải dữ liệu...
            </div>
        );
    }

    if (error || !stats || !allTimeStats) {
        return (
            <div className="space-y-6.5">
                <h1 className="text-2xl font-semibold">Tổng quan</h1>
                <div className="flex flex-wrap items-center gap-2.5 rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">
                    <span title={error ?? undefined}>Không tải được dữ liệu tổng quan.</span>
                    <Button type="link" size="small" className="!px-0" onClick={() => setReloadKey((key) => key + 1)}>
                        Thử lại
                    </Button>
                </div>
            </div>
        );
    }

    // Prepare chart data
    const rentalStatusData = [
        {
            name: 'Đang hiển thị',
            current: stats.rentals.byStatus.AVAILABLE,
            previous: compareStats?.rentals.byStatus.AVAILABLE ?? 0,
        },
        {
            name: 'Tạm ngưng',
            current: stats.rentals.byStatus.UNAVAILABLE,
            previous: compareStats?.rentals.byStatus.UNAVAILABLE ?? 0,
        },
        {
            name: 'Đã ẩn',
            current: stats.rentals.byStatus.HIDDEN,
            previous: compareStats?.rentals.byStatus.HIDDEN ?? 0,
        },
        {
            name: 'Vi phạm',
            current: stats.rentals.byStatus.VIOLATE,
            previous: compareStats?.rentals.byStatus.VIOLATE ?? 0,
        },
        {
            name: 'Chờ duyệt',
            current: stats.rentals.byStatus.PENDING,
            previous: compareStats?.rentals.byStatus.PENDING ?? 0,
        },
        {
            name: 'Tạm khóa',
            current: stats.rentals.byStatus.SUSPEND,
            previous: compareStats?.rentals.byStatus.SUSPEND ?? 0,
        },
    ];

    const preorderStatusData = [
        {
            name: 'Chờ xác nhận',
            current: stats.preorders.byStatus.PENDING,
            previous: compareStats?.preorders.byStatus.PENDING ?? 0,
        },
        {
            name: 'Đã duyệt',
            current: stats.preorders.byStatus.CONFIRMED,
            previous: compareStats?.preorders.byStatus.CONFIRMED ?? 0,
        },
        {
            name: 'Đã hủy',
            current: stats.preorders.byStatus.CANCELLED,
            previous: compareStats?.preorders.byStatus.CANCELLED ?? 0,
        },
        {
            name: 'Hết hạn',
            current: stats.preorders.byStatus.EXPIRED,
            previous: compareStats?.preorders.byStatus.EXPIRED ?? 0,
        },
    ];

    const roomStatusData = [
        {
            name: 'Sẵn sàng cho thuê',
            current: stats.rooms.byStatus.AVAILABLE,
            previous: compareStats?.rooms.byStatus.AVAILABLE ?? 0,
        },
        {
            name: 'Đang thuê',
            current: stats.rooms.byStatus.RENTED,
            previous: compareStats?.rooms.byStatus.RENTED ?? 0,
        },
        {
            name: 'Sắp trống',
            current: stats.rooms.byStatus.NEARLY_AVAILABLE,
            previous: compareStats?.rooms.byStatus.NEARLY_AVAILABLE ?? 0,
        },
        {
            name: 'Chờ duyệt',
            current: stats.rooms.byStatus.PENDING,
            previous: compareStats?.rooms.byStatus.PENDING ?? 0,
        },
        {
            name: 'Bảo trì',
            current: stats.rooms.byStatus.MAINTENANCE,
            previous: compareStats?.rooms.byStatus.MAINTENANCE ?? 0,
        },
    ];

    return (
        <div className="space-y-6.5">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold">Tổng quan</h1>
                    <p className="mt-1 text-sm text-muted-foreground">Nhà cho thuê, phòng trọ và đặt cọc của bạn.</p>
                </div>
                {isVipActive ? (
                    <div className="flex flex-wrap items-end gap-2.5">
                        <label className="flex flex-col gap-1 text-sm text-muted-foreground">
                            Tháng cần xem
                            <Select value={selectedMonth} options={monthOptions} className="min-w-40" onChange={setSelectedMonth} />
                        </label>
                        <label className="flex flex-col gap-1 text-sm text-muted-foreground">
                            So sánh với
                            <Select value={compareMonth} options={monthOptions} className="min-w-40" onChange={setCompareMonth} />
                        </label>
                    </div>
                ) : null}
            </div>

            {!isVipActive ? (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-card p-4">
                    <div>
                        <p className="text-sm font-medium text-foreground">Tính năng VIP cho chủ trọ</p>
                        <p className="text-sm text-muted-foreground">
                            Nâng cấp VIP để mở khóa chỉ số hiệu suất nâng cao và so sánh dữ liệu theo tháng.
                        </p>
                    </div>
                    <Link to="/vip-plans?source=landlord-dashboard">
                        <Button type="primary">Đăng ký VIP Landlord</Button>
                    </Link>
                </div>
            ) : null}

            {/* All-time KPIs */}
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-3 xl:grid-cols-6">
                <Kpi label="Nhà cho thuê" value={allTimeStats.rentals.total.toLocaleString('vi-VN')} />
                <Kpi label="Phòng trọ" value={allTimeStats.rooms.total.toLocaleString('vi-VN')} />
                <Kpi label="Đặt cọc" value={allTimeStats.preorders.total.toLocaleString('vi-VN')} />
                <Kpi label="Số dư ví" value={Number(allTimeStats.wallet.balance).toLocaleString('vi-VN')} unit="đ" />
                <Kpi label="Đánh giá" value={allTimeStats.feedback.total.toLocaleString('vi-VN')} />
                <Kpi label="Đánh giá trung bình" value={allTimeStats.feedback.averageRating.toFixed(1)} unit="/ 5" />
            </div>

            {/* Status breakdown */}
            <div className="grid gap-4 lg:grid-cols-2">
                <Panel title={`Nhà cho thuê theo trạng thái · ${selectedMonthLabel}`}>
                    <StatusList
                        rows={[
                            { label: 'Đang hiển thị', value: stats.rentals.byStatus.AVAILABLE },
                            { label: 'Chờ duyệt', value: stats.rentals.byStatus.PENDING },
                            { label: 'Tạm ẩn', value: stats.rentals.byStatus.HIDDEN },
                            { label: 'Vi phạm', value: stats.rentals.byStatus.VIOLATE, alert: true },
                        ]}
                    />
                </Panel>
                <Panel title={`Phòng theo trạng thái · ${selectedMonthLabel}`}>
                    <StatusList
                        rows={[
                            { label: 'Sẵn sàng', value: stats.rooms.byStatus.AVAILABLE },
                            { label: 'Đang thuê', value: stats.rooms.byStatus.RENTED },
                            { label: 'Sắp trống', value: stats.rooms.byStatus.NEARLY_AVAILABLE },
                            { label: 'Chờ duyệt', value: stats.rooms.byStatus.PENDING },
                            { label: 'Bảo trì', value: stats.rooms.byStatus.MAINTENANCE },
                        ]}
                    />
                </Panel>
            </div>

            {/* Performance Metrics */}
            {isVipActive && performance && comparePerformance && (
                <section className="space-y-2.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2.5">
                        <h2 className="text-lg font-semibold">Hiệu suất {selectedMonthLabel}</h2>
                        <p className="text-sm text-muted-foreground">Thay đổi so với {compareMonthLabel}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border lg:grid-cols-4">
                        <Kpi
                            label="Tỷ lệ chiếm dụng"
                            value={performance.occupancyRate}
                            unit="%"
                            extra={renderDelta(performance.occupancyRate, comparePerformance.occupancyRate, { isPercent: true })}
                        />
                        <Kpi
                            label="Doanh thu"
                            value={Number(performance.revenue.thisMonth).toLocaleString('vi-VN')}
                            unit="đ"
                            extra={renderDelta(performance.revenue.thisMonth, comparePerformance.revenue.thisMonth)}
                        />
                        <Kpi
                            label="Tỷ lệ hủy đơn"
                            value={performance.cancellationRate}
                            unit="%"
                            extra={renderDelta(performance.cancellationRate, comparePerformance.cancellationRate, { inverse: true, isPercent: true })}
                        />
                        <Kpi
                            label="Tỷ lệ xác nhận đặt cọc"
                            value={performance.conversionRate}
                            unit="%"
                            extra={renderDelta(performance.conversionRate, comparePerformance.conversionRate, { isPercent: true })}
                        />
                    </div>
                    <div className="flex flex-wrap items-center gap-x-6.5 gap-y-1.5 rounded-lg border border-border bg-card p-4 text-sm">
                        <span className="text-muted-foreground">
                            Tổng doanh thu{' '}
                            <span className="font-semibold tabular-nums text-foreground">
                                {Number(performance.revenue.total).toLocaleString('vi-VN')} đ
                            </span>
                        </span>
                        <span className="text-muted-foreground">
                            Đơn đang cho thuê <span className="font-medium tabular-nums text-foreground">{performance.bookingStats.active}</span>
                        </span>
                        <span className="text-muted-foreground">
                            Đơn đã hủy <span className="font-medium tabular-nums text-foreground">{performance.bookingStats.cancelled}</span>
                        </span>
                        <span className="text-muted-foreground">
                            Tổng cộng <span className="font-medium tabular-nums text-foreground">{performance.bookingStats.total}</span>{' '}
                            {renderDelta(performance.bookingStats.total, comparePerformance.bookingStats.total)}
                        </span>
                    </div>
                </section>
            )}

            {/* Top Searched Rooms */}
            {topSearchedRooms.length > 0 && (
                <Panel title="Phòng được tìm kiếm nhiều">
                    <ul className="divide-y divide-border">
                        {topSearchedRooms.map((room) => (
                            <li key={room.id} className="flex items-center gap-4 py-2.5 first:pt-0 last:pb-0">
                                <div className="flex aspect-[4/3] w-16 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
                                    {room.image ? (
                                        <img alt={room.name} src={room.image} crossOrigin="anonymous" className="h-full w-full object-cover" />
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
                                        {Number(room.price).toLocaleString('vi-VN')} đ
                                    </p>
                                    <p className="text-xs tabular-nums text-muted-foreground">{room.searchCount} lượt tìm</p>
                                </div>
                            </li>
                        ))}
                    </ul>
                </Panel>
            )}

            {isVipActive ? (
                <div className="grid gap-4 lg:grid-cols-2">
                    <Panel title="Trạng thái nhà cho thuê">
                        <StatusBarChart data={rentalStatusData} currentLabel={selectedMonthLabel} previousLabel={compareMonthLabel} />
                    </Panel>
                    <Panel title="Trạng thái phòng trọ">
                        <StatusBarChart data={roomStatusData} currentLabel={selectedMonthLabel} previousLabel={compareMonthLabel} />
                    </Panel>
                    <Panel title="Trạng thái đặt cọc">
                        <StatusBarChart data={preorderStatusData} currentLabel={selectedMonthLabel} previousLabel={compareMonthLabel} />
                    </Panel>
                    <Panel title={`Biến động trạng thái so với ${compareMonthLabel}`}>
                        <StatusList
                            rows={[
                                { label: 'Nhà đang hiển thị', value: stats.rentals.byStatus.AVAILABLE, extra: renderDelta(stats.rentals.byStatus.AVAILABLE, compareStats?.rentals.byStatus.AVAILABLE ?? 0) },
                                { label: 'Nhà tạm ngưng', value: stats.rentals.byStatus.UNAVAILABLE, extra: renderDelta(stats.rentals.byStatus.UNAVAILABLE, compareStats?.rentals.byStatus.UNAVAILABLE ?? 0) },
                                { label: 'Nhà đã ẩn', value: stats.rentals.byStatus.HIDDEN, extra: renderDelta(stats.rentals.byStatus.HIDDEN, compareStats?.rentals.byStatus.HIDDEN ?? 0) },
                                { label: 'Đơn xác nhận', value: stats.preorders.byStatus.CONFIRMED, extra: renderDelta(stats.preorders.byStatus.CONFIRMED, compareStats?.preorders.byStatus.CONFIRMED ?? 0) },
                                { label: 'Phòng đang thuê', value: stats.rooms.byStatus.RENTED, extra: renderDelta(stats.rooms.byStatus.RENTED, compareStats?.rooms.byStatus.RENTED ?? 0) },
                                { label: 'Phòng sắp trống', value: stats.rooms.byStatus.NEARLY_AVAILABLE, extra: renderDelta(stats.rooms.byStatus.NEARLY_AVAILABLE, compareStats?.rooms.byStatus.NEARLY_AVAILABLE ?? 0) },
                            ]}
                        />
                    </Panel>
                </div>
            ) : null}
        </div>
    );
}
