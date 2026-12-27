import { useMemo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, Check, FileCheck2, MapPin, PencilLine, ShieldCheck } from 'lucide-react';
import { MultiImageUpload } from '@/app/components/MultiImageUpload';
import { MultiFileSelect } from '@/app/components/MultiFileSelect';
import { createRentalRequest } from '@/lib/api';
import { useProvinces } from '@/app/hooks/useProvinces';
import { findOldAddress, type OldAddressInfo } from '@/app/constants/v1-v2-mapping';
import { getPropertyTypeOptions, type PropertyType } from '../shared/types';
import { Select } from '@/app/components/Select';

interface CreateRentalFormState {
    title: string;
    description: string;
    city: string;
    district: string;
    address: string;
    property_type: PropertyType;
    available_room: string;
    images: string[];
}

interface DocumentsState {
    cccd: File[];      // Căn cước công dân (2 ảnh: mặt trước + mặt sau)
    soDo: File[];      // Sổ đỏ / Giấy CN quyền sử dụng đất
    gpkd: File[];      // Giấy phép kinh doanh
    other: File[];     // Giấy tờ khác (hợp đồng thuê, ủy quyền...)
}

const initialDocuments: DocumentsState = {
    cccd: [],
    soDo: [],
    gpkd: [],
    other: [],
};

type FormErrors = Partial<Record<keyof CreateRentalFormState | keyof DocumentsState, string>>;

const initialForm: CreateRentalFormState = {
    title: '',
    description: '',
    city: 'Thành phố Đà Nẵng',
    district: '',
    address: '',
    property_type: 'boarding_house',
    available_room: '1',
    images: [],
};

