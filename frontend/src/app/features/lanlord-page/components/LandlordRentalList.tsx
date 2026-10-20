import { useMemo, useState } from 'react';
import { Tag, Typography, Empty, Select, Input, Checkbox, InputNumber, Button } from 'antd';
import {
    EnvironmentOutlined,
    HeartOutlined,
    HeartFilled,
    PictureOutlined,
    LeftOutlined,
    RightOutlined,
    TeamOutlined,
    ExpandOutlined,
    SearchOutlined,
    FilterOutlined,
    DownOutlined,
    UpOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { ImageWithFallback } from '@/app/components/ImageWithFallback';

const { Text, Title } = Typography;

/* ───── Types ───── */

interface RentalItem {
    id: string;
    title: string;
    description: string | null;
    status: string;
    createdAt: string;
    location: { address: string; district: string | null; city: string | null } | null;
    images: string[];
    roomCount: number;
}

interface RoomItem {
    id: string;
    rentalId: string;
    rentalTitle: string;
    roomName: string | null;
    description: string | null;
    roomType: string | null;
    price: number;
    sizeM2: number | null;
    maxPeople: number | null;
    status: string;
    createdAt: string;
    location: { address: string; district: string | null; city: string | null } | null;
    images: string[];
    amenities: string[];
}

interface LandlordRentalListProps {
    rentals: RentalItem[];
    rooms: RoomItem[];
    stats: {
        totalRentals: number;
        activeRentals: number;
        totalRooms: number;
        availableRooms: number;
    };
}

/* ───── Constants ───── */

const ROOM_TYPE_LABELS: Record<string, string> = {
    PRIVATE: 'Phòng riêng',
    SHARED: 'Phòng ghép',
    STUDIO: 'Studio',
    APARTMENT: 'Chung cư mini',
};

const PRICE_RANGES = [
    { value: 'all', label: 'Tất cả mức giá' },
    { value: '0-2000000', label: 'Dưới 2 triệu' },
    { value: '2000000-3000000', label: '2 - 3 triệu' },
    { value: '3000000-5000000', label: '3 - 5 triệu' },
    { value: '5000000-7000000', label: '5 - 7 triệu' },
    { value: '7000000-10000000', label: '7 - 10 triệu' },
    { value: '10000000-99999999', label: 'Trên 10 triệu' },
];

const ITEMS_PER_PAGE = 8;

/* ───── Helpers ───── */

function formatPrice(price: number): string {
    if (price >= 1_000_000) {
        const m = price / 1_000_000;
        return `${m % 1 === 0 ? m.toFixed(0) : m.toFixed(1)} triệu`;
    }
    return new Intl.NumberFormat('vi-VN').format(price) + ' đ';
}

function timeAgo(dateStr: string): string {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60_000);
    if (mins < 60) return `${mins} phút trước`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs} giờ trước`;
    const days = Math.floor(hrs / 24);
    if (days === 1) return 'Hôm qua';
    if (days < 30) return `${days} ngày trước`;
    return `${Math.floor(days / 30)} tháng trước`;
}

/* ═══════════════════════════════════════════════════
   COMPONENT
   ═══════════════════════════════════════════════════ */

export function LandlordRentalList({ rentals, rooms, stats }: LandlordRentalListProps) {
    const navigate = useNavigate();
    const [favorites, setFavorites] = useState<Set<string>>(new Set());

    /* ── Filter state ── */
    const [searchText, setSearchText] = useState('');
    const [selectedRental, setSelectedRental] = useState<string>('all');
    const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
    const [selectedType, setSelectedType] = useState<string>('all');
    const [selectedPrice, setSelectedPrice] = useState<string>('all');
    const [showAdvanced, setShowAdvanced] = useState(false);
    const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
    const [minArea, setMinArea] = useState<number | null>(null);
    const [maxArea, setMaxArea] = useState<number | null>(null);
    const [currentPage, setCurrentPage] = useState(1);

    const toggleFavorite = (e: React.MouseEvent, id: string) => {
        e.stopPropagation();
        setFavorites((prev) => {
            const next = new Set(prev);
            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }
            return next;
        });
    };

    /* ── Derived data ── */
    const allAmenities = useMemo(() => {
        const set = new Set<string>();
        rooms.forEach((r) => r.amenities.forEach((a) => set.add(a)));
        return Array.from(set).sort();
    }, [rooms]);

    const districts = useMemo(() => {
        const set = new Set<string>();
        rooms.forEach((r) => { if (r.location?.district) set.add(r.location.district); });
        return Array.from(set).sort();
    }, [rooms]);

    const roomTypes = useMemo(() => {
        const set = new Set<string>();
        rooms.forEach((r) => { if (r.roomType) set.add(r.roomType); });
        return Array.from(set).sort();
    }, [rooms]);

    /* ── Filter logic ── */
    const filteredRooms = useMemo(() => {
        let list = rooms;

        // Search text
        if (searchText.trim()) {
            const q = searchText.trim().toLowerCase();
            list = list.filter((r) =>
                (r.roomName || '').toLowerCase().includes(q) ||
                (r.rentalTitle || '').toLowerCase().includes(q) ||
                (r.description || '').toLowerCase().includes(q) ||
                r.amenities.some((a) => a.toLowerCase().includes(q)) ||
                (r.location?.address || '').toLowerCase().includes(q) ||
                (r.location?.district || '').toLowerCase().includes(q)
            );
        }

        // By rental project
        if (selectedRental !== 'all') {
            list = list.filter((r) => r.rentalId === selectedRental);
        }

        // By district
        if (selectedDistrict !== 'all') {
            list = list.filter((r) => r.location?.district === selectedDistrict);
        }

        // By type
        if (selectedType !== 'all') {
            list = list.filter((r) => r.roomType === selectedType);
        }

        // By price range
        if (selectedPrice !== 'all') {
            const [lo, hi] = selectedPrice.split('-').map(Number);
            list = list.filter((r) => r.price >= lo && r.price <= hi);
        }

        // By amenities
        if (selectedAmenities.length > 0) {
            list = list.filter((r) =>
                selectedAmenities.every((a) => r.amenities.includes(a))
            );
        }

        // By area
        if (minArea != null) list = list.filter((r) => (r.sizeM2 ?? 0) >= minArea);
        if (maxArea != null) list = list.filter((r) => (r.sizeM2 ?? Infinity) <= maxArea);

        return list;
    }, [rooms, searchText, selectedRental, selectedDistrict, selectedType, selectedPrice, selectedAmenities, minArea, maxArea]);

    /* ── Pagination ── */
    const totalPages = Math.max(1, Math.ceil(filteredRooms.length / ITEMS_PER_PAGE));
    const pageRooms = filteredRooms.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

    const resetFilters = () => {
        setSearchText('');
        setSelectedRental('all');
        setSelectedDistrict('all');
        setSelectedType('all');
        setSelectedPrice('all');
        setSelectedAmenities([]);
        setMinArea(null);
        setMaxArea(null);
        setCurrentPage(1);
    };

    const hasActiveFilters = searchText || selectedRental !== 'all' || selectedDistrict !== 'all' ||
        selectedType !== 'all' || selectedPrice !== 'all' || selectedAmenities.length > 0 ||
        minArea != null || maxArea != null;

    return (
        <div className="space-y-6.5">
            {/* ╔══════════════════════════════════════════════════╗
               ║  SECTION 1: DỰ ÁN NHÀ TRỌ (Rentals)            ║
               ╚══════════════════════════════════════════════════╝ */}
            <div className="bg-card rounded-2xl border border-border p-4 sm:p-6">
                <Title level={2} className="!text-xl !font-semibold !mb-4 !mt-0">
                    Dự án nhà trọ ({stats.activeRentals}/{stats.totalRentals})
                </Title>

                {rentals.length === 0 ? (
                    <Empty description="Chưa có dự án nhà trọ nào" className="py-6" />
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {rentals.map((rental) => {
                            const loc = rental.location
                                ? [rental.location.address, rental.location.district, rental.location.city].filter(Boolean).join(', ')
                                : '';
                            return (
                                <div
                                    key={rental.id}
                                    className="group cursor-pointer rounded-lg border border-border hover:border-primary/40 transition-colors overflow-hidden"
                                    onClick={() => navigate(`/rental/${rental.id}`)}
                                >
                                    <div className="relative aspect-[16/10] overflow-hidden">
                                        <ImageWithFallback
                                            src={rental.images[0]}
                                            alt={rental.title}
                                            className="w-full h-full object-cover"
                                        />
                                        <div className="absolute top-2 right-2">
                                            <Tag className="bg-black/40 text-white border-0 text-xs rounded-md font-medium">
                                                {rental.roomCount} phòng
                                            </Tag>
                                        </div>
                                    </div>
                                    <div className="p-2.5">
                                        <Text className="block text-sm font-medium text-foreground truncate group-hover:text-primary transition-colors">
                                            {rental.title}
                                        </Text>
                                        {loc && (
                                            <Text type="secondary" className="block text-xs mt-1 truncate">
                                                <EnvironmentOutlined className="mr-1" />
                                                {loc}
                                            </Text>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* ╔══════════════════════════════════════════════════╗
               ║  SECTION 2: PHÒNG CHO THUÊ                      ║
               ╚══════════════════════════════════════════════════╝ */}
            <div className="bg-card rounded-2xl border border-border p-4 sm:p-6">
                <Title level={2} className="!text-xl !font-semibold !mb-4 !mt-0">
                    Phòng cho thuê ({stats.availableRooms}/{stats.totalRooms})
                </Title>

                {/* ── FILTER PANEL ── */}
                <div className="bg-muted rounded-lg p-4 mb-4 space-y-2.5">
                    {/* Row 1: Search bar */}
                    <Input
                        placeholder="Nhập địa điểm, tiện nghi hoặc mô tả phòng (vd: Phòng có ban công ...)"
                        prefix={<SearchOutlined className="text-muted-foreground" />}
                        value={searchText}
                        onChange={(e) => { setSearchText(e.target.value); setCurrentPage(1); }}
                        className="[&_input]:!bg-transparent"
                        allowClear
                    />

                    {/* Row 2: Location filters */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {/* By rental project (replaces Tỉnh/TP) */}
                        <Select
                            value={selectedRental}
                            onChange={(v) => { setSelectedRental(v); setCurrentPage(1); }}
                            className="w-full"
                            options={[
                                { value: 'all', label: 'Tất cả dự án' },
                                ...rentals.map((r) => ({ value: r.id, label: r.title })),
                            ]}
                        />
                        {/* District */}
                        <Select
                            value={selectedDistrict}
                            onChange={(v) => { setSelectedDistrict(v); setCurrentPage(1); }}
                            className="w-full"
                            placeholder="Quận / Huyện"
                            options={[
                                { value: 'all', label: 'Tất cả quận/huyện' },
                                ...districts.map((d) => ({ value: d, label: d })),
                            ]}
                        />
                    </div>

                    {/* Row 3: Price range + Room type */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <Select
                            value={selectedPrice}
                            onChange={(v) => { setSelectedPrice(v); setCurrentPage(1); }}
                            className="w-full"
                            placeholder="Khoảng giá"
                            options={PRICE_RANGES}
                        />
                        <Select
                            value={selectedType}
                            onChange={(v) => { setSelectedType(v); setCurrentPage(1); }}
                            className="w-full"
                            placeholder="Loại phòng"
                            options={[
                                { value: 'all', label: 'Tất cả loại phòng' },
                                ...roomTypes.map((t) => ({ value: t, label: ROOM_TYPE_LABELS[t] || t })),
                            ]}
                        />
                    </div>

                    {/* Row 4: Buttons */}
                    <div className="flex items-center gap-2.5 flex-wrap">
                        <Button
                            type="primary"
                            icon={<SearchOutlined />}
                            onClick={() => setCurrentPage(1)}
                        >
                            Tìm kiếm
                        </Button>
                        <Button
                            icon={<FilterOutlined />}
                            onClick={() => setShowAdvanced(!showAdvanced)}
                        >
                            Tìm kiếm nâng cao
                            {showAdvanced ? <UpOutlined className="ml-1 text-xs" /> : <DownOutlined className="ml-1 text-xs" />}
                        </Button>
                        {hasActiveFilters && (
                            <Button
                                    type="text"
                                onClick={resetFilters}
                            >
                                Xóa bộ lọc
                            </Button>
                        )}
                    </div>

                    {/* ── Advanced section ── */}
                    {showAdvanced && (
                        <div className="bg-card rounded-lg border border-border p-4 space-y-4">
                            {/* Amenities */}
                            {allAmenities.length > 0 && (
                                <div>
                                    <Text className="block mb-2.5 text-sm font-medium">Tiện nghi</Text>
                                    <Checkbox.Group
                                        value={selectedAmenities}
                                        onChange={(vals) => { setSelectedAmenities(vals as string[]); setCurrentPage(1); }}
                                        className="grid grid-cols-2 sm:grid-cols-3 gap-x-6.5 gap-y-2.5"
                                    >
                                        {allAmenities.map((a) => (
                                            <Checkbox key={a} value={a} className="!ml-0 text-sm">
                                                {a}
                                            </Checkbox>
                                        ))}
                                    </Checkbox.Group>
                                </div>
                            )}

                            {/* Area range */}
                            <div>
                                <Text className="block mb-2.5 text-sm font-medium">Diện tích (m²)</Text>
                                <div className="grid grid-cols-2 gap-2.5 max-w-md">
                                    <InputNumber
                                                    placeholder="Tối thiểu"
                                        min={0}
                                        value={minArea}
                                        onChange={(v) => { setMinArea(v); setCurrentPage(1); }}
                                        className="w-full"
                                        addonAfter="m²"
                                    />
                                    <InputNumber
                                                    placeholder="Tối đa"
                                        min={0}
                                        value={maxArea}
                                        onChange={(v) => { setMaxArea(v); setCurrentPage(1); }}
                                        className="w-full"
                                        addonAfter="m²"
                                    />
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* ── Results info ── */}
                {hasActiveFilters && (
                    <div className="text-sm text-muted-foreground mb-2.5 flex items-center gap-2 flex-wrap">
                        <span>
                            Tìm thấy <span className="font-medium text-foreground tabular-nums">{filteredRooms.length}</span> phòng
                        </span>
                        {selectedRental !== 'all' && (
                            <Tag closable onClose={() => setSelectedRental('all')} className="rounded-full text-xs">
                                {rentals.find((r) => r.id === selectedRental)?.title}
                            </Tag>
                        )}
                        {selectedDistrict !== 'all' && (
                            <Tag closable onClose={() => setSelectedDistrict('all')} className="rounded-full text-xs">
                                {selectedDistrict}
                            </Tag>
                        )}
                        {selectedType !== 'all' && (
                            <Tag closable onClose={() => setSelectedType('all')} className="rounded-full text-xs">
                                {ROOM_TYPE_LABELS[selectedType] || selectedType}
                            </Tag>
                        )}
                        {selectedPrice !== 'all' && (
                            <Tag closable onClose={() => setSelectedPrice('all')} className="rounded-full text-xs">
                                {PRICE_RANGES.find((p) => p.value === selectedPrice)?.label}
                            </Tag>
                        )}
                        {selectedAmenities.map((a) => (
                            <Tag key={a} closable onClose={() => setSelectedAmenities((prev) => prev.filter((x) => x !== a))} className="rounded-full text-xs">
                                {a}
                            </Tag>
                        ))}
                    </div>
                )}

                {/* ── Room Grid ── */}
                {rooms.length === 0 ? (
                    <Empty description="Chưa có phòng nào" className="py-8" />
                ) : pageRooms.length === 0 ? (
                    <Empty description="Không có phòng phù hợp với bộ lọc" className="py-8" />
                ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                        {pageRooms.map((room) => {
                            const isFav = favorites.has(room.id);
                            const loc = room.location
                                ? [room.location.district, room.location.city].filter(Boolean).join(', ')
                                : '';

                            return (
                                <div
                                    key={room.id}
                                    className="group cursor-pointer"
                                    onClick={() => navigate(`/room/${room.id}`)}
                                >
                                    {/* Image */}
                                    <div className="relative aspect-[4/3] rounded-lg overflow-hidden mb-2 bg-muted">
                                        <ImageWithFallback
                                            src={room.images[0]}
                                            alt={room.roomName || room.rentalTitle}
                                            className="w-full h-full object-cover"
                                        />
                                        {/* Favorite */}
                                        <button
                                            type="button"
                                            onClick={(e) => toggleFavorite(e, room.id)}
                                            className="absolute top-2 right-2 w-8 h-8 bg-black/40 rounded-full flex items-center justify-center text-white hover:bg-black/60 transition-colors"
                                        >
                                            {isFav ? (
                                                <HeartFilled className="text-sm text-rose-500" />
                                            ) : (
                                                <HeartOutlined className="text-sm" />
                                            )}
                                        </button>

                                        {/* Time */}
                                        <div className="absolute bottom-2 left-2">
                                            <Tag className="bg-black/40 text-white border-0 text-xs rounded-md">
                                                {timeAgo(room.createdAt)}
                                            </Tag>
                                        </div>

                                        {/* Image count */}
                                        {room.images.length > 1 && (
                                            <div className="absolute bottom-2 right-2">
                                                <Tag className="bg-black/40 text-white border-0 text-xs rounded-md flex items-center gap-1">
                                                    {room.images.length}
                                                    <PictureOutlined className="text-xs" />
                                                </Tag>
                                            </div>
                                        )}

                                        {/* Room type badge */}
                                        {room.roomType && (
                                            <div className="absolute top-2 left-2">
                                                <Tag className="bg-black/40 text-white border-0 text-xs rounded-md">
                                                    {ROOM_TYPE_LABELS[room.roomType] || room.roomType}
                                                </Tag>
                                            </div>
                                        )}
                                    </div>

                                    {/* Info */}
                                    <Text className="block text-sm font-medium text-foreground truncate group-hover:text-primary transition-colors">
                                        {room.roomName || room.rentalTitle}
                                    </Text>
                                    <Text className="block text-price font-bold text-sm mt-0.5 tabular-nums">
                                        {formatPrice(room.price)}/tháng
                                    </Text>

                                    {/* Meta */}
                                    <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground">
                                        {room.sizeM2 && (
                                            <span className="flex items-center gap-0.5">
                                                <ExpandOutlined className="text-xs" />
                                                {room.sizeM2}m²
                                            </span>
                                        )}
                                        {room.maxPeople && (
                                            <span className="flex items-center gap-0.5">
                                                <TeamOutlined className="text-xs" />
                                                {room.maxPeople} người
                                            </span>
                                        )}
                                    </div>

                                    {loc && (
                                        <Text type="secondary" className="block text-xs mt-0.5 truncate">
                                            <EnvironmentOutlined className="mr-1" />
                                            {loc}
                                        </Text>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* ── Pagination ── */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-center gap-1 mt-6.5">
                        <button
                            type="button"
                            disabled={currentPage <= 1}
                            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                            className="w-8 h-8 flex items-center justify-center rounded-md border border-border bg-card hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            <LeftOutlined className="text-xs" />
                        </button>
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((pg) => (
                            <button
                                key={pg}
                                type="button"
                                onClick={() => setCurrentPage(pg)}
                                className={`w-8 h-8 flex items-center justify-center rounded-md text-sm font-medium transition-colors ${currentPage === pg
                                    ? 'bg-primary-soft text-foreground'
                                    : 'border border-border bg-card text-foreground hover:bg-muted hover:border-primary/30'
                                    }`}
                            >
                                {pg}
                            </button>
                        ))}
                        <button
                            type="button"
                            disabled={currentPage >= totalPages}
                            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                            className="w-8 h-8 flex items-center justify-center rounded-md border border-border bg-card hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            <RightOutlined className="text-xs" />
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
