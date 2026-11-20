import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, RotateCcw } from 'lucide-react';
import type { RoomStatus } from '@/lib/models/room.model';
import { getManagedRentalById } from '@/app/features/rentalManagement/shared/rental-storage';
import {
    getRoomPostById,
    updateRoomPost,
    deleteRoomPost,
    getRoomTenants,
    type RoomPreorder,
} from '../shared/room-post-storage';
import {
    ROOM_POST_STATUS_OPTIONS,
    type ManagedRoomPostItem,
} from '../shared/types';
import { showToast } from '@/app/components/Toast';
import { RoomPostSiblingNavigation } from '../shared/RoomPostSiblingNavigation';

const EMPTY_PREORDERS: RoomPreorder[] = [];
const ROOM_POST_DETAIL_CACHE_PREFIX = 'RentMate:room-post-detail:v1:';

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

function getStatusLabel(status: RoomStatus) {
    return ROOM_POST_STATUS_OPTIONS.find((option) => option.value === status)?.label ?? status;
}

export function RoomStatusBadge({ status }: { status: RoomStatus }) {
    if (status === 'AVAILABLE') {
        return (
            <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200/80">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                Còn trống
            </span>
        );
    }
    if (status === 'RENTED') {
        return (
            <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200/80">
                <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                Đã có người thuê
            </span>
        );
    }
    if (status === 'PENDING') {
        return (
            <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200/80">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                Chờ duyệt
            </span>
        );
    }
    return (
        <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium bg-orange-50 text-orange-800 border border-orange-200/80">
            <span className="h-1.5 w-1.5 rounded-full bg-orange-500" />
            Bảo trì
        </span>
    );
}

