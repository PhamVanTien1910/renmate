import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { formatRelativeTimeVi } from '@/lib/date';
import {
    MapPin,
    Camera,
    SlidersHorizontal,
    List,
    LayoutGrid,
    Search,
    X,
    Car,
    Sun,
    Wifi,
    Armchair,
    Waves,
    WashingMachine,
    Box,
    Clock,
    ShieldCheck,
    Sparkles,
    AirVent,
    CheckCircle2,
    ArrowRight,
    MoreHorizontal,
} from 'lucide-react';
import { Header, Footer } from '@/app/features/home/components';
import { RoomFavoriteButton } from '@/app/components/RoomFavoriteButton';
import { ImageWithFallback } from '@/app/components/ImageWithFallback';
import { T } from '@/app/components/T';
import { getPublicRoomsRequest, type PublicRoomItem, type PublicRoomsSort } from '@/lib/api';
import { useRoomTypes } from '@/app/hooks/useRoomTypes';
import { useProvinces } from '@/app/hooks/useProvinces';
import { mapPublicRoomToFavorite } from '@/lib/utils/mapPublicRoomToFavorite';
import { CustomDropdown, type DropdownOption } from '@/app/components/CustomDropdown';
import {
    useSearchAutocomplete,
    SearchAutocompleteDropdown,
    type AutocompleteSuggestion,
} from '@/app/components/search-autocomplete';
import './RoomsPage.css';

const PAGE_SIZE = 10;

type PricePreset = { id: string; min?: number; max?: number; label: string };
type ViewMode = 'list' | 'grid';

function getSortOptions(t: TFunction): { value: PublicRoomsSort; label: string }[] {
    return [
        { value: 'newest', label: t('rooms.sortNewest') },
        { value: 'recommended', label: t('rooms.sortRecommended') },
        { value: 'price_asc', label: t('rooms.sortPriceAsc') },
        { value: 'price_desc', label: t('rooms.sortPriceDesc') },
    ];
}

function getPricePresets(t: TFunction): PricePreset[] {
    return [
        { id: 'any', label: t('rooms.priceAny') },
        { id: 'lt3m', max: 3_000_000, label: t('rooms.priceUnder3m') },
        { id: '3_7m', min: 3_000_000, max: 7_000_000, label: t('rooms.price3to7m') },
        { id: '7_15m', min: 7_000_000, max: 15_000_000, label: t('rooms.price7to15m') },
        { id: 'gt15m', min: 15_000_000, label: t('rooms.priceOver15m') },
    ];
}

function getDefaultRoomTabs(t: TFunction) {
    return [
        { value: '', label: t('rooms.typeAll') },
        { value: 'private', label: t('rooms.typeSingle') },
        { value: 'shared', label: t('rooms.typeShared') },
        { value: 'studio', label: t('rooms.typeStudio') },
        { value: 'apartment', label: t('pub.rooms.typeApartment') },
    ];
}

function translateRoomTypeLabel(value: string, fallback: string, t: TFunction): string {
    const v = value.toLowerCase();
    if (v === '') return t('rooms.typeAll');
    if (v === 'single' || v === 'private') return t('rooms.typeSingle');
    if (v === 'double') return t('pub.rooms.typeDouble');
    if (v === 'shared') return t('rooms.typeShared');
    if (v === 'studio') return t('rooms.typeStudio');
    if (v === 'apartment') return t('pub.rooms.typeApartment');
    return fallback;
}

function formatPrice(price: number, t: TFunction): string {
    if (!price || isNaN(price)) return t('pub.rooms.contactPrice');
    if (price >= 1_000_000) {
        const millions = price / 1_000_000;
        return `${Number.isInteger(millions) ? millions : millions.toFixed(1)} ${t('listing.pricePerMillion')}`;
    }
    return `${price.toLocaleString('vi-VN')} ${t('listing.pricePerDong')}`;
}

function parseSortParam(raw: string | null): PublicRoomsSort {
    if (raw === 'recommended' || raw === 'price_asc' || raw === 'price_desc') return raw;
    return 'newest';
}

function parsePriceQuery(value: string | null): number | undefined {
    if (value == null || value === '') return undefined;
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0) return undefined;
    return Math.round(n);
}

function presetForRange(presets: PricePreset[], min?: number, max?: number): PricePreset | null {
    for (const p of presets) {
        if (p.id === 'any') {
            if (min == null && max == null) return p;
            continue;
        }
        if (p.min === min && p.max === max) return p;
    }
    return null;
}

