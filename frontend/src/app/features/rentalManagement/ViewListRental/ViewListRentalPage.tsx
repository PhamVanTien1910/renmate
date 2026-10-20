import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, LayoutGrid, FileText, ChevronLeft, ChevronRight } from 'lucide-react';
import type { RentalStatus } from '@/lib/models/rental.model';
import { getMyRentalsRequest } from '@/lib/api';
import { RENTAL_STATUS_OPTIONS } from '../shared/types';

const statusClassName: Record<string, string> = {
    AVAILABLE: 'bg-emerald-50 text-emerald-800',
    UNAVAILABLE: 'bg-muted text-muted-foreground',
    HIDDEN: 'bg-muted text-muted-foreground',
    VIOLATE: 'bg-red-50 text-red-800',
    PENDING: 'bg-amber-50 text-amber-800',
    SUSPEND: 'bg-red-50 text-red-800',
};

const ITEMS_PER_PAGE = 5;
const RENTAL_LIST_CACHE_KEY = 'RentMate:rental-list-cache:v1';

function formatDateTime(dateString: string) {
    return new Date(dateString).toLocaleString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function getStatusLabel(status: string) {
    return RENTAL_STATUS_OPTIONS.find((option) => option.value === status)?.label ?? status;
}

const DEFAULT_THUMB =
    'https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=800&q=80';

interface RentalListItem {
    id: string;
    title: string;
    description: string | null;
    status: string;
    createdAt: string;
    location: { id: string; address: string; district: string | null; city: string | null } | null;
    images: string[];
    imageCount: number;
}

export function ViewListRentalPage() {
    const navigate = useNavigate();
    const [rentals, setRentals] = useState<RentalListItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [keyword, setKeyword] = useState('');
    const [statusFilter, setStatusFilter] = useState<'all' | RentalStatus>('all');
    const [currentPage, setCurrentPage] = useState(1);
    const [pageInput, setPageInput] = useState('1');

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
                setRentals(result.data);
                setCurrentPage(1);
                setPageInput('1');
                sessionStorage.setItem(
                    RENTAL_LIST_CACHE_KEY,
                    JSON.stringify({ rentals: result.data, updatedAt: Date.now() })
                );
            } catch (err) {
                if (!active) return;
                if (!hasCache) {
                    setLoadError(err instanceof Error ? err.message : 'Lỗi khi tải dữ liệu');
                }
            } finally {
                if (active && !hasCache) setIsLoading(false);
            }
        };
        void load();
        return () => {
            active = false;
        };
    }, []);

    const filteredRentals = useMemo(() => {
        const normalizedKeyword = keyword.trim().toLowerCase();
        return rentals.filter((item) => {
            const matchesKeyword =
                normalizedKeyword.length === 0 ||
                item.title.toLowerCase().includes(normalizedKeyword) ||
                (item.location?.address && item.location.address.toLowerCase().includes(normalizedKeyword)) ||
                (item.location?.city && item.location.city.toLowerCase().includes(normalizedKeyword)) ||
                (item.location?.district && item.location.district.toLowerCase().includes(normalizedKeyword));
            const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
            return matchesKeyword && matchesStatus;
        });
    }, [keyword, rentals, statusFilter]);

    // Reset to page 1 when filters change
    useEffect(() => {
        setCurrentPage(1);
        setPageInput('1');
    }, [keyword, statusFilter]);

    const handlePageInputChange = (value: string) => {
        setPageInput(value);
    };

    const handleGoToPage = () => {
        const pageNum = parseInt(pageInput, 10);
        if (isNaN(pageNum) || pageNum < 1 || pageNum > totalPages) {
            setPageInput(String(currentPage));
            return;
        }
        setCurrentPage(pageNum);
    };

    const handlePreviousPage = () => {
        const newPage = Math.max(1, currentPage - 1);
        setCurrentPage(newPage);
        setPageInput(String(newPage));
    };

    const handleNextPage = () => {
        const newPage = Math.min(totalPages, currentPage + 1);
        setCurrentPage(newPage);
        setPageInput(String(newPage));
    };

    const totalPages = Math.ceil(filteredRentals.length / ITEMS_PER_PAGE);
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const paginatedRentals = filteredRentals.slice(startIndex, startIndex + ITEMS_PER_PAGE);

    const outlineBtn =
        'inline-flex h-8 items-center gap-1.5 rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:text-muted-foreground';

    return (
        <section className="mx-auto w-full max-w-6xl space-y-6.5">
            <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h1 className="text-2xl font-semibold text-foreground">Nhà cho thuê</h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Quản lý các bất động sản cho thuê của bạn
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => navigate('/rental-management/rentals/create')}
                    className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover"
                >
                    <Plus className="h-4 w-4" />
                    Thêm nhà cho thuê
                </button>
            </header>

            <div className="space-y-4">
                <div className="flex flex-col gap-2.5 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <input
                            value={keyword}
                            onChange={(e) => setKeyword(e.target.value)}
                            placeholder="Tìm theo tên, địa chỉ, quận, thành phố..."
                            className="h-8 w-full rounded-md border border-input bg-card pl-8 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/10"
                        />
                    </div>
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value as 'all' | RentalStatus)}
                        className="h-8 rounded-md border border-input bg-card px-2.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/10 sm:w-52"
                    >
                        <option value="all">Tất cả trạng thái</option>
                        {RENTAL_STATUS_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                </div>

                {isLoading ? (
                    <div className="rounded-lg border border-border bg-card p-6.5 text-center text-sm text-muted-foreground">
                        Đang tải danh sách...
                    </div>
                ) : loadError ? (
                    <div className="rounded-lg border border-border bg-card p-6.5 text-center text-sm">
                        <p className="font-medium text-red-800">Lỗi khi tải danh sách</p>
                        <p className="mt-1 text-muted-foreground">{loadError}</p>
                    </div>
                ) : filteredRentals.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-border bg-card p-6.5 text-center">
                        <p className="text-sm text-muted-foreground">
                            Chưa có nhà cho thuê nào. Thêm bất động sản đầu tiên để bắt đầu quản lý.
                        </p>
                        <button
                            type="button"
                            onClick={() => navigate('/rental-management/rentals/create')}
                            className={`mt-4 ${outlineBtn}`}
                        >
                            <Plus className="h-4 w-4" />
                            Thêm nhà cho thuê
                        </button>
                    </div>
                ) : (
                    <>
                        <div className="divide-y divide-border rounded-lg border border-border bg-card">
                            {paginatedRentals.map((item) => (
                                <article key={item.id} className="grid gap-4 p-4 sm:grid-cols-[160px_1fr]">
                                    <img
                                        src={item.images?.[0] ?? DEFAULT_THUMB}
                                        alt={item.title}
                                        crossOrigin="anonymous"
                                        className="aspect-[4/3] w-full rounded-md border border-border object-cover"
                                    />
                                    <div className="flex min-w-0 flex-col gap-1.5">
                                        <div className="flex flex-wrap items-center gap-2.5">
                                            <h2 className="text-base font-semibold text-foreground">{item.title}</h2>
                                            <span
                                                className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusClassName[item.status] ?? 'bg-muted text-muted-foreground'}`}
                                            >
                                                {getStatusLabel(item.status)}
                                            </span>
                                        </div>
                                        {item.location && (
                                            <p className="text-sm text-muted-foreground">
                                                {[item.location.address, item.location.district, item.location.city].filter(Boolean).join(', ')}
                                            </p>
                                        )}
                                        {item.description ? (
                                            <p className="line-clamp-2 text-sm text-muted-foreground">{item.description}</p>
                                        ) : null}
                                        <p className="text-xs tabular-nums text-muted-foreground">
                                            {item.imageCount ?? item.images?.length ?? 0} ảnh · Tạo lúc {formatDateTime(item.createdAt)}
                                        </p>
                                        <div className="mt-1 flex flex-wrap items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => navigate(`/rental-management/rentals/${item.id}`)}
                                                className={outlineBtn}
                                            >
                                                <FileText className="h-4 w-4" />
                                                Chi tiết
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => navigate(`/rental-management/rentals/${item.id}/room-posts`)}
                                                className={outlineBtn}
                                            >
                                                <LayoutGrid className="h-4 w-4" />
                                                Danh sách phòng
                                            </button>
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>

                        {/* Pagination Controls */}
                        {totalPages > 1 && (
                            <div className="flex flex-wrap items-center justify-between gap-2.5">
                                <p className="text-sm tabular-nums text-muted-foreground">
                                    Tổng cộng {filteredRentals.length} nhà trọ
                                </p>
                                <div className="flex flex-wrap items-center gap-2">
                                    <button
                                        onClick={handlePreviousPage}
                                        disabled={currentPage === 1}
                                        className={outlineBtn}
                                        type="button"
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                        Trước
                                    </button>
                                    <input
                                        type="number"
                                        min="1"
                                        max={totalPages}
                                        value={pageInput}
                                        onChange={(e) => handlePageInputChange(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') handleGoToPage();
                                        }}
                                        className="h-8 w-14 rounded-md border border-input bg-card px-2 text-center text-sm tabular-nums text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/10"
                                        placeholder="1"
                                    />
                                    <span className="text-sm tabular-nums text-muted-foreground">/ {totalPages}</span>
                                    <button onClick={handleGoToPage} className={outlineBtn} type="button">
                                        Đi
                                    </button>
                                    <button
                                        onClick={handleNextPage}
                                        disabled={currentPage === totalPages}
                                        className={outlineBtn}
                                        type="button"
                                    >
                                        Tiếp
                                        <ChevronRight className="h-4 w-4" />
                                    </button>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
        </section>
    );
}