export function ViewRoomPostDetailPage() {
    const navigate = useNavigate();
    const { rentalId = '', roomPostId = '' } = useParams();
    const [rentalTitle, setRentalTitle] = useState('');
    const [roomPost, setRoomPost] = useState<ManagedRoomPostItem | null>(null);
    const [isLoading, setIsLoading] = useState(!!(rentalId && roomPostId));
    const [selectedImageIndex, setSelectedImageIndex] = useState(0);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
    const [currentTab, setCurrentTab] = useState<'details' | 'preorders'>('details');
    const [preorders, setPreorders] = useState<RoomPreorder[]>(EMPTY_PREORDERS);
    const [isLoadingPreorders, setIsLoadingPreorders] = useState(false);
    const [hasLoadedPreorders, setHasLoadedPreorders] = useState(false);
    const detailCacheKey = `${ROOM_POST_DETAIL_CACHE_PREFIX}${roomPostId}`;

    const loadPreorders = useCallback(async () => {
        if (!roomPostId) return [];
        if (hasLoadedPreorders || isLoadingPreorders) return preorders;

        setIsLoadingPreorders(true);
        try {
            const data = await getRoomTenants(roomPostId);
            const list = data?.preorders || [];
            setPreorders(list);
            setHasLoadedPreorders(true);
            return list;
        } finally {
            setIsLoadingPreorders(false);
        }
    }, [hasLoadedPreorders, isLoadingPreorders, preorders, roomPostId]);

    useEffect(() => {
        let active = true;
        let hasCache = false;

        try {
            const cachedRaw = sessionStorage.getItem(detailCacheKey);
            if (cachedRaw) {
                const cached = JSON.parse(cachedRaw) as { roomPost?: ManagedRoomPostItem; rentalTitle?: string };
                if (cached?.roomPost) {
                    setRoomPost(cached.roomPost);
                    setRentalTitle(cached.rentalTitle ?? '');
                    setIsLoading(false);
                    hasCache = true;
                }
            }
        } catch {
            // Ignore cache parse errors and continue with network fetch.
        }

        const load = async () => {
            if (!hasCache) {
                setIsLoading(true);
                setRentalTitle('');
            }
            setPreorders(EMPTY_PREORDERS);
            setHasLoadedPreorders(false);

            try {
                const post = await getRoomPostById(rentalId, roomPostId);
                if (!active) return;
                setRoomPost(post);
                sessionStorage.setItem(
                    detailCacheKey,
                    JSON.stringify({ roomPost: post, rentalTitle: hasCache ? rentalTitle : '', updatedAt: Date.now() })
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
                })
                .catch(() => {
                    // Ignore title lookup failures because room detail data is already available.
                });
        };

        if (!rentalId || !roomPostId) {
            return;
        }

        void load();
        return () => {
            active = false;
        };
    }, [detailCacheKey, rentalId, roomPostId]);

    // Load preorders when tab changes to 'preorders'
    useEffect(() => {
        if (currentTab === 'preorders' && roomPostId && !hasLoadedPreorders) {
            void loadPreorders();
        }
    }, [currentTab, roomPostId, hasLoadedPreorders, loadPreorders]);

    const rentalLabel = useMemo(() => rentalTitle || rentalId, [rentalId, rentalTitle]);

    const handleToggleStatus = async (newStatus: 'AVAILABLE' | 'RENTED') => {
        if (!roomPostId || isUpdatingStatus) return;
        setIsUpdatingStatus(true);
        try {
            const updated = await updateRoomPost(roomPostId, { status: newStatus });
            if (updated) {
                setRoomPost((prev) => (prev ? { ...prev, status: newStatus } : null));
                sessionStorage.setItem(
                    detailCacheKey,
                    JSON.stringify({
                        roomPost: { ...(roomPost as ManagedRoomPostItem), status: newStatus },
                        rentalTitle,
                        updatedAt: Date.now(),
                    })
                );

                showToast('Đã cập nhật trạng thái phòng', 'success');
            } else {
                showToast('Cập nhật trạng thái thất bại', 'error');
            }
        } catch {
            showToast('Lỗi hệ thống', 'error');
        } finally {
            setIsUpdatingStatus(false);
        }
    };

    const getImageArray = () => {
        if (!roomPost) return [];
        const images = roomPost.images && roomPost.images.length > 0 ? roomPost.images : [];
        if (images.length === 0 && roomPost.thumbnail_url) {
            return [roomPost.thumbnail_url];
        }
        return images;
    };

    const imageArray = getImageArray();

    if (isLoading) {
        return (
            <section className="w-full rounded-lg border border-border bg-card p-5">
                <p className="text-sm text-muted-foreground">Đang tải thông tin phòng...</p>
            </section>
        );
    }

    if (!roomPost || !rentalId) {
        return (
            <section className="w-full rounded-lg border border-dashed border-border bg-card p-6.5 text-center">
                <h1 className="text-lg font-semibold text-foreground">Không tìm thấy phòng</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    Phòng này không tồn tại hoặc đã bị xóa.
                </p>
                <button
                    type="button"
                    onClick={() => navigate('/rental-management/rentals')}
                    className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted cursor-pointer"
                >
                    Quay lại danh sách khu trọ
                </button>
            </section>
        );
    }

    return (
        <section className="w-full space-y-4">
            {/* Page header */}
            <div>
                <h1 className="text-2xl font-semibold text-foreground">Chi tiết phòng</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    {rentalLabel}
                    {roomPost?.title ? ` › ${roomPost.title}` : ''}
                </p>
            </div>

            <RoomPostSiblingNavigation rentalId={rentalId} roomPostId={roomPostId} mode="detail" />

            <div className="flex flex-wrap items-center justify-between gap-2.5">
                <button
                    type="button"
                    onClick={() => navigate(`/rental-management/rentals/${rentalId}/room-posts`)}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-primary transition-colors hover:text-primary-hover cursor-pointer"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Quay lại danh sách phòng
                </button>
                <div className="flex flex-wrap items-center gap-2">
                    {roomPost.status === 'AVAILABLE' && (
                        <button
                            type="button"
                            onClick={() => handleToggleStatus('RENTED')}
                            disabled={isUpdatingStatus}
                            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary hover:bg-primary-hover text-primary-foreground px-3 text-xs sm:text-sm font-medium transition-all active:scale-[0.98] cursor-pointer shadow-xs disabled:opacity-60"
                            title="Đánh dấu phòng này đã có người thuê (tạm ẩn khỏi tìm kiếm công khai)"
                        >
                            <CheckCircle2 className="h-4 w-4 text-primary-foreground" />
                            {isUpdatingStatus ? 'Đang lưu...' : 'Đã cho thuê'}
                        </button>
                    )}
                    {roomPost.status === 'RENTED' && (
                        <button
                            type="button"
                            onClick={() => handleToggleStatus('AVAILABLE')}
                            disabled={isUpdatingStatus}
                            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white px-3 text-xs sm:text-sm font-medium transition-all active:scale-[0.98] cursor-pointer shadow-xs disabled:opacity-60"
                            title="Đánh dấu phòng này còn trống"
                        >
                            <RotateCcw className="h-4 w-4 text-white" />
                            {isUpdatingStatus ? 'Đang lưu...' : 'Đánh dấu còn trống'}
                        </button>
                    )}
                    {roomPost.status === 'PENDING' ? (
                        <span className="inline-flex h-8 cursor-not-allowed items-center rounded-full bg-amber-50 px-3 text-xs font-medium text-amber-800">
                            Đang chờ duyệt
                        </span>
                    ) : (
                        <button
                            type="button"
                            onClick={() => navigate(`/rental-management/rentals/${rentalId}/room-posts/${roomPostId}/edit`)}
                            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted cursor-pointer"
                        >
                            Sửa
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={() => setShowDeleteConfirm(true)}
                        className="inline-flex h-8 items-center rounded-md border border-input bg-card px-3 text-sm font-medium text-destructive transition-colors hover:bg-red-50 cursor-pointer"
                    >
                        Xóa
                    </button>
                </div>
            </div>

            {/* Delete Confirmation Dialog */}
            {showDeleteConfirm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
                    <div className="mx-4 w-full max-w-md rounded-lg border border-border bg-card p-5 shadow-xl">
                        <h3 className="text-lg font-semibold text-foreground">Xác nhận xóa phòng</h3>
                        <p className="mt-1.5 text-sm text-muted-foreground">
                            Bạn có chắc muốn xóa phòng <strong className="font-medium text-foreground">"{roomPost?.title}"</strong>?
                            Hành động này không thể hoàn tác.
                        </p>
                        <div className="mt-4 flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setShowDeleteConfirm(false)}
                                disabled={isDeleting}
                                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-60 cursor-pointer"
                            >
                                Hủy
                            </button>
                            <button
                                type="button"
                                onClick={async () => {
                                    setIsDeleting(true);
                                    const success = await deleteRoomPost(roomPostId);
                                    setIsDeleting(false);
                                    if (success) {
                                        navigate(`/rental-management/rentals/${rentalId}/room-posts`);
                                    } else {
                                        showToast('Xóa phòng thất bại', 'error');
                                        setShowDeleteConfirm(false);
                                    }
                                }}
                                disabled={isDeleting}
                                className="inline-flex h-8 items-center rounded-md bg-destructive px-3 text-sm font-medium text-destructive-foreground transition-colors hover:bg-red-800 disabled:opacity-60 cursor-pointer"
                            >
                                {isDeleting ? 'Đang xóa...' : 'Xóa'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <article className="overflow-hidden rounded-lg border border-border bg-card">
                {/* Main Image */}
                <img
                    src={
                        imageArray[selectedImageIndex] ??
                        '/placeholder-room.svg'
                    }
                    alt={roomPost.title}
                    crossOrigin="anonymous"
                    className="h-64 w-full object-cover sm:h-80"
                />

                {/* Image Gallery Thumbnails */}
                {imageArray.length > 1 && (
                    <div className="border-t border-border px-4 py-2.5">
                        <div className="flex gap-2 overflow-x-auto">
                            {imageArray.map((image, index) => (
                                <button
                                    key={index}
                                    onClick={() => setSelectedImageIndex(index)}
                                    className={`h-16 w-16 shrink-0 overflow-hidden rounded-md border-2 transition-colors cursor-pointer ${selectedImageIndex === index
                                        ? 'border-primary'
                                        : 'border-transparent hover:border-input'
                                        }`}
                                >
                                    <img
                                        src={image}
                                        alt={`Thumbnail ${index + 1}`}
                                        crossOrigin="anonymous"
                                        className="h-full w-full object-cover"
                                    />
                                </button>
                            ))}
                        </div>
                        <p className="mt-1.5 text-xs tabular-nums text-muted-foreground">
                            {selectedImageIndex + 1} / {imageArray.length}
                        </p>
                    </div>
                )}

                <div className="space-y-4 p-5">
                    <header>
                        <div className="flex flex-wrap items-center gap-2.5">
                            <h2 className="text-lg font-semibold text-foreground">{roomPost.title}</h2>
                            <RoomStatusBadge status={roomPost.status} />
                        </div>
                    </header>

                    {roomPost.description ? (
                        <section>
                            <h3 className="mb-1 text-sm font-semibold text-foreground">Mô tả phòng</h3>
                            <p className="whitespace-pre-line text-sm text-foreground">
                                {roomPost.description}
                            </p>
                        </section>
                    ) : null}

                    {/* Tabs Navigation */}
                    <div className="border-b border-border">
                        <div className="flex gap-6.5">
                            <button
                                onClick={() => setCurrentTab('details')}
                                className={`-mb-px border-b-2 px-1 pb-2.5 text-sm transition-colors cursor-pointer ${currentTab === 'details'
                                    ? 'border-primary font-medium text-foreground'
                                    : 'border-transparent text-muted-foreground hover:text-foreground'
                                    }`}
                            >
                                Chi tiết phòng
                            </button>
                            <button
                                onClick={() => setCurrentTab('preorders')}
                                className={`-mb-px border-b-2 px-1 pb-2.5 text-sm transition-colors cursor-pointer ${currentTab === 'preorders'
                                    ? 'border-primary font-medium text-foreground'
                                    : 'border-transparent text-muted-foreground hover:text-foreground'
                                    }`}
                            >
                                Đơn đặt cọc ({preorders.length})
                            </button>
                        </div>
                    </div>

                    {/* Details Tab */}
                    {currentTab === 'details' && (
                        <section>
                            <h3 className="sr-only">Room Post Information</h3>
                            <dl className="grid gap-x-6.5 gap-y-2.5 text-sm sm:grid-cols-2">
                                <div className="border-b border-border pb-2.5">
                                    <dt className="text-xs text-muted-foreground">Mã phòng</dt>
                                    <dd className="font-mono text-xs text-foreground">{roomPost.room_post_id}</dd>
                                </div>
                                <div className="border-b border-border pb-2.5">
                                    <dt className="text-xs text-muted-foreground">Trạng thái hiện tại</dt>
                                    <dd className="pt-0.5">
                                        <RoomStatusBadge status={roomPost.status} />
                                    </dd>
                                </div>
                                <div className="border-b border-border pb-2.5">
                                    <dt className="text-xs text-muted-foreground">Giá thuê</dt>
                                    <dd className="font-semibold tabular-nums text-price">
                                        {formatCurrency(roomPost.price)}
                                    </dd>
                                </div>
                                <div className="border-b border-border pb-2.5">
                                    <dt className="text-xs text-muted-foreground">Diện tích</dt>
                                    <dd className="tabular-nums text-foreground">{roomPost.area} m²</dd>
                                </div>
                                <div className="border-b border-border pb-2.5">
                                    <dt className="text-xs text-muted-foreground">Số người ở tối đa</dt>
                                    <dd className="tabular-nums text-foreground">{roomPost.max_occupants} người</dd>
                                </div>
                                <div className="border-b border-border pb-2.5">
                                    <dt className="text-xs text-muted-foreground">Số lượng ảnh</dt>
                                    <dd className="tabular-nums text-foreground">{imageArray.length} ảnh</dd>
                                </div>
                                {roomPost.amenities && roomPost.amenities.length > 0 && (
                                    <div className="sm:col-span-2 border-b border-border pb-2.5">
                                        <dt className="text-xs text-muted-foreground">Tiện ích</dt>
                                        <dd className="mt-1 flex flex-wrap gap-1.5">
                                            {roomPost.amenities.map((amenity) => (
                                                <span
                                                    key={amenity.id}
                                                    className="rounded-full bg-muted px-2 py-0.5 text-xs text-foreground"
                                                >
                                                    {amenity.name}
                                                </span>
                                            ))}
                                        </dd>
                                    </div>
                                )}
                                <div className="border-b border-border pb-2.5">
                                    <dt className="text-xs text-muted-foreground">Ngày tạo</dt>
                                    <dd className="tabular-nums text-foreground">
                                        {formatDateTime(roomPost.created_at)}
                                    </dd>
                                </div>
                            </dl>
                        </section>
                    )}

                    {/* Preorders Tab */}
                    {currentTab === 'preorders' && (
                        <section>
                            {isLoadingPreorders ? (
                                <div className="py-6.5 text-center text-sm text-muted-foreground">
                                    <p>Đang tải dữ liệu...</p>
                                </div>
                            ) : preorders.length === 0 ? (
                                <div className="py-6.5 text-center text-sm text-muted-foreground">
                                    <p>Chưa có đơn đặt cọc nào cho phòng này</p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    <h4 className="text-sm font-semibold text-foreground">Danh sách đơn đặt cọc ({preorders.length})</h4>
                                    <div className="divide-y divide-border rounded-md border border-border">
                                        {preorders.map((preorder) => (
                                            <div key={preorder.id} className="flex gap-4 p-4">
                                                <div className="flex-1">
                                                    <h5 className="text-sm font-medium text-foreground">{preorder.user.fullName}</h5>
                                                    <p className="text-sm text-muted-foreground">{preorder.user.email}</p>
                                                    {preorder.user.phone && <p className="text-sm text-muted-foreground">{preorder.user.phone}</p>}
                                                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                                                        <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium tabular-nums text-foreground">
                                                            Tiền cọc: {formatCurrency(preorder.depositAmount)}
                                                        </span>
                                                        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${preorder.paymentStatus === 'PAID'
                                                            ? 'bg-emerald-50 text-emerald-800'
                                                            : 'bg-amber-50 text-amber-800'
                                                            }`}>
                                                            {preorder.paymentStatus === 'PAID' ? 'Đã thanh toán cọc' : 'Chưa thanh toán'}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </section>
                    )}
                </div>
            </article>
        </section>
    );
}
