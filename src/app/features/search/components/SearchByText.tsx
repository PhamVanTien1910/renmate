import React, { useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
    Search,
    MapPin,
    DollarSign,
    Maximize,
    Home,
    AlertCircle,
    RotateCcw,
    Navigation,
    Loader2,
    SlidersHorizontal,
    Check,
    Wifi,
    Wind,
    ShieldCheck,
    Car,
    Bath,
    Building,
    UtensilsCrossed,
    Shirt,
    Flame,
    Zap,
    Dog,
    Clock,
    User,
    Users,
    LayoutGrid,
    Building2,
    Sparkles,
} from 'lucide-react';
import type { SearchCriteria, RoomType } from '../types';
import { useProvinces } from '@/app/hooks/useProvinces';
import { useAmenities } from '@/app/hooks/useAmenities';
import { useRoomTypes } from '@/app/hooks/useRoomTypes';
import { VoiceSearchButton } from '@/app/components/VoiceSearchButton';
import { useGeolocation } from '@/app/hooks/useGeolocation';
import { useAuth } from '@/app/context/useAuth';

interface SearchByTextProps {
    onSearch: (criteria: SearchCriteria) => void;
    isSearching: boolean;
    /** Guest: only name, description, location, price, type. Tenant/VIP: full (area, amenities). */
    basicOnly?: boolean;
    /** Voice search: callback with transcribed text to fill q. */
    onVoiceResult?: (text: string) => void;
    /** Called when "use my location" toggle changes. Used to show/hide nearby search block. */
    onUseMyLocationChange?: (enabled: boolean) => void;
}

interface FormState {
    q: string;
    city: string;
    district: string;
    address: string;
    minPrice: string;
    maxPrice: string;
    minArea: string;
    maxArea: string;
    roomType: RoomType | '';
    selectedAmenities: string[];
}

const initialFormState: FormState = {
    q: '',
    city: '',
    district: '',
    address: '',
    minPrice: '',
    maxPrice: '',
    minArea: '',
    maxArea: '',
    roomType: '',
    selectedAmenities: [],
};

const PRICE_PRESETS = [
    { label: 'Tất cả giá', min: '', max: '' },
    { label: '< 2 triệu', min: '', max: '2000000' },
    { label: '2 - 4 triệu', min: '2000000', max: '4000000' },
    { label: '4 - 7 triệu', min: '4000000', max: '7000000' },
    { label: '> 7 triệu', min: '7000000', max: '' },
];

const AREA_PRESETS = [
    { label: 'Tất cả diện tích', min: '', max: '' },
    { label: '< 20 m²', min: '', max: '20' },
    { label: '20 - 35 m²', min: '20', max: '35' },
    { label: '35 - 50 m²', min: '35', max: '50' },
    { label: '> 50 m²', min: '50', max: '' },
];

const FALLBACK_AMENITIES = [
    { id: 'wifi', name: 'Wifi tốc độ cao', icon: Wifi },
    { id: 'aircon', name: 'Điều hòa / Máy lạnh', icon: Wind },
    { id: 'wc', name: 'Phòng tắm khép kín', icon: Bath },
    { id: 'balcony', name: 'Ban công thoáng mát', icon: Flame },
    { id: 'parking', name: 'Bãi đỗ xe an toàn', icon: Car },
    { id: 'security', name: 'An ninh / Camera 24/7', icon: ShieldCheck },
    { id: 'elevator', name: 'Thang máy tiện lợi', icon: Building },
    { id: 'kitchen', name: 'Khu vực bếp riêng', icon: UtensilsCrossed },
    { id: 'washer', name: 'Máy giặt chung / riêng', icon: Shirt },
    { id: 'heater', name: 'Bình nóng lạnh', icon: Zap },
    { id: 'pet', name: 'Cho nuôi thú cưng', icon: Dog },
    { id: 'time', name: 'Tự do giờ giấc', icon: Clock },
];

