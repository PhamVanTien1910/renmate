import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, X } from 'lucide-react';
import { useAuth } from '@/app/context/useAuth';
import {
    assignQueueItem,
    listModerationQueue,
    listQueueActivity,
    listModerators,
    releaseQueueItem,
    type ModerationQueueItem,
    type QueueActivityItem,
    type ModeratorListItem,
} from '../shared/moderator-storage';

const STATUS_OPTIONS = [
    { value: '', label: 'Tất cả' },
    { value: 'OPEN', label: 'Mở (chưa ai nhận)' },
    { value: 'IN_PROGRESS', label: 'Đang xử lý' },
    { value: 'RESOLVED', label: 'Đã xử lý' },
];

const PRIORITY_OPTIONS = [
    { value: '', label: 'Tất cả' },
    { value: 'URGENT', label: 'Khẩn cấp' },
    { value: 'HIGH', label: 'Cao' },
    { value: 'NORMAL', label: 'Bình thường' },
    { value: 'LOW', label: 'Thấp' },
];

const CATEGORY_OPTIONS = [
    { value: '', label: 'Tất cả' },
    { value: 'NEW_LISTING', label: 'Bài đăng mới' },
    { value: 'DOCUMENT_REVIEW', label: 'Xác minh tài liệu' },
    { value: 'REPORTED_CONTENT', label: 'Nội dung bị báo cáo' },
    { value: 'FEEDBACK_REVIEW', label: 'Đánh giá cần duyệt' },
    { value: 'USER_COMPLAINT', label: 'Khiếu nại người dùng' },
    { value: 'FRAUD_SUSPICION', label: 'Nghi ngờ gian lận' },
    { value: 'POLICY_VIOLATION', label: 'Vi phạm chính sách' },
];

const PRIORITY_LABELS: Record<string, string> = {
    URGENT: 'Khẩn cấp',
    HIGH: 'Cao',
    NORMAL: 'Bình thường',
    LOW: 'Thấp',
};

const pill = 'inline-flex flex-none items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium';

function activityTone(action: string) {
    if (action === 'CLAIM') return 'bg-primary-soft text-primary-hover';
    if (action === 'RESOLVE') return 'bg-emerald-50 text-emerald-800';
    return 'bg-muted text-muted-foreground';
}

function activityLabel(action: string) {
    if (action === 'CLAIM') return 'Nhận task';
    if (action === 'RESOLVE') return 'Hoàn thành';
    return 'Trả task';
}

const selectClass = 'h-8 rounded-md border border-input bg-card px-2.5 text-sm text-foreground';
const ghostButton =
    'inline-flex h-8 items-center rounded-md border border-input bg-card px-3 text-sm text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50';

