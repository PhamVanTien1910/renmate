import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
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
import {
    getModeratorOverview,
    listModerationHistory,
} from './shared/moderator-storage';
import type { ModerationHistoryRecord } from './shared/types';
import { cn } from '@/lib/utils';

interface OverviewState {
    openQueueCount: number;
    pendingRentalCount: number;
    pendingRoomPostCount: number;
    openReportCount: number;
    flaggedReviewCount: number;
    resolvedReportCount: number;
    approvedRentalCount: number;
    approvedRoomPostCount: number;
    approvedReviewCount: number;
    rejectedReviewCount: number;
}

const initialOverview: OverviewState = {
    openQueueCount: 0,
    pendingRentalCount: 0,
    pendingRoomPostCount: 0,
    openReportCount: 0,
    flaggedReviewCount: 0,
    resolvedReportCount: 0,
    approvedRentalCount: 0,
    approvedRoomPostCount: 0,
    approvedReviewCount: 0,
    rejectedReviewCount: 0,
};

type OverviewKey = keyof OverviewState;

const queueLinks: { label: string; path: string; key: OverviewKey; urgent?: boolean }[] = [
    { label: 'Hàng đợi kiểm duyệt', path: '/moderator/queue', key: 'openQueueCount' },
    { label: 'Nhà cho thuê chờ duyệt', path: '/moderator/rentals', key: 'pendingRentalCount' },
    { label: 'Bài đăng phòng chờ duyệt', path: '/moderator/room-posts', key: 'pendingRoomPostCount' },
    { label: 'Báo cáo vi phạm đang mở', path: '/moderator/reports', key: 'openReportCount', urgent: true },
    { label: 'Đánh giá bị gắn cờ', path: '/moderator/reviews', key: 'flaggedReviewCount' },
];

const doneStats: { label: string; key: OverviewKey }[] = [
    { label: 'Nhà đã duyệt', key: 'approvedRentalCount' },
    { label: 'Phòng đã duyệt', key: 'approvedRoomPostCount' },
    { label: 'Báo cáo đã xử lý', key: 'resolvedReportCount' },
    { label: 'Đánh giá từ chối', key: 'rejectedReviewCount' },
];

type Tone = 'success' | 'danger' | 'warning' | 'neutral';

const actionTones: Record<string, Tone> = {
    APPROVE: 'success',
    REJECT: 'danger',
    HIDE: 'warning',
    DISMISS: 'neutral',
    BAN: 'danger',
    SUSPEND: 'warning',
    UNSUSPEND: 'neutral',
    CLAIM: 'neutral',
    RELEASE: 'neutral',
    RESOLVE: 'success',
    approve_listing: 'success',
    reject_listing: 'danger',
    approve_room_post: 'success',
    reject_room_post: 'danger',
    warning: 'warning',
    remove_content: 'danger',
    restrict_content: 'warning',
    dismiss_report: 'neutral',
};

const toneClass: Record<Tone, string> = {
    success: 'bg-emerald-50 text-emerald-800',
    danger: 'bg-red-50 text-red-800',
    warning: 'bg-amber-50 text-amber-800',
    neutral: 'bg-muted text-muted-foreground',
};

