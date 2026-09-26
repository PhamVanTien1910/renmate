import { useMemo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, FileCheck2, MapPin, PencilLine, UploadCloud } from 'lucide-react';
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
    city: 'Thành phố Hà Nội',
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

    const { getWardsFor, loading: locationsLoading } = useProvinces();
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
            <header className="mb-6">
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Rental workspace</p>
                        <h2 className="text-2xl font-semibold text-slate-900">Tạo bài đăng mới</h2>
                        <p className="mt-1 text-sm text-slate-500">Hoàn thành từng bước để đăng thông tin phòng trọ rõ ràng hơn.</p>
                    </div>
                    <span className="hidden rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500 sm:inline-flex">Bước {currentStep}/3</span>
                </div>
            </header>

            <div className="mb-5 grid grid-cols-3 gap-2 rounded-2xl border border-slate-200 bg-white p-2 sm:gap-3 sm:p-3">
                {steps.map(({ number, title, description, icon: Icon }) => {
                    const isActive = currentStep === number;
                    const isComplete = currentStep > number;
                    return (
                        <button
                            key={number}
                            type="button"
                            onClick={() => number < currentStep && setCurrentStep(number)}
                            disabled={number > currentStep}
                            className={`group rounded-xl p-2 text-left transition-colors sm:p-3 ${isActive ? 'bg-primary text-primary-foreground shadow-sm' : isComplete ? 'bg-primary/10 text-primary hover:bg-primary/15' : 'text-slate-400'}`}
                        >
                            <span className="flex items-center gap-2">
                                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${isActive ? 'bg-white/15 text-primary-foreground' : isComplete ? 'bg-primary text-primary-foreground' : 'bg-slate-100 text-slate-400'}`}>
                                    {isComplete ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                                </span>
                                <span className="min-w-0">
                                    <span className="block truncate text-xs font-semibold sm:text-sm">{title}</span>
                                    <span className={`hidden text-[11px] sm:block ${isActive ? 'text-slate-300' : 'text-slate-400'}`}>{description}</span>
                                </span>
                            </span>
                        </button>
                    );
                })}
            </div>

            <form onSubmit={onSubmit} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                {currentStep === 1 && (
                    <div className="space-y-5">
                        <div>
                            <p className="text-sm font-semibold text-slate-900">Bắt đầu với một tiêu đề thu hút</p>
                            <p className="mt-1 text-sm text-slate-500">Người thuê thường quyết định xem tiếp dựa trên tiêu đề và loại hình.</p>
                        </div>
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-slate-700">Tiêu đề *</label>
                            <input value={form.title} onChange={(event) => onChangeField('title')(event.target.value)} placeholder="VD: Maple Residence - gần đại học" className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none transition focus:border-slate-500 focus:ring-4 focus:ring-slate-100" />
                            {errors.title ? <p className="mt-1 text-xs text-rose-600">{errors.title}</p> : null}
                        </div>
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-slate-700">Loại bất động sản</label>
                            <select value={form.property_type} onChange={(event) => onChangeField('property_type')(event.target.value as PropertyType)} className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none transition focus:border-slate-500 focus:ring-4 focus:ring-slate-100">
                                {PROPERTY_TYPE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                            </select>
                        </div>
                        <div className="grid gap-5 md:grid-cols-2">
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-slate-700">Tóm tắt</label>
                                <textarea value={form.summary} onChange={(event) => onChangeField('summary')(event.target.value)} rows={4} placeholder="Mô tả ngắn gọn cho bài đăng" className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none transition focus:border-slate-500 focus:ring-4 focus:ring-slate-100" />
                            </div>
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-slate-700">Mô tả chi tiết</label>
                                <textarea value={form.description} onChange={(event) => onChangeField('description')(event.target.value)} rows={4} placeholder="Thông tin về dịch vụ, nội quy, tiện ích..." className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none transition focus:border-slate-500 focus:ring-4 focus:ring-slate-100" />
                            </div>
                        </div>
                    </div>
                )}

                {currentStep === 2 && (
                    <div className="space-y-5">
                        <div>
                            <p className="text-sm font-semibold text-slate-900">Cho người thuê biết vị trí và quy mô</p>
                            <p className="mt-1 text-sm text-slate-500">Địa chỉ sẽ giúp bài đăng xuất hiện đúng trong kết quả tìm kiếm.</p>
                        </div>
                        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
                            <p className="text-sm font-medium text-amber-800">Trạng thái sau khi gửi: Chờ duyệt</p>
                            <p className="mt-1 text-xs text-amber-700">Moderator sẽ kiểm tra trước khi bài đăng chuyển sang trạng thái còn phòng.</p>
                        </div>
                        <div className="grid gap-5 md:grid-cols-2">
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-slate-700">Tỉnh / Thành phố *</label>
                                <input value="Thành phố Hà Nội" disabled className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3 py-3 text-sm text-slate-700" />
                            </div>
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-slate-700">Phường / Xã *</label>
                                <select value={form.district} onChange={(event) => onChangeField('district')(event.target.value)} disabled={!form.city || locationsLoading} className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none transition focus:border-slate-500 focus:ring-4 focus:ring-slate-100">
                                    <option value="">Chọn phường / xã</option>
                                    {wardOptions.map((w) => <option key={w.code} value={w.name}>{w.name}</option>)}
                                </select>
                                {errors.district ? <p className="mt-1 text-xs text-rose-600">{errors.district}</p> : null}
                            </div>
                        </div>
                        {oldAddress && <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">Cập nhật địa chỉ hành chính: <strong>{oldAddress.v1District}, {oldAddress.v1Province}</strong> → <strong>{form.district}, {form.city}</strong></div>}
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-slate-700">Địa chỉ chi tiết (đường, số nhà) *</label>
                            <input value={form.address} onChange={(event) => onChangeField('address')(event.target.value)} placeholder="VD: 268 Tây Sơn" className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none transition focus:border-slate-500 focus:ring-4 focus:ring-slate-100" />
                            {errors.address ? <p className="mt-1 text-xs text-rose-600">{errors.address}</p> : null}
                        </div>
                        <div className="max-w-sm">
                            <label className="mb-1.5 block text-sm font-medium text-slate-700">Số phòng trống *</label>
                            <input type="number" min={0} value={form.available_room} onChange={(event) => onChangeField('available_room')(event.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none transition focus:border-slate-500 focus:ring-4 focus:ring-slate-100" />
                            {errors.available_room ? <p className="mt-1 text-xs text-rose-600">{errors.available_room}</p> : null}
                        </div>
                    </div>
                )}

                {currentStep === 3 && (
                    <div className="space-y-6">
                        <div>
                            <p className="text-sm font-semibold text-slate-900">Thêm ảnh và hoàn tất xác minh</p>
                            <p className="mt-1 text-sm text-slate-500">Ảnh bài đăng hiển thị công khai; giấy tờ chỉ gửi cho moderator kiểm tra.</p>
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                            <div className="mb-4 flex items-center gap-3"><span className="rounded-lg bg-white p-2 text-slate-700 shadow-sm"><UploadCloud className="h-5 w-5" /></span><div><h3 className="text-sm font-semibold text-slate-900">Ảnh bài đăng</h3><p className="text-xs text-slate-500">Tối đa 10 ảnh, chọn ảnh sáng và rõ không gian.</p></div></div>
                            <MultiImageUpload label="" value={form.images} onChange={(urls) => onChangeField('images')(urls)} maxImages={10} />
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                            <h3 className="mb-1 text-sm font-semibold text-slate-900">Giấy tờ xác minh</h3>
                            <p className="mb-4 text-xs text-slate-600">Thông tin bắt buộc để chứng minh quyền đăng tin. Không hiển thị công khai.</p>
                            <div className="grid gap-4 md:grid-cols-2">
                                {(Object.keys(DOCUMENT_LABELS) as Array<keyof DocumentsState>).map((key) => {
                                    const { label, required, description, minImages, maxImages } = DOCUMENT_LABELS[key];
                                    const hasError = errors[key];
                                    return <div key={key} className={`rounded-xl border bg-white p-3 ${hasError ? 'border-rose-300' : 'border-slate-200'}`}><MultiFileSelect label={`${label}${required ? ' *' : ''}`} value={documents[key]} onChange={(files) => { setDocuments((prev) => ({ ...prev, [key]: files })); setErrors((prev) => ({ ...prev, [key]: undefined })); }} maxFiles={maxImages} /><p className="mt-1 text-xs text-slate-500">{description} {minImages > 0 ? `(tối thiểu ${minImages} file)` : ''}</p>{hasError && <p className="mt-1 text-xs text-rose-600">{hasError}</p>}</div>;
                                })}
                            </div>
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-white p-4">
                            <h3 className="mb-3 text-sm font-semibold text-slate-900">Xem lại thông tin</h3>
                            <div className="grid gap-3 text-sm sm:grid-cols-2"><div><span className="text-slate-400">Tiêu đề</span><p className="font-medium text-slate-800">{form.title || 'Chưa nhập'}</p></div><div><span className="text-slate-400">Loại hình</span><p className="font-medium text-slate-800">{PROPERTY_TYPE_OPTIONS.find((option) => option.value === form.property_type)?.label}</p></div><div><span className="text-slate-400">Địa chỉ</span><p className="font-medium text-slate-800">{form.address || 'Chưa nhập'}{form.district ? `, ${form.district}` : ''}</p></div><div><span className="text-slate-400">Phòng trống</span><p className="font-medium text-slate-800">{form.available_room}</p></div></div>
                        </div>
                    </div>
                )}

                {submitError && <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3"><p className="text-sm text-rose-700">{submitError}</p></div>}

                <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
                    <button type="button" onClick={() => navigate('/rental-management/rentals')} className="rounded-xl border border-primary/30 px-4 py-2.5 text-sm font-medium text-primary transition hover:bg-primary/5">Hủy</button>
                    <div className="flex gap-3">
                        {currentStep > 1 && <button type="button" onClick={goToPreviousStep} className="inline-flex items-center gap-2 rounded-xl border border-primary/30 px-4 py-2.5 text-sm font-medium text-primary transition hover:bg-primary/5"><ArrowLeft className="h-4 w-4" />Quay lại</button>}
                        {currentStep < 3 ? <button type="button" onClick={goToNextStep} className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground shadow-sm transition hover:bg-primary/90">Tiếp tục<ArrowRight className="h-4 w-4" /></button> : <button type="submit" disabled={isSubmitting} className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground shadow-sm transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-70"><Check className="h-4 w-4" />{isSubmitting ? 'Đang tạo...' : 'Tạo bài đăng'}</button>}
                    </div>
                </div>
            </form>
        </section>
    );
}
