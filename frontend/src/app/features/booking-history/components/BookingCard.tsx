import { useTranslation } from 'react-i18next';
import { Star, Calendar, MapPin, MessageCircle, Flag, Eye } from 'lucide-react';
import { ImageWithFallback } from '@/app/components/ImageWithFallback';
import type { Booking } from '../types';

interface BookingCardProps {
    booking: Booking;
    onWriteReview: (booking: Booking) => void;
    onViewReview: (booking: Booking) => void;
    onReport: (booking: Booking) => void;
    onContactLandlord: (booking: Booking) => void;
}

function StatusBadge({ status }: { status: Booking['status'] }) {
    const { t } = useTranslation();
    const config = {
        completed: { bg: 'bg-muted', text: 'text-muted-foreground', label: t('ten.bookingHistory.status.completed') },
        active: { bg: 'bg-emerald-50', text: 'text-emerald-800', label: t('ten.bookingHistory.status.active') },
        cancelled: { bg: 'bg-red-50', text: 'text-red-800', label: t('ten.bookingHistory.status.cancelled') },
    };

    const { bg, text, label } = config[status];
    return <span className={`px-2.5 py-0.5 ${bg} ${text} rounded-full text-xs font-medium shrink-0`}>{label}</span>;
}

function FeedbackStatusBadge({
    status,
    moderatorNote,
}: {
    status: string;
    moderatorNote?: string;
}) {
    const { t } = useTranslation();
    const config: Record<string, { bg: string; text: string; label: string }> = {
        PENDING: { bg: 'bg-amber-50', text: 'text-amber-800', label: t('ten.bookingHistory.feedbackStatus.PENDING') },
        APPROVED: { bg: 'bg-emerald-50', text: 'text-emerald-800', label: t('ten.bookingHistory.feedbackStatus.APPROVED') },
        REJECTED: { bg: 'bg-red-50', text: 'text-red-800', label: t('ten.bookingHistory.feedbackStatus.REJECTED') },
    };
    const c = config[status] || { bg: 'bg-muted', text: 'text-muted-foreground', label: status };
    return (
        <div className="mb-2.5">
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${c.bg} ${c.text}`}>
                {c.label}
            </span>
            {status === 'REJECTED' && moderatorNote && (
                <p className="mt-1.5 text-sm text-muted-foreground">{moderatorNote}</p>
            )}
        </div>
    );
}

function RatingDisplay({ rating }: { rating: number }) {
    const { t } = useTranslation();
    return (
        <div className="flex items-center gap-2 mb-2.5 text-sm">
            <div className="flex items-center gap-0.5">
                {[...Array(5)].map((_, i) => (
                    <Star
                        key={i}
                        className={`w-4 h-4 ${i < rating ? 'fill-amber-500 text-amber-500' : 'text-input'
                            }`}
                    />
                ))}
            </div>
            <span className="text-muted-foreground">{t('ten.bookingHistory.yourRating')}</span>
        </div>
    );
}

export function BookingCard({
    booking,
    onWriteReview,
    onViewReview,
    onReport,
    onContactLandlord,
}: BookingCardProps) {
    const { t, i18n } = useTranslation();
    const formatDate = (dateString: string) =>
        new Date(dateString).toLocaleDateString(i18n.language === 'en' ? 'en-US' : 'vi-VN');

    return (
        <div className="bg-card border border-border rounded-lg overflow-hidden">
            <div className="p-4">
                <div className="flex flex-col sm:flex-row gap-4">
                    {/* Property Image */}
                    <div className="w-full sm:w-40 aspect-[4/3] shrink-0">
                        <ImageWithFallback
                            src={booking.propertyImage}
                            alt={booking.roomName || booking.propertyName}
                            className="w-full h-full object-cover rounded-md"
                        />
                    </div>

                    {/* Property Info */}
                    <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-4 mb-2.5">
                            <div className="flex-1 min-w-0">
                                <h3 className="text-base font-semibold truncate">
                                    {booking.roomName || t('ten.bookingHistory.roomFallback')}
                                </h3>
                                <p className="text-sm text-muted-foreground mb-1.5 truncate">
                                    {booking.propertyName}
                                </p>
                                <div className="flex items-center gap-1.5 text-sm text-muted-foreground mb-1">
                                    <MapPin className="w-4 h-4 shrink-0" />
                                    <span className="truncate">{booking.address}</span>
                                </div>
                                <div className="flex items-center gap-1.5 text-sm text-muted-foreground tabular-nums">
                                    <Calendar className="w-4 h-4 shrink-0" />
                                    <span>
                                        {formatDate(booking.startDate)} - {formatDate(booking.endDate)}
                                    </span>
                                </div>
                            </div>
                            <StatusBadge status={booking.status} />
                        </div>

                        {/* User's Review */}
                        {booking.hasReview && booking.userRating != null && (
                            <RatingDisplay rating={booking.userRating} />
                        )}

                        {/* Feedback status badge */}
                        {booking.hasReview && booking.feedbackStatus && (
                            <FeedbackStatusBadge status={booking.feedbackStatus} moderatorNote={booking.moderatorNote} />
                        )}

                        {/* Action Buttons */}
                        <div className="flex flex-wrap gap-2">
                            {booking.canReview && (
                                <button
                                    onClick={() => onWriteReview(booking)}
                                    className="h-8 px-3 text-sm font-medium bg-primary text-primary-foreground rounded-md hover:bg-primary-hover transition-colors flex items-center gap-1.5"
                                >
                                    <Star className="w-4 h-4" />
                                    {booking.feedbackStatus === 'REJECTED'
                                        ? t('ten.bookingHistory.resubmitReview')
                                        : t('ten.bookingHistory.reviewBtn')}
                                </button>
                            )}

                            {booking.canReviewDisabled && (
                                <button
                                    title={t('ten.bookingHistory.reviewAvailableSoon')}
                                    disabled
                                    className="h-8 px-3 text-sm font-medium bg-muted text-muted-foreground rounded-md cursor-not-allowed flex items-center gap-1.5"
                                >
                                    <Star className="w-4 h-4" />
                                    {t('ten.bookingHistory.reviewBtn')}
                                </button>
                            )}

                            {booking.hasReview && (
                                <button
                                    onClick={() => onViewReview(booking)}
                                    className="h-8 px-3 text-sm font-medium border border-border text-foreground rounded-md hover:bg-muted transition-colors flex items-center gap-1.5"
                                >
                                    <Eye className="w-4 h-4" />
                                    {t('ten.bookingHistory.viewReviewBtn')}
                                </button>
                            )}

                            <button
                                onClick={() => onContactLandlord(booking)}
                                className="h-8 px-3 text-sm font-medium border border-border rounded-md hover:bg-muted transition-colors flex items-center gap-1.5"
                            >
                                <MessageCircle className="w-4 h-4" />
                                {t('ten.bookingHistory.contactLandlord')}
                            </button>

                            <button
                                onClick={() => onReport(booking)}
                                className="h-8 px-3 text-sm font-medium rounded-md hover:bg-red-50 text-muted-foreground hover:text-red-700 transition-colors flex items-center gap-1.5"
                            >
                                <Flag className="w-4 h-4" />
                                {t('ten.bookingHistory.reportBtn')}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
