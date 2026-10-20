import { useEffect, useState } from 'react';
import { Star, User, MessageCircle, PenSquare } from 'lucide-react';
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
            <div className="bg-white rounded-xl border border-border p-6">
                <div className="animate-pulse">
                    <div className="h-6 bg-muted rounded w-1/3 mb-4"></div>
                    <div className="h-20 bg-muted rounded"></div>
                </div>
            </div>
        );
    }

    if (!reviews || reviews.length === 0) {
        return (
            <div className="bg-white rounded-xl border border-border p-6 text-center">
                <MessageCircle className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-50" />
                <h3 className="font-nunito text-lg font-semibold mb-2">Chưa có đánh giá</h3>
                <p className="text-sm text-muted-foreground mb-4">
                    Hãy là người đầu tiên trải nghiệm và gửi đánh giá cho phòng này.
                </p>
                {feedbackMessage && (
                    <div className={`mb-4 p-3 rounded-xl border text-sm max-w-md mx-auto ${
                        feedbackMessage.type === 'success'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-rose-50 text-rose-800 border-rose-200'
                    }`}>
                        {feedbackMessage.text}
                    </div>
                )}
                <button
                    type="button"
                    onClick={handleOpenReviewModal}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#7A5197] hover:bg-[#633E7D] text-white font-semibold text-sm shadow-sm transition-all cursor-pointer"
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
        <div className="bg-white rounded-xl border border-border p-6">
            {/* Header */}
            <div className="mb-8">
                {feedbackMessage && (
                    <div className={`mb-4 p-3 rounded-xl border text-sm ${
                        feedbackMessage.type === 'success'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-rose-50 text-rose-800 border-rose-200'
                    }`}>
                        {feedbackMessage.text}
                    </div>
                )}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
                    <div>
                        <h3 className="font-nunito text-lg font-bold">Đánh giá từ khách hàng</h3>
                        <p className="text-xs text-muted-foreground mt-0.5">Nhận xét thực tế từ người thuê</p>
                    </div>
                    <button
                        type="button"
                        onClick={handleOpenReviewModal}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#7A5197] hover:bg-[#633E7D] text-white font-semibold text-sm shadow-xs transition-all cursor-pointer self-start sm:self-auto"
                    >
                        <PenSquare className="w-4 h-4" />
                        Viết đánh giá
                    </button>
                </div>

                <div className="flex items-start gap-8">
                    {/* Rating Summary */}
                    <div className="flex items-center gap-4">
                        <div className="text-center">
                            <div className="text-4xl font-bold text-primary mb-2">
                                {stats.averageRating}
                            </div>
                            <div className="flex gap-1 justify-center mb-2">
                                {[...Array(5)].map((_, i) => (
                                    <Star
                                        key={i}
                                        className={`w-4 h-4 ${i < Math.round(stats.averageRating)
                                            ? 'fill-primary text-primary'
                                            : 'text-muted-foreground'
                                            }`}
                                    />
                                ))}
                            </div>
                            <p className="text-sm text-muted-foreground">
                                ({stats.total} đánh giá)
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="space-y-6 divide-y">
                {reviews.map((review) => (
                    <div key={review.id} className="pt-6 first:pt-0">
                        {/* Author Info */}
                        <div className="flex items-start gap-4 mb-4">
                            {review.author.avatar ? (
                                <img
                                    src={review.author.avatar}
                                    alt={review.author.name}
                                    crossOrigin="anonymous"
                                    className="w-10 h-10 rounded-full object-cover flex-shrink-0"
                                />
                            ) : (
                                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                                    <User className="w-5 h-5 text-primary" />
                                </div>
                            )}

                            <div className="flex-1">
                                <div className="flex items-center justify-between gap-2 mb-2">
                                    <p className="font-medium text-foreground">
                                        {review.author.name}
                                    </p>
                                    <span className="text-xs text-muted-foreground">
                                        {new Date(review.createdAt).toLocaleDateString('vi-VN')}
                                    </span>
                                </div>

                                {/* Rating Stars */}
                                <div className="flex gap-1 mb-3">
                                    {[...Array(5)].map((_, i) => (
                                        <Star
                                            key={i}
                                            className={`w-4 h-4 ${i < (review.rating || 0)
                                                ? 'fill-primary text-primary'
                                                : 'text-muted-foreground'
                                                }`}
                                        />
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Rating Breakdown */}
                        {(review.cleanlinessRating || review.locationRating || review.valueRating || review.landlordRating) && (
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4 text-xs bg-muted/50 p-3 rounded-lg">
                                {review.cleanlinessRating && (
                                    <div>
                                        <p className="text-muted-foreground mb-1">Sạch sẽ</p>
                                        <div className="flex gap-0.5">
                                            {[...Array(5)].map((_, i) => (
                                                <div
                                                    key={i}
                                                    className={`w-1.5 h-1.5 rounded-full ${i < (review.cleanlinessRating || 0)
                                                        ? 'bg-primary'
                                                        : 'bg-muted-foreground'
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
                                                        : 'bg-muted-foreground'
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
                                                        : 'bg-muted-foreground'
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
                                                        : 'bg-muted-foreground'
                                                        }`}
                                                />
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Comment */}
                        <p className="text-foreground leading-relaxed mb-4">
                            {review.comment}
                        </p>

                        {/* Landlord Reply */}
                        {review.landlordReply && (
                            <div className="bg-accent/5 border border-accent/20 rounded-lg p-4 mt-4">
                                <p className="text-sm font-medium text-accent mb-2">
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
