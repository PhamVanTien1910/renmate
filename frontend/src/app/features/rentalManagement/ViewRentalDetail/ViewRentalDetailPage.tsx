import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import { getRentalByIdRequest, deleteRentalRequest, getRejectionInfoRequest } from '@/lib/api';
import { getSupabasePublicUrl, filterOutDocuments } from '@/lib/supabase-urls';
import { RENTAL_STATUS_OPTIONS } from '../shared/types';
import { LandlordDocumentsViewer } from '../EditRental/components/LandlordDocumentsViewer';

const RENTAL_DETAIL_CACHE_PREFIX = 'RentMate:rental-detail:v1:';

function formatDateTime(dateString: string) {
    return new Date(dateString).toLocaleString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function getStatusLabel(status: string) {
    return RENTAL_STATUS_OPTIONS.find((option) => option.value === status)?.label ?? status;
}

interface RentalDetail {
    id: string;
    title: string;
    description: string | null;
    status: string;
    createdAt: string;
    owner: { id: string; fullName: string; avatarUrl: string | null; email: string; phone: string | null } | null;
    location: { id: string; address: string; district: string | null; city: string | null } | null;
    rooms: Array<Record<string, unknown>>;
    images: string[];
}

interface RejectionInfo {
    hasRejection: boolean;
    reason?: string | null;
    moderatorName?: string | null;
    rejectedAt?: string;
}

export function ViewRentalDetailPage() {
    const navigate = useNavigate();
    const { rentalId = '' } = useParams();
    const [isLoading, setIsLoading] = useState(true);
    const [rental, setRental] = useState<RentalDetail | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [rejectionInfo, setRejectionInfo] = useState<RejectionInfo | null>(null);
    const detailCacheKey = `${RENTAL_DETAIL_CACHE_PREFIX}${rentalId}`;

    useEffect(() => {
        let active = true;
        let hasCache = false;

        try {
            const cachedRaw = sessionStorage.getItem(detailCacheKey);
            if (cachedRaw) {
                const cached = JSON.parse(cachedRaw) as { rental?: RentalDetail };
                if (cached?.rental) {
                    setRental(cached.rental);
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
                setLoadError(null);
            }
            try {
                const result = await getRentalByIdRequest(rentalId);
                if (!active) return;
                setRental(result.data);
                setRejectionInfo(null);
                sessionStorage.setItem(detailCacheKey, JSON.stringify({ rental: result.data, updatedAt: Date.now() }));

                // Nếu bài đăng bị từ chối (HIDDEN), lấy thông tin từ chối
                if (result.data.status === 'HIDDEN') {
                    void getRejectionInfoRequest('RENTAL', rentalId)
                        .then((rejInfo) => {
                            if (active && rejInfo.data?.hasRejection) {
                                setRejectionInfo(rejInfo.data);
                            }
                        })
                        .catch(() => {
                            // Không bắt buộc — nếu fail thì không hiển thị lý do.
                        });
                }
            } catch (err) {
                if (!active) return;
                if (!hasCache) {
                    setLoadError(err instanceof Error ? err.message : 'Lỗi khi tải dữ liệu');
                }
            } finally {
                if (active && !hasCache) setIsLoading(false);
            }
        };

        if (!rentalId) {
            setRental(null);
            setIsLoading(false);
            return;
        }

        void load();
        return () => {
            active = false;
        };
    }, [detailCacheKey, rentalId]);

    if (isLoading) {
        return (
            <section className="mx-auto w-full max-w-5xl rounded-lg border border-border bg-card p-5">
                <p className="text-sm text-muted-foreground">Đang tải chi tiết bài đăng...</p>
            </section>
        );
    }

    if (loadError) {
        return (
            <section className="mx-auto w-full max-w-5xl rounded-lg border border-border bg-card p-6.5 text-center text-sm">
                <p className="font-medium text-red-800">Lỗi khi tải chi tiết</p>
                <p className="mt-1 text-muted-foreground">{loadError}</p>
                <button
                    type="button"
                    onClick={() => navigate('/rental-management/rentals')}
                    className="mt-4 inline-flex h-8 items-center rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                    Quay lại danh sách
                </button>
            </section>
        );
    }

    if (!rental) {
        return (
            <section className="mx-auto w-full max-w-5xl rounded-lg border border-dashed border-border bg-card p-6.5 text-center">
                <h1 className="text-lg font-semibold text-foreground">Không tìm thấy bài đăng</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    Bài đăng này có thể đã bị xóa hoặc không tồn tại.
                </p>
                <button
                    type="button"
                    onClick={() => navigate('/rental-management/rentals')}
                    className="mt-4 inline-flex h-8 items-center rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                    Quay lại danh sách
                </button>
            </section>
        );
    }

    return (
        <section className="mx-auto w-full max-w-5xl space-y-4">
            {/* Page header */}
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                <h1 className="text-2xl font-semibold text-foreground">Chi tiết bài đăng</h1>
                {rental?.title && (
                    <p className="mt-1 text-sm text-muted-foreground">{rental.title}</p>
                )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                <button
                    type="button"
                    onClick={() => navigate('/rental-management/rentals')}
                    className="inline-flex h-8 items-center gap-1.5 rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Quay lại
                </button>
                    {rental.status === 'PENDING' ? (
                        <span className="inline-flex h-8 cursor-not-allowed items-center rounded-full bg-amber-50 px-3 text-xs font-medium text-amber-800">
                            Đang chờ duyệt
                        </span>
                    ) : (
                        <button
                            type="button"
                            onClick={() => navigate(`/rental-management/rentals/${rentalId}/edit`)}
                            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                        >
                            <Pencil className="h-4 w-4" />
                            Sửa
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={() => setShowDeleteConfirm(true)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-md border border-input bg-card px-3 text-sm font-medium text-destructive transition-colors hover:bg-red-50"
                    >
                        <Trash2 className="h-4 w-4" />
                        Xóa
                    </button>
                </div>
            </div>

            {/* Rejection Banner */}
            {rental.status === 'HIDDEN' && rejectionInfo?.hasRejection && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-4">
                    <div>
                        <div>
                            <h3 className="text-sm font-semibold text-red-800">Bài đăng bị từ chối bởi Moderator</h3>
                            {rejectionInfo.reason && (
                                <p className="mt-1 text-sm text-red-800">
                                    <span className="font-medium">Lý do:</span> {rejectionInfo.reason}
                                </p>
                            )}
                            {rejectionInfo.rejectedAt && (
                                <p className="mt-1 text-xs text-red-800">
                                    Từ chối lúc: {formatDateTime(rejectionInfo.rejectedAt)}
                                    {rejectionInfo.moderatorName && ` bởi ${rejectionInfo.moderatorName}`}
                                </p>
                            )}
                            <p className="mt-1.5 text-sm text-red-800">
                                Vui lòng chỉnh sửa bài đăng và gửi lại để duyệt.
                            </p>
                            <button
                                type="button"
                                onClick={() => navigate(`/rental-management/rentals/${rentalId}/edit`)}
                                className="mt-2.5 inline-flex h-8 items-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover"
                            >
                                Chỉnh sửa & Gửi lại
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Dialog */}
            {showDeleteConfirm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
                    <div className="mx-4 w-full max-w-md rounded-lg border border-border bg-card p-5 shadow-xl">
                        <h3 className="text-lg font-semibold text-foreground">Xác nhận xóa</h3>
                        <p className="mt-1.5 text-sm text-muted-foreground">
                            Bạn có chắc muốn xóa bài đăng <strong className="font-medium text-foreground">"{rental?.title}"</strong>?
                            Hành động này không thể hoàn tác.
                        </p>
                        <div className="mt-4 flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setShowDeleteConfirm(false)}
                                disabled={isDeleting}
                                className="inline-flex h-8 items-center rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed"
                            >
                                Hủy
                            </button>
                            <button
                                type="button"
                                onClick={async () => {
                                    setIsDeleting(true);
                                    try {
                                        await deleteRentalRequest(rentalId);
                                        navigate('/rental-management/rentals');
                                    } catch (err) {
                                        alert(err instanceof Error ? err.message : 'Xóa thất bại');
                                    } finally {
                                        setIsDeleting(false);
                                        setShowDeleteConfirm(false);
                                    }
                                }}
                                disabled={isDeleting}
                                className="inline-flex h-8 items-center rounded-md bg-destructive px-3 text-sm font-medium text-destructive-foreground transition-colors hover:bg-red-800 disabled:cursor-not-allowed"
                            >
                                {isDeleting ? 'Đang xóa...' : 'Xóa'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <article className="overflow-hidden rounded-lg border border-border bg-card">
                <div className="p-5">
                    <h2 className="mb-4 text-lg font-semibold text-foreground">Thông tin chi tiết nhà cho thuê</h2>

                    <div className="grid gap-4 md:grid-cols-2">
                        {/* Tiêu đề */}
                        <div className="md:col-span-2">
                            <label className="mb-1.5 block text-sm text-muted-foreground">Tiêu đề *</label>
                            <input
                                value={rental.title || ''}
                                disabled
                                className="w-full rounded-md border border-border bg-muted px-2.5 py-1.5 text-sm text-foreground pointer-events-none"
                            />
                        </div>

                        {/* Phân loại & Trạng thái */}
                        <div>
                            <label className="mb-1.5 block text-sm text-muted-foreground">Loại bất động sản</label>
                            <select
                                value="boarding_house"
                                disabled
                                className="w-full rounded-md border border-border bg-muted px-2.5 py-1.5 text-sm text-foreground pointer-events-none"
                            >
                                <option value="boarding_house">Boarding house</option>
                            </select>
                        </div>

                        <div>
                            <label className="mb-1.5 block text-sm text-muted-foreground">Trạng thái duyệt</label>
                            <div className="flex h-8 items-center rounded-md border border-border bg-muted px-2.5 text-sm text-foreground">
                                <span className={`mr-2 h-2 w-2 rounded-full ${rental.status === 'AVAILABLE' ? 'bg-emerald-600' : rental.status === 'PENDING' ? 'bg-amber-500' : 'bg-red-600'}`}></span>
                                {getStatusLabel(rental.status)}
                            </div>
                        </div>

                        {/* Vị trí */}
                        <div>
                            <label className="mb-1.5 block text-sm text-muted-foreground">Tỉnh / Thành phố *</label>
                            <input
                                value={rental.location?.city || 'Thành phố Hà Nội'}
                                disabled
                                className="w-full rounded-md border border-border bg-muted px-2.5 py-1.5 text-sm text-foreground pointer-events-none"
                            />
                        </div>

                        <div>
                            <label className="mb-1.5 block text-sm text-muted-foreground">Phường / Xã *</label>
                            <input
                                value={rental.location?.district || ''}
                                disabled
                                className="w-full rounded-md border border-border bg-muted px-2.5 py-1.5 text-sm text-foreground pointer-events-none"
                            />
                        </div>

                        <div className="md:col-span-2">
                            <label className="mb-1.5 block text-sm text-muted-foreground">Địa chỉ chi tiết (đường, số nhà) *</label>
                            <input
                                value={rental.location?.address || ''}
                                disabled
                                className="w-full rounded-md border border-border bg-muted px-2.5 py-1.5 text-sm text-foreground pointer-events-none"
                            />
                        </div>

                        {/* Thông tin phòng */}
                        <div>
                            <label className="mb-1.5 block text-sm text-muted-foreground">Số phòng trống *</label>
                            <input
                                value={rental.rooms?.length?.toString() || '1'}
                                disabled
                                className="w-full rounded-md border border-border bg-muted px-2.5 py-1.5 text-sm text-foreground pointer-events-none"
                            />
                        </div>

                        {/* Thông tin metadata cho View Only */}
                        <div>
                            <label className="mb-1.5 block text-sm text-muted-foreground">Mã bài đăng hệ thống</label>
                            <input
                                value={rental.id}
                                disabled
                                className="w-full rounded-md border border-border bg-muted px-2.5 py-1.5 font-mono text-xs text-muted-foreground pointer-events-none"
                            />
                        </div>

                        {/* Ảnh bài đăng */}
                        <div className="md:col-span-2">
                            <label className="mb-1.5 block text-sm text-muted-foreground">Ảnh bài đăng</label>
                            <div className="rounded-md border border-border bg-muted p-2.5">
                                {(() => {
                                    const filteredImages = filterOutDocuments(rental.images || []);
                                    if (filteredImages.length === 0) {
                                        return (
                                            <div className="flex h-24 items-center justify-center rounded-md border border-dashed border-border bg-card">
                                                <span className="text-sm text-muted-foreground">Không có ảnh tải lên</span>
                                            </div>
                                        );
                                    }
                                    return (
                                        <div className="flex flex-wrap gap-2.5">
                                            {filteredImages.map((url, idx) => (
                                                <a key={idx} href={getSupabasePublicUrl(url)} target="_blank" rel="noreferrer" className="relative block h-24 w-24 overflow-hidden rounded-md border border-border transition-colors hover:border-muted-foreground">
                                                    <img src={getSupabasePublicUrl(url)} alt="room" crossOrigin="anonymous" className="h-full w-full object-cover" />
                                                </a>
                                            ))}
                                            <div className="flex h-24 w-24 flex-col items-center justify-center rounded-md border border-dashed border-border bg-card">
                                                <span className="text-xs tabular-nums text-muted-foreground">{filteredImages.length}/10 ảnh</span>
                                            </div>
                                        </div>
                                    );
                                })()}
                            </div>
                        </div>

                        {/* Phần Giấy tờ */}
                        <div className="md:col-span-2">
                            <LandlordDocumentsViewer rentalId={rental.id} />
                        </div>

                        {/* Mô tả */}
                        <div className="md:col-span-2">
                            <label className="mb-1.5 block text-sm text-muted-foreground">Tóm tắt</label>
                            <textarea
                                value=""
                                disabled
                                placeholder="Chưa có tóm tắt ngắn..."
                                className="w-full rounded-md border border-border bg-muted px-2.5 py-1.5 text-sm text-foreground pointer-events-none resize-none h-20"
                            />
                        </div>

                        <div className="md:col-span-2">
                            <label className="mb-1.5 block text-sm text-muted-foreground">Mô tả chi tiết</label>
                            <textarea
                                value={rental.description || ''}
                                disabled
                                placeholder="Chưa có mô tả chi tiết..."
                                className="w-full rounded-md border border-border bg-muted px-2.5 py-1.5 text-sm text-foreground pointer-events-none resize-none h-40"
                            />
                        </div>

                    </div>
                </div>
            </article>
        </section>
    );
}
