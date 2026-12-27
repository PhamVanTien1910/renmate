import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Input, Select, Button, Alert, Modal } from 'antd';
import { SearchOutlined, SlidersOutlined } from '@ant-design/icons';
import { getPriceOptions } from '../constants';
import { ROOM_TYPE_OPTIONS } from '@/lib/constants/room-types';
import { useProvinces } from '@/app/hooks/useProvinces';
import { useRoomTypes } from '@/app/hooks/useRoomTypes';
import { VoiceSearchButton } from '@/app/components/VoiceSearchButton';
import { ImageWithFallback } from '@/app/components/ImageWithFallback';
import { T } from '@/app/components/T';
import {
    useSearchAutocomplete,
    SearchAutocompleteDropdown,
    type AutocompleteSuggestion,
} from '@/app/components/search-autocomplete';
import {
    sendAiNaturalSearchRequest,
    type AiNaturalSearchResponse,
} from '@/lib/api';
import {
    Users,
    Home,
    Building2,
    MapPin,
    ArrowRight,
    ExternalLink,
    Bot,
    CalendarCheck,
} from 'lucide-react';

interface SearchFormProps {
    onSearch: (query: string, filters: SearchFilters, activeTab?: 'rooms' | 'rentals') => void;
    onLogin?: () => void;
    hideRoommates?: boolean;
}

export interface SearchFilters {
    city: string;
    district: string;
    address: string;
    priceRange: string;
    roomType: string;
    amenities?: string[];
    minArea?: number;
    maxArea?: number;
}

