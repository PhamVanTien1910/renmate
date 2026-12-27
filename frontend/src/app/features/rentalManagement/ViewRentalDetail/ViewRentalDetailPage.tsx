import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import { getRentalByIdRequest, deleteRentalRequest, getRejectionInfoRequest } from '@/lib/api';
import { getMediaPublicUrl, filterOutDocuments } from '@/lib/media-urls';
import { getRentalStatusOptions } from '../shared/types';
import { LandlordDocumentsViewer } from '../EditRental/components/LandlordDocumentsViewer';
import { Select } from '@/app/components/Select';

const RENTAL_DETAIL_CACHE_PREFIX = 'RentMate:rental-detail:v1:';

function formatDateTime(dateString: string, locale: string) {
    return new Date(dateString).toLocaleString(locale, {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function getStatusLabel(status: string, t: TFunction) {
    return getRentalStatusOptions(t).find((option) => option.value === status)?.label ?? status;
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
    const { t, i18n } = useTranslation();
    const dateLocale = i18n.language === 'en' ? 'en-US' : 'vi-VN';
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
                    setLoadError(err instanceof Error ? err.message : t('ll.rentalDetail.loadError'));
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
    }, [detailCacheKey, rentalId, t]);

    if (isLoading) {
        return (
            <section className="w-full rounded-lg border border-border bg-card p-5">
                <p className="text-sm text-muted-foreground">{t('ll.rentalDetail.loading')}</p>
            </section>
        );
    }

    if (loadError) {
        return (
            <section className="w-full rounded-lg border border-border bg-card p-6.5 text-center text-sm">
                <p className="font-medium text-red-800">{t('ll.rentalDetail.errorTitle')}</p>
                <p className="mt-1 text-muted-foreground">{loadError}</p>
                <button
                    type="button"
                    onClick={() => navigate('/rental-management/rentals')}
                    className="mt-4 inline-flex h-8 items-center rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                    {t('ll.rentalDetail.backToList')}
                </button>
            </section>
        );
    }

    if (!rental) {
        return (
            <section className="w-full rounded-lg border border-dashed border-border bg-card p-6.5 text-center">
                <h1 className="text-lg font-semibold text-foreground">{t('ll.rentalDetail.notFoundTitle')}</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    {t('ll.rentalDetail.notFoundDesc')}
                </p>
                <button
                    type="button"
                    onClick={() => navigate('/rental-management/rentals')}
                    className="mt-4 inline-flex h-8 items-center rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                    {t('ll.rentalDetail.backToList')}
                </button>
            </section>
        );
    }

    return (
        <section className="w-full space-y-4">
            {/* Page header */}
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                <h1 className="text-2xl font-semibold text-foreground">{t('ll.rentalDetail.title')}</h1>
                {rental?.title && (
                    <p className="mt-1 text-sm text-muted-foreground">{rental.title}</p>
                )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                <button
                    type="button"
                    onClick={() => navigate('/rental-management/rentals')}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-primary transition-colors hover:text-primary-hover"
                >
                    <ArrowLeft className="h-4 w-4" />
                    {t('ll.shared.common.back')}
                </button>
                    {rental.status === 'PENDING' ? (
                        <span className="inline-flex h-8 cursor-not-allowed items-center rounded-full bg-amber-50 px-3 text-xs font-medium text-amber-800">
                            {t('ll.rentalDetail.pendingBadge')}
                        </span>
                    ) : (
                        <button
                            type="button"
                            onClick={() => navigate(`/rental-management/rentals/${rentalId}/edit`)}
                            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                        >
                            <Pencil className="h-4 w-4" />
                            {t('ll.shared.common.edit')}
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={() => setShowDeleteConfirm(true)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-md border border-input bg-card px-3 text-sm font-medium text-destructive transition-colors hover:bg-red-50"
                    >
                        <Trash2 className="h-4 w-4" />
                        {t('ll.shared.common.delete')}
                    </button>
                </div>
            </div>

            {/* Rejection Banner */}
            {rental.status === 'HIDDEN' && rejectionInfo?.hasRejection && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-4">
                    <div>
                        <div>
                            <h3 className="text-sm font-semibold text-red-800">{t('ll.rentalDetail.rejectedTitle')}</h3>
                            {rejectionInfo.reason && (
                                <p className="mt-1 text-sm text-red-800">
                                    <span className="font-medium">{t('ll.rentalDetail.rejectedReason')}</span> {rejectionInfo.reason}
                                </p>
                            )}
                            {rejectionInfo.rejectedAt && (
                                <p className="mt-1 text-xs text-red-800">
                                    {t('ll.rentalDetail.rejectedAt', { time: formatDateTime(rejectionInfo.rejectedAt, dateLocale) })}
                                    {rejectionInfo.moderatorName && ` ${t('ll.rentalDetail.rejectedBy', { name: rejectionInfo.moderatorName })}`}
                                </p>
                            )}
                            <p className="mt-1.5 text-sm text-red-800">
                                {t('ll.rentalDetail.rejectedHint')}
                            </p>
                            <button
                                type="button"
                                onClick={() => navigate(`/rental-management/rentals/${rentalId}/edit`)}
                                className="mt-2.5 inline-flex h-8 items-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover"
                            >
                                {t('ll.rentalDetail.editAndResubmit')}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Dialog */}
            {showDeleteConfirm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
                    <div className="mx-4 w-full max-w-md rounded-lg border border-border bg-card p-5 shadow-xl">
                        <h3 className="text-lg font-semibold text-foreground">{t('ll.rentalDetail.deleteTitle')}</h3>
                        <p className="mt-1.5 text-sm text-muted-foreground">
                            {t('ll.rentalDetail.deleteConfirmPrefix')} <strong className="font-medium text-foreground">"{rental?.title}"</strong>?{' '}
                            {t('ll.rentalDetail.deleteConfirmSuffix')}
                        </p>
                        <div className="mt-4 flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setShowDeleteConfirm(false)}
                                disabled={isDeleting}
                                className="inline-flex h-8 items-center rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed"
                            >
                                {t('ll.shared.common.cancel')}
                            </button>
                            <button
                                type="button"
                                onClick={async () => {
                                    setIsDeleting(true);
                                    try {
                                        await deleteRentalRequest(rentalId);
                                        navigate('/rental-management/rentals');
                                    } catch (err) {
                                        alert(err instanceof Error ? err.message : t('ll.rentalDetail.deleteFailed'));
                                    } finally {
                                        setIsDeleting(false);
                                        setShowDeleteConfirm(false);
                                    }
                                }}
                                disabled={isDeleting}
                                className="inline-flex h-8 items-center rounded-md bg-destructive px-3 text-sm font-medium text-destructive-foreground transition-colors hover:bg-red-800 disabled:cursor-not-allowed"
                            >
                                {isDeleting ? t('ll.shared.common.deleting') : t('ll.shared.common.delete')}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <article className="overflow-hidden rounded-lg border border-border bg-card">
                <div className="p-5">
                    <h2 className="mb-4 text-lg font-semibold text-foreground">{t('ll.rentalDetail.sectionTitle')}</h2>

                    <div className="grid gap-4 md:grid-cols-2">
                        {/* Tiêu đề */}
                        <div className="md:col-span-2">
                            <label className="mb-1.5 block text-sm text-muted-foreground">{t('ll.rentalDetail.titleLabel')}</label>
                            <input
                                value={rental.title || ''}
                                disabled
                                className="w-full rounded-md border border-border bg-muted px-2.5 py-1.5 text-sm text-foreground pointer-events-none"
                            />
                        </div>

                        {/* Phân loại & Trạng thái */}
                        <div>
                            <label className="mb-1.5 block text-sm text-muted-foreground">{t('ll.rentalDetail.propertyTypeLabel')}</label>
                            <Select
                                value="boarding_house"
                                disabled
                                className="w-full"
                            >
                                <option value="boarding_house">{t('ll.shared.propertyTypes.boarding_house')}</option>
                            </Select>
                        </div>

                        <div>
                            <label className="mb-1.5 block text-sm text-muted-foreground">{t('ll.rentalDetail.approvalStatusLabel')}</label>
                            <div className="flex h-8 items-center rounded-md border border-border bg-muted px-2.5 text-sm text-foreground">
                                <span className={`mr-2 h-2 w-2 rounded-full ${rental.status === 'AVAILABLE' ? 'bg-emerald-600' : rental.status === 'PENDING' ? 'bg-amber-500' : 'bg-red-600'}`}></span>
                                {getStatusLabel(rental.status, t)}
                            </div>
                        </div>

                        {/* Vị trí */}
                        <div>
                            <label className="mb-1.5 block text-sm text-muted-foreground">{t('ll.rentalDetail.cityLabel')}</label>
                            <input
                                value={rental.location?.city || t('ll.rentalDetail.defaultCity')}
                                disabled
                                className="w-full rounded-md border border-border bg-muted px-2.5 py-1.5 text-sm text-foreground pointer-events-none"
                            />
                        </div>

                        <div>
                            <label className="mb-1.5 block text-sm text-muted-foreground">{t('ll.rentalDetail.districtLabel')}</label>
                            <input
                                value={rental.location?.district || ''}
                                disabled
                                className="w-full rounded-md border border-border bg-muted px-2.5 py-1.5 text-sm text-foreground pointer-events-none"
                            />
                        </div>

                        <div className="md:col-span-2">
                            <label className="mb-1.5 block text-sm text-muted-foreground">{t('ll.rentalDetail.addressLabel')}</label>
                            <input
                                value={rental.location?.address || ''}
                                disabled
                                className="w-full rounded-md border border-border bg-muted px-2.5 py-1.5 text-sm text-foreground pointer-events-none"
                            />
                        </div>

                        {/* Thông tin phòng */}
                        <div>
                            <label className="mb-1.5 block text-sm text-muted-foreground">{t('ll.rentalDetail.availableRoomsLabel')}</label>
                            <input
                                value={rental.rooms?.length?.toString() || '1'}
                                disabled
                                className="w-full rounded-md border border-border bg-muted px-2.5 py-1.5 text-sm text-foreground pointer-events-none"
                            />
                        </div>

                        {/* Thông tin metadata cho View Only */}
                        <div>
                            <label className="mb-1.5 block text-sm text-muted-foreground">{t('ll.rentalDetail.systemIdLabel')}</label>
                            <input
                                value={rental.id}
                                disabled
                                className="w-full rounded-md border border-border bg-muted px-2.5 py-1.5 font-mono text-xs text-muted-foreground pointer-events-none"
                            />
                        </div>

                        {/* Ảnh bài đăng */}
                        <div className="md:col-span-2">
                            <label className="mb-1.5 block text-sm text-muted-foreground">{t('ll.rentalDetail.photosLabel')}</label>
                            <div className="rounded-md border border-border bg-muted p-2.5">
                                {(() => {
                                    const filteredImages = filterOutDocuments(rental.images || []);
                                    if (filteredImages.length === 0) {
                                        return (
                                            <div className="flex h-24 items-center justify-center rounded-md border border-dashed border-border bg-card">
                                                <span className="text-sm text-muted-foreground">{t('ll.rentalDetail.noPhotos')}</span>
                                            </div>
                                        );
                                    }
                                    return (
                                        <div className="flex flex-wrap gap-2.5">
                                            {filteredImages.map((url, idx) => (
                                                <a key={idx} href={getMediaPublicUrl(url)} target="_blank" rel="noreferrer" className="relative block h-24 w-24 overflow-hidden rounded-md border border-border transition-colors hover:border-muted-foreground">
                                                    <img src={getMediaPublicUrl(url)} alt="room" crossOrigin="anonymous" className="h-full w-full object-cover" />
                                                </a>
                                            ))}
                                            <div className="flex h-24 w-24 flex-col items-center justify-center rounded-md border border-dashed border-border bg-card">
                                                <span className="text-xs tabular-nums text-muted-foreground">{t('ll.rentalDetail.photoQuota', { count: filteredImages.length })}</span>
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
                            <label className="mb-1.5 block text-sm text-muted-foreground">{t('ll.rentalDetail.summaryLabel')}</label>
                            <textarea
                                value=""
                                disabled
                                placeholder={t('ll.rentalDetail.summaryPlaceholder')}
                                className="w-full rounded-md border border-border bg-muted px-2.5 py-1.5 text-sm text-foreground pointer-events-none resize-none h-20"
                            />
                        </div>

                        <div className="md:col-span-2">
                            <label className="mb-1.5 block text-sm text-muted-foreground">{t('ll.rentalDetail.descriptionLabel')}</label>
                            <textarea
                                value={rental.description || ''}
                                disabled
                                placeholder={t('ll.rentalDetail.descriptionPlaceholder')}
                                className="w-full rounded-md border border-border bg-muted px-2.5 py-1.5 text-sm text-foreground pointer-events-none resize-none h-40"
                            />
                        </div>

                    </div>
                </div>
            </article>
        </section>
    );
}
