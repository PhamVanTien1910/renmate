import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Check, Minus, Plus } from 'lucide-react';
import type { RoomStatus } from '@/lib/models/room.model';
import type { RentalStatus } from '@/lib/models/rental.model';
import { MultiImageUpload } from '@/app/components/MultiImageUpload';
import { getManagedRentalById } from '@/app/features/rentalManagement/shared/rental-storage';
import { createRoomPost, fetchAmenities } from '../shared/room-post-storage';
import type { RoomPostApiError } from '../shared/room-post-storage';
import {
    getRentalCreateRoomBlockedReason,
    type CreateManagedRoomPostInput,
} from '../shared/types';

interface Amenity {
    id: string;
    name: string;
}

interface CreateRoomPostFormState {
    title: string;
    description: string;
    price: string;
    area: string;
    max_occupants: string;
    status: RoomStatus;
    images: string[];
    amenityIds: string[];
}

type FormErrors = Partial<Record<keyof CreateRoomPostFormState, string>>;

const initialForm: CreateRoomPostFormState = {
    title: '',
    description: '',
    price: '',
    area: '',
    max_occupants: '1',
    status: 'PENDING',
    images: [],
    amenityIds: [],
};

const PLACEHOLDER_IMAGE = '/placeholder-room.svg';

const inputClass =
    'w-full rounded-md border border-input bg-card px-2.5 py-1.5 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/10';

function formatVnd(value: number, locale: string, unit: string) {
    return Number.isFinite(value) && value > 0 ? `${new Intl.NumberFormat(locale).format(value)} ${unit}` : null;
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
                <p className="mt-1 text-xs text-red-800">{error}</p>
            ) : hint ? (
                <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
            ) : null}
        </div>
    );
}

// An input joined to a unit label, so the figure always reads with its unit.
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
                className={`${inputClass} rounded-r-none ${invalid ? 'border-red-300' : ''}`}
            />
            <span className="inline-flex items-center whitespace-nowrap rounded-r-md border border-l-0 border-input bg-muted px-2.5 text-sm text-muted-foreground">
                {unit}
            </span>
        </div>
    );
}

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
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

