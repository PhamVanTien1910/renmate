import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, Lock, Star } from 'lucide-react';
import { useAuth } from '@/app/context/useAuth';
import {
    checkQueueStatus,
    getReviewDetail,
    listModeratedReviews,
    moderateReviewStatus,
    type FeedbackStatusEnum,
    type ModeratorReviewDetail,
    type ModeratorReviewItem,
    type QueueLockStatus,
} from '../shared/moderator-storage';

const TAB_ALL = 'all';
const TABS: { value: string; label: string; status?: FeedbackStatusEnum }[] = [
    { value: TAB_ALL, label: 'Tất cả' },
    { value: 'PENDING', label: 'Chờ duyệt', status: 'PENDING' },
    { value: 'APPROVED', label: 'Đã duyệt', status: 'APPROVED' },
    { value: 'REJECTED', label: 'Đã từ chối', status: 'REJECTED' },
];

const STATUS_BADGE: Record<FeedbackStatusEnum, string> = {
    PENDING: 'bg-amber-50 text-amber-800',
    APPROVED: 'bg-emerald-50 text-emerald-800',
    REJECTED: 'bg-red-50 text-red-800',
};

const STATUS_LABEL: Record<FeedbackStatusEnum, string> = {
    PENDING: 'Chờ duyệt',
    APPROVED: 'Đã duyệt',
    REJECTED: 'Đã từ chối',
};