const TARGET_TYPE_LABELS: Record<string, string> = {
    RENTAL: 'Nhà cho thuê',
    ROOM: 'Phòng trọ',
    REPORT: 'Báo cáo',
    FEEDBACK: 'Đánh giá',
    USER: 'Người dùng',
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

function getNavigatePath(item: ModerationQueueItem): string {
    const hl = `?highlight=${encodeURIComponent(item.target_id)}`;
    switch (item.target_type) {
        case 'RENTAL':
            return `/moderator/rentals${hl}`;
        case 'ROOM':
            return `/moderator/room-posts${hl}`;
        case 'REPORT':
            return `/moderator/reports${hl}`;
        case 'FEEDBACK':
            return `/moderator/reviews${hl}`;
        case 'USER':
            return `/moderator/users${hl}`;
        default:
            return '/moderator';
    }
}

/* ────────── Pagination Component ────────── */
function Pagination({
    page,
    totalPages,
    total,
    limit,
    onPageChange,
}: {
    page: number;
    totalPages: number;
    total: number;
    limit: number;
    onPageChange: (p: number) => void;
}) {
    if (totalPages <= 1) return null;

    const from = (page - 1) * limit + 1;
    const to = Math.min(page * limit, total);

    // Generate page numbers to show
    const pages: (number | '...')[] = [];
    if (totalPages <= 7) {
        for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
        pages.push(1);
        if (page > 3) pages.push('...');
        const start = Math.max(2, page - 1);
        const end = Math.min(totalPages - 1, page + 1);
        for (let i = start; i <= end; i++) pages.push(i);
        if (page < totalPages - 2) pages.push('...');
        pages.push(totalPages);
    }

    return (
        <div className="flex flex-col items-center justify-between gap-2.5 border-t border-border bg-card px-4 py-2.5 sm:flex-row">
            <p className="text-sm text-muted-foreground tabular-nums">
                Hiển thị <span className="font-medium text-foreground">{from}-{to}</span> trong{' '}
                <span className="font-medium text-foreground">{total}</span> mục
            </p>
            <div className="flex items-center gap-1">
                <button
                    type="button"
                    onClick={() => onPageChange(page - 1)}
                    disabled={page <= 1}
                    className={ghostButton}
                >
                    ‹ Trước
                </button>
                {pages.map((p, idx) =>
                    p === '...' ? (
                        <span key={`dots-${idx}`} className="px-2 text-sm text-muted-foreground">
                            …
                        </span>
                    ) : (
                        <button
                            key={p}
                            type="button"
                            onClick={() => onPageChange(p)}
                            className={`h-8 min-w-8 rounded-md px-2.5 text-sm tabular-nums transition-colors ${
                                p === page
                                    ? 'bg-primary-soft font-medium text-foreground'
                                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                            }`}
                        >
                            {p}
                        </button>
                    )
                )}
                <button
                    type="button"
                    onClick={() => onPageChange(page + 1)}
                    disabled={page >= totalPages}
                    className={ghostButton}
                >
                    Sau ›
                </button>
            </div>
        </div>
    );
}

/* ────────── Loading Skeleton ────────── */
function TableSkeleton({ rows = 5, cols = 9 }: { rows?: number; cols?: number }) {
    return (
        <div>
            <div className="border-b border-border px-4 py-2.5">
                <div className="flex gap-4">
                    {Array.from({ length: cols }).map((_, i) => (
                        <div key={i} className="h-3.5 flex-1 animate-pulse rounded bg-muted" />
                    ))}
                </div>
            </div>
            {Array.from({ length: rows }).map((_, r) => (
                <div key={r} className="flex gap-4 border-b border-border px-4 py-4">
                    {Array.from({ length: cols }).map((_, c) => (
                        <div key={c} className="h-3.5 flex-1 animate-pulse rounded bg-muted" />
                    ))}
                </div>
            ))}
        </div>
    );
}

export function ModerationQueuePage() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [items, setItems] = useState<ModerationQueueItem[]>([]);
    const [pagination, setPagination] = useState({
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0,
    });
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [statusFilter, setStatusFilter] = useState('OPEN');
    const [priorityFilter, setPriorityFilter] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('');
    const [myTasksOnly, setMyTasksOnly] = useState(false);
    const [sortBy, setSortBy] = useState<'asc' | 'desc'>('desc');
    const [actingId, setActingId] = useState<string | null>(null);
    const [currentPage, setCurrentPage] = useState(1);

    // Queue activity (lịch sử claim/release/resolve)
    const [activityItems, setActivityItems] = useState<QueueActivityItem[]>([]);
    const [activityPagination, setActivityPagination] = useState({
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0,
    });
    const [activityLoading, setActivityLoading] = useState(false);
    const [activityExpanded, setActivityExpanded] = useState(false);
    const [activityActionFilter, setActivityActionFilter] = useState<'CLAIM' | 'RELEASE' | 'RESOLVE' | ''>('');
    const [activityPage, setActivityPage] = useState(1);
    const [activityDateFrom, setActivityDateFrom] = useState('');
    const [activityDateTo, setActivityDateTo] = useState('');
    const [activityModFilter, setActivityModFilter] = useState('');
    const [moderators, setModerators] = useState<ModeratorListItem[]>([]);
    const [selectedActivity, setSelectedActivity] = useState<QueueActivityItem | null>(null);

    // Load moderator list for filter
    useEffect(() => {
        void listModerators().then(setModerators);
    }, []);

    const load = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const result = await listModerationQueue({
                status: statusFilter || undefined,
                priority: priorityFilter || undefined,
                category: categoryFilter || undefined,
                assignedTo: myTasksOnly && user?.id ? user.id : undefined,
                sortBy: sortBy,
                page: currentPage,
                limit: 10,
            });
            setItems(result.data);
            setPagination(result.pagination);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Không thể tải danh sách');
            setItems([]);
        } finally {
            setIsLoading(false);
        }
    }, [statusFilter, priorityFilter, categoryFilter, myTasksOnly, sortBy, user?.id, currentPage]);

    useEffect(() => {
        void load();
    }, [load]);

    // Reset queue page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [statusFilter, priorityFilter, categoryFilter, myTasksOnly, sortBy]);

    const handleClaim = async (e: React.MouseEvent, item: ModerationQueueItem) => {
        e.stopPropagation();
        if (actingId) return;
        setActingId(item.id);
        try {
            const updated = await assignQueueItem(item.id);
            setItems((prev) =>
                prev.map((i) => (i.id === item.id ? updated : i))
            );
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Nhận task thất bại');
        } finally {
            setActingId(null);
            loadActivity();
        }
    };

    const loadActivity = useCallback(async () => {
        setActivityLoading(true);
        try {
            const result = await listQueueActivity({
                page: activityPage,
                limit: 10,
                action: activityActionFilter || undefined,
                moderatorId: activityModFilter || undefined,
                dateFrom: activityDateFrom || undefined,
                dateTo: activityDateTo || undefined,
            });
            setActivityItems(result.data);
            setActivityPagination(result.pagination);
        } catch {
            setActivityItems([]);
        } finally {
            setActivityLoading(false);
        }
    }, [activityActionFilter, activityPage, activityModFilter, activityDateFrom, activityDateTo]);

    const handleRelease = async (e: React.MouseEvent, item: ModerationQueueItem) => {
        e.stopPropagation();
        if (actingId) return;
        setActingId(item.id);
        try {
            await releaseQueueItem(item.id);
            setItems((prev) =>
                prev.map((i) =>
                    i.id === item.id
                        ? {
                            ...i,
                            status: 'OPEN',
                            assigned_to: null,
                            assigned_to_id: null,
                            assigned_at: null,
                        }
                        : i
                )
            );
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Trả task thất bại');
        } finally {
            setActingId(null);
            loadActivity();
        }
    };

    useEffect(() => {
        if (activityExpanded) void loadActivity();
    }, [activityExpanded, loadActivity]);

    // Reset activity page when activity filters change
    useEffect(() => {
        setActivityPage(1);
    }, [activityActionFilter, activityModFilter, activityDateFrom, activityDateTo]);

    const handleRowClick = (item: ModerationQueueItem) => {
        const path = getNavigatePath(item);
        navigate(path);
    };

    const isMyTask = (item: ModerationQueueItem) =>
        user?.id && item.assigned_to_id === user.id;

    return (
        <section className="mx-auto w-full max-w-7xl space-y-6.5">
            <header>
                <div className="flex items-baseline gap-2.5">
                    <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-[1.375rem]">Hàng đợi kiểm duyệt</h1>
                    {pagination.total > 0 && (
                        <span className="text-sm text-muted-foreground tabular-nums">{pagination.total} mục</span>
                    )}
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
                    Nhận một task để khóa nó cho riêng bạn, tránh hai người cùng duyệt một nội dung.
                </p>
            </header>

            {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-800">
                    {error}
                </div>
            )}

            <div className="-mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2.5">
                <div>
                    <label className="mr-2 text-sm text-muted-foreground">Trạng thái</label>
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className={selectClass}
                    >
                        {STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value || 'all'} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                </div>
                <div>
                    <label className="mr-2 text-sm text-muted-foreground">Độ ưu tiên</label>
                    <select
                        value={priorityFilter}
                        onChange={(e) => setPriorityFilter(e.target.value)}
                        className={selectClass}
                    >
                        {PRIORITY_OPTIONS.map((opt) => (
                            <option key={opt.value || 'all'} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                </div>
                <div>
                    <label className="mr-2 text-sm text-muted-foreground">Danh mục</label>
                    <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className={selectClass}
                    >
                        {CATEGORY_OPTIONS.map((opt) => (
                            <option key={opt.value || 'all'} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                </div>
                <label className="flex cursor-pointer items-center gap-2">
                    <input
                        type="checkbox"
                        checked={myTasksOnly}
                        onChange={(e) => setMyTasksOnly(e.target.checked)}
                        className="h-4 w-4 rounded border-input accent-primary"
                    />
                    <span className="text-sm text-foreground">Chỉ task của tôi</span>
                </label>
                <div>
                    <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as 'desc' | 'asc')}
                        className={selectClass}
                    >
                        <option value="desc">Thời gian: Sớm nhất</option>
                        <option value="asc">Thời gian: Muộn nhất</option>
                    </select>
                </div>
            </div>

            <div className="overflow-hidden rounded-lg border border-border bg-card">
                {isLoading ? (
                    <TableSkeleton rows={5} cols={9} />
                ) : items.length === 0 ? (
                    <p className="px-4 py-6.5 text-center text-sm text-muted-foreground">
                        Không có mục nào khớp bộ lọc này.
                    </p>
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead className="border-b border-border">
                                    <tr>
                                        <th className="px-4 py-2.5 text-left text-xs font-normal text-muted-foreground whitespace-nowrap">
                                            Loại
                                        </th>
                                        <th className="px-4 py-2.5 text-left text-xs font-normal text-muted-foreground whitespace-nowrap">
                                            ID
                                        </th>
                                        <th className="px-4 py-2.5 text-left text-xs font-normal text-muted-foreground whitespace-nowrap">
                                            Danh mục
                                        </th>
                                        <th className="px-4 py-2.5 text-left text-xs font-normal text-muted-foreground whitespace-nowrap">
                                            Ưu tiên
                                        </th>
                                        <th className="px-4 py-2.5 text-left text-xs font-normal text-muted-foreground whitespace-nowrap">
                                            Trạng thái
                                        </th>
                                        <th className="px-4 py-2.5 text-left text-xs font-normal text-muted-foreground whitespace-nowrap">
                                            Giao cho
                                        </th>
                                        <th className="px-4 py-2.5 text-left text-xs font-normal text-muted-foreground whitespace-nowrap">
                                            Ngày tạo
                                        </th>
                                        <th className="px-4 py-2.5 text-left text-xs font-normal text-muted-foreground whitespace-nowrap">
                                            Ngày xử lý
                                        </th>
                                        <th className="px-4 py-2.5 text-right text-xs font-normal text-muted-foreground whitespace-nowrap">
                                            Thao tác
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {items.map((item) => (
                                        <tr
                                            key={item.id}
                                            onClick={() => handleRowClick(item)}
                                            className="cursor-pointer transition-colors hover:bg-background"
                                        >
                                            <td className="px-4 py-2.5 text-foreground">
                                                {TARGET_TYPE_LABELS[item.target_type] ??
                                                    item.target_type}
                                            </td>
                                            <td className="px-4 py-2.5 font-mono text-xs text-muted-foreground">
                                                {item.target_id.slice(0, 8)}…
                                            </td>
                                            <td className="px-4 py-2.5 text-muted-foreground">
                                                {CATEGORY_OPTIONS.find((o) => o.value === item.category)
                                                    ?.label ?? item.category}
                                            </td>
                                            <td className="px-4 py-2.5">
                                                <span
                                                    className={`${pill} ${
                                                        item.priority === 'URGENT'
                                                            ? 'bg-red-50 text-red-800'
                                                            : item.priority === 'HIGH'
                                                              ? 'bg-amber-50 text-amber-800'
                                                              : 'bg-muted text-muted-foreground'
                                                    }`}
                                                >
                                                    {PRIORITY_LABELS[item.priority] ?? item.priority}
                                                </span>
                                            </td>
                                            <td className="px-4 py-2.5">
                                                <span
                                                    className={`${pill} ${
                                                        item.status === 'OPEN'
                                                            ? 'bg-amber-50 text-amber-800'
                                                            : item.status === 'IN_PROGRESS'
                                                              ? 'bg-primary-soft text-primary-hover'
                                                              : 'bg-emerald-50 text-emerald-800'
                                                    }`}
                                                >
                                                    {item.status === 'OPEN'
                                                        ? 'Mở'
                                                        : item.status === 'IN_PROGRESS'
                                                          ? 'Đang xử lý'
                                                          : item.status}
                                                </span>
                                            </td>
                                            <td className="px-4 py-2.5 text-muted-foreground">
                                                {item.assigned_to ? (
                                                    <span
                                                        className={
                                                            isMyTask(item)
                                                                ? 'font-medium text-foreground'
                                                                : ''
                                                        }
                                                    >
                                                        {item.assigned_to}
                                                    </span>
                                                ) : (
                                                    '—'
                                                )}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-2.5 text-muted-foreground tabular-nums">
                                                {formatDateTime(item.created_at)}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-2.5 text-muted-foreground tabular-nums">
                                                {item.resolved_at
                                                    ? formatDateTime(item.resolved_at)
                                                    : '—'}
                                            </td>
                                            <td className="px-4 py-2.5 text-right" onClick={(e) => e.stopPropagation()}>
                                                {item.status === 'OPEN' && (
                                                    <button
                                                        type="button"
                                                        onClick={(e) => handleClaim(e, item)}
                                                        disabled={!!actingId}
                                                        className={`${ghostButton} whitespace-nowrap font-medium text-primary`}
                                                    >
                                                        {actingId === item.id
                                                            ? 'Đang xử lý…'
                                                            : 'Nhận task'}
                                                    </button>
                                                )}
                                                {item.status === 'IN_PROGRESS' && isMyTask(item) && (
                                                    <button
                                                        type="button"
                                                        onClick={(e) => handleRelease(e, item)}
                                                        disabled={!!actingId}
                                                        className={`${ghostButton} whitespace-nowrap`}
                                                    >
                                                        {actingId === item.id
                                                            ? 'Đang xử lý…'
                                                            : 'Trả lại'}
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <Pagination
                            page={pagination.page}
                            totalPages={pagination.totalPages}
                            total={pagination.total}
                            limit={pagination.limit}
                            onPageChange={setCurrentPage}
                        />
                    </>
                )}
            </div>

            {/* Lịch sử thao tác Queue */}
            <div className="rounded-lg border border-border bg-card">
                <button
                    type="button"
                    onClick={() => setActivityExpanded((v) => !v)}
                    aria-expanded={activityExpanded}
                    className="flex w-full items-center justify-between gap-4 px-4 py-2.5 text-left transition-colors hover:bg-background"
                >
                    <div className="min-w-0">
                        <h2 className="flex items-baseline gap-2.5 text-lg font-semibold text-foreground">
                            Lịch sử thao tác
                            {activityPagination.total > 0 && (
                                <span className="text-sm font-normal text-muted-foreground tabular-nums">
                                    {activityPagination.total} bản ghi
                                </span>
                            )}
                        </h2>
                        <p className="text-sm text-muted-foreground">
                            Ai đã nhận, trả hoặc hoàn thành task nào.
                        </p>
                    </div>
                    <ChevronDown
                        className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${activityExpanded ? 'rotate-180' : ''}`}
                    />
                </button>

                {activityExpanded && (
                    <div className="border-t border-border p-4">
                        {/* Filters row */}
                        <div className="mb-4 flex flex-wrap items-end gap-2.5">
                            <div>
                                <label className="mb-1 block text-xs text-muted-foreground">Hành động</label>
                                <select
                                    value={activityActionFilter}
                                    onChange={(e) =>
                                        setActivityActionFilter(
                                            e.target.value as 'CLAIM' | 'RELEASE' | 'RESOLVE' | ''
                                        )
                                    }
                                    className={selectClass}
                                >
                                    <option value="">Tất cả hành động</option>
                                    <option value="CLAIM">Nhận task</option>
                                    <option value="RELEASE">Trả task</option>
                                    <option value="RESOLVE">Hoàn thành</option>
                                </select>
                            </div>
                            <div>
                                <label className="mb-1 block text-xs text-muted-foreground">Moderator</label>
                                <select
                                    value={activityModFilter}
                                    onChange={(e) => setActivityModFilter(e.target.value)}
                                    className={selectClass}
                                >
                                    <option value="">Tất cả moderator</option>
                                    {moderators.map((mod) => (
                                        <option key={mod.id} value={mod.id}>
                                            {mod.fullName}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="mb-1 block text-xs text-muted-foreground">Từ ngày</label>
                                <input
                                    type="date"
                                    value={activityDateFrom}
                                    onChange={(e) => setActivityDateFrom(e.target.value)}
                                    className={selectClass}
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-xs text-muted-foreground">Đến ngày</label>
                                <input
                                    type="date"
                                    value={activityDateTo}
                                    onChange={(e) => setActivityDateTo(e.target.value)}
                                    className={selectClass}
                                />
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setActivityActionFilter('');
                                    setActivityModFilter('');
                                    setActivityDateFrom('');
                                    setActivityDateTo('');
                                }}
                                className={ghostButton}
                            >
                                Xóa lọc
                            </button>
                            <button
                                type="button"
                                onClick={() => void loadActivity()}
                                className={ghostButton}
                            >
                                Làm mới
                            </button>
                        </div>
                        {activityLoading ? (
                            <TableSkeleton rows={4} cols={5} />
                        ) : activityItems.length === 0 ? (
                            <p className="rounded-lg border border-dashed border-border px-4 py-2.5 text-sm text-muted-foreground">
                                Chưa có thao tác nào trong khoảng này.
                            </p>
                        ) : (
                            <>
                                <div className="overflow-x-auto rounded-lg border border-border">
                                    <table className="w-full text-sm">
                                        <thead className="border-b border-border">
                                            <tr>
                                                <th className="px-4 py-2.5 text-left text-xs font-normal text-muted-foreground">
                                                    Thời gian
                                                </th>
                                                <th className="px-4 py-2.5 text-left text-xs font-normal text-muted-foreground">
                                                    Người thao tác
                                                </th>
                                                <th className="px-4 py-2.5 text-left text-xs font-normal text-muted-foreground">
                                                    Hành động
                                                </th>
                                                <th className="px-4 py-2.5 text-left text-xs font-normal text-muted-foreground">
                                                    Nội dung
                                                </th>
                                                <th className="px-4 py-2.5 text-left text-xs font-normal text-muted-foreground">
                                                    Chi tiết
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border">
                                            {activityItems.map((act) => (
                                                <tr
                                                    key={act.id}
                                                    className="cursor-pointer transition-colors hover:bg-background"
                                                    onClick={() => setSelectedActivity(act)}
                                                >
                                                    <td className="whitespace-nowrap px-4 py-2.5 text-muted-foreground tabular-nums">
                                                        {formatDateTime(act.created_at)}
                                                    </td>
                                                    <td className="px-4 py-2.5 font-medium text-foreground">
                                                        {act.moderator_name}
                                                    </td>
                                                    <td className="px-4 py-2.5">
                                                        <span className={`${pill} ${activityTone(act.action)}`}>
                                                            {activityLabel(act.action)}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-2.5 text-muted-foreground">
                                                        {TARGET_TYPE_LABELS[act.queue_target_type] ??
                                                            act.queue_target_type}{' '}
                                                        <span className="font-mono text-xs">
                                                            {act.queue_target_id?.slice(0, 8)}…
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-2.5">
                                                        <span className="text-muted-foreground">
                                                            {act.previous_status} → {act.new_status}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                <Pagination
                                    page={activityPagination.page}
                                    totalPages={activityPagination.totalPages}
                                    total={activityPagination.total}
                                    limit={activityPagination.limit}
                                    onPageChange={setActivityPage}
                                />
                            </>
                        )}
                    </div>
                )}
            </div>

            {/* Modal chi tiết thao tác */}
            {selectedActivity && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
                    onClick={() => setSelectedActivity(null)}
                    role="dialog"
                    aria-modal
                >
                    <div
                        className="max-h-[90vh] w-full max-w-md overflow-auto rounded-lg border border-border bg-card p-5 shadow-xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="mb-4 flex items-center justify-between">
                            <h3 className="text-lg font-semibold text-foreground">Chi tiết thao tác</h3>
                            <button
                                type="button"
                                onClick={() => setSelectedActivity(null)}
                                aria-label="Đóng"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                        <dl className="space-y-2.5 text-sm">
                            <div>
                                <dt className="text-xs text-muted-foreground">Thời gian</dt>
                                <dd className="font-medium text-foreground">
                                    {formatDateTime(selectedActivity.created_at)}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-xs text-muted-foreground">Người thao tác</dt>
                                <dd className="font-medium text-foreground">
                                    {selectedActivity.moderator_name}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-xs text-muted-foreground">Hành động</dt>
                                <dd>
                                    <span className={`${pill} ${activityTone(selectedActivity.action)}`}>
                                        {activityLabel(selectedActivity.action)}
                                    </span>
                                </dd>
                            </div>
                            <div>
                                <dt className="text-xs text-muted-foreground">Trạng thái</dt>
                                <dd className="text-foreground">
                                    {selectedActivity.previous_status} →{' '}
                                    {selectedActivity.new_status}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-xs text-muted-foreground">Loại nội dung</dt>
                                <dd className="text-foreground">
                                    {TARGET_TYPE_LABELS[selectedActivity.queue_target_type] ??
                                        selectedActivity.queue_target_type}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-xs text-muted-foreground">ID nội dung</dt>
                                <dd className="font-mono text-xs text-foreground">
                                    {selectedActivity.queue_target_id}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-xs text-muted-foreground">Danh mục</dt>
                                <dd className="text-foreground">
                                    {CATEGORY_OPTIONS.find(
                                        (o) => o.value === selectedActivity.queue_category
                                    )?.label ?? selectedActivity.queue_category}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-xs text-muted-foreground">Queue item ID</dt>
                                <dd className="font-mono text-xs text-muted-foreground">
                                    {selectedActivity.queue_item_id}
                                </dd>
                            </div>
                        </dl>
                    </div>
                </div>
            )}
        </section>
    );
}
