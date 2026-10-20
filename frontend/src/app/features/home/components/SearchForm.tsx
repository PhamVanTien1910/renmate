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
        { value: '', label: t('search.roomType') || 'Tất cả loại phòng' },
        ...effectiveRoomTypes.map((o) => ({ value: o.value, label: o.label })),
    ];

    return (
        <div className="bg-card rounded-lg p-4 sm:p-5 w-full max-w-3xl mx-auto">
            {/* Search Category Mode Tabs */}
            <div className="flex items-center gap-1 mb-2.5 overflow-x-auto scrollbar-hide">
                <button
                    type="button"
                    onClick={() => setActiveTab('rooms')}
                    className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap h-8 px-3 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                        activeTab === 'rooms'
                            ? 'bg-primary-soft text-foreground'
                            : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                    }`}
                >
                    <Home className="w-3.5 h-3.5" />
                    <span>Tìm phòng trọ</span>
                </button>

                <button
                    type="button"
                    onClick={() => setActiveTab('rentals')}
                    className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap h-8 px-3 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                        activeTab === 'rentals'
                            ? 'bg-primary-soft text-foreground'
                            : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                    }`}
                >
                    <Building2 className="w-3.5 h-3.5" />
                    <span>Tòa nhà / Căn hộ</span>
                </button>

                <button
                    type="button"
                    onClick={() => {
                        setActiveTab('roommates');
                        navigate('/roommate');
                    }}
                    className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap h-8 px-3 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                        activeTab === 'roommates'
                            ? 'bg-primary-soft text-foreground'
                            : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                    }`}
                >
                    <Users className="w-3.5 h-3.5" />
                    <span>Tìm bạn ở ghép</span>
                </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-2.5">
                {/* Main Search Input + Voice Assistant */}
                <div className="flex gap-2 items-center">
                    <Input
                        id="home-search-query"
                        name="searchQuery"
                        aria-label={t('search.placeholder') || 'Nhập địa điểm, khu vực hoặc tên phòng...'}
                        placeholder={
                            activeTab === 'roommates'
                                ? 'Nhập tên hoặc khu vực muốn tìm bạn ở ghép (vd: Hải Châu, Ngũ Hành Sơn...)'
                                : t('search.placeholder') || 'Nhập địa điểm, khu vực hoặc tiện nghi phòng (vd: Gần ĐH Bách Khoa, có ban công...)'
                        }
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        prefix={<SearchOutlined className="text-muted-foreground mr-1" />}
                        className="flex-1"
                    />
                    <div className="shrink-0">
                        <VoiceSearchButton
                            onResult={handleVoiceResult}
                            onInterim={(text) => setSearchQuery(text)}
                            size="sm"
                        />
                    </div>
                </div>

                {locationsError && (
                    <Alert type="warning" message={locationsError} showIcon className="rounded-lg" />
                )}

                {/* Filter Selects Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                    <Select
                        id="home-search-city"
                        aria-label={t('search.city') || 'Tỉnh / Thành phố'}
                        placeholder={t('search.city') || 'Tỉnh / Thành phố'}
                        value={filters.city || undefined}
                        onChange={(v) => handleFilterChange('city', v || '')}
                        options={cityOptions}
                        allowClear
                        loading={locationsLoading}
                        notFoundContent={locationsLoading ? undefined : t('search.noProvinces')}
                        className="w-full"
                    />
                    <Select
                        id="home-search-ward"
                        aria-label={t('search.ward') || 'Quận / Huyện'}
                        placeholder={t('search.ward') || 'Quận / Huyện'}
                        value={filters.district || undefined}
                        onChange={(v) => handleFilterChange('district', v || '')}
                        options={wardOptions}
                        allowClear
                        disabled={!filters.city}
                        loading={locationsLoading}
                        notFoundContent={!filters.city ? undefined : t('search.noWards')}
                        className="w-full"
                    />
                    <Select
                        id="home-search-price"
                        aria-label={t('search.priceRange') || 'Khoảng giá'}
                        placeholder={t('search.priceRange') || 'Khoảng giá'}
                        value={filters.priceRange || undefined}
                        onChange={(v) => handleFilterChange('priceRange', v || '')}
                        options={PRICE_OPTIONS.filter((o) => o.value !== '').map((o) => ({ value: o.value, label: o.label }))}
                        allowClear
                        className="w-full"
                    />
                    <Select
                        id="home-search-room-type"
                        aria-label={t('search.roomType') || 'Loại phòng'}
                        placeholder={t('search.roomType') || 'Loại phòng'}
                        value={filters.roomType || undefined}
                        onChange={(v) => handleFilterChange('roomType', v || '')}
                        options={roomTypeOptionsFormatted}
                        allowClear
                        className="w-full"
                    />
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2">
                    <Button
                        type="primary"
                        htmlType="submit"
                        icon={<SearchOutlined />}
                        className="flex-1 touch-manipulation"
                    >
                        {t('search.search') || 'Tìm kiếm ngay'}
                    </Button>
                    <Button
                        type="default"
                        onClick={() => navigate('/search')}
                        className="touch-manipulation"
                        icon={<SlidersOutlined />}
                    >
                        {t('search.advancedSearch') || 'Bộ lọc nâng cao'}
                    </Button>
                </div>
            </form>
        </div>
    );
}