function formatDateTime(dateString?: string | null) {
    if (!dateString) return '—';
    return new Date(dateString).toLocaleString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function formatDate(dateString?: string | null) {
    if (!dateString) return '—';
    return new Date(dateString).toLocaleDateString('vi-VN');
}

export function ModerateReviewsPage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const highlightId = searchParams.get('highlight');
    const highlightApplied = useRef(false);

    const [items, setItems] = useState<ModeratorReviewItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<string>(highlightId ? TAB_ALL : 'PENDING');
    const [selectedId, setSelectedId] = useState<string>(highlightId ?? '');
    const [detail, setDetail] = useState<ModeratorReviewDetail | null>(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [moderatorNote, setModeratorNote] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [queueLock, setQueueLock] = useState<QueueLockStatus>({ hasQueue: false });
    const { user } = useAuth();

    const statusFilter = activeTab === TAB_ALL ? undefined : (activeTab as FeedbackStatusEnum);
    const selectedIdRef = useRef(selectedId);
    selectedIdRef.current = selectedId;
    const detailCache = useRef<Record<string, ModeratorReviewDetail | null>>({});

    const loadList = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const res = await listModeratedReviews({
                status: statusFilter,
                limit: 50,
            });
            setItems(res.items);
            const currentSelected = selectedIdRef.current;
            if (res.items.length > 0 && !res.items.some((i) => i.id === currentSelected)) {
                setSelectedId(res.items[0].id);
            } else if (res.items.length === 0) {
                setSelectedId('');
                setDetail(null);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Lỗi tải danh sách');
            setItems([]);
        } finally {
            setIsLoading(false);
        }
    }, [statusFilter]);

    useEffect(() => {
        void loadList();
    }, [loadList]);

    // Auto-select highlighted item from queue navigation
    useEffect(() => {
        if (highlightId && !highlightApplied.current && items.length > 0) {
            const exists = items.some((item) => item.id === highlightId);
            if (exists) {
                setSelectedId(highlightId);
            }
            highlightApplied.current = true;
            setSearchParams({}, { replace: true });
        }
    }, [items, highlightId, setSearchParams]);

    useEffect(() => {
        detailCache.current = {};
    }, [statusFilter]);

    useEffect(() => {
        if (!selectedId) {
            setDetail(null);
            return;
        }
        const cached = detailCache.current[selectedId];
        if (cached !== undefined) {
            setDetail(cached);
            return;
        }
        let cancelled = false;
        setDetailLoading(true);
        getReviewDetail(selectedId).then((d) => {
            if (!cancelled) {
                const value = d ?? null;
                detailCache.current[selectedId] = value;
                setDetail(value);
            }
            setDetailLoading(false);
        });
        return () => {
            cancelled = true;
        };
    }, [selectedId]);

    // Check queue lock status when selection changes
    useEffect(() => {
        if (!selectedId) { setQueueLock({ hasQueue: false }); return; }
        checkQueueStatus('FEEDBACK', selectedId).then(setQueueLock);
    }, [selectedId]);

    const invalidateDetailCache = useCallback((id: string) => {
        delete detailCache.current[id];
    }, []);

    const refreshDetailForSelection = useCallback(async () => {
        if (!selectedId) return;
        const d = await getReviewDetail(selectedId);
        detailCache.current[selectedId] = d ?? null;
        setDetail(d ?? null);
    }, [selectedId]);

    const selectedItem = items.find((i) => i.id === selectedId) ?? null;

    const isLocked = queueLock.hasQueue && (queueLock.status === 'OPEN' || (queueLock.status === 'IN_PROGRESS' && queueLock.assignedTo !== user?.id));

    const canApprove = selectedItem?.status === 'PENDING' && !isLocked;
    const canReject = selectedItem?.status === 'PENDING' && !isLocked;
    const alreadyProcessed = selectedItem?.status !== 'PENDING' && selectedItem?.status !== undefined;

    const handleApprove = async () => {
        if (!selectedId || !canApprove) return;
        setError(null);
        setIsSubmitting(true);
        try {
            await moderateReviewStatus(selectedId, 'APPROVED', moderatorNote);
            setModeratorNote('');
            invalidateDetailCache(selectedId);
            await Promise.all([loadList(), refreshDetailForSelection()]);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Duyệt thất bại');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleReject = async () => {
        if (!selectedId || !canReject) return;
        const note = moderatorNote.trim();
        if (note.length < 10) {
            setError('Vui lòng nhập lý do từ chối (tối thiểu 10 ký tự)');
            return;
        }
        setError(null);
        setIsSubmitting(true);
        try {
            await moderateReviewStatus(selectedId, 'REJECTED', note);
            setModeratorNote('');
            invalidateDetailCache(selectedId);
            await Promise.all([loadList(), refreshDetailForSelection()]);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Từ chối thất bại');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <section className="mx-auto w-full max-w-7xl space-y-6.5">
            <header>
                <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-[1.375rem]">Quản lý đánh giá</h1>
                <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
                    Duyệt hoặc từ chối đánh giá phòng của người thuê.
                </p>
            </header>

            <div role="tablist" className="-mt-2.5 flex flex-wrap gap-1 border-b border-border">
                {TABS.map((tab) => (
                    <button
                        key={tab.value}
                        type="button"
                        role="tab"
                        aria-selected={activeTab === tab.value}
                        onClick={() => {
                            if (tab.value !== activeTab) {
                                setIsLoading(true);
                                setActiveTab(tab.value);
                            }
                        }}
                        className={`-mb-px h-9 border-b-2 px-2.5 text-sm transition-colors ${activeTab === tab.value
                            ? 'border-primary font-medium text-foreground'
                            : 'border-transparent text-muted-foreground hover:text-foreground'
                            }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-800">
                    {error}
                </div>
            )}

            {isLoading ? (
                <div className="rounded-lg border border-border bg-card px-4 py-6.5 text-sm text-muted-foreground">
                    Đang tải danh sách…
                </div>
            ) : (
                <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.618fr)]">
                    <div className="rounded-lg border border-border bg-card p-1.5">
                        {items.length === 0 ? (
                            <p className="px-2.5 py-4 text-sm text-muted-foreground">Không có đánh giá nào ở mục này.</p>
                        ) : (
                            <ul className="space-y-0.5">
                                {items.map((item) => (
                                    <li key={item.id}>
                                        <button
                                            type="button"
                                            onClick={() => setSelectedId(item.id)}
                                            className={`w-full rounded-md px-2.5 py-2.5 text-left transition-colors ${selectedId === item.id ? 'bg-primary-soft' : 'hover:bg-background'}`}
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="min-w-0 flex-1">
                                                    <p className="truncate text-sm font-medium text-foreground">
                                                        {item.room_name || item.target_id || 'Phòng'}
                                                    </p>
                                                    <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">
                                                        {item.content || '(Không có nhận xét)'}
                                                    </p>
                                                    <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                                                        {item.reviewer_name || item.reviewer_email || item.reviewer_id} ·{' '}
                                                        {formatDateTime(item.created_at)}
                                                    </p>
                                                </div>
                                                <span
                                                    className={`flex-none whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[item.status]}`}
                                                >
                                                    {STATUS_LABEL[item.status]}
                                                </span>
                                            </div>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    <div className="rounded-lg border border-border bg-card p-5">
                        {!selectedItem ? (
                            <p className="text-sm text-muted-foreground">Chọn một đánh giá để xem chi tiết.</p>
                        ) : detailLoading ? (
                            <p className="text-sm text-muted-foreground">Đang tải chi tiết…</p>
                        ) : (
                            <div className="space-y-4">
                                <div className="flex items-center justify-between gap-2.5">
                                    <h2 className="text-lg font-semibold text-foreground">
                                        {detail?.room?.roomName || selectedItem.room_name || 'Phòng'}
                                    </h2>
                                    <span
                                        className={`flex-none whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[selectedItem.status]}`}
                                    >
                                        {STATUS_LABEL[selectedItem.status]}
                                    </span>
                                </div>

                                {detail?.room?.images?.[0] && (
                                    <img
                                        src={detail.room.images[0]}
                                        alt="Phòng"
                                        crossOrigin="anonymous"
                                        className="aspect-[16/10] max-h-56 w-full rounded-lg object-cover"
                                    />
                                )}

                                <div>
                                    <h3 className="text-sm font-medium text-muted-foreground">Thông tin tenant</h3>
                                    <div className="mt-2 flex items-center gap-3">
                                        {detail?.tenant?.avatarUrl ? (
                                            <img
                                                src={detail.tenant.avatarUrl}
                                                alt=""
                                                crossOrigin="anonymous"
                                                className="h-10 w-10 rounded-full object-cover"
                                            />
                                        ) : (
                                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-sm font-medium text-muted-foreground">
                                                {(detail?.tenant?.fullName || '?')[0]}
                                            </div>
                                        )}
                                        <div>
                                            <p className="text-sm font-medium text-foreground">
                                                {detail?.tenant?.fullName || selectedItem.reviewer_name || '—'}
                                            </p>
                                            <p className="text-sm text-muted-foreground">
                                                {detail?.tenant?.email || selectedItem.reviewer_email || '—'}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {detail?.contract && (
                                    <div>
                                        <h3 className="text-sm font-medium text-muted-foreground">Thông tin hợp đồng</h3>
                                        <dl className="mt-2 grid grid-cols-2 gap-2 text-sm">
                                            <div>
                                                <dt className="text-xs text-muted-foreground">Ngày bắt đầu</dt>
                                                <dd className="font-medium tabular-nums">{formatDate(detail.contract.startDate)}</dd>
                                            </div>
                                            <div>
                                                <dt className="text-xs text-muted-foreground">Ngày kết thúc</dt>
                                                <dd className="font-medium tabular-nums">{formatDate(detail.contract.endDate)}</dd>
                                            </div>
                                        </dl>
                                    </div>
                                )}

                                <div>
                                    <h3 className="text-sm font-medium text-muted-foreground">Nội dung đánh giá</h3>
                                    <div className="mt-2 space-y-2">
                                        <div className="flex items-center gap-1">
                                            <Star className="h-4 w-4 fill-amber-500 text-amber-500" aria-hidden />
                                            <span className="font-medium tabular-nums">{detail?.rating ?? selectedItem.rating}/5</span>
                                        </div>
                                        {detail && (detail.cleanlinessRating ?? detail.locationRating ?? detail.valueRating ?? detail.landlordRating) && (
                                            <div className="flex flex-wrap gap-x-2.5 gap-y-1 text-xs text-muted-foreground tabular-nums">
                                                {detail.cleanlinessRating != null && (
                                                    <span>Sạch sẽ: {detail.cleanlinessRating}/5</span>
                                                )}
                                                {detail.locationRating != null && (
                                                    <span>Vị trí: {detail.locationRating}/5</span>
                                                )}
                                                {detail.valueRating != null && (
                                                    <span>Giá trị: {detail.valueRating}/5</span>
                                                )}
                                                {detail.landlordRating != null && (
                                                    <span>Chủ trọ: {detail.landlordRating}/5</span>
                                                )}
                                            </div>
                                        )}
                                        <p className="text-sm text-foreground">{detail?.comment || selectedItem.content || '(Không có nhận xét)'}</p>
                                    </div>
                                </div>

                                {detail?.moderator_note && (
                                    <dl className="rounded-lg border border-border bg-background px-3 py-2.5 text-sm">
                                        <dt className="text-xs text-muted-foreground">Ghi chú của moderator</dt>
                                        <dd className="mt-0.5 text-foreground">{detail.moderator_note}</dd>
                                    </dl>
                                )}

                                {(canApprove || canReject || (selectedItem?.status === 'PENDING' && isLocked) || (selectedItem?.status === 'APPROVED' && isLocked)) && (
                                    <>
                                        {queueLock.hasQueue && queueLock.status === 'OPEN' && (
                                            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-800">
                                                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                                                <span>Bạn cần nhận task trong <strong className="font-medium">Hàng đợi kiểm duyệt</strong> trước khi xử lý mục này.</span>
                                            </div>
                                        )}
                                        {queueLock.hasQueue && queueLock.status === 'IN_PROGRESS' && queueLock.assignedTo !== user?.id && (
                                            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800">
                                                <Lock className="mt-0.5 h-4 w-4 shrink-0" />
                                                <span>Task này đang được <strong className="font-medium">{queueLock.assignedToName || 'moderator khác'}</strong> xử lý.</span>
                                            </div>
                                        )}
                                        <div>
                                            <label className="mb-1.5 block text-sm text-foreground">
                                                Ghi chú {canReject ? '(bắt buộc khi từ chối)' : '(không bắt buộc)'}
                                            </label>
                                            <textarea
                                                value={moderatorNote}
                                                onChange={(e) => setModeratorNote(e.target.value)}
                                                rows={3}
                                                placeholder={
                                                    canReject
                                                        ? 'Nhập lý do (tối thiểu 10 ký tự)'
                                                        : 'Ghi chú tùy chọn'
                                                }
                                                className="w-full rounded-md border border-input bg-card px-2.5 py-1.5 text-sm outline-none focus:border-primary"
                                            />
                                        </div>
                                        <div className="flex flex-wrap gap-2.5">
                                            {canApprove && (
                                                <button
                                                    type="button"
                                                    disabled={isSubmitting}
                                                    onClick={handleApprove}
                                                    className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-50"
                                                >
                                                    Duyệt
                                                </button>
                                            )}
                                            {canReject && (
                                                <button
                                                    type="button"
                                                    disabled={isSubmitting}
                                                    onClick={handleReject}
                                                    className="h-10 rounded-md border border-input bg-card px-4 text-sm font-medium text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50"
                                                >
                                                    Từ chối
                                                </button>
                                            )}
                                        </div>
                                    </>
                                )}

                                {alreadyProcessed && (
                                    <p className="text-sm text-muted-foreground">
                                        Đã xử lý bởi {detail?.moderator_name || 'moderator'} lúc{' '}
                                        {formatDateTime(detail?.reviewed_at || selectedItem.reviewed_at)}
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </section>
    );
}
