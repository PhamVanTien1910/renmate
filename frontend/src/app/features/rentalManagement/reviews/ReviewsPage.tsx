import { useState, useEffect } from 'react';
import { Star, MessageCircle, Send, Loader2, Search } from 'lucide-react';
import { ImageWithFallback } from '@/app/components/ImageWithFallback';
import { authFetch } from '@/lib/api';
import { Select } from '@/app/components/Select';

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

const AVATAR_PLACEHOLDER = '/avatar-facebook-mac-dinh.jpg';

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

function StarRating({ rating }: { rating: number | null }) {
    if (!rating) return null;
    return (
        <div className="flex items-center gap-0.5">
            {Array.from({ length: 5 }).map((_, i) => (
                <Star
                    key={i}
                    size={14}
                    className={i < rating ? 'fill-amber-400 text-amber-400' : 'text-input'}
                />
            ))}
            <span className="ml-1 text-sm font-medium tabular-nums text-foreground">{rating.toFixed(1)}</span>
        </div>
    );
}

const REVIEW_STATUS: Record<string, { label: string; className: string }> = {
    APPROVED: { label: 'Đã duyệt', className: 'bg-emerald-50 text-emerald-800' },
    PENDING: { label: 'Chờ duyệt', className: 'bg-amber-50 text-amber-800' },
};

