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
            navigate('/find-roommate');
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
        { value: '', label: t('search.roomType') || 'Tất cả loại phòng' },
        ...effectiveRoomTypes.map((o) => ({ value: o.value, label: o.label })),
    ];

    return (
        <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-[0_20px_50px_-15px_rgba(0,0,0,0.3)] border border-slate-200/80 p-5 sm:p-6 md:p-7 w-full max-w-3xl mx-auto transition-all">
            
            {/* Search Category Mode Tabs */}
            <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-100">
                <button
                    type="button"
                    onClick={() => setActiveTab('rooms')}
                    className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                        activeTab === 'rooms'
                            ? 'bg-[#7A5197] text-white shadow-xs'
                            : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                    }`}
                >
                    <Home className="w-3.5 h-3.5" />
                    <span>Tìm phòng trọ</span>
                </button>

                <button
                    type="button"
                    onClick={() => setActiveTab('rentals')}
                    className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                        activeTab === 'rentals'
                            ? 'bg-[#7A5197] text-white shadow-xs'
                            : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                    }`}
                >
                    <Building2 className="w-3.5 h-3.5" />
                    <span>Tòa nhà / Căn hộ</span>
                </button>

                <button
                    type="button"
                    onClick={() => {
                        setActiveTab('roommates');
                        navigate('/find-roommate');
                    }}
                    className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                        activeTab === 'roommates'
                            ? 'bg-[#7A5197] text-white shadow-xs'
                            : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                    }`}
                >
                    <Users className="w-3.5 h-3.5" />
                    <span>Tìm bạn ở ghép</span>
                </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
                {/* Main Search Input + Voice Assistant */}
                <div className="flex gap-2.5 items-center">
                    <Input
                        id="home-search-query"
                        name="searchQuery"
                        aria-label={t('search.placeholder') || 'Nhập địa điểm, khu vực hoặc tên phòng...'}
                        size="large"
                        placeholder={
                            activeTab === 'roommates'
                                ? 'Nhập tên hoặc khu vực muốn tìm bạn ở ghép (vd: Hải Châu, Ngũ Hành Sơn...)'
                                : t('search.placeholder') || 'Nhập địa điểm, khu vực hoặc tiện nghi phòng (vd: Gần ĐH Bách Khoa, có ban công...)'
                        }
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        prefix={<SearchOutlined className="text-[#7A5197] text-lg mr-1.5" />}
                        className="flex-1 rounded-2xl border-slate-200 hover:border-[#7A5197] focus:border-[#7A5197] shadow-2xs h-12 text-sm sm:text-base [&_.ant-input]:!rounded-2xl"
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
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    <Select
                        id="home-search-city"
                        aria-label={t('search.city') || 'Tỉnh / Thành phố'}
                        size="large"
                        placeholder={t('search.city') || 'Tỉnh / Thành phố'}
                        value={filters.city || undefined}
                        onChange={(v) => handleFilterChange('city', v || '')}
                        options={cityOptions}
                        allowClear
                        loading={locationsLoading}
                        notFoundContent={locationsLoading ? undefined : t('search.noProvinces')}
                        className="w-full rounded-xl [&_.ant-select-selector]:!rounded-xl [&_.ant-select-selector]:!border-slate-200"
                    />
                    <Select
                        id="home-search-ward"
                        aria-label={t('search.ward') || 'Quận / Huyện'}
                        size="large"
                        placeholder={t('search.ward') || 'Quận / Huyện'}
                        value={filters.district || undefined}
                        onChange={(v) => handleFilterChange('district', v || '')}
                        options={wardOptions}
                        allowClear
                        disabled={!filters.city}
                        loading={locationsLoading}
                        notFoundContent={!filters.city ? undefined : t('search.noWards')}
                        className="w-full rounded-xl [&_.ant-select-selector]:!rounded-xl [&_.ant-select-selector]:!border-slate-200"
                    />
                    <Select
                        id="home-search-price"
                        aria-label={t('search.priceRange') || 'Khoảng giá'}
                        size="large"
                        placeholder={t('search.priceRange') || 'Khoảng giá'}
                        value={filters.priceRange || undefined}
                        onChange={(v) => handleFilterChange('priceRange', v || '')}
                        options={PRICE_OPTIONS.filter((o) => o.value !== '').map((o) => ({ value: o.value, label: o.label }))}
                        allowClear
                        className="w-full rounded-xl [&_.ant-select-selector]:!rounded-xl [&_.ant-select-selector]:!border-slate-200"
                    />
                    <Select
                        id="home-search-room-type"
                        aria-label={t('search.roomType') || 'Loại phòng'}
                        size="large"
                        placeholder={t('search.roomType') || 'Loại phòng'}
                        value={filters.roomType || undefined}
                        onChange={(v) => handleFilterChange('roomType', v || '')}
                        options={roomTypeOptionsFormatted}
                        allowClear
                        className="w-full rounded-xl [&_.ant-select-selector]:!rounded-xl [&_.ant-select-selector]:!border-slate-200"
                    />
                </div>

                {/* Golden Ratio Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                    <Button
                        type="primary"
                        htmlType="submit"
                        size="large"
                        icon={<SearchOutlined className="text-base" />}
                        className="flex-[1.618] rounded-xl font-bold h-11 sm:h-[48px] touch-manipulation text-white bg-linear-to-r from-[#7A5197] to-[#5B3777] border-0 shadow-[0_4px_16px_rgba(122,81,151,0.35)] hover:shadow-[0_6px_22px_rgba(122,81,151,0.5)] transition-all duration-200 active:scale-[0.985] flex items-center justify-center gap-2 cursor-pointer"
                    >
                        {t('search.search') || 'Tìm kiếm ngay'}
                    </Button>
                    <Button
                        size="large"
                        type="default"
                        onClick={() => navigate('/search')}
                        className="flex-1 rounded-xl font-semibold h-11 sm:h-[48px] flex items-center justify-center gap-2 touch-manipulation border border-slate-200 hover:border-[#7A5197] text-slate-700 hover:!text-[#7A5197] bg-white hover:!bg-slate-50 transition-all duration-200 active:scale-[0.985] cursor-pointer"
                        icon={<SlidersOutlined className="text-base text-[#7A5197]" />}
                    >
                        {t('search.advancedSearch') || 'Bộ lọc nâng cao'}
                    </Button>
                </div>
            </form>
        </div>
    );
}
