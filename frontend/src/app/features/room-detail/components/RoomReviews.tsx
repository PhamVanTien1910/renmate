import { useEffect, useState } from 'react';
import { Star, User, PenSquare } from 'lucide-react';
import { getRoomReviewsRequest, createFeedbackRequest } from '@/lib/api';
import { ReviewModal } from '@/app/features/booking-history/components/ReviewModal';
import type { ReviewData } from '@/app/features/booking-history/types';

interface Review {
    id: string;
    rating: number;
    cleanlinessRating?: number;
    locationRating?: number;
    valueRating?: number;
    landlordRating?: number;
    comment: string;
    createdAt: string;
    author: {
        id: string;
        name: string;
        avatar?: string;
    };
    landlordReply?: string;
    repliedAt?: string;
}

interface RoomReviewsProps {
    roomId: string;
    roomTitle?: string;
}

export function RoomReviews({ roomId, roomTitle }: RoomReviewsProps) {
    const [reviews, setReviews] = useState<Review[]>([]);
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({
        total: 0,
        averageRating: 0,
    });
    const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
    const [submittingReview, setSubmittingReview] = useState(false);
    const [feedbackMessage, setFeedbackMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    useEffect(() => {
        loadReviews();
    }, [roomId]);

    const loadReviews = async () => {
        try {
            setLoading(true);
            const result = await getRoomReviewsRequest(roomId, { page: 1, limit: 10 });
            setReviews(result.reviews || []);

            if (result.reviews && result.reviews.length > 0) {
                const avgRating = (result.reviews.reduce((sum, r) => sum + (r.rating || 0), 0)) / result.reviews.length;
                setStats({
                    total: result.total || result.reviews.length,
                    averageRating: Math.round(avgRating * 10) / 10,
                });
            } else {
                setStats({ total: 0, averageRating: 0 });
            }
        } catch (err) {
            console.error('Failed to load room reviews:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleOpenReviewModal = () => {
        setIsReviewModalOpen(true);
    };

    const handleReviewSubmit = async (data: ReviewData) => {
        try {
            setSubmittingReview(true);
            setFeedbackMessage(null);
            await createFeedbackRequest({
                roomId,
                rating: data.rating,
                comment: data.comment,
                cleanlinessRating: data.cleanlinessRating,
                locationRating: data.locationRating,
                valueRating: data.valueRating,
                landlordRating: data.landlordRating,
            });
            setIsReviewModalOpen(false);
            setFeedbackMessage({
                type: 'success',
                text: 'Gửi đánh giá thành công! Cảm ơn bạn đã đóng góp đánh giá cho phòng trọ này.',
            });
            setTimeout(() => setFeedbackMessage(null), 6000);
            await loadReviews();
        } catch (err) {
            setFeedbackMessage({
                type: 'error',
                text: err instanceof Error ? err.message : 'Gửi đánh giá thất bại',
            });
        } finally {
            setSubmittingReview(false);
        }
    };

    if (loading) {
        return (
            <div className="bg-card rounded-lg border border-border p-6.5">
                <div className="animate-pulse">
                    <div className="h-6 bg-muted rounded w-1/3 mb-4"></div>
                    <div className="h-20 bg-muted rounded"></div>
                </div>
            </div>
        );
    }

    if (!reviews || reviews.length === 0) {
        return (
            <div className="bg-card rounded-lg border border-border p-6.5">
                <h2 className="text-xl font-semibold mb-1.5">Chưa có đánh giá</h2>
                <p className="text-base text-muted-foreground mb-4">
                    Hãy là người đầu tiên trải nghiệm và gửi đánh giá cho phòng này.
                </p>
                {feedbackMessage && (
                    <div className={`mb-4 p-2.5 rounded-md text-sm ${
                        feedbackMessage.type === 'success'
                            ? 'bg-emerald-50 text-emerald-800'
                            : 'bg-red-50 text-red-800'
                    }`}>
                        {feedbackMessage.text}
                    </div>
                )}
                <button
                    type="button"
                    onClick={handleOpenReviewModal}
                    className="inline-flex items-center gap-2 h-8 px-3 rounded-md bg-primary hover:bg-primary-hover text-white font-medium text-sm transition-colors cursor-pointer"
                >
                    <PenSquare className="w-4 h-4" />
                    Viết đánh giá phòng này
                </button>

                <ReviewModal
                    isOpen={isReviewModalOpen}
                    onClose={() => setIsReviewModalOpen(false)}
                    onSubmit={handleReviewSubmit}
                    propertyName={roomTitle || 'Phòng trọ'}
                />
            </div>
        );
    }

    return (
        <div className="bg-card rounded-lg border border-border p-6.5">
            <div className="mb-6.5">
                {feedbackMessage && (
                    <div className={`mb-4 p-2.5 rounded-md text-sm ${
                        feedbackMessage.type === 'success'
                            ? 'bg-emerald-50 text-emerald-800'
                            : 'bg-red-50 text-red-800'
                    }`}>
                        {feedbackMessage.text}
                    </div>
                )}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
                    <div>
                        <h2 className="text-xl font-semibold">Đánh giá từ khách hàng</h2>
                    </div>
                    <button
                        type="button"
                        onClick={handleOpenReviewModal}
                        className="inline-flex items-center justify-center gap-2 h-8 px-3 rounded-md bg-primary hover:bg-primary-hover text-white font-medium text-sm transition-colors cursor-pointer self-start sm:self-auto"
                    >
                        <PenSquare className="w-4 h-4" />
                        Viết đánh giá
                    </button>
                </div>

                <div className="flex items-center gap-2.5">
                    <span className="text-2xl font-semibold tabular-nums text-foreground">
                        {stats.averageRating}
                    </span>
                    <div>
                            <div className="flex gap-0.5">
                                {[...Array(5)].map((_, i) => (
                                    <Star
                                        key={i}
                                        className={`w-4 h-4 ${i < Math.round(stats.averageRating)
                                            ? 'fill-amber-500 text-amber-500'
                                            : 'text-muted-foreground'
                                            }`}
                                    />
                                ))}
                            </div>
                            <p className="text-sm text-muted-foreground tabular-nums">
                                {stats.total} đánh giá
                            </p>
                    </div>
                </div>
            </div>

            <div className="space-y-6.5">
                {reviews.map((review) => (
                    <div key={review.id}>
                        {/* Author Info */}
                        <div className="flex items-start gap-2.5 mb-2.5">
                            {review.author.avatar ? (
                                <img
                                    src={review.author.avatar}
                                    alt={review.author.name}
                                    crossOrigin="anonymous"
                                    className="w-10 h-10 rounded-full object-cover flex-shrink-0"
                                />
                            ) : (
                                <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                                    <User className="w-4 h-4 text-muted-foreground" />
                                </div>
                            )}

                            <div className="flex-1">
                                <div className="flex items-center justify-between gap-2 mb-1">
                                    <p className="font-medium text-foreground">
                                        {review.author.name}
                                    </p>
                                    <span className="text-xs text-muted-foreground">
                                        {new Date(review.createdAt).toLocaleDateString('vi-VN')}
                                    </span>
                                </div>

                                {/* Rating Stars */}
                                <div className="flex gap-0.5">
                                    {[...Array(5)].map((_, i) => (
                                        <Star
                                            key={i}
                                            className={`w-4 h-4 ${i < (review.rating || 0)
                                                ? 'fill-amber-500 text-amber-500'
                                                : 'text-muted-foreground'
                                                }`}
                                        />
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Rating Breakdown */}
                        {(review.cleanlinessRating || review.locationRating || review.valueRating || review.landlordRating) && (
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-2.5 text-xs bg-muted p-2.5 rounded-md">
                                {review.cleanlinessRating && (
                                    <div>
                                        <p className="text-muted-foreground mb-1">Sạch sẽ</p>
                                        <div className="flex gap-0.5">
                                            {[...Array(5)].map((_, i) => (
                                                <div
                                                    key={i}
                                                    className={`w-1.5 h-1.5 rounded-full ${i < (review.cleanlinessRating || 0)
                                                        ? 'bg-primary'
                                                        : 'bg-input'
                                                        }`}
                                                />
                                            ))}
                                        </div>
                                    </div>
                                )}
                                {review.locationRating && (
                                    <div>
                                        <p className="text-muted-foreground mb-1">Vị trí</p>
                                        <div className="flex gap-0.5">
                                            {[...Array(5)].map((_, i) => (
                                                <div
                                                    key={i}
                                                    className={`w-1.5 h-1.5 rounded-full ${i < (review.locationRating || 0)
                                                        ? 'bg-primary'
                                                        : 'bg-input'
                                                        }`}
                                                />
                                            ))}
                                        </div>
                                    </div>
                                )}
                                {review.valueRating && (
                                    <div>
                                        <p className="text-muted-foreground mb-1">Giá trị</p>
                                        <div className="flex gap-0.5">
                                            {[...Array(5)].map((_, i) => (
                                                <div
                                                    key={i}
                                                    className={`w-1.5 h-1.5 rounded-full ${i < (review.valueRating || 0)
                                                        ? 'bg-primary'
                                                        : 'bg-input'
                                                        }`}
                                                />
                                            ))}
                                        </div>
                                    </div>
                                )}
                                {review.landlordRating && (
                                    <div>
                                        <p className="text-muted-foreground mb-1">Chủ nhà</p>
                                        <div className="flex gap-0.5">
                                            {[...Array(5)].map((_, i) => (
                                                <div
                                                    key={i}
                                                    className={`w-1.5 h-1.5 rounded-full ${i < (review.landlordRating || 0)
                                                        ? 'bg-primary'
                                                        : 'bg-input'
                                                        }`}
                                                />
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Comment */}
                        <p className="text-base text-foreground">
                            {review.comment}
                        </p>

                        {/* Landlord Reply */}
                        {review.landlordReply && (
                            <div className="bg-muted rounded-md p-4 mt-2.5">
                                <p className="text-sm font-medium text-foreground mb-1">
                                    Phản hồi từ chủ nhà
                                </p>
                                <p className="text-sm text-foreground">
                                    {review.landlordReply}
                                </p>
                                {review.repliedAt && (
                                    <p className="text-xs text-muted-foreground mt-2">
                                        {new Date(review.repliedAt).toLocaleDateString('vi-VN')}
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                ))}
            </div>

            <ReviewModal
                isOpen={isReviewModalOpen}
                onClose={() => setIsReviewModalOpen(false)}
                onSubmit={handleReviewSubmit}
                propertyName={roomTitle || 'Phòng trọ'}
            />
        </div>
    );
}