function ReviewCard({ review, onReplyClick }: { review: Review; onReplyClick: (review: Review) => void }) {
    const statusInfo = REVIEW_STATUS[review.status] ?? { label: 'Bị từ chối', className: 'bg-red-50 text-red-800' };
    return (
        <div className="rounded-lg border border-border bg-card p-4">
            {/* Header */}
            <div className="mb-2.5 flex items-start justify-between gap-2.5">
                <div className="flex items-center gap-2.5">
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-muted">
                        <ImageWithFallback
                            src={review.reviewer.avatarUrl || AVATAR_PLACEHOLDER}
                            alt={review.reviewer.fullName}
                            className="h-full w-full object-cover"
                        />
                    </div>
                    <div>
                        <h4 className="text-sm font-medium text-foreground">{review.reviewer.fullName}</h4>
                        <p className="text-xs text-muted-foreground">
                            {review.room ? `${review.room.room_name} · ` : ''}
                            {formatDate(review.createdAt)}
                        </p>
                    </div>
                </div>
                <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${statusInfo.className}`}>
                    {statusInfo.label}
                </span>
            </div>

            {/* Ratings */}
            <div className="mb-2.5 grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-5">
                <div>
                    <p className="text-xs text-muted-foreground">Tổng thể</p>
                    <StarRating rating={review.ratingOverall} />
                </div>
                {review.cleanlinessRating && (
                    <div>
                        <p className="text-xs text-muted-foreground">Sạch sẽ</p>
                        <StarRating rating={review.cleanlinessRating} />
                    </div>
                )}
                {review.locationRating && (
                    <div>
                        <p className="text-xs text-muted-foreground">Vị trí</p>
                        <StarRating rating={review.locationRating} />
                    </div>
                )}
                {review.valueRating && (
                    <div>
                        <p className="text-xs text-muted-foreground">Giá trị</p>
                        <StarRating rating={review.valueRating} />
                    </div>
                )}
                {review.landlordRating && (
                    <div>
                        <p className="text-xs text-muted-foreground">Chủ nhà</p>
                        <StarRating rating={review.landlordRating} />
                    </div>
                )}
            </div>

            {/* Comment */}
            <p className="text-sm text-foreground">{review.comment}</p>

            {/* Landlord Reply */}
            {review.landlordReply ? (
                <div className="mt-2.5 rounded-md bg-muted p-2.5">
                    <p className="text-xs font-medium text-muted-foreground">Phản hồi từ chủ nhà · {formatDate(review.repliedAt || '')}</p>
                    <p className="mt-0.5 text-sm text-foreground">{review.landlordReply}</p>
                </div>
            ) : (
                <button
                    onClick={() => onReplyClick(review)}
                    className="mt-2.5 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:text-primary-hover"
                >
                    <MessageCircle size={16} /> Phản hồi
                </button>
            )}
        </div>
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
            <div className="max-h-[80vh] w-full max-w-md overflow-y-auto rounded-lg border border-border bg-card shadow-xl">
                <div className="p-5">
                    <h3 className="mb-4 text-lg font-semibold">Phản hồi đánh giá</h3>

                    <div className="mb-4 max-h-40 overflow-y-auto rounded-md bg-muted p-2.5">
                        <p className="text-sm text-foreground">{review.comment}</p>
                        <p className="mt-1 text-xs text-muted-foreground">{review.reviewer.fullName}</p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-foreground">
                                Phản hồi của bạn
                            </label>
                            <textarea
                                value={content}
                                onChange={(e) => setContent(e.target.value)}
                                placeholder="Cảm ơn bạn đã đánh giá..."
                                className="w-full resize-none rounded-md border border-input px-2.5 py-1.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                                rows={4}
                                disabled={isLoading}
                            />
                        </div>

                        <div className="flex gap-2 justify-end">
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={isLoading}
                                className="inline-flex h-8 items-center rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-60"
                            >
                                Hủy
                            </button>
                            <button
                                type="submit"
                                disabled={isLoading || !content.trim()}
                                className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-60"
                            >
                                {isLoading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                                Gửi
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
    const [status, setStatus] = useState('APPROVED');
    const [search, setSearch] = useState('');
    const [replyingTo, setReplyingTo] = useState<Review | null>(null);
    const [replyLoading, setReplyLoading] = useState(false);

    const fetchReviews = async () => {
        try {
            setLoading(true);
            const params = new URLSearchParams({
                page: String(page),
                limit: String(limit),
                status,
                sortBy,
            });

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
            }
        } catch (err) {
            console.error('Error replying:', err);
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

    const selectClass =
        'h-8 w-full rounded-md border border-input bg-card px-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10';
    const pagerBtn =
        'inline-flex h-8 items-center rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60';

    return (
        <div className="space-y-6.5">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-semibold text-foreground">Đánh giá phòng</h1>
                <p className="mt-1 text-sm text-muted-foreground">Quản lý đánh giá từ khách thuê về phòng trọ của bạn</p>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-border bg-border">
                {[
                    { label: 'Tổng số đánh giá', value: total },
                    { label: 'Đã duyệt', value: reviews.filter((r) => r.status === 'APPROVED').length },
                    { label: 'Chờ duyệt', value: reviews.filter((r) => r.status === 'PENDING').length },
                ].map((item) => (
                    <div key={item.label} className="bg-card p-4">
                        <p className="text-sm text-muted-foreground">{item.label}</p>
                        <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">{item.value}</p>
                    </div>
                ))}
            </div>

            <div className="space-y-4">
            {/* Filters */}
            <div className="flex flex-wrap items-end gap-2.5">
                <div className="relative min-w-48 flex-1">
                    <Search size={16} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Tìm tên khách, phòng, nội dung..."
                        aria-label="Tìm kiếm"
                        className={`${selectClass} pl-8`}
                    />
                </div>
                <label className="min-w-40 text-sm text-muted-foreground">
                    <span className="sr-only">Trạng thái</span>
                    <Select value={status} onChange={(e) => setStatus(e.target.value)} size="sm" className="w-full">
                        <option value="APPROVED">Đã duyệt</option>
                        <option value="PENDING">Chờ duyệt</option>
                        <option value="REJECTED">Bị từ chối</option>
                        <option value="HIDDEN">Ẩn</option>
                    </Select>
                </label>
                <label className="min-w-40 text-sm text-muted-foreground">
                    <span className="sr-only">Sắp xếp</span>
                    <Select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as 'recent' | 'rating')}
                        size="sm" className="w-full"
                    >
                        <option value="recent">Mới nhất</option>
                        <option value="rating">Đánh giá cao nhất</option>
                    </Select>
                </label>
            </div>

            {/* Reviews List */}
            <div>
                {loading ? (
                    <div className="flex items-center justify-center py-10.5">
                        <Loader2 className="animate-spin text-muted-foreground" size={20} />
                    </div>
                ) : filteredReviews.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-border bg-card p-6.5 text-center text-sm text-muted-foreground">
                        Chưa có đánh giá nào. Đánh giá từ khách thuê sẽ hiển thị ở đây.
                    </div>
                ) : (
                    <>
                        <div className="space-y-2.5">
                            {filteredReviews.map((review) => (
                                <ReviewCard
                                    key={review.id}
                                    review={review}
                                    onReplyClick={() => setReplyingTo(review)}
                                />
                            ))}
                        </div>

                        {/* Pagination */}
                        {hasMore || page > 1 ? (
                            <div className="flex items-center justify-between pt-4">
                                <p className="text-sm tabular-nums text-muted-foreground">
                                    Hiển thị {(page - 1) * limit + 1} - {Math.min(page * limit, total)} từ {total}
                                </p>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => setPage(Math.max(1, page - 1))}
                                        disabled={page === 1}
                                        className={pagerBtn}
                                    >
                                        Trước
                                    </button>
                                    <button
                                        onClick={() => setPage(page + 1)}
                                        disabled={!hasMore}
                                        className={pagerBtn}
                                    >
                                        Tiếp
                                    </button>
                                </div>
                            </div>
                        ) : null}
                    </>
                )}
            </div>

            </div>

            {/* Reply Modal */}
            <ReplyModal
                review={replyingTo}
                onClose={() => setReplyingTo(null)}
                onSubmit={handleReply}
                isLoading={replyLoading}
            />
        </div>
    );
}
