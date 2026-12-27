import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
    Search,
    Filter,
    ChevronRight,
    ChevronLeft,
    Calendar,
    MapPin,
    User,
    Clock,
    ExternalLink,
    FileText,
    Home,
    ShieldCheck,
    X,
    Check,
    Image as ImageIcon,
    AlertTriangle,
} from 'lucide-react';
import { useAuth } from '@/app/context/useAuth';
import { listRentalModerationItems, moderateRental } from '../shared/moderator-storage';
import { useModeratorFeedback } from '../shared/feedback-context';
import type { ModerationDecision, RentalDocument, RentalModerationItem } from '../shared/types';
import {
    formatModerationDateTime as formatDateTime,
    matchesCreatedDateFilter,
    sortByCreatedAt,
} from '../shared/moderation-filters';
import { CustomDropdown } from '@/app/components/CustomDropdown';

const SYSTEM_BLUE = '#1F3D99';

type TabType = 'overview' | 'media' | 'map';

export function ModerateRentalListPage() {
    const { t } = useTranslation();
    const { toast, confirm } = useModeratorFeedback();

    const statusBadgeMap = useMemo<Record<string, { label: string; className: string }>>(
        () => ({
            AVAILABLE: { label: t('mod.common.statusBadge.AVAILABLE'), className: 'bg-emerald-50 text-emerald-600 border border-emerald-200/60' },
            PENDING: { label: t('mod.common.statusBadge.PENDING'), className: 'bg-amber-50 text-amber-600 border border-amber-200/60' },
            VIOLATE: { label: t('mod.common.statusBadge.VIOLATE'), className: 'bg-rose-50 text-rose-600 border border-rose-200/60' },
            HIDDEN: { label: t('mod.common.statusBadge.HIDDEN'), className: 'bg-slate-50 text-slate-600 border border-slate-200/60' },
            UNAVAILABLE: { label: t('mod.common.statusBadge.UNAVAILABLE'), className: 'bg-slate-50 text-slate-600 border border-slate-200/60' },
        }),
        [t]
    );

    const moderationBadgeMap = useMemo<Record<ModerationDecision, { label: string; className: string }>>(
        () => ({
            approved: { label: t('mod.common.decisionBadge.approved'), className: 'bg-emerald-50 text-emerald-600' },
            pending_review: { label: t('mod.common.decisionBadge.pending_review'), className: 'bg-amber-50 text-amber-600' },
            rejected: { label: t('mod.common.decisionBadge.rejected'), className: 'bg-rose-50 text-rose-600' },
        }),
        [t]
    );
    const { user } = useAuth();
    const [searchParams] = useSearchParams();
    const highlightId = searchParams.get('highlight');

    const [items, setItems] = useState<RentalModerationItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [keyword, setKeyword] = useState('');
    const [statusFilter, setStatusFilter] = useState<'all' | 'pending_review' | 'approved' | 'rejected'>('all');
    const [sortOption, setSortOption] = useState('newest');
    const [dateOption, setDateOption] = useState('all');
    const [selectedId, setSelectedId] = useState<string>('');
    const [activeTab, setActiveTab] = useState<TabType>('overview');
    const [activeImageIdx, setActiveImageIdx] = useState(0);
    const [note, setNote] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [pageSize, setPageSize] = useState('10');
    const [currentPage, setCurrentPage] = useState(1);
    const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

    const loadData = async () => {
        setIsLoading(true);
        try {
            const data = await listRentalModerationItems();
            setItems(data || []);
            if (data && data.length > 0) {
                setSelectedId((prev) =>
                    prev && data.some((i) => i.rental_id === prev)
                        ? prev
                        : highlightId || data[0].rental_id
                );
            } else {
                setSelectedId('');
            }
        } catch (err) {
            console.error('Failed to load rentals from database:', err);
            setItems([]);
            setSelectedId('');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        void loadData();
    }, []);

    // Filter & sort items
    const filteredItems = useMemo(() => {
        const query = keyword.trim().toLowerCase();
        const filtered = items.filter((item) => {
            const matchesQuery =
                !query ||
                item.title.toLowerCase().includes(query) ||
                item.address.toLowerCase().includes(query) ||
                item.district.toLowerCase().includes(query) ||
                item.city.toLowerCase().includes(query) ||
                (item.user_id && item.user_id.toLowerCase().includes(query));

            const matchesStatus =
                statusFilter === 'all' || item.moderation_status === statusFilter;

            const matchesDate = matchesCreatedDateFilter(item.created_at, dateOption);

            return matchesQuery && matchesStatus && matchesDate;
        });

        return sortByCreatedAt(filtered, sortOption);
    }, [items, keyword, statusFilter, dateOption, sortOption]);

    // Keep active selection in sync
    useEffect(() => {
        if (filteredItems.length === 0) {
            setSelectedId('');
            return;
        }
        const exists = filteredItems.some((item) => item.rental_id === selectedId);
        if (!exists) {
            setSelectedId(filteredItems[0].rental_id);
        }
    }, [filteredItems, selectedId]);

    // Reset image index when selection changes
    useEffect(() => {
        setActiveImageIdx(0);
        setNote('');
    }, [selectedId]);

    const selectedItem = useMemo(() => {
        return items.find((item) => item.rental_id === selectedId) || null;
    }, [items, selectedId]);

    const selectedImages = selectedItem?.images || [];

    // Dynamic counts for tabs computed from real database data
    const counts = useMemo(() => {
        const total = items.length;
        const pending = items.filter((i) => i.moderation_status === 'pending_review').length;
        const approved = items.filter((i) => i.moderation_status === 'approved').length;
        const rejected = items.filter((i) => i.moderation_status === 'rejected').length;
        return { total, pending, approved, rejected };
    }, [items]);

    const handleDecision = async (decision: 'approved' | 'rejected') => {
        if (!selectedItem) return;
        const approve = decision === 'approved';
        const wasApproved = selectedItem.moderation_status === 'approved';

        const ok = await confirm({
            title: approve
                ? selectedItem.moderation_status === 'rejected'
                    ? t('mod.rentals.confirm.reapproveTitle')
                    : t('mod.rentals.confirm.approveTitle')
                : selectedItem.moderation_status === 'approved'
                ? t('mod.rentals.confirm.unapproveTitle')
                : t('mod.rentals.confirm.rejectTitle'),
            description: approve
                ? t('mod.rentals.confirm.approveDesc', { title: selectedItem.title })
                : t('mod.rentals.confirm.rejectDesc', { title: selectedItem.title }),
            confirmLabel: approve
                ? selectedItem.moderation_status === 'rejected'
                    ? t('mod.rentals.confirm.reapproveBtn')
                    : t('mod.rentals.confirm.approveBtn')
                : selectedItem.moderation_status === 'approved'
                ? t('mod.rentals.confirm.unapproveBtn')
                : t('mod.rentals.confirm.rejectBtn'),
            danger: !approve,
        });

        if (!ok) return;

        setIsSubmitting(true);
        try {
            await moderateRental({
                rental_id: selectedItem.rental_id,
                decision,
                moderator_id: user?.id || '',
                note: note.trim() || undefined,
            });

            // Optimistic update
            setItems((prev) =>
                prev.map((item) =>
                    item.rental_id === selectedItem.rental_id
                        ? {
                              ...item,
                              moderation_status: decision,
                              listing_status: approve ? 'AVAILABLE' : 'VIOLATE',
                          }
                        : item
                )
            );

            setNote('');
            toast(
                approve
                    ? t('mod.rentals.toast.approved')
                    : wasApproved
                    ? t('mod.rentals.toast.unapproved')
                    : t('mod.rentals.toast.rejected'),
                'success'
            );
        } catch (err) {
            toast(err instanceof Error ? err.message : t('mod.common.actionFailed'), 'error');
        } finally {
            setIsSubmitting(false);
        }
    };

    // Pagination calculations
    const pSize = parseInt(pageSize, 10) || 10;
    const totalPages = Math.max(1, Math.ceil(filteredItems.length / pSize));
    const paginatedItems = useMemo(() => {
        const start = (currentPage - 1) * pSize;
        return filteredItems.slice(start, start + pSize);
    }, [filteredItems, currentPage, pSize]);

    return (
        <section className="space-y-4">
            {/* Page Header */}
            <div>
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 m-0">
                    {t('mod.rentals.title')}
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-1 m-0">
                    {t('mod.rentals.subtitle')}
                </p>
            </div>

            {/* Main 2-column Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* ══════════════════════════════════════════════════════════════
                    LEFT COLUMN: Rental List Panel (5 cols)
                   ══════════════════════════════════════════════════════════════ */}
                <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-100 shadow-2xs overflow-hidden flex flex-col">
                    {/* Search Bar */}
                    <div className="p-3.5 border-b border-slate-100 flex items-center gap-2">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                            <input
                                type="text"
                                value={keyword}
                                onChange={(e) => {
                                    setKeyword(e.target.value);
                                    setCurrentPage(1);
                                }}
                                placeholder={t('mod.rentals.searchPlaceholder')}
                                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50/80 hover:bg-slate-50 focus:bg-white rounded-xl border border-transparent focus:border-[#1F3D99] transition-all outline-none text-slate-800 placeholder:text-slate-400"
                            />
                        </div>
                        <button
                            type="button"
                            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                            aria-label={t('mod.common.advancedFilter')}
                        >
                            <Filter size={17} />
                        </button>
                    </div>

                    {/* Status Filter Tabs */}
                    <div className="px-3.5 pt-3 pb-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                        {[
                            { key: 'all', label: t('mod.common.filterTabs.all'), count: counts.total },
                            { key: 'pending_review', label: t('mod.common.filterTabs.pending'), count: counts.pending },
                            { key: 'approved', label: t('mod.common.filterTabs.approved'), count: counts.approved },
                            { key: 'rejected', label: t('mod.common.filterTabs.rejected'), count: counts.rejected },
                        ].map((tab) => {
                            const active = statusFilter === tab.key;
                            return (
                                <button
                                    key={tab.key}
                                    type="button"
                                    onClick={() => {
                                        setStatusFilter(tab.key as any);
                                        setCurrentPage(1);
                                    }}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                                        active
                                            ? 'bg-blue-50 text-[#1F3D99] border border-[#1F3D99]/20 shadow-2xs'
                                            : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-100'
                                    }`}
                                >
                                    {tab.label} ({tab.count})
                                </button>
                            );
                        })}
                    </div>

                    {/* Sort & Date Filters */}
                    <div className="px-3.5 pb-3 flex items-center gap-2">
                        <div className="w-40">
                            <CustomDropdown
                                value={sortOption}
                                onChange={(val) => {
                                    setSortOption(val);
                                    setCurrentPage(1);
                                }}
                                options={[
                                    { value: 'newest', label: t('mod.common.sort.newest') },
                                    { value: 'oldest', label: t('mod.common.sort.oldest') },
                                ]}
                            />
                        </div>
                        <div className="flex-1">
                            <CustomDropdown
                                value={dateOption}
                                onChange={(val) => {
                                    setDateOption(val);
                                    setCurrentPage(1);
                                }}
                                options={[
                                    { value: 'all', label: t('mod.common.dateFilter.all') },
                                    { value: 'today', label: t('mod.common.dateFilter.today') },
                                    { value: 'this_week', label: t('mod.common.dateFilter.thisWeek') },
                                    { value: 'this_month', label: t('mod.common.dateFilter.thisMonth') },
                                ]}
                            />
                        </div>
                    </div>

                    {/* Rental Cards List */}
                    <div className="divide-y divide-slate-100 max-h-[640px] overflow-y-auto">
                        {isLoading ? (
                            <div className="p-8 text-center text-slate-400 text-xs">{t('mod.rentals.loading')}</div>
                        ) : filteredItems.length === 0 ? (
                            <div className="py-16 px-4 text-center text-slate-500">
                                <Home className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                                <p className="text-sm font-semibold text-slate-700">{t('mod.rentals.emptyTitle')}</p>
                                <p className="text-xs text-slate-400 mt-1">{t('mod.rentals.emptyDesc')}</p>
                            </div>
                        ) : (
                            paginatedItems.map((item) => {
                                const isSelected = item.rental_id === selectedId;
                                const thumb =
                                    item.images && item.images.length > 0
                                        ? item.images[0]
                                        : '/placeholder-room.svg';

                                return (
                                    <div
                                        key={item.rental_id}
                                        onClick={() => setSelectedId(item.rental_id)}
                                        className={`p-3.5 flex items-start gap-3 cursor-pointer transition-all ${
                                            isSelected
                                                ? 'bg-blue-50/70 border-l-4 border-l-[#1F3D99]'
                                                : 'hover:bg-slate-50/70 border-l-4 border-l-transparent'
                                        }`}
                                    >
                                        <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-slate-100 border border-slate-100">
                                            <img
                                                src={thumb}
                                                alt={item.title}
                                                crossOrigin="anonymous"
                                                className="w-full h-full object-cover"
                                                onError={(e) => {
                                                    (e.currentTarget as HTMLImageElement).src = '/placeholder-room.svg';
                                                }}
                                            />
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-start justify-between gap-1.5">
                                                <h4 className="text-xs sm:text-sm font-bold text-slate-900 truncate leading-snug">
                                                    {item.title}
                                                </h4>
                                                <span
                                                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                                                        moderationBadgeMap[item.moderation_status]?.className ||
                                                        'bg-slate-100 text-slate-700'
                                                    }`}
                                                >
                                                    {moderationBadgeMap[item.moderation_status]?.label}
                                                </span>
                                            </div>

                                            <div className="flex items-center gap-1 text-[11px] text-slate-500 mt-1 truncate">
                                                <MapPin size={12} className="shrink-0 text-slate-400" />
                                                <span className="truncate">
                                                    {item.address || `${item.district}, ${item.city}`}
                                                </span>
                                            </div>

                                            <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-1">
                                                <span className="flex items-center gap-1 truncate text-slate-600 font-medium">
                                                    <User size={12} className="shrink-0 text-slate-400" />
                                                    {item.user_id}
                                                </span>
                                                <span className="flex items-center gap-1 shrink-0">
                                                    <Clock size={12} className="shrink-0" />
                                                    {formatDateTime(item.created_at)}
                                                </span>
                                            </div>
                                        </div>

                                        <ChevronRight size={16} className="text-slate-300 shrink-0 self-center" />
                                    </div>
                                );
                            })
                        )}
                    </div>

                    {/* Pagination Footer */}
                    <div className="p-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 bg-slate-50/50">
                        <div className="flex items-center gap-1.5">
                            <span>{t('mod.common.show')}</span>
                            <div className="w-24">
                                <CustomDropdown
                                    value={pageSize}
                                    onChange={(v) => {
                                        setPageSize(v);
                                        setCurrentPage(1);
                                    }}
                                    options={[
                                        { value: '5', label: t('mod.common.perPage', { count: 5 }) },
                                        { value: '10', label: t('mod.common.perPage', { count: 10 }) },
                                        { value: '20', label: t('mod.common.perPage', { count: 20 }) },
                                    ]}
                                />
                            </div>
                        </div>

                        <div className="flex items-center gap-1">
                            <button
                                type="button"
                                disabled={currentPage <= 1}
                                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                aria-label={t('mod.common.prevPage')}
                            >
                                <ChevronLeft size={14} />
                            </button>
                            {Array.from({ length: totalPages }, (_, i) => i + 1)
                                .slice(0, 5)
                                .map((page) => (
                                    <button
                                        key={page}
                                        type="button"
                                        onClick={() => setCurrentPage(page)}
                                        className={`w-7 h-7 rounded-lg text-xs font-semibold transition-colors ${
                                            currentPage === page
                                                ? 'bg-[#1F3D99] text-white shadow-2xs'
                                                : 'border border-slate-200 text-slate-700 hover:bg-slate-100'
                                        }`}
                                    >
                                        {page}
                                    </button>
                                ))}
                            <button
                                type="button"
                                disabled={currentPage >= totalPages}
                                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                                className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                aria-label={t('mod.common.nextPage')}
                            >
                                <ChevronRight size={14} />
                            </button>
                        </div>

                        <span className="font-medium text-slate-600">{t('mod.rentals.totalCount', { count: filteredItems.length })}</span>
                    </div>
                </div>

                {/* ══════════════════════════════════════════════════════════════
                    RIGHT COLUMN: Rental Detail & Moderation Action (7 cols)
                   ══════════════════════════════════════════════════════════════ */}
                <div className="lg:col-span-7 space-y-4">
                    {!selectedItem ? (
                        <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center text-slate-400 shadow-2xs min-h-[450px] flex flex-col items-center justify-center">
                            <Home className="w-14 h-14 text-slate-200 mb-3" />
                            <p className="text-sm font-medium text-slate-600">{t('mod.rentals.selectPrompt')}</p>
                        </div>
                    ) : (
                        <div className="bg-white rounded-2xl border border-slate-100 shadow-2xs overflow-hidden p-5 space-y-5">
                            {/* Hero Gallery Section */}
                            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                                {/* Main Image (9 cols) */}
                                <div className="md:col-span-9 relative rounded-2xl overflow-hidden aspect-[16/10] bg-slate-100 shadow-2xs group">
                                    <img
                                        src={selectedImages[activeImageIdx] || selectedImages[0] || '/placeholder-room.svg'}
                                        alt={selectedItem.title}
                                        crossOrigin="anonymous"
                                        className="w-full h-full object-cover"
                                        onError={(e) => {
                                            (e.currentTarget as HTMLImageElement).src = '/placeholder-room.svg';
                                        }}
                                    />
                                    {selectedImages.length > 1 && (
                                        <>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setActiveImageIdx((prev) =>
                                                        prev > 0 ? prev - 1 : selectedImages.length - 1
                                                    )
                                                }
                                                className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 text-slate-700 shadow-md flex items-center justify-center hover:bg-white transition-all cursor-pointer"
                                                aria-label={t('mod.common.prevImage')}
                                            >
                                                <ChevronLeft size={18} />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setActiveImageIdx((prev) =>
                                                        prev < selectedImages.length - 1 ? prev + 1 : 0
                                                    )
                                                }
                                                className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 text-slate-700 shadow-md flex items-center justify-center hover:bg-white transition-all cursor-pointer"
                                                aria-label={t('mod.common.nextImage')}
                                            >
                                                <ChevronRight size={18} />
                                            </button>
                                        </>
                                    )}
                                </div>

                                {/* Thumbnails Stack + Link Button (3 cols) */}
                                <div className="md:col-span-3 flex flex-col justify-between gap-2">
                                    <div className="space-y-2">
                                        {selectedImages.length > 0 ? (
                                            selectedImages.slice(0, 2).map((img, idx) => (
                                                <div
                                                    key={idx}
                                                    onClick={() => setActiveImageIdx(idx)}
                                                    className={`rounded-xl overflow-hidden aspect-[16/10] bg-slate-100 cursor-pointer border-2 transition-all ${
                                                        activeImageIdx === idx
                                                            ? 'border-[#1F3D99] shadow-2xs'
                                                            : 'border-transparent hover:border-slate-300'
                                                    }`}
                                                >
                                                    <img
                                                        src={img}
                                                        alt="Thumbnail"
                                                        crossOrigin="anonymous"
                                                        className="w-full h-full object-cover"
                                                        onError={(e) => {
                                                            (e.currentTarget as HTMLImageElement).src = '/placeholder-room.svg';
                                                        }}
                                                    />
                                                </div>
                                            ))
                                        ) : (
                                            <div className="rounded-xl overflow-hidden aspect-[16/10] bg-slate-100 flex items-center justify-center text-slate-400 text-xs">
                                                {t('mod.rentals.noExtraPhotos')}
                                            </div>
                                        )}

                                        {selectedImages.length > 2 && (
                                            <div
                                                onClick={() => setActiveTab('media')}
                                                className="relative rounded-xl overflow-hidden aspect-[16/10] bg-slate-800 cursor-pointer group"
                                            >
                                                <img
                                                    src={selectedImages[2]}
                                                    alt="More"
                                                    crossOrigin="anonymous"
                                                    className="w-full h-full object-cover opacity-50 group-hover:opacity-40 transition-opacity"
                                                    onError={(e) => {
                                                        (e.currentTarget as HTMLImageElement).src = '/placeholder-room.svg';
                                                    }}
                                                />
                                                <div className="absolute inset-0 flex items-center justify-center text-white font-bold text-sm tracking-wide">
                                                    {t('mod.rentals.morePhotos', { count: selectedImages.length - 2 })}
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    <a
                                        href={`/rentals/${selectedItem.rental_id}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="w-full flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 transition-colors shadow-2xs"
                                    >
                                        {t('mod.common.viewOnHome')} <ExternalLink size={13} />
                                    </a>
                                </div>
                            </div>

                            {/* Rental Title & Status Badge */}
                            <div>
                                <div className="flex flex-wrap items-center gap-2.5">
                                    <h2 className="text-lg sm:text-xl font-bold text-slate-900 m-0">
                                        {selectedItem.title}
                                    </h2>
                                    <span
                                        className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                                            statusBadgeMap[selectedItem.listing_status]?.className ||
                                            'bg-slate-100 text-slate-700'
                                        }`}
                                    >
                                        {statusBadgeMap[selectedItem.listing_status]?.label || selectedItem.listing_status}
                                    </span>
                                </div>
                                <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1.5">
                                    <MapPin size={14} className="shrink-0 text-slate-400" />
                                    <span>
                                        {selectedItem.address
                                            ? `${selectedItem.address}, ${selectedItem.district}, ${selectedItem.city}`
                                            : `${selectedItem.district}, ${selectedItem.city}`}
                                    </span>
                                </div>
                            </div>

                            {/* Detail Tabs Navigation (Removed history tab) */}
                            <div className="border-b border-slate-100 flex items-center gap-6">
                                {[
                                    { id: 'overview', label: t('mod.common.tabs.overview') },
                                    { id: 'media', label: t('mod.common.tabs.media') },
                                    { id: 'map', label: t('mod.common.tabs.map') },
                                ].map((tab) => {
                                    const isActive = activeTab === tab.id;
                                    return (
                                        <button
                                            key={tab.id}
                                            type="button"
                                            onClick={() => setActiveTab(tab.id as any)}
                                            className={`pb-2.5 text-xs sm:text-sm font-semibold transition-all relative cursor-pointer ${
                                                isActive
                                                    ? 'text-[#1F3D99]'
                                                    : 'text-slate-500 hover:text-slate-800'
                                            }`}
                                        >
                                            {tab.label}
                                            {isActive && (
                                                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#1F3D99] rounded-full" />
                                            )}
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Tab Content: Overview */}
                            {activeTab === 'overview' && (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {/* Card 1: Description */}
                                    <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
                                        <div className="flex items-center gap-2 mb-2.5">
                                            <div className="w-6 h-6 rounded-lg bg-blue-50 text-[#1F3D99] flex items-center justify-center">
                                                <FileText size={14} />
                                            </div>
                                            <h3 className="font-semibold text-xs sm:text-sm text-slate-800 m-0">
                                                {t('mod.common.description')}
                                            </h3>
                                        </div>
                                        <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line m-0">
                                            {selectedItem.description || t('mod.rentals.noDescription')}
                                        </p>
                                    </div>

                                    {/* Card 2: Property info */}
                                    <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
                                        <div className="flex items-center gap-2 mb-2.5">
                                            <div className="w-6 h-6 rounded-lg bg-blue-50 text-[#1F3D99] flex items-center justify-center">
                                                <Home size={14} />
                                            </div>
                                            <h3 className="font-semibold text-xs sm:text-sm text-slate-800 m-0">
                                                {t('mod.rentals.infoTitle')}
                                            </h3>
                                        </div>
                                        <div className="divide-y divide-slate-100 text-xs">
                                            <div className="py-2 flex items-center justify-between">
                                                <span className="text-slate-500">{t('mod.rentals.rentalId')}</span>
                                                <span className="font-mono text-slate-800 text-[11px] truncate max-w-[200px]">
                                                    {selectedItem.rental_id}
                                                </span>
                                            </div>
                                            <div className="py-2 flex items-center justify-between">
                                                <span className="text-slate-500">{t('mod.common.createdAt')}</span>
                                                <span className="text-slate-800 font-medium">
                                                    {formatDateTime(selectedItem.created_at)}
                                                </span>
                                            </div>
                                            <div className="py-2 flex items-center justify-between">
                                                <span className="text-slate-500">{t('mod.rentals.roomsCount')}</span>
                                                <span className="text-slate-800 font-medium">
                                                    {selectedItem.rooms_count ?? 1}
                                                </span>
                                            </div>
                                            <div className="py-2 flex items-center justify-between">
                                                <span className="text-slate-500">{t('mod.rentals.photosCount')}</span>
                                                <span className="text-slate-800 font-medium">
                                                    {selectedImages.length}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Card 3: Landlord info */}
                                    <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
                                        <div className="flex items-center gap-2 mb-2.5">
                                            <div className="w-6 h-6 rounded-lg bg-blue-50 text-[#1F3D99] flex items-center justify-center">
                                                <User size={14} />
                                            </div>
                                            <h3 className="font-semibold text-xs sm:text-sm text-slate-800 m-0">
                                                {t('mod.common.landlordInfo')}
                                            </h3>
                                        </div>
                                        <div className="divide-y divide-slate-100 text-xs">
                                            <div className="py-2 flex items-center justify-between">
                                                <span className="text-slate-500">{t('mod.common.fullName')}</span>
                                                <span className="text-slate-800 font-medium">
                                                    {selectedItem.user_id}
                                                </span>
                                            </div>
                                            <div className="py-2 flex items-center justify-between">
                                                <span className="text-slate-500">{t('mod.common.email')}</span>
                                                <span className="text-slate-800 font-medium">
                                                    {selectedItem.owner_email || '—'}
                                                </span>
                                            </div>
                                            <div className="py-2 flex items-center justify-between">
                                                <span className="text-slate-500">{t('mod.common.phone')}</span>
                                                <span className="text-slate-800 font-medium">
                                                    {selectedItem.owner_phone || '—'}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Card 4: Verification documents */}
                                    <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
                                        <div className="flex items-center gap-2 mb-2.5">
                                            <div className="w-6 h-6 rounded-lg bg-blue-50 text-[#1F3D99] flex items-center justify-center">
                                                <ShieldCheck size={14} />
                                            </div>
                                            <h3 className="font-semibold text-xs sm:text-sm text-slate-800 m-0">
                                                {t('mod.rentals.verificationDocs')}
                                            </h3>
                                        </div>
                                        {selectedItem.documents && selectedItem.documents.length > 0 ? (
                                            <div className="space-y-2 mt-2">
                                                {selectedItem.documents.map((doc, idx) => (
                                                    <div
                                                        key={doc.id || idx}
                                                        onClick={() => setLightboxUrl(doc.imageUrl)}
                                                        className="p-2.5 rounded-xl border border-slate-100 hover:border-slate-200 bg-slate-50/50 flex items-center justify-between cursor-pointer transition-colors"
                                                    >
                                                        <div className="flex items-center gap-2 min-w-0">
                                                            <FileText size={16} className="text-[#1F3D99] shrink-0" />
                                                            <div className="min-w-0">
                                                                <p className="text-xs font-semibold text-slate-800 truncate m-0">
                                                                    {doc.documentType}
                                                                </p>
                                                                <p className="text-[11px] text-slate-400 m-0 truncate">
                                                                    {t('mod.rentals.docStatus', { status: doc.status })}
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <span className="text-[11px] text-[#1F3D99] font-medium shrink-0">
                                                            {t('mod.rentals.viewPhoto')}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="py-8 text-center text-slate-400">
                                                <FileText className="w-8 h-8 mx-auto text-slate-300 mb-1.5" />
                                                <p className="text-xs text-slate-500 m-0">
                                                    {t('mod.rentals.noDocs')}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Tab Content: Photos & Amenities */}
                            {activeTab === 'media' && (
                                <div className="space-y-4">
                                    <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
                                        <h3 className="font-semibold text-sm text-slate-800 mb-3">
                                            {t('mod.rentals.allPhotosTitle', { count: selectedImages.length })}
                                        </h3>
                                        {selectedImages.length > 0 ? (
                                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                                                {selectedImages.map((img, idx) => (
                                                    <div
                                                        key={idx}
                                                        onClick={() => {
                                                            setActiveImageIdx(idx);
                                                            setLightboxUrl(img);
                                                        }}
                                                        className="rounded-xl overflow-hidden aspect-[4/3] bg-slate-100 cursor-pointer border hover:border-[#1F3D99] transition-all group"
                                                    >
                                                        <img
                                                            src={img}
                                                            alt={t('mod.rentals.photoAlt', { index: idx + 1 })}
                                                            crossOrigin="anonymous"
                                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                                            onError={(e) => {
                                                                (e.currentTarget as HTMLImageElement).src = '/placeholder-room.svg';
                                                            }}
                                                        />
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <p className="text-xs text-slate-500">{t('mod.common.noUploadedImages')}</p>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Tab Content: Map location */}
                            {activeTab === 'map' && (
                                <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
                                    <h3 className="font-semibold text-sm text-slate-800 mb-2">{t('mod.rentals.actualLocation')}</h3>
                                    <p className="text-xs text-slate-500 mb-3">
                                        {t('mod.rentals.addressLabel', {
                                            address: `${selectedItem.address}, ${selectedItem.district}, ${selectedItem.city}`,
                                        })}
                                    </p>
                                    <div className="w-full h-64 rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
                                        <iframe
                                            title={t('mod.common.mapTitle')}
                                            width="100%"
                                            height="100%"
                                            frameBorder="0"
                                            src={`https://maps.google.com/maps?q=${encodeURIComponent(
                                                `${selectedItem.address}, ${selectedItem.city}`
                                            )}&output=embed`}
                                        />
                                    </div>
                                </div>
                            )}

                            {/* ─── Bottom Box: Moderation decision ─── */}
                            <div className="bg-slate-50/70 rounded-2xl border border-slate-100 p-4.5 mt-4 flex flex-col md:flex-row items-center justify-between gap-4">
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2">
                                        <span className="font-bold text-sm text-slate-900">
                                            {t('mod.common.decisionTitle')}
                                        </span>
                                        <span
                                            className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                                                moderationBadgeMap[selectedItem.moderation_status]?.className
                                            }`}
                                        >
                                            {moderationBadgeMap[selectedItem.moderation_status]?.label}
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-500 mt-1 m-0">
                                        {selectedItem.moderation_status === 'approved'
                                            ? t('mod.rentals.decisionApprovedDesc')
                                            : selectedItem.moderation_status === 'rejected'
                                            ? t('mod.rentals.decisionRejectedDesc')
                                            : t('mod.rentals.decisionPendingDesc')}
                                    </p>
                                </div>

                                <div className="w-full md:w-auto flex flex-col sm:flex-row items-center gap-2.5">
                                    {selectedItem.moderation_status !== 'approved' && (
                                        <input
                                            type="text"
                                            value={note}
                                            onChange={(e) => setNote(e.target.value)}
                                            placeholder={t('mod.common.notePlaceholder')}
                                            className="w-full sm:w-56 px-3 py-2 text-xs bg-white rounded-xl border border-slate-200 focus:border-[#1F3D99] outline-none text-slate-800 placeholder:text-slate-400"
                                        />
                                    )}

                                    <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                                        {selectedItem.moderation_status === 'approved' ? (
                                            <>
                                                <div className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200">
                                                    <Check size={14} />
                                                    <span>{t('mod.common.approvedTag')}</span>
                                                </div>
                                                <button
                                                    type="button"
                                                    disabled={isSubmitting}
                                                    onClick={() => handleDecision('rejected')}
                                                    className="px-4 py-2 rounded-xl text-xs font-semibold border border-rose-200 text-rose-600 hover:bg-rose-50 transition-colors disabled:opacity-50 cursor-pointer"
                                                >
                                                    {t('mod.common.unapproveBtn')}
                                                </button>
                                            </>
                                        ) : selectedItem.moderation_status === 'rejected' ? (
                                            <>
                                                <div className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-semibold border border-rose-200">
                                                    <X size={14} />
                                                    <span>{t('mod.common.rejectedTag')}</span>
                                                </div>
                                                <button
                                                    type="button"
                                                    disabled={isSubmitting}
                                                    onClick={() => handleDecision('approved')}
                                                    className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[#1F3D99] hover:bg-[#18317a] transition-all shadow-xs disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                                                >
                                                    <Check size={14} />
                                                    <span>{t('mod.common.reapproveBtn')}</span>
                                                </button>
                                            </>
                                        ) : (
                                            <>
                                                <button
                                                    type="button"
                                                    disabled={isSubmitting}
                                                    onClick={() => handleDecision('rejected')}
                                                    className="px-4 py-2 rounded-xl text-xs font-semibold border border-rose-200 text-rose-600 hover:bg-rose-50 transition-colors disabled:opacity-50 cursor-pointer"
                                                >
                                                    {t('mod.common.rejectBtn')}
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={isSubmitting}
                                                    onClick={() => handleDecision('approved')}
                                                    className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[#1F3D99] hover:bg-[#18317a] transition-all shadow-xs disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                                                >
                                                    <Check size={14} />
                                                    <span>{t('mod.rentals.approveBtn')}</span>
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Lightbox Modal */}
            {lightboxUrl && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
                    onClick={() => setLightboxUrl(null)}
                >
                    <div className="relative max-h-[90vh] max-w-[90vw]" onClick={(e) => e.stopPropagation()}>
                        <img
                            src={lightboxUrl}
                            alt={t('mod.common.zoomImage')}
                            crossOrigin="anonymous"
                            className="max-h-[85vh] max-w-full rounded-2xl object-contain shadow-2xl"
                            onError={(e) => {
                                (e.currentTarget as HTMLImageElement).src = '/placeholder-room.svg';
                            }}
                        />
                        <button
                            type="button"
                            onClick={() => setLightboxUrl(null)}
                            aria-label={t('mod.common.close')}
                            className="absolute -right-3 -top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white text-slate-800 shadow-xl hover:bg-slate-100 transition-colors cursor-pointer"
                        >
                            <X size={16} />
                        </button>
                    </div>
                </div>
            )}
        </section>
    );
}
