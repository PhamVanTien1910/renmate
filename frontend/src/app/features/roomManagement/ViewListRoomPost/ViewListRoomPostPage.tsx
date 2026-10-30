import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import type { RoomStatus } from '@/lib/models/room.model';
import type { RentalStatus } from '@/lib/models/rental.model';
import { getManagedRentalById } from '@/app/features/rentalManagement/shared/rental-storage';
import { getRoomWishers, listRoomPostsByRentalId, updateRoomPost, type RoomWisher } from '../shared/room-post-storage';
import {
    RENTAL_CREATE_ROOM_BLOCKED_REASON,
    ROOM_POST_STATUS_OPTIONS,
    type ManagedRoomPostItem,
} from '../shared/types';
import { Select } from '@/app/components/Select';
import { showToast } from '@/app/components/Toast';
import { RoomStatusBadge } from '../ViewRoomPostDetail/ViewRoomPostDetailPage';

const ROOM_POST_LIST_CACHE_PREFIX = 'RentMate:room-post-list:v1:';

function formatCurrency(value: number) {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);
}

function formatDateTime(dateString: string) {
    return new Date(dateString).toLocaleString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

export function ViewListRoomPostPage() {
    const navigate = useNavigate();
    const { rentalId = '' } = useParams();
    const [rentalTitle, setRentalTitle] = useState('');
    const [rentalStatus, setRentalStatus] = useState<RentalStatus | null>(null);
    const [roomPosts, setRoomPosts] = useState<ManagedRoomPostItem[]>([]);
    const [isLoading, setIsLoading] = useState(!!rentalId);
    const [keyword, setKeyword] = useState('');
    const [statusFilter, setStatusFilter] = useState<'all' | RoomStatus>('all');
    const [openedWishersRoomId, setOpenedWishersRoomId] = useState<string | null>(null);
    const [wishersByRoom, setWishersByRoom] = useState<Record<string, RoomWisher[]>>({});
    const [loadingWishersRoomId, setLoadingWishersRoomId] = useState<string | null>(null);
    const [updatingStatusRoomId, setUpdatingStatusRoomId] = useState<string | null>(null);
    const listCacheKey = `${ROOM_POST_LIST_CACHE_PREFIX}${rentalId}`;

    useEffect(() => {
        let active = true;
        let hasCache = false;

        try {
            const cachedRaw = sessionStorage.getItem(listCacheKey);
            if (cachedRaw) {
                const cached = JSON.parse(cachedRaw) as {
                    rentalTitle?: string;
                    roomPosts?: ManagedRoomPostItem[];
                };
                if (Array.isArray(cached?.roomPosts)) {
                    setRoomPosts(cached.roomPosts);
                    setRentalTitle(cached.rentalTitle ?? '');
                    setIsLoading(false);
                    hasCache = true;
                }
            }
        } catch {
            // Ignore cache parse errors and continue with network fetch.
        }

        const loadWithRef = async () => {
            if (!hasCache) {
                setIsLoading(true);
                setRentalTitle('');
            }

            const postsRef = { current: [] as ManagedRoomPostItem[] };

            try {
                const posts = await listRoomPostsByRentalId(rentalId);
                if (!active) return;
                postsRef.current = posts;
                setRoomPosts(posts);
                sessionStorage.setItem(
                    listCacheKey,
                    JSON.stringify({ rentalTitle: hasCache ? rentalTitle : '', roomPosts: posts, updatedAt: Date.now() })
                );
            } finally {
                if (active && !hasCache) {
                    setIsLoading(false);
                }
            }

            void getManagedRentalById(rentalId)
                .then((rental) => {
                    if (!active) return;
                    const title = rental?.title ?? '';
                    setRentalTitle(title);
                    setRentalStatus(rental?.status ?? null);
                    sessionStorage.setItem(
                        listCacheKey,
                        JSON.stringify({ rentalTitle: title, roomPosts: postsRef.current, updatedAt: Date.now() })
                    );
                })
                .catch(() => {
                    // Ignore title lookup failures because room posts data is already available.
                });
        };

        if (!rentalId) {
            return;
        }

        void loadWithRef();
        return () => {
            active = false;
        };
    }, [listCacheKey, rentalId]);

    const filteredPosts = useMemo(() => {
        const normalized = keyword.trim().toLowerCase();
        return roomPosts.filter((item) => {
            const matchesKeyword =
                normalized.length === 0 ||
                item.title.toLowerCase().includes(normalized) ||
                item.description?.toLowerCase().includes(normalized);
            const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
            return matchesKeyword && matchesStatus;
        });
    }, [keyword, roomPosts, statusFilter]);

    const handleToggleStatus = async (post: ManagedRoomPostItem, newStatus: RoomStatus) => {
        if (updatingStatusRoomId) return;
        setUpdatingStatusRoomId(post.room_post_id);
        try {
            const updated = await updateRoomPost(post.room_post_id, { status: newStatus });
            if (updated) {
                setRoomPosts((prev) =>
                    prev.map((p) => (p.room_post_id === post.room_post_id ? { ...p, status: newStatus } : p))
                );
                // Also update cache
                const cachedRaw = sessionStorage.getItem(listCacheKey);
                if (cachedRaw) {
                    try {
                        const parsed = JSON.parse(cachedRaw);
                        if (Array.isArray(parsed.roomPosts)) {
                            parsed.roomPosts = parsed.roomPosts.map((p: ManagedRoomPostItem) =>
                                p.room_post_id === post.room_post_id ? { ...p, status: newStatus } : p
                            );
                            sessionStorage.setItem(listCacheKey, JSON.stringify(parsed));
                        }
                    } catch {
                        // ignore
                    }
                }

                showToast('Đã cập nhật trạng thái phòng', 'success');
            } else {
                showToast('Cập nhật thất bại', 'error');
            }
        } catch {
            showToast('Lỗi kết nối', 'error');
        } finally {
            setUpdatingStatusRoomId(null);
        }
    };

    const toggleWishers = async (roomId: string) => {
        if (openedWishersRoomId === roomId) {
            setOpenedWishersRoomId(null);
            return;
        }
        setOpenedWishersRoomId(roomId);

        if (wishersByRoom[roomId]) return;

        setLoadingWishersRoomId(roomId);
        const rows = await getRoomWishers(roomId);
        setWishersByRoom((prev) => ({ ...prev, [roomId]: rows }));
        setLoadingWishersRoomId(null);
    };

    const createBlockedReason = rentalStatus ? RENTAL_CREATE_ROOM_BLOCKED_REASON[rentalStatus] : undefined;

    const outlineBtn =
        'inline-flex h-8 items-center rounded-lg border border-input bg-card px-3 text-xs sm:text-sm font-medium text-foreground transition-colors hover:bg-muted cursor-pointer shadow-2xs';
    const inputClass =
        'h-8 rounded-lg border border-input bg-card px-2.5 text-xs outline-none focus:border-primary focus:ring-2 focus:ring-primary/10';

    if (!rentalId) {
        return (
            <section className="w-full rounded-lg border border-dashed border-border bg-card p-6.5 text-center">
                <p className="text-sm text-muted-foreground">Thiếu mã khu trọ.</p>
                <button
                    type="button"
                    onClick={() => navigate('/rental-management/rentals')}
                    className={`mt-4 ${outlineBtn}`}
                >
                    Quay lại danh sách khu trọ
                </button>
            </section>
        );
    }

    return (
        <section className="w-full space-y-6.5">
            <header className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold text-foreground">Danh sách phòng</h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Khu trọ: {rentalTitle || rentalId}
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => navigate(`/rental-management/rentals/${rentalId}`)}
                        className={outlineBtn}
                    >
                        Chi tiết khu trọ
                    </button>
                    <button
                        type="button"
                        disabled={!!createBlockedReason}
                        title={createBlockedReason}
                        onClick={() => navigate(`/rental-management/rentals/${rentalId}/room-posts/create`)}
                        className="inline-flex h-8 items-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                    >
                        Thêm phòng
                    </button>
                </div>
            </header>

            {createBlockedReason && (
                <div role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-800">
                    {createBlockedReason}
                </div>
            )}

            <div className="space-y-4">
            <div className="grid gap-2.5 md:grid-cols-[1fr_240px]">
                <input
                    value={keyword}
                    onChange={(event) => setKeyword(event.target.value)}
                    placeholder="Tìm phòng theo tiêu đề hoặc mô tả..."
                    className={inputClass}
                />

                <Select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value as 'all' | RoomStatus)}
                    size="sm"
                >
                    <option value="all">Tất cả trạng thái</option>
                    {ROOM_POST_STATUS_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </Select>
            </div>

            {isLoading ? (
                <div className="rounded-lg border border-border bg-card p-5 text-sm text-muted-foreground">
                    Đang tải danh sách phòng...
                </div>
            ) : filteredPosts.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border bg-card p-6.5 text-center">
                    <p className="text-sm text-muted-foreground">Không tìm thấy phòng nào cho khu trọ này.</p>
                    <button
                        type="button"
                        disabled={!!createBlockedReason}
                        title={createBlockedReason}
                        onClick={() => navigate(`/rental-management/rentals/${rentalId}/room-posts/create`)}
                        className={`mt-4 ${outlineBtn} disabled:cursor-not-allowed disabled:opacity-50`}
                    >
                        Thêm phòng đầu tiên
                    </button>
                </div>
            ) : (
                <div className="divide-y divide-border rounded-lg border border-border bg-card">
                    {filteredPosts.map((post) => (
                        <article key={post.room_post_id}>
                            <div className="grid gap-4 p-4 md:grid-cols-[160px_1fr]">
                                <img
                                    src={
                                        post.thumbnail_url ??
                                        '/placeholder-room.svg'
                                    }
                                    alt={post.title}
                                    crossOrigin="anonymous"
                                    className="aspect-[4/3] w-full rounded-md border border-border object-cover"
                                />

                                <div className="flex min-w-0 flex-col gap-1.5">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h2 className="text-[15px] font-semibold text-foreground">{post.title}</h2>
                                        <RoomStatusBadge status={post.status} />
                                    </div>

                                    {post.description ? (
                                        <p className="line-clamp-2 text-sm text-muted-foreground leading-relaxed">{post.description}</p>
                                    ) : null}

                                    <dl className="flex flex-wrap items-baseline gap-x-6 gap-y-1.5 text-xs sm:text-sm">
                                        <div>
                                            <dt className="text-xs text-muted-foreground">Giá thuê</dt>
                                            <dd className="font-semibold tabular-nums text-price text-sm">{formatCurrency(post.price)}</dd>
                                        </div>
                                        <div>
                                            <dt className="text-xs text-muted-foreground">Diện tích</dt>
                                            <dd className="tabular-nums text-foreground text-xs sm:text-sm">{post.area} m²</dd>
                                        </div>
                                        <div>
                                            <dt className="text-xs text-muted-foreground">Số người tối đa</dt>
                                            <dd className="tabular-nums text-foreground text-xs sm:text-sm">{post.max_occupants}</dd>
                                        </div>
                                        {post.amenities && post.amenities.length > 0 && (
                                            <div>
                                                <dt className="text-xs text-muted-foreground">Tiện nghi</dt>
                                                <dd className="text-foreground text-xs sm:text-sm">
                                                    {post.amenities.slice(0, 3).map((amenity) => amenity.name).join(', ')}
                                                    {post.amenities.length > 3 && (
                                                        <span className="text-muted-foreground">
                                                            {' '}+{post.amenities.length - 3} tiện nghi
                                                        </span>
                                                    )}
                                                </dd>
                                            </div>
                                        )}
                                    </dl>

                                    <div className="mt-1 flex flex-wrap items-center justify-between gap-2.5">
                                        <span className="text-xs tabular-nums text-muted-foreground">
                                            Ngày tạo: {formatDateTime(post.created_at)}
                                        </span>
                                        <div className="flex flex-wrap items-center gap-2">
                                            {post.status === 'AVAILABLE' && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleToggleStatus(post, 'RENTED')}
                                                    disabled={updatingStatusRoomId === post.room_post_id}
                                                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary hover:bg-primary-hover text-primary-foreground px-3 text-xs sm:text-sm font-medium transition-all active:scale-[0.98] cursor-pointer shadow-xs disabled:opacity-60"
                                                    title="Đánh dấu phòng này đã có người thuê (sẽ tạm ẩn khỏi danh sách tìm kiếm)"
                                                >
                                                    <CheckCircle2 className="h-3.5 w-3.5 text-primary-foreground" />
                                                    {updatingStatusRoomId === post.room_post_id ? 'Đang lưu...' : 'Đã cho thuê'}
                                                </button>
                                            )}
                                            {post.status === 'RENTED' && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleToggleStatus(post, 'AVAILABLE')}
                                                    disabled={updatingStatusRoomId === post.room_post_id}
                                                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3 text-xs sm:text-sm font-medium transition-all active:scale-[0.98] cursor-pointer shadow-xs disabled:opacity-60"
                                                    title="Đánh dấu phòng này còn trống"
                                                >
                                                    <RotateCcw className="h-3.5 w-3.5 text-white" />
                                                    {updatingStatusRoomId === post.room_post_id ? 'Đang lưu...' : 'Đánh dấu còn trống'}
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() => toggleWishers(post.room_post_id)}
                                                className={`${outlineBtn} ${openedWishersRoomId === post.room_post_id ? 'bg-primary-soft' : ''}`}
                                            >
                                                Danh sách quan tâm
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    navigate(
                                                        `/rental-management/rentals/${rentalId}/room-posts/${post.room_post_id}`
                                                    )
                                                }
                                                className={outlineBtn}
                                            >
                                                Xem chi tiết
                                            </button>
                                        </div>
                                    </div>

                                    {openedWishersRoomId === post.room_post_id && (
                                        <div className="mt-1.5 rounded-md border border-border p-2.5">
                                            <p className="mb-1.5 text-xs text-muted-foreground">
                                                Ưu tiên: đã cọc trước chưa cọc, sau đó cọc cao hơn, rồi đặt cọc sớm hơn, rồi yêu thích sớm hơn
                                            </p>
                                            {loadingWishersRoomId === post.room_post_id ? (
                                                <p className="text-sm text-muted-foreground">Đang tải danh sách quan tâm...</p>
                                            ) : (wishersByRoom[post.room_post_id] || []).length === 0 ? (
                                                <p className="text-sm text-muted-foreground">Chưa có người dùng nào quan tâm.</p>
                                            ) : (
                                                <div className="overflow-x-auto">
                                                    <table className="w-full text-left text-sm">
                                                        <thead>
                                                            <tr className="border-b border-border text-xs text-muted-foreground">
                                                                <th className="py-2 pr-3 font-medium">#</th>
                                                                <th className="py-2 pr-3 font-medium">Người dùng</th>
                                                                <th className="py-2 pr-3 font-medium">Liên hệ</th>
                                                                <th className="py-2 pr-3 font-medium">Mức ưu tiên</th>
                                                                <th className="py-2 pr-3 text-right font-medium">Tiền cọc</th>
                                                                <th className="py-2 pr-3 font-medium">Thời điểm yêu thích</th>
                                                                <th className="py-2 font-medium">Thao tác</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {(wishersByRoom[post.room_post_id] || []).map((w, idx) => (
                                                                <tr key={w.userId} className="border-b border-border last:border-0">
                                                                    <td className="py-2 pr-3 tabular-nums text-muted-foreground">{idx + 1}</td>
                                                                    <td className="py-2 pr-3">
                                                                        <div className="font-medium text-foreground">{w.user.fullName}</div>
                                                                        {w.preorder?.paymentStatus === 'PAID' && (
                                                                            <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800">
                                                                                Đã thanh toán cọc
                                                                            </span>
                                                                        )}
                                                                        {w.preorder?.paymentStatus === 'UNPAID' && (
                                                                            <span className="mt-1 inline-flex rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
                                                                                Chưa thanh toán đặt cọc
                                                                            </span>
                                                                        )}
                                                                    </td>
                                                                    <td className="py-2 pr-3 text-muted-foreground">
                                                                        <div>{w.user.email}</div>
                                                                        {w.user.phone ? <div>{w.user.phone}</div> : null}
                                                                    </td>
                                                                    <td className="py-2 pr-3">
                                                                        {w.hasPriorityPreorder ? (
                                                                            <span className="inline-flex rounded-full bg-primary-soft px-2 py-0.5 text-xs font-medium text-primary">
                                                                                Ưu tiên đặt cọc
                                                                            </span>
                                                                        ) : (
                                                                            <span className="inline-flex rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                                                                                Hàng đợi thường
                                                                            </span>
                                                                        )}
                                                                    </td>
                                                                    <td className="py-2 pr-3 text-right tabular-nums text-foreground">
                                                                        {w.preorder && w.preorder.depositAmount > 0
                                                                            ? formatCurrency(w.preorder.depositAmount)
                                                                            : '—'}
                                                                    </td>
                                                                    <td className="py-2 pr-3 tabular-nums text-muted-foreground">
                                                                        {w.favoritedAt ? formatDateTime(w.favoritedAt) : '—'}
                                                                    </td>
                                                                    <td className="py-2">
                                                                        <div className="flex flex-wrap gap-x-2.5 gap-y-1">
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => navigate(`/chat/${w.userId}`)}
                                                                                className="text-sm font-medium text-primary hover:text-primary-hover"
                                                                            >
                                                                                Nhắn tin
                                                                            </button>
                                                                            {w.preorder?.id ? (
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() =>
                                                                                        navigate('/rental-management/requests', {
                                                                                            state: { preorderId: w.preorder?.id },
                                                                                        })
                                                                                    }
                                                                                    className="text-sm font-medium text-primary hover:text-primary-hover"
                                                                                >
                                                                                    Xem đơn đặt cọc
                                                                                </button>
                                                                            ) : null}
                                                                        </div>
                                                                    </td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </article>
                    ))}
                </div>
            )}
            </div>
        </section>
    );
}
