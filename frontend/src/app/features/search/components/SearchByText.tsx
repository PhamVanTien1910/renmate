import React, { useState, useCallback, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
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
    Dog,
    Clock,
    Sparkles,
    SlidersHorizontal,
    X,
} from 'lucide-react';
import type { SearchCriteria, RoomType } from '../types';
import { useProvinces } from '@/app/hooks/useProvinces';
import { useAmenities } from '@/app/hooks/useAmenities';
import { useRoomTypes } from '@/app/hooks/useRoomTypes';
import { VoiceSearchButton } from '@/app/components/VoiceSearchButton';
import { useGeolocation } from '@/app/hooks/useGeolocation';
import { useAuth } from '@/app/context/useAuth';
import { Select } from '@/app/components/Select';
import { T } from '@/app/components/T';
import {
    useSearchAutocomplete,
    SearchAutocompleteDropdown,
    type AutocompleteSuggestion,
} from '@/app/components/search-autocomplete';

interface SearchByTextProps {
    onSearch: (criteria: SearchCriteria) => void;
    isSearching: boolean;
    // Guest: only name, description, location, price, type. Tenant/VIP: full (area, amenities).
    basicOnly?: boolean;
    // Voice search: callback with transcribed text to fill q.
    onVoiceResult?: (text: string) => void;
    // Called when "use my location" toggle changes. Used to show/hide nearby search block.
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
        .replace(/^(Thành phố|Tỉnh|Quận|Huyện|Thị xã|Phường|Xã)\s+/i, '')
        .trim();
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
    const navigate = useNavigate();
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

    const amenitiesList = fetchedAmenities.map(a => ({ ...a, IconComponent: getAmenityIcon(a.name, a.id) }));

    const pricePresets = useMemo(() => [
        { label: t('pub.search.priceAll'), min: '', max: '' },
        { label: t('pub.search.priceLt2m'), min: '', max: '2000000' },
        { label: t('pub.search.price2to4m'), min: '2000000', max: '4000000' },
        { label: t('pub.search.price4to7m'), min: '4000000', max: '7000000' },
        { label: t('pub.search.priceGt7m'), min: '7000000', max: '' },
    ], [t]);

    const areaPresets = useMemo(() => [
        { label: t('pub.search.areaAll'), min: '', max: '' },
        { label: t('pub.search.areaLt20'), min: '', max: '20' },
        { label: t('pub.search.area20to35'), min: '20', max: '35' },
        { label: t('pub.search.area35to50'), min: '35', max: '50' },
        { label: t('pub.search.areaGt50'), min: '50', max: '' },
    ], [t]);

    const wardOptions = formState.city ? getWardsFor(formState.city) : [];

    const activeFilterCount = [
        formState.minPrice || formState.maxPrice,
        formState.minArea || formState.maxArea,
        formState.roomType,
        ...(formState.selectedAmenities || []),
        formState.address,
        useMyLocation,
    ].filter(Boolean).length;

    const [showFilters, setShowFilters] = useState(() => activeFilterCount > 0);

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

    const buildCriteriaFromState = useCallback(
        (state: FormState): SearchCriteria => ({
            q: state.q.trim() || undefined,
            city: state.city.trim() || undefined,
            district: state.district.trim() || undefined,
            address: state.address.trim() || undefined,
            minPrice: state.minPrice ? Number(state.minPrice) : undefined,
            maxPrice: state.maxPrice ? Number(state.maxPrice) : undefined,
            minArea: basicOnly ? undefined : (state.minArea ? Number(state.minArea) : undefined),
            maxArea: basicOnly ? undefined : (state.maxArea ? Number(state.maxArea) : undefined),
            roomType: state.roomType || undefined,
            amenities: basicOnly ? undefined : (state.selectedAmenities.length > 0 ? state.selectedAmenities : undefined),
            lat: useMyLocation && geo.hasLocation ? geo.latitude! : undefined,
            lng: useMyLocation && geo.hasLocation ? geo.longitude! : undefined,
        }),
        [basicOnly, geo.hasLocation, geo.latitude, geo.longitude, useMyLocation]
    );

    const handleAutocompleteSelect = (item: AutocompleteSuggestion) => {
        if (item.kind === 'room') {
            navigate(`/room/${item.roomId}`);
            return;
        }
        if (item.kind === 'location') {
            const nextState: FormState = {
                ...formState,
                q: '',
                city: item.city,
                district: item.district || '',
            };
            setFormState(nextState);
            onSearch(buildCriteriaFromState(nextState));
            return;
        }
        const nextState: FormState = { ...formState, q: item.label };
        setFormState(nextState);
        onSearch(buildCriteriaFromState(nextState));
    };

