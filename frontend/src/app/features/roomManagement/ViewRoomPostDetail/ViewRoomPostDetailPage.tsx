import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import type { RoomStatus } from '@/lib/models/room.model';
import { getManagedRentalById } from '@/app/features/rentalManagement/shared/rental-storage';
import { getRoomPostById, deleteRoomPost, getRoomTenants, type RoomTenant, type RoomPreorder } from '../shared/room-post-storage';
import { CreateContractModal } from '../CreateContractModal';
import {
    ROOM_POST_STATUS_OPTIONS,
    type ManagedRoomPostItem,
} from '../shared/types';

const roomStatusClassName: Record<RoomStatus, string> = {
    PENDING: 'bg-amber-50 text-amber-800',
    AVAILABLE: 'bg-emerald-50 text-emerald-800',
    RENTED: 'bg-muted text-muted-foreground',
    MAINTENANCE: 'bg-orange-50 text-orange-800',
};

const EMPTY_TENANT_DATA: { rentals: RoomTenant[]; preorders: RoomPreorder[] } = {
    rentals: [],
    preorders: [],
};
const ROOM_POST_DETAIL_CACHE_PREFIX = 'RentMate:room-post-detail:v1:';

function formatCurrency(value: number) {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);
}

function formatDateTime(dateString: string) {
    return new Date(dateString).toLocaleString('en-GB', {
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

export function ViewRoomPostDetailPage() {
    const navigate = useNavigate();
    const { rentalId = '', roomPostId = '' } = useParams();
    const [rentalTitle, setRentalTitle] = useState('');
    const [roomPost, setRoomPost] = useState<ManagedRoomPostItem | null>(null);
    const [isLoading, setIsLoading] = useState(!!(rentalId && roomPostId));
    const [selectedImageIndex, setSelectedImageIndex] = useState(0);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [currentTab, setCurrentTab] = useState<'details' | 'tenants'>('details');
    const [showCreateContract, setShowCreateContract] = useState(false);
    const [tenantData, setTenantData] = useState<{ rentals: RoomTenant[]; preorders: RoomPreorder[] }>(EMPTY_TENANT_DATA);
    const [isLoadingTenants, setIsLoadingTenants] = useState(false);
    const [hasLoadedTenants, setHasLoadedTenants] = useState(false);
    const detailCacheKey = `${ROOM_POST_DETAIL_CACHE_PREFIX}${roomPostId}`;

    const loadTenants = useCallback(async () => {
        if (!roomPostId) return null;
        if (hasLoadedTenants || isLoadingTenants) return tenantData;

        setIsLoadingTenants(true);
        try {
            const data = await getRoomTenants(roomPostId);
            setTenantData(data);
            setHasLoadedTenants(true);
            return data;
        } finally {
            setIsLoadingTenants(false);
        }
    }, [hasLoadedTenants, isLoadingTenants, roomPostId, tenantData]);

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
            setTenantData(EMPTY_TENANT_DATA);
            setHasLoadedTenants(false);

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

    // Load tenants when tab changes to 'tenants'
    useEffect(() => {
        if (currentTab === 'tenants' && roomPostId && !hasLoadedTenants) {
            void loadTenants();
        }
    }, [currentTab, roomPostId, hasLoadedTenants, loadTenants]);

    const rentalLabel = useMemo(() => rentalTitle || rentalId, [rentalId, rentalTitle]);
    const activeTenantCount = tenantData.rentals.length;
    const maxOccupants = Math.max(1, Number(roomPost?.max_occupants || 1));
    const isRoomAtCapacity = hasLoadedTenants && activeTenantCount >= maxOccupants;

    const refetchRoomAndTenants = useCallback(async () => {
        if (!rentalId || !roomPostId) return;
        const [post, tenants] = await Promise.all([
            getRoomPostById(rentalId, roomPostId),
            getRoomTenants(roomPostId),
        ]);
        setRoomPost(post);
        setTenantData(tenants);
        setHasLoadedTenants(true);

        void getManagedRentalById(rentalId)
            .then((rental) => {
                setRentalTitle(rental?.title ?? '');
            })
            .catch(() => {
                // Ignore title lookup failures because room detail data is already available.
            });
    }, [rentalId, roomPostId]);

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
            <section className="mx-auto w-full max-w-5xl rounded-lg border border-border bg-card p-5">
                <p className="text-sm text-muted-foreground">Loading room post detail...</p>
            </section>
        );
    }

    if (!roomPost || !rentalId) {
        return (
            <section className="mx-auto w-full max-w-5xl rounded-lg border border-dashed border-border bg-card p-6.5 text-center">
                <h1 className="text-lg font-semibold text-foreground">Room post not found</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    The room post does not exist in this rental.
                </p>
                <button
                    type="button"
                    onClick={() => navigate('/rental-management/rentals')}
                    className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                    Back to rental list
                </button>
            </section>
        );
    }

    return (
        <section className="mx-auto w-full max-w-5xl space-y-4">
            {/* Page header */}
            <div>
                <h1 className="text-2xl font-semibold text-foreground">Chi tiết phòng</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    {rentalLabel}
                    {roomPost?.title ? ` › ${roomPost.title}` : ''}
                </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5">
                <button
                    type="button"
                    onClick={() => navigate(`/rental-management/rentals/${rentalId}/room-posts`)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Quay lại danh sách phòng
                </button>
                <div className="flex gap-2">
                    {(roomPost.status === 'AVAILABLE' || roomPost.status === 'RENTED') && (
                        <button
                            type="button"
                            onClick={async () => {
                                let latestTenantCount = activeTenantCount;
                                if (!hasLoadedTenants) {
                                    const latestData = await loadTenants();
                                    latestTenantCount = latestData?.rentals.length ?? 0;
                                }

                                if (latestTenantCount < maxOccupants) {
                                    setShowCreateContract(true);
                                }
                            }}
                            disabled={isLoadingTenants || isRoomAtCapacity}
                            className="inline-flex h-8 items-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground"
                        >
                            {isLoadingTenants
                                ? 'Đang kiểm tra chỗ trống...'
                                : isRoomAtCapacity
                                    ? `Đã đủ người (${activeTenantCount}/${maxOccupants})`
                                    : 'Thêm người ở'}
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
                            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                        >
                            Sửa
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={() => setShowDeleteConfirm(true)}
                        className="inline-flex h-8 items-center rounded-md border border-input bg-card px-3 text-sm font-medium text-destructive transition-colors hover:bg-red-50"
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
                                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-60"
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
                                        alert('Xóa phòng thất bại');
                                        setShowDeleteConfirm(false);
                                    }
                                }}
                                disabled={isDeleting}
                                className="inline-flex h-8 items-center rounded-md bg-destructive px-3 text-sm font-medium text-destructive-foreground transition-colors hover:bg-red-800 disabled:opacity-60"
                            >
                                {isDeleting ? 'Đang xóa...' : 'Xóa'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {showCreateContract && (
                <CreateContractModal
                    isOpen={showCreateContract}
                    onClose={() => setShowCreateContract(false)}
                    roomId={roomPostId}
                    roomTitle={roomPost.title || roomPost.room_post_id}
                    listedPrice={roomPost.price}
                    onSuccess={refetchRoomAndTenants}
                />
            )}

            <article className="overflow-hidden rounded-lg border border-border bg-card">
                {/* Main Image */}
                <img
                    src={
                        imageArray[selectedImageIndex] ??
                        'https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=1200&q=80'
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
                                    className={`h-16 w-16 shrink-0 overflow-hidden rounded-md border-2 transition-colors ${selectedImageIndex === index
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
                            <span
                                className={`rounded-full px-2 py-0.5 text-xs font-medium ${roomStatusClassName[roomPost.status]}`}
                            >
                                {getStatusLabel(roomPost.status)}
                            </span>
                        </div>
                    </header>

                    {roomPost.description ? (
                        <section>
                            <h3 className="mb-1 text-sm font-semibold text-foreground">Description</h3>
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
                                className={`-mb-px border-b-2 px-1 pb-2.5 text-sm transition-colors ${currentTab === 'details'
                                    ? 'border-primary font-medium text-foreground'
                                    : 'border-transparent text-muted-foreground hover:text-foreground'
                                    }`}
                            >
                                Chi tiết phòng
                            </button>
                            <button
                                onClick={() => setCurrentTab('tenants')}
                                className={`-mb-px border-b-2 px-1 pb-2.5 text-sm transition-colors ${currentTab === 'tenants'
                                    ? 'border-primary font-medium text-foreground'
                                    : 'border-transparent text-muted-foreground hover:text-foreground'
                                    }`}
                            >
                                Người thuê ({activeTenantCount})
                            </button>
                        </div>
                    </div>

                    {/* Details Tab */}
                    {currentTab === 'details' && (
                        <section>
                            <h3 className="sr-only">Room Post Information</h3>
                            <dl className="grid gap-x-6.5 gap-y-2.5 text-sm sm:grid-cols-2">
                                <div className="border-b border-border pb-2.5">
                                    <dt className="text-xs text-muted-foreground">Room post ID</dt>
                                    <dd className="font-mono text-xs text-foreground">{roomPost.room_post_id}</dd>
                                </div>
                                <div className="border-b border-border pb-2.5">
                                    <dt className="text-xs text-muted-foreground">Rental ID</dt>
                                    <dd className="font-mono text-xs text-foreground">{roomPost.rental_id}</dd>
                                </div>
                                <div className="border-b border-border pb-2.5">
                                    <dt className="text-xs text-muted-foreground">Price</dt>
                                    <dd className="font-semibold tabular-nums text-price">
                                        {formatCurrency(roomPost.price)}
                                    </dd>
                                </div>
                                <div className="border-b border-border pb-2.5">
                                    <dt className="text-xs text-muted-foreground">Area</dt>
                                    <dd className="tabular-nums text-foreground">{roomPost.area} m²</dd>
                                </div>
                                <div className="border-b border-border pb-2.5">
                                    <dt className="text-xs text-muted-foreground">Max occupants</dt>
                                    <dd className="tabular-nums text-foreground">{roomPost.max_occupants}</dd>
                                </div>
                                <div className="border-b border-border pb-2.5">
                                    <dt className="text-xs text-muted-foreground">Images</dt>
                                    <dd className="tabular-nums text-foreground">{imageArray.length} photo(s)</dd>
                                </div>
                                {roomPost.amenities && roomPost.amenities.length > 0 && (
                                    <div className="sm:col-span-2 border-b border-border pb-2.5">
                                        <dt className="text-xs text-muted-foreground">Amenities</dt>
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
                                    <dt className="text-xs text-muted-foreground">Created at</dt>
                                    <dd className="tabular-nums text-foreground">
                                        {formatDateTime(roomPost.created_at)}
                                    </dd>
                                </div>
                            </dl>
                        </section>
                    )}

                    {/* Tenants Tab */}
                    {currentTab === 'tenants' && (
                        <section>
                            {isLoadingTenants ? (
                                <div className="py-6.5 text-center text-sm text-muted-foreground">
                                    <p>Đang tải dữ liệu...</p>
                                </div>
                            ) : tenantData.rentals.length === 0 && tenantData.preorders.length === 0 ? (
                                <div className="py-6.5 text-center text-sm text-muted-foreground">
                                    <p>Chưa có ai thuê phòng này</p>
                                </div>
                            ) : (
                                <div className="space-y-6.5">
                                    {/* Current Rentals */}
                                    {tenantData.rentals.length > 0 && (
                                        <div>
                                            <h4 className="mb-2.5 text-sm font-semibold text-foreground">Người đang/đã thuê ({tenantData.rentals.length})</h4>
                                            <div className="divide-y divide-border rounded-md border border-border">
                                                {tenantData.rentals.map((rental) => (
                                                    <div key={rental.id} className="flex gap-4 p-4">
                                                        <div className="flex-1">
                                                            <h5 className="text-sm font-medium text-foreground">{rental.tenant.fullName}</h5>
                                                            <p className="text-sm text-muted-foreground">{rental.tenant.email}</p>
                                                            <p className="text-sm text-muted-foreground">{rental.tenant.phone}</p>
                                                            <div className="mt-1 flex gap-4 text-sm tabular-nums text-muted-foreground">
                                                                <span>Từ: {new Date(rental.startDate).toLocaleDateString('vi-VN')}</span>
                                                                <span>Đến: {rental.endDate ? new Date(rental.endDate).toLocaleDateString('vi-VN') : 'Chưa xác định'}</span>
                                                            </div>
                                                            <div className="mt-1.5 flex flex-wrap gap-2">
                                                                <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium tabular-nums text-foreground">
                                                                    Giá: {formatCurrency(rental.actualPrice)}
                                                                </span>
                                                                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${rental.status === 'ACTIVE'
                                                                    ? 'bg-emerald-50 text-emerald-800'
                                                                    : 'bg-muted text-muted-foreground'
                                                                    }`}>
                                                                    {rental.status === 'ACTIVE' ? 'Đang thuê' : 'Đã kết thúc'}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Pending Preorders */}
                                    {tenantData.preorders.length > 0 && (
                                        <div>
                                            <h4 className="mb-2.5 text-sm font-semibold text-foreground">Đơn đặt cọc ({tenantData.preorders.length})</h4>
                                            <div className="divide-y divide-border rounded-md border border-border">
                                                {tenantData.preorders.map((preorder) => (
                                                    <div key={preorder.id} className="flex gap-4 p-4">
                                                        <div className="flex-1">
                                                            <h5 className="text-sm font-medium text-foreground">{preorder.user.fullName}</h5>
                                                            <p className="text-sm text-muted-foreground">{preorder.user.email}</p>
                                                            <p className="text-sm text-muted-foreground">{preorder.user.phone}</p>
                                                            <div className="mt-1.5 flex flex-wrap gap-2">
                                                                <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium tabular-nums text-foreground">
                                                                    Cọc: {formatCurrency(preorder.depositAmount)}
                                                                </span>
                                                                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${preorder.paymentStatus === 'PAID'
                                                                    ? 'bg-emerald-50 text-emerald-800'
                                                                    : 'bg-amber-50 text-amber-800'
                                                                    }`}>
                                                                    {preorder.paymentStatus === 'PAID' ? 'Đã thanh toán' : 'Chưa thanh toán'}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </section>
                    )}
                </div>
            </article>
        </section>
    );
}