function getAmenityIcon(name: string, id?: string) {
    const lower = (name + ' ' + (id || '')).toLowerCase();
    if (lower.includes('wifi') || lower.includes('mạng')) return Wifi;
    if (lower.includes('điều hòa') || lower.includes('lạnh') || lower.includes('aircon')) return Wind;
    if (lower.includes('xe') || lower.includes('đỗ') || lower.includes('parking')) return Car;
    if (lower.includes('an ninh') || lower.includes('camera') || lower.includes('security')) return ShieldCheck;
    if (lower.includes('tắm') || lower.includes('wc') || lower.includes('bath')) return Bath;
    if (lower.includes('thang máy') || lower.includes('elevator')) return Building;
    if (lower.includes('bếp') || lower.includes('nấu') || lower.includes('kitchen')) return UtensilsCrossed;
    if (lower.includes('giặt') || lower.includes('washer')) return Shirt;
    if (lower.includes('nóng lạnh') || lower.includes('heater')) return Flame;
    if (lower.includes('pet') || lower.includes('thú cưng')) return Dog;
    if (lower.includes('giờ') || lower.includes('time')) return Clock;
    return Sparkles;
}

function normalizeAdminPrefix(value: string): string {
    if (!value) return '';
    return value
        .trim()
        .replace(/^(thành\s*phố|tp\.?|tỉnh)\s+/i, '');
}

function formStateFromSearchParams(searchParams: URLSearchParams): FormState {
    const q = searchParams.get('q') || '';
    const city = normalizeAdminPrefix(searchParams.get('city') || '');
    const district = normalizeAdminPrefix(searchParams.get('district') || '');
    const address = searchParams.get('address') || '';
    const roomType = searchParams.get('roomType') || '';
    const price = searchParams.get('price') || '';
    const minPriceParam = searchParams.get('minPrice') || '';
    const maxPriceParam = searchParams.get('maxPrice') || '';
    const amenitiesParam = searchParams.get('amenities');
    const minAreaParam = searchParams.get('minArea');
    const maxAreaParam = searchParams.get('maxArea');

    const [rawMinPrice, rawMaxPrice] = price
        .split('-')
        .map((s) => s.trim())
        .slice(0, 2);
    const parsedMin = rawMinPrice && !Number.isNaN(Number(rawMinPrice)) ? rawMinPrice : '';
    const parsedMax = rawMaxPrice && !Number.isNaN(Number(rawMaxPrice)) ? rawMaxPrice : '';
    const minPrice = minPriceParam && !Number.isNaN(Number(minPriceParam)) ? minPriceParam : parsedMin;
    const maxPrice = maxPriceParam && !Number.isNaN(Number(maxPriceParam)) ? maxPriceParam : parsedMax;
    const selectedAmenities = amenitiesParam
        ? amenitiesParam.split(',').map((s) => s.trim()).filter(Boolean)
        : [];

    return {
        ...initialFormState,
        q,
        city,
        district,
        address,
        minPrice,
        maxPrice,
        minArea: minAreaParam && !Number.isNaN(Number(minAreaParam)) ? minAreaParam : '',
        maxArea: maxAreaParam && !Number.isNaN(Number(maxAreaParam)) ? maxAreaParam : '',
        roomType: (roomType as RoomType | '') || '',
        selectedAmenities,
    };
}

const syncStateFromParams = (params: URLSearchParams, currentForm: FormState): FormState => {
    const city = normalizeAdminPrefix(params.get('city') || '');
    const district = normalizeAdminPrefix(params.get('district') || '');
    const address = params.get('address') || '';
    const amenitiesParam = params.get('amenities');
    const minAreaParam = params.get('minArea');
    const maxAreaParam = params.get('maxArea');

    if (!city && !district && !address && !amenitiesParam && !minAreaParam && !maxAreaParam) {
        return currentForm;
    }

    const next = { ...currentForm, city, district, address };
    if (amenitiesParam) next.selectedAmenities = amenitiesParam.split(',').map((s) => s.trim()).filter(Boolean);
    if (minAreaParam) next.minArea = minAreaParam;
    if (maxAreaParam) next.maxArea = maxAreaParam;
    return next;
};