    const autocomplete = useSearchAutocomplete({
        query: formState.q,
        provinces,
        wardsInSelectedCity: wardOptions,
        selectedCity: formState.city,
        onSelectSuggestion: handleAutocompleteSelect,
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        autocomplete.saveRecentSearch(formState.q);
        autocomplete.close();

        if (formState.minPrice && formState.maxPrice) {
            const min = Number(formState.minPrice);
            const max = Number(formState.maxPrice);
            if (!Number.isNaN(min) && !Number.isNaN(max) && min > max) {
                setError(t('search.errors.priceRange'));
                return;
            }
        }

        if (formState.minArea && formState.maxArea) {
            const min = Number(formState.minArea);
            const max = Number(formState.maxArea);
            if (!Number.isNaN(min) && !Number.isNaN(max) && min > max) {
                setError(t('search.errors.areaRange'));
                return;
            }
        }

        onSearch(buildCriteriaFromState(formState));
    };

    const handleReset = () => {
        setFormState(initialFormState);
        setError('');
        setUseMyLocation(false);
        onUseMyLocationChange?.(false);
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

    const roomTypeLabelFor = (val: string, fallback: string) => {
        const lower = val.toLowerCase();
        if (lower === 'single' || lower === 'private') return t('rooms.typeSingle');
        if (lower === 'double') return t('pub.rooms.typeDouble');
        if (lower === 'shared') return t('rooms.typeShared');
        if (lower === 'studio') return t('rooms.typeStudio');
        if (lower === 'apartment') return t('pub.rooms.typeApartment');
        return fallback;
    };

    const roomTypeOptionsFormatted = roomTypeOptions.length > 0
        ? [{ value: '', label: t('pub.search.allRoomTypes') }, ...roomTypeOptions.map((o) => ({ value: o.value, label: roomTypeLabelFor(o.value, o.label) }))]
        : [
            { value: '', label: t('pub.search.allRoomTypes') },
            { value: 'single', label: t('rooms.typeSingle') },
            { value: 'double', label: t('pub.rooms.typeDouble') },
            { value: 'studio', label: t('rooms.typeStudio') },
            { value: 'apartment', label: t('pub.rooms.typeApartment') },
        ];

    const chipClass = (selected: boolean) =>
        `h-8 px-3 rounded-md text-xs sm:text-sm font-medium transition-colors cursor-pointer active:scale-[0.98] ${
            selected
                ? 'bg-primary-soft text-foreground font-semibold'
                : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground'
        }`;

    return (
        <div className="w-full max-w-4xl mx-auto space-y-3">
            {error && (
                <div className="px-4 py-2.5 bg-red-50 rounded-md flex items-center gap-2 text-red-800 text-sm">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{error}</span>
                </div>
            )}

            {/* Primary Search Container */}
            <form onSubmit={handleSubmit} className="bg-card rounded-lg p-3 sm:p-4 space-y-3">
                {/* Search Bar Row: Keyword + City + District + Submit */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <div ref={autocomplete.containerRef} className="relative flex-1">
                        <div className="flex items-center bg-muted/60 focus-within:bg-background focus-within:ring-1 focus-within:ring-primary rounded-md px-3 h-10 transition-colors">
                            <Search className="w-4 h-4 text-muted-foreground shrink-0 mr-2" />
                            <input
                                type="text"
                                value={formState.q}
                                autoComplete="off"
                                role="combobox"
                                aria-expanded={autocomplete.isOpen}
                                aria-autocomplete="list"
                                aria-label={t('pub.rooms.searchAria')}
                                onFocus={autocomplete.open}
                                onKeyDown={autocomplete.handleKeyDown}
                                onChange={(e) => {
                                    handleInputChange('q', e.target.value);
                                    autocomplete.open();
                                }}
                                placeholder={t('pub.search.keywordPlaceholder')}
                                disabled={isSearching}
                                className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none disabled:opacity-50"
                            />
                            <VoiceSearchButton
                                onResult={handleVoiceResult}
                                onInterim={(text) => setFormState((prev) => ({ ...prev, q: text }))}
                                disabled={isSearching}
                                size="sm"
                                getAccessToken={accessToken ? async () => accessToken : undefined}
                            />
                        </div>
                        <SearchAutocompleteDropdown {...autocomplete.dropdownProps} />
                    </div>

                    <div className="flex items-center gap-2">
                        <Select
                            value={formState.city}
                            onChange={(e) => handleInputChange('city', e.target.value)}
                            disabled={isSearching || locationsLoading}
                            aria-label={t('search.city')}
                            size="lg" className="min-w-[130px]"
                        >
                            <option value="">{t('pub.search.cityShort')}</option>
                            {provinces.map((p) => (
                                <option key={p.code} value={p.name}>{p.name}</option>
                            ))}
                        </Select>

                        {formState.city && (
                            <Select
                                value={formState.district}
                                onChange={(e) => handleInputChange('district', e.target.value)}
                                disabled={isSearching || locationsLoading}
                                aria-label={t('search.district')}
                                size="lg" className="min-w-[120px]"
                            >
                                <option value="">{t('search.district')}</option>
                                {wardOptions.map((w) => (
                                    <option key={w.code} value={w.name}>{w.name}</option>
                                ))}
                            </Select>
                        )}

                        <button
                            type="submit"
                            disabled={isSearching}
                            className="h-10 px-5 rounded-md font-medium text-sm text-primary-foreground bg-primary hover:bg-primary-hover active:scale-[0.98] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap"
                        >
                            {isSearching ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    <span className="hidden sm:inline">{t('pub.search.searchingShort')}</span>
                                </>
                            ) : (
                                <span>{t('pub.rooms.findRoomBtn')}</span>
                            )}
                        </button>
                    </div>
                </div>

                {/* Sub-bar: Quick price chips & Filter Drawer toggle */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs sm:text-sm">
                    <div className="flex flex-wrap items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() => setShowFilters(!showFilters)}
                            className={`h-8 px-3 rounded-md font-medium transition-colors cursor-pointer flex items-center gap-1.5 active:scale-[0.98] ${
                                showFilters || activeFilterCount > 0
                                    ? 'bg-primary-soft text-foreground'
                                    : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground'
                            }`}
                        >
                            <SlidersHorizontal className="w-3.5 h-3.5" />
                            <span>{t('pub.search.detailedFilters')}</span>
                            {activeFilterCount > 0 && (
                                <span className="ml-1 px-1.5 py-0.2 rounded-full text-xs font-semibold bg-primary text-primary-foreground tabular-nums">
                                    {activeFilterCount}
                                </span>
                            )}
                        </button>

                        {/* Quick price presets */}
                        <div className="hidden sm:flex items-center gap-1">
                            {pricePresets.slice(1, 4).map((p, idx) => {
                                const isSelected = formState.minPrice === p.min && formState.maxPrice === p.max;
                                return (
                                    <button
                                        key={idx}
                                        type="button"
                                        onClick={() => applyPricePreset(isSelected ? '' : p.min, isSelected ? '' : p.max)}
                                        className={chipClass(isSelected)}
                                    >
                                        {p.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {activeFilterCount > 0 && (
                        <button
                            type="button"
                            onClick={handleReset}
                            className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer flex items-center gap-1"
                        >
                            <X className="w-3 h-3" />
                            <span>{t('browse.clearFilters')}</span>
                        </button>
                    )}
                </div>
            </form>

            {/* Collapsible Advanced Filters Panel */}
            {showFilters && (
                <div className="bg-card rounded-lg p-5 sm:p-6 space-y-5 animate-in fade-in-50 duration-200">
                    {/* Price Range */}
                    <div>
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium text-foreground">{t('pub.search.rentPriceLabel')}</span>
                            {(formState.minPrice || formState.maxPrice) && (
                                <button
                                    type="button"
                                    onClick={() => applyPricePreset('', '')}
                                    className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                                >
                                    {t('pub.search.clearPriceSelection')}
                                </button>
                            )}
                        </div>
                        <div className="flex flex-wrap gap-1.5 mb-2.5">
                            {pricePresets.map((p, idx) => {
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
                        <div className="grid grid-cols-2 gap-2 max-w-sm">
                            <input
                                type="number"
                                value={formState.minPrice}
                                onChange={(e) => handleInputChange('minPrice', e.target.value)}
                                placeholder={t('pub.search.minPriceExample')}
                                disabled={isSearching}
                                className="h-8 px-2.5 bg-muted/60 focus:bg-background focus:ring-1 focus:ring-primary rounded-md text-xs sm:text-sm text-foreground tabular-nums disabled:opacity-50"
                            />
                            <input
                                type="number"
                                value={formState.maxPrice}
                                onChange={(e) => handleInputChange('maxPrice', e.target.value)}
                                placeholder={t('pub.search.maxPriceExample')}
                                disabled={isSearching}
                                className="h-8 px-2.5 bg-muted/60 focus:bg-background focus:ring-1 focus:ring-primary rounded-md text-xs sm:text-sm text-foreground tabular-nums disabled:opacity-50"
                            />
                        </div>
                    </div>

                    {/* Area Range */}
                    {!basicOnly && (
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-medium text-foreground">{t('search.areaLabel')}</span>
                                {(formState.minArea || formState.maxArea) && (
                                    <button
                                        type="button"
                                        onClick={() => applyAreaPreset('', '')}
                                        className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                                    >
                                        {t('pub.search.clearAreaSelection')}
                                    </button>
                                )}
                            </div>
                            <div className="flex flex-wrap gap-1.5 mb-2.5">
                                {areaPresets.map((a, idx) => {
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
                            <div className="grid grid-cols-2 gap-2 max-w-sm">
                                <input
                                    type="number"
                                    value={formState.minArea}
                                    onChange={(e) => handleInputChange('minArea', e.target.value)}
                                    placeholder={t('pub.search.minAreaShort')}
                                    disabled={isSearching}
                                    className="h-8 px-2.5 bg-muted/60 focus:bg-background focus:ring-1 focus:ring-primary rounded-md text-xs sm:text-sm text-foreground tabular-nums disabled:opacity-50"
                                />
                                <input
                                    type="number"
                                    value={formState.maxArea}
                                    onChange={(e) => handleInputChange('maxArea', e.target.value)}
                                    placeholder={t('pub.search.maxAreaShort')}
                                    disabled={isSearching}
                                    className="h-8 px-2.5 bg-muted/60 focus:bg-background focus:ring-1 focus:ring-primary rounded-md text-xs sm:text-sm text-foreground tabular-nums disabled:opacity-50"
                                />
                            </div>
                        </div>
                    )}

                    {/* Room Type */}
                    <div>
                        <span className="block text-sm font-medium text-foreground mb-2">{t('search.roomTypeLabel')}</span>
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
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-medium text-foreground">{t('search.amenitiesLabel')}</span>
                                {formState.selectedAmenities.length > 0 && (
                                    <span className="text-xs text-muted-foreground tabular-nums">
                                        {t('pub.search.selectedCount', { count: formState.selectedAmenities.length })}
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
                                            className={`flex items-center gap-1.5 h-8 px-2.5 rounded-md text-xs sm:text-sm transition-colors text-left cursor-pointer active:scale-[0.98] ${
                                                isSelected
                                                    ? 'bg-primary-soft text-foreground font-semibold'
                                                    : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground'
                                            }`}
                                        >
                                            {isSelected ? (
                                                <Check className="w-3.5 h-3.5 shrink-0 text-foreground" />
                                            ) : (
                                                <Icon className="w-3.5 h-3.5 shrink-0 text-muted-foreground" />
                                            )}
                                            <span className="truncate"><T>{amenity.name}</T></span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* Street address & GPS */}
                    <div className="space-y-2.5">
                        <span className="block text-sm font-medium text-foreground">{t('pub.search.streetAndLocation')}</span>
                        <input
                            type="text"
                            value={formState.address}
                            onChange={(e) => handleInputChange('address', e.target.value)}
                            placeholder={t('pub.search.streetPlaceholder')}
                            disabled={isSearching}
                            className="w-full h-8 px-2.5 bg-muted/60 focus:bg-background focus:ring-1 focus:ring-primary rounded-md text-xs sm:text-sm text-foreground disabled:opacity-50"
                        />

                        {!basicOnly && (
                            <label className="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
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
                                    disabled={isSearching}
                                    className="rounded border-gray-300 text-primary focus:ring-primary w-4 h-4 cursor-pointer"
                                />
                                <div className="flex items-center gap-1.5 text-xs sm:text-sm text-muted-foreground">
                                    <Navigation className={`w-3.5 h-3.5 ${useMyLocation ? 'text-primary' : ''}`} />
                                    <span>{t('pub.search.preferNearGps')}</span>
                                </div>
                            </label>
                        )}
                    </div>

                    {/* Filter Actions */}
                    <div className="flex items-center justify-end gap-2 pt-2">
                        <button
                            type="button"
                            onClick={handleReset}
                            disabled={isSearching}
                            className="h-9 px-3 rounded-md text-xs sm:text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer flex items-center gap-1"
                        >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>{t('search.reset')}</span>
                        </button>
                        <button
                            type="button"
                            onClick={(e) => {
                                handleSubmit(e);
                                setShowFilters(false);
                            }}
                            disabled={isSearching}
                            className="h-9 px-4 rounded-md font-medium text-xs sm:text-sm text-primary-foreground bg-primary hover:bg-primary-hover active:scale-[0.98] transition-colors cursor-pointer"
                        >
                            {t('pub.search.applyFilters')}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
