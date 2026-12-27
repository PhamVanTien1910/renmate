import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Star, PenSquare, X, MessageSquare, ChevronDown, ChevronUp, Quote } from 'lucide-react';
import { getRoomReviewsRequest, createFeedbackRequest } from '@/lib/api';
import { ReviewModal } from '@/app/features/booking-history/components/ReviewModal';
import type { ReviewData } from '@/app/features/booking-history/types';
import { useAuth } from '@/app/context/useAuth';
import { useNavigate } from 'react-router-dom';
import { T } from '@/app/components/T';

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
    onStatsChange?: (stats: { total: number; averageRating: number }) => void;
}

export function RoomReviews({ roomId, roomTitle, onStatsChange }: RoomReviewsProps) {
    const { t, i18n } = useTranslation();
    const { user } = useAuth();
    const navigate = useNavigate();
    const [reviews, setReviews] = useState<Review[]>([]);
    const [, setLoading] = useState(true);
    const [stats, setStats] = useState({
        total: 0,
        averageRating: 0,
    });
    const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
    const [isAllReviewsModalOpen, setIsAllReviewsModalOpen] = useState(false);
    const [isExpanded, setIsExpanded] = useState(false);
    const [submittingReview, setSubmittingReview] = useState(false);
    const [feedbackMessage, setFeedbackMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    useEffect(() => {
        loadReviews();
    }, [roomId]);

    const loadReviews = async () => {
        try {
            setLoading(true);
            const result = await getRoomReviewsRequest(roomId, { page: 1, limit: 50 });
            const list = result.reviews || [];
            setReviews(list);

            if (list.length > 0) {
                const avgRating = list.reduce((sum, r) => sum + (r.rating || 0), 0) / list.length;
                const newStats = {
                    total: result.total || list.length,
                    averageRating: Math.round(avgRating * 10) / 10,
                };
                setStats(newStats);
                onStatsChange?.(newStats);
            } else {
                const newStats = { total: 0, averageRating: 0 };
                setStats(newStats);
                onStatsChange?.(newStats);
            }
        } catch (err) {
            console.error('Failed to load room reviews:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleOpenReviewModal = () => {
        if (!user) {
            navigate('/login');
            return;
        }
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
                text: t('pub.reviews.submitSuccess'),
            });
            setTimeout(() => setFeedbackMessage(null), 6000);
            await loadReviews();
        } catch (err) {
            setFeedbackMessage({
                type: 'error',
                text: err instanceof Error ? err.message : t('pub.reviews.submitError'),
            });
        } finally {
            setSubmittingReview(false);
        }
    };

    const getInitials = (name?: string) => {
        if (!name) return 'U';
        const parts = name.trim().split(/\s+/);
        if (parts.length >= 2) {
            return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
        }
        return name.slice(0, 2).toUpperCase();
    };

    const formatDate = (dateString?: string) => {
        if (!dateString) return t('pub.reviews.recently');
        try {
            const date = new Date(dateString);
            const locale = i18n.language?.toLowerCase().startsWith('en') ? 'en-US' : 'vi-VN';
            return date.toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric' });
        } catch {
            return t('pub.reviews.recently');
        }
    };

    // Calculate star distribution
    const hasData = reviews.length > 0 || stats.total > 0;
    const totalReviews = hasData ? (stats.total || reviews.length) : 0;
    const avgRating = hasData ? stats.averageRating : 5.0;

    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    if (reviews.length > 0) {
        reviews.forEach((r) => {
            const s = Math.max(1, Math.min(5, Math.round(r.rating || 5)));
            counts[s] = (counts[s] || 0) + 1;
        });
    }

    const displayedReviews = isExpanded ? reviews : reviews.slice(0, 2);

    return (
        <section className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-6">
            {feedbackMessage && (
                <div
                    className={`p-3.5 rounded-xl text-xs sm:text-sm font-medium ${
                        feedbackMessage.type === 'success'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-red-50 text-red-800 border border-red-200'
                    }`}
                >
                    {feedbackMessage.text}
                </div>
            )}

            {/* Header with Title & Write Review Button */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                    <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight m-0">
                        {t('pub.reviews.title')} {totalReviews > 0 ? `(${totalReviews})` : ''}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5 m-0">
                        {t('pub.reviews.subtitle')}
                    </p>
                </div>
                <div className="flex items-center gap-2.5">
                    {reviews.length > 2 && (
                        <button
                            type="button"
                            onClick={() => setIsExpanded(!isExpanded)}
                            className="text-xs font-semibold text-primary hover:underline cursor-pointer px-2 py-1"
                        >
                            {isExpanded ? t('pub.reviews.collapse') : t('home.viewAll')}
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={handleOpenReviewModal}
                        className="h-9 px-4 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-all shadow-sm active:scale-[0.98] cursor-pointer"
                    >
                        <PenSquare className="w-4 h-4" />
                        <span>{t('pub.reviews.writeReview')}</span>
                    </button>
                </div>
            </div>

            {/* Rating Summary & Breakdown Bars */}
            <div className="grid grid-cols-1 md:grid-cols-[auto_1fr] gap-6 items-center p-5 rounded-2xl bg-slate-50/70 border border-slate-100">
                {/* Left Column: Big Score, Stars, Total */}
                <div className="flex flex-col items-center md:items-start justify-center pr-0 md:pr-6 md:border-r border-slate-200/70">
                    <div className="flex items-baseline gap-1 text-slate-900">
                        <span className="text-4xl font-extrabold tracking-tight tabular-nums">
                            {avgRating.toFixed(1)}
                        </span>
                        <span className="text-base text-slate-400 font-normal">/5</span>
                    </div>
                    <div className="flex items-center gap-1 my-1.5">
                        {[...Array(5)].map((_, i) => (
                            <Star
                                key={i}
                                className={`w-4 h-4 ${
                                    i < Math.round(Number(avgRating))
                                        ? 'fill-amber-400 text-amber-400'
                                        : 'text-slate-300'
                                }`}
                            />
                        ))}
                    </div>
                    <span className="text-xs text-slate-500 tabular-nums font-medium">
                        {t('pub.reviews.basedOnReviews', { count: totalReviews })}
                    </span>
                </div>

                {/* Right Column: 5 Star Breakdown Bars */}
                <div className="space-y-2">
                    {[5, 4, 3, 2, 1].map((star) => {
                        const count = counts[star] || 0;
                        const percent = totalReviews > 0 ? (count / totalReviews) * 100 : 0;
                        return (
                            <div key={star} className="flex items-center gap-2.5 text-xs text-slate-600">
                                <span className="w-10 shrink-0 font-medium">{t('pub.reviews.starCount', { star })}</span>
                                <div className="flex-1 h-2 rounded-full bg-slate-200/80 overflow-hidden">
                                    <div
                                        className="h-full rounded-full bg-primary transition-all duration-500"
                                        style={{ width: `${percent}%` }}
                                    />
                                </div>
                                <span className="w-5 text-right tabular-nums text-slate-700 font-bold">
                                    {count}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* List of 2-3 reviews directly displayed */}
            <div className="space-y-4 pt-2">
                {reviews.length === 0 ? (
                    <div className="text-center py-10 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                        <MessageSquare className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                        <p className="text-sm font-semibold text-slate-800 m-0">
                            {t('pub.reviews.emptyTitle')}
                        </p>
                        <p className="text-xs text-slate-500 mt-1 mb-4">
                            {t('pub.reviews.emptyDesc')}
                        </p>
                        <button
                            type="button"
                            onClick={handleOpenReviewModal}
                            className="h-8.5 px-3.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
                        >
                            <PenSquare className="w-3.5 h-3.5" />
                            <span>{t('pub.reviews.writeFirst')}</span>
                        </button>
                    </div>
                ) : (
                    displayedReviews.map((review) => (
                        <div
                            key={review.id}
                            className="p-5 rounded-2xl border border-slate-200/80 bg-white hover:border-slate-300 transition-colors shadow-[0_1px_3px_rgba(0,0,0,0.02)] space-y-3"
                        >
                            {/* Author Row */}
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    {review.author.avatar ? (
                                        <img
                                            src={review.author.avatar}
                                            alt={review.author.name}
                                            className="w-10 h-10 rounded-full object-cover border border-slate-200"
                                        />
                                    ) : (
                                        <div className="w-10 h-10 rounded-full bg-blue-100 text-primary font-bold text-xs flex items-center justify-center shrink-0">
                                            {getInitials(review.author.name)}
                                        </div>
                                    )}
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="font-bold text-sm text-slate-900">
                                                {review.author.name || t('pub.reviews.tenantFallback')}
                                            </span>
                                        </div>
                                        <p className="text-xs text-slate-400 mt-0.5 m-0">
                                            {formatDate(review.createdAt)}
                                        </p>
                                    </div>
                                </div>

                                {/* Stars */}
                                <div className="flex items-center gap-0.5 text-amber-400 shrink-0">
                                    {[...Array(5)].map((_, i) => (
                                        <Star
                                            key={i}
                                            className={`w-3.5 h-3.5 ${
                                                i < (review.rating || 5)
                                                    ? 'fill-amber-400 text-amber-400'
                                                    : 'text-slate-200'
                                            }`}
                                        />
                                    ))}
                                    <span className="text-xs font-bold text-slate-700 ml-1.5 tabular-nums">
                                        {review.rating || 5}.0
                                    </span>
                                </div>
                            </div>

                            {/* Sub-ratings if present */}
                            {(review.cleanlinessRating || review.locationRating || review.valueRating || review.landlordRating) && (
                                <div className="flex flex-wrap gap-2 text-[11px] text-slate-600 pt-1">
                                    {review.cleanlinessRating && (
                                        <span className="px-2.5 py-1 rounded-md bg-slate-50 border border-slate-100">
                                            {t('pub.reviews.cleanliness')} <strong className="text-slate-800">{review.cleanlinessRating}.0</strong>
                                        </span>
                                    )}
                                    {review.locationRating && (
                                        <span className="px-2.5 py-1 rounded-md bg-slate-50 border border-slate-100">
                                            {t('pub.reviews.location')} <strong className="text-slate-800">{review.locationRating}.0</strong>
                                        </span>
                                    )}
                                    {review.valueRating && (
                                        <span className="px-2.5 py-1 rounded-md bg-slate-50 border border-slate-100">
                                            {t('pub.reviews.value')} <strong className="text-slate-800">{review.valueRating}.0</strong>
                                        </span>
                                    )}
                                    {review.landlordRating && (
                                        <span className="px-2.5 py-1 rounded-md bg-slate-50 border border-slate-100">
                                            {t('pub.reviews.landlord')} <strong className="text-slate-800">{review.landlordRating}.0</strong>
                                        </span>
                                    )}
                                </div>
                            )}

                            {/* Comment */}
                            <div className="relative text-xs sm:text-sm text-slate-700 leading-relaxed pl-5 py-1 border-l-2 border-primary/40 italic">
                                <Quote className="w-3.5 h-3.5 text-primary/40 absolute -left-2 -top-1 fill-primary/20" />
                                <T>{review.comment}</T>
                            </div>

                            {/* Landlord reply */}
                            {review.landlordReply && (
                                <div className="mt-2.5 p-3.5 rounded-xl bg-blue-50/50 border border-blue-100/70 text-xs space-y-1">
                                    <div className="flex items-center justify-between">
                                        <span className="font-bold text-primary flex items-center gap-1.5">
                                            <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                                            {t('pub.reviews.landlordReply')}
                                        </span>
                                        {review.repliedAt && (
                                            <span className="text-[11px] text-slate-400">
                                                {formatDate(review.repliedAt)}
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-slate-600 leading-relaxed m-0 italic">
                                        <T>{review.landlordReply}</T>
                                    </p>
                                </div>
                            )}
                        </div>
                    ))
                )}
            </div>

            {/* Expand / View All button */}
            {reviews.length > 2 && (
                <div className="flex items-center justify-center pt-2">
                    <button
                        type="button"
                        onClick={() => setIsExpanded(!isExpanded)}
                        className="h-9 px-5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs active:scale-[0.98]"
                    >
                        {isExpanded ? (
                            <>
                                <ChevronUp className="w-4 h-4 text-slate-500" />
                                <span>{t('pub.reviews.collapseReviews')}</span>
                            </>
                        ) : (
                            <>
                                <ChevronDown className="w-4 h-4 text-slate-500" />
                                <span>{t('pub.reviews.viewAllCount', { count: reviews.length })}</span>
                            </>
                        )}
                    </button>
                </div>
            )}

            {/* Review Form Modal */}
            {isReviewModalOpen && (
                <ReviewModal
                    isOpen={isReviewModalOpen}
                    onClose={() => setIsReviewModalOpen(false)}
                    onSubmit={handleReviewSubmit}
                    propertyName={roomTitle || t('pub.common.roomFallback')}
                />
            )}

            {/* Full All Reviews Lightbox Modal */}
            {isAllReviewsModalOpen && (
                <div
                    className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
                    onClick={() => setIsAllReviewsModalOpen(false)}
                >
                    <div
                        className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
                            <div>
                                <h3 className="text-base sm:text-lg font-bold text-slate-900 m-0">
                                    {t('pub.reviews.title')}
                                </h3>
                                <p className="text-xs text-slate-500 mt-0.5 m-0">
                                    {roomTitle || t('pub.common.roomFallback')} • {t('pub.reviews.reviewsCount', { count: totalReviews })}
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsAllReviewsModalOpen(false);
                                        handleOpenReviewModal();
                                    }}
                                    className="h-8 px-3 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                                >
                                    <PenSquare className="w-3.5 h-3.5" />
                                    <span>{t('pub.reviews.writeReview')}</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setIsAllReviewsModalOpen(false)}
                                    className="w-8 h-8 rounded-lg border border-slate-200 text-slate-400 hover:text-slate-700 hover:bg-slate-50 flex items-center justify-center transition-colors cursor-pointer"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        <div className="p-6 overflow-y-auto space-y-4 flex-1">
                            {reviews.map((r) => (
                                <div key={r.id} className="p-4 rounded-xl border border-slate-100 bg-slate-50/50 space-y-2">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2.5">
                                            <div className="w-8 h-8 rounded-full bg-blue-100 text-primary font-bold text-xs flex items-center justify-center">
                                                {getInitials(r.author.name)}
                                            </div>
                                            <div>
                                                <span className="font-bold text-xs text-slate-900 block">{r.author.name}</span>
                                                <span className="text-[10px] text-slate-400">{formatDate(r.createdAt)}</span>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-0.5 text-amber-400">
                                            {[...Array(5)].map((_, i) => (
                                                <Star key={i} className={`w-3 h-3 ${i < r.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'}`} />
                                            ))}
                                        </div>
                                    </div>
                                    <p className="text-xs text-slate-700 italic m-0">"<T>{r.comment}</T>"</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
}
