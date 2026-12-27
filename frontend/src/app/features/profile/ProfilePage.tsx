import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { Header } from '@/app/features/home/components';
import {
    User, Heart, Sliders, Loader2, Save, Mail, Phone, Check,
    MapPin, Banknote, Crown, X,
    Users, Calendar, Star,
    ChevronDown,
    CreditCard, AlertCircle, ExternalLink, RefreshCw, Lock,
    CheckCircle2, XCircle, Clock3, ArrowRight, MessageCircle, Flag, Eye,
    Cigarette, CigaretteOff, PawPrint, Laptop, Sparkles, Moon,
    Volume2, UtensilsCrossed, ShieldCheck,
} from 'lucide-react';
import { useAuth } from '@/app/context/useAuth';
import { ImageUpload } from '@/app/components/ImageUpload';
import { useProvinces } from '@/app/hooks/useProvinces';
import {
    updateProfileRequest,
    changePasswordRequest,
    getStoredToken,
    getLifestyleRequest,
    upsertLifestyleRequest,
    getPreferenceRequest,
    upsertPreferenceRequest,
    getMyPreordersRequest,
    getMyBookingsRequest,
    resumePreorderPaymentRequest,
    cancelUnpaidPreorderRequest,
    createFeedbackRequest,
    createReportRequest,
    getFeedbackByRentalPeriodRequest,
    checkRoommateRatingRequest,
    type LifestyleProfileResponse,
    type UserPreferenceResponse,
    type MyPreorderItem,
    type MyBookingItem,
} from '@/lib/api';
import { trackEvent } from '@/lib/analytics';
import { ReviewModal, ViewFeedbackModal, ReportModal } from '@/app/features/booking-history/components';
import { RoommateRatingModal } from './RoommateRatingModal';
import { ImageWithFallback } from '@/app/components/ImageWithFallback';
import type { ReviewData, ReportData, FeedbackStatus } from '@/app/features/booking-history/types';
import { buildBookingReportPayload } from '@/app/features/booking-history/utils';
import type { ProvinceItem, WardItem } from '@/lib/provinces-api';
import { Select } from '@/app/components/Select';

type Tab = 'profile' | 'lifestyle' | 'preference' | 'bookings';

// ─── Option sets (without emoji, crisp descriptions) ──────────────────────────

function getProfileGenderOptions(t: TFunction) {
    return [
        { value: '', label: t('ten.profile.options.gender.placeholder') },
        { value: 'Nam', label: t('ten.profile.options.gender.male') },
        { value: 'Nữ', label: t('ten.profile.options.gender.female') },
        { value: 'Khác', label: t('ten.profile.options.gender.other') },
        { value: 'Không tiết lộ', label: t('ten.profile.options.gender.undisclosed') },
    ];
}

function getSleepScheduleOptions(t: TFunction) {
    return [
        { value: '', label: t('ten.profile.options.sleep.placeholder') },
        { value: 'Sớm (trước 22h)', label: t('ten.profile.options.sleep.early') },
        { value: 'Bình thường (22h-0h)', label: t('ten.profile.options.sleep.normal') },
        { value: 'Khuya (sau 0h)', label: t('ten.profile.options.sleep.late') },
    ];
}

function getSocialLevelOptions(t: TFunction) {
    return [
        { value: '', label: t('ten.profile.options.social.placeholder') },
        { value: 'Thấp', label: t('ten.profile.options.social.low') },
        { value: 'Trung bình', label: t('ten.profile.options.social.medium') },
        { value: 'Cao', label: t('ten.profile.options.social.high') },
    ];
}

function getCleanlinessOptions(t: TFunction) {
    return [
        { value: '', label: t('ten.profile.options.cleanliness.placeholder') },
        { value: 'Rất sạch', label: t('ten.profile.options.cleanliness.veryClean') },
        { value: 'Bình thường', label: t('ten.profile.options.cleanliness.normal') },
        { value: 'Không quan tâm', label: t('ten.profile.options.cleanliness.relaxed') },
    ];
}

function getNoiseToleranceOptions(t: TFunction) {
    return [
        { value: '', label: t('ten.profile.options.noise.placeholder') },
        { value: 'Thấp', label: t('ten.profile.options.noise.low') },
        { value: 'Trung bình', label: t('ten.profile.options.noise.medium') },
        { value: 'Cao', label: t('ten.profile.options.noise.high') },
    ];
}

function getGuestFrequencyOptions(t: TFunction) {
    return [
        { value: '', label: t('ten.profile.options.guest.placeholder') },
        { value: 'Không bao giờ', label: t('ten.profile.options.guest.never') },
        { value: 'Hiếm', label: t('ten.profile.options.guest.rarely') },
        { value: 'Thỉnh thoảng', label: t('ten.profile.options.guest.sometimes') },
    ];
}

function getCookingFrequencyOptions(t: TFunction) {
    return [
        { value: '', label: t('ten.profile.options.cooking.placeholder') },
        { value: 'không nấu', label: t('ten.profile.options.cooking.none') },
        { value: 'ít', label: t('ten.profile.options.cooking.rarely') },
        { value: 'thường xuyên', label: t('ten.profile.options.cooking.often') },
    ];
}

function getRoomTypeOptions(t: TFunction) {
    return [
        { value: '', label: t('ten.profile.options.roomType.placeholder') },
        { value: 'PRIVATE', label: t('ten.profile.options.roomType.private') },
        { value: 'SHARED', label: t('ten.profile.options.roomType.shared') },
        { value: 'STUDIO', label: t('ten.profile.options.roomType.studio') },
        { value: 'APARTMENT', label: t('ten.profile.options.roomType.apartment') },
    ];
}

function getPreferredGenderOptions(t: TFunction) {
    return [
        { value: '', label: t('ten.profile.options.gender.any') },
        { value: 'Nam', label: t('ten.profile.options.gender.male') },
        { value: 'Nữ', label: t('ten.profile.options.gender.female') },
    ];
}

function getInterestSuggestions(t: TFunction) {
    return [
        { value: 'Công nghệ', label: t('ten.profile.options.interests.tech') },
        { value: 'Đọc sách', label: t('ten.profile.options.interests.reading') },
        { value: 'Thể thao', label: t('ten.profile.options.interests.sports') },
        { value: 'Âm nhạc', label: t('ten.profile.options.interests.music') },
        { value: 'Du lịch', label: t('ten.profile.options.interests.travel') },
        { value: 'Gaming', label: t('ten.profile.options.interests.gaming') },
        { value: 'Phim ảnh', label: t('ten.profile.options.interests.movies') },
        { value: 'Yoga', label: t('ten.profile.options.interests.yoga') },
        { value: 'Chạy bộ', label: t('ten.profile.options.interests.running') },
        { value: 'Nhiếp ảnh', label: t('ten.profile.options.interests.photography') },
        { value: 'Cà phê', label: t('ten.profile.options.interests.coffee') },
    ];
}

// ─── Shared UI helpers ───────────────────────────────────────────────────────

const inputClass =
    'w-full h-9 px-3 bg-card border border-input rounded-md text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors text-sm';
const labelClass = 'block text-xs font-semibold text-foreground mb-1.5';

