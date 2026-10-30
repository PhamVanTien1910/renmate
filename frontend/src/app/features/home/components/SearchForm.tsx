import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Input, Select, Button, Alert } from 'antd';
import { SearchOutlined, SlidersOutlined } from '@ant-design/icons';
import { PRICE_OPTIONS } from '../constants';
import { ROOM_TYPE_OPTIONS } from '@/lib/constants/room-types';
import { useProvinces } from '@/app/hooks/useProvinces';
import { useRoomTypes } from '@/app/hooks/useRoomTypes';
import { VoiceSearchButton } from '@/app/components/VoiceSearchButton';
import { Users, Home, Building2 } from 'lucide-react';

interface SearchFormProps {
    onSearch: (query: string, filters: SearchFilters) => void;
    onLogin?: () => void;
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

export function SearchForm({ onSearch }: SearchFormProps) {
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

    const doSearch = (query: string) => {
        if (activeTab === 'roommates') {
            navigate('/roommate');
            return;
        }
        onSearch(query, { ...filters });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        doSearch(searchQuery);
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

    const cityOptions = provinces.map((p) => ({ value: p.name, label: p.name }));
    const wardOptions = filters.city ? getWardsFor(filters.city).map((w) => ({ value: w.name, label: w.name })) : [];
    const effectiveRoomTypes = roomTypeOptions.length > 0 ? roomTypeOptions : ROOM_TYPE_OPTIONS.filter((o) => o.value);
    const roomTypeOptionsFormatted = [
        { value: '', label: t('search.roomType') || 'Loại phòng' },
        ...effectiveRoomTypes.map((o) => ({ value: o.value, label: o.label })),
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
                    <span>Tìm phòng trọ</span>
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
                    <span>Tòa nhà / Căn hộ</span>
                </button>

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
                    <span>Tìm bạn ở ghép</span>
                </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-3.5">
                {/* Main Search Input + Voice Assistant */}
                <div className="flex gap-2.5 items-center">
                    <Input
                        id="home-search-query"
                        name="searchQuery"
                        size="large"
                        aria-label={t('search.placeholder') || 'Nhập địa điểm, tiện nghi hoặc mô tả phòng...'}
                        placeholder={
                            activeTab === 'roommates'
                                ? 'Nhập tên hoặc khu vực muốn tìm bạn ở ghép (vd: Hải Châu, Ngũ Hành Sơn...)'
                                : t('search.placeholder') || 'Nhập địa điểm, tiện nghi hoặc mô tả phòng (vd: Phòng có ban công quận 10)'
                        }
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        prefix={<SearchOutlined className="text-muted-foreground text-base mr-1.5" />}
                        className="flex-1 !h-12 !rounded-xl !text-sm sm:!text-base shadow-xs"
                    />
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

                {/* Filter Selects Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
                    <Select
                        id="home-search-city"
                        size="large"
                        aria-label={t('search.city') || 'Tỉnh / Thành phố'}
                        placeholder={t('search.city') || 'Tỉnh / Thành phố'}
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
                        aria-label={t('search.ward') || 'Phường / Xã'}
                        placeholder={t('search.ward') || 'Phường / Xã'}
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
                        aria-label={t('search.priceRange') || 'Khoảng giá'}
                        placeholder={t('search.priceRange') || 'Khoảng giá'}
                        value={filters.priceRange || undefined}
                        onChange={(v) => handleFilterChange('priceRange', v || '')}
                        options={PRICE_OPTIONS.filter((o) => o.value !== '').map((o) => ({ value: o.value, label: o.label }))}
                        allowClear
                        className="w-full !h-11 [&_.ant-select-selector]:!h-11 [&_.ant-select-selector]:!rounded-xl [&_.ant-select-selection-item]:!leading-[42px] [&_.ant-select-selection-placeholder]:!leading-[42px]"
                    />
                    <Select
                        id="home-search-room-type"
                        size="large"
                        aria-label={t('search.roomType') || 'Loại phòng'}
                        placeholder={t('search.roomType') || 'Loại phòng'}
                        value={filters.roomType || undefined}
                        onChange={(v) => handleFilterChange('roomType', v || '')}
                        options={roomTypeOptionsFormatted}
                        allowClear
                        className="w-full !h-11 [&_.ant-select-selector]:!h-11 [&_.ant-select-selector]:!rounded-xl [&_.ant-select-selection-item]:!leading-[42px] [&_.ant-select-selection-placeholder]:!leading-[42px]"
                    />
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2.5 pt-0.5">
                    <Button
                        type="primary"
                        htmlType="submit"
                        size="large"
                        icon={<SearchOutlined />}
                        className="flex-1 !h-12 !rounded-xl !text-sm sm:!text-base font-semibold touch-manipulation shadow-sm cursor-pointer"
                    >
                        {t('search.search') || 'Tìm kiếm'}
                    </Button>
                    <Button
                        type="default"
                        size="large"
                        onClick={() => navigate('/search')}
                        className="touch-manipulation !h-12 !rounded-xl !text-sm sm:!text-base font-medium px-5 sm:px-6 cursor-pointer"
                        icon={<SlidersOutlined />}
                    >
                        {t('search.advancedSearch') || 'Tìm kiếm nâng cao'}
                    </Button>
                </div>
            </form>
        </div>
    );
}