function formatDateTime(dateString: string) {
    return new Date(dateString).toLocaleString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function getActionLabel(action: string): string {
    const labels: Record<string, string> = {
        APPROVE: 'Duyệt',
        REJECT: 'Từ chối',
        HIDE: 'Ẩn',
        DISMISS: 'Bỏ qua',
        BAN: 'Ban',
        SUSPEND: 'Khóa',
        UNSUSPEND: 'Mở khóa',
        CLAIM: 'Nhận',
        RELEASE: 'Trả',
        RESOLVE: 'Giải quyết',
        approve_listing: 'Duyệt nhà',
        reject_listing: 'Từ chối nhà',
        approve_room_post: 'Duyệt phòng',
        reject_room_post: 'Từ chối phòng',
        warning: 'Cảnh báo',
        remove_content: 'Xóa nội dung',
        restrict_content: 'Hạn chế',
        dismiss_report: 'Bỏ qua báo cáo',
    };
    return labels[action] ?? action;
}

function getTargetTypeLabel(type: string): string {
    const labels: Record<string, string> = {
        rental: 'Nhà cho thuê',
        room_post: 'Bài đăng phòng',
        report: 'Báo cáo',
        review: 'Đánh giá',
        user: 'Người dùng',
    };
    return labels[type] ?? type;
}

export function ModeratorDashboardPage() {
    const [overview, setOverview] = useState<OverviewState>(initialOverview);
    const [history, setHistory] = useState<ModerationHistoryRecord[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let active = true;

        const load = async () => {
            setIsLoading(true);
            setError(null);
            try {
                const [overviewData, historyData] = await Promise.all([
                    getModeratorOverview(),
                    listModerationHistory(),
                ]);
                if (!active) return;

                setOverview(overviewData as OverviewState);
                setHistory(historyData.slice(0, 10));
            } catch (err) {
                if (!active) return;
                setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu');
                setHistory([]);
            } finally {
                if (active) setIsLoading(false);
            }
        };

        void load();
        return () => {
            active = false;
        };
    }, []);

    const statusData = [
        { name: 'Nhà cho thuê', 'Chờ xử lý': overview.pendingRentalCount, 'Đã xử lý': overview.approvedRentalCount },
        { name: 'Bài đăng phòng', 'Chờ xử lý': overview.pendingRoomPostCount, 'Đã xử lý': overview.approvedRoomPostCount },
        { name: 'Báo cáo', 'Chờ xử lý': overview.openReportCount, 'Đã xử lý': overview.resolvedReportCount },
        {
            name: 'Đánh giá',
            'Chờ xử lý': overview.flaggedReviewCount,
            'Đã xử lý': overview.approvedReviewCount + overview.rejectedReviewCount,
        },
    ];

    const valueOrSkeleton = (value: number, className: string) =>
        isLoading ? (
            <span className="mt-1.5 block h-6.5 w-10 animate-pulse rounded-md bg-muted" />
        ) : (
            <span className={className}>{value}</span>
        );

    return (
        <div className="mx-auto max-w-7xl space-y-6.5">
            <div>
                <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-[1.375rem]">Tổng quan kiểm duyệt</h1>
                <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">Những việc đang chờ xử lý và các thao tác gần đây.</p>
            </div>

            {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-800">
                    Không thể tải một phần dữ liệu: {error}
                </div>
            )}

            <section aria-labelledby="pending-heading" className="space-y-2.5">
                <h2 id="pending-heading" className="text-xs font-semibold text-muted-foreground">
                    Đang chờ xử lý
                </h2>
                <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border lg:grid-cols-5">
                    {queueLinks.map((item, index) => {
                        const value = overview[item.key];
                        const needsAttention = Boolean(item.urgent) && value > 0;
                        return (
                            <Link
                                key={item.path}
                                to={item.path}
                                className={cn(
                                    'block bg-card px-4 py-4 transition-colors hover:bg-background',
                                    index === queueLinks.length - 1 && 'col-span-2 lg:col-span-1'
                                )}
                            >
                                <span className="block text-xs font-medium text-muted-foreground">{item.label}</span>
                                {valueOrSkeleton(
                                    value,
                                    cn(
                                        'mt-1 block text-xl font-semibold tabular-nums sm:text-2xl',
                                        needsAttention ? 'text-red-700' : 'text-foreground'
                                    )
                                )}
                            </Link>
                        );
                    })}
                </div>
            </section>

            <section aria-labelledby="done-heading" className="space-y-2.5">
                <h2 id="done-heading" className="text-xs font-semibold text-muted-foreground">
                    Đã xử lý
                </h2>
                <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-4">
                    {doneStats.map((item) => (
                        <div key={item.key} className="bg-card px-4 py-2.5">
                            <span className="block text-xs font-medium text-muted-foreground">{item.label}</span>
                            {valueOrSkeleton(overview[item.key], 'mt-0.5 block text-lg font-semibold tabular-nums text-foreground sm:text-xl')}
                        </div>
                    ))}
                </div>
            </section>

            <div className="grid-phi">
                <section className="rounded-lg border border-border bg-card">
                    <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
                        <h2 className="text-sm font-semibold text-foreground sm:text-base">Lịch sử kiểm duyệt gần đây</h2>
                        <Link to="/moderator/queue" className="text-sm text-primary hover:text-primary-hover">
                            Xem tất cả
                        </Link>
                    </div>

                    {isLoading ? (
                        <div className="space-y-2.5 p-4">
                            {[0, 1, 2].map((i) => (
                                <div key={i} className="h-10 animate-pulse rounded-md bg-muted" />
                            ))}
                        </div>
                    ) : history.length === 0 ? (
                        <p className="m-4 rounded-lg border border-dashed border-border px-4 py-2.5 text-sm text-muted-foreground">
                            Chưa có thao tác kiểm duyệt nào.
                        </p>
                    ) : (
                        <ul className="divide-y divide-border">
                            {history.map((item) => (
                                <li key={item.history_id} className="px-4 py-2.5">
                                    <div className="flex flex-wrap items-center gap-2 text-sm">
                                        <span
                                            className={cn(
                                                'inline-flex flex-none items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium',
                                                toneClass[actionTones[item.action] ?? 'neutral']
                                            )}
                                        >
                                            {getActionLabel(item.action)}
                                        </span>
                                        <span className="text-foreground">
                                            trên <span className="font-medium">{getTargetTypeLabel(item.target_type)}</span>
                                        </span>
                                        <span className="font-mono text-xs text-muted-foreground">
                                            {item.target_id.slice(0, 8)}
                                        </span>
                                    </div>
                                    <div className="mt-0.5 text-xs text-muted-foreground">
                                        Bởi {item.moderator_id} · <span className="tabular-nums">{formatDateTime(item.created_at)}</span>
                                    </div>
                                    {item.note && (
                                        <p className="mt-0.5 text-xs text-muted-foreground">"{item.note}"</p>
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                <section className="rounded-lg border border-border bg-card">
                    <div className="border-b border-border px-4 py-2.5">
                        <h2 className="text-sm font-semibold text-foreground sm:text-base">Tiến độ theo loại</h2>
                    </div>
                    <div className="p-4">
                        <ResponsiveContainer width="100%" height={260}>
                            <BarChart data={statusData} barGap={2}>
                                <CartesianGrid vertical={false} stroke="#EFEFF1" />
                                <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#5C5C66' }} />
                                <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={32} tick={{ fontSize: 12, fill: '#5C5C66' }} />
                                <Tooltip cursor={{ fill: '#F7F7F8' }} />
                                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                                <Bar dataKey="Chờ xử lý" fill="#1F3D99" radius={[3, 3, 0, 0]} maxBarSize={24} />
                                <Bar dataKey="Đã xử lý" fill="#D4D4D8" radius={[3, 3, 0, 0]} maxBarSize={24} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </section>
            </div>
        </div>
    );
}
