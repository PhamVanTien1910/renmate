import { useMemo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, FileCheck2, MapPin, PencilLine } from 'lucide-react';
import { MultiImageUpload } from '@/app/components/MultiImageUpload';
import { MultiFileSelect } from '@/app/components/MultiFileSelect';
import { createRentalRequest } from '@/lib/api';
import { useProvinces } from '@/app/hooks/useProvinces';
import { findOldAddress, type OldAddressInfo } from '@/app/constants/v1-v2-mapping';
import { PROPERTY_TYPE_OPTIONS, type PropertyType } from '../shared/types';

interface CreateRentalFormState {
    title: string;
    summary: string;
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

const DOCUMENT_LABELS: Record<keyof DocumentsState, { label: string; required: boolean; description: string; minImages: number; maxImages: number }> = {
    cccd: { label: 'Căn cước công dân', required: true, description: 'Mặt trước và mặt sau', minImages: 2, maxImages: 2 },
    soDo: { label: 'Sổ đỏ / GCN quyền sử dụng đất', required: true, description: 'Các trang cần thiết', minImages: 1, maxImages: 1 },
    gpkd: { label: 'Giấy phép kinh doanh', required: true, description: 'Ảnh chụp rõ nét', minImages: 1, maxImages: 1 },
    other: { label: 'Giấy tờ khác', required: false, description: 'Hợp đồng thuê nhà, ủy quyền...', minImages: 0, maxImages: 5 },
};

const initialDocuments: DocumentsState = {
    cccd: [],
    soDo: [],
    gpkd: [],
    other: [],
};

type FormErrors = Partial<Record<keyof CreateRentalFormState | keyof DocumentsState, string>>;

const initialForm: CreateRentalFormState = {
    title: '',
    summary: '',
    description: '',
    city: 'Thành phố Đà Nẵng',
    district: '',
    address: '',
    property_type: 'boarding_house',
    available_room: '1',
    images: [],
};

export function CreateRentalPage() {
    const navigate = useNavigate();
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
            if (!form.title.trim()) nextErrors.title = 'Tiêu đề là bắt buộc.';
        }

        if (step === undefined || step === 2) {
            if (!form.city.trim()) nextErrors.city = 'Thành phố là bắt buộc.';
            if (!form.district.trim()) nextErrors.district = 'Phường/xã là bắt buộc.';
            if (!form.address.trim()) nextErrors.address = 'Địa chỉ là bắt buộc.';
            if (!Number.isFinite(availableRoomNumber) || availableRoomNumber < 0) {
                nextErrors.available_room = 'Số phòng phải là số nguyên dương.';
            }
        }

        if (step === undefined || step === 3) {
            if (documents.cccd.length < 2) {
                nextErrors.cccd = 'Cần upload đủ 2 ảnh CCCD (mặt trước + mặt sau).';
            }
            if (documents.soDo.length < 1) {
                nextErrors.soDo = 'Sổ đỏ / GCN quyền sử dụng đất là bắt buộc.';
            }
            if (documents.gpkd.length < 1) {
                nextErrors.gpkd = 'Giấy phép kinh doanh là bắt buộc.';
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
                imageUrls: form.images.length > 0 ? form.images : undefined,
                documentFiles: allDocumentFiles.length > 0 ? allDocumentFiles : undefined,
                documentTypes: allDocumentTypes.length > 0 ? allDocumentTypes : undefined,
            });

