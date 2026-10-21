import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, Lock, MapPin, X } from 'lucide-react';
import { useAuth } from '@/app/context/useAuth';
import { checkQueueStatus, listRentalModerationItems, moderateRental, type QueueLockStatus } from '../shared/moderator-storage';
import type { ModerationDecision, RentalDocument, RentalModerationItem } from '../shared/types';

const moderationBadgeClass: Record<ModerationDecision, string> = {
    pending_review: 'bg-amber-50 text-amber-800',
    approved: 'bg-emerald-50 text-emerald-800',
    rejected: 'bg-red-50 text-red-800',
};

const moderationLabel: Record<ModerationDecision, string> = {
    pending_review: 'Chờ duyệt',
    approved: 'Đã duyệt',
    rejected: 'Từ chối',
};

const statusClassName: Record<string, string> = {
    AVAILABLE: 'bg-emerald-50 text-emerald-800',
    UNAVAILABLE: 'bg-muted text-muted-foreground',
    HIDDEN: 'bg-amber-50 text-amber-800',
    VIOLATE: 'bg-red-50 text-red-800',
    PENDING: 'bg-amber-50 text-amber-800',
    SUSPEND: 'bg-red-50 text-red-800',
};

const statusLabel: Record<string, string> = {
    AVAILABLE: 'Đang hiển thị',
    UNAVAILABLE: 'Hết phòng',
    HIDDEN: 'Đang ẩn',
    VIOLATE: 'Vi phạm',
    PENDING: 'Chờ duyệt',
    SUSPEND: 'Tạm ngưng',
};