export function CreateRoomPostPage() {
    const { t, i18n } = useTranslation();
    const locale = i18n.language === 'en' ? 'en-US' : 'vi-VN';
    const navigate = useNavigate();
    const { rentalId = '' } = useParams();
    const [rentalTitle, setRentalTitle] = useState('');
    const [rentalStatus, setRentalStatus] = useState<RentalStatus | null>(null);
    const [form, setForm] = useState<CreateRoomPostFormState>(initialForm);
    const [errors, setErrors] = useState<FormErrors>({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [amenities, setAmenities] = useState<Amenity[]>([]);
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [upgradePath, setUpgradePath] = useState<string | null>(null);

    useEffect(() => {
        let active = true;
        const loadData = async () => {
            // Load rental + amenities in parallel
            const [rental, amenitiesList] = await Promise.all([
                getManagedRentalById(rentalId),
                fetchAmenities(),
            ]);
            if (!active) return;
            setRentalTitle(rental?.title ?? '');
            setRentalStatus(rental?.status ?? null);
            setAmenities(amenitiesList || []);
        };
        if (rentalId) void loadData();
        return () => {
            active = false;
        };
    }, [rentalId]);

    const parsed = useMemo(() => {
        return {
            price: Number(form.price),
            area: Number(form.area),
            maxOccupants: Number(form.max_occupants),
        };
    }, [form.area, form.max_occupants, form.price]);

    const blockedReason = useMemo(() => {
        if (!rentalStatus) return undefined;
        return getRentalCreateRoomBlockedReason(t)[rentalStatus];
    }, [rentalStatus, t]);
    const selectedAmenities = amenities.filter((amenity) => form.amenityIds.includes(amenity.id));
    const priceLabel = formatVnd(parsed.price, locale, t('ll.shared.common.currencyUnit'));

    const onChangeField =
        <K extends keyof CreateRoomPostFormState>(key: K) =>
            (value: CreateRoomPostFormState[K]) => {
                setForm((prev) => ({ ...prev, [key]: value }));
                setErrors((prev) => ({ ...prev, [key]: undefined }));
            };

    const stepOccupants = (delta: number) => {
        const current = Number.isFinite(parsed.maxOccupants) && parsed.maxOccupants > 0 ? parsed.maxOccupants : 1;
        onChangeField('max_occupants')(String(Math.max(1, current + delta)));
    };

    const validate = () => {
        const nextErrors: FormErrors = {};
        if (!form.title.trim()) nextErrors.title = t('ll.createRoom.errors.titleRequired');
        if (!Number.isFinite(parsed.price) || parsed.price <= 0)
            nextErrors.price = t('ll.createRoom.errors.priceInvalid');
        if (!Number.isFinite(parsed.area) || parsed.area <= 0)
            nextErrors.area = t('ll.createRoom.errors.areaInvalid');
        if (!Number.isFinite(parsed.maxOccupants) || parsed.maxOccupants <= 0)
            nextErrors.max_occupants = t('ll.createRoom.errors.occupantsInvalid');

        setErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };

    const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!rentalId || blockedReason) return;
        if (!validate()) return;

        const payload: CreateManagedRoomPostInput & { amenityIds?: string[] } = {
            rental_id: rentalId,
            title: form.title,
            description: form.description,
            price: parsed.price,
            area: parsed.area,
            max_occupants: parsed.maxOccupants,
            status: form.status,
            thumbnail_url: form.images[0] || '',
            images: form.images,
            amenityIds: form.amenityIds,
        };

        setIsSubmitting(true);
        setSubmitError(null);
        setUpgradePath(null);
        try {
            await createRoomPost(payload);
            navigate(`/rental-management/rentals/${rentalId}/room-posts`);
        } catch (err) {
            const apiErr = err as RoomPostApiError;
            setSubmitError(apiErr?.message || t('ll.createRoom.createFailed'));
            if (apiErr?.code === 'FREE_TIER_ROOM_LIMIT_REACHED') {
                setUpgradePath(apiErr.upgradePath || '/vip-plans');
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!rentalId) {
        return (
            <section className="w-full rounded-lg border border-dashed border-border bg-card p-6.5 text-center">
                <p className="text-sm text-foreground">{t('ll.createRoom.missingRental')}</p>
                <button
                    type="button"
                    onClick={() => navigate('/rental-management/rentals')}
                    className="mt-4 inline-flex h-8 items-center rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                    {t('ll.createRoom.backToRentals')}
                </button>
            </section>
        );
    }

    return (
        <section className="w-full">
            <header className="mb-5">
                <button
                    type="button"
                    onClick={() => navigate(`/rental-management/rentals/${rentalId}/room-posts`)}
                    className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-primary transition-colors hover:text-primary-hover"
                >
                    <ArrowLeft className="h-4 w-4" />
                    {t('ll.createRoom.backToRooms')}
                </button>
                <h1 className="text-2xl font-semibold text-foreground">{t('ll.createRoom.title')}</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    {t('ll.createRoom.subtitlePrefix')} <strong className="font-medium text-foreground">{rentalTitle || '...'}</strong>. {t('ll.createRoom.subtitleSuffix')}
                </p>
            </header>

            <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
                <form onSubmit={onSubmit} className="space-y-5 rounded-lg border border-border bg-card p-5">
                    {blockedReason && (
                        <div role="status" className="rounded-md border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
                            {blockedReason}
                        </div>
                    )}
                    {submitError && (
                        <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-2.5">
                            <p className="text-sm text-amber-800">{submitError}</p>
                            {upgradePath && (
                                <button
                                    type="button"
                                    onClick={() => navigate(upgradePath)}
                                    className="mt-2 inline-flex h-8 items-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover"
                                >
                                    {t('ll.createRoom.upgradeVip')}
                                </button>
                            )}
                        </div>
                    )}

                    <Section title={t('ll.createRoom.sections.infoTitle')} description={t('ll.createRoom.sections.infoDesc')}>
                        <Field label={t('ll.createRoom.nameLabel')} required error={errors.title}>
                            <input
                                value={form.title}
                                onChange={(event) => onChangeField('title')(event.target.value)}
                                placeholder={t('ll.createRoom.namePlaceholder')}
                                className={`${inputClass} ${errors.title ? 'border-red-300' : ''}`}
                            />
                        </Field>

                        <div className="grid gap-4 sm:grid-cols-[3fr_2fr]">
                            <Field
                                label={t('ll.createRoom.priceLabel')}
                                required
                                error={errors.price}
                                hint={priceLabel ? `${priceLabel} ${t('ll.shared.common.perMonth')}` : t('ll.createRoom.priceHint')}
                            >
                                <UnitInput
                                    unit={t('ll.shared.common.currencyPerMonth')}
                                    type="text"
                                    inputMode="numeric"
                                    value={form.price}
                                    onChange={(event) => onChangeField('price')(event.target.value.replace(/\D/g, ''))}
                                    placeholder={t('ll.createRoom.pricePlaceholder')}
                                    invalid={!!errors.price}
                                />
                            </Field>
                            <Field label={t('ll.createRoom.areaLabel')} required error={errors.area}>
                                <UnitInput
                                    unit="m²"
                                    min={0}
                                    value={form.area}
                                    onChange={(event) => onChangeField('area')(event.target.value)}
                                    placeholder={t('ll.createRoom.areaPlaceholder')}
                                    invalid={!!errors.area}
                                />
                            </Field>
                        </div>

                        <Field label={t('ll.createRoom.maxOccupantsLabel')} required error={errors.max_occupants}>
                            <div className="inline-flex items-center rounded-md border border-input bg-card">
                                <button
                                    type="button"
                                    onClick={() => stepOccupants(-1)}
                                    disabled={parsed.maxOccupants <= 1}
                                    aria-label={t('ll.createRoom.decreaseOccupants')}
                                    className="inline-flex h-8 w-9 items-center justify-center rounded-l-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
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
                                    className="inline-flex h-8 w-9 items-center justify-center rounded-r-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                >
                                    <Plus className="h-4 w-4" />
                                </button>
                            </div>
                        </Field>
                    </Section>

                    <Section title={t('ll.createRoom.sections.photosTitle')} description={t('ll.createRoom.sections.photosDesc')}>
                        <MultiImageUpload
                            label=""
                            value={form.images}
                            onChange={(urls) => onChangeField('images')(urls)}
                            maxImages={10}
                        />
                    </Section>

                    <Section title={t('ll.createRoom.sections.amenitiesTitle')} description={t('ll.createRoom.sections.amenitiesDesc')}>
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
                                            className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors ${selected ? 'border-primary bg-primary-soft font-medium text-foreground' : 'border-input bg-card text-muted-foreground hover:bg-muted hover:text-foreground'}`}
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

                    <Section title={t('ll.createRoom.sections.descriptionTitle')} description={t('ll.createRoom.sections.descriptionDesc')}>
                        <textarea
                            value={form.description}
                            onChange={(event) => onChangeField('description')(event.target.value)}
                            rows={4}
                            placeholder={t('ll.createRoom.descriptionPlaceholder')}
                            className={inputClass}
                        />
                    </Section>

                    <div className="rounded-md bg-amber-50 px-4 py-2.5">
                        <p className="text-sm font-medium text-amber-800">{t('ll.createRoom.pendingNoticeTitle')}</p>
                        <p className="mt-0.5 text-xs text-amber-800">{t('ll.createRoom.pendingNoticeDesc')}</p>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-border pt-4">
                        <button
                            type="button"
                            onClick={() => navigate(`/rental-management/rentals/${rentalId}/room-posts`)}
                            className="inline-flex h-8 items-center rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                        >
                            {t('ll.shared.common.cancel')}
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting || !!blockedReason}
                            title={blockedReason}
                            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <Check className="h-4 w-4" />
                            {isSubmitting ? t('ll.createRoom.creating') : t('ll.createRoom.submit')}
                        </button>
                    </div>
                </form>

                <aside className="hidden lg:sticky lg:top-20 lg:block" aria-label={t('ll.createRoom.preview.ariaLabel')}>
                    <p className="mb-2 text-xs font-semibold text-muted-foreground">{t('ll.createRoom.preview.caption')}</p>
                    <div className="overflow-hidden rounded-lg border border-border bg-card">
                        <img
                            src={form.images[0] || PLACEHOLDER_IMAGE}
                            alt=""
                            className="aspect-[4/3] w-full bg-muted object-cover"
                            onError={(event) => {
                                const img = event.currentTarget;
                                if (!img.src.endsWith(PLACEHOLDER_IMAGE)) img.src = PLACEHOLDER_IMAGE;
                            }}
                        />
                        <div className="space-y-2.5 p-4">
                            <div className="flex items-start justify-between gap-2">
                                <h3 className={`text-base font-semibold ${form.title.trim() ? 'text-foreground' : 'text-muted-foreground'}`}>
                                    {form.title.trim() || t('ll.createRoom.preview.defaultName')}
                                </h3>
                                <span className="shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
                                    {t('ll.createRoom.preview.pendingBadge')}
                                </span>
                            </div>
                            <p className="text-sm text-muted-foreground">{rentalTitle || t('ll.createRoom.preview.defaultRental')}</p>
                            <p className="text-lg font-semibold tabular-nums text-foreground">
                                {priceLabel ? (
                                    <>
                                        {priceLabel}
                                        <span className="text-sm font-normal text-muted-foreground"> {t('ll.shared.common.perMonth')}</span>
                                    </>
                                ) : (
                                    <span className="text-muted-foreground">{t('ll.createRoom.preview.noPrice')}</span>
                                )}
                            </p>
                            <p className="text-sm tabular-nums text-muted-foreground">
                                {Number.isFinite(parsed.area) && parsed.area > 0 ? `${parsed.area} m²` : '— m²'}
                                {' · '}
                                {t('ll.createRoom.preview.maxOccupants', {
                                    count: Number.isFinite(parsed.maxOccupants) && parsed.maxOccupants > 0 ? parsed.maxOccupants : 1,
                                })}
                            </p>
                            {selectedAmenities.length > 0 && (
                                <div className="flex flex-wrap gap-1.5">
                                    {selectedAmenities.slice(0, 6).map((amenity) => (
                                        <span key={amenity.id} className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                                            {amenity.name}
                                        </span>
                                    ))}
                                    {selectedAmenities.length > 6 && (
                                        <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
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