            navigate('/rental-management/rentals');
        } catch (err) {
            setSubmitError(err instanceof Error ? err.message : 'Tạo bài đăng thất bại');
        } finally {
            setIsSubmitting(false);
        }
    };

    const steps = [
        { number: 1, title: 'Thông tin cơ bản', description: 'Giới thiệu nơi ở', icon: PencilLine },
        { number: 2, title: 'Vị trí & phòng', description: 'Địa chỉ và số lượng', icon: MapPin },
        { number: 3, title: 'Ảnh & xác minh', description: 'Hoàn tất bài đăng', icon: FileCheck2 },
    ];

    return (
        <section className="mx-auto w-full max-w-4xl">
            <header className="mb-6.5">
                <h1 className="text-2xl font-semibold text-foreground">Tạo bài đăng mới</h1>
                <p className="mt-1 text-sm text-muted-foreground">Hoàn thành từng bước để đăng thông tin phòng trọ rõ ràng hơn.</p>
            </header>

            <div className="mb-4 grid grid-cols-3 gap-1.5 rounded-lg border border-border bg-card p-1.5">
                {steps.map(({ number, title, description, icon: Icon }) => {
                    const isActive = currentStep === number;
                    const isComplete = currentStep > number;
                    return (
                        <button
                            key={number}
                            type="button"
                            onClick={() => number < currentStep && setCurrentStep(number)}
                            disabled={number > currentStep}
                            className={`rounded-md px-2.5 py-1.5 text-left transition-colors ${isActive ? 'bg-primary-soft text-foreground' : isComplete ? 'text-foreground hover:bg-muted' : 'cursor-not-allowed text-muted-foreground'}`}
                        >
                            <span className="flex items-center gap-2">
                                {isComplete ? <Check className="h-4 w-4 shrink-0 text-positive" /> : <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />}
                                <span className="min-w-0">
                                    <span className={`block truncate text-sm ${isActive ? 'font-medium' : ''}`}>{title}</span>
                                    <span className="hidden text-xs text-muted-foreground sm:block">{description}</span>
                                </span>
                            </span>
                        </button>
                    );
                })}
            </div>

            <form onSubmit={onSubmit} className="rounded-lg border border-border bg-card p-5">
                {currentStep === 1 && (
                    <div className="space-y-4">
                        <div>
                            <h2 className="text-lg font-semibold text-foreground">Bắt đầu với một tiêu đề thu hút</h2>
                            <p className="mt-1 text-sm text-muted-foreground">Người thuê thường quyết định xem tiếp dựa trên tiêu đề và loại hình.</p>
                        </div>
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-foreground">Tiêu đề *</label>
                            <input value={form.title} onChange={(event) => onChangeField('title')(event.target.value)} placeholder="VD: Maple Residence - gần đại học" className="w-full rounded-md border border-input bg-card px-2.5 py-1.5 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/10" />
                            {errors.title ? <p className="mt-1 text-xs text-red-800">{errors.title}</p> : null}
                        </div>
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-foreground">Loại bất động sản</label>
                            <select value={form.property_type} onChange={(event) => onChangeField('property_type')(event.target.value as PropertyType)} className="w-full rounded-md border border-input bg-card px-2.5 py-1.5 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/10">
                                {PROPERTY_TYPE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                            </select>
                        </div>
                        <div className="grid gap-4 md:grid-cols-2">
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-foreground">Tóm tắt</label>
                                <textarea value={form.summary} onChange={(event) => onChangeField('summary')(event.target.value)} rows={4} placeholder="Mô tả ngắn gọn cho bài đăng" className="w-full rounded-md border border-input bg-card px-2.5 py-1.5 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/10" />
                            </div>
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-foreground">Mô tả chi tiết</label>
                                <textarea value={form.description} onChange={(event) => onChangeField('description')(event.target.value)} rows={4} placeholder="Thông tin về dịch vụ, nội quy, tiện ích..." className="w-full rounded-md border border-input bg-card px-2.5 py-1.5 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/10" />
                            </div>
                        </div>
                    </div>
                )}

                {currentStep === 2 && (
                    <div className="space-y-4">
                        <div>
                            <h2 className="text-lg font-semibold text-foreground">Cho người thuê biết vị trí và quy mô</h2>
                            <p className="mt-1 text-sm text-muted-foreground">Địa chỉ sẽ giúp bài đăng xuất hiện đúng trong kết quả tìm kiếm.</p>
                        </div>
                        <div className="rounded-md bg-amber-50 px-4 py-2.5">
                            <p className="text-sm font-medium text-amber-800">Trạng thái sau khi gửi: Chờ duyệt</p>
                            <p className="mt-0.5 text-xs text-amber-800">Moderator sẽ kiểm tra trước khi bài đăng chuyển sang trạng thái còn phòng.</p>
                        </div>
                        <div className="grid gap-4 md:grid-cols-2">
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-foreground">Tỉnh / Thành phố *</label>
                                <select
                                    value={form.city}
                                    onChange={(event) => onChangeField('city')(event.target.value)}
                                    disabled={locationsLoading}
                                    className="w-full rounded-md border border-input bg-card px-2.5 py-1.5 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/10"
                                >
                                    <option value="">Chọn tỉnh / thành phố</option>
                                    {provinces.map((province) => (
                                        <option key={province.code} value={province.name}>
                                            {province.name}
                                        </option>
                                    ))}
                                </select>
                                {errors.city ? <p className="mt-1 text-xs text-red-800">{errors.city}</p> : null}
                            </div>
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-foreground">Phường / Xã *</label>
                                <select value={form.district} onChange={(event) => onChangeField('district')(event.target.value)} disabled={!form.city || locationsLoading} className="w-full rounded-md border border-input bg-card px-2.5 py-1.5 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/10">
                                    <option value="">Chọn phường / xã</option>
                                    {wardOptions.map((w) => <option key={w.code} value={w.name}>{w.name}</option>)}
                                </select>
                                {errors.district ? <p className="mt-1 text-xs text-red-800">{errors.district}</p> : null}
                            </div>
                        </div>
                        {oldAddress && <div className="rounded-md border border-border bg-muted px-4 py-2.5 text-sm text-foreground">Cập nhật địa chỉ hành chính: <strong className="font-medium">{oldAddress.v1District}, {oldAddress.v1Province}</strong> → <strong className="font-medium">{form.district}, {form.city}</strong></div>}
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-foreground">Địa chỉ chi tiết (đường, số nhà) *</label>
                            <input value={form.address} onChange={(event) => onChangeField('address')(event.target.value)} placeholder="VD: 268 Tây Sơn" className="w-full rounded-md border border-input bg-card px-2.5 py-1.5 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/10" />
                            {errors.address ? <p className="mt-1 text-xs text-red-800">{errors.address}</p> : null}
                        </div>
                        <div className="max-w-sm">
                            <label className="mb-1.5 block text-sm font-medium text-foreground">Số phòng trống *</label>
                            <input type="number" min={0} value={form.available_room} onChange={(event) => onChangeField('available_room')(event.target.value)} className="w-full rounded-md border border-input bg-card px-2.5 py-1.5 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/10" />
                            {errors.available_room ? <p className="mt-1 text-xs text-red-800">{errors.available_room}</p> : null}
                        </div>
                    </div>
                )}

                {currentStep === 3 && (
                    <div className="space-y-4">
                        <div>
                            <h2 className="text-lg font-semibold text-foreground">Thêm ảnh và hoàn tất xác minh</h2>
                            <p className="mt-1 text-sm text-muted-foreground">Ảnh bài đăng hiển thị công khai; giấy tờ chỉ gửi cho moderator kiểm tra.</p>
                        </div>
                        <div className="rounded-md border border-border bg-muted p-4">
                            <div className="mb-2.5"><h3 className="text-sm font-semibold text-foreground">Ảnh bài đăng</h3><p className="text-xs text-muted-foreground">Tối đa 10 ảnh, chọn ảnh sáng và rõ không gian.</p></div>
                            <MultiImageUpload label="" value={form.images} onChange={(urls) => onChangeField('images')(urls)} maxImages={10} />
                        </div>
                        <div className="rounded-md border border-border bg-muted p-4">
                            <h3 className="mb-1 text-sm font-semibold text-foreground">Giấy tờ xác minh</h3>
                            <p className="mb-4 text-xs text-muted-foreground">Thông tin bắt buộc để chứng minh quyền đăng tin. Không hiển thị công khai.</p>
                            <div className="grid gap-4 md:grid-cols-2">
                                {(Object.keys(DOCUMENT_LABELS) as Array<keyof DocumentsState>).map((key) => {
                                    const { label, required, description, minImages, maxImages } = DOCUMENT_LABELS[key];
                                    const hasError = errors[key];
                                    return <div key={key} className={`rounded-md border bg-card p-2.5 ${hasError ? 'border-red-200' : 'border-border'}`}><MultiFileSelect label={`${label}${required ? ' *' : ''}`} value={documents[key]} onChange={(files) => { setDocuments((prev) => ({ ...prev, [key]: files })); setErrors((prev) => ({ ...prev, [key]: undefined })); }} maxFiles={maxImages} /><p className="mt-1 text-xs text-muted-foreground">{description} {minImages > 0 ? `(tối thiểu ${minImages} file)` : ''}</p>{hasError && <p className="mt-1 text-xs text-red-800">{hasError}</p>}</div>;
                                })}
                            </div>
                        </div>
                        <div className="rounded-md border border-border p-4">
                            <h3 className="mb-3 text-sm font-semibold text-foreground">Xem lại thông tin</h3>
                            <div className="grid gap-3 text-sm sm:grid-cols-2"><div><span className="text-muted-foreground">Tiêu đề</span><p className="font-medium text-foreground">{form.title || 'Chưa nhập'}</p></div><div><span className="text-muted-foreground">Loại hình</span><p className="font-medium text-foreground">{PROPERTY_TYPE_OPTIONS.find((option) => option.value === form.property_type)?.label}</p></div><div><span className="text-muted-foreground">Địa chỉ</span><p className="font-medium text-foreground">{form.address || 'Chưa nhập'}{form.district ? `, ${form.district}` : ''}</p></div><div><span className="text-muted-foreground">Phòng trống</span><p className="font-medium text-foreground">{form.available_room}</p></div></div>
                        </div>
                    </div>
                )}

                {submitError && <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-4 py-2.5"><p className="text-sm text-red-800">{submitError}</p></div>}

                <div className="mt-6.5 flex flex-wrap items-center justify-between gap-2.5 border-t border-border pt-4">
                    <button type="button" onClick={() => navigate('/rental-management/rentals')} className="inline-flex h-8 items-center rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted">Hủy</button>
                    <div className="flex gap-2">
                        {currentStep > 1 && <button type="button" onClick={goToPreviousStep} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"><ArrowLeft className="h-4 w-4" />Quay lại</button>}
                        {currentStep < 3 ? <button type="button" onClick={goToNextStep} className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover">Tiếp tục<ArrowRight className="h-4 w-4" /></button> : <button type="submit" disabled={isSubmitting} className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-70"><Check className="h-4 w-4" />{isSubmitting ? 'Đang tạo...' : 'Tạo bài đăng'}</button>}
                    </div>
                </div>
            </form>
        </section>
    );
}