function SectionCard({ icon, title, subtitle, children }: {
    icon?: React.ReactNode;
    title: string;
    subtitle?: string;
    children: React.ReactNode;
}) {
    return (
        <div className="rounded-xl border border-border bg-card">
            <div className="px-5 pt-5 pb-1">
                <div className="flex items-center gap-2">
                    {icon && <span className="text-primary">{icon}</span>}
                    <h3 className="text-base font-semibold text-foreground">{title}</h3>
                </div>
                {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
            </div>
            <div className="p-5 space-y-4">{children}</div>
        </div>
    );
}

function ToggleSwitch({ checked, onChange, label, description, disabled, icon }: {
    checked: boolean;
    onChange: (v: boolean) => void;
    label: string;
    description?: string;
    disabled?: boolean;
    icon?: React.ReactNode;
}) {
    return (
        <label className={`flex items-center justify-between gap-4 py-2 ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer group'}`}>
            <div className="flex items-start gap-2.5 min-w-0">
                {icon && <span className="mt-0.5 text-muted-foreground group-hover:text-primary transition-colors">{icon}</span>}
                <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">{label}</p>
                    {description && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
                </div>
            </div>
            <div
                onClick={() => !disabled && onChange(!checked)}
                className={`relative shrink-0 w-10 h-5 rounded-full transition-colors ${checked ? 'bg-primary' : 'bg-input'}`}
            >
                <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform ${checked ? 'translate-x-5' : 'translate-x-0'}`} />
            </div>
        </label>
    );
}

type PreferenceFormState = ReturnType<typeof toPreferenceForm>;

function PreferredDistrictsField({ preference, setPreference }: {
    preference: PreferenceFormState;
    setPreference: React.Dispatch<React.SetStateAction<PreferenceFormState>>;
}) {
    const { t } = useTranslation();
    const [selectedProvince, setSelectedProvince] = useState('');
    const [open, setOpen] = useState(false);
    const { provinces, getWardsFor } = useProvinces();
    const wardList = selectedProvince ? getWardsFor(selectedProvince) : [];
    const preferredSet = new Set(
        (preference.preferred_districts ?? '').split(',').map((s: string) => s.trim()).filter(Boolean)
    );

    const toggleWard = (wardName: string) => {
        const next = new Set(preferredSet);
        if (next.has(wardName)) next.delete(wardName);
        else next.add(wardName);
        setPreference((p) => ({ ...p, preferred_districts: Array.from(next).join(', ') }));
    };

    return (
        <div className="space-y-2">
            {preferredSet.size > 0 && (
                <div className="flex flex-wrap gap-1.5">
                    {Array.from(preferredSet).map((ward) => (
                        <div key={ward} className="inline-flex items-center gap-1 bg-primary-soft text-primary px-2.5 py-0.5 rounded-md text-xs font-medium">
                            {ward}
                            <button type="button" onClick={() => toggleWard(ward)} className="hover:bg-primary/20 rounded p-0.5">
                                <X className="w-3 h-3" />
                            </button>
                        </div>
                    ))}
                </div>
            )}
            <button
                type="button"
                onClick={() => setOpen(!open)}
                className="w-full flex items-center justify-between h-9 px-3 bg-card border border-input rounded-md text-sm text-muted-foreground hover:border-primary/50 transition-colors"
            >
                <span className="flex items-center gap-2"><MapPin className="w-4 h-4 text-primary" /> {t('ten.profile.preference.selectAreasBtn')}</span>
                <ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>
            {open && (
                <div className="border border-border rounded-lg bg-card p-4 space-y-3">
                    <Select value={selectedProvince} onChange={(e) => setSelectedProvince(e.target.value)} className="w-full">
                        <option value="">{t('ten.profile.preference.selectProvince')}</option>
                        {provinces.map((p: ProvinceItem) => (
                            <option key={p.code} value={p.name}>{p.name}</option>
                        ))}
                    </Select>
                    {wardList.length > 0 && (
                        <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto pt-1">
                            {wardList.map((w: WardItem) => (
                                <label key={w.code} className="flex items-center gap-1.5 cursor-pointer text-xs p-1 rounded hover:bg-muted">
                                    <input
                                        type="checkbox"
                                        checked={preferredSet.has(w.name)}
                                        onChange={() => toggleWard(w.name)}
                                        className="rounded border-input text-primary accent-[#1F3D99]"
                                    />
                                    <span>{w.name}</span>
                                </label>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

// ─── Form state mappers ──────────────────────────────────────────────────────

function toLifestyleForm(p: LifestyleProfileResponse | null) {
    const defaults = {
        smoking: false, drinking: false, pets_allowed: false, work_from_home: false,
        sleep_schedule: '', wake_time: '', bedtime: '', quiet_hours_preference: '', temperature_preference: '',
        social_level: '', cleanliness: '', noise_tolerance: '',
        occupation_type: '', cooking_frequency: '', guest_frequency: '',
        interests: '', languages: '', deal_breakers: '',
    };
    if (!p) return defaults;
    return {
        smoking: !!p.smoking, drinking: !!p.drinking, pets_allowed: !!p.pets_allowed, work_from_home: !!p.work_from_home,
        sleep_schedule: p.sleep_schedule ?? '', wake_time: p.wake_time ?? '', bedtime: p.bedtime ?? '',
        quiet_hours_preference: p.quiet_hours_preference ?? '', temperature_preference: p.temperature_preference ?? '',
        social_level: p.social_level ?? '',
        cleanliness: p.cleanliness ?? '', noise_tolerance: p.noise_tolerance ?? '',
        occupation_type: p.occupation_type ?? '', cooking_frequency: p.cooking_frequency ?? '',
        guest_frequency: p.guest_frequency ?? '',
        interests: (p.interests ?? []).filter(i => i !== 'Nấu ăn').join(', '),
        languages: (p.languages ?? []).join(', '),
        deal_breakers: (p as unknown as { deal_breakers?: string }).deal_breakers ?? '',
    };
}

function toPreferenceForm(p: UserPreferenceResponse | null) {
    const defaults = {
        budget_min: '' as number | '', budget_max: '' as number | '',
        preferredLocation: '', preferred_districts: '',
        preferred_city: '', preferred_ward: '',
        room_type: '', preferred_amenities: '', must_have_amenities: '',
        preferred_lease_months: '' as number | '', move_in_date_min: '', move_in_date_max: '',
        max_distance_km: '' as number | '', transport_nearby: null as boolean | null, pet_friendly: null as boolean | null,
        preferred_gender: '',
        preferred_roommate_age_min: '' as number | '', preferred_roommate_age_max: '' as number | '',
        lifestyle_match_weight: '' as number | '', safety_priority: '' as number | '',
    };
    if (!p) return defaults;
    const districts = p.preferred_districts ?? [];
    return {
        budget_min: p.budget_min ?? ('' as number | ''), budget_max: p.budget_max ?? ('' as number | ''),
        preferredLocation: p.preferredLocation ?? '',
        preferred_districts: districts.join(', '),
        preferred_city: '',
        preferred_ward: districts[0] ?? '',
        room_type: p.room_type ?? '', preferred_amenities: (p.preferred_amenities ?? []).join(', '),
        must_have_amenities: (p.must_have_amenities ?? []).join(', '),
        preferred_lease_months: (p.preferred_lease_months ?? '') as number | '',
        move_in_date_min: p.move_in_date_min ?? '', move_in_date_max: p.move_in_date_max ?? '',
        max_distance_km: (p.max_distance_km ?? '') as number | '',
        transport_nearby: p.transport_nearby ?? null, pet_friendly: p.pet_friendly ?? null,
        preferred_gender: p.preferred_gender ?? '',
        preferred_roommate_age_min: (p.preferred_roommate_age_min ?? '') as number | '',
        preferred_roommate_age_max: (p.preferred_roommate_age_max ?? '') as number | '',
        lifestyle_match_weight: (p.lifestyle_match_weight ?? '') as number | '',
        safety_priority: (p.safety_priority ?? '') as number | '',
    };
}

// ─── Main page ───────────────────────────────────────────────────────────────

export function ProfilePage() {
    const navigate = useNavigate();
    const { user, refreshUser } = useAuth();
    const { t } = useTranslation();
    const profileGenderOptions = useMemo(() => getProfileGenderOptions(t), [t]);
    const sleepScheduleOptions = useMemo(() => getSleepScheduleOptions(t), [t]);
    const socialLevelOptions = useMemo(() => getSocialLevelOptions(t), [t]);
    const cleanlinessOptions = useMemo(() => getCleanlinessOptions(t), [t]);
    const noiseToleranceOptions = useMemo(() => getNoiseToleranceOptions(t), [t]);
    const guestFrequencyOptions = useMemo(() => getGuestFrequencyOptions(t), [t]);
    const cookingFrequencyOptions = useMemo(() => getCookingFrequencyOptions(t), [t]);
    const roomTypeOptions = useMemo(() => getRoomTypeOptions(t), [t]);
    const preferredGenderOptions = useMemo(() => getPreferredGenderOptions(t), [t]);
    const interestSuggestions = useMemo(() => getInterestSuggestions(t), [t]);
    const [searchParams, setSearchParams] = useSearchParams();
    const initialTab = (searchParams.get('tab') as Tab) || 'profile';
    const [tab, setTab] = useState<Tab>(['profile', 'lifestyle', 'preference', 'bookings'].includes(initialTab) ? initialTab : 'profile');

    useEffect(() => {
        const queryTab = searchParams.get('tab') as Tab;
        if (queryTab && ['profile', 'lifestyle', 'preference', 'bookings'].includes(queryTab) && queryTab !== tab) {
            setTab(queryTab);
        }
    }, [searchParams]);

    const [profileForm, setProfileForm] = useState({ fullName: '', phone: '', avatarUrl: '', gender: '' });
    const [profileSaving, setProfileSaving] = useState(false);
    const [profileError, setProfileError] = useState<string | null>(null);
    const [profileSuccess, setProfileSuccess] = useState(false);

    const canChangePassword = typeof window !== 'undefined' && !!getStoredToken();
    const [pwCurrent, setPwCurrent] = useState('');
    const [pwNew, setPwNew] = useState('');
    const [pwConfirm, setPwConfirm] = useState('');
    const [pwSaving, setPwSaving] = useState(false);
    const [pwError, setPwError] = useState<string | null>(null);
    const [pwFieldErrors, setPwFieldErrors] = useState<string[]>([]);
    const [pwSuccess, setPwSuccess] = useState(false);

    const [lifestyle, setLifestyle] = useState(toLifestyleForm(null));
    const [lifestyleLoading, setLifestyleLoading] = useState(true);
    const [lifestyleSaving, setLifestyleSaving] = useState(false);
    const [lifestyleError, setLifestyleError] = useState<string | null>(null);
    const [lifestyleSuccess, setLifestyleSuccess] = useState(false);

    const [preference, setPreference] = useState(toPreferenceForm(null));
    const [preferenceLoading, setPreferenceLoading] = useState(true);
    const [preferenceSaving, setPreferenceSaving] = useState(false);
    const [preferenceError, setPreferenceError] = useState<string | null>(null);
    const [preferenceSuccess, setPreferenceSuccess] = useState(false);

    const isTenant = !user?.role || user.role.toUpperCase() === 'TENANT';
    const canUpgradeVip = user != null && (user.role === 'TENANT' || user.role === 'LANDLORD') && user.isVip !== true;

    // Bookings & payments state
    const [preorders, setPreorders] = useState<MyPreorderItem[]>([]);
    const [bookings, setBookings] = useState<MyBookingItem[]>([]);
    const [bookingsLoading, setBookingsLoading] = useState(false);
    const [bookingsError, setBookingsError] = useState<string | null>(null);

    // Review / Report modal state
    type ModalState = 'none' | 'review' | 'viewFeedback' | 'report';
    const [modalState, setModalState] = useState<ModalState>('none');
    const [selectedBookingItem, setSelectedBookingItem] = useState<MyBookingItem | null>(null);
    const [viewFeedbackData, setViewFeedbackData] = useState<{
        rating: number; comment: string | null;
        cleanlinessRating?: number | null; locationRating?: number | null;
        valueRating?: number | null; landlordRating?: number | null;
        status: FeedbackStatus; moderatorNote?: string | null;
    } | null>(null);

    useEffect(() => {
        if (user) {
            setProfileForm({
                fullName: user.fullName ?? '',
                phone: user.phone ?? '',
                avatarUrl: user.avatarUrl ?? '',
                gender: user.gender ?? '',
            });
        }
    }, [user]);

    useEffect(() => {
        getLifestyleRequest()
            .then((r) => setLifestyle(toLifestyleForm(r.profile ?? null)))
            .catch(() => setLifestyleError(t('common.error')))
            .finally(() => setLifestyleLoading(false));
    }, [t]);

    useEffect(() => {
        getPreferenceRequest()
            .then((r) => setPreference(toPreferenceForm(r.preference ?? null)))
            .catch(() => setPreferenceError(t('common.error')))
            .finally(() => setPreferenceLoading(false));
    }, [t]);

    // Profile completion computation
    const completionPercent = useMemo(() => {
        let score = 0;
        let total = 8;
        if (profileForm.fullName.trim()) score++;
        if (profileForm.phone.trim()) score++;
        if (profileForm.gender.trim()) score++;
        if (profileForm.avatarUrl.trim() || user?.avatarUrl) score++;
        if (lifestyle.sleep_schedule) score++;
        if (lifestyle.cleanliness) score++;
        if (preference.budget_max) score++;
        if (preference.preferred_districts) score++;
        return Math.round((score / total) * 100);
    }, [profileForm, lifestyle, preference, user]);

    const handleSaveProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        setProfileError(null); setProfileSuccess(false); setProfileSaving(true);
        try {
            await updateProfileRequest({
                fullName: profileForm.fullName.trim(),
                phone: profileForm.phone.trim() || undefined,
                avatarUrl: profileForm.avatarUrl.trim() || undefined,
                gender: profileForm.gender.trim() || null,
            });
            await refreshUser();
            setProfileSuccess(true);
            setTimeout(() => setProfileSuccess(false), 3000);
        } catch (err) {
            setProfileError(err instanceof Error ? err.message : t('common.error'));
        } finally {
            setProfileSaving(false);
        }
    };

    const handleChangePassword = async (e: React.FormEvent) => {
        e.preventDefault();
        setPwError(null);
        setPwFieldErrors([]);
        setPwSuccess(false);
        setPwSaving(true);
        try {
            await changePasswordRequest({
                currentPassword: pwCurrent,
                newPassword: pwNew,
                confirmNewPassword: pwConfirm,
            });
            setPwCurrent('');
            setPwNew('');
            setPwConfirm('');
            setPwSuccess(true);
            setTimeout(() => setPwSuccess(false), 4000);
        } catch (err) {
            const e = err as Error & { errors?: string[] };
            setPwError(e.message || t('common.error'));
            if (Array.isArray(e.errors) && e.errors.length > 0) setPwFieldErrors(e.errors);
        } finally {
            setPwSaving(false);
        }
    };

    const handleSaveLifestyle = async (e: React.FormEvent) => {
        e.preventDefault();
        setLifestyleError(null); setLifestyleSuccess(false); setLifestyleSaving(true);
        try {
            await upsertLifestyleRequest({
                smoking: lifestyle.smoking, drinking: lifestyle.drinking,
                pets_allowed: lifestyle.pets_allowed, work_from_home: lifestyle.work_from_home,
                sleep_schedule: lifestyle.sleep_schedule || null,
                wake_time: lifestyle.wake_time || null, bedtime: lifestyle.bedtime || null,
                quiet_hours_preference: lifestyle.quiet_hours_preference || null,
                temperature_preference: lifestyle.temperature_preference || null,
                social_level: lifestyle.social_level || null,
                cleanliness: lifestyle.cleanliness || null, noise_tolerance: lifestyle.noise_tolerance || null,
                occupation_type: lifestyle.occupation_type || null,
                cooking_frequency: lifestyle.cooking_frequency || null,
                guest_frequency: lifestyle.guest_frequency || null,
                interests: lifestyle.interests ? lifestyle.interests.split(',').map((s) => s.trim()).filter(Boolean) : [],
                languages: lifestyle.languages ? lifestyle.languages.split(',').map((s) => s.trim()).filter(Boolean) : [],
            });
            setLifestyleSuccess(true);
            setTimeout(() => setLifestyleSuccess(false), 3000);
        } catch (err) {
            setLifestyleError(err instanceof Error ? err.message : t('common.error'));
        } finally {
            setLifestyleSaving(false);
        }
    };

    const handleSavePreference = async (e: React.FormEvent) => {
        e.preventDefault();
        setPreferenceError(null); setPreferenceSuccess(false); setPreferenceSaving(true);
        try {
            await upsertPreferenceRequest({
                budget_min: preference.budget_min === '' ? null : Number(preference.budget_min),
                budget_max: preference.budget_max === '' ? null : Number(preference.budget_max),
                preferredLocation: preference.preferredLocation || null,
                preferred_districts: preference.preferred_districts ? preference.preferred_districts.split(',').map((s) => s.trim()).filter(Boolean) : [],
                room_type: preference.room_type || null,
                preferred_amenities: preference.preferred_amenities ? preference.preferred_amenities.split(',').map((s) => s.trim()).filter(Boolean) : [],
                must_have_amenities: preference.must_have_amenities ? preference.must_have_amenities.split(',').map((s) => s.trim()).filter(Boolean) : [],
                preferred_lease_months: preference.preferred_lease_months === '' ? null : Number(preference.preferred_lease_months),
                move_in_date_min: preference.move_in_date_min || null,
                move_in_date_max: preference.move_in_date_max || null,
                max_distance_km: preference.max_distance_km === '' ? null : Number(preference.max_distance_km),
                transport_nearby: preference.transport_nearby,
                pet_friendly: preference.pet_friendly,
                preferred_gender: preference.preferred_gender || null,
                preferred_roommate_age_min: preference.preferred_roommate_age_min === '' ? null : Number(preference.preferred_roommate_age_min),
                preferred_roommate_age_max: preference.preferred_roommate_age_max === '' ? null : Number(preference.preferred_roommate_age_max),
                lifestyle_match_weight: preference.lifestyle_match_weight === '' ? null : Number(preference.lifestyle_match_weight),
                safety_priority: preference.safety_priority === '' ? null : Number(preference.safety_priority),
            });
            setPreferenceSuccess(true);
            setTimeout(() => setPreferenceSuccess(false), 3000);
        } catch (err) {
            setPreferenceError(err instanceof Error ? err.message : t('common.error'));
        } finally {
            setPreferenceSaving(false);
        }
    };

    const loadBookings = async () => {
        if (!isTenant) return;
        setBookingsLoading(true);
        setBookingsError(null);
        try {
            const [preordersRes, bookingsRes] = await Promise.all([
                getMyPreordersRequest({ limit: 50 }),
                getMyBookingsRequest(),
            ]);
            setPreorders(preordersRes.data);
            setBookings(bookingsRes.data);
        } catch (err) {
            setBookingsError(err instanceof Error ? err.message : t('common.error'));
        } finally {
            setBookingsLoading(false);
        }
    };

    useEffect(() => {
        if (tab === 'bookings') {
            loadBookings();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tab]);

    const avatarUrl = profileForm.avatarUrl?.trim() || user?.avatarUrl;
    const tabs: { id: Tab; label: string; icon: typeof User }[] = [
        { id: 'profile', label: t('ten.profile.tabs.profile'), icon: User },
        { id: 'lifestyle', label: t('ten.profile.tabs.lifestyle'), icon: Heart },
        { id: 'preference', label: t('ten.profile.tabs.preference'), icon: Sliders },
        ...(isTenant ? [{ id: 'bookings' as Tab, label: t('ten.profile.tabs.bookings'), icon: CreditCard }] : []),
    ];

    return (
        <div className="min-h-dvh bg-background text-foreground flex flex-col font-sans">
            <Header onLogin={() => navigate('/login')} onRegister={() => navigate('/register')} />

            <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 w-full space-y-6">

                {/* Profile Header Card */}
                <div className="bg-card rounded-xl border border-border p-5">
                    <div className="flex flex-col sm:flex-row items-center sm:items-start justify-between gap-5">
                        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 text-center sm:text-left min-w-0">
                            <div className="shrink-0 relative">
                                <ImageWithFallback
                                    src={avatarUrl || '/avatar-facebook-mac-dinh.jpg'}
                                    alt={user?.fullName || 'Avatar'}
                                    className="w-18 h-18 rounded-xl object-cover border border-border"
                                />
                                {user?.isVip && (
                                    <span className="absolute -bottom-1 -right-1 p-1 bg-amber-500 text-white rounded-full" title={t('ten.profile.header.vipTitle')}>
                                        <Crown className="w-3 h-3" />
                                    </span>
                                )}
                            </div>

                            <div className="min-w-0 space-y-1">
                                <div className="flex items-center gap-2 justify-center sm:justify-start flex-wrap">
                                    <h1 className="text-xl sm:text-2xl font-bold text-foreground truncate">
                                        {user?.fullName || t('profile.noName')}
                                    </h1>
                                    <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                                </div>

                                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground justify-center sm:justify-start">
                                    <span className="flex items-center gap-1 truncate">
                                        <Mail className="w-3.5 h-3.5 shrink-0" />
                                        <span className="truncate">{user?.email || t('ten.profile.header.notUpdated')}</span>
                                    </span>
                                    {user?.phone && (
                                        <span className="flex items-center gap-1">
                                            <Phone className="w-3.5 h-3.5 shrink-0" />
                                            <span>{user.phone}</span>
                                        </span>
                                    )}
                                </div>

                                <div className="flex flex-wrap items-center gap-2 pt-1 justify-center sm:justify-start">
                                    <span className="px-2.5 py-0.5 rounded-md text-xs font-medium bg-muted text-foreground">
                                        {user?.role === 'LANDLORD' ? t('ten.profile.header.roleLandlord') : t('ten.profile.header.roleTenant')}
                                    </span>

                                    {canUpgradeVip ? (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                trackEvent('vip_cta_clicked', { source: 'profile' });
                                                navigate('/vip-plans?source=profile');
                                            }}
                                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-amber-50 text-xs font-semibold text-amber-800 hover:bg-amber-100 border border-amber-200 transition-colors"
                                        >
                                            <Crown className="w-3 h-3 text-amber-600" />
                                            {t('ten.profile.header.upgradeVip')}
                                        </button>
                                    ) : (
                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-emerald-50 text-xs font-semibold text-emerald-800 border border-emerald-200">
                                            <Crown className="w-3 h-3 text-emerald-600" />
                                            {t('ten.profile.header.vipMember')}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Profile Completion Indicator */}
                        <div className="w-full sm:w-48 bg-muted/50 border border-border/80 rounded-lg p-3 shrink-0 text-left">
                            <div className="flex items-center justify-between text-xs mb-1">
                                <span className="text-muted-foreground font-medium">{t('ten.profile.header.completionLabel')}</span>
                                <span className="font-bold tabular-nums text-foreground">{completionPercent}%</span>
                            </div>
                            <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-primary transition-[width] duration-300"
                                    style={{ width: `${completionPercent}%` }}
                                />
                            </div>
                            <p className="text-[11px] text-muted-foreground mt-1.5 leading-tight">
                                {completionPercent >= 80 ? t('ten.profile.header.completionFull') : t('ten.profile.header.completionHint')}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Tab Navigation */}
                <div className="flex items-center gap-1 border-b border-border overflow-x-auto scrollbar-none">
                    {tabs.map((item) => (
                        <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                                setTab(item.id);
                                setSearchParams({ tab: item.id });
                            }}
                            className={`flex items-center gap-2 h-10 px-4 text-xs font-medium border-b-2 transition-colors shrink-0 ${tab === item.id
                                ? 'border-primary text-foreground font-semibold'
                                : 'border-transparent text-muted-foreground hover:text-foreground'
                                }`}
                        >
                            <item.icon className="w-4 h-4" />
                            <span>{item.label}</span>
                        </button>
                    ))}
                </div>

                {/* ── PROFILE TAB ── */}
                {tab === 'profile' && (
                    <div className="space-y-5">
                        <SectionCard
                            icon={<User className="w-4 h-4" />}
                            title={t('ten.profile.basic.title')}
                            subtitle={t('ten.profile.basic.subtitle')}
                        >
                            <form onSubmit={handleSaveProfile} className="space-y-4">
                                {profileError && (
                                    <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 text-xs">
                                        {profileError}
                                    </div>
                                )}
                                {profileSuccess && (
                                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs flex items-center gap-2">
                                        <Check className="w-4 h-4 shrink-0 text-emerald-600" />
                                        <span>{t('ten.profile.basic.saved')}</span>
                                    </div>
                                )}

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className={labelClass}>{t('ten.profile.basic.fullName')}</label>
                                        <input
                                            value={profileForm.fullName}
                                            onChange={(e) => setProfileForm((f) => ({ ...f, fullName: e.target.value }))}
                                            className={inputClass}
                                            placeholder={t('ten.profile.basic.fullNamePlaceholder')}
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label className={labelClass}>{t('ten.profile.basic.phone')}</label>
                                        <div className="relative">
                                            <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                            <input
                                                type="tel"
                                                value={profileForm.phone}
                                                onChange={(e) => setProfileForm((f) => ({ ...f, phone: e.target.value }))}
                                                placeholder="0912 345 678"
                                                className={`${inputClass} pl-9`}
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className={labelClass}>{t('ten.profile.basic.gender')}</label>
                                        <Select
                                            value={profileForm.gender}
                                            onChange={(e) => setProfileForm((f) => ({ ...f, gender: e.target.value }))}
                                            className="w-full"
                                        >
                                            {profileGenderOptions.map((o) => (
                                                <option key={o.value || 'empty'} value={o.value}>{o.label}</option>
                                            ))}
                                        </Select>
                                    </div>

                                    <div>
                                        <label className={labelClass}>{t('ten.profile.basic.email')}</label>
                                        <input
                                            type="email"
                                            value={user?.email ?? ''}
                                            disabled
                                            className="w-full h-9 px-3 bg-muted border border-border rounded-md text-muted-foreground cursor-not-allowed text-sm"
                                        />
                                    </div>
                                </div>

                                <div className="pt-2">
                                    <ImageUpload
                                        label={t('ten.profile.basic.avatar')}
                                        value={profileForm.avatarUrl}
                                        onChange={(url) => setProfileForm((f) => ({ ...f, avatarUrl: url }))}
                                        placeholder={t('ten.profile.basic.avatarPlaceholder')}
                                        previewClassName="w-16 h-16 rounded-xl object-cover"
                                    />
                                </div>

                                <div className="flex justify-end pt-2">
                                    <button
                                        type="submit"
                                        disabled={profileSaving}
                                        className="flex items-center gap-2 h-9 px-4 bg-primary text-white rounded-md font-semibold text-xs hover:bg-primary-hover disabled:opacity-60 transition-colors"
                                    >
                                        {profileSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                                        <span>{t('ten.profile.basic.save')}</span>
                                    </button>
                                </div>
                            </form>
                        </SectionCard>

                        {/* Password Section */}
                        {canChangePassword ? (
                            <SectionCard
                                icon={<Lock className="w-4 h-4" />}
                                title={t('ten.profile.password.title')}
                                subtitle={t('ten.profile.password.subtitle')}
                            >
                                <form onSubmit={handleChangePassword} className="space-y-4">
                                    {pwSuccess && (
                                        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs flex items-center gap-2">
                                            <Check className="w-4 h-4 shrink-0 text-emerald-600" />
                                            <span>{t('ten.profile.password.saved')}</span>
                                        </div>
                                    )}
                                    {pwError && (
                                        <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-xs">
                                            {pwError}
                                        </div>
                                    )}
                                    {pwFieldErrors.length > 0 && (
                                        <ul className="list-disc pl-5 text-xs text-rose-700 space-y-0.5">
                                            {pwFieldErrors.map((msg) => <li key={msg}>{msg}</li>)}
                                        </ul>
                                    )}

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                        <div>
                                            <label className={labelClass}>{t('ten.profile.password.current')}</label>
                                            <input
                                                type="password"
                                                autoComplete="current-password"
                                                value={pwCurrent}
                                                onChange={(e) => setPwCurrent(e.target.value)}
                                                className={inputClass}
                                                required
                                            />
                                        </div>
                                        <div>
                                            <label className={labelClass}>{t('ten.profile.password.new')}</label>
                                            <input
                                                type="password"
                                                autoComplete="new-password"
                                                value={pwNew}
                                                onChange={(e) => setPwNew(e.target.value)}
                                                className={inputClass}
                                                required
                                            />
                                        </div>
                                        <div>
                                            <label className={labelClass}>{t('ten.profile.password.confirm')}</label>
                                            <input
                                                type="password"
                                                autoComplete="new-password"
                                                value={pwConfirm}
                                                onChange={(e) => setPwConfirm(e.target.value)}
                                                className={inputClass}
                                                required
                                            />
                                        </div>
                                    </div>

                                    <div className="flex justify-end pt-2">
                                        <button
                                            type="submit"
                                            disabled={pwSaving}
                                            className="flex items-center gap-2 h-9 px-4 bg-primary text-white rounded-md font-semibold text-xs hover:bg-primary-hover disabled:opacity-60 transition-colors"
                                        >
                                            {pwSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Lock className="w-3.5 h-3.5" />}
                                            <span>{t('ten.profile.password.submit')}</span>
                                        </button>
                                    </div>
                                </form>
                            </SectionCard>
                        ) : (
                            <div className="rounded-xl border border-border bg-muted/40 p-4 text-xs text-muted-foreground flex items-center gap-2">
                                <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
                                <span>{t('ten.profile.password.oauthNote')}</span>
                            </div>
                        )}
                    </div>
                )}

                {/* ── LIFESTYLE TAB ── */}
                {tab === 'lifestyle' && (
                    <div className="space-y-5">
                        {lifestyleLoading ? (
                            <div className="p-16 text-center text-xs text-muted-foreground flex flex-col items-center justify-center gap-2">
                                <Loader2 className="w-5 h-5 animate-spin text-primary" />
                                <span>{t('ten.profile.lifestyle.loading')}</span>
                            </div>
                        ) : (
                            <form onSubmit={handleSaveLifestyle} className="space-y-5">
                                {lifestyleError && (
                                    <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-xs">
                                        {lifestyleError}
                                    </div>
                                )}
                                {lifestyleSuccess && (
                                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs flex items-center gap-2">
                                        <Check className="w-4 h-4 shrink-0 text-emerald-600" />
                                        <span>{t('ten.profile.lifestyle.saved')}</span>
                                    </div>
                                )}

                                {/* Habits Switchers */}
                                <SectionCard
                                    icon={<Heart className="w-4 h-4" />}
                                    title={t('ten.profile.lifestyle.habitsTitle')}
                                    subtitle={t('ten.profile.lifestyle.habitsSubtitle')}
                                >
                                    <div className="divide-y divide-border">
                                        <ToggleSwitch
                                            icon={<CigaretteOff className="w-4 h-4" />}
                                            checked={lifestyle.smoking}
                                            onChange={(v) => setLifestyle((l) => ({ ...l, smoking: v }))}
                                            label={t('ten.profile.lifestyle.smoking')}
                                            description={t('ten.profile.lifestyle.smokingDesc')}
                                        />
                                        <ToggleSwitch
                                            icon={<PawPrint className="w-4 h-4" />}
                                            checked={lifestyle.pets_allowed}
                                            onChange={(v) => setLifestyle((l) => ({ ...l, pets_allowed: v }))}
                                            label={t('ten.profile.lifestyle.pets')}
                                            description={t('ten.profile.lifestyle.petsDesc')}
                                        />
                                        <ToggleSwitch
                                            icon={<Laptop className="w-4 h-4" />}
                                            checked={lifestyle.work_from_home}
                                            onChange={(l) => setLifestyle((prev) => ({ ...prev, work_from_home: l }))}
                                            label={t('ten.profile.lifestyle.wfh')}
                                            description={t('ten.profile.lifestyle.wfhDesc')}
                                        />
                                    </div>
                                </SectionCard>

                                {/* Personality & Schedule */}
                                <SectionCard
                                    icon={<Sparkles className="w-4 h-4" />}
                                    title={t('ten.profile.lifestyle.scheduleTitle')}
                                    subtitle={t('ten.profile.lifestyle.scheduleSubtitle')}
                                >
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <label className={labelClass}>{t('ten.profile.lifestyle.socialLevel')}</label>
                                            <Select
                                                value={lifestyle.social_level}
                                                onChange={(e) => setLifestyle((l) => ({ ...l, social_level: e.target.value }))}
                                                className="w-full"
                                            >
                                                {socialLevelOptions.map((o) => (
                                                    <option key={o.value || 'empty'} value={o.value}>{o.label}</option>
                                                ))}
                                            </Select>
                                        </div>

                                        <div>
                                            <label className={labelClass}>{t('ten.profile.lifestyle.noiseTolerance')}</label>
                                            <Select
                                                value={lifestyle.noise_tolerance}
                                                onChange={(e) => setLifestyle((l) => ({ ...l, noise_tolerance: e.target.value }))}
                                                className="w-full"
                                            >
                                                {noiseToleranceOptions.map((o) => (
                                                    <option key={o.value || 'empty'} value={o.value}>{o.label}</option>
                                                ))}
                                            </Select>
                                        </div>

                                        <div>
                                            <label className={labelClass}>{t('ten.profile.lifestyle.cleanliness')}</label>
                                            <Select
                                                value={lifestyle.cleanliness}
                                                onChange={(e) => setLifestyle((l) => ({ ...l, cleanliness: e.target.value }))}
                                                className="w-full"
                                            >
                                                {cleanlinessOptions.map((o) => (
                                                    <option key={o.value || 'empty'} value={o.value}>{o.label}</option>
                                                ))}
                                            </Select>
                                        </div>

                                        <div>
                                            <label className={labelClass}>{t('ten.profile.lifestyle.guestFrequency')}</label>
                                            <Select
                                                value={lifestyle.guest_frequency}
                                                onChange={(e) => setLifestyle((l) => ({ ...l, guest_frequency: e.target.value }))}
                                                className="w-full"
                                            >
                                                {guestFrequencyOptions.map((o) => (
                                                    <option key={o.value || 'empty'} value={o.value}>{o.label}</option>
                                                ))}
                                            </Select>
                                        </div>

                                        <div>
                                            <label className={labelClass}>{t('ten.profile.lifestyle.cookingFrequency')}</label>
                                            <Select
                                                value={lifestyle.cooking_frequency}
                                                onChange={(e) => setLifestyle((l) => ({ ...l, cooking_frequency: e.target.value }))}
                                                className="w-full"
                                            >
                                                {cookingFrequencyOptions.map((o) => (
                                                    <option key={o.value || 'empty'} value={o.value}>{o.label}</option>
                                                ))}
                                            </Select>
                                        </div>

                                        <div>
                                            <label className={labelClass}>{t('ten.profile.lifestyle.sleepSchedule')}</label>
                                            <Select
                                                value={lifestyle.sleep_schedule}
                                                onChange={(e) => setLifestyle((l) => ({ ...l, sleep_schedule: e.target.value }))}
                                                className="w-full"
                                            >
                                                {sleepScheduleOptions.map((o) => (
                                                    <option key={o.value || 'empty'} value={o.value}>{o.label}</option>
                                                ))}
                                            </Select>
                                        </div>
                                    </div>
                                </SectionCard>

                                {/* Interests */}
                                <SectionCard
                                    icon={<Star className="w-4 h-4" />}
                                    title={t('ten.profile.lifestyle.interestsTitle')}
                                    subtitle={t('ten.profile.lifestyle.interestsSubtitle')}
                                >
                                    <div className="flex flex-wrap gap-2">
                                        {interestSuggestions.map((interest) => {
                                            const currentInterests = lifestyle.interests ? lifestyle.interests.split(',').map((s) => s.trim()).filter(Boolean) : [];
                                            const selected = currentInterests.some((i) => i.toLowerCase() === interest.value.toLowerCase());
                                            return (
                                                <button
                                                    key={interest.value}
                                                    type="button"
                                                    onClick={() => setLifestyle((l) => {
                                                        const interestsList = l.interests ? l.interests.split(',').map((s) => s.trim()).filter(Boolean) : [];
                                                        const newInterests = selected
                                                            ? interestsList.filter((i) => i.toLowerCase() !== interest.value.toLowerCase())
                                                            : [...interestsList, interest.value];
                                                        return {
                                                            ...l,
                                                            interests: newInterests.join(', '),
                                                        };
                                                    })}
                                                    className={`h-8 px-3 rounded-md text-xs font-medium border transition-colors ${selected
                                                        ? 'bg-primary-soft text-primary border-primary/40 font-semibold'
                                                        : 'bg-card text-muted-foreground border-input hover:text-foreground hover:bg-muted'
                                                        }`}
                                                >
                                                    {interest.label}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </SectionCard>

                                <div className="flex justify-end pt-2">
                                    <button
                                        type="submit"
                                        disabled={lifestyleSaving}
                                        className="flex items-center gap-2 h-9 px-4 bg-primary text-white rounded-md font-semibold text-xs hover:bg-primary-hover disabled:opacity-60 transition-colors"
                                    >
                                        {lifestyleSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                                        <span>{t('ten.profile.lifestyle.save')}</span>
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                )}

                {/* ── PREFERENCE TAB ── */}
                {tab === 'preference' && (
                    <div className="space-y-5">
                        {preferenceLoading ? (
                            <div className="p-16 text-center text-xs text-muted-foreground flex flex-col items-center justify-center gap-2">
                                <Loader2 className="w-5 h-5 animate-spin text-primary" />
                                <span>{t('ten.profile.preference.loading')}</span>
                            </div>
                        ) : (
                            <form onSubmit={handleSavePreference} className="space-y-5">
                                {preferenceError && (
                                    <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-xs">
                                        {preferenceError}
                                    </div>
                                )}
                                {preferenceSuccess && (
                                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs flex items-center gap-2">
                                        <Check className="w-4 h-4 shrink-0 text-emerald-600" />
                                        <span>{t('ten.profile.preference.saved')}</span>
                                    </div>
                                )}

                                {/* Budget */}
                                <SectionCard
                                    icon={<Banknote className="w-4 h-4" />}
                                    title={t('ten.profile.preference.budgetTitle')}
                                    subtitle={t('ten.profile.preference.budgetSubtitle')}
                                >
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <label className={labelClass}>{t('ten.profile.preference.budgetMin')}</label>
                                            <input
                                                type="number"
                                                value={preference.budget_min}
                                                onChange={(e) => setPreference((p) => ({ ...p, budget_min: e.target.value === '' ? '' : Number(e.target.value) }))}
                                                placeholder={t('ten.profile.preference.budgetMinPlaceholder')}
                                                min={0}
                                                step={100000}
                                                className={inputClass}
                                            />
                                        </div>
                                        <div>
                                            <label className={labelClass}>{t('ten.profile.preference.budgetMax')}</label>
                                            <input
                                                type="number"
                                                value={preference.budget_max}
                                                onChange={(e) => setPreference((p) => ({ ...p, budget_max: e.target.value === '' ? '' : Number(e.target.value) }))}
                                                placeholder={t('ten.profile.preference.budgetMaxPlaceholder')}
                                                min={0}
                                                step={100000}
                                                className={inputClass}
                                            />
                                        </div>
                                    </div>
                                </SectionCard>

                                {/* Location */}
                                <SectionCard
                                    icon={<MapPin className="w-4 h-4" />}
                                    title={t('ten.profile.preference.locationTitle')}
                                    subtitle={t('ten.profile.preference.locationSubtitle')}
                                >
                                    <PreferredDistrictsField preference={preference} setPreference={setPreference} />
                                </SectionCard>

                                {/* Room Requirements & Roommate Preferences */}
                                <SectionCard
                                    icon={<Users className="w-4 h-4" />}
                                    title={t('ten.profile.preference.roomTitle')}
                                    subtitle={t('ten.profile.preference.roomSubtitle')}
                                >
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <label className={labelClass}>{t('ten.profile.preference.roomType')}</label>
                                            <Select
                                                value={preference.room_type}
                                                onChange={(e) => setPreference((p) => ({ ...p, room_type: e.target.value }))}
                                                className="w-full"
                                            >
                                                {roomTypeOptions.map((o) => (
                                                    <option key={o.value || 'empty'} value={o.value}>{o.label}</option>
                                                ))}
                                            </Select>
                                        </div>

                                        <div>
                                            <label className={labelClass}>{t('ten.profile.preference.preferredGender')}</label>
                                            <Select
                                                value={preference.preferred_gender}
                                                onChange={(e) => setPreference((p) => ({ ...p, preferred_gender: e.target.value }))}
                                                className="w-full"
                                            >
                                                {preferredGenderOptions.map((o) => (
                                                    <option key={o.value || 'empty'} value={o.value}>{o.label}</option>
                                                ))}
                                            </Select>
                                        </div>
                                    </div>

                                    <div className="pt-2">
                                        <ToggleSwitch
                                            icon={<PawPrint className="w-4 h-4" />}
                                            checked={preference.pet_friendly === true}
                                            onChange={(v) => setPreference((p) => ({ ...p, pet_friendly: v ? true : null }))}
                                            label={t('ten.profile.preference.petFriendly')}
                                            description={t('ten.profile.preference.petFriendlyDesc')}
                                        />
                                    </div>
                                </SectionCard>

                                <div className="flex justify-end pt-2">
                                    <button
                                        type="submit"
                                        disabled={preferenceSaving}
                                        className="flex items-center gap-2 h-9 px-4 bg-primary text-white rounded-md font-semibold text-xs hover:bg-primary-hover disabled:opacity-60 transition-colors"
                                    >
                                        {preferenceSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                                        <span>{t('ten.profile.preference.save')}</span>
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                )}

                {/* ── BOOKINGS & PAYMENTS TAB ── */}
                {tab === 'bookings' && isTenant && (
                    <div className="space-y-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="text-base font-semibold text-foreground">{t('ten.profile.bookingsTab.title')}</h2>
                                <p className="text-xs text-muted-foreground">{t('ten.profile.bookingsTab.subtitle')}</p>
                            </div>
                            <button
                                type="button"
                                onClick={loadBookings}
                                disabled={bookingsLoading}
                                className="flex items-center gap-1.5 h-8 px-3 text-xs font-medium rounded-md border border-input hover:bg-muted transition-colors disabled:opacity-50"
                            >
                                <RefreshCw className={`w-3.5 h-3.5 ${bookingsLoading ? 'animate-spin' : ''}`} />
                                <span>{t('ten.profile.bookingsTab.refresh')}</span>
                            </button>
                        </div>

                        {bookingsError && (
                            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-xs flex items-center gap-2">
                                <AlertCircle className="w-4 h-4 shrink-0" />
                                <span>{bookingsError}</span>
                            </div>
                        )}

                        {bookingsLoading ? (
                            <div className="p-16 text-center text-xs text-muted-foreground flex flex-col items-center justify-center gap-2">
                                <Loader2 className="w-5 h-5 animate-spin text-primary" />
                                <span>{t('ten.profile.bookingsTab.loading')}</span>
                            </div>
                        ) : (
                            <>
                                {/* ── Deposits / Pre-orders ── */}
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                                            <span>{t('ten.profile.bookingsTab.preordersTitle')}</span>
                                        </h3>
                                        <span className="text-xs text-muted-foreground tabular-nums">
                                            {t('ten.profile.bookingsTab.preorderCount', { count: preorders.length })}
                                        </span>
                                    </div>

                                    {preorders.length === 0 ? (
                                        <div className="bg-card border border-border rounded-xl p-8 text-center text-muted-foreground text-xs">
                                            {t('ten.profile.bookingsTab.noPreorders')}
                                        </div>
                                    ) : (
                                        <div className="space-y-3">
                                            {preorders.map((p) => (
                                                <PreorderCard
                                                    key={p.id}
                                                    item={p}
                                                    onViewRoom={() => navigate(`/room/${p.roomId}`)}
                                                    onRetryRoom={() => navigate(`/room/${p.roomId}`)}
                                                    onCancelled={loadBookings}
                                                    t={t}
                                                />
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {/* ── Rental History ── */}
                                <div className="space-y-3 pt-2">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                                            <span>{t('ten.profile.bookingsTab.rentalsTitle')}</span>
                                        </h3>
                                        <span className="text-xs text-muted-foreground tabular-nums">
                                            {t('ten.profile.bookingsTab.rentalCount', { count: bookings.length })}
                                        </span>
                                    </div>

                                    {bookings.length === 0 ? (
                                        <div className="bg-card border border-border rounded-xl p-8 text-center text-muted-foreground text-xs">
                                            {t('ten.profile.bookingsTab.noRentals')}
                                        </div>
                                    ) : (
                                        <div className="space-y-3">
                                            {bookings.map((b) => (
                                                <ProfileBookingCard
                                                    key={b.id}
                                                    item={b}
                                                    onWriteReview={() => { setSelectedBookingItem(b); setModalState('review'); }}
                                                    onViewReview={async () => {
                                                        setSelectedBookingItem(b);
                                                        setModalState('viewFeedback');
                                                        try {
                                                            const res = await getFeedbackByRentalPeriodRequest(b.rentalPeriodId || b.id);
                                                            if (res.data) {
                                                                setViewFeedbackData({
                                                                    rating: res.data.rating,
                                                                    comment: res.data.comment,
                                                                    cleanlinessRating: res.data.cleanlinessRating,
                                                                    locationRating: res.data.locationRating,
                                                                    valueRating: res.data.valueRating,
                                                                    landlordRating: res.data.landlordRating,
                                                                    status: res.data.status as FeedbackStatus,
                                                                    moderatorNote: res.data.moderatorNote,
                                                                });
                                                            } else {
                                                                setViewFeedbackData(null);
                                                            }
                                                        } catch {
                                                            setViewFeedbackData(null);
                                                        }
                                                    }}
                                                    onReport={() => { setSelectedBookingItem(b); setModalState('report'); }}
                                                    onContactLandlord={() => {
                                                        if (b.landlordId) navigate(`/chat/${b.landlordId}`);
                                                        else navigate(`/chat?booking=${encodeURIComponent(b.rentalPeriodId || b.id)}`);
                                                    }}
                                                    onViewRoom={() => navigate(`/room/${b.roomId}`)}
                                                />
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </>
                        )}

                        {/* Modals for review / report */}
                        <ReviewModal
                            isOpen={modalState === 'review'}
                            onClose={() => { setModalState('none'); setSelectedBookingItem(null); }}
                            onSubmit={async (data: ReviewData) => {
                                const rpid = selectedBookingItem?.rentalPeriodId || selectedBookingItem?.id;
                                const rid = selectedBookingItem?.roomId;
                                if (!rid) return;
                                await createFeedbackRequest({
                                    rentalPeriodId: rpid,
                                    roomId: rid,
                                    rating: data.rating,
                                    comment: data.comment,
                                    cleanlinessRating: data.cleanlinessRating,
                                    locationRating: data.locationRating,
                                    valueRating: data.valueRating,
                                    landlordRating: data.landlordRating,
                                });
                                setModalState('none');
                                setSelectedBookingItem(null);
                                loadBookings();
                            }}
                            propertyName={selectedBookingItem?.roomName || selectedBookingItem?.propertyName || ''}
                            existingRating={selectedBookingItem?.feedbackStatus === 'REJECTED' ? selectedBookingItem?.userRating : undefined}
                            isEditMode={selectedBookingItem?.feedbackStatus === 'REJECTED'}
                        />

                        <ViewFeedbackModal
                            isOpen={modalState === 'viewFeedback'}
                            onClose={() => { setModalState('none'); setSelectedBookingItem(null); setViewFeedbackData(null); }}
                            propertyName={selectedBookingItem?.roomName || selectedBookingItem?.propertyName || ''}
                            rating={viewFeedbackData?.rating ?? 0}
                            comment={viewFeedbackData?.comment ?? null}
                            cleanlinessRating={viewFeedbackData?.cleanlinessRating}
                            locationRating={viewFeedbackData?.locationRating}
                            valueRating={viewFeedbackData?.valueRating}
                            landlordRating={viewFeedbackData?.landlordRating}
                            status={viewFeedbackData?.status ?? 'PENDING'}
                            moderatorNote={viewFeedbackData?.moderatorNote}
                        />

                        <ReportModal
                            isOpen={modalState === 'report'}
                            onClose={() => { setModalState('none'); setSelectedBookingItem(null); }}
                            onSubmit={async (data: ReportData) => {
                                if (!selectedBookingItem) return;
                                try {
                                    const body = buildBookingReportPayload(selectedBookingItem, data);
                                    await createReportRequest(body);
                                    setModalState('none');
                                    setSelectedBookingItem(null);
                                } catch (err) {
                                    alert(err instanceof Error ? err.message : t('ten.profile.bookingsTab.reportFailed'));
                                    throw err;
                                }
                            }}
                            propertyName={selectedBookingItem?.roomName || selectedBookingItem?.propertyName || ''}
                        />
                    </div>
                )}
            </main>
        </div>
    );
}

// ─── PreorderCard ───────────────────────────────────────────────────────────

function getPreorderStatusConfig(t: TFunction): Record<string, { label: string; icon: typeof CheckCircle2; color: string; bg: string }> {
    return {
        PENDING: { label: t('ten.profile.preorderCard.status.PENDING'), icon: Clock3, color: 'text-amber-800', bg: 'bg-amber-50' },
        CONFIRMED: { label: t('ten.profile.preorderCard.status.CONFIRMED'), icon: CheckCircle2, color: 'text-emerald-800', bg: 'bg-emerald-50' },
        CANCELLED: { label: t('ten.profile.preorderCard.status.CANCELLED'), icon: XCircle, color: 'text-rose-800', bg: 'bg-rose-50' },
        EXPIRED: { label: t('ten.profile.preorderCard.status.EXPIRED'), icon: AlertCircle, color: 'text-muted-foreground', bg: 'bg-muted' },
    };
}

function getPaymentStatusConfig(t: TFunction): Record<string, { label: string; color: string }> {
    return {
        UNPAID: { label: t('ten.profile.preorderCard.paymentStatus.UNPAID'), color: 'text-amber-700' },
        PAID: { label: t('ten.profile.preorderCard.paymentStatus.PAID'), color: 'text-emerald-700' },
        REFUNDED: { label: t('ten.profile.preorderCard.paymentStatus.REFUNDED'), color: 'text-muted-foreground' },
    };
}

function PreorderCard({
    item,
    onViewRoom,
    onRetryRoom,
    onCancelled,
    t,
}: {
    item: MyPreorderItem;
    onViewRoom: () => void;
    onRetryRoom: () => void;
    onCancelled: () => void | Promise<void>;
    t: TFunction;
}) {
    const { i18n } = useTranslation();
    const [resuming, setResuming] = useState(false);
    const [cancelling, setCancelling] = useState(false);
    const [resumeError, setResumeError] = useState<string | null>(null);

    const preorderStatusConfig = getPreorderStatusConfig(t);
    const paymentStatusConfig = getPaymentStatusConfig(t);
    const statusCfg = preorderStatusConfig[item.status] ?? preorderStatusConfig.EXPIRED;
    const paymentCfg = paymentStatusConfig[item.paymentStatus] ?? paymentStatusConfig.UNPAID;
    const StatusIcon = statusCfg.icon;

    const depositFormatted = item.depositAmount > 0
        ? new Intl.NumberFormat('vi-VN').format(item.depositAmount) + ' ₫'
        : t('ten.profile.preorderCard.undefinedAmount');
    const dateFormatted = item.createdAt
        ? new Date(item.createdAt).toLocaleDateString(i18n.language === 'en' ? 'en-US' : 'vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
        : t('ten.profile.preorderCard.recent');

    const canResume = item.status === 'PENDING' && item.paymentStatus === 'UNPAID';
    const canCancel = item.status === 'PENDING' && item.paymentStatus === 'UNPAID';
    const canRetry = item.status === 'CANCELLED' && item.paymentStatus === 'UNPAID';

    const handleResume = async () => {
        setResumeError(null);
        setResuming(true);
        try {
            const res = await resumePreorderPaymentRequest(item.id);
            const url = res.data?.payment?.checkoutUrl;
            if (url) {
                window.open(url, '_blank', 'noopener,noreferrer');
            } else {
                setResumeError(t('profile.noPaymentLink'));
            }
        } catch (err) {
            setResumeError(err instanceof Error ? err.message : t('common.error'));
        } finally {
            setResuming(false);
        }
    };

    const handleCancel = async () => {
        const confirmed = window.confirm(t('profile.cancelPaymentConfirm'));
        if (!confirmed) return;
        setResumeError(null);
        setCancelling(true);
        try {
            await cancelUnpaidPreorderRequest(item.id);
            await onCancelled();
        } catch (err) {
            setResumeError(err instanceof Error ? err.message : t('common.error'));
        } finally {
            setCancelling(false);
        }
    };

    return (
        <div className="bg-card border border-border rounded-xl p-4">
            <div className="flex flex-col gap-2.5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 flex-wrap">
                            <div>
                                <p className="font-semibold text-sm text-foreground truncate">
                                    {item.room?.room_name || t('profile.unknownRoom')}
                                </p>
                                {item.rental && (
                                    <p className="text-xs text-muted-foreground truncate">{item.rental.title}</p>
                                )}
                            </div>
                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-medium ${statusCfg.bg} ${statusCfg.color}`}>
                                <StatusIcon className="w-3 h-3" />{statusCfg.label}
                            </span>
                        </div>

                        <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                                <Banknote className="w-3.5 h-3.5" />
                                <span className="font-semibold text-foreground tabular-nums">{depositFormatted}</span>
                                <span className={`font-medium ${paymentCfg.color}`}>· {paymentCfg.label}</span>
                            </span>
                            <span className="flex items-center gap-1">
                                <Calendar className="w-3.5 h-3.5" />{dateFormatted}
                            </span>
                            {item.refundStatus === 'ELIGIBLE' && (
                                <span className="flex items-center gap-1 text-foreground font-medium">
                                    <ArrowRight className="w-3 h-3" />{t('ten.profile.preorderCard.refundEligible')}
                                </span>
                            )}
                            {item.refundStatus === 'REFUNDED' && (
                                <span className="flex items-center gap-1 text-emerald-700 font-medium">
                                    <CheckCircle2 className="w-3 h-3" />{t('ten.profile.preorderCard.refunded')}
                                </span>
                            )}
                        </div>

                        {item.cancelReason && (
                            <p className="mt-2 text-xs text-muted-foreground italic">
                                {t('ten.profile.preorderCard.cancelReason', { reason: item.cancelReason })}
                            </p>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={onViewRoom}
                        className="shrink-0 flex items-center gap-1.5 h-8 px-3 text-xs font-medium rounded-md border border-input hover:bg-muted transition-colors"
                    >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>{t('ten.profile.preorderCard.viewRoom')}</span>
                    </button>
                </div>

                {/* Action bar */}
                {(canResume || canRetry || canCancel) && (
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border">
                        {canResume && (
                            <button
                                type="button"
                                onClick={handleResume}
                                disabled={resuming}
                                className="flex items-center gap-1.5 h-8 px-3 bg-primary text-white rounded-md text-xs font-semibold hover:bg-primary-hover disabled:opacity-60 transition-colors"
                            >
                                {resuming ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CreditCard className="w-3.5 h-3.5" />}
                                <span>{t('ten.profile.preorderCard.resumePayment')}</span>
                            </button>
                        )}
                        {canRetry && (
                            <button
                                type="button"
                                onClick={onRetryRoom}
                                className="flex items-center gap-1.5 h-8 px-3 border border-input bg-card text-foreground rounded-md text-xs font-medium hover:bg-muted transition-colors"
                            >
                                <RefreshCw className="w-3.5 h-3.5" />
                                <span>{t('ten.profile.preorderCard.retryDeposit')}</span>
                            </button>
                        )}
                        {canCancel && (
                            <button
                                type="button"
                                onClick={handleCancel}
                                disabled={cancelling}
                                className="flex items-center gap-1.5 h-8 px-3 text-rose-700 rounded-md text-xs font-medium hover:bg-rose-50 disabled:opacity-60 transition-colors"
                            >
                                {cancelling ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <XCircle className="w-3.5 h-3.5" />}
                                <span>{t('ten.profile.preorderCard.cancelDeposit')}</span>
                            </button>
                        )}
                        {resumeError && (
                            <p className="text-xs text-rose-700 flex items-center gap-1">
                                <AlertCircle className="w-3.5 h-3.5" />{resumeError}
                            </p>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

// ─── ProfileBookingCard ───────────────────────────────────────────────────────

function getBookingStatusConfig(t: TFunction): Record<string, { label: string; icon: typeof CheckCircle2; color: string; bg: string }> {
    return {
        active: { label: t('ten.profile.bookingCard.status.active'), icon: CheckCircle2, color: 'text-emerald-800', bg: 'bg-emerald-50' },
        completed: { label: t('ten.profile.bookingCard.status.completed'), icon: Clock3, color: 'text-muted-foreground', bg: 'bg-muted' },
        cancelled: { label: t('ten.profile.bookingCard.status.cancelled'), icon: XCircle, color: 'text-rose-800', bg: 'bg-rose-50' },
    };
}

function getFeedbackStatusConfig(t: TFunction): Record<string, { bg: string; text: string; label: string }> {
    return {
        PENDING: { bg: 'bg-amber-50', text: 'text-amber-800', label: t('ten.profile.bookingCard.feedbackStatus.PENDING') },
        APPROVED: { bg: 'bg-emerald-50', text: 'text-emerald-800', label: t('ten.profile.bookingCard.feedbackStatus.APPROVED') },
        REJECTED: { bg: 'bg-rose-50', text: 'text-rose-800', label: t('ten.profile.bookingCard.feedbackStatus.REJECTED') },
    };
}

function ProfileBookingCard({ item, onWriteReview, onViewReview, onReport, onContactLandlord, onViewRoom }: {
    item: MyBookingItem;
    onWriteReview: () => void;
    onViewReview: () => void;
    onReport: () => void;
    onContactLandlord: () => void;
    onViewRoom: () => void;
}) {
    const { t, i18n } = useTranslation();
    const bookingStatusConfig = getBookingStatusConfig(t);
    const feedbackStatusConfig = getFeedbackStatusConfig(t);
    const statusCfg = bookingStatusConfig[item.status] ?? bookingStatusConfig.completed;
    const StatusIcon = statusCfg.icon;
    const [showRoommates, setShowRoommates] = useState(false);
    const [ratingTarget, setRatingTarget] = useState<{ id: string; fullName: string } | null>(null);
    const [ratedIds, setRatedIds] = useState<Set<string>>(new Set());

    const locale = i18n.language === 'en' ? 'en-US' : 'vi-VN';
    const startFmt = item.startDate
        ? new Date(item.startDate).toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric' })
        : t('ten.profile.bookingCard.startFallback');
    const endFmt = item.endDate
        ? new Date(item.endDate).toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric' })
        : t('ten.profile.bookingCard.rentingFallback');

    const roommates = item.roommates || [];

    useEffect(() => {
        if (roommates.length === 0) return;
        Promise.all(
            roommates.map((rm) =>
                checkRoommateRatingRequest(rm.id, item.rentalPeriodId)
                    .then((r) => (r.data ? rm.id : null))
                    .catch(() => null)
            )
        ).then((results) => {
            const rated = new Set(results.filter(Boolean) as string[]);
            setRatedIds(rated);
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [item.rentalPeriodId]);

    return (
        <div className="bg-card border border-border rounded-xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-4">
                {/* Thumbnail */}
                {item.propertyImage && (
                    <div className="w-full sm:w-28 aspect-[4/3] shrink-0">
                        <ImageWithFallback
                            src={item.propertyImage}
                            alt={item.roomName}
                            className="w-full h-full object-cover rounded-lg border border-border"
                        />
                    </div>
                )}

                {/* Info */}
                <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                            <h4 className="font-semibold text-sm sm:text-base text-foreground truncate">{item.roomName}</h4>
                            <p className="text-xs text-muted-foreground truncate">{item.propertyName}</p>
                        </div>
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-medium shrink-0 ${statusCfg.bg} ${statusCfg.color}`}>
                            <StatusIcon className="w-3 h-3" />{statusCfg.label}
                        </span>
                    </div>

                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        {item.address && (
                            <span className="flex items-center gap-1 truncate max-w-xs">
                                <MapPin className="w-3.5 h-3.5 shrink-0 text-primary" />{item.address}
                            </span>
                        )}
                        <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />{startFmt} - {endFmt}
                        </span>
                        {item.landlordName && (
                            <span className="flex items-center gap-1">
                                <User className="w-3.5 h-3.5" />{t('ten.profile.bookingCard.landlordLabel', { name: item.landlordName })}
                            </span>
                        )}
                    </div>

                    {/* User rating */}
                    {item.hasReview && item.userRating != null && (
                        <div className="mt-2 flex items-center gap-2">
                            <div className="flex items-center gap-0.5">
                                {[...Array(5)].map((_, i) => (
                                    <Star
                                        key={i}
                                        className={`w-3.5 h-3.5 ${i < item.userRating! ? 'fill-amber-500 text-amber-500' : 'text-input'}`}
                                    />
                                ))}
                            </div>
                            <span className="text-xs text-muted-foreground">{t('ten.profile.bookingCard.yourRating')}</span>
                        </div>
                    )}

                    {/* Feedback status */}
                    {item.hasReview && item.feedbackStatus && (
                        <div className="mt-2">
                            {(() => {
                                const fbCfg = feedbackStatusConfig[item.feedbackStatus] || { bg: 'bg-muted', text: 'text-muted-foreground', label: item.feedbackStatus };
                                return (
                                    <span className={`px-2 py-0.5 rounded-md text-xs font-medium ${fbCfg.bg} ${fbCfg.text}`}>
                                        {fbCfg.label}
                                    </span>
                                );
                            })()}
                            {item.feedbackStatus === 'REJECTED' && item.moderatorNote && (
                                <p className="mt-1 text-xs text-muted-foreground italic">{item.moderatorNote}</p>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Roommates section */}
            {roommates.length > 0 && (
                <div className="pt-2 border-t border-border">
                    <button
                        type="button"
                        onClick={() => setShowRoommates(!showRoommates)}
                        className="flex items-center gap-2 text-xs font-semibold text-foreground hover:text-primary transition-colors w-full"
                    >
                        <Users className="w-3.5 h-3.5 text-primary" />
                        <span>{t('ten.profile.bookingCard.roommatesTitle', { count: roommates.length })}</span>
                        <div className="flex -space-x-1.5 ml-1">
                            {roommates.slice(0, 4).map((rm) => (
                                <img
                                    key={rm.id}
                                    src={rm.avatarUrl || '/avatar-facebook-mac-dinh.jpg'}
                                    alt={rm.fullName}
                                    className="w-5 h-5 rounded-full border border-card object-cover"
                                    title={rm.fullName}
                                />
                            ))}
                        </div>
                        <ChevronDown className={`w-3.5 h-3.5 ml-auto transition-transform ${showRoommates ? 'rotate-180' : ''}`} />
                    </button>

                    {showRoommates && (
                        <div className="mt-2.5 space-y-2">
                            {roommates.map((rm) => (
                                <div key={rm.id} className="flex items-center justify-between gap-2 p-2 bg-muted/40 rounded-lg">
                                    <div className="flex items-center gap-2 min-w-0">
                                        <img
                                            src={rm.avatarUrl || '/avatar-facebook-mac-dinh.jpg'}
                                            alt={rm.fullName}
                                            className="w-7 h-7 rounded-full object-cover border border-border"
                                        />
                                        <div className="min-w-0">
                                            <p className="text-xs font-medium text-foreground truncate">{rm.fullName}</p>
                                            <p className="text-[11px] text-muted-foreground truncate">{rm.phone || rm.email || t('ten.profile.bookingCard.memberFallback')}</p>
                                        </div>
                                    </div>
                                    {ratedIds.has(rm.id) ? (
                                        <span className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 text-[11px] font-medium shrink-0">
                                            <Check className="w-3 h-3 text-emerald-600" />
                                            {t('ten.profile.bookingCard.rated')}
                                        </span>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => setRatingTarget({ id: rm.id, fullName: rm.fullName })}
                                            className="flex items-center gap-1 h-7 px-2.5 rounded-md border border-input bg-card text-foreground hover:bg-muted text-xs font-medium shrink-0 transition-colors"
                                        >
                                            <Star className="w-3 h-3 text-amber-500" />
                                            <span>{t('ten.profile.bookingCard.rate')}</span>
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Roommate Rating Modal */}
            {ratingTarget && (
                <RoommateRatingModal
                    isOpen={true}
                    onClose={() => setRatingTarget(null)}
                    onSuccess={() => setRatedIds((prev) => new Set([...prev, ratingTarget.id]))}
                    targetId={ratingTarget.id}
                    targetName={ratingTarget.fullName}
                    rentalPeriodId={item.rentalPeriodId}
                />
            )}

            {/* Actions Toolbar */}
            <div className="pt-2 border-t border-border flex flex-wrap items-center gap-2">
                {item.canReview && (
                    <button
                        onClick={onWriteReview}
                        className="h-8 px-3 bg-primary text-white rounded-md hover:bg-primary-hover transition-colors text-xs font-semibold flex items-center gap-1.5"
                    >
                        <Star className="w-3.5 h-3.5" />
                        <span>{item.feedbackStatus === 'REJECTED' ? t('ten.profile.bookingCard.resubmitReview') : t('ten.profile.bookingCard.rateRoom')}</span>
                    </button>
                )}
                {item.canReviewDisabled && (
                    <button
                        disabled
                        title={t('ten.profile.bookingCard.reviewSoonTooltip')}
                        className="h-8 px-3 bg-muted text-muted-foreground rounded-md cursor-not-allowed text-xs font-medium flex items-center gap-1.5"
                    >
                        <Star className="w-3.5 h-3.5" />
                        <span>{t('ten.profile.bookingCard.rate')}</span>
                    </button>
                )}
                {item.hasReview && (
                    <button
                        onClick={onViewReview}
                        className="h-8 px-3 border border-input text-foreground rounded-md hover:bg-muted transition-colors text-xs font-medium flex items-center gap-1.5"
                    >
                        <Eye className="w-3.5 h-3.5 text-muted-foreground" />
                        <span>{t('ten.profile.bookingCard.viewReview')}</span>
                    </button>
                )}
                <button
                    onClick={onContactLandlord}
                    className="h-8 px-3 border border-input text-foreground rounded-md hover:bg-muted transition-colors text-xs font-medium flex items-center gap-1.5"
                >
                    <MessageCircle className="w-3.5 h-3.5 text-primary" />
                    <span>{t('ten.profile.bookingCard.contactLandlord')}</span>
                </button>
                <button
                    onClick={onReport}
                    className="h-8 px-3 rounded-md hover:bg-rose-50 text-muted-foreground hover:text-rose-700 transition-colors text-xs font-medium flex items-center gap-1.5"
                >
                    <Flag className="w-3.5 h-3.5" />
                    <span>{t('ten.profile.bookingCard.report')}</span>
                </button>
                <button
                    onClick={onViewRoom}
                    className="h-8 px-3 border border-input text-foreground rounded-md hover:bg-muted transition-colors text-xs font-medium flex items-center gap-1.5 ml-auto"
                >
                    <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" />
                    <span>{t('ten.profile.bookingCard.viewRoom')}</span>
                </button>
            </div>
        </div>
    );
}
