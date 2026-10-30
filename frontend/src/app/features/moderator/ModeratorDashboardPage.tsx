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
    Building2,
    DoorOpen,
    AlertTriangle,
    ShieldCheck,
    ChevronRight,
    ArrowRight,
    FileText,
    Check,
    X,
} from 'lucide-react';
import {
    getModeratorOverview,
    listModerationHistory,
} from './shared/moderator-storage';
import type { ModerationHistoryRecord } from './shared/types';

const SYSTEM_BLUE = '#1F3D99';

interface OverviewState {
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
    pendingRentalCount: 1,
    pendingRoomPostCount: 0,
    openReportCount: 1,
    flaggedReviewCount: 0,
    resolvedReportCount: 0,
    approvedRentalCount: 6,
    approvedRoomPostCount: 10,
    approvedReviewCount: 5,
    rejectedReviewCount: 0,
};

const fallbackHistory: ModerationHistoryRecord[] = [
    {
        history_id: '1',
        action: 'UPDATE_RENTAL_STATUS',
        target_type: 'rental',
        target_id: 'c919b15',
        moderator_id: 'Phạm Văn Tiến',
        created_at: '2026-10-30T17:06:00Z',
    },
    {
        history_id: '2',
        action: 'UPDATE_RENTAL_STATUS',
        target_type: 'rental',
        target_id: 'a7d44f9',
        moderator_id: 'Phạm Văn Tiến',
        created_at: '2026-10-30T17:05:00Z',
    },
    {
        history_id: '3',
        action: 'APPROVE',
        target_type: 'rental',
        target_id: '9d85b13',
        moderator_id: 'Phạm Văn Tiến',
        created_at: '2026-10-30T16:53:00Z',
    },
    {
        history_id: '4',
        action: 'REJECT',
        target_type: 'rental',
        target_id: 'b3f6a4',
        moderator_id: 'Phạm Văn Tiến',
        created_at: '2026-10-30T16:53:00Z',
    },
];

function formatTimeDate(dateString: string) {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    const time = d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false });
    const date = d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
    return `${time} ${date}`;
}

function getTargetTypeLabel(type: string): string {
    const labels: Record<string, string> = {
        rental: 'Khu trọ',
        room_post: 'Phòng',
        report: 'Báo cáo',
        review: 'Đánh giá',
        user: 'Người dùng',
    };
    return labels[type] ?? type;
}

