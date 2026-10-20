import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MapPin, Filter, ChevronLeft, ChevronRight, ArrowUpDown } from 'lucide-react';
import { ImageWithFallback } from '@/app/components/ImageWithFallback';
import { Header, Footer } from '@/app/features/home/components';
import { getPublicRentalsRequest, type PublicRental, type PublicRentalsSort } from '@/lib/api';
import { useProvinces } from '@/app/hooks/useProvinces';

const PAGE_SIZE = 24;

export function BrowsePage() {
    const navigate = useNavigate();
    const { t } = useTranslation();
    const sortOptions: { value: PublicRentalsSort; label: string }[] = useMemo(() => [
        { value: 'createdAt_desc', label: t('browse.sortNewest') },
        { value: 'createdAt_asc', label: t('browse.sortOldest') },
        { value: 'title_asc', label: t('browse.sortTitleAsc') },
        { value: 'title_desc', label: t('browse.sortTitleDesc') },
    ], [t]);
    const [searchParams, setSearchParams] = useSearchParams();
    const [rentals, setRentals] = useState<PublicRental[]>([]);
    const { provinces, getWardsFor } = useProvinces();
    const [pagination, setPagination] = useState({ page: 1, limit: PAGE_SIZE, total: 0, totalPages: 0 });

    const districtFromUrl = searchParams.get('district') || '';
    const cityFromUrl = searchParams.get('city') || '';
    const pageFromUrl = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const sortFromUrl = (searchParams.get('sort') as PublicRentalsSort) || 'createdAt_desc';

    const [showFilters, setShowFilters] = useState(false);

    // Generate a unique string to represent the current query state
    const currentParamsStr = `${pageFromUrl}|${districtFromUrl}|${cityFromUrl}|${sortFromUrl}`;
    const [lastFetchedParams, setLastFetchedParams] = useState<string>('');
    const loading = lastFetchedParams !== currentParamsStr;

    const fetchRentals = useCallback(async () => {
        try {
            const res = await getPublicRentalsRequest({
                page: pageFromUrl,
                limit: PAGE_SIZE,
                district: districtFromUrl || undefined,
                city: cityFromUrl || undefined,
                sort: sortFromUrl,
            });
            setRentals(res.data || []);
            setPagination(res.pagination || { page: 1, limit: PAGE_SIZE, total: 0, totalPages: 0 });
        } catch {
            setRentals([]);
            setPagination((p) => ({ ...p, total: 0, totalPages: 0 }));
        } finally {
            setLastFetchedParams(currentParamsStr);
        }
    }, [currentParamsStr, pageFromUrl, districtFromUrl, cityFromUrl, sortFromUrl]);

    useEffect(() => {
        fetchRentals();
    }, [fetchRentals]);

    const cityOptions = useMemo(() => provinces.map((p) => p.name), [provinces]);
    const wardOptions = useMemo(() => getWardsFor(cityFromUrl).map((w) => w.name), [getWardsFor, cityFromUrl]);

    const handleLogin = () => navigate('/login');
    const handleRegister = () => navigate('/register');
    const handleRentalClick = (id: string) => navigate(`/rental/${id}`);

    const updateParams = (updates: { district?: string; city?: string; page?: number; sort?: string }) => {
        const p = new URLSearchParams(searchParams);
        if (updates.district !== undefined) {
            if (updates.district) p.set('district', updates.district);
            else p.delete('district');
        }
        if (updates.city !== undefined) {
            if (updates.city) p.set('city', updates.city);
            else p.delete('city');
        }
        if (updates.page !== undefined) {
            if (updates.page > 1) p.set('page', String(updates.page));
            else p.delete('page');
        }
        if (updates.sort !== undefined) {
            if (updates.sort) p.set('sort', updates.sort);
            else p.delete('sort');
        }
        setSearchParams(p);
    };

    const applyFilters = (district: string, city: string) => {
        updateParams({ district, city, page: 1 });
    };

    const handleCityChange = (newCity: string) => {
        const wardsInNewCity = new Set(getWardsFor(newCity).map((w) => w.name));
        const validWard =
            newCity && districtFromUrl && wardsInNewCity.has(districtFromUrl) ? districtFromUrl : '';
        applyFilters(validWard, newCity);
    };

    const handleDistrictChange = (newDistrict: string) => {
        applyFilters(newDistrict, cityFromUrl);
    };

    const handleSortChange = (value: PublicRentalsSort) => {
        updateParams({ sort: value, page: 1 });
    };

    const goToPage = (newPage: number) => {
        if (newPage < 1 || newPage > pagination.totalPages) return;
        updateParams({ page: newPage });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    return (
        <div className="min-h-dvh bg-background">
            <Header onLogin={handleLogin} onRegister={handleRegister} />

            <main className="max-w-7xl mx-auto px-4 sm:px-6.5 py-10.5">
                <div className="mb-6.5">
                    <h1 className="text-2xl font-semibold text-foreground mb-1.5">{t('browse.allRentals')}</h1>
                    <p className="text-base text-muted-foreground mb-0">
                        {t('browse.pageSummary', { page: pagination.page, total: pagination.totalPages || 1, count: pagination.total })}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 mb-4">
                    <button
                        type="button"
                        onClick={() => setShowFilters(!showFilters)}
                        className="flex items-center gap-1.5 h-8 px-3 bg-card border border-input rounded-md text-sm font-medium hover:bg-muted transition-colors touch-manipulation cursor-pointer"
                    >
                        <Filter className="w-4 h-4 shrink-0" />
                        <span>{t('browse.filterButton')}</span>
                    </button>
                    <div className="flex items-center gap-2">
                        <ArrowUpDown className="w-4 h-4 text-muted-foreground shrink-0" />
                        <select
                            value={sortFromUrl}
                            onChange={(e) => handleSortChange(e.target.value as PublicRentalsSort)}
                            className="h-8 px-2.5 bg-card border border-input rounded-md text-sm focus:border-primary focus:outline-none touch-manipulation"
                        >
                            {sortOptions.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {showFilters && (
                    <div className="bg-card rounded-lg p-5 border border-border mb-6.5">
                        <h3 className="text-base! font-semibold text-foreground mb-4">{t('browse.filterBy')}</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-foreground mb-1.5">
                                    {t('browse.city')}
                                </label>
                                <select
                                    value={cityFromUrl}
                                    onChange={(e) => handleCityChange(e.target.value)}
                                    className="w-full h-8 px-2.5 bg-card border border-input rounded-md text-sm focus:border-primary focus:outline-none touch-manipulation"
                                >
                                    <option value="">{t('browse.all')}</option>
                                    {cityOptions.map((c) => (
                                        <option key={c} value={c}>
                                            {c}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-foreground mb-1.5">
                                    {t('browse.ward')}
                                </label>
                                <select
                                    value={
                                        districtFromUrl && wardOptions.includes(districtFromUrl)
                                            ? districtFromUrl
                                            : ''
                                    }
                                    onChange={(e) => handleDistrictChange(e.target.value)}
                                    className="w-full h-8 px-2.5 bg-card border border-input rounded-md text-sm focus:border-primary focus:outline-none touch-manipulation"
                                >
                                    <option value="">{t('browse.all')}</option>
                                    {wardOptions.map((w) => (
                                        <option key={w} value={w}>
                                            {w}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        <div className="mt-4">
                            <button
                                type="button"
                                onClick={() => applyFilters('', '')}
                                className="text-sm text-primary font-medium hover:underline cursor-pointer"
                            >
                                {t('browse.clearFilters')}
                            </button>
                        </div>
                    </div>
                )}

                {loading ? (
                    <div className="text-center py-17 text-sm text-muted-foreground">{t('browse.loading')}</div>
                ) : rentals.length === 0 ? (
                    <div className="text-center py-17 text-base text-muted-foreground">
                        {t('browse.noResults')}
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {rentals.map((rental) => (
                                <div
                                    key={rental.id}
                                    onClick={() => handleRentalClick(rental.id)}
                                    role="button"
                                    tabIndex={0}
                                    onKeyDown={(e) => e.key === 'Enter' && handleRentalClick(rental.id)}
                                    className="bg-card rounded-lg border border-border overflow-hidden hover:border-primary/30 transition-colors cursor-pointer"
                                >
                                    <div className="relative aspect-[16/10] bg-muted">
                                        <ImageWithFallback
                                            src={rental.images?.[0] || ''}
                                            alt={rental.title}
                                            className="w-full h-full object-cover"
                                        />
                                    </div>
                                    <div className="p-4">
                                        <h3 className="text-base! font-semibold text-foreground truncate mb-0">
                                            {rental.title}
                                        </h3>
                                        <div className="flex items-center gap-1.5 text-muted-foreground text-sm mt-1.5">
                                            <MapPin className="w-4 h-4 shrink-0" />
                                            <span className="truncate">
                                                {rental.location?.district}, {rental.location?.city}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {pagination.totalPages > 1 && (
                            <div className="mt-6.5 flex flex-wrap items-center justify-center gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => goToPage(pagination.page - 1)}
                                    disabled={pagination.page <= 1}
                                    className="h-8 w-8 inline-flex items-center justify-center rounded-md bg-card border border-input hover:bg-muted disabled:text-muted-subtle disabled:pointer-events-none touch-manipulation"
                                >
                                    <ChevronLeft className="w-4 h-4" />
                                </button>
                                <span className="text-sm text-muted-foreground tabular-nums">
                                    {t('browse.pageInfo', { page: pagination.page, total: pagination.totalPages })}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => goToPage(pagination.page + 1)}
                                    disabled={pagination.page >= pagination.totalPages}
                                    className="h-8 w-8 inline-flex items-center justify-center rounded-md bg-card border border-input hover:bg-muted disabled:text-muted-subtle disabled:pointer-events-none touch-manipulation"
                                >
                                    <ChevronRight className="w-4 h-4" />
                                </button>
                            </div>
                        )}
                    </>
                )}
            </main>

            <Footer />
        </div>
    );
}