export function SearchForm({ onSearch, hideRoommates = false }: SearchFormProps) {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { provinces, getWardsFor, loading: locationsLoading, error: locationsError } = useProvinces();
    const { options: roomTypeOptions } = useRoomTypes();

    const [activeTab, setActiveTab] = useState<'rooms' | 'rentals' | 'roommates'>('rooms');
    const [searchQuery, setSearchQuery] = useState('');
    const [filters, setFilters] = useState<SearchFilters>({
        city: '',
        district: '',
        address: '',
        priceRange: '',
        roomType: '',
    });

    // AI Natural Language Search states
    const [aiSearching, setAiSearching] = useState(false);
    const [aiModalOpen, setAiModalOpen] = useState(false);
    const [aiResults, setAiResults] = useState<AiNaturalSearchResponse | null>(null);
    const [aiError, setAiError] = useState<string | null>(null);

    const doSearch = (query: string) => {
        if (activeTab === 'roommates') {
            navigate('/roommate');
            return;
        }
        onSearch(query.trim(), { ...filters }, activeTab);
    };

    const handleAiSearch = async (overrideQuery?: string) => {
        const domInputVal = (document.querySelector('input[name="searchQuery"]') as HTMLInputElement)?.value;
        const queryToSearch = (overrideQuery ?? (searchQuery || domInputVal) ?? '').trim();
        if (!queryToSearch) {
            setAiError(t('pub.home.searchForm.aiEmptyError'));
            return;
        }
        if (!searchQuery && queryToSearch) {
            setSearchQuery(queryToSearch);
        }

        setAiSearching(true);
        setAiError(null);
        try {
            const res = await sendAiNaturalSearchRequest({
                query: queryToSearch,
                limit: 6,
                city_hint: filters.city || 'Đà Nẵng',
            });
            if (!res.rooms || res.rooms.length === 0) {
                setAiError(t('pub.home.searchForm.aiNoResults'));
                return;
            }
            setAiResults(res);
            setAiModalOpen(true);
        } catch (err: any) {
            console.error('AI natural language search error:', err);
            setAiError(err.message || t('pub.home.searchForm.aiError'));
        } finally {
            setAiSearching(false);
        }
    };

    const handleVoiceResult = (transcript: string) => {
        setSearchQuery(transcript);
        doSearch(transcript);
    };

    const handleFilterChange = (key: keyof SearchFilters, value: string) => {
        setFilters((prev) => {
            const next = { ...prev, [key]: value };
            if (key === 'city') next.district = '';
            return next;
        });
    };

    const handleApplyAiFilters = () => {
        if (!aiResults) return;
        const { district, city, min_price, max_price, room_type, amenities } = aiResults.parsed_filters;
        const params = new URLSearchParams();
        if (district) params.set('district', district);
        if (city) params.set('city', city);
        if (min_price != null) params.set('minPrice', String(min_price));
        if (max_price != null) params.set('maxPrice', String(max_price));
        if (room_type) params.set('roomType', room_type);
        if (amenities?.length) params.set('amenities', amenities.join(','));
        if (searchQuery.trim()) params.set('q', searchQuery.trim());
        setAiModalOpen(false);
        navigate(`/search?${params.toString()}`);
    };

    const cityOptions = provinces.map((p) => ({ value: p.name, label: p.name }));
    const wardOptions = filters.city ? getWardsFor(filters.city).map((w) => ({ value: w.name, label: w.name })) : [];
    const wardsInSelectedCity = filters.city ? getWardsFor(filters.city) : [];

    const handleAutocompleteSelect = (item: AutocompleteSuggestion) => {
        if (item.kind === 'room') {
            navigate(`/room/${item.roomId}`);
            return;
        }
        if (item.kind === 'location') {
            const nextFilters: SearchFilters = {
                ...filters,
                city: item.city,
                district: item.district || '',
            };
            setFilters(nextFilters);
            setSearchQuery('');
            if (activeTab === 'roommates') {
                navigate('/roommate');
                return;
            }
            onSearch('', nextFilters, activeTab);
            return;
        }
        setSearchQuery(item.label);
        doSearch(item.label);
    };

    const autocomplete = useSearchAutocomplete({
        query: searchQuery,
        enabled: activeTab !== 'roommates',
        provinces,
        wardsInSelectedCity,
        selectedCity: filters.city,
        onSelectSuggestion: handleAutocompleteSelect,
    });

    const handleSubmitWithHistory = (e: React.FormEvent) => {
        e.preventDefault();
        autocomplete.saveRecentSearch(searchQuery);
        autocomplete.close();
        doSearch(searchQuery);
    };
    const priceOptions = useMemo(() => getPriceOptions(t), [t]);
    const effectiveRoomTypes = roomTypeOptions.length > 0 ? roomTypeOptions : ROOM_TYPE_OPTIONS.filter((o) => o.value);
    const roomTypeLabelForValue = (val: string, fallback: string) => {
        const lower = val.toLowerCase();
        if (lower === 'single' || lower === 'private') return t('rooms.typeSingle');
        if (lower === 'double') return t('pub.rooms.typeDouble');
        if (lower === 'shared') return t('rooms.typeShared');
        if (lower === 'studio') return t('rooms.typeStudio');
        if (lower === 'apartment') return t('pub.rooms.typeApartment');
        return fallback;
    };
    const roomTypeOptionsFormatted = [
        { value: '', label: t('search.roomType') },
        ...effectiveRoomTypes.map((o) => ({ value: o.value, label: roomTypeLabelForValue(o.value, o.label) })),
    ];

    return (
        <div className="bg-card/95 backdrop-blur-md rounded-2xl p-5 sm:p-6 lg:p-7 w-full max-w-4xl mx-auto shadow-2xl border border-border/60 transition-all">
            {/* Search Category Mode Tabs */}
            <div className="flex items-center gap-2 mb-3.5 sm:mb-4 overflow-x-auto scrollbar-hide">
                <button
                    type="button"
                    onClick={() => setActiveTab('rooms')}
                    className={`flex shrink-0 items-center gap-2 whitespace-nowrap h-9 sm:h-10 px-4 rounded-xl text-sm sm:text-[15px] font-medium transition-all cursor-pointer ${
                        activeTab === 'rooms'
                            ? 'bg-primary-soft text-foreground font-semibold shadow-xs'
                            : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                    }`}
                >
                    <Home className="w-4 h-4 text-primary" />
                    <span>{t('pub.home.searchForm.tabRooms')}</span>
                </button>

                <button
                    type="button"
                    onClick={() => setActiveTab('rentals')}
                    className={`flex shrink-0 items-center gap-2 whitespace-nowrap h-9 sm:h-10 px-4 rounded-xl text-sm sm:text-[15px] font-medium transition-all cursor-pointer ${
                        activeTab === 'rentals'
                            ? 'bg-primary-soft text-foreground font-semibold shadow-xs'
                            : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                    }`}
                >
                    <Building2 className="w-4 h-4 text-primary" />
                    <span>{t('pub.home.searchForm.tabRentals')}</span>
                </button>

                {!hideRoommates && (
                    <button
                        type="button"
                        onClick={() => {
                            setActiveTab('roommates');
                            navigate('/roommate');
                        }}
                        className={`flex shrink-0 items-center gap-2 whitespace-nowrap h-9 sm:h-10 px-4 rounded-xl text-sm sm:text-[15px] font-medium transition-all cursor-pointer ${
                            activeTab === 'roommates'
                                ? 'bg-primary-soft text-foreground font-semibold shadow-xs'
                                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                        }`}
                    >
                        <Users className="w-4 h-4 text-primary" />
                        <span>{t('nav.findRoommate')}</span>
                    </button>
                )}
            </div>

            <form onSubmit={handleSubmitWithHistory} className="space-y-3 sm:space-y-3.5">
                {/* Main Search Input + Voice Assistant */}
                <div className="flex gap-2.5 items-center">
                    <div ref={autocomplete.containerRef} className="relative flex-1">
                        <Input
                            id="home-search-query"
                            name="searchQuery"
                            size="large"
                            autoComplete="off"
                            role="combobox"
                            aria-expanded={autocomplete.isOpen}
                            aria-autocomplete="list"
                            aria-label={t('pub.home.searchForm.searchAria')}
                            placeholder={
                                activeTab === 'roommates'
                                    ? t('pub.home.searchForm.roommatePlaceholder')
                                    : t('pub.home.searchForm.roomPlaceholder')
                            }
                            value={searchQuery}
                            onFocus={autocomplete.open}
                            onKeyDown={autocomplete.handleKeyDown}
                            onChange={(e) => {
                                setSearchQuery(e.target.value);
                                autocomplete.open();
                            }}
                            prefix={<SearchOutlined className="text-muted-foreground text-base mr-1.5" />}
                            className="w-full !h-12 !rounded-xl !text-sm sm:!text-base shadow-xs"
                        />
                        <SearchAutocompleteDropdown {...autocomplete.dropdownProps} />
                    </div>
                    <div className="shrink-0">
                        <VoiceSearchButton
                            onResult={handleVoiceResult}
                            onInterim={(text) => setSearchQuery(text)}
                            size="md"
                        />
                    </div>
                </div>

                {locationsError && (
                    <Alert type="warning" message={locationsError} showIcon className="rounded-xl" />
                )}
                {aiError && (
                    <Alert type="error" message={aiError} showIcon closable onClose={() => setAiError(null)} className="rounded-xl" />
                )}

                {/* Standard Filter Selects Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
                    <Select
                        id="home-search-city"
                        size="large"
                        aria-label={t('search.city')}
                        placeholder={t('search.city')}
                        value={filters.city || undefined}
                        onChange={(v) => handleFilterChange('city', v || '')}
                        options={cityOptions}
                        allowClear
                        loading={locationsLoading}
                        notFoundContent={locationsLoading ? undefined : t('search.noProvinces')}
                        className="w-full !h-11 [&_.ant-select-selector]:!h-11 [&_.ant-select-selector]:!rounded-xl [&_.ant-select-selection-item]:!leading-[42px] [&_.ant-select-selection-placeholder]:!leading-[42px]"
                    />
                    <Select
                        id="home-search-ward"
                        size="large"
                        aria-label={t('search.ward')}
                        placeholder={t('search.ward')}
                        value={filters.district || undefined}
                        onChange={(v) => handleFilterChange('district', v || '')}
                        options={wardOptions}
                        allowClear
                        disabled={!filters.city}
                        loading={locationsLoading}
                        notFoundContent={!filters.city ? undefined : t('search.noWards')}
                        className="w-full !h-11 [&_.ant-select-selector]:!h-11 [&_.ant-select-selector]:!rounded-xl [&_.ant-select-selection-item]:!leading-[42px] [&_.ant-select-selection-placeholder]:!leading-[42px]"
                    />
                    <Select
                        id="home-search-price"
                        size="large"
                        aria-label={t('search.priceRange')}
                        placeholder={t('search.priceRange')}
                        value={filters.priceRange || undefined}
                        onChange={(v) => handleFilterChange('priceRange', v || '')}
                        options={priceOptions.filter((o) => o.value !== '').map((o) => ({ value: o.value, label: o.label }))}
                        allowClear
                        className="w-full !h-11 [&_.ant-select-selector]:!h-11 [&_.ant-select-selector]:!rounded-xl [&_.ant-select-selection-item]:!leading-[42px] [&_.ant-select-selection-placeholder]:!leading-[42px]"
                    />
                    <Select
                        id="home-search-room-type"
                        size="large"
                        aria-label={t('search.roomType')}
                        placeholder={t('search.roomType')}
                        value={filters.roomType || undefined}
                        onChange={(v) => handleFilterChange('roomType', v || '')}
                        options={roomTypeOptionsFormatted}
                        allowClear
                        className="w-full !h-11 [&_.ant-select-selector]:!h-11 [&_.ant-select-selector]:!rounded-xl [&_.ant-select-selection-item]:!leading-[42px] [&_.ant-select-selection-placeholder]:!leading-[42px]"
                    />
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap sm:flex-nowrap gap-2.5 pt-0.5">
                    <Button
                        type="primary"
                        htmlType="submit"
                        size="large"
                        icon={<SearchOutlined />}
                        className="flex-1 !h-12 !rounded-xl !text-sm sm:!text-base font-semibold touch-manipulation shadow-sm cursor-pointer"
                    >
                        {t('search.search')}
                    </Button>
                    <Button
                        type="default"
                        htmlType="button"
                        size="large"
                        loading={aiSearching}
                        onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleAiSearch();
                        }}
                        className="!h-12 !rounded-xl !text-sm sm:!text-base font-semibold border-primary/40 text-primary hover:border-primary hover:text-primary-hover bg-primary-soft/40 cursor-pointer"
                    >
                        {aiSearching ? t('pub.home.searchForm.aiAnalyzing') : t('pub.home.searchForm.aiSearchBtn')}
                    </Button>
                    <Button
                        type="default"
                        size="large"
                        onClick={() => navigate('/search')}
                        className="touch-manipulation !h-12 !rounded-xl !text-sm sm:!text-base font-medium px-5 sm:px-6 cursor-pointer"
                        icon={<SlidersOutlined />}
                    >
                        {t('search.advancedSearch')}
                    </Button>
                </div>
            </form>

            {/* AI Search Result Modal */}
            <Modal
                open={aiModalOpen}
                onCancel={() => setAiModalOpen(false)}
                footer={null}
                width={860}
                centered
                destroyOnClose
                title={
                    <div className="pb-1">
                        <div className="flex items-center gap-2">
                            <h3 className="text-lg sm:text-xl font-bold text-foreground m-0 leading-tight">
                                {t('pub.home.searchForm.aiModalTitle')}
                            </h3>
                            <span className="bg-amber-400 text-neutral-900 font-bold text-[11px] px-2 py-0.5 rounded-full uppercase tracking-wider leading-none">
                                {t('pub.home.searchForm.badgeNew')}
                            </span>
                        </div>
                        <p className="text-xs sm:text-sm text-muted-foreground m-0 mt-1">
                            {t('pub.home.searchForm.aiModalSubtitle')}
                        </p>
                    </div>
                }
            >
                {aiResults && (
                    <div className="pt-2 space-y-3.5">
                        {/* Notice Box */}
                        <div className="p-3 sm:p-3.5 rounded-xl bg-[#F0F4FF] dark:bg-primary-soft/30 border border-[#D6E4FF] dark:border-primary/20 flex items-center gap-2.5">
                            <div className="w-6 h-6 rounded-md bg-transparent flex items-center justify-center shrink-0 text-primary">
                                <CalendarCheck className="w-5 h-5 text-primary" />
                            </div>
                            <p className="text-xs sm:text-sm text-foreground m-0 leading-normal">
                                {t('pub.home.searchForm.aiFoundPrefix')}{' '}
                                <span className="font-bold text-primary">
                                    {t('pub.home.searchForm.aiFoundCount', { count: aiResults.total })}
                                </span>{' '}
                                {t('pub.home.searchForm.aiFoundSuffix', { query: searchQuery })}
                            </p>
                        </div>

                        {/* Room Cards List */}
                        {aiResults.rooms.length === 0 ? (
                            <div className="text-center py-10 px-4">
                                <p className="text-sm text-muted-foreground m-0">
                                    {t('pub.home.searchForm.aiModalEmpty')}
                                </p>
                                <p className="text-xs text-muted-foreground mt-1">
                                    {t('pub.home.searchForm.aiModalEmptyHint')}
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-3 max-h-[55vh] overflow-y-auto pr-1">
                                {aiResults.rooms.map((room) => (
                                    <div
                                        key={room.id}
                                        className="p-3 sm:p-3.5 rounded-xl border border-slate-200 dark:border-border bg-card flex flex-col sm:flex-row gap-3.5 sm:gap-4 items-start sm:items-center justify-between transition-all"
                                    >
                                        <div className="flex gap-3.5 sm:gap-4 items-center min-w-0 flex-1">
                                            {/* Room image */}
                                            <div className="relative w-28 h-20 sm:w-36 sm:h-24 rounded-lg overflow-hidden shrink-0 bg-muted">
                                                <ImageWithFallback
                                                    src={room.image_url || room.images?.[0] || '/placeholder-room.svg'}
                                                    alt={room.title}
                                                    className="w-full h-full object-cover"
                                                />
                                                <span className="absolute top-1.5 left-1.5 bg-[#059669] text-white font-bold text-[11px] px-2 py-0.5 rounded shadow-xs leading-tight">
                                                    {t('pub.home.searchForm.matchPercent', { percent: room.match_score })}
                                                </span>
                                            </div>

                                            {/* Details */}
                                            <div className="min-w-0 flex-1 space-y-1">
                                                <h4 className="text-sm sm:text-base font-bold text-foreground line-clamp-1 m-0">
                                                    <T>{room.title}</T>
                                                </h4>
                                                <p className="text-xs sm:text-sm m-0 leading-tight">
                                                    <span className="font-bold text-primary">{room.formatted_price}{t('listing.perMonth')}</span>
                                                    {room.size_m2 ? (
                                                        <span className="text-muted-foreground"> · {room.size_m2} m²</span>
                                                    ) : null}
                                                </p>
                                                {room.address && (
                                                    <p className="text-xs text-muted-foreground truncate m-0 flex items-center gap-1">
                                                        <MapPin className="w-3.5 h-3.5 shrink-0 text-muted-foreground" />
                                                        <span className="truncate"><T>{room.address}</T>, <T>{room.district}</T></span>
                                                    </p>
                                                )}

                                                {/* AI Reason pill (blue tint) */}
                                                {room.ai_reason && (
                                                    <div className="text-xs text-primary bg-[#F0F4FF] dark:bg-primary-soft/40 px-3 py-1.5 rounded-lg font-normal mt-1 leading-snug w-full sm:w-fit">
                                                        <T>{room.ai_reason}</T>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Action Button */}
                                        <div className="w-full sm:w-auto shrink-0 flex items-center justify-end">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setAiModalOpen(false);
                                                    navigate(room.url || `/room/${room.id}`);
                                                }}
                                                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer border-0 shadow-xs"
                                            >
                                                <span>{t('listing.viewDetail')}</span>
                                                <ExternalLink className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Modal Footer */}
                        <div className="pt-3 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-2.5">
                            <span className="text-xs sm:text-sm text-muted-foreground">
                                {t('pub.home.searchForm.aiBestResultsCount', { count: aiResults.total })}
                            </span>
                            <div className="flex gap-2.5 w-full sm:w-auto justify-end">
                                <button
                                    type="button"
                                    onClick={() => setAiModalOpen(false)}
                                    className="flex-1 sm:flex-none px-4 py-2 rounded-lg border border-border hover:bg-muted text-foreground text-xs sm:text-sm font-medium transition-colors cursor-pointer bg-card"
                                >
                                    {t('pub.common.close')}
                                </button>
                                <button
                                    type="button"
                                    onClick={handleApplyAiFilters}
                                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer border-0 shadow-xs"
                                >
                                    <span>{t('pub.home.searchForm.viewOnSearchPage')}</span>
                                    <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
}