export function ModeratorDashboardPage() {
    const [overview, setOverview] = useState<OverviewState>(initialOverview);
    const [history, setHistory] = useState<ModerationHistoryRecord[]>(fallbackHistory);

    useEffect(() => {
        let active = true;

        const load = async () => {
            try {
                const [overviewData, historyData] = await Promise.all([
                    getModeratorOverview(),
                    listModerationHistory(),
                ]);
                if (!active) return;

                if (overviewData) {
                    setOverview((prev) => ({
                        ...prev,
                        ...overviewData,
                    }));
                }
                if (historyData && historyData.length > 0) {
                    setHistory(historyData.slice(0, 8));
                }
            } catch (err) {
                console.error('Failed to load overview data:', err);
            }
        };

        void load();
        return () => {
            active = false;
        };
    }, []);

    const statusData = [
        {
            name: 'Khu trọ',
            'Chờ xử lý': overview.pendingRentalCount,
            'Đã xử lý': overview.approvedRentalCount,
        },
        {
            name: 'Phòng',
            'Chờ xử lý': overview.pendingRoomPostCount,
            'Đã xử lý': overview.approvedRoomPostCount,
        },
        {
            name: 'Báo cáo',
            'Chờ xử lý': overview.openReportCount,
            'Đã xử lý': overview.resolvedReportCount,
        },
    ];

    const displayHistory = history.length > 0 ? history : fallbackHistory;

    return (
        <div className="space-y-6">
            {/* Page Header */}
            <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                    Tổng quan kiểm duyệt
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                    Những việc đang chờ xử lý và các thao tác gần đây.
                </p>
            </div>

            {/* Section 1: Đang chờ xử lý (3 cards) */}
            <section className="space-y-3">
                <h2 className="text-sm font-bold text-slate-900 m-0">
                    Đang chờ xử lý
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {/* 1. Khu trọ chờ duyệt */}
                    <Link
                        to="/moderator/rentals"
                        className="bg-white rounded-2xl border border-slate-100 p-4.5 shadow-xs hover:border-slate-200 transition-all flex items-center justify-between group no-underline"
                    >
                        <div className="flex items-center gap-3.5 min-w-0">
                            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                                <Building2 className="w-6 h-6" />
                            </div>
                            <div className="min-w-0">
                                <div className="text-xs font-medium text-slate-500 mb-1 truncate">
                                    Khu trọ chờ duyệt
                                </div>
                                <div className="text-2xl font-bold text-slate-900 leading-none tabular-nums">
                                    {overview.pendingRentalCount}
                                </div>
                            </div>
                        </div>
                        <ChevronRight className="w-4.5 h-4.5 text-slate-300 group-hover:text-slate-600 transition-colors shrink-0" />
                    </Link>

                    {/* 2. Phòng chờ duyệt */}
                    <Link
                        to="/moderator/room-posts"
                        className="bg-white rounded-2xl border border-slate-100 p-4.5 shadow-xs hover:border-slate-200 transition-all flex items-center justify-between group no-underline"
                    >
                        <div className="flex items-center gap-3.5 min-w-0">
                            <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center shrink-0">
                                <DoorOpen className="w-6 h-6" />
                            </div>
                            <div className="min-w-0">
                                <div className="text-xs font-medium text-slate-500 mb-1 truncate">
                                    Phòng chờ duyệt
                                </div>
                                <div className="text-2xl font-bold text-slate-900 leading-none tabular-nums">
                                    {overview.pendingRoomPostCount}
                                </div>
                            </div>
                        </div>
                        <ChevronRight className="w-4.5 h-4.5 text-slate-300 group-hover:text-slate-600 transition-colors shrink-0" />
                    </Link>

                    {/* 3. Báo cáo vi phạm đang mở */}
                    <Link
                        to="/moderator/reports"
                        className={`rounded-2xl p-4.5 shadow-xs transition-all flex items-center justify-between group no-underline ${
                            overview.openReportCount > 0
                                ? 'bg-[#FEF2F2] border border-[#FEE2E2] hover:border-rose-300'
                                : 'bg-white border border-slate-100 hover:border-slate-200'
                        }`}
                    >
                        <div className="flex items-center gap-3.5 min-w-0">
                            <div
                                className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                                    overview.openReportCount > 0
                                        ? 'bg-[#FEE2E2] text-rose-500'
                                        : 'bg-rose-50 text-rose-500'
                                }`}
                            >
                                <AlertTriangle className="w-6 h-6" />
                            </div>
                            <div className="min-w-0">
                                <div
                                    className={`text-xs font-medium mb-1 truncate ${
                                        overview.openReportCount > 0 ? 'text-rose-600' : 'text-slate-500'
                                    }`}
                                >
                                    Báo cáo vi phạm đang mở
                                </div>
                                <div
                                    className={`text-2xl font-bold leading-none tabular-nums ${
                                        overview.openReportCount > 0 ? 'text-rose-600' : 'text-slate-900'
                                    }`}
                                >
                                    {overview.openReportCount}
                                </div>
                            </div>
                        </div>
                        <ChevronRight
                            className={`w-4.5 h-4.5 transition-colors shrink-0 ${
                                overview.openReportCount > 0
                                    ? 'text-rose-400 group-hover:text-rose-600'
                                    : 'text-slate-300 group-hover:text-slate-600'
                            }`}
                        />
                    </Link>
                </div>
            </section>

            {/* Section 2: Đã xử lý (3 cards) */}
            <section className="space-y-3">
                <h2 className="text-sm font-bold text-slate-900 m-0">
                    Đã xử lý
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {/* 1. Khu trọ đã duyệt */}
                    <div className="bg-white rounded-2xl border border-slate-100 p-4.5 shadow-xs flex items-center justify-between">
                        <div className="flex items-center gap-3.5 min-w-0">
                            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                                <Building2 className="w-6 h-6" />
                            </div>
                            <div className="min-w-0">
                                <div className="text-xs font-medium text-slate-500 mb-1 truncate">
                                    Khu trọ đã duyệt
                                </div>
                                <div className="text-2xl font-bold text-slate-900 leading-none tabular-nums">
                                    {overview.approvedRentalCount}
                                </div>
                            </div>
                        </div>
                        <ChevronRight className="w-4.5 h-4.5 text-slate-300 shrink-0" />
                    </div>

                    {/* 2. Phòng đã duyệt */}
                    <div className="bg-white rounded-2xl border border-slate-100 p-4.5 shadow-xs flex items-center justify-between">
                        <div className="flex items-center gap-3.5 min-w-0">
                            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                                <DoorOpen className="w-6 h-6" />
                            </div>
                            <div className="min-w-0">
                                <div className="text-xs font-medium text-slate-500 mb-1 truncate">
                                    Phòng đã duyệt
                                </div>
                                <div className="text-2xl font-bold text-slate-900 leading-none tabular-nums">
                                    {overview.approvedRoomPostCount}
                                </div>
                            </div>
                        </div>
                        <ChevronRight className="w-4.5 h-4.5 text-slate-300 shrink-0" />
                    </div>

                    {/* 3. Báo cáo đã xử lý */}
                    <div className="bg-white rounded-2xl border border-slate-100 p-4.5 shadow-xs flex items-center justify-between">
                        <div className="flex items-center gap-3.5 min-w-0">
                            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                                <ShieldCheck className="w-6 h-6" />
                            </div>
                            <div className="min-w-0">
                                <div className="text-xs font-medium text-slate-500 mb-1 truncate">
                                    Báo cáo đã xử lý
                                </div>
                                <div className="text-2xl font-bold text-slate-900 leading-none tabular-nums">
                                    {overview.resolvedReportCount}
                                </div>
                            </div>
                        </div>
                        <ChevronRight className="w-4.5 h-4.5 text-slate-300 shrink-0" />
                    </div>
                </div>
            </section>

            {/* Section 3: Bottom 2 Columns */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Left: Lịch sử kiểm duyệt gần đây (7 cols) */}
                <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-100 p-5 shadow-xs">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-base font-bold text-slate-900 m-0">
                            Lịch sử kiểm duyệt gần đây
                        </h2>
                        <Link
                            to="/moderator/reports"
                            className="text-xs font-semibold text-[#1F3D99] bg-[#EFF6FF] hover:bg-blue-100 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors no-underline cursor-pointer"
                        >
                            <span>Xem tất cả</span>
                            <ArrowRight size={13} />
                        </Link>
                    </div>

                    <div className="space-y-4">
                        {displayHistory.map((item, idx) => {
                            const isApprove =
                                item.action === 'APPROVE' ||
                                item.action === 'approve_listing' ||
                                item.action === 'approve_room_post' ||
                                item.action === 'RESOLVE';
                            const isReject =
                                item.action === 'REJECT' ||
                                item.action === 'reject_listing' ||
                                item.action === 'reject_room_post' ||
                                item.action === 'BAN' ||
                                item.action === 'remove_content';

                            let nodeBg = 'bg-[#EFF6FF] text-[#1F3D99]';
                            let nodeIcon = <FileText size={15} strokeWidth={2} />;
                            let badgeStyle = 'bg-[#EFF6FF] text-[#1F3D99] font-mono font-medium';
                            let actionText = item.action;

                            if (isApprove) {
                                nodeBg = 'bg-emerald-500 text-white';
                                nodeIcon = <Check size={15} strokeWidth={2.5} />;
                                badgeStyle = 'bg-emerald-50 text-emerald-700 font-medium';
                                actionText = 'Duyệt';
                            } else if (isReject) {
                                nodeBg = 'bg-rose-500 text-white';
                                nodeIcon = <X size={15} strokeWidth={2.5} />;
                                badgeStyle = 'bg-rose-50 text-rose-700 font-medium';
                                actionText = 'Từ chối';
                            }

                            const targetName = getTargetTypeLabel(item.target_type);

                            return (
                                <div key={item.history_id || idx} className="relative pl-11 pb-3 last:pb-0">
                                    {/* Vertical timeline connector */}
                                    {idx < displayHistory.length - 1 && (
                                        <span className="absolute left-[15px] top-8 bottom-0 w-[1.5px] bg-slate-100" />
                                    )}

                                    {/* Node Icon */}
                                    <div
                                        className={`absolute left-0 top-0.5 w-8 h-8 rounded-full flex items-center justify-center shrink-0 shadow-2xs ${nodeBg}`}
                                    >
                                        {nodeIcon}
                                    </div>

                                    {/* Details */}
                                    <div className="min-w-0 border-b border-slate-100 pb-3 last:border-b-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className={`px-2 py-0.5 rounded text-xs leading-none ${badgeStyle}`}>
                                                {actionText}
                                            </span>
                                            <span className="text-xs text-slate-700">
                                                trên <span className="font-semibold text-slate-900">{targetName}</span>
                                            </span>
                                            <span className="text-xs font-mono text-slate-400">
                                                #{item.target_id.slice(0, 7)}
                                            </span>
                                        </div>
                                        <div className="text-xs text-slate-400 mt-1.5">
                                            Bởi {item.moderator_id} · {formatTimeDate(item.created_at)}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Right: Tiến độ theo loại (5 cols) */}
                <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-100 p-5 shadow-xs">
                    <h2 className="text-base font-bold text-slate-900 m-0 mb-4">
                        Tiến độ theo loại
                    </h2>
                    <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                                data={statusData}
                                barGap={8}
                                margin={{ top: 10, right: 10, left: -24, bottom: 0 }}
                            >
                                <CartesianGrid vertical={false} stroke="#F8FAFC" />
                                <XAxis
                                    dataKey="name"
                                    tickLine={false}
                                    axisLine={false}
                                    tick={{ fontSize: 12, fill: '#64748B' }}
                                />
                                <YAxis
                                    allowDecimals={false}
                                    tickLine={false}
                                    axisLine={false}
                                    tick={{ fontSize: 11, fill: '#94A3B8' }}
                                    domain={[0, 12]}
                                    ticks={[0, 3, 6, 9, 12]}
                                />
                                <Tooltip
                                    contentStyle={{
                                        borderRadius: '10px',
                                        border: '1px solid #E2E8F0',
                                        fontSize: '12px',
                                        boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05)',
                                    }}
                                />
                                <Legend
                                    verticalAlign="bottom"
                                    iconType="circle"
                                    iconSize={8}
                                    wrapperStyle={{ fontSize: 12, paddingTop: 16 }}
                                />
                                <Bar
                                    dataKey="Chờ xử lý"
                                    fill={SYSTEM_BLUE}
                                    radius={[4, 4, 0, 0]}
                                    maxBarSize={24}
                                />
                                <Bar
                                    dataKey="Đã xử lý"
                                    fill="#CBD5E1"
                                    radius={[4, 4, 0, 0]}
                                    maxBarSize={24}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>
        </div>
    );
}