function getAmenityIcon(name: string) {
    const lower = name.toLowerCase();
    if (lower.includes('xe') || lower.includes('đỗ') || lower.includes('bãi') || lower.includes('tầng trệt')) {
        return <Car size={13} className="shrink-0 text-slate-600" />;
    }
    if (lower.includes('ban công') || lower.includes('view') || lower.includes('sân') || lower.includes('cửa sổ')) {
        return <Sun size={13} className="shrink-0 text-slate-600" />;
    }
    if (lower.includes('wifi') || lower.includes('mạng') || lower.includes('internet')) {
        return <Wifi size={13} className="shrink-0 text-slate-600" />;
    }
    if (lower.includes('nội thất') || lower.includes('giường') || lower.includes('nệm') || lower.includes('ghế')) {
        return <Armchair size={13} className="shrink-0 text-slate-600" />;
    }
    if (lower.includes('biển') || lower.includes('hồ') || lower.includes('sông')) {
        return <Waves size={13} className="shrink-0 text-slate-600" />;
    }
    if (lower.includes('giặt') || lower.includes('máy giặt')) {
        return <WashingMachine size={13} className="shrink-0 text-slate-600" />;
    }
    if (lower.includes('điều hòa') || lower.includes('máy lạnh') || lower.includes('quạt')) {
        return <AirVent size={13} className="shrink-0 text-slate-600" />;
    }
    if (lower.includes('tủ') || lower.includes('đồ') || lower.includes('kệ')) {
        return <Box size={13} className="shrink-0 text-slate-600" />;
    }
    if (lower.includes('giờ') || lower.includes('tự do') || lower.includes('24')) {
        return <Clock size={13} className="shrink-0 text-slate-600" />;
    }
    if (lower.includes('an ninh') || lower.includes('bảo vệ') || lower.includes('camera')) {
        return <ShieldCheck size={13} className="shrink-0 text-slate-600" />;
    }
    return <Sparkles size={13} className="shrink-0 text-slate-600" />;
}