export function SearchByText({ onSearch, isSearching, basicOnly = false, onVoiceResult, onUseMyLocationChange }: SearchByTextProps) {
    const { t } = useTranslation();
    const { accessToken } = useAuth();
    const [searchParams] = useSearchParams();

    const currentParamsStr = searchParams.toString();
    const [prevParamsStr, setPrevParamsStr] = useState(currentParamsStr);

    const [formState, setFormState] = useState<FormState>(() => formStateFromSearchParams(searchParams));

    if (currentParamsStr !== prevParamsStr) {
        setPrevParamsStr(currentParamsStr);
        setFormState((prev) => syncStateFromParams(searchParams, prev));
    }
    const [error, setError] = useState('');
    const [useMyLocation, setUseMyLocation] = useState(false);
    const geo = useGeolocation();
    const { provinces, getWardsFor, loading: locationsLoading } = useProvinces();
    const { amenities: fetchedAmenities } = useAmenities();
    const { options: roomTypeOptions } = useRoomTypes();

    const amenitiesList = fetchedAmenities.length > 0
        ? fetchedAmenities.map(a => ({ ...a, IconComponent: getAmenityIcon(a.name, a.id) }))
        : FALLBACK_AMENITIES.map(a => ({ ...a, IconComponent: a.icon }));

    const wardOptions = formState.city ? getWardsFor(formState.city) : [];

    const activeFilterCount = [
        formState.city,
        formState.district,
        formState.address,
        formState.minPrice || formState.maxPrice,
        formState.minArea || formState.maxArea,
        formState.roomType,
        ...(formState.selectedAmenities || []),
    ].filter(Boolean).length;

    const handleInputChange = (key: keyof FormState, value: string) => {
        setFormState((prev) => {
            const next = { ...prev, [key]: value };
            if (key === 'city') next.district = '';
            return next;
        });
    };

    const handleAmenityToggle = (amenityId: string) => {
        setFormState((prev) => ({
            ...prev,
            selectedAmenities: prev.selectedAmenities.includes(amenityId)
                ? prev.selectedAmenities.filter((id) => id !== amenityId)
                : [...prev.selectedAmenities, amenityId],
        }));
    };

    const applyPricePreset = (min: string, max: string) => {
        setFormState(prev => ({ ...prev, minPrice: min, maxPrice: max }));
    };

    const applyAreaPreset = (min: string, max: string) => {
        setFormState(prev => ({ ...prev, minArea: min, maxArea: max }));
    };

    const validateInput = (): boolean => {
        const { minPrice, maxPrice, minArea, maxArea } = formState;

        if (minPrice && isNaN(Number(minPrice))) { setError(t('search.errors.minPriceInvalid') || 'Giá tối thiểu không hợp lệ'); return false; }
        if (maxPrice && isNaN(Number(maxPrice))) { setError(t('search.errors.maxPriceInvalid') || 'Giá tối đa không hợp lệ'); return false; }
        if (minPrice && Number(minPrice) < 0) { setError(t('search.errors.minPriceNegative') || 'Giá không được âm'); return false; }
        if (maxPrice && Number(maxPrice) < 0) { setError(t('search.errors.maxPriceNegative') || 'Giá không được âm'); return false; }
        if (minPrice && maxPrice && Number(minPrice) > Number(maxPrice)) { setError(t('search.errors.priceRange') || 'Khoảng giá không hợp lệ'); return false; }

        if (minArea && isNaN(Number(minArea))) { setError(t('search.errors.minAreaInvalid') || 'Diện tích tối thiểu không hợp lệ'); return false; }
        if (maxArea && isNaN(Number(maxArea))) { setError(t('search.errors.maxAreaInvalid') || 'Diện tích tối đa không hợp lệ'); return false; }
        if (minArea && Number(minArea) < 0) { setError(t('search.errors.minAreaNegative') || 'Diện tích không được âm'); return false; }
        if (maxArea && Number(maxArea) < 0) { setError(t('search.errors.maxAreaNegative') || 'Diện tích không được âm'); return false; }
        if (minArea && maxArea && Number(minArea) > Number(maxArea)) { setError(t('search.errors.areaRange') || 'Khoảng diện tích không hợp lệ'); return false; }

        return true;
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        if (!validateInput()) return;

        const criteria: SearchCriteria = {
            q: formState.q.trim() || undefined,
            city: formState.city.trim() || undefined,
            district: formState.district.trim() || undefined,
            address: formState.address.trim() || undefined,
            minPrice: formState.minPrice ? Number(formState.minPrice) : undefined,
            maxPrice: formState.maxPrice ? Number(formState.maxPrice) : undefined,
            minArea: basicOnly ? undefined : (formState.minArea ? Number(formState.minArea) : undefined),
            maxArea: basicOnly ? undefined : (formState.maxArea ? Number(formState.maxArea) : undefined),
            roomType: formState.roomType || undefined,
            amenities: basicOnly ? undefined : (formState.selectedAmenities.length > 0 ? formState.selectedAmenities : undefined),
            lat: useMyLocation && geo.hasLocation ? geo.latitude! : undefined,
            lng: useMyLocation && geo.hasLocation ? geo.longitude! : undefined,
        };

        onSearch(criteria);
    };

    const handleReset = () => {
        setFormState(initialFormState);
        setError('');
    };

    const handleVoiceResult = useCallback(
        (transcript: string) => {
            setError('');
            const merged = { ...formState, q: transcript };
            setFormState(merged);
            onVoiceResult?.(transcript);
            const criteria: SearchCriteria = {
                q: transcript.trim() || undefined,
                city: merged.city.trim() || undefined,
                district: merged.district.trim() || undefined,
                address: merged.address.trim() || undefined,
                minPrice: merged.minPrice ? Number(merged.minPrice) : undefined,
                maxPrice: merged.maxPrice ? Number(merged.maxPrice) : undefined,
                minArea: basicOnly ? undefined : (merged.minArea ? Number(merged.minArea) : undefined),
                maxArea: basicOnly ? undefined : (merged.maxArea ? Number(merged.maxArea) : undefined),
                roomType: merged.roomType || undefined,
                amenities: basicOnly ? undefined : (merged.selectedAmenities.length > 0 ? merged.selectedAmenities : undefined),
                lat: useMyLocation && geo.hasLocation ? geo.latitude! : undefined,
                lng: useMyLocation && geo.hasLocation ? geo.longitude! : undefined,
            };
            onSearch(criteria);
        },
        [formState, basicOnly, onSearch, onVoiceResult, useMyLocation, geo.hasLocation, geo.latitude, geo.longitude]
    );

    const roomTypeOptionsFormatted = [
        { value: '', label: 'Tất cả loại phòng', icon: Home },
        { value: 'single', label: 'Phòng đơn', icon: User },
        { value: 'double', label: 'Phòng đôi', icon: Users },
        { value: 'studio', label: 'Studio', icon: LayoutGrid },
        { value: 'apartment', label: 'Căn hộ', icon: Building2 },
    ];

    return (
        <div className="bg-white rounded-3xl shadow-[0_15px_45px_-10px_rgba(122,81,151,0.08)] border border-slate-200/90 p-5 sm:p-7 md:p-8 max-w-4xl mx-auto transition-all">
            
            {/* Header Badge Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-[#7A5197]/10 text-[#7A5197] flex items-center justify-center font-bold">
                        <SlidersHorizontal className="w-5 h-5" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                            Bộ lọc tìm kiếm nâng cao
                        </h2>
                        <p className="text-xs text-slate-500">Tùy chỉnh thông số để tìm phòng phù hợp nhất với nhu cầu của bạn</p>
                    </div>
                </div>

                {activeFilterCount > 0 && (
                    <div className="flex items-center gap-2">
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#7A5197] text-white shadow-xs">
                            Đang chọn {activeFilterCount} bộ lọc
                        </span>
                        <button
                            type="button"
                            onClick={handleReset}
                            className="text-xs text-slate-500 hover:text-rose-600 font-semibold transition-colors cursor-pointer underline underline-offset-2"
                        >
                            Xóa tất cả
                        </button>
                    </div>
                )}
            </div>

            {error && (
                <div className="mb-6 p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-3">
                    <AlertCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
                    <p className="text-rose-700 text-sm font-medium">{error}</p>
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
                
                {/* Search Keyword & Voice Assistant */}
                <div className="bg-slate-50/70 p-4 sm:p-5 rounded-2xl border border-slate-200/70 space-y-2">
                    <label className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-700">
                        <Search className="w-4 h-4 text-[#7A5197]" />
                        Từ khóa / Tiện ích / Địa danh đặc biệt
                    </label>
                    <div className="flex gap-2.5">
                        <input
                            type="text"
                            value={formState.q}
                            onChange={(e) => handleInputChange('q', e.target.value)}
                            placeholder="Vd: Gần Đại học Bách Khoa, có ban công thoáng, chung chủ..."
                            disabled={isSearching}
                            className="flex-1 px-4 py-3 bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#7A5197]/20 focus:border-[#7A5197] transition-all text-sm disabled:opacity-50"
                        />
                        <VoiceSearchButton
                            onResult={handleVoiceResult}
                            onInterim={(text) => setFormState((prev) => ({ ...prev, q: text }))}
                            disabled={isSearching}
                            size="md"
                            getAccessToken={accessToken ? async () => accessToken : undefined}
                        />
                    </div>
                </div>

                {/* Location Selection Grid */}
                <div className="bg-slate-50/70 p-4 sm:p-5 rounded-2xl border border-slate-200/70 space-y-3">
                    <label className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-700">
                        <MapPin className="w-4 h-4 text-[#7A5197]" />
                        Khu vực & Địa điểm
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                            <select
                                value={formState.city}
                                onChange={(e) => handleInputChange('city', e.target.value)}
                                disabled={isSearching || locationsLoading}
                                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#7A5197]/20 focus:border-[#7A5197] transition-all disabled:opacity-50"
                            >
                                <option value="">Tất cả Tỉnh / Thành phố</option>
                                {provinces.map((p) => (
                                    <option key={p.code} value={p.name}>{p.name}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <select
                                value={formState.district}
                                onChange={(e) => handleInputChange('district', e.target.value)}
                                disabled={!formState.city || isSearching || locationsLoading}
                                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#7A5197]/20 focus:border-[#7A5197] transition-all disabled:opacity-50"
                            >
                                <option value="">Tất cả Quận / Huyện</option>
                                {wardOptions.map((w) => (
                                    <option key={w.code} value={w.name}>{w.name}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <input
                                type="text"
                                value={formState.address}
                                onChange={(e) => handleInputChange('address', e.target.value)}
                                placeholder="Tên đường, tuyến phố..."
                                disabled={isSearching}
                                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#7A5197]/20 focus:border-[#7A5197] transition-all disabled:opacity-50"
                            />
                        </div>
                    </div>

                    {/* Use My Location GPS toggle */}
                    {!basicOnly && (
                        <div className="flex items-center justify-between p-3.5 rounded-xl bg-white border border-slate-200/90 shadow-2xs">
                            <div className="flex items-center gap-2.5">
                                <Navigation className={`w-4 h-4 ${useMyLocation ? 'text-[#7A5197] animate-pulse' : 'text-slate-400'}`} />
                                <div>
                                    <span className="text-xs font-bold text-slate-800 block">Dùng vị trí định vị GPS hiện tại</span>
                                    <span className="text-[11px] text-slate-500">Ưu tiên tìm các phòng trọ bán kính gần vị trí của bạn</span>
                                </div>
                            </div>

                            <label className="relative inline-flex items-center cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={useMyLocation}
                                    onChange={(e) => {
                                        const checked = e.target.checked;
                                        setUseMyLocation(checked);
                                        onUseMyLocationChange?.(checked);
                                        if (checked && !geo.hasLocation) {
                                            geo.requestLocation();
                                        }
                                    }}
                                    className="sr-only peer"
                                    disabled={isSearching}
                                />
                                <div className="w-10 h-6 bg-slate-200 rounded-full peer peer-checked:bg-[#7A5197] transition-colors after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full"></div>
                            </label>
                        </div>
                    )}
                </div>

                {/* Price Range Section with Presets */}
                <div className="bg-slate-50/70 p-4 sm:p-5 rounded-2xl border border-slate-200/70 space-y-3">
                    <div className="flex items-center justify-between">
                        <label className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-700">
                            <DollarSign className="w-4 h-4 text-[#7A5197]" />
                            Khoảng giá thuê (VNĐ / Tháng)
                        </label>
                    </div>

                    {/* Presets */}
                    <div className="flex flex-wrap gap-2">
                        {PRICE_PRESETS.map((p, idx) => {
                            const isSelected = formState.minPrice === p.min && formState.maxPrice === p.max;
                            return (
                                <button
                                    key={idx}
                                    type="button"
                                    onClick={() => applyPricePreset(p.min, p.max)}
                                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                        isSelected
                                            ? 'bg-[#7A5197] text-white shadow-xs'
                                            : 'bg-white border border-slate-200 text-slate-700 hover:border-[#7A5197] hover:text-[#7A5197]'
                                    }`}
                                >
                                    {p.label}
                                </button>
                            );
                        })}
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-1">
                        <div>
                            <span className="text-[11px] font-semibold text-slate-500 mb-1 block">Giá tối thiểu (VNĐ)</span>
                            <input
                                type="number"
                                value={formState.minPrice}
                                onChange={(e) => handleInputChange('minPrice', e.target.value)}
                                placeholder="Vd: 2000000"
                                disabled={isSearching}
                                className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#7A5197]/20 focus:border-[#7A5197] transition-all disabled:opacity-50"
                            />
                        </div>
                        <div>
                            <span className="text-[11px] font-semibold text-slate-500 mb-1 block">Giá tối đa (VNĐ)</span>
                            <input
                                type="number"
                                value={formState.maxPrice}
                                onChange={(e) => handleInputChange('maxPrice', e.target.value)}
                                placeholder="Vd: 5000000"
                                disabled={isSearching}
                                className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#7A5197]/20 focus:border-[#7A5197] transition-all disabled:opacity-50"
                            />
                        </div>
                    </div>
                </div>

                {/* Area Range Section with Presets */}
                {!basicOnly && (
                    <div className="bg-slate-50/70 p-4 sm:p-5 rounded-2xl border border-slate-200/70 space-y-3">
                        <label className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-700">
                            <Maximize className="w-4 h-4 text-[#7A5197]" />
                            Diện tích sử dụng (m²)
                        </label>

                        <div className="flex flex-wrap gap-2">
                            {AREA_PRESETS.map((a, idx) => {
                                const isSelected = formState.minArea === a.min && formState.maxArea === a.max;
                                return (
                                    <button
                                        key={idx}
                                        type="button"
                                        onClick={() => applyAreaPreset(a.min, a.max)}
                                        className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                            isSelected
                                                ? 'bg-[#7A5197] text-white shadow-xs'
                                                : 'bg-white border border-slate-200 text-slate-700 hover:border-[#7A5197] hover:text-[#7A5197]'
                                        }`}
                                    >
                                        {a.label}
                                    </button>
                                );
                            })}
                        </div>

                        <div className="grid grid-cols-2 gap-3 pt-1">
                            <div>
                                <span className="text-[11px] font-semibold text-slate-500 mb-1 block">Diện tích từ (m²)</span>
                                <input
                                    type="number"
                                    value={formState.minArea}
                                    onChange={(e) => handleInputChange('minArea', e.target.value)}
                                    placeholder="Vd: 20"
                                    disabled={isSearching}
                                    className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#7A5197]/20 focus:border-[#7A5197] transition-all disabled:opacity-50"
                                />
                            </div>
                            <div>
                                <span className="text-[11px] font-semibold text-slate-500 mb-1 block">Diện tích đến (m²)</span>
                                <input
                                    type="number"
                                    value={formState.maxArea}
                                    onChange={(e) => handleInputChange('maxArea', e.target.value)}
                                    placeholder="Vd: 45"
                                    disabled={isSearching}
                                    className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#7A5197]/20 focus:border-[#7A5197] transition-all disabled:opacity-50"
                                />
                            </div>
                        </div>
                    </div>
                )}

                {/* Room Type Pill Cards */}
                <div className="bg-slate-50/70 p-4 sm:p-5 rounded-2xl border border-slate-200/70 space-y-3">
                    <label className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-700">
                        <Home className="w-4 h-4 text-[#7A5197]" />
                        Loại hình phòng
                    </label>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                        {roomTypeOptionsFormatted.map((opt) => {
                            const Icon = opt.icon;
                            const isSelected = formState.roomType === opt.value;
                            return (
                                <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => handleInputChange('roomType', opt.value)}
                                    className={`flex items-center justify-center gap-2 p-3 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                                        isSelected
                                            ? 'bg-[#7A5197] text-white border-[#7A5197] shadow-xs'
                                            : 'bg-white border-slate-200 text-slate-700 hover:border-[#7A5197] hover:text-[#7A5197]'
                                    }`}
                                >
                                    <Icon className="w-4 h-4 shrink-0" />
                                    <span className="truncate">{opt.label}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Amenities Badges Grid */}
                {!basicOnly && (
                    <div className="bg-slate-50/70 p-4 sm:p-5 rounded-2xl border border-slate-200/70 space-y-3">
                        <div className="flex items-center justify-between">
                            <label className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-700">
                                <Sparkles className="w-4 h-4 text-[#7A5197]" />
                                Tiện nghi & Đặc điểm phòng
                            </label>
                            {formState.selectedAmenities.length > 0 && (
                                <span className="text-[11px] font-bold text-[#7A5197]">
                                    Đã chọn {formState.selectedAmenities.length} tiện nghi
                                </span>
                            )}
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                            {amenitiesList.map((amenity) => {
                                const isSelected = formState.selectedAmenities.includes(amenity.id);
                                const Icon = amenity.IconComponent;
                                return (
                                    <button
                                        key={amenity.id}
                                        type="button"
                                        onClick={() => handleAmenityToggle(amenity.id)}
                                        disabled={isSearching}
                                        className={`flex items-center gap-2.5 p-3 rounded-xl text-xs font-bold transition-all text-left cursor-pointer border ${
                                            isSelected
                                                ? 'bg-[#7A5197]/10 text-[#7A5197] border-[#7A5197] ring-1 ring-[#7A5197]'
                                                : 'bg-white border-slate-200 text-slate-700 hover:border-[#7A5197]/60'
                                        }`}
                                    >
                                        <div className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                                            isSelected ? 'bg-[#7A5197] text-white' : 'bg-slate-100 text-slate-500'
                                        }`}>
                                            {isSelected ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : <Icon className="w-3.5 h-3.5" />}
                                        </div>
                                        <span className="truncate">{amenity.name}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Bottom Action Bar */}
                <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-slate-100">
                    <button
                        type="submit"
                        disabled={isSearching}
                        className="flex-1 py-3.5 px-6 rounded-xl font-bold text-white bg-linear-to-r from-[#7A5197] to-[#5B3777] border-0 shadow-[0_4px_16px_rgba(122,81,151,0.35)] hover:shadow-[0_6px_22px_rgba(122,81,151,0.5)] transition-all duration-200 active:scale-[0.985] cursor-pointer flex items-center justify-center gap-2 text-sm sm:text-base"
                    >
                        {isSearching ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin text-white" />
                                <span>Đang lọc kết quả...</span>
                            </>
                        ) : (
                            <>
                                <Search className="w-4 h-4 text-white" />
                                <span>Áp dụng bộ lọc & Tìm ngay</span>
                            </>
                        )}
                    </button>

                    <button
                        type="button"
                        onClick={handleReset}
                        disabled={isSearching}
                        className="py-3.5 px-5 rounded-xl font-semibold border border-slate-200 text-slate-700 hover:bg-slate-50 transition-all cursor-pointer flex items-center justify-center gap-2 text-sm"
                    >
                        <RotateCcw className="w-4 h-4 text-slate-500" />
                        <span>Đặt lại</span>
                    </button>
                </div>
            </form>
        </div>
    );
}
