import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Check, Minus, Plus, AlertCircle, Send, Save } from 'lucide-react';
import type { RoomStatus } from '@/lib/models/room.model';
import { MultiImageUpload } from '@/app/components/MultiImageUpload';
import { getManagedRentalById } from '@/app/features/rentalManagement/shared/rental-storage';
import { getRoomPostById, updateRoomPost, fetchAmenities } from '../shared/room-post-storage';
import { getRejectionInfoRequest } from '@/lib/api';
import { showToast } from '@/app/components/Toast';
import { RoomPostSiblingNavigation } from '../shared/RoomPostSiblingNavigation';

interface Amenity {
    id: string;
    name: string;
}

interface EditRoomPostFormState {
    title: string;
    description: string;
    price: string;
    area: string;
    max_occupants: string;
    status: RoomStatus;
    images: string[];
    amenityIds: string[];
}

type FormErrors = Partial<Record<keyof EditRoomPostFormState, string>>;

const PLACEHOLDER_IMAGE = '/placeholder-room.svg';

const inputClass =
    'w-full rounded-md border border-input bg-card px-3 py-2 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/10';

function formatVnd(value: number, locale: string, unit: string) {
    return Number.isFinite(value) && value > 0
        ? `${new Intl.NumberFormat(locale).format(value)} ${unit}`
        : null;
}

function Field({
    label,
    required,
    hint,
    error,
    children,
}: {
    label: string;
    required?: boolean;
    hint?: ReactNode;
    error?: string;
    children: ReactNode;
}) {
    return (
        <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">
                {label}
                {required ? <span className="text-destructive"> *</span> : null}
            </label>
            {children}
            {error ? (
                <p className="mt-1 text-xs text-destructive">{error}</p>
            ) : hint ? (
                <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
            ) : null}
        </div>
    );
}

function UnitInput({
    unit,
    invalid,
    type = 'number',
    ...props
}: { unit: string; invalid?: boolean } & React.InputHTMLAttributes<HTMLInputElement>) {
    return (
        <div className="flex">
            <input
                type={type}
                {...props}
                className={`${inputClass} rounded-r-none ${invalid ? 'border-destructive' : ''}`}
            />
            <span className="inline-flex items-center whitespace-nowrap rounded-r-md border border-l-0 border-input bg-muted px-3 text-sm text-muted-foreground">
                {unit}
            </span>
        </div>
    );
}

function Section({
    title,
    description,
    children,
}: {
    title: string;
    description?: string;
    children: ReactNode;
}) {
    return (
        <section className="space-y-4 border-t border-border pt-5 first:border-t-0 first:pt-0">
            <div>
                <h2 className="text-base font-semibold text-foreground">{title}</h2>
                {description ? <p className="mt-0.5 text-sm text-muted-foreground">{description}</p> : null}
            </div>
            {children}
        </section>
    );
}

