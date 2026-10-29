import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Home } from 'lucide-react';
import { useAuth } from '@/app/context/useAuth';
import { listRoomPostModerationItems, moderateRoomPost } from '../shared/moderator-storage';
import { useModeratorFeedback } from '../shared/feedback-context';
import type { ModerationDecision, RoomPostModerationItem } from '../shared/types';
import { Select } from '@/app/components/Select';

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
    RENTED: 'bg-muted text-muted-foreground',
    PENDING: 'bg-amber-50 text-amber-800',
    MAINTENANCE: 'bg-amber-50 text-amber-800',
};

const statusLabel: Record<string, string> = {
    AVAILABLE: 'Còn phòng',
    RENTED: 'Đã cho thuê',
    PENDING: 'Chờ duyệt',
    MAINTENANCE: 'Bảo trì',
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

function formatCurrency(amount: number) {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
}

const DEFAULT_THUMB =
    '/placeholder-room.svg';

export function ModerateRoomPostListPage() {
    const { toast, confirm } = useModeratorFeedback();
    const { user } = useAuth();
    const [searchParams, setSearchParams] = useSearchParams();
    const highlightId = searchParams.get('highlight');
    const highlightApplied = useRef(false);

    const [items, setItems] = useState<RoomPostModerationItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [keyword, setKeyword] = useState('');
    const [statusFilter, setStatusFilter] = useState<'all' | ModerationDecision>('all');
    const [selectedId, setSelectedId] = useState(highlightId ?? '');
    const [note, setNote] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [activeImageIdx, setActiveImageIdx] = useState(0);

    const loadData = async () => {
        setIsLoading(true);
        const data = await listRoomPostModerationItems();
        setItems(data);
        setSelectedId((current) => current || data[0]?.room_post_id || '');
        setIsLoading(false);
    };

    useEffect(() => {
        void loadData();
    }, []);

    // Auto-select highlighted item from queue navigation
    useEffect(() => {
        if (highlightId && !highlightApplied.current && items.length > 0) {
            const exists = items.some((item) => item.room_post_id === highlightId);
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
                item.rental_title.toLowerCase().includes(normalized);
            const matchesStatus = statusFilter === 'all' || item.moderation_status === statusFilter;
            return matchesKeyword && matchesStatus;
        });
    }, [items, keyword, statusFilter]);

    useEffect(() => {
        if (filteredItems.length === 0) {
            setSelectedId('');
            return;
        }
        const exists = filteredItems.some((item) => item.room_post_id === selectedId);
        if (!exists) {
            setSelectedId(filteredItems[0].room_post_id);
        }
    }, [filteredItems, selectedId]);

    const selectedItem = filteredItems.find((item) => item.room_post_id === selectedId) ?? null;

    useEffect(() => {
        setActiveImageIdx(0);
    }, [selectedId]);

    const handleDecision = async (decision: 'approved' | 'rejected') => {
        if (!selectedItem) return;
        const approve = decision === 'approved';
        const wasApproved = selectedItem.moderation_status === 'approved';
        const ok = await confirm({
            title: approve
                ? (selectedItem.moderation_status === 'rejected' ? 'Duyệt lại phòng này?' : 'Duyệt phòng này?')
                : (selectedItem.moderation_status === 'approved' ? 'Gỡ duyệt phòng này?' : 'Từ chối phòng này?'),
            description: approve
                ? `"${selectedItem.title}" sẽ được duyệt và hiển thị công khai.`
                : `"${selectedItem.title}" sẽ bị từ chối và chủ nhà sẽ nhận được thông báo.`,
            confirmLabel: approve
                ? (selectedItem.moderation_status === 'rejected' ? 'Duyệt lại' : 'Duyệt')
                : (selectedItem.moderation_status === 'approved' ? 'Gỡ duyệt' : 'Từ chối'),
            danger: !approve,
        });
        if (!ok) return;
        setIsSubmitting(true);
        try {
            await moderateRoomPost({
                room_post_id: selectedItem.room_post_id,
                decision,
                moderator_id: user?.id || '',
                note,
            });
            setNote('');
            await loadData();
            toast(approve ? 'Đã duyệt phòng' : (wasApproved ? 'Đã gỡ duyệt phòng' : 'Đã từ chối phòng'), 'success');
        } catch (err) {
            toast(err instanceof Error ? err.message : 'Thao tác thất bại', 'error');
        } finally {
            setIsSubmitting(false);
        }
    };

    const selectedImages = selectedItem?.images ?? [];

    return (
        <section className="w-full space-y-6.5">
            <header>
                <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-[1.375rem]">Duyệt phòng</h1>
                <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
                    Xem xét và duyệt các phòng trước khi công khai cho người thuê.
                </p>
            </header>

            <div className="-mt-2.5 flex flex-wrap items-center gap-2.5">
                <input
                    value={keyword}
                    onChange={(event) => setKeyword(event.target.value)}
                    placeholder="Tìm theo tên phòng hoặc khu trọ…"
                    className="h-8 w-full rounded-md border border-input bg-card px-2.5 text-sm outline-none focus:border-primary sm:w-80"
                />
                <Select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value as 'all' | ModerationDecision)}
                    size="sm"
                >
                    <option value="all">Tất cả trạng thái</option>
                    <option value="pending_review">Chờ duyệt</option>
                    <option value="approved">Đã duyệt</option>
                    <option value="rejected">Từ chối</option>
                </Select>
            </div>

            {isLoading ? (
                <div className="rounded-lg border border-border bg-card px-4 py-6.5 text-sm text-muted-foreground">
                    Đang tải danh sách phòng…
                </div>
            ) : (
                <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.618fr)]">
                    {/* ─── Left: Room post list ─── */}
                    <div className="max-h-[calc(100vh-180px)] overflow-y-auto rounded-lg border border-border bg-card p-1.5">
                        {filteredItems.length === 0 ? (
                            <p className="px-2.5 py-4 text-sm text-muted-foreground">Không tìm thấy phòng nào.</p>
                        ) : (
                            <ul className="space-y-0.5">
                                {filteredItems.map((item) => (
                                    <li key={item.room_post_id}>
                                        <button
                                            type="button"
                                            onClick={() => setSelectedId(item.room_post_id)}
                                            className={`w-full rounded-md px-2.5 py-2.5 text-left transition-colors ${selectedId === item.room_post_id ? 'bg-primary-soft' : 'hover:bg-background'}`}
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
                                                {item.rental_title}
                                            </p>
                                            <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
                                                <span className="text-price">{formatCurrency(item.price)}</span>
                                                <span>·</span>
                                                <span>{item.area} m²</span>
                                                <span>·</span>
                                                <span>{formatDateTime(item.created_at)}</span>
                                            </div>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    {/* ─── Right: Detail panel ─── */}
                    <div className="max-h-[calc(100vh-180px)] overflow-y-auto rounded-lg border border-border bg-card">
                        {!selectedItem ? (
                            <p className="px-4 py-6.5 text-sm text-muted-foreground">Chọn một phòng để xem chi tiết.</p>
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
                                                                crossOrigin="anonymous"
                                                                alt={`Ảnh ${i + 1}`}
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
                                            <h2 className="text-lg font-semibold text-foreground">
                                                {selectedItem.title}
                                            </h2>
                                            <span
                                                className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${statusClassName[selectedItem.listing_status] ??
                                                    'bg-muted text-muted-foreground'
                                                    }`}
                                            >
                                                {statusLabel[selectedItem.listing_status] ??
                                                    selectedItem.listing_status}
                                            </span>
                                        </div>
                                        <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
                                            <Home className="mr-1 inline h-3.5 w-3.5 align-[-2px]" />
                                            Khu trọ: {selectedItem.rental_title}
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

                                    {/* ── Room info grid ── */}
                                    <section>
                                        <h3 className="mb-2 text-sm font-medium text-muted-foreground">
                                            Thông tin phòng
                                        </h3>
                                        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border text-sm">
                                            <div className="bg-card px-3 py-2.5">
                                                <dt className="text-xs text-muted-foreground">Giá thuê</dt>
                                                <dd className="mt-0.5 font-semibold text-price tabular-nums">
                                                    {formatCurrency(selectedItem.price)}
                                                </dd>
                                            </div>
                                            <div className="bg-card px-3 py-2.5">
                                                <dt className="text-xs text-muted-foreground">Diện tích</dt>
                                                <dd className="mt-0.5 font-medium text-foreground tabular-nums">
                                                    {selectedItem.area} m²
                                                </dd>
                                            </div>
                                            <div className="bg-card px-3 py-2.5">
                                                <dt className="text-xs text-muted-foreground">Số người tối đa</dt>
                                                <dd className="mt-0.5 font-medium text-foreground tabular-nums">
                                                    {selectedItem.max_occupants}
                                                </dd>
                                            </div>
                                            <div className="bg-card px-3 py-2.5">
                                                <dt className="text-xs text-muted-foreground">Ngày tạo</dt>
                                                <dd className="mt-0.5 font-medium text-foreground tabular-nums">
                                                    {formatDateTime(selectedItem.created_at)}
                                                </dd>
                                            </div>
                                        </dl>
                                    </section>

                                    {/* ── Amenities ── */}
                                    {selectedItem.amenities && selectedItem.amenities.length > 0 && (
                                        <section>
                                            <h3 className="mb-2 text-sm font-medium text-muted-foreground">Tiện ích</h3>
                                            <div className="flex flex-wrap gap-2">
                                                {selectedItem.amenities.map((amenity) => (
                                                    <span
                                                        key={amenity.id}
                                                        className="whitespace-nowrap rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground"
                                                    >
                                                        {amenity.name}
                                                    </span>
                                                ))}
                                            </div>
                                        </section>
                                    )}

                                    {/* ── Owner info ── */}
                                    <section>
                                        <h3 className="mb-2 text-sm font-medium text-muted-foreground">
                                            Thông tin chủ trọ
                                        </h3>
                                        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border text-sm">
                                            {selectedItem.owner_name && (
                                                <div className="bg-card px-3 py-2.5">
                                                    <dt className="text-xs text-muted-foreground">Họ tên</dt>
                                                    <dd className="mt-0.5 font-medium text-foreground tabular-nums">
                                                        {selectedItem.owner_name}
                                                    </dd>
                                                </div>
                                            )}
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
                                            {!selectedItem.owner_name && !selectedItem.owner_email && !selectedItem.owner_phone && (
                                                <p className="col-span-2 bg-card px-3 py-2.5 text-sm text-muted-foreground">Không có thông tin chủ trọ.</p>
                                            )}
                                        </dl>
                                    </section>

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
                                                {selectedItem.moderation_status !== 'approved' && (
                                                    <button
                                                        type="button"
                                                        disabled={isSubmitting}
                                                        onClick={() => handleDecision('approved')}
                                                        className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-50"
                                                    >
                                                        {selectedItem.moderation_status === 'rejected' ? 'Duyệt lại' : 'Duyệt phòng'}
                                                    </button>
                                                )}
                                                {selectedItem.moderation_status !== 'rejected' && (
                                                    <button
                                                        type="button"
                                                        disabled={isSubmitting}
                                                        onClick={() => handleDecision('rejected')}
                                                        className="h-10 rounded-md border border-input bg-card px-4 text-sm font-medium text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50"
                                                    >
                                                        {selectedItem.moderation_status === 'approved' ? 'Gỡ duyệt' : 'Từ chối'}
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </section>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </section>
    );
}
