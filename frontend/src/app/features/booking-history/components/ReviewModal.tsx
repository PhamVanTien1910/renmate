import React from 'react';
import { useTranslation } from 'react-i18next';
import { X, Star, AlertCircle } from 'lucide-react';
import { getRatingLabels, PROFANITY_WORDS } from '../constants';
import type { ReviewData } from '../types';

interface ReviewModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (data: ReviewData) => void;
    propertyName: string;
    existingRating?: number;
    existingComment?: string;
    existingCleanliness?: number;
    existingLocation?: number;
    existingValue?: number;
    existingLandlord?: number;
    isEditMode?: boolean;
}

export function ReviewModal({
    isOpen,
    onClose,
    onSubmit,
    propertyName,
    existingRating,
    existingComment,
    existingCleanliness,
    existingLocation,
    existingValue,
    existingLandlord,
    isEditMode = false,
}: ReviewModalProps) {
    const { t } = useTranslation();
    const ratingLabels = React.useMemo(() => getRatingLabels(t), [t]);
    const [rating, setRating] = React.useState(existingRating || 0);
    const [hoveredRating, setHoveredRating] = React.useState(0);
    const [comment, setComment] = React.useState(existingComment || '');
    const [cleanlinessRating, setCleanlinessRating] = React.useState(existingCleanliness || 0);
    const [locationRating, setLocationRating] = React.useState(existingLocation || 0);
    const [valueRating, setValueRating] = React.useState(existingValue || 0);
    const [landlordRating, setLandlordRating] = React.useState(existingLandlord || 0);
    const [errors, setErrors] = React.useState<{
        rating?: string;
        comment?: string;
        profanity?: string;
    }>({});

    const checkProfanity = (text: string): boolean => {
        const lowerText = text.toLowerCase();
        return PROFANITY_WORDS.some((word) => lowerText.includes(word));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        const newErrors: typeof errors = {};

        if (rating === 0) {
            newErrors.rating = t('ten.bookingHistory.review.ratingRequired');
        }

        if (!comment.trim()) {
            newErrors.comment = t('ten.bookingHistory.review.commentRequired');
        } else if (comment.trim().length < 20) {
            newErrors.comment = t('ten.bookingHistory.review.commentMinLength');
        } else if (checkProfanity(comment)) {
            newErrors.profanity = t('ten.bookingHistory.review.profanityError');
        }

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            return;
        }

        setErrors({});
        onSubmit({
            rating,
            comment,
            cleanlinessRating: cleanlinessRating || undefined,
            locationRating: locationRating || undefined,
            valueRating: valueRating || undefined,
            landlordRating: landlordRating || undefined,
        });
        handleClose();
    };

    const handleClose = () => {
        setRating(existingRating || 0);
        setComment(existingComment || '');
        setCleanlinessRating(existingCleanliness || 0);
        setLocationRating(existingLocation || 0);
        setValueRating(existingValue || 0);
        setLandlordRating(existingLandlord || 0);
        setErrors({});
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 overflow-y-auto">
            <div
                className="absolute inset-0 bg-black/40"
                onClick={handleClose}
            />

            <div data-ui="dialog" className="relative bg-card rounded-lg shadow-xl w-full max-w-135 my-6 animate-in fade-in zoom-in-95 duration-200">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-border">
                    <div>
                        <h2 className="text-lg font-semibold">
                            {isEditMode
                                ? t('ten.bookingHistory.review.editTitle')
                                : t('ten.bookingHistory.review.createTitle')}
                        </h2>
                        <p className="text-sm text-muted-foreground mt-0.5">{propertyName}</p>
                    </div>
                    <button
                        onClick={handleClose}
                        className="w-8 h-8 inline-flex items-center justify-center rounded-md hover:bg-muted transition-colors"
                        aria-label={t('ten.bookingHistory.close')}
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="p-4 space-y-4">
                    {/* Profanity error */}
                    {errors.profanity && (
                        <div className="flex gap-2 p-2.5 bg-red-50 rounded-md">
                            <AlertCircle className="w-4 h-4 text-red-800 mt-0.5" />
                            <p className="text-sm text-red-800">{errors.profanity}</p>
                        </div>
                    )}

                    {/* Rating */}
                    <div className="space-y-2">
                        <label className="text-sm text-foreground font-medium">
                            {t('ten.bookingHistory.yourRating')} <span className="text-destructive">*</span>
                        </label>
                        <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                    key={star}
                                    type="button"
                                    onClick={() => setRating(star)}
                                    onMouseEnter={() => setHoveredRating(star)}
                                    onMouseLeave={() => setHoveredRating(0)}
                                    className="transition-transform"
                                >
                                    <Star
                                        className={`w-6 h-6 ${star <= (hoveredRating || rating)
                                                ? 'fill-amber-500 text-amber-500'
                                                : 'text-input'
                                            }`}
                                    />
                                </button>
                            ))}
                            {(hoveredRating > 0 || rating > 0) && (
                                <span className="ml-2 text-sm text-muted-foreground font-medium">
                                    {ratingLabels[hoveredRating || rating]}
                                </span>
                            )}
                        </div>
                        {errors.rating && (
                            <p className="text-xs text-destructive">{errors.rating}</p>
                        )}
                    </div>

                    {/* Detail ratings (optional) */}
                    <div className="space-y-3">
                        <label className="text-sm text-foreground font-medium">
                            {t('ten.bookingHistory.review.detailRatingsLabel')}
                        </label>
                        <div className="grid grid-cols-2 gap-4">
                            {[
                                { val: cleanlinessRating, set: setCleanlinessRating, label: t('ten.bookingHistory.review.criteria.cleanliness') },
                                { val: locationRating, set: setLocationRating, label: t('ten.bookingHistory.review.criteria.location') },
                                { val: valueRating, set: setValueRating, label: t('ten.bookingHistory.review.criteria.value') },
                                { val: landlordRating, set: setLandlordRating, label: t('ten.bookingHistory.review.criteria.landlord') },
                            ].map(({ val, set, label }) => (
                                <div key={label} className="flex items-center justify-between gap-2">
                                    <span className="text-sm text-muted-foreground">{label}</span>
                                    <div className="flex gap-0.5">
                                        {[1, 2, 3, 4, 5].map((star) => (
                                            <button
                                                key={star}
                                                type="button"
                                                onClick={() => set(val === star ? 0 : star)}
                                                className="p-0.5"
                                            >
                                                <Star
                                                    className={`w-4 h-4 ${star <= val ? 'fill-amber-500 text-amber-500' : 'text-input'}`}
                                                />
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Comment */}
                    <div className="space-y-1.5">
                        <label htmlFor="comment" className="text-sm text-foreground font-medium">
                            {t('ten.bookingHistory.review.commentLabel')} <span className="text-destructive">*</span>
                        </label>
                        <textarea
                            id="comment"
                            rows={4}
                            value={comment}
                            onChange={(e) => {
                                setComment(e.target.value);
                                if (errors.comment || errors.profanity) {
                                    setErrors({ ...errors, comment: undefined, profanity: undefined });
                                }
                            }}
                            placeholder={t('ten.bookingHistory.review.commentPlaceholder')}
                            className={`w-full px-3 py-2 bg-card border rounded-md resize-none focus:outline-none focus:ring-2 text-sm ${errors.comment || errors.profanity
                                    ? 'border-destructive focus:ring-destructive/20'
                                    : 'border-border focus:ring-primary/20 focus:border-primary'
                                }`}
                        />
                        <div className="flex justify-between text-xs text-muted-foreground">
                            {errors.comment ? (
                                <span className="text-destructive">{errors.comment}</span>
                            ) : (
                                <span />
                            )}
                            <span>{t('ten.bookingHistory.charCount', { count: comment.length })}</span>
                        </div>
                    </div>

                    

                    {/* Actions */}
                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={handleClose}
                            className="flex-1 h-8 px-3 border border-border rounded-md text-sm font-medium hover:bg-muted transition-colors"
                        >
                            {t('ten.bookingHistory.cancel')}
                        </button>
                        <button
                            type="submit"
                            className="flex-1 h-8 px-3 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary-hover transition-colors"
                        >
                            {isEditMode
                                ? t('ten.bookingHistory.review.updateBtn')
                                : t('ten.bookingHistory.review.submitBtn')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
