import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import {
    Plus,
    Search,
    LayoutGrid,
    FileText,
    ChevronLeft,
    ChevronRight,
    CheckCircle2,
    X,
    MapPin,
    Building2,
    Home,
    Users,
    DoorOpen,
    Banknote,
    Calendar,
    Camera,
    MoreHorizontal,
    ArrowUpDown,
    Eye,
    Pencil,
    Share2,
    Check,
    Sparkles,
} from 'lucide-react';
import { getMyRentalsRequest } from '@/lib/api';
import { Select } from '@/app/components/Select';

const ITEMS_PER_PAGE = 5;
const RENTAL_LIST_CACHE_KEY = 'RentMate:rental-list-cache:v1';
const DEFAULT_THUMB = '/placeholder-room.svg';

function getDemoRental(t: TFunction): RentalListItem {
    return {
        id: 'demo-rental-1',
        title: t('ll.rentalList.demoTitle'),
        description: t('ll.rentalList.demoDesc'),
        status: 'ACTIVE',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        totalRooms: 10,
        rentedRooms: 7,
        availableRooms: 3,
        minPrice: 3200000,
        maxPrice: 4800000,
        propertyType: t('ll.rentalList.demoPropertyType'),
        location: {
            id: 'loc-demo',
            address: '123 Nguyễn Tri Phương',
            district: 'Hải Châu',
            city: 'Đà Nẵng',
        },
        images: ['https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=600&q=80'],
        imageCount: 4,
    };
}

interface RentalListItem {
    id: string;
    title: string;
    description: string | null;
    status: string;
    createdAt: string;
    updatedAt?: string | null;
    totalRooms?: number;
    rentedRooms?: number;
    availableRooms?: number;
    minPrice?: number;
    maxPrice?: number;
    propertyType?: string | null;
    location: { id: string; address: string; district: string | null; city: string | null } | null;
    images: string[];
    imageCount: number;
}

function formatDate(dateString: string | null | undefined, t: TFunction) {
    if (!dateString) return t('ll.shared.common.notUpdated');
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return t('ll.shared.common.notUpdated');
    return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
}

function formatPrice(val: number, locale: string, unit: string) {
    return `${new Intl.NumberFormat(locale).format(val)} ${unit}`;
}

function formatPriceRange(min: number | undefined, max: number | undefined, t: TFunction, locale: string) {
    const unit = t('ll.shared.common.currencyUnit');
    if (!min && !max) return t('ll.rentalList.negotiable');
    if (min && (!max || min === max)) return t('ll.rentalList.pricePerMonth', { price: formatPrice(min, locale, unit) });
    if (!min && max) return t('ll.rentalList.upToPrice', { price: formatPrice(max, locale, unit) });
    return `${formatPrice(min!, locale, unit)} - ${formatPrice(max!, locale, unit)}`;
}

