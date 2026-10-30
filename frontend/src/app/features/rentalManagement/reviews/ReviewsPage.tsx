import { useState, useEffect } from 'react';
import {
    Star,
    MessageCircle,
    MessageSquare,
    Send,
    Loader2,
    Search,
    Building2,
    Check,
    Clock,
    MoreHorizontal,
    ArrowUpDown,
    FileDown,
    Quote,
} from 'lucide-react';
import { authFetch } from '@/lib/api';
import { Select } from '@/app/components/Select';
import { showToast } from '@/app/components/Toast';

interface Review {
    id: string;
    ratingOverall: number;
    cleanlinessRating: number | null;
    locationRating: number | null;
    valueRating: number | null;
    landlordRating: number | null;
    comment: string;
    reviewer: {
        id: string;
        fullName: string;
        avatarUrl: string | null;
    };
    room?: {
        id: string;
        room_name: string;
    };
    status: string;
    createdAt: string;
    landlordReply?: string | null;
    repliedAt?: string | null;
}

interface ReviewsResponse {
    success: boolean;
    data: {
        reviews: Review[];
        total: number;
        page: number;
        limit: number;
        hasMore: boolean;
    };
}

function getInitials(name?: string): string {
    if (!name || !name.trim()) return 'U';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatDate(iso: string) {
    try {
        const d = new Date(iso);
        const now = new Date();
        const diffMs = now.getTime() - d.getTime();
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

        if (diffDays === 0) return 'Hôm nay';
        if (diffDays === 1) return 'Hôm qua';
        if (diffDays < 7) return `${diffDays} ngày trước`;
        if (diffDays < 30) return `${Math.floor(diffDays / 7)} tuần trước`;
        return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
    } catch {
        return '';
    }
}

function ReviewCard({ review, onReplyClick }: { review: Review; onReplyClick: (review: Review) => void }) {
    const isApproved = review.status === 'APPROVED';

    return (
        <article className="rounded-2xl border border-slate-100 bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.03)] space-y-3.5 transition-shadow hover:shadow-xs">
            {/* Header: Avatar, Name, Room, Status & Actions */}
            <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                    {review.reviewer.avatarUrl ? (
                        <img
                            src={review.reviewer.avatarUrl}
                            alt={review.reviewer.fullName}
                            crossOrigin="anonymous"
                            className="h-11 w-11 shrink-0 rounded-full object-cover shadow-2xs"
                        />
                    ) : (
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-50 text-primary font-bold text-sm shadow-2xs">
                            {getInitials(review.reviewer.fullName)}
                        </div>
                    )}
                    <div className="min-w-0">
                        <h3 className="text-sm font-bold text-slate-900 truncate">
                            {review.reviewer.fullName}
                        </h3>
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500 truncate">
                            <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            <span>
                                {review.room?.room_name || 'Phòng trọ'} • {formatDate(review.createdAt)}
                            </span>
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    {isApproved ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-600 border border-emerald-200/80">
                            <Check className="h-3.5 w-3.5" />
                            <span>Đã duyệt</span>
                        </span>
                    ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-600 border border-amber-200/80">
                            <Clock className="h-3.5 w-3.5" />
                            <span>Chờ duyệt</span>
                        </span>
                    )}

                    <button
                        type="button"
                        aria-label="Tùy chọn"
                        className="p-1 rounded-lg border border-slate-200 text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-colors"
                    >
                        <MoreHorizontal className="h-4 w-4" />
                    </button>
                </div>
            </div>

            {/* Ratings 5 columns */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5 pt-1 border-t border-slate-50">
                <div>
                    <p className="text-xs text-slate-500 mb-1">Tổng thể</p>
                    <div className="flex items-center gap-2">
                        <span className="text-xl font-bold text-slate-900 tabular-nums leading-none">
                            {review.ratingOverall.toFixed(1)}
                        </span>
                        <div className="flex items-center gap-0.5">
                            {Array.from({ length: 5 }).map((_, i) => (
                                <Star
                                    key={i}
                                    className={`w-3.5 h-3.5 ${
                                        i < Math.round(review.ratingOverall)
                                            ? 'fill-amber-400 text-amber-400'
                                            : 'fill-slate-200 text-slate-200'
                                    }`}
                                />
                            ))}
                        </div>
                    </div>
                </div>

                <div>
                    <p className="text-xs text-slate-500 mb-1">Sạch sẽ</p>
                    <div className="flex items-center gap-1.5">
                        <div className="flex items-center gap-0.5">
                            {Array.from({ length: 5 }).map((_, i) => (
                                <Star
                                    key={i}
                                    className={`w-3.5 h-3.5 ${
                                        i < Math.round(review.cleanlinessRating ?? 5)
                                            ? 'fill-amber-400 text-amber-400'
                                            : 'fill-slate-200 text-slate-200'
                                    }`}
                                />
                            ))}
                        </div>
                        <span className="text-xs font-bold text-slate-900 tabular-nums">
                            {(review.cleanlinessRating ?? 5).toFixed(1)}
                        </span>
                    </div>
                </div>

                <div>
                    <p className="text-xs text-slate-500 mb-1">Vị trí</p>
                    <div className="flex items-center gap-1.5">
                        <div className="flex items-center gap-0.5">
                            {Array.from({ length: 5 }).map((_, i) => (
                                <Star
                                    key={i}
                                    className={`w-3.5 h-3.5 ${
                                        i < Math.round(review.locationRating ?? 5)
                                            ? 'fill-amber-400 text-amber-400'
                                            : 'fill-slate-200 text-slate-200'
                                    }`}
                                />
                            ))}
                        </div>
                        <span className="text-xs font-bold text-slate-900 tabular-nums">
                            {(review.locationRating ?? 5).toFixed(1)}
                        </span>
                    </div>
                </div>

                <div>
                    <p className="text-xs text-slate-500 mb-1">Giá trị</p>
                    <div className="flex items-center gap-1.5">
                        <div className="flex items-center gap-0.5">
                            {Array.from({ length: 5 }).map((_, i) => (
                                <Star
                                    key={i}
                                    className={`w-3.5 h-3.5 ${
                                        i < Math.round(review.valueRating ?? 5)
                                            ? 'fill-amber-400 text-amber-400'
                                            : 'fill-slate-200 text-slate-200'
                                    }`}
                                />
                            ))}
                        </div>
                        <span className="text-xs font-bold text-slate-900 tabular-nums">
                            {(review.valueRating ?? 5).toFixed(1)}
                        </span>
                    </div>
                </div>

                <div>
                    <p className="text-xs text-slate-500 mb-1">Chủ nhà</p>
                    <div className="flex items-center gap-1.5">
                        <div className="flex items-center gap-0.5">
                            {Array.from({ length: 5 }).map((_, i) => (
                                <Star
                                    key={i}
                                    className={`w-3.5 h-3.5 ${
                                        i < Math.round(review.landlordRating ?? 5)
                                            ? 'fill-amber-400 text-amber-400'
                                            : 'fill-slate-200 text-slate-200'
                                    }`}
                                />
                            ))}
                        </div>
                        <span className="text-xs font-bold text-slate-900 tabular-nums">
                            {(review.landlordRating ?? 5).toFixed(1)}
                        </span>
                    </div>
                </div>
            </div>

            {/* Comment with Quote */}
            <div className="flex items-start gap-2.5 pt-1">
                <Quote className="h-5 w-5 text-blue-200 fill-blue-100 shrink-0 mt-0.5" />
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-normal">
                    {review.comment}
                </p>
            </div>

            {/* Landlord Reply / Action */}
            <div className="pt-1">
                {review.landlordReply ? (
                    <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100 text-xs">
                        <p className="font-semibold text-slate-700">
                            Phản hồi từ chủ nhà • {formatDate(review.repliedAt || '')}
                        </p>
                        <p className="mt-1 text-slate-600 leading-relaxed">{review.landlordReply}</p>
                    </div>
                ) : (
                    <button
                        type="button"
                        onClick={() => onReplyClick(review)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-primary/20 bg-primary-soft text-primary hover:bg-primary/15 px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
                    >
                        <MessageCircle className="h-3.5 w-3.5 text-primary" />
                        <span>Phản hồi đánh giá</span>
                    </button>
                )}
            </div>
        </article>
    );
}

function ReplyModal({
    review,
    onClose,
    onSubmit,
    isLoading,
}: {
    review: Review | null;
    onClose: () => void;
    onSubmit: (content: string) => Promise<void>;
    isLoading: boolean;
}) {
    const [content, setContent] = useState('');

    if (!review) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!content.trim()) return;
        await onSubmit(content);
        setContent('');
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
            <div className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-100 bg-white shadow-xl">
                <div className="p-5">
                    <h3 className="mb-3 text-base font-bold text-slate-900">Phản hồi đánh giá</h3>

                    <div className="mb-4 max-h-40 overflow-y-auto rounded-xl bg-slate-50 p-3 border border-slate-100 text-xs text-slate-700">
                        <p className="leading-relaxed">{review.comment}</p>
                        <p className="mt-1.5 font-semibold text-slate-500">— {review.reviewer.fullName}</p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-3.5">
                        <div>
                            <label className="mb-1 block text-xs font-medium text-slate-700">
                                Nội dung phản hồi
                            </label>
                            <textarea
                                value={content}
                                onChange={(e) => setContent(e.target.value)}
                                placeholder="Cảm ơn bạn đã đánh giá và ủng hộ phòng trọ..."
                                className="w-full resize-none rounded-xl border border-slate-200 p-2.5 text-xs outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                                rows={4}
                                disabled={isLoading}
                            />
                        </div>

                        <div className="flex gap-2 justify-end pt-1">
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={isLoading}
                                className="inline-flex h-8.5 items-center rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
                            >
                                Hủy
                            </button>
                            <button
                                type="submit"
                                disabled={isLoading || !content.trim()}
                                className="inline-flex h-8.5 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-60 cursor-pointer shadow-xs"
                            >
                                {isLoading ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                                Gửi phản hồi
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}

export function ReviewsPage() {
    const [reviews, setReviews] = useState<Review[]>([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const limit = 10;
    const [total, setTotal] = useState(0);
    const [hasMore, setHasMore] = useState(false);
    const [sortBy, setSortBy] = useState<'recent' | 'rating'>('recent');
    const [status, setStatus] = useState('all');
    const [search, setSearch] = useState('');
    const [replyingTo, setReplyingTo] = useState<Review | null>(null);
    const [replyLoading, setReplyLoading] = useState(false);

    const fetchReviews = async () => {
        try {
            setLoading(true);
            const params = new URLSearchParams({
                page: String(page),
                limit: String(limit),
                sortBy,
            });
            if (status !== 'all') {
                params.set('status', status);
            }

            const response = await authFetch(`/feedback/landlord/reviews?${params}`);
            if (!response.ok) throw new Error('Failed to fetch reviews');

            const data: ReviewsResponse = await response.json();
            if (data.success) {
                setReviews(data.data.reviews);
                setTotal(data.data.total);
                setHasMore(data.data.hasMore);
            }
        } catch (err) {
            console.error('Error fetching reviews:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        setPage(1);
    }, [status, sortBy]);

    useEffect(() => {
        fetchReviews();
    }, [page, limit, status, sortBy]);

    const handleReply = async (content: string) => {
        if (!replyingTo) return;

        try {
            setReplyLoading(true);
            const response = await authFetch(`/feedback/${replyingTo.id}/reply`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ content }),
            });

            if (!response.ok) throw new Error('Failed to reply');

            const result = await response.json();
            if (result.success) {
                setReviews(
                    reviews.map((r) =>
                        r.id === replyingTo.id
                            ? { ...r, landlordReply: content, repliedAt: new Date().toISOString() }
                            : r
                    )
                );
                setReplyingTo(null);
                showToast('Gửi phản hồi đánh giá thành công!', 'success');
            }
        } catch (err) {
            console.error('Error replying:', err);
            showToast('Không thể gửi phản hồi. Vui lòng thử lại!', 'error');
        } finally {
            setReplyLoading(false);
        }
    };

    const filteredReviews = reviews.filter(
        (r) =>
            r.reviewer.fullName.toLowerCase().includes(search.toLowerCase()) ||
            r.comment.toLowerCase().includes(search.toLowerCase()) ||
            (r.room && r.room.room_name.toLowerCase().includes(search.toLowerCase()))
    );

    const approvedCount = reviews.filter((r) => r.status === 'APPROVED').length;
    const pendingCount = reviews.filter((r) => r.status === 'PENDING').length;

    const handleExport = () => {
        showToast('Đang xuất báo cáo đánh giá...', 'info');
    };

    return (
        <section className="w-full space-y-5">
            {/* Header */}
            <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">Đánh giá phòng</h1>
                    <p className="mt-1 text-xs text-slate-500">
                        Quản lý đánh giá từ khách thuê về phòng trọ của bạn
                    </p>
                </div>
                <button
                    type="button"
                    onClick={handleExport}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-primary shadow-2xs transition-colors hover:bg-slate-50 cursor-pointer"
                >
                    <FileDown className="h-4 w-4 text-primary" />
                    Xuất báo cáo
                </button>
            </header>

            {/* Top 3 KPI Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {/* 1. Tổng số đánh giá */}
                <div className="flex items-center gap-3.5 rounded-2xl border border-slate-100 bg-white p-4.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-primary">
                        <MessageSquare className="h-6 w-6" />
                    </div>
                    <div>
                        <p className="text-xs font-normal text-slate-500">Tổng số đánh giá</p>
                        <p className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                            {total}
                        </p>
                    </div>
                </div>

                {/* 2. Đã duyệt */}
                <div className="flex items-center gap-3.5 rounded-2xl border border-slate-100 bg-white p-4.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                        <Check className="h-6 w-6" />
                    </div>
                    <div>
                        <p className="text-xs font-normal text-slate-500">Đã duyệt</p>
                        <p className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                            {approvedCount}
                        </p>
                    </div>
                </div>

                {/* 3. Chờ duyệt */}
                <div className="flex items-center gap-3.5 rounded-2xl border border-slate-100 bg-white p-4.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                        <Clock className="h-6 w-6" />
                    </div>
                    <div>
                        <p className="text-xs font-normal text-slate-500">Chờ duyệt</p>
                        <p className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                            {pendingCount}
                        </p>
                    </div>
                </div>
            </div>

            {/* Filter Toolbar */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Tìm tên khách, phòng, nội dung..."
                        aria-label="Tìm kiếm"
                        className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/10 shadow-2xs"
                    />
                </div>
                <div className="flex items-center gap-2.5">
                    <Select
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                        size="md"
                        textSize="xs"
                        className="w-40"
                    >
                        <option value="all">Tất cả trạng thái</option>
                        <option value="APPROVED">Đã duyệt</option>
                        <option value="PENDING">Chờ duyệt</option>
                        <option value="REJECTED">Bị từ chối</option>
                    </Select>

                    <Select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as 'recent' | 'rating')}
                        size="md"
                        textSize="xs"
                        className="w-36"
                        prefix={<ArrowUpDown className="h-3.5 w-3.5 text-slate-500" />}
                    >
                        <option value="recent">Mới nhất</option>
                        <option value="rating">Đánh giá cao nhất</option>
                    </Select>
                </div>
            </div>

            {/* Reviews List */}
            {loading ? (
                <div className="rounded-2xl border border-slate-100 bg-white p-10 text-center text-xs text-slate-500 shadow-2xs">
                    <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin text-primary" />
                    Đang tải danh sách đánh giá...
                </div>
            ) : filteredReviews.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center text-xs text-slate-500">
                    Chưa có đánh giá nào phù hợp với bộ lọc.
                </div>
            ) : (
                <div className="space-y-4">
                    {filteredReviews.map((review) => (
                        <ReviewCard
                            key={review.id}
                            review={review}
                            onReplyClick={() => setReplyingTo(review)}
                        />
                    ))}

                    {/* Pagination */}
                    {(hasMore || page > 1) && (
                        <div className="flex items-center justify-between pt-3">
                            <p className="text-xs text-slate-500">
                                Hiển thị {(page - 1) * limit + 1} - {Math.min(page * limit, total)} từ {total} đánh giá
                            </p>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => setPage(Math.max(1, page - 1))}
                                    disabled={page === 1}
                                    className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed shadow-2xs"
                                >
                                    Trước
                                </button>
                                <button
                                    onClick={() => setPage(page + 1)}
                                    disabled={!hasMore}
                                    className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed shadow-2xs"
                                >
                                    Tiếp
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Reply Modal */}
            <ReplyModal
                review={replyingTo}
                onClose={() => setReplyingTo(null)}
                onSubmit={handleReply}
                isLoading={replyLoading}
            />
        </section>
    );
}