export function EditRoomPostPage() {
    const { t, i18n } = useTranslation();
    const locale = i18n.language === 'en' ? 'en-US' : 'vi-VN';
    const navigate = useNavigate();
    const { rentalId = '', roomPostId = '' } = useParams();
    const [rentalTitle, setRentalTitle] = useState('');
    const [form, setForm] = useState<EditRoomPostFormState>({
        title: '',
        description: '',
        price: '',
        area: '',
        max_occupants: '1',
        status: 'PENDING',
        images: [],
        amenityIds: [],
    });
    const [errors, setErrors] = useState<FormErrors>({});
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isDirty, setIsDirty] = useState(false);
    const [amenities, setAmenities] = useState<Amenity[]>([]);
    const [rejectionInfo, setRejectionInfo] = useState<{
        hasRejection: boolean;
        reason?: string | null;
        moderatorName?: string | null;
        rejectedAt?: string;
    } | null>(null);

    const isRejected = form.status === 'MAINTENANCE' && rejectionInfo?.hasRejection;

    useEffect(() => {
        let active = true;

        const load = async () => {
            if (!rentalId || !roomPostId) {
                setIsLoading(false);
                return;
            }

            setIsLoading(true);
            setIsDirty(false);
            try {
                const [roomPost, amenityList] = await Promise.all([
                    getRoomPostById(rentalId, roomPostId),
                    fetchAmenities(),
                ]);

                if (!active) return;
                setAmenities(amenityList || []);

                if (roomPost) {
                    setForm({
                        title: roomPost.title || '',
                        description: roomPost.description || '',
                        price: roomPost.price ? String(Math.round(Number(roomPost.price))) : '',
                        area: String(roomPost.area || ''),
                        max_occupants: String(roomPost.max_occupants || '1'),
                        status: roomPost.status || 'PENDING',
                        images: roomPost.images || (roomPost.thumbnail_url ? [roomPost.thumbnail_url] : []),
                        amenityIds: roomPost.amenityIds || roomPost.amenities?.map((a) => a.id) || [],
                    });
                }

                if (roomPost?.status === 'MAINTENANCE') {
                    try {
                        const rejData = await getRejectionInfoRequest('ROOM', roomPostId);
                        if (active && rejData?.data?.hasRejection) {
                            setRejectionInfo(rejData.data);
                        }
                    } catch {
                        // ignore
                    }
                }
            } finally {
                if (active) setIsLoading(false);
            }

            void getManagedRentalById(rentalId)
                .then((rental) => {
                    if (!active) return;
                    setRentalTitle(rental?.title ?? '');
                })
                .catch(() => {});
        };

        void load();
        return () => {
            active = false;
        };
    }, [rentalId, roomPostId]);

    const parsed = useMemo(() => {
        return {
            price: Number(form.price),
            area: Number(form.area),
            maxOccupants: Number(form.max_occupants),
        };
    }, [form.price, form.area, form.max_occupants]);

    const selectedAmenities = amenities.filter((amenity) => form.amenityIds.includes(amenity.id));
    const priceLabel = formatVnd(parsed.price, locale, t('ll.shared.common.currencyUnit'));

    const stepOccupants = (delta: number) => {
        const current = Number.isFinite(parsed.maxOccupants) && parsed.maxOccupants > 0 ? parsed.maxOccupants : 1;
        onChangeField('max_occupants')(String(Math.max(1, current + delta)));
    };

    const validate = () => {
        const nextErrors: FormErrors = {};
        if (!form.title.trim()) nextErrors.title = t('ll.editRoom.errors.titleRequired');
        if (!form.price.trim() || Number.isNaN(parsed.price) || parsed.price <= 0) {
            nextErrors.price = t('ll.editRoom.errors.priceInvalid');
        }
        if (!form.area.trim() || Number.isNaN(parsed.area) || parsed.area <= 0) {
            nextErrors.area = t('ll.editRoom.errors.areaInvalid');
        }
        if (!form.max_occupants.trim() || Number.isNaN(parsed.maxOccupants) || parsed.maxOccupants <= 0) {
            nextErrors.max_occupants = t('ll.editRoom.errors.occupantsInvalid');
        }
        setErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };

    const onChangeField = (key: keyof EditRoomPostFormState) => (value: any) => {
        setForm((prev) => ({ ...prev, [key]: value }));
        setIsDirty(true);
        setErrors((prev) => ({ ...prev, [key]: undefined }));
    };

    const confirmRoomNavigation = () =>
        !isDirty || window.confirm(t('ll.editRoom.confirmLeave'));

    const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!validate()) return;

        setIsSubmitting(true);
        const result = await updateRoomPost(roomPostId, {
            title: form.title,
            description: form.description,
            price: parsed.price,
            area: parsed.area,
            max_occupants: parsed.maxOccupants,
            status: form.status,
            thumbnail_url: form.images[0] || '',
            images: form.images,
            amenityIds: form.amenityIds,
            ...(isRejected ? { resubmit: true } : {}),
        });
        setIsSubmitting(false);

        if (result) {
            showToast(isRejected ? t('ll.editRoom.toastResubmitted') : t('ll.editRoom.toastUpdated'), 'success');
            navigate(`/rental-management/rentals/${rentalId}/room-posts/${roomPostId}`);
        } else {
            showToast(t('ll.editRoom.toastFailed'), 'error');
            setErrors({ title: t('ll.editRoom.toastFailed') });
        }
    };

    if (isLoading) {
        return (
            <section className="w-full rounded-lg border border-border bg-card p-6">
                <p className="text-sm text-muted-foreground">{t('ll.editRoom.loading')}</p>
            </section>
        );
    }

    if (form.status === 'PENDING') {
        return (
            <section className="w-full rounded-lg border border-amber-200 bg-amber-50 p-6 text-center">
                <h1 className="text-lg font-semibold text-amber-900">{t('ll.editRoom.pendingTitle')}</h1>
                <p className="mt-2 text-sm text-amber-800">
                    {t('ll.editRoom.pendingDescBefore')} <strong>{t('ll.editRoom.pendingBadge')}</strong>{t('ll.editRoom.pendingDescAfter')}
                </p>
                <button
                    type="button"
                    onClick={() => navigate(`/rental-management/rentals/${rentalId}/room-posts/${roomPostId}`)}
                    className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-md bg-amber-800 px-3.5 text-sm font-medium text-white transition-colors hover:bg-amber-900 cursor-pointer"
                >
                    <ArrowLeft className="h-4 w-4" />
                    {t('ll.editRoom.backToDetail')}
                </button>
            </section>
        );
    }

    return (
        <section className="w-full">
            {/* Header */}
            <header className="mb-5">
                <button
                    type="button"
                    onClick={() => navigate(`/rental-management/rentals/${rentalId}/room-posts/${roomPostId}`)}
                    className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-primary transition-colors hover:text-primary-hover cursor-pointer"
                >
                    <ArrowLeft className="h-4 w-4" />
                    {t('ll.editRoom.roomDetailLink')}
                </button>
                <h1 className="text-2xl font-semibold text-foreground">{t('ll.editRoom.title')}</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    {t('ll.editRoom.rentalPrefix')} <strong className="font-medium text-foreground">{rentalTitle || rentalId}</strong>
                </p>
            </header>

            <div className="mb-5">
                <RoomPostSiblingNavigation
                    rentalId={rentalId}
                    roomPostId={roomPostId}
                    mode="edit"
                    confirmNavigation={confirmRoomNavigation}
                />
            </div>

            {/* Rejection Alert Banner */}
            {isRejected && rejectionInfo && (
                <div className="mb-5 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm">
                    <div className="flex items-start gap-3">
                        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
                        <div className="flex-1 space-y-2">
                            <div>
                                <h3 className="font-semibold text-destructive">{t('ll.editRoom.rejected.title')}</h3>
                                {rejectionInfo.rejectedAt && (
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        {t('ll.editRoom.rejected.time', { time: new Date(rejectionInfo.rejectedAt).toLocaleString(locale) })}
                                        {rejectionInfo.moderatorName && ` · ${t('ll.editRoom.rejected.by', { name: rejectionInfo.moderatorName })}`}
                                    </p>
                                )}
                            </div>

                            {rejectionInfo.reason && (
                                <div className="rounded-md border border-destructive/20 bg-card p-3">
                                    <p className="text-xs font-medium text-muted-foreground">{t('ll.editRoom.rejected.reasonLabel')}</p>
                                    <p className="mt-1 text-sm text-foreground">{rejectionInfo.reason}</p>
                                </div>
                            )}

                            <p className="text-xs text-muted-foreground">
                                {t('ll.editRoom.rejected.hintBefore')} <strong>{t('ll.editRoom.rejected.hintButton')}</strong> {t('ll.editRoom.rejected.hintAfter')}
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Main Form & Preview Grid */}
            <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
                <form onSubmit={onSubmit} className="space-y-5 rounded-lg border border-border bg-card p-5">
                    {/* Section 1: Thông tin cơ bản */}
                    <Section title={t('ll.editRoom.sections.basicTitle')} description={t('ll.editRoom.sections.basicDesc')}>
                        <Field label={t('ll.editRoom.nameLabel')} required error={errors.title}>
                            <input
                                type="text"
                                value={form.title}
                                onChange={(e) => onChangeField('title')(e.target.value)}
                                placeholder={t('ll.editRoom.namePlaceholder')}
                                className={`${inputClass} ${errors.title ? 'border-destructive' : ''}`}
                            />
                        </Field>

                        <Field label={t('ll.editRoom.statusLabel')}>
                            {form.status === 'MAINTENANCE' ? (
                                <div className="rounded-md border border-amber-200 bg-amber-50 px-3.5 py-2.5">
                                    <p className="text-sm font-medium text-amber-800">{t('ll.editRoom.maintenanceTitle')}</p>
                                    <p className="mt-0.5 text-xs text-amber-700">
                                        {t('ll.editRoom.maintenanceDesc')}
                                    </p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                    <button
                                        type="button"
                                        onClick={() => onChangeField('status')('AVAILABLE')}
                                        className={`flex items-center gap-2.5 rounded-md border p-3 text-left transition-colors cursor-pointer ${
                                            form.status === 'AVAILABLE'
                                                ? 'border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/20 text-foreground'
                                                : 'border-border bg-card hover:bg-muted/50 text-muted-foreground'
                                        }`}
                                    >
                                        <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${form.status === 'AVAILABLE' ? 'bg-emerald-600' : 'bg-muted-foreground/40'}`} />
                                        <div>
                                            <p className="text-sm font-medium text-foreground">{t('ll.editRoom.statusAvailable')}</p>
                                            <p className="text-xs text-muted-foreground">{t('ll.editRoom.statusAvailableDesc')}</p>
                                        </div>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => onChangeField('status')('RENTED')}
                                        className={`flex items-center gap-2.5 rounded-md border p-3 text-left transition-colors cursor-pointer ${
                                            form.status === 'RENTED'
                                                ? 'border-primary bg-primary/5 text-foreground'
                                                : 'border-border bg-card hover:bg-muted/50 text-muted-foreground'
                                        }`}
                                    >
                                        <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${form.status === 'RENTED' ? 'bg-primary' : 'bg-muted-foreground/40'}`} />
                                        <div>
                                            <p className="text-sm font-medium text-foreground">{t('ll.editRoom.statusRented')}</p>
                                            <p className="text-xs text-muted-foreground">{t('ll.editRoom.statusRentedDesc')}</p>
                                        </div>
                                    </button>
                                </div>
                            )}
                        </Field>
                    </Section>

                    {/* Section 2: Giá & Diện tích */}
                    <Section title={t('ll.editRoom.sections.pricingTitle')} description={t('ll.editRoom.sections.pricingDesc')}>
                        <div className="grid gap-4 sm:grid-cols-[3fr_2fr]">
                            <Field
                                label={t('ll.editRoom.priceLabel')}
                                required
                                error={errors.price}
                                hint={priceLabel ? `${priceLabel} ${t('ll.shared.common.perMonth')}` : t('ll.editRoom.priceHint')}
                            >
                                <UnitInput
                                    unit={t('ll.shared.common.currencyPerMonth')}
                                    type="text"
                                    inputMode="numeric"
                                    value={form.price}
                                    onChange={(e) => onChangeField('price')(e.target.value.replace(/\D/g, ''))}
                                    placeholder="3000000"
                                    invalid={!!errors.price}
                                />
                            </Field>

                            <Field label={t('ll.editRoom.areaLabel')} required error={errors.area}>
                                <UnitInput
                                    unit="m²"
                                    min={1}
                                    value={form.area}
                                    onChange={(e) => onChangeField('area')(e.target.value)}
                                    placeholder="20"
                                    invalid={!!errors.area}
                                />
                            </Field>
                        </div>

                        <Field label={t('ll.editRoom.maxOccupantsLabel')} required error={errors.max_occupants}>
                            <div className="inline-flex items-center rounded-md border border-input bg-card">
                                <button
                                    type="button"
                                    onClick={() => stepOccupants(-1)}
                                    disabled={parsed.maxOccupants <= 1}
                                    aria-label={t('ll.createRoom.decreaseOccupants')}
                                    className="inline-flex h-8 w-9 items-center justify-center rounded-l-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                                >
                                    <Minus className="h-4 w-4" />
                                </button>
                                <span className="min-w-16 px-3 text-center text-sm font-medium tabular-nums text-foreground">
                                    {t('ll.shared.common.peopleUnit', {
                                        count: Number.isFinite(parsed.maxOccupants) && parsed.maxOccupants > 0 ? parsed.maxOccupants : 1,
                                    })}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => stepOccupants(1)}
                                    aria-label={t('ll.createRoom.increaseOccupants')}
                                    className="inline-flex h-8 w-9 items-center justify-center rounded-r-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
                                >
                                    <Plus className="h-4 w-4" />
                                </button>
                            </div>
                        </Field>
                    </Section>

                    {/* Section 3: Tiện ích */}
                    <Section title={t('ll.editRoom.sections.amenitiesTitle')} description={t('ll.editRoom.sections.amenitiesDesc')}>
                        {amenities.length > 0 ? (
                            <div className="flex flex-wrap gap-2" role="group" aria-label={t('ll.createRoom.amenitiesAriaLabel')}>
                                {amenities.map((amenity) => {
                                    const selected = form.amenityIds.includes(amenity.id);
                                    return (
                                        <button
                                            key={amenity.id}
                                            type="button"
                                            aria-pressed={selected}
                                            onClick={() =>
                                                onChangeField('amenityIds')(
                                                    selected
                                                        ? form.amenityIds.filter((id) => id !== amenity.id)
                                                        : [...form.amenityIds, amenity.id]
                                                )
                                            }
                                            className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs sm:text-sm transition-colors cursor-pointer ${
                                                selected
                                                    ? 'border-primary bg-primary/10 font-medium text-primary'
                                                    : 'border-input bg-card text-muted-foreground hover:bg-muted hover:text-foreground'
                                            }`}
                                        >
                                            {selected && <Check className="h-3.5 w-3.5 text-primary" />}
                                            {amenity.name}
                                        </button>
                                    );
                                })}
                            </div>
                        ) : (
                            <p className="text-sm text-muted-foreground">{t('ll.createRoom.loadingAmenities')}</p>
                        )}
                    </Section>

                    {/* Section 4: Ảnh phòng */}
                    <Section
                        title={t('ll.editRoom.sections.photosTitle')}
                        description={t('ll.editRoom.sections.photosDesc')}
                    >
                        <MultiImageUpload
                            label=""
                            value={form.images}
                            onChange={(urls) => onChangeField('images')(urls)}
                            maxImages={10}
                        />
                    </Section>

                    {/* Section 5: Mô tả chi tiết */}
                    <Section title={t('ll.editRoom.sections.descriptionTitle')} description={t('ll.editRoom.sections.descriptionDesc')}>
                        <textarea
                            value={form.description}
                            onChange={(e) => onChangeField('description')(e.target.value)}
                            rows={4}
                            placeholder={t('ll.editRoom.descriptionPlaceholder')}
                            className={inputClass}
                        />
                    </Section>

                    {/* Form actions */}
                    <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-border pt-4">
                        <button
                            type="button"
                            onClick={() => navigate(`/rental-management/rentals/${rentalId}/room-posts/${roomPostId}`)}
                            className="inline-flex h-9 items-center rounded-md border border-input bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted cursor-pointer"
                        >
                            {t('ll.shared.common.cancel')}
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className={`inline-flex h-9 items-center gap-1.5 rounded-md px-4 text-sm font-medium text-primary-foreground transition-colors disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer shadow-xs ${
                                isRejected
                                    ? 'bg-destructive hover:bg-destructive/90 text-destructive-foreground'
                                    : 'bg-primary hover:bg-primary-hover text-primary-foreground'
                            }`}
                        >
                            {isSubmitting ? (
                                t('ll.shared.common.saving')
                            ) : isRejected ? (
                                <>
                                    <Send className="h-4 w-4" />
                                    {t('ll.editRoom.submitResubmit')}
                                </>
                            ) : (
                                <>
                                    <Save className="h-4 w-4" />
                                    {t('ll.editRoom.submitSave')}
                                </>
                            )}
                        </button>
                    </div>
                </form>

                {/* Right: Preview Card */}
                <aside className="hidden lg:sticky lg:top-20 lg:block" aria-label={t('ll.editRoom.preview.title')}>
                    <p className="mb-2 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        {t('ll.editRoom.preview.title')}
                    </p>
                    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-xs">
                        <div className="relative aspect-[4/3] w-full bg-muted">
                            <img
                                src={form.images[0] || PLACEHOLDER_IMAGE}
                                alt=""
                                className="h-full w-full object-cover"
                                onError={(event) => {
                                    const img = event.currentTarget;
                                    if (!img.src.endsWith(PLACEHOLDER_IMAGE)) img.src = PLACEHOLDER_IMAGE;
                                }}
                            />
                            <div className="absolute top-2.5 right-2.5">
                                {form.status === 'AVAILABLE' && (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-medium text-white shadow-xs">
                                        <span className="h-1.5 w-1.5 rounded-full bg-white" />
                                        {t('ll.editRoom.preview.available')}
                                    </span>
                                )}
                                {form.status === 'RENTED' && (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-0.5 text-xs font-medium text-primary-foreground shadow-xs">
                                        <span className="h-1.5 w-1.5 rounded-full bg-white" />
                                        {t('ll.editRoom.preview.rented')}
                                    </span>
                                )}
                                {form.status === 'MAINTENANCE' && (
                                    <span className="inline-flex items-center rounded-full bg-amber-500 px-2.5 py-0.5 text-xs font-medium text-white shadow-xs">
                                        {t('ll.editRoom.preview.maintenance')}
                                    </span>
                                )}
                            </div>
                        </div>

                        <div className="space-y-2.5 p-4">
                            <div>
                                <h3 className={`text-base font-semibold line-clamp-1 ${form.title.trim() ? 'text-foreground' : 'text-muted-foreground'}`}>
                                    {form.title.trim() || t('ll.createRoom.preview.defaultName')}
                                </h3>
                                <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">
                                    {rentalTitle || t('ll.createRoom.preview.defaultRental')}
                                </p>
                            </div>

                            <p className="text-base font-semibold tabular-nums text-foreground">
                                {priceLabel ? (
                                    <>
                                        {priceLabel}
                                        <span className="text-xs font-normal text-muted-foreground"> {t('ll.shared.common.perMonth')}</span>
                                    </>
                                ) : (
                                    <span className="text-sm font-normal text-muted-foreground">{t('ll.createRoom.preview.noPrice')}</span>
                                )}
                            </p>

                            <p className="text-xs tabular-nums text-muted-foreground">
                                {Number.isFinite(parsed.area) && parsed.area > 0 ? `${parsed.area} m²` : '— m²'}
                                {' · '}
                                {t('ll.createRoom.preview.maxOccupants', {
                                    count: Number.isFinite(parsed.maxOccupants) && parsed.maxOccupants > 0 ? parsed.maxOccupants : 1,
                                })}
                            </p>

                            {selectedAmenities.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 pt-1 border-t border-border/60">
                                    {selectedAmenities.slice(0, 6).map((amenity) => (
                                        <span
                                            key={amenity.id}
                                            className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground"
                                        >
                                            {amenity.name}
                                        </span>
                                    ))}
                                    {selectedAmenities.length > 6 && (
                                        <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                                            +{selectedAmenities.length - 6}
                                        </span>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </aside>
            </div>
        </section>
    );
}