export function ViewListRentalPage() {
    const { t, i18n } = useTranslation();
    const numberLocale = i18n.language === 'en' ? 'en-US' : 'vi-VN';
    const navigate = useNavigate();
    const location = useLocation();
    const demoRental = useMemo(() => getDemoRental(t), [t]);
    const [showCreatedNotice, setShowCreatedNotice] = useState(
        () => Boolean((location.state as { justCreated?: boolean } | null)?.justCreated)
    );

    useEffect(() => {
        if ((location.state as { justCreated?: boolean } | null)?.justCreated) {
            navigate(location.pathname, { replace: true, state: null });
        }
    }, [location.pathname, location.state, navigate]);

    const [rentals, setRentals] = useState<RentalListItem[]>(() => [demoRental]);
    const [isLoading, setIsLoading] = useState(false);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [keyword, setKeyword] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('all');
    const [sortBy, setSortBy] = useState<string>('newest');
    const [currentPage, setCurrentPage] = useState(1);
    const [openMenuId, setOpenMenuId] = useState<string | null>(null);
    const [copiedId, setCopiedId] = useState<string | null>(null);

    useEffect(() => {
        let active = true;
        let hasCache = false;

        try {
            const cachedRaw = sessionStorage.getItem(RENTAL_LIST_CACHE_KEY);
            if (cachedRaw) {
                const cached = JSON.parse(cachedRaw) as { rentals?: RentalListItem[] };
                if (Array.isArray(cached?.rentals)) {
                    setRentals(cached.rentals);
                    setIsLoading(false);
                    hasCache = true;
                }
            }
        } catch {
            // Ignore cache parsing errors and continue with network fetch.
        }

        const load = async () => {
            if (!hasCache) {
                setIsLoading(true);
                setLoadError(null);
            }
            try {
                const result = await getMyRentalsRequest({ limit: 100 });
                if (!active) return;
                const items = (result.data as RentalListItem[]) || [];
                setRentals(items.length > 0 ? items : [demoRental]);
                setCurrentPage(1);
                sessionStorage.setItem(
                    RENTAL_LIST_CACHE_KEY,
                    JSON.stringify({ rentals: items.length > 0 ? items : [demoRental], updatedAt: Date.now() })
                );
            } catch (err) {
                if (!active) return;
                if (!hasCache) {
                    setRentals([demoRental]);
                }
            } finally {
                if (active && !hasCache) setIsLoading(false);
            }
        };
        void load();
        return () => {
            active = false;
        };
    }, [demoRental]);

    const filteredRentals = useMemo(() => {
        const normalizedKeyword = keyword.trim().toLowerCase();
        const filtered = rentals.filter((item) => {
            const matchesKeyword =
                normalizedKeyword.length === 0 ||
                item.title.toLowerCase().includes(normalizedKeyword) ||
                (item.location?.address && item.location.address.toLowerCase().includes(normalizedKeyword)) ||
                (item.location?.city && item.location.city.toLowerCase().includes(normalizedKeyword)) ||
                (item.location?.district && item.location.district.toLowerCase().includes(normalizedKeyword));

            let matchesStatus = true;
            const available = item.availableRooms ?? 0;
            if (statusFilter === 'all') {
                matchesStatus = true;
            } else if (statusFilter === 'available') {
                matchesStatus = available > 0;
            } else if (statusFilter === 'full') {
                matchesStatus = available <= 0 && (item.totalRooms ?? 0) > 0;
            } else if (statusFilter === 'PENDING') {
                matchesStatus = item.status === 'PENDING';
            } else {
                matchesStatus = item.status === statusFilter;
            }
            return matchesKeyword && matchesStatus;
        });

        return filtered.sort((a, b) => {
            if (sortBy === 'newest') {
                return new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime();
            }
            if (sortBy === 'oldest') {
                return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
            }
            if (sortBy === 'rooms_desc') {
                return (b.totalRooms ?? 0) - (a.totalRooms ?? 0);
            }
            if (sortBy === 'rooms_asc') {
                return (a.totalRooms ?? 0) - (b.totalRooms ?? 0);
            }
            if (sortBy === 'price_asc') {
                return (a.minPrice ?? 0) - (b.minPrice ?? 0);
            }
            if (sortBy === 'price_desc') {
                return (b.maxPrice ?? 0) - (a.maxPrice ?? 0);
            }
            return 0;
        });
    }, [rentals, keyword, statusFilter, sortBy]);

    useEffect(() => {
        setCurrentPage(1);
    }, [keyword, statusFilter, sortBy]);

    const totalPages = Math.max(1, Math.ceil(filteredRentals.length / ITEMS_PER_PAGE));
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const paginatedRentals = filteredRentals.slice(startIndex, startIndex + ITEMS_PER_PAGE);

    const handlePreviousPage = () => {
        setCurrentPage((prev) => Math.max(1, prev - 1));
    };

    const handleNextPage = () => {
        setCurrentPage((prev) => Math.min(totalPages, prev + 1));
    };

    const renderStatusBadge = (item: RentalListItem) => {
        if (item.status === 'PENDING') {
            return (
                <span className="rounded-full bg-amber-50 border border-amber-200/80 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                    {t('ll.rentalList.badges.pending')}
                </span>
            );
        }
        if (item.status === 'VIOLATE') {
            return (
                <span className="rounded-full bg-red-50 border border-red-200/80 px-2.5 py-0.5 text-xs font-medium text-red-700">
                    {t('ll.rentalList.badges.violate')}
                </span>
            );
        }
        if (item.status === 'SUSPEND') {
            return (
                <span className="rounded-full bg-red-50 border border-red-200/80 px-2.5 py-0.5 text-xs font-medium text-red-700">
                    {t('ll.rentalList.badges.suspend')}
                </span>
            );
        }

        const total = item.totalRooms ?? 0;
        const available = item.availableRooms ?? 0;

        if (total === 0) {
            return (
                <span className="rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                    {t('ll.rentalList.badges.noRooms')}
                </span>
            );
        }
        if (available <= 0) {
            return (
                <span className="rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                    {t('ll.rentalList.badges.full')}
                </span>
            );
        }
        return (
            <span className="rounded-full bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                {t('ll.rentalList.badges.available')}
            </span>
        );
    };

    return (
        <section className="w-full space-y-5" onClick={() => openMenuId && setOpenMenuId(null)}>
            {/* Header */}
            <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">{t('ll.rentalList.title')}</h1>
                    <p className="mt-1 text-xs text-slate-500">
                        {t('ll.rentalList.subtitle')}
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => navigate('/rental-management/rentals/create')}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-xs transition-colors hover:bg-primary-hover"
                >
                    <Plus className="h-4 w-4" />
                    {t('ll.rentalList.addRental')}
                </button>
            </header>

            {showCreatedNotice && (
                <div role="status" className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <p className="flex-1">
                        <span className="font-semibold">{t('ll.rentalList.createdNoticeLead')}</span> {t('ll.rentalList.createdNoticeBody')}
                    </p>
                    <button type="button" onClick={() => setShowCreatedNotice(false)} aria-label={t('ll.rentalList.close')} className="rounded p-0.5 transition-colors hover:bg-black/5">
                        <X className="h-4 w-4" />
                    </button>
                </div>
            )}

            {/* Filter toolbar */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                        value={keyword}
                        onChange={(e) => setKeyword(e.target.value)}
                        placeholder={t('ll.rentalList.searchPlaceholder')}
                        className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/10 shadow-xs"
                    />
                </div>
                <div className="flex items-center gap-2.5">
                    <Select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        size="md"
                        textSize="xs"
                        className="w-40"
                    >
                        <option value="all">{t('ll.rentalList.filters.allStatuses')}</option>
                        <option value="available">{t('ll.rentalList.filters.available')}</option>
                        <option value="full">{t('ll.rentalList.filters.full')}</option>
                        <option value="PENDING">{t('ll.rentalList.filters.pending')}</option>
                        <option value="VIOLATE">{t('ll.rentalList.filters.violate')}</option>
                    </Select>

                    <Select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                        size="md"
                        textSize="xs"
                        className="w-32"
                        prefix={<ArrowUpDown className="h-3 w-3 text-slate-500" />}
                    >
                        <option value="newest">{t('ll.rentalList.sort.newest')}</option>
                        <option value="oldest">{t('ll.rentalList.sort.oldest')}</option>
                        <option value="rooms_desc">{t('ll.rentalList.sort.roomsDesc')}</option>
                        <option value="rooms_asc">{t('ll.rentalList.sort.roomsAsc')}</option>
                        <option value="price_asc">{t('ll.rentalList.sort.priceAsc')}</option>
                        <option value="price_desc">{t('ll.rentalList.sort.priceDesc')}</option>
                    </Select>
                </div>
            </div>

            {/* List or States */}
            {isLoading ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-xs text-slate-500 shadow-xs">
                    {t('ll.rentalList.loading')}
                </div>
            ) : loadError ? (
                <div className="rounded-2xl border border-red-200 bg-red-50/50 p-8 text-center text-xs">
                    <p className="font-semibold text-red-800">{t('ll.rentalList.loadErrorTitle')}</p>
                    <p className="mt-1 text-slate-500">{loadError}</p>
                </div>
            ) : filteredRentals.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center">
                    <p className="text-xs text-slate-500">
                        {keyword || statusFilter !== 'all'
                            ? t('ll.rentalList.emptyFiltered')
                            : t('ll.rentalList.emptyDefault')}
                    </p>
                    <button
                        type="button"
                        onClick={() => navigate('/rental-management/rentals/create')}
                        className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50"
                    >
                        <Plus className="h-4 w-4" />
                        {t('ll.rentalList.addRental')}
                    </button>
                </div>
            ) : (
                <div className="space-y-4">
                    {paginatedRentals.map((item) => {
                        const totalRooms = item.totalRooms ?? 0;
                        const rentedRooms = item.rentedRooms ?? 0;
                        const availableRooms = item.availableRooms ?? 0;

                        return (
                            <article
                                key={item.id}
                                className="group rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs transition-all duration-200 hover:shadow-lg hover:border-primary/40 flex flex-col md:flex-row gap-5 items-stretch relative"
                            >
                                {/* Hover Tool - Floating Quick Actions Bar (Chỉ xuất hiện khi di chuột vào thẻ) */}
                                <div className="absolute top-3 right-3 z-20 hidden md:flex items-center gap-1 rounded-xl border border-slate-200/90 bg-white/95 px-2 py-1 shadow-lg backdrop-blur-md opacity-0 -translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 pointer-events-none group-hover:pointer-events-auto">
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            navigate(`/rental-management/rentals/${item.id}`);
                                        }}
                                        className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-primary-soft hover:text-primary transition-colors cursor-pointer"
                                        title={t('ll.rentalList.hover.viewDetailTitle')}
                                    >
                                        <Eye className="h-3.5 w-3.5 text-primary" />
                                        <span>{t('ll.rentalList.hover.viewDetail')}</span>
                                    </button>
                                    <div className="h-3.5 w-[1px] bg-slate-200" />
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            navigate(`/rental-management/rentals/${item.id}/room-posts`);
                                        }}
                                        className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 transition-colors cursor-pointer"
                                        title={t('ll.rentalList.hover.manageRoomsTitle')}
                                    >
                                        <DoorOpen className="h-3.5 w-3.5 text-emerald-600" />
                                        <span>{t('ll.rentalList.hover.roomsCount', { count: totalRooms })}</span>
                                    </button>
                                    <div className="h-3.5 w-[1px] bg-slate-200" />
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            navigate(`/rental-management/rentals/${item.id}/edit`);
                                        }}
                                        className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-amber-50 hover:text-amber-700 transition-colors cursor-pointer"
                                        title={t('ll.rentalList.hover.editTitle')}
                                    >
                                        <Pencil className="h-3.5 w-3.5 text-amber-600" />
                                        <span>{t('ll.rentalList.hover.edit')}</span>
                                    </button>
                                    <div className="h-3.5 w-[1px] bg-slate-200" />
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            void navigator.clipboard.writeText(`${window.location.origin}/rental-management/rentals/${item.id}`);
                                            setCopiedId(item.id);
                                            setTimeout(() => setCopiedId(null), 2000);
                                        }}
                                        className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
                                        title={t('ll.rentalList.hover.shareTitle')}
                                    >
                                        {copiedId === item.id ? (
                                            <>
                                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                                                <span className="text-emerald-600 text-xs">{t('ll.rentalList.hover.copied')}</span>
                                            </>
                                        ) : (
                                            <>
                                                <Share2 className="h-3.5 w-3.5" />
                                                <span>{t('ll.rentalList.hover.share')}</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                                {/* Left: Thumbnail */}
                                <div className="relative w-full md:w-[210px] h-[155px] md:h-auto rounded-xl overflow-hidden shrink-0 bg-slate-100 border border-slate-100">
                                    <img
                                        src={item.images?.[0] ?? DEFAULT_THUMB}
                                        alt={item.title}
                                        crossOrigin="anonymous"
                                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                    />
                                    <div className="absolute bottom-2 left-2 flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-xs text-white text-[11px] font-medium">
                                        <Camera className="h-3 w-3" />
                                        <span>{t('ll.rentalList.photoCount', { count: item.imageCount ?? item.images?.length ?? 1 })}</span>
                                    </div>
                                </div>

                                {/* Middle: Info */}
                                <div className="flex-1 min-w-0 flex flex-col justify-between gap-2.5">
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2 mb-1.5">
                                            <h2
                                                onClick={() => navigate(`/rental-management/rentals/${item.id}`)}
                                                className="text-base font-bold text-slate-900 hover:text-primary transition-colors cursor-pointer truncate max-w-full"
                                                title={item.title}
                                            >
                                                {item.title}
                                            </h2>
                                            {renderStatusBadge(item)}
                                        </div>

                                        <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-2">
                                            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                                            <span className="truncate">
                                                {[item.location?.address, item.location?.district, item.location?.city].filter(Boolean).join(', ') || t('ll.rentalList.addressNotUpdated')}
                                            </span>
                                        </div>

                                        {item.description ? (
                                            <p className="line-clamp-2 text-xs text-slate-600 leading-relaxed">
                                                {item.description}
                                            </p>
                                        ) : null}

                                        {item.status === 'PENDING' && (
                                            <p className="mt-1 text-xs text-amber-700">
                                                {t('ll.rentalList.pendingHint')}
                                            </p>
                                        )}
                                        {item.status === 'VIOLATE' && (
                                            <p className="mt-1 text-xs text-red-700">
                                                {t('ll.rentalList.violateHint')}
                                            </p>
                                        )}
                                    </div>

                                    {/* Badges row */}
                                    <div className="flex flex-wrap items-center gap-2 pt-2">
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-50 text-slate-600 border border-slate-200/80 text-[11px] font-normal">
                                            <Building2 className="h-3.5 w-3.5 text-slate-400" />
                                            {item.propertyType || t('ll.rentalList.defaultPropertyType')}
                                        </span>
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-50 text-slate-600 border border-slate-200/80 text-[11px] font-normal">
                                            <Home className="h-3.5 w-3.5 text-slate-400" />
                                            {t('ll.rentalList.roomsBadge', { count: totalRooms })}
                                        </span>
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-50 text-slate-600 border border-slate-200/80 text-[11px] font-normal">
                                            <Banknote className="h-3.5 w-3.5 text-slate-400" />
                                            {formatPriceRange(item.minPrice, item.maxPrice, t, numberLocale)}
                                        </span>
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-50 text-slate-600 border border-slate-200/80 text-[11px] font-normal">
                                            <Calendar className="h-3.5 w-3.5 text-slate-400" />
                                            {t('ll.rentalList.updatedAt', { date: formatDate(item.updatedAt || item.createdAt, t) })}
                                        </span>
                                    </div>
                                </div>

                                {/* Right: Stats & Actions */}
                                <div className="w-full md:w-[280px] shrink-0 flex flex-col justify-between border-t md:border-t-0 md:border-l border-slate-100 pt-3 md:pt-0 md:pl-5">
                                    {/* Top right dots menu */}
                                    <div className="flex justify-end relative">
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setOpenMenuId(openMenuId === item.id ? null : item.id);
                                            }}
                                            className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                                            aria-label={t('ll.rentalList.optionsAriaLabel')}
                                        >
                                            <MoreHorizontal className="h-4 w-4" />
                                        </button>

                                        {openMenuId === item.id && (
                                            <div
                                                onClick={(e) => e.stopPropagation()}
                                                className="absolute right-0 top-7 z-20 w-36 rounded-xl border border-slate-200 bg-white py-1 shadow-lg text-xs"
                                            >
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setOpenMenuId(null);
                                                        navigate(`/rental-management/rentals/${item.id}`);
                                                    }}
                                                    className="w-full text-left px-3 py-1.5 hover:bg-slate-50 text-slate-700"
                                                >
                                                    {t('ll.rentalList.menuViewDetail')}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setOpenMenuId(null);
                                                        navigate(`/rental-management/rentals/${item.id}/room-posts`);
                                                    }}
                                                    className="w-full text-left px-3 py-1.5 hover:bg-slate-50 text-slate-700"
                                                >
                                                    {t('ll.rentalList.menuManageRooms')}
                                                </button>
                                            </div>
                                        )}
                                    </div>

                                    {/* Stats 3 rows */}
                                    <div className="space-y-2.5 my-auto py-2">
                                        <div className="flex items-center gap-3">
                                            <Home className="h-4 w-4 text-primary shrink-0" />
                                            <div>
                                                <div className="text-sm font-bold text-slate-800 leading-none">{totalRooms}</div>
                                                <div className="text-[11px] text-slate-500 mt-0.5">{t('ll.rentalList.stats.totalRooms')}</div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <Users className="h-4 w-4 text-primary shrink-0" />
                                            <div>
                                                <div className="text-sm font-bold text-slate-800 leading-none">{rentedRooms}</div>
                                                <div className="text-[11px] text-slate-500 mt-0.5">{t('ll.rentalList.stats.rentedRooms')}</div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <DoorOpen className="h-4 w-4 text-primary shrink-0" />
                                            <div>
                                                <div className="text-sm font-bold text-slate-800 leading-none">{availableRooms}</div>
                                                <div className="text-[11px] text-slate-500 mt-0.5">{t('ll.rentalList.stats.availableRooms')}</div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Actions */}
                                    <div className="flex items-center gap-2 pt-2">
                                        <button
                                            type="button"
                                            onClick={() => navigate(`/rental-management/rentals/${item.id}`)}
                                            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition-colors whitespace-nowrap"
                                        >
                                            <FileText className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                                            <span>{t('ll.rentalList.actions.detail')}</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => navigate(`/rental-management/rentals/${item.id}/room-posts`)}
                                            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-primary/25 bg-primary-soft px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/15 transition-colors whitespace-nowrap"
                                        >
                                            <LayoutGrid className="h-3.5 w-3.5 text-primary shrink-0" />
                                            <span>{t('ll.rentalList.actions.manageRooms')}</span>
                                        </button>
                                    </div>
                                </div>
                            </article>
                        );
                    })}

                    {/* Pagination */}
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-3">
                        <p className="text-xs text-slate-500">
                            {t('ll.rentalList.paginationSummary', {
                                from: filteredRentals.length > 0 ? startIndex + 1 : 0,
                                to: Math.min(startIndex + ITEMS_PER_PAGE, filteredRentals.length),
                                total: filteredRentals.length,
                            })}
                        </p>

                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                onClick={handlePreviousPage}
                                disabled={currentPage <= 1}
                                className="h-8 w-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:bg-slate-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
                                aria-label={t('ll.rentalList.prevPage')}
                            >
                                <ChevronLeft className="h-4 w-4" />
                            </button>

                            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                                <button
                                    key={pageNum}
                                    type="button"
                                    onClick={() => setCurrentPage(pageNum)}
                                    className={`h-8 w-8 rounded-lg text-xs font-semibold flex items-center justify-center transition-colors ${
                                        currentPage === pageNum
                                            ? 'bg-primary text-primary-foreground shadow-xs'
                                            : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 shadow-xs'
                                    }`}
                                >
                                    {pageNum}
                                </button>
                            ))}

                            <button
                                type="button"
                                onClick={handleNextPage}
                                disabled={currentPage >= totalPages}
                                className="h-8 w-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:bg-slate-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
                                aria-label={t('ll.rentalList.nextPage')}
                            >
                                <ChevronRight className="h-4 w-4" />
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
}