export function CreateRentalPage() {
    const { t } = useTranslation();
    const navigate = useNavigate();

    const propertyTypeOptions = useMemo(() => getPropertyTypeOptions(t), [t]);
    const documentLabels = useMemo<
        Record<keyof DocumentsState, { label: string; required: boolean; description: string; minImages: number; maxImages: number }>
    >(
        () => ({
            cccd: { label: t('ll.shared.documents.cccdLabel'), required: true, description: t('ll.shared.documents.cccdDesc'), minImages: 2, maxImages: 2 },
            soDo: { label: t('ll.shared.documents.soDoLabel'), required: true, description: t('ll.shared.documents.soDoDesc'), minImages: 1, maxImages: 1 },
            gpkd: { label: t('ll.shared.documents.gpkdLabel'), required: true, description: t('ll.shared.documents.gpkdDesc'), minImages: 1, maxImages: 1 },
            other: { label: t('ll.shared.documents.otherLabel'), required: false, description: t('ll.shared.documents.otherDesc'), minImages: 0, maxImages: 5 },
        }),
        [t]
    );
    const propertyTypeHints = useMemo<Record<PropertyType, string>>(
        () => ({
            boarding_house: t('ll.shared.propertyTypeHints.boarding_house'),
            apartment: t('ll.shared.propertyTypeHints.apartment'),
            house: t('ll.shared.propertyTypeHints.house'),
            studio: t('ll.shared.propertyTypeHints.studio'),
        }),
        [t]
    );
    const [form, setForm] = useState<CreateRentalFormState>(initialForm);
    const [documents, setDocuments] = useState<DocumentsState>(initialDocuments);
    const [errors, setErrors] = useState<FormErrors>({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [oldAddress, setOldAddress] = useState<OldAddressInfo | null>(null);
    const [currentStep, setCurrentStep] = useState(1);

    const availableRoomNumber = useMemo(() => Number(form.available_room), [form.available_room]);

    const validateForm = (step?: number) => {
        const nextErrors: FormErrors = {};

        if (step === undefined || step === 1) {
            if (!form.title.trim()) nextErrors.title = t('ll.createRental.errors.titleRequired');
        }

        if (step === undefined || step === 2) {
            if (!form.city.trim()) nextErrors.city = t('ll.createRental.errors.cityRequired');
            if (!form.district.trim()) nextErrors.district = t('ll.createRental.errors.districtRequired');
            if (!form.address.trim()) nextErrors.address = t('ll.createRental.errors.addressRequired');
            if (!Number.isFinite(availableRoomNumber) || availableRoomNumber < 0) {
                nextErrors.available_room = t('ll.createRental.errors.availableRoomInvalid');
            }
        }

        if (step === undefined || step === 3) {
            if (documents.cccd.length < 2) {
                nextErrors.cccd = t('ll.createRental.errors.cccdRequired');
            }
            if (documents.soDo.length < 1) {
                nextErrors.soDo = t('ll.createRental.errors.soDoRequired');
            }
            if (documents.gpkd.length < 1) {
                nextErrors.gpkd = t('ll.createRental.errors.gpkdRequired');
            }
        }

        setErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };

    const goToNextStep = () => {
        if (validateForm(currentStep)) setCurrentStep((step) => Math.min(step + 1, 3));
    };

    const goToPreviousStep = () => setCurrentStep((step) => Math.max(step - 1, 1));

    const { provinces, getWardsFor, loading: locationsLoading } = useProvinces();
    const wardOptions = form.city ? getWardsFor(form.city) : [];

    // Auto-detect old address when district/city changes
    useEffect(() => {
        const loadOldAddress = async () => {
            const old = await findOldAddress(form.district, form.city);
            setOldAddress(old);
        };
        loadOldAddress();
    }, [form.district, form.city]);

    const onChangeField =
        <K extends keyof CreateRentalFormState>(key: K) =>
            (value: CreateRentalFormState[K]) => {
                setForm((prev) => {
                    const next = { ...prev, [key]: value };
                    if (key === 'city') next.district = '';
                    return next;
                });
                setErrors((prev) => ({ ...prev, [key]: undefined }));
            };

    const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!validateForm()) return;

        setSubmitError(null);
        setIsSubmitting(true);

        // Collect all document files kèm type tương ứng
        const allDocumentFiles: File[] = [];
        const allDocumentTypes: string[] = [];

        const docMapping: Array<{ files: File[]; type: string }> = [
            { files: documents.cccd, type: 'CCCD' },
            { files: documents.soDo, type: 'SO_DO' },
            { files: documents.gpkd, type: 'GPKD' },
            { files: documents.other, type: 'OTHER' },
        ];

        for (const { files, type } of docMapping) {
            for (const file of files) {
                allDocumentFiles.push(file);
                allDocumentTypes.push(type);
            }
        }

        try {
            await createRentalRequest({
                title: form.title,
                description: form.description || undefined,
                city: form.city,
                district: form.district,
                address: form.address,
                propertyType: form.property_type,
                availableRooms: availableRoomNumber,
                imageUrls: form.images.length > 0 ? form.images : undefined,
                documentFiles: allDocumentFiles.length > 0 ? allDocumentFiles : undefined,
                documentTypes: allDocumentTypes.length > 0 ? allDocumentTypes : undefined,
            });

            navigate('/rental-management/rentals', { state: { justCreated: true } });
        } catch (err) {
            setSubmitError(err instanceof Error ? err.message : t('ll.createRental.submitFailed'));
        } finally {
            setIsSubmitting(false);
        }
    };

    const steps = [
        { number: 1, title: t('ll.createRental.steps.generalTitle'), description: t('ll.createRental.steps.generalDesc'), icon: PencilLine },
        { number: 2, title: t('ll.createRental.steps.addressTitle'), description: t('ll.createRental.steps.addressDesc'), icon: MapPin },
        { number: 3, title: t('ll.createRental.steps.mediaTitle'), description: t('ll.createRental.steps.mediaDesc'), icon: FileCheck2 },
    ];

    return (
        <section className="w-full">
            <header className="mb-7">
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t('ll.createRental.title')}</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    {t('ll.createRental.subtitle')}
                </p>
            </header>

            <div className="mb-6 rounded-xl border border-border bg-card px-4 py-5 sm:px-6">
                <div className="mb-5 flex items-center justify-between gap-3">
                    <div>
                        <p className="text-sm font-semibold text-foreground">{t('ll.createRental.stepperTitle')}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{t('ll.createRental.stepperSubtitle')}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-primary-soft px-2.5 py-1 text-xs font-semibold text-primary">
                        {t('ll.createRental.stepCounter', { current: currentStep, total: steps.length })}
                    </span>
                </div>
                <ol aria-label={t('ll.createRental.stepperAriaLabel')} className="flex items-start">
                {steps.map(({ number, title, description, icon: Icon }) => {
                    const isActive = currentStep === number;
                    const isComplete = currentStep > number;
                    const stepAria = isComplete
                        ? t('ll.createRental.stepCompleted', { title })
                        : isActive
                            ? t('ll.createRental.stepActive', { title })
                            : t('ll.createRental.stepNotStarted', { title });
                    return (
                        <li key={number} className="flex min-w-0 flex-1 items-start">
                            <div className="flex min-w-0 flex-1 flex-col items-center text-center">
                                <button
                                    type="button"
                                    onClick={() => number <= currentStep && setCurrentStep(number)}
                                    disabled={number > currentStep}
                                    aria-current={isActive ? 'step' : undefined}
                                    aria-label={stepAria}
                                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${isActive ? 'border-primary bg-primary text-primary-foreground ring-4 ring-primary-soft' : isComplete ? 'border-positive bg-positive text-white' : 'border-border bg-card text-muted-foreground'} ${number > currentStep ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                                >
                                    {isComplete ? <Check className="h-5 w-5" strokeWidth={2.5} /> : <Icon className="h-5 w-5" />}
                                </button>
                                <span className={`mt-3 block max-w-28 text-xs font-semibold sm:text-sm ${isActive ? 'text-primary' : isComplete ? 'text-positive' : 'text-muted-foreground'}`}>{title}</span>
                                <span className="mt-0.5 hidden max-w-32 text-xs leading-5 text-muted-foreground sm:block">{description}</span>
                            </div>
                            {number < steps.length && <span aria-hidden="true" className={`mt-6 h-0.5 flex-1 ${currentStep > number ? 'bg-positive' : 'bg-border'}`} />}
                        </li>
                    );
                })}
                </ol>
            </div>

            <form onSubmit={onSubmit} className="rounded-xl border border-border bg-card p-5 sm:p-6">
                {currentStep === 1 && (
                    <div className="space-y-5">
                        <div>
                            <h2 className="text-lg font-semibold text-foreground">{t('ll.createRental.step1Heading')}</h2>
                            <p className="mt-1 text-sm text-muted-foreground">{t('ll.createRental.step1Subheading')}</p>
                        </div>
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-foreground">{t('ll.createRental.nameLabel')} <span className="text-destructive">*</span></label>
                            <input value={form.title} onChange={(event) => onChangeField('title')(event.target.value)} placeholder={t('ll.createRental.namePlaceholder')} className="w-full rounded-md border border-input bg-card px-2.5 py-1.5 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/10" />
                            {errors.title ? <p className="mt-1 text-xs text-red-800">{errors.title}</p> : null}
                        </div>
                        <fieldset>
                            <legend className="mb-1.5 block text-sm font-medium text-foreground">{t('ll.createRental.typeLegend')}</legend>
                            <div className="grid gap-2.5 sm:grid-cols-2">
                                {propertyTypeOptions.map((option) => {
                                    const selected = form.property_type === option.value;
                                    return (
                                        <label
                                            key={option.value}
                                            className={`flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2.5 transition-colors ${selected ? 'border-primary bg-primary-soft' : 'border-border bg-card hover:bg-muted'}`}
                                        >
                                            <input
                                                type="radio"
                                                name="property_type"
                                                value={option.value}
                                                checked={selected}
                                                onChange={() => onChangeField('property_type')(option.value)}
                                                className="mt-1 accent-[var(--color-primary,#1F3D99)]"
                                            />
                                            <span>
                                                <span className="block text-sm font-medium text-foreground">{option.label}</span>
                                                <span className="block text-xs text-muted-foreground">{propertyTypeHints[option.value]}</span>
                                            </span>
                                        </label>
                                    );
                                })}
                            </div>
                        </fieldset>
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-foreground">{t('ll.createRental.descriptionLabel')} <span className="font-normal text-muted-foreground">{t('ll.createRental.optionalTag')}</span></label>
                            <textarea value={form.description} onChange={(event) => onChangeField('description')(event.target.value)} rows={4} placeholder={t('ll.createRental.descriptionPlaceholder')} className="w-full rounded-md border border-input bg-card px-2.5 py-1.5 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/10" />
                        </div>
                    </div>
                )}

                {currentStep === 2 && (
                    <div className="space-y-4">
                        <div>
                            <h2 className="text-lg font-semibold text-foreground">{t('ll.createRental.step2Heading')}</h2>
                            <p className="mt-1 text-sm text-muted-foreground">{t('ll.createRental.step2Subheading')}</p>
                        </div>
                        <div className="rounded-md bg-amber-50 px-4 py-2.5">
                            <p className="text-sm font-medium text-amber-800">{t('ll.createRental.pendingNoticeTitle')}</p>
                            <p className="mt-0.5 text-xs text-amber-800">{t('ll.createRental.pendingNoticeDesc')}</p>
                        </div>
                        <div className="grid gap-4 md:grid-cols-2">
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-foreground">{t('ll.createRental.cityLabel')} <span className="text-destructive">*</span></label>
                                <Select
                                    value={form.city}
                                    onChange={(event) => onChangeField('city')(event.target.value)}
                                    disabled={locationsLoading}
                                    className="w-full"
                                >
                                    <option value="">{t('ll.createRental.cityPlaceholder')}</option>
                                    {provinces.map((province) => (
                                        <option key={province.code} value={province.name}>
                                            {province.name}
                                        </option>
                                    ))}
                                </Select>
                                {errors.city ? <p className="mt-1 text-xs text-red-800">{errors.city}</p> : null}
                            </div>
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-foreground">{t('ll.createRental.districtLabel')} <span className="text-destructive">*</span></label>
                                <Select value={form.district} onChange={(event) => onChangeField('district')(event.target.value)} disabled={!form.city || locationsLoading} className="w-full">
                                    <option value="">{t('ll.createRental.districtPlaceholder')}</option>
                                    {wardOptions.map((w) => <option key={w.code} value={w.name}>{w.name}</option>)}
                                </Select>
                                {errors.district ? <p className="mt-1 text-xs text-red-800">{errors.district}</p> : null}
                            </div>
                        </div>
                        {oldAddress && <div className="rounded-md border border-border bg-muted px-4 py-2.5 text-sm text-foreground">{t('ll.createRental.oldAddressPrefix')} <strong className="font-medium">{oldAddress.v1District}, {oldAddress.v1Province}</strong> → <strong className="font-medium">{form.district}, {form.city}</strong></div>}
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-foreground">{t('ll.createRental.addressLabel')} <span className="text-destructive">*</span></label>
                            <input value={form.address} onChange={(event) => onChangeField('address')(event.target.value)} placeholder={t('ll.createRental.addressPlaceholder')} className="w-full rounded-md border border-input bg-card px-2.5 py-1.5 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/10" />
                            {errors.address ? <p className="mt-1 text-xs text-red-800">{errors.address}</p> : null}
                        </div>
                        <div className="max-w-sm">
                            <label className="mb-1.5 block text-sm font-medium text-foreground">{t('ll.createRental.availableRoomsLabel')} <span className="text-destructive">*</span></label>
                            <input type="number" min={0} value={form.available_room} onChange={(event) => onChangeField('available_room')(event.target.value)} className="w-full rounded-md border border-input bg-card px-2.5 py-1.5 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/10" />
                            <p className="mt-1 text-xs text-muted-foreground">{t('ll.createRental.availableRoomsHint')}</p>
                            {errors.available_room ? <p className="mt-1 text-xs text-red-800">{errors.available_room}</p> : null}
                        </div>
                    </div>
                )}

                {currentStep === 3 && (
                    <div className="space-y-4">
                        <div>
                            <h2 className="text-lg font-semibold text-foreground">{t('ll.createRental.step3Heading')}</h2>
                            <p className="mt-1 text-sm text-muted-foreground">{t('ll.createRental.step3Subheading')}</p>
                        </div>
                        <div className="rounded-md border border-border bg-muted p-4">
                            <div className="mb-2.5"><h3 className="text-sm font-semibold text-foreground">{t('ll.createRental.photosTitle')}</h3><p className="text-xs text-muted-foreground">{t('ll.createRental.photosHint')}</p></div>
                            <MultiImageUpload label="" value={form.images} onChange={(urls) => onChangeField('images')(urls)} maxImages={10} />
                        </div>
                        <div className="rounded-md border border-border bg-primary-soft p-4">
                            <h3 className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-foreground"><ShieldCheck className="h-4 w-4 text-primary" />{t('ll.createRental.docsTitle')}</h3>
                            <p className="mb-4 text-xs text-muted-foreground">{t('ll.createRental.docsSubtitle')}</p>
                            <div className="grid gap-4 md:grid-cols-2">
                                {(Object.keys(documentLabels) as Array<keyof DocumentsState>).map((key) => {
                                    const { label, required, description, minImages, maxImages } = documentLabels[key];
                                    const hasError = errors[key];
                                    return <div key={key} className={`rounded-md border bg-card p-2.5 ${hasError ? 'border-red-200' : 'border-border'}`}><MultiFileSelect label={`${label}${required ? ' *' : ''}`} value={documents[key]} onChange={(files) => { setDocuments((prev) => ({ ...prev, [key]: files })); setErrors((prev) => ({ ...prev, [key]: undefined })); }} maxFiles={maxImages} /><p className="mt-1 text-xs text-muted-foreground">{description} {minImages > 0 ? t('ll.createRental.minFilesHint', { min: minImages }) : ''}</p>{hasError && <p className="mt-1 text-xs text-red-800">{hasError}</p>}</div>;
                                })}
                            </div>
                        </div>
                        <div className="rounded-md border border-emerald-200 bg-emerald-50 p-4">
                            <h3 className="mb-3 text-sm font-semibold text-emerald-800">{t('ll.createRental.reviewHeading')}</h3>
                            <div className="grid gap-3 text-sm sm:grid-cols-2"><div><span className="text-muted-foreground">{t('ll.createRental.reviewName')}</span><p className="font-medium text-foreground">{form.title || t('ll.shared.common.notEntered')}</p></div><div><span className="text-muted-foreground">{t('ll.createRental.reviewType')}</span><p className="font-medium text-foreground">{propertyTypeOptions.find((option) => option.value === form.property_type)?.label}</p></div><div><span className="text-muted-foreground">{t('ll.createRental.reviewAddress')}</span><p className="font-medium text-foreground">{form.address || t('ll.shared.common.notEntered')}{form.district ? `, ${form.district}` : ''}</p></div><div><span className="text-muted-foreground">{t('ll.createRental.reviewAvailableRooms')}</span><p className="font-medium text-foreground">{form.available_room}</p></div></div>
                        </div>
                    </div>
                )}

                {submitError && <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-4 py-2.5"><p className="text-sm text-red-800">{submitError}</p></div>}

                <div className="mt-6.5 flex flex-wrap items-center justify-between gap-2.5 border-t border-border pt-4">
                    <button type="button" onClick={() => navigate('/rental-management/rentals')} className="inline-flex h-8 items-center rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted">{t('ll.shared.common.cancel')}</button>
                    <div className="flex gap-2">
                        {currentStep > 1 && <button type="button" onClick={goToPreviousStep} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"><ArrowLeft className="h-4 w-4" />{t('ll.shared.common.back')}</button>}
                        {currentStep < 3 ? <button type="button" onClick={goToNextStep} className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover">{t('ll.createRental.continue')}<ArrowRight className="h-4 w-4" /></button> : <button type="submit" disabled={isSubmitting} className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-70"><Check className="h-4 w-4" />{isSubmitting ? t('ll.createRental.submitting') : t('ll.createRental.submit')}</button>}
                    </div>
                </div>
            </form>
        </section>
    );
}
