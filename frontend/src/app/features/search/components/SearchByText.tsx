import React, { useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
    Search,
    AlertCircle,
    RotateCcw,
    Navigation,
    Loader2,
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
        { value: '', label: 'Tất cả loại phòng' },
        { value: 'single', label: 'Phòng đơn' },
        { value: 'double', label: 'Phòng đôi' },
        { value: 'studio', label: 'Studio' },
        { value: 'apartment', label: 'Căn hộ' },
    ];

    const chipClass = (selected: boolean) =>
        `h-8 px-3 rounded-md text-sm font-medium transition-colors cursor-pointer border ${selected ? 'bg-primary-soft text-foreground border-primary/40' : 'bg-card border-input text-foreground hover:bg-muted'}`;

    return (
        <div className="bg-card rounded-lg border border-border p-5 sm:p-6.5 max-w-4xl mx-auto">
            <div className="flex flex-wrap items-start justify-between gap-2.5 mb-6.5">
                <div>
                    <h2 className="text-xl font-semibold text-foreground mb-1">
                        Bộ lọc tìm kiếm nâng cao
                    </h2>
                    <p className="text-sm text-muted-foreground mb-0">Tùy chỉnh thông số để tìm phòng phù hợp nhất với nhu cầu của bạn</p>
                </div>

                {activeFilterCount > 0 && (
                    <div className="flex items-center gap-2.5">
                        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-primary-soft text-foreground tabular-nums">
                            Đang chọn {activeFilterCount} bộ lọc
                        </span>
                        <button
                            type="button"
                            onClick={handleReset}
                            className="text-sm text-muted-foreground hover:text-foreground font-medium transition-colors cursor-pointer underline underline-offset-2"
                        >
                            Xóa tất cả
                        </button>
                    </div>
                )}
            </div>

            {error && (
                <div className="mb-4 px-4 py-2.5 bg-red-50 rounded-md flex items-start gap-2.5">
                    <AlertCircle className="h-4 w-4 text-red-800 shrink-0 mt-0.5" />
                    <p className="text-red-800 text-sm mb-0">{error}</p>
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6.5">
                {/* Search keyword & voice assistant */}
                <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                        Từ khóa / Tiện ích / Địa danh đặc biệt
                    </label>
                    <div className="flex gap-2.5">
                        <input
                            type="text"
                            value={formState.q}
                            onChange={(e) => handleInputChange('q', e.target.value)}
                            placeholder="Vd: Gần Đại học Bách Khoa, có ban công thoáng, chung chủ..."
                            disabled={isSearching}
                            className="flex-1 h-10 px-2.5 bg-card border border-input rounded-md text-foreground placeholder:text-muted-subtle focus:outline-none focus:border-primary transition-colors text-sm disabled:bg-muted"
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

                {/* Location */}
                <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                        Khu vực & Địa điểm
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <select
                            value={formState.city}
                            onChange={(e) => handleInputChange('city', e.target.value)}
                            disabled={isSearching || locationsLoading}
                            aria-label="Tỉnh / Thành phố"
                            className="w-full h-8 px-2.5 bg-card border border-input rounded-md text-foreground text-sm focus:outline-none focus:border-primary transition-colors disabled:bg-muted"
                        >
                            <option value="">Tất cả Tỉnh / Thành phố</option>
                            {provinces.map((p) => (
                                <option key={p.code} value={p.name}>{p.name}</option>
                            ))}
                        </select>
                        <select
                            value={formState.district}
                            onChange={(e) => handleInputChange('district', e.target.value)}
                            disabled={!formState.city || isSearching || locationsLoading}
                            aria-label="Quận / Huyện"
                            className="w-full h-8 px-2.5 bg-card border border-input rounded-md text-foreground text-sm focus:outline-none focus:border-primary transition-colors disabled:bg-muted"
                        >
                            <option value="">Tất cả Quận / Huyện</option>
                            {wardOptions.map((w) => (
                                <option key={w.code} value={w.name}>{w.name}</option>
                            ))}
                        </select>
                        <input
                            type="text"
                            value={formState.address}
                            onChange={(e) => handleInputChange('address', e.target.value)}
                            placeholder="Tên đường, tuyến phố..."
                            disabled={isSearching}
                            aria-label="Tên đường"
                            className="w-full h-8 px-2.5 bg-card border border-input rounded-md text-foreground text-sm focus:outline-none focus:border-primary transition-colors disabled:bg-muted"
                        />
                    </div>

                    {/* Use my location toggle */}
                    {!basicOnly && (
                        <div className="flex items-center justify-between gap-4 mt-2.5 px-4 py-2.5 rounded-md bg-muted">
                            <div className="flex items-center gap-2.5">
                                <Navigation className={`w-4 h-4 ${useMyLocation ? 'text-primary' : 'text-muted-foreground'}`} />
                                <div>
                                    <span className="text-sm font-medium text-foreground block">Dùng vị trí định vị GPS hiện tại</span>
                                    <span className="text-xs text-muted-foreground">Ưu tiên tìm các phòng trọ bán kính gần vị trí của bạn</span>
                                </div>
                            </div>

                            <label className="relative inline-flex items-center cursor-pointer shrink-0">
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
                                <div className="w-10 h-6 bg-input rounded-full peer peer-checked:bg-primary transition-colors after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-transform peer-checked:after:translate-x-4"></div>
                            </label>
                        </div>
                    )}
                </div>

                {/* Price range */}
                <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                        Khoảng giá thuê (VNĐ / Tháng)
                    </label>

                    <div className="flex flex-wrap gap-1.5 mb-2.5">
                        {PRICE_PRESETS.map((p, idx) => {
                            const isSelected = formState.minPrice === p.min && formState.maxPrice === p.max;
                            return (
                                <button
                                    key={idx}
                                    type="button"
                                    onClick={() => applyPricePreset(p.min, p.max)}
                                    className={chipClass(isSelected)}
                                >
                                    {p.label}
                                </button>
                            );
                        })}
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                        <div>
                            <span className="text-xs text-muted-foreground mb-1 block">Giá tối thiểu (VNĐ)</span>
                            <input
                                type="number"
                                value={formState.minPrice}
                                onChange={(e) => handleInputChange('minPrice', e.target.value)}
                                placeholder="Vd: 2000000"
                                disabled={isSearching}
                                className="w-full h-8 px-2.5 bg-card border border-input rounded-md text-foreground text-sm focus:outline-none focus:border-primary transition-colors disabled:bg-muted"
                            />
                        </div>
                        <div>
                            <span className="text-xs text-muted-foreground mb-1 block">Giá tối đa (VNĐ)</span>
                            <input
                                type="number"
                                value={formState.maxPrice}
                                onChange={(e) => handleInputChange('maxPrice', e.target.value)}
                                placeholder="Vd: 5000000"
                                disabled={isSearching}
                                className="w-full h-8 px-2.5 bg-card border border-input rounded-md text-foreground text-sm focus:outline-none focus:border-primary transition-colors disabled:bg-muted"
                            />
                        </div>
                    </div>
                </div>

                {/* Area range */}
                {!basicOnly && (
                    <div>
                        <label className="block text-sm font-medium text-foreground mb-1.5">
                            Diện tích sử dụng (m²)
                        </label>

                        <div className="flex flex-wrap gap-1.5 mb-2.5">
                            {AREA_PRESETS.map((a, idx) => {
                                const isSelected = formState.minArea === a.min && formState.maxArea === a.max;
                                return (
                                    <button
                                        key={idx}
                                        type="button"
                                        onClick={() => applyAreaPreset(a.min, a.max)}
                                        className={chipClass(isSelected)}
                                    >
                                        {a.label}
                                    </button>
                                );
                            })}
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                            <div>
                                <span className="text-xs text-muted-foreground mb-1 block">Diện tích từ (m²)</span>
                                <input
                                    type="number"
                                    value={formState.minArea}
                                    onChange={(e) => handleInputChange('minArea', e.target.value)}
                                    placeholder="Vd: 20"
                                    disabled={isSearching}
                                    className="w-full h-8 px-2.5 bg-card border border-input rounded-md text-foreground text-sm focus:outline-none focus:border-primary transition-colors disabled:bg-muted"
                                />
                            </div>
                            <div>
                                <span className="text-xs text-muted-foreground mb-1 block">Diện tích đến (m²)</span>
                                <input
                                    type="number"
                                    value={formState.maxArea}
                                    onChange={(e) => handleInputChange('maxArea', e.target.value)}
                                    placeholder="Vd: 45"
                                    disabled={isSearching}
                                    className="w-full h-8 px-2.5 bg-card border border-input rounded-md text-foreground text-sm focus:outline-none focus:border-primary transition-colors disabled:bg-muted"
                                />
                            </div>
                        </div>
                    </div>
                )}

                {/* Room type */}
                <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                        Loại hình phòng
                    </label>

                    <div className="flex flex-wrap gap-1.5">
                        {roomTypeOptionsFormatted.map((opt) => (
                            <button
                                key={opt.value}
                                type="button"
                                onClick={() => handleInputChange('roomType', opt.value)}
                                className={chipClass(formState.roomType === opt.value)}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Amenities */}
                {!basicOnly && (
                    <div>
                        <div className="flex items-center justify-between mb-1.5">
                            <label className="text-sm font-medium text-foreground">
                                Tiện nghi & Đặc điểm phòng
                            </label>
                            {formState.selectedAmenities.length > 0 && (
                                <span className="text-xs text-muted-foreground tabular-nums">
                                    Đã chọn {formState.selectedAmenities.length} tiện nghi
                                </span>
                            )}
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5">
                            {amenitiesList.map((amenity) => {
                                const isSelected = formState.selectedAmenities.includes(amenity.id);
                                const Icon = amenity.IconComponent;
                                return (
                                    <button
                                        key={amenity.id}
                                        type="button"
                                        onClick={() => handleAmenityToggle(amenity.id)}
                                        disabled={isSearching}
                                        aria-pressed={isSelected}
                                        className={`flex items-center gap-1.5 h-8 px-2.5 rounded-md text-sm transition-colors text-left cursor-pointer border ${
                                            isSelected ? 'bg-primary-soft text-foreground border-primary/40' : 'bg-card border-input text-foreground hover:bg-muted'
                                        }`}
                                    >
                                        {isSelected
                                            ? <Check className="w-3.5 h-3.5 shrink-0 text-primary" />
                                            : <Icon className="w-3.5 h-3.5 shrink-0 text-muted-foreground" />}
                                        <span className="truncate">{amenity.name}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Actions */}
                <div className="flex flex-col sm:flex-row gap-2.5">
                    <button
                        type="submit"
                        disabled={isSearching}
                        className="flex-1 h-10 px-4 rounded-md font-medium text-primary-foreground bg-primary hover:bg-primary-hover disabled:bg-muted disabled:text-muted-foreground transition-colors active:scale-[0.98] cursor-pointer flex items-center justify-center gap-1.5 text-sm"
                    >
                        {isSearching ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                <span>Đang lọc kết quả...</span>
                            </>
                        ) : (
                            <>
                                <Search className="w-4 h-4" />
                                <span>Áp dụng bộ lọc & Tìm ngay</span>
                            </>
                        )}
                    </button>

                    <button
                        type="button"
                        onClick={handleReset}
                        disabled={isSearching}
                        className="h-10 px-4 rounded-md font-medium border border-input bg-card text-foreground hover:bg-muted transition-colors cursor-pointer flex items-center justify-center gap-1.5 text-sm"
                    >
                        <RotateCcw className="w-4 h-4 text-muted-foreground" />
                        <span>Đặt lại</span>
                    </button>
                </div>
            </form>
        </div>
    );
}