function formatDateTime(dateString?: string) {
    if (!dateString) return '—';
    return new Date(dateString).toLocaleString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

const DOCUMENT_TYPE_LABELS: Record<string, string> = {
    CCCD: 'Căn cước công dân',
    SO_DO: 'Sổ đỏ / GCN quyền sử dụng đất',
    GPKD: 'Giấy phép kinh doanh',
    HOP_DONG: 'Hợp đồng thuê nhà',
    OTHER: 'Giấy tờ khác',
};

const DOCUMENT_STATUS_LABELS: Record<string, { label: string; className: string }> = {
    PENDING: { label: 'Chờ xác minh', className: 'bg-amber-50 text-amber-800' },
    VERIFIED: { label: 'Đã xác minh', className: 'bg-emerald-50 text-emerald-800' },
    REJECTED: { label: 'Từ chối', className: 'bg-red-50 text-red-800' },
};

function groupDocumentsByType(documents: RentalDocument[]): Record<string, RentalDocument[]> {
    const grouped: Record<string, RentalDocument[]> = {};
    for (const doc of documents) {
        if (!grouped[doc.documentType]) grouped[doc.documentType] = [];
        grouped[doc.documentType].push(doc);
    }
    return grouped;
}

const DEFAULT_THUMB =
    'https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=800&q=80';

export function ModerateRentalListPage() {
    const { user } = useAuth();
    const [searchParams, setSearchParams] = useSearchParams();
    const highlightId = searchParams.get('highlight');
    const highlightApplied = useRef(false);

    const [items, setItems] = useState<RentalModerationItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [keyword, setKeyword] = useState('');
    const [statusFilter, setStatusFilter] = useState<'all' | ModerationDecision>('all');
    const [selectedId, setSelectedId] = useState<string>(highlightId ?? '');
    const [note, setNote] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [activeImageIdx, setActiveImageIdx] = useState(0);
    const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
    const [queueLock, setQueueLock] = useState<QueueLockStatus>({ hasQueue: false });
    const { user } = useAuth();

    const loadData = async () => {
        setIsLoading(true);
        const data = await listRentalModerationItems();
        setItems(data);
        setSelectedId((current) => current || data[0]?.rental_id || '');
        setIsLoading(false);
    };

    useEffect(() => {
        void loadData();
    }, []);

    // Auto-select highlighted item from queue navigation
    useEffect(() => {
        if (highlightId && !highlightApplied.current && items.length > 0) {
            const exists = items.some((item) => item.rental_id === highlightId);
            if (exists) {
                setSelectedId(highlightId);
                setStatusFilter('all');
            }
            highlightApplied.current = true;
            setSearchParams({}, { replace: true });
        }
    }, [items, highlightId, setSearchParams]);

    const filteredItems = useMemo(() => {
        const normalized = keyword.trim().toLowerCase();
        return items.filter((item) => {
            const matchesKeyword =
                normalized.length === 0 ||
                item.title.toLowerCase().includes(normalized) ||
                item.address.toLowerCase().includes(normalized) ||
                item.city.toLowerCase().includes(normalized) ||
                item.district.toLowerCase().includes(normalized);
            const matchesStatus = statusFilter === 'all' || item.moderation_status === statusFilter;
            return matchesKeyword && matchesStatus;
        });
    }, [items, keyword, statusFilter]);

    useEffect(() => {
        if (filteredItems.length === 0) {
            setSelectedId('');
            return;
        }
        const exists = filteredItems.some((item) => item.rental_id === selectedId);
        if (!exists) {
            setSelectedId(filteredItems[0].rental_id);
        }
    }, [filteredItems, selectedId]);

    const selectedItem = filteredItems.find((item) => item.rental_id === selectedId) ?? null;

    // Reset active image when selection changes
    useEffect(() => {
        setActiveImageIdx(0);
    }, [selectedId]);

    // Check queue lock status when selection changes
    useEffect(() => {
        if (!selectedId) { setQueueLock({ hasQueue: false }); return; }
        checkQueueStatus('RENTAL', selectedId).then((res) => setQueueLock(res ?? { hasQueue: false }));
    }, [selectedId]);

    const handleDecision = async (decision: 'approved' | 'rejected') => {
        if (!selectedItem) return;
        setIsSubmitting(true);
        try {
            await moderateRental({
                rental_id: selectedItem.rental_id,
                decision,
                moderator_id: user?.id || '',
                note,
            });
            setNote('');
            await loadData();
            setQueueLock({ hasQueue: false });
        } catch (err) {
            alert(err instanceof Error ? err.message : 'Thao tác thất bại');
        } finally {
            setIsSubmitting(false);
        }
    };

    const selectedImages = selectedItem?.images ?? [];

    return (
        <section className="mx-auto w-full max-w-7xl space-y-6.5">
            <header>
                <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-[1.375rem]">Duyệt nhà cho thuê</h1>
                <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
                    Xem xét và duyệt các bài đăng nhà cho thuê trước khi công khai.
                </p>
            </header>

            <div className="-mt-2.5 flex flex-wrap items-center gap-2.5">
                <input
                    value={keyword}
                    onChange={(event) => setKeyword(event.target.value)}
                    placeholder="Tìm theo tiêu đề, thành phố, quận, địa chỉ…"
                    className="h-8 w-full rounded-md border border-input bg-card px-2.5 text-sm outline-none focus:border-primary sm:w-80"
                />
                <select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value as 'all' | ModerationDecision)}
                    className="h-8 rounded-md border border-input bg-card px-2.5 text-sm outline-none focus:border-primary"
                >
                    <option value="all">Tất cả trạng thái</option>
                    <option value="pending_review">Chờ duyệt</option>
                    <option value="approved">Đã duyệt</option>
                    <option value="rejected">Từ chối</option>
                </select>
            </div>

            {isLoading ? (
                <div className="rounded-lg border border-border bg-card px-4 py-6.5 text-sm text-muted-foreground">
                    Đang tải danh sách bài đăng…
                </div>
            ) : (
                <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.618fr)]">
                    {/* ─── Left: Rental list ─── */}
                    <div className="max-h-[calc(100vh-180px)] overflow-y-auto rounded-lg border border-border bg-card p-1.5">
                        {filteredItems.length === 0 ? (
                            <p className="px-2.5 py-4 text-sm text-muted-foreground">Không tìm thấy bài đăng nào.</p>
                        ) : (
                            <ul className="space-y-0.5">
                                {filteredItems.map((item) => (
                                    <li key={item.rental_id}>
                                        <button
                                            type="button"
                                            onClick={() => setSelectedId(item.rental_id)}
                                            className={`w-full rounded-md px-2.5 py-2.5 text-left transition-colors ${selectedId === item.rental_id ? 'bg-primary-soft' : 'hover:bg-background'}`}
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <p className="truncate text-sm font-medium text-foreground">{item.title}</p>
                                                <span
                                                    className={`flex-none whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${moderationBadgeClass[item.moderation_status]}`}
                                                >
                                                    {moderationLabel[item.moderation_status]}
                                                </span>
                                            </div>
                                            <p className="mt-0.5 truncate text-sm text-muted-foreground">
                                                {item.address}, {item.district}, {item.city}
                                            </p>
                                            <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                                                Ngày tạo: {formatDateTime(item.created_at)}
                                            </p>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    {/* ─── Right: Detail panel ─── */}
                    <div className="max-h-[calc(100vh-180px)] overflow-y-auto rounded-lg border border-border bg-card">
                        {!selectedItem ? (
                            <p className="px-4 py-6.5 text-sm text-muted-foreground">Chọn một bài đăng để xem chi tiết.</p>
                        ) : (
                            <div>
                                {/* ── Image gallery ── */}
                                <div className="bg-background">
                                    {selectedImages.length > 0 ? (
                                        <div>
                                            <img
                                                src={selectedImages[activeImageIdx] || selectedImages[0]}
                                                alt={selectedItem.title}
                                                crossOrigin="anonymous"
                                                className="aspect-[16/10] max-h-72 w-full object-cover"
                                            />
                                            {selectedImages.length > 1 && (
                                                <div className="flex gap-1.5 overflow-x-auto border-b border-border p-2.5">
                                                    {selectedImages.map((url, i) => (
                                                        <button
                                                            key={url}
                                                            type="button"
                                                            onClick={() => setActiveImageIdx(i)}
                                                            className={`h-10 w-[3.25rem] flex-shrink-0 overflow-hidden rounded-md border-2 transition-colors ${i === activeImageIdx ? 'border-primary' : 'border-transparent hover:border-input'}`}
                                                        >
                                                            <img
                                                                src={url}
                                                                alt={`Ảnh ${i + 1}`}
                                                                crossOrigin="anonymous"
                                                                className="h-full w-full object-cover"
                                                            />
                                                        </button>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <img
                                            src={DEFAULT_THUMB}
                                            alt={selectedItem.title}
                                            crossOrigin="anonymous"
                                            className="aspect-[16/10] max-h-72 w-full object-cover"
                                        />
                                    )}
                                </div>

                                <div className="space-y-6.5 p-5">
                                    {/* ── Header ── */}
                                    <header>
                                        <div className="flex flex-wrap items-center gap-2.5">
                                            <h2 className="text-lg font-semibold text-foreground">{selectedItem.title}</h2>
                                            <span
                                                className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${statusClassName[selectedItem.listing_status] ?? 'bg-muted text-muted-foreground'
                                                    }`}
                                            >
                                                {statusLabel[selectedItem.listing_status] ?? selectedItem.listing_status}
                                            </span>
                                        </div>
                                        <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
                                            <MapPin className="mr-1 inline h-3.5 w-3.5 align-[-2px]" />
                                            {selectedItem.address}, {selectedItem.district}, {selectedItem.city}
                                        </p>
                                    </header>

                                    {/* ── Description ── */}
                                    {selectedItem.description && (
                                        <section>
                                            <h3 className="mb-2 text-sm font-medium text-muted-foreground">Mô tả</h3>
                                            <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">
                                                {selectedItem.description}
                                            </p>
                                        </section>
                                    )}

                                    {/* ── Rental info grid ── */}
                                    <section>
                                        <h3 className="mb-2 text-sm font-medium text-muted-foreground">Thông tin bài đăng</h3>
                                        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border text-sm">
                                            <div className="bg-card px-3 py-2.5">
                                                <dt className="text-xs text-muted-foreground">Mã bài đăng</dt>
                                                <dd className="mt-0.5 break-all font-mono text-xs text-foreground">
                                                    {selectedItem.rental_id}
                                                </dd>
                                            </div>
                                            <div className="bg-card px-3 py-2.5">
                                                <dt className="text-xs text-muted-foreground">Ngày tạo</dt>
                                                <dd className="mt-0.5 font-medium text-foreground tabular-nums">
                                                    {formatDateTime(selectedItem.created_at)}
                                                </dd>
                                            </div>
                                            <div className="bg-card px-3 py-2.5">
                                                <dt className="text-xs text-muted-foreground">Số phòng</dt>
                                                <dd className="mt-0.5 font-medium text-foreground tabular-nums">
                                                    {selectedItem.rooms_count ?? 0}
                                                </dd>
                                            </div>
                                            <div className="bg-card px-3 py-2.5">
                                                <dt className="text-xs text-muted-foreground">Số ảnh</dt>
                                                <dd className="mt-0.5 font-medium text-foreground tabular-nums">
                                                    {selectedImages.length}
                                                </dd>
                                            </div>
                                        </dl>
                                    </section>

                                    {/* ── Owner info ── */}
                                    <section>
                                        <h3 className="mb-2 text-sm font-medium text-muted-foreground">Thông tin chủ trọ</h3>
                                        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border text-sm">
                                            <div className="bg-card px-3 py-2.5">
                                                <dt className="text-xs text-muted-foreground">Họ tên</dt>
                                                <dd className="mt-0.5 font-medium text-foreground tabular-nums">
                                                    {selectedItem.user_id}
                                                </dd>
                                            </div>
                                            {selectedItem.owner_email && (
                                                <div className="bg-card px-3 py-2.5">
                                                    <dt className="text-xs text-muted-foreground">Email</dt>
                                                    <dd className="mt-0.5 break-all font-medium text-foreground">
                                                        {selectedItem.owner_email}
                                                    </dd>
                                                </div>
                                            )}
                                            {selectedItem.owner_phone && (
                                                <div className="bg-card px-3 py-2.5">
                                                    <dt className="text-xs text-muted-foreground">Số điện thoại</dt>
                                                    <dd className="mt-0.5 font-medium text-foreground tabular-nums">
                                                        {selectedItem.owner_phone}
                                                    </dd>
                                                </div>
                                            )}
                                        </dl>
                                    </section>

                                    {/* ── Verification documents ── */}
                                    {selectedItem.documents && selectedItem.documents.length > 0 && (
                                        <section>
                                            <div>
                                                <h3 className="text-sm font-medium text-muted-foreground">Giấy tờ xác minh</h3>
                                                <p className="mb-2.5 text-xs text-muted-foreground">
                                                    Chủ trọ cung cấp để xác minh quyền sở hữu hợp pháp.
                                                </p>
                                                <div className="grid gap-2.5 md:grid-cols-2">
                                                    {Object.entries(groupDocumentsByType(selectedItem.documents)).map(
                                                        ([type, docs]) => (
                                                            <div
                                                                key={type}
                                                                className="rounded-lg border border-border bg-card p-3"
                                                            >
                                                                <div className="flex items-center justify-between mb-2">
                                                                    <p className="text-sm font-medium text-foreground">
                                                                        {DOCUMENT_TYPE_LABELS[type] ?? type}
                                                                    </p>
                                                                    <span className="text-xs text-muted-foreground">
                                                                        {docs.length} ảnh
                                                                    </span>
                                                                </div>
                                                                <div className="flex flex-wrap gap-2">
                                                                    {docs.map((doc) => (
                                                                        <div key={doc.id} className="w-20">
                                                                            <button
                                                                                type="button"
                                                                                onClick={() =>
                                                                                    setLightboxUrl(doc.imageUrl)
                                                                                }
                                                                                className="block h-[3.75rem] w-20 overflow-hidden rounded-md border border-border transition-colors hover:border-input"
                                                                            >
                                                                                <img
                                                                                    src={doc.imageUrl}
                                                                                    alt={
                                                                                        DOCUMENT_TYPE_LABELS[
                                                                                        doc.documentType
                                                                                        ] ?? doc.documentType
                                                                                    }
                                                                                    crossOrigin="anonymous"
                                                                                    className="h-full w-full object-cover"
                                                                                />
                                                                            </button>
                                                                            <span
                                                                                className={`mt-1 inline-block whitespace-nowrap rounded-full px-1.5 py-0.5 text-xs font-medium ${DOCUMENT_STATUS_LABELS[doc.status]?.className ?? 'bg-muted text-muted-foreground'}`}
                                                                            >
                                                                                {DOCUMENT_STATUS_LABELS[doc.status]
                                                                                    ?.label ?? doc.status}
                                                                            </span>
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                                {docs.some((d) => d.note) && (
                                                                    <div className="mt-2 space-y-1">
                                                                        {docs
                                                                            .filter((d) => d.note)
                                                                            .map((d) => (
                                                                                <p
                                                                                    key={d.id}
                                                                                    className="text-xs text-muted-foreground"
                                                                                >
                                                                                    Ghi chú: {d.note}
                                                                                </p>
                                                                            ))}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        )
                                                    )}
                                                </div>
                                            </div>
                                        </section>
                                    )}

                                    {(!selectedItem.documents || selectedItem.documents.length === 0) && (
                                        <section>
                                            <div>
                                                <h3 className="mb-2 text-sm font-medium text-muted-foreground">Giấy tờ xác minh</h3>
                                                <p className="rounded-lg border border-dashed border-border px-3 py-2.5 text-sm text-muted-foreground">
                                                    Chủ trọ chưa cung cấp giấy tờ xác minh cho bài đăng này.
                                                </p>
                                            </div>
                                        </section>
                                    )}

                                    {/* ── Moderation status ── */}
                                    <section>
                                        <h3 className="mb-2 text-sm font-medium text-muted-foreground">Trạng thái duyệt</h3>
                                        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border text-sm">
                                            <div className="bg-card px-3 py-2.5">
                                                <dt className="text-xs text-muted-foreground">Trạng thái hiện tại</dt>
                                                <dd className="mt-0.5">
                                                    <span
                                                        className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${moderationBadgeClass[selectedItem.moderation_status]}`}
                                                    >
                                                        {moderationLabel[selectedItem.moderation_status]}
                                                    </span>
                                                </dd>
                                            </div>
                                            <div className="bg-card px-3 py-2.5">
                                                <dt className="text-xs text-muted-foreground">Duyệt lần cuối</dt>
                                                <dd className="mt-0.5 font-medium text-foreground tabular-nums">
                                                    {formatDateTime(selectedItem.last_moderated_at)}
                                                </dd>
                                            </div>
                                        </dl>
                                    </section>

                                    {/* ── Last moderation note ── */}
                                    {selectedItem.last_note && (
                                        <div className="rounded-lg border border-border bg-background px-3 py-2.5">
                                            <p className="text-xs text-muted-foreground">Ghi chú duyệt trước</p>
                                            <p className="mt-1 text-sm text-foreground">{selectedItem.last_note}</p>
                                        </div>
                                    )}

                                    {/* ── Moderator action ── */}
                                    <section className="border-t border-border pt-4">
                                        <h3 className="mb-2.5 text-sm font-medium text-muted-foreground">Quyết định</h3>

                                        {queueLock?.hasQueue && queueLock.status === 'OPEN' && (
                                            <div className="mb-2.5 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-800">
                                                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                                                <span>Bạn cần nhận task trong <strong className="font-medium">Hàng đợi kiểm duyệt</strong> trước khi xử lý mục này.</span>
                                            </div>
                                        )}
                                        {queueLock?.hasQueue && queueLock.status === 'IN_PROGRESS' && queueLock.assignedTo !== user?.id && (
                                            <div className="mb-2.5 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800">
                                                <Lock className="mt-0.5 h-4 w-4 shrink-0" />
                                                <span>Task này đang được <strong className="font-medium">{queueLock.assignedToName || 'moderator khác'}</strong> xử lý.</span>
                                            </div>
                                        )}
                                        <div className="space-y-2.5">
                                            <div>
                                                <label className="mb-1.5 block text-sm text-foreground">
                                                    Ghi chú
                                                </label>
                                                <textarea
                                                    value={note}
                                                    onChange={(event) => setNote(event.target.value)}
                                                    rows={3}
                                                    placeholder="Lý do duyệt hoặc từ chối (không bắt buộc)"
                                                    className="w-full rounded-md border border-input bg-card px-2.5 py-1.5 text-sm outline-none focus:border-primary"
                                                />
                                            </div>

                                            <div className="flex gap-2.5">
                                                <button
                                                    type="button"
                                                    disabled={isSubmitting || (queueLock?.hasQueue && (queueLock.status === 'OPEN' || (queueLock.status === 'IN_PROGRESS' && queueLock.assignedTo !== user?.id)))}
                                                    onClick={() => handleDecision('approved')}
                                                    className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-50"
                                                >
                                                    Duyệt bài đăng
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={isSubmitting || (queueLock?.hasQueue && (queueLock.status === 'OPEN' || (queueLock.status === 'IN_PROGRESS' && queueLock.assignedTo !== user?.id)))}
                                                    onClick={() => handleDecision('rejected')}
                                                    className="h-10 rounded-md border border-input bg-card px-4 text-sm font-medium text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50"
                                                >
                                                    Từ chối
                                                </button>
                                            </div>
                                        </div>
                                    </section>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* ── Lightbox overlay ── */}
            {lightboxUrl && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
                    onClick={() => setLightboxUrl(null)}
                >
                    <div className="relative max-h-[90vh] max-w-[90vw]" onClick={(e) => e.stopPropagation()}>
                        <img
                            src={lightboxUrl}
                            alt="Xem giấy tờ"
                            crossOrigin="anonymous"
                            className="max-h-[85vh] max-w-full rounded-lg object-contain"
                        />
                        <button
                            type="button"
                            onClick={() => setLightboxUrl(null)}
                            aria-label="Đóng"
                            className="absolute -right-3 -top-3 flex h-8 w-8 items-center justify-center rounded-full bg-card text-foreground shadow-xl transition-colors hover:bg-muted"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            )}
        </section>
    );
}