export function RoomsPage() {
    const navigate = useNavigate();
    const { t } = useTranslation();
    const [searchParams, setSearchParams] = useSearchParams();
    const { options: roomTypeOptions } = useRoomTypes();
    const { provinces, getWardsFor } = useProvinces();
    const [rooms, setRooms] = useState<PublicRoomItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [viewMode, setViewMode] = useState<ViewMode>('list');
    const [pagination, setPagination] = useState({ page: 1, limit: PAGE_SIZE, total: 0, pages: 0 });
    const [showCustomPrice, setShowCustomPrice] = useState(false);

    const queryFromUrl = searchParams.get('q') || '';
    const cityFromUrl = searchParams.get('city') || '';
    const districtFromUrl = searchParams.get('district') || '';
    const roomTypeFromUrl = searchParams.get('roomType') || '';
    const pageFromUrl = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const sortFromUrl = parseSortParam(searchParams.get('sort'));
    const minPriceFromUrl = parsePriceQuery(searchParams.get('minPrice'));
    const maxPriceFromUrl = parsePriceQuery(searchParams.get('maxPrice'));

    const [draftQuery, setDraftQuery] = useState(queryFromUrl);
    const [prevQuery, setPrevQuery] = useState(queryFromUrl);

    if (queryFromUrl !== prevQuery) {
        setPrevQuery(queryFromUrl);
        setDraftQuery(queryFromUrl);
    }

    const [draftMinPrice, setDraftMinPrice] = useState(minPriceFromUrl != null ? String(minPriceFromUrl) : '');
    const [draftMaxPrice, setDraftMaxPrice] = useState(maxPriceFromUrl != null ? String(maxPriceFromUrl) : '');
    const [priceApplyError, setPriceApplyError] = useState('');
    const [prevMinPrice, setPrevMinPrice] = useState(minPriceFromUrl);
    const [prevMaxPrice, setPrevMaxPrice] = useState(maxPriceFromUrl);

    if (minPriceFromUrl !== prevMinPrice || maxPriceFromUrl !== prevMaxPrice) {
        setPrevMinPrice(minPriceFromUrl);
        setPrevMaxPrice(maxPriceFromUrl);
        setDraftMinPrice(minPriceFromUrl != null ? String(minPriceFromUrl) : '');
        setDraftMaxPrice(maxPriceFromUrl != null ? String(maxPriceFromUrl) : '');
        setPriceApplyError('');
    }

    const pricePresets = useMemo(() => getPricePresets(t), [t]);
    const sortOptions = useMemo(() => getSortOptions(t), [t]);

    const typeTabs = useMemo(() => {
        if (!roomTypeOptions || roomTypeOptions.length === 0) {
            return getDefaultRoomTabs(t);
        }
        const translated = roomTypeOptions.map((o) => ({
            value: o.value,
            label: translateRoomTypeLabel(o.value, o.label, t),
        }));
        const hasAll = translated.some((o) => o.value === '');
        return hasAll ? translated : [{ value: '', label: t('rooms.typeAll') }, ...translated];
    }, [roomTypeOptions, t]);

    const priceDropdownOptions: DropdownOption[] = useMemo(() => [
        ...pricePresets.map((p) => ({
            value: p.id,
            label: p.label,
        })),
        { value: 'custom', label: t('pub.rooms.customPriceOption') },
    ], [pricePresets, t]);

    const sortDropdownOptions: DropdownOption<PublicRoomsSort>[] = useMemo(() =>
        sortOptions.map((opt) => ({
            value: opt.value,
            label: opt.label,
        })),
    [sortOptions]);

    const cityDropdownOptions: DropdownOption[] = useMemo(() => {
        const opts: DropdownOption[] = [
            { value: '', label: t('pub.rooms.allProvinces') },
            ...provinces.map((p) => ({ value: p.name, label: p.name })),
        ];
        if (cityFromUrl && !opts.some((o) => o.value === cityFromUrl)) {
            opts.push({ value: cityFromUrl, label: cityFromUrl });
        }
        return opts;
    }, [provinces, cityFromUrl, t]);

    const wardDropdownOptions: DropdownOption[] = useMemo(() => {
        const wards = cityFromUrl ? getWardsFor(cityFromUrl) : [];
        const opts: DropdownOption[] = [
            { value: '', label: cityFromUrl ? t('pub.rooms.allWards') : t('search.noWards') },
            ...wards.map((w) => ({ value: w.name, label: w.name })),
        ];
        if (districtFromUrl && !opts.some((o) => o.value === districtFromUrl)) {
            opts.push({ value: districtFromUrl, label: districtFromUrl });
        }
        return opts;
    }, [cityFromUrl, districtFromUrl, getWardsFor, t]);

    useEffect(() => {
        setLoading(true);
        getPublicRoomsRequest({
            page: pageFromUrl,
            limit: PAGE_SIZE,
            roomType: roomTypeFromUrl || undefined,
            minPrice: minPriceFromUrl,
            maxPrice: maxPriceFromUrl,
            sort: sortFromUrl,
            q: queryFromUrl || undefined,
            city: cityFromUrl || undefined,
            district: districtFromUrl || undefined,
        })
            .then((res) => {
                setRooms(res.data || []);
                setPagination(res.pagination || { page: 1, limit: PAGE_SIZE, total: 0, pages: 0 });
            })
            .catch(() => {
                setRooms([]);
                setPagination({ page: 1, limit: PAGE_SIZE, total: 0, pages: 0 });
            })
            .finally(() => setLoading(false));
    }, [pageFromUrl, roomTypeFromUrl, minPriceFromUrl, maxPriceFromUrl, sortFromUrl, queryFromUrl, cityFromUrl, districtFromUrl]);

    const updateParams = useCallback(
        (updates: Record<string, string | undefined>) => {
            setSearchParams((prev) => {
                const p = new URLSearchParams(prev);
                for (const [key, val] of Object.entries(updates)) {
                    if (val) p.set(key, val);
                    else p.delete(key);
                }
                return p;
            });
        },
        [setSearchParams]
    );

    const autocomplete = useSearchAutocomplete({
        query: draftQuery,
        provinces,
        onSelectSuggestion: (item: AutocompleteSuggestion) => {
            if (item.kind === 'room') {
                navigate(`/room/${item.roomId}`);
                return;
            }
            if (item.kind === 'location') {
                updateParams({
                    city: item.city || undefined,
                    district: item.district || undefined,
                    page: undefined,
                });
                return;
            }
            setDraftQuery(item.label);
            updateParams({ q: item.label, page: undefined });
        },
    });

    const handleSearchSubmit = (e?: React.FormEvent) => {
        e?.preventDefault();
        autocomplete.saveRecentSearch(draftQuery);
        autocomplete.close();
        updateParams({ q: draftQuery.trim() || undefined, page: undefined });
    };

    const handleClearQuery = () => {
        setDraftQuery('');
        updateParams({ q: undefined, page: undefined });
    };

    const handleTypeChange = (type: string) => {
        updateParams({ roomType: type || undefined, page: undefined });
    };

    const handleSortChange = (sort: PublicRoomsSort) => {
        updateParams({
            sort: sort === 'newest' ? undefined : sort,
            page: undefined,
        });
    };

    const handlePricePreset = (preset: PricePreset) => {
        setPriceApplyError('');
        setShowCustomPrice(false);
        if (preset.id === 'any') {
            updateParams({ minPrice: undefined, maxPrice: undefined, page: undefined });
            return;
        }
        updateParams({
            minPrice: preset.min != null ? String(preset.min) : undefined,
            maxPrice: preset.max != null ? String(preset.max) : undefined,
            page: undefined,
        });
    };

    const handleApplyCustomPrice = () => {
        setPriceApplyError('');
        const rawMin = draftMinPrice.replace(/\D/g, '');
        const rawMax = draftMaxPrice.replace(/\D/g, '');
        const min = rawMin ? Number(rawMin) : undefined;
        const max = rawMax ? Number(rawMax) : undefined;
        if (min != null && max != null && min > max) {
            setPriceApplyError(t('rooms.priceInvalidRange'));
            return;
        }
        updateParams({
            minPrice: min != null ? String(min) : undefined,
            maxPrice: max != null ? String(max) : undefined,
            page: undefined,
        });
    };

    const handleClearPrice = () => {
        setPriceApplyError('');
        setShowCustomPrice(false);
        updateParams({ minPrice: undefined, maxPrice: undefined, page: undefined });
    };

    const handleResetAllFilters = () => {
        setPriceApplyError('');
        setShowCustomPrice(false);
        setDraftQuery('');
        const p = new URLSearchParams();
        setSearchParams(p);
    };

    const goToPage = (newPage: number) => {
        if (newPage < 1 || newPage > pagination.pages) return;
        updateParams({ page: newPage > 1 ? String(newPage) : undefined });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleRoomClick = (id: string) => navigate(`/room/${id}`);

    const pageNumbers = useMemo(() => {
        const total = pagination.pages;
        const current = pagination.page;
        const range: number[] = [];
        const start = Math.max(1, current - 2);
        const end = Math.min(total, current + 2);
        for (let i = start; i <= end; i++) range.push(i);
        return range;
    }, [pagination]);

    const activePreset = presetForRange(pricePresets, minPriceFromUrl, maxPriceFromUrl);
    const hasCustomPrice =
        (minPriceFromUrl != null || maxPriceFromUrl != null) && activePreset == null;
    const hasActiveFilters =
        !!queryFromUrl ||
        !!cityFromUrl ||
        !!districtFromUrl ||
        !!roomTypeFromUrl ||
        sortFromUrl !== 'newest' ||
        minPriceFromUrl != null ||
        maxPriceFromUrl != null;

    return (
        <div className="rooms-page">
            <Header onLogin={() => navigate('/login')} onRegister={() => navigate('/register')} />

            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                {/* Page Title */}
                <div className="rooms-title">
                    <h1>{t('rooms.title')}</h1>
                    <p>{t('rooms.subtitle')}</p>
                </div>

                {/* Search & Filter Card */}
                <div className="rooms-filter-card">
                    {/* Row 1: Search Input */}
                    <form onSubmit={handleSearchSubmit} className="rooms-search-bar">
                        <div ref={autocomplete.containerRef} className="relative flex-1">
                            <div className="rooms-search-input-wrap">
                                <Search className="w-4 h-4 text-slate-400 shrink-0 mr-3" />
                                <input
                                    type="text"
                                    value={draftQuery}
                                    autoComplete="off"
                                    role="combobox"
                                    aria-expanded={autocomplete.isOpen}
                                    aria-autocomplete="list"
                                    aria-label={t('pub.rooms.searchAria')}
                                    onFocus={autocomplete.open}
                                    onKeyDown={autocomplete.handleKeyDown}
                                    onChange={(e) => {
                                        setDraftQuery(e.target.value);
                                        autocomplete.open();
                                    }}
                                    placeholder={t('pub.rooms.searchPlaceholder')}
                                    className="rooms-search-input"
                                />
                                {draftQuery && (
                                    <button
                                        type="button"
                                        onClick={handleClearQuery}
                                        className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                                        title={t('pub.rooms.clearKeyword')}
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                            <SearchAutocompleteDropdown {...autocomplete.dropdownProps} />
                        </div>
                        <button type="submit" className="rooms-search-btn">
                            {t('pub.rooms.findRoomBtn')}
                        </button>
                    </form>

                    {/* Row 2: Category Tabs & Controls */}
                    <div className="rooms-filter-row-compact">
                        {/* Category Tabs */}
                        <div className="rooms-category-bar">
                            {typeTabs.map((tab) => {
                                const isActive = (roomTypeFromUrl === tab.value) || (!roomTypeFromUrl && tab.value === '');
                                return (
                                    <button
                                        key={tab.value || 'all'}
                                        type="button"
                                        className={`rooms-cat-btn ${isActive ? 'active' : ''}`}
                                        onClick={() => handleTypeChange(tab.value)}
                                    >
                                        {tab.label}
                                    </button>
                                );
                            })}
                        </div>

                        {/* Controls: City, Ward, Price, Sort, Advanced */}
                        <div className="rooms-filter-controls">
                            {/* City Selector */}
                            <CustomDropdown
                                className="rooms-dropdown"
                                value={cityFromUrl}
                                options={cityDropdownOptions}
                                onChange={(val) => {
                                    updateParams({
                                        city: val || undefined,
                                        district: undefined,
                                        page: undefined,
                                    });
                                }}
                                ariaLabel={t('pub.rooms.filterByProvinceAria')}
                            />

                            {/* Ward / District Selector */}
                            {(cityFromUrl || districtFromUrl) && (
                                <CustomDropdown
                                    className="rooms-dropdown"
                                    value={districtFromUrl}
                                    options={wardDropdownOptions}
                                    onChange={(val) => {
                                        updateParams({
                                            district: val || undefined,
                                            page: undefined,
                                        });
                                    }}
                                    ariaLabel={t('pub.rooms.filterByWardAria')}
                                />
                            )}

                            {/* Price Selector */}
                            <CustomDropdown
                                className="rooms-dropdown"
                                value={
                                    hasCustomPrice
                                        ? 'custom'
                                        : activePreset?.id || 'any'
                                }
                                options={priceDropdownOptions}
                                onChange={(val) => {
                                    if (val === 'custom') {
                                        setShowCustomPrice(true);
                                    } else {
                                        const p = pricePresets.find((x) => x.id === val);
                                        if (p) handlePricePreset(p);
                                    }
                                }}
                                ariaLabel={t('pub.rooms.filterByPriceAria')}
                            />

                            {/* Sort Selector */}
                            <CustomDropdown<PublicRoomsSort>
                                className="rooms-dropdown"
                                value={sortFromUrl}
                                options={sortDropdownOptions}
                                onChange={(val) => handleSortChange(val as PublicRoomsSort)}
                                ariaLabel={t('pub.rooms.sortAria')}
                            />

                            {/* Advanced Search Link */}
                            <button
                                type="button"
                                className="rooms-advanced-link-btn"
                                onClick={() => navigate('/search')}
                                title={t('pub.rooms.advancedFilterTitle')}
                            >
                                <SlidersHorizontal size={14} className="text-primary" aria-hidden />
                                <span>{t('rooms.advancedSearch')}</span>
                            </button>

                            {/* Reset Filters */}
                            {hasActiveFilters && (
                                <button
                                    type="button"
                                    className="rooms-reset-filters"
                                    onClick={handleResetAllFilters}
                                    title={t('pub.rooms.resetAllTitle')}
                                >
                                    {t('pub.rooms.resetShort')}
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Inline Custom Price Row */}
                    {(showCustomPrice || hasCustomPrice) && (
                        <div className="rooms-custom-price-strip">
                            <span className="rooms-custom-price-label">{t('rooms.customPrice')}:</span>
                            <div className="rooms-custom-price-inputs">
                                <input
                                    type="text"
                                    inputMode="numeric"
                                    className="rooms-price-input"
                                    placeholder={t('rooms.minPriceShort')}
                                    value={draftMinPrice}
                                    onChange={(e) => setDraftMinPrice(e.target.value)}
                                />
                                <span className="rooms-price-input-sep">–</span>
                                <input
                                    type="text"
                                    inputMode="numeric"
                                    className="rooms-price-input"
                                    placeholder={t('rooms.maxPriceShort')}
                                    value={draftMaxPrice}
                                    onChange={(e) => setDraftMaxPrice(e.target.value)}
                                />
                                <button type="button" className="rooms-price-action-primary" onClick={handleApplyCustomPrice}>
                                    {t('rooms.applyPrice')}
                                </button>
                                <button type="button" className="rooms-price-action-secondary" onClick={handleClearPrice}>
                                    {t('rooms.clearPrice')}
                                </button>
                            </div>
                            {priceApplyError && (
                                <span className="rooms-price-error" role="alert">
                                    {priceApplyError}
                                </span>
                            )}
                        </div>
                    )}
                </div>

                {/* Stats Row & View Toggle */}
                <div className="rooms-stats">
                    <span className="rooms-count-text">
                        {loading ? t('pub.rooms.loadingList') : t('rooms.showing', { total: pagination.total })}
                    </span>
                    <div className="rooms-stats-actions">
                        <span className="rooms-page-indicator">
                            {t('rooms.page', { page: pagination.page, total: pagination.pages || 1 })}
                        </span>
                        <div className="rooms-view-toggle" role="group" aria-label={t('pub.rooms.viewModeAria')}>
                            <button
                                type="button"
                                className={`rooms-view-btn ${viewMode === 'list' ? 'active' : ''}`}
                                onClick={() => setViewMode('list')}
                                aria-label={t('pub.rooms.listViewAria')}
                                title={t('pub.rooms.listViewTitle')}
                            >
                                <List size={16} />
                            </button>
                            <button
                                type="button"
                                className={`rooms-view-btn ${viewMode === 'grid' ? 'active' : ''}`}
                                onClick={() => setViewMode('grid')}
                                aria-label={t('pub.rooms.gridViewAria')}
                                title={t('pub.rooms.gridViewTitle')}
                            >
                                <LayoutGrid size={16} />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Results List / Grid */}
                <div className={`rooms-results rooms-results--${viewMode}`}>
                    {loading ? (
                        [...Array(6)].map((_, i) => (
                            <div key={i} className="room-card-skeleton">
                                <div className="skel-img" />
                                <div className="skel-body">
                                    <div className="skel-line w80" />
                                    <div className="skel-line w60" />
                                    <div className="skel-line w40" />
                                    <div className="skel-line w80" />
                                </div>
                            </div>
                        ))
                    ) : rooms.length === 0 ? (
                        <div className="rooms-empty">
                            <p className="text-slate-500 text-sm mb-1">{t('pub.rooms.emptyMatching')}</p>
                            <button
                                type="button"
                                className="text-xs font-medium text-primary hover:underline cursor-pointer"
                                onClick={handleResetAllFilters}
                            >
                                {t('rooms.viewAll')}
                            </button>
                        </div>
                    ) : (
                        rooms.map((room) => {
                            const images = room.images || [];
                            const loc = room.rental?.location;
                            const address = loc ? [loc.district, loc.city].filter(Boolean).join(', ') : '';
                            const name = room.roomName || room.title || t('pub.rooms.defaultRoomName');
                            const desc = room.description || '';
                            const amenities = room.amenities || [];
                            const created = room.createdAt;
                            const isRented = room.status === 'rented';

                            return (
                                <div
                                    key={room.id}
                                    className="room-card group"
                                    onClick={() => handleRoomClick(room.id)}
                                    role="button"
                                    tabIndex={0}
                                    onKeyDown={(e) => e.key === 'Enter' && handleRoomClick(room.id)}
                                >
                                    {/* Left Cover Image */}
                                    <div className="room-card-cover">
                                        <ImageWithFallback
                                            src={images[0]}
                                            alt={name}
                                            className="room-cover-img"
                                        />

                                        {/* Image Count Badge */}
                                        <div className="img-count">
                                            <Camera size={13} />
                                            <span>{t('pub.rooms.imageCount', { count: images.length > 0 ? images.length : 1 })}</span>
                                        </div>

                                        {/* Favorite Button */}
                                        <div
                                            className="room-card-fav-corner"
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <RoomFavoriteButton
                                                favoritePayload={mapPublicRoomToFavorite(room, name, address)}
                                                className="room-fav-btn-custom"
                                            />
                                        </div>
                                    </div>

                                    {/* Right Content */}
                                    <div className="room-card-body">
                                        <div className="room-card-main">
                                            {/* Row 1: Title + Status Badge + More button */}
                                            <div className="room-card-header-row">
                                                <div className="room-card-title-group">
                                                    <h3 className="room-card-title"><T>{name}</T></h3>
                                                    <span className={`room-card-badge ${isRented ? 'rented' : 'available'}`}>
                                                        {isRented ? t('listing.rented') : t('pub.rooms.availableBadge')}
                                                    </span>
                                                </div>
                                                <button
                                                    type="button"
                                                    className="room-card-more-btn"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleRoomClick(room.id);
                                                    }}
                                                    title={t('pub.rooms.options')}
                                                    aria-label={t('pub.rooms.options')}
                                                >
                                                    <MoreHorizontal size={16} />
                                                </button>
                                            </div>

                                            {/* Row 2: Price - Area - Location */}
                                            <div className="room-card-meta">
                                                <span className="room-card-price">
                                                    {formatPrice(room.price, t)}
                                                </span>
                                                {room.sizeM2 && (
                                                    <span className="room-card-area">{room.sizeM2} m²</span>
                                                )}
                                                {address && (
                                                    <span className="room-card-location">
                                                        <MapPin size={13} className="shrink-0 text-slate-400" />
                                                        <span className="truncate"><T>{address}</T></span>
                                                    </span>
                                                )}
                                            </div>

                                            {/* Row 3: Amenity Chips */}
                                            {amenities.length > 0 && (
                                                <div className="room-card-amenities">
                                                    {amenities.slice(0, 3).map((a) => (
                                                        <span key={a.id} className="room-card-amenity">
                                                            {getAmenityIcon(a.name)}
                                                            <span><T>{a.name}</T></span>
                                                        </span>
                                                    ))}
                                                    {amenities.length > 3 && (
                                                        <span className="room-card-amenity room-card-amenity--more">
                                                            +{amenities.length - 3}
                                                        </span>
                                                    )}
                                                </div>
                                            )}

                                            {/* Row 4: Description */}
                                            {desc && <p className="room-card-desc"><T>{desc}</T></p>}
                                        </div>

                                        {/* Row 5: Owner Footer & View Button */}
                                        <div className="room-card-owner">
                                            <div className="room-card-owner-info">
                                                <div className="room-card-owner-avatar">
                                                    {(room.rental?.title || 'N')[0]}
                                                </div>
                                                <div className="room-card-owner-text">
                                                    <div className="room-card-owner-name">
                                                        <span className="truncate max-w-[280px]">
                                                            {room.rental?.title ? <T>{room.rental.title}</T> : t('pub.rooms.trustedLandlord')}
                                                        </span>
                                                        <CheckCircle2 size={14} className="text-emerald-500 fill-emerald-100 shrink-0" />
                                                    </div>
                                                    <div className="room-card-owner-date">
                                                        {created ? formatRelativeTimeVi(created, 7) : t('pub.rooms.justPosted')}
                                                    </div>
                                                </div>
                                            </div>

                                            <button
                                                type="button"
                                                className="room-card-view-btn"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleRoomClick(room.id);
                                                }}
                                            >
                                                <span>{t('rentalDetail.viewRoom')}</span>
                                                <ArrowRight size={14} />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                {/* Pagination */}
                {pagination.pages > 1 && (
                    <div className="rooms-pagination">
                        <button
                            type="button"
                            className="rooms-page-btn"
                            disabled={pagination.page <= 1}
                            onClick={() => goToPage(pagination.page - 1)}
                            aria-label={t('pub.common.prevPage')}
                        >
                            ‹
                        </button>
                        {pageNumbers.map((num) => (
                            <button
                                key={num}
                                type="button"
                                className={`rooms-page-btn ${num === pagination.page ? 'active' : ''}`}
                                onClick={() => goToPage(num)}
                            >
                                {num}
                            </button>
                        ))}
                        <button
                            type="button"
                            className="rooms-page-btn"
                            disabled={pagination.page >= pagination.pages}
                            onClick={() => goToPage(pagination.page + 1)}
                            aria-label={t('pub.common.nextPage')}
                        >
                            ›
                        </button>
                    </div>
                )}
            </main>

            <Footer />
        </div>
    );
}
