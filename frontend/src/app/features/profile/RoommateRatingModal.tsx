import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { X, Star } from 'lucide-react';
import { createRoommateRatingRequest } from '@/lib/api';

interface RoommateRatingModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    targetId: string;
    targetName: string;
    rentalPeriodId: string;
}

export function RoommateRatingModal({
    isOpen,
    onClose,
    onSuccess,
    targetId,
    targetName,
    rentalPeriodId,
}: RoommateRatingModalProps) {
    const { t } = useTranslation();
    const ratingLabels = useMemo(
        () => [
            '',
            t('ten.bookingHistory.rating.1'),
            t('ten.bookingHistory.rating.2'),
            t('ten.bookingHistory.rating.3'),
            t('ten.bookingHistory.rating.4'),
            t('ten.bookingHistory.rating.5'),
        ],
        [t]
    );
    const [rating, setRating] = useState(0);
    const [hovered, setHovered] = useState(0);
    const [comment, setComment] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleClose = () => {
        setRating(0);
        setHovered(0);
        setComment('');
        setError(null);
        onClose();
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (rating === 0) { setError(t('ten.profile.roommateRating.starRequired')); return; }
        setSubmitting(true);
        setError(null);
        try {
            await createRoommateRatingRequest({ targetId, rentalPeriodId, overallRating: rating, comment: comment.trim() || undefined });
            onSuccess();
            handleClose();
        } catch (err) {
            setError(err instanceof Error ? err.message : t('ten.profile.roommateRating.submitError'));
        } finally {
            setSubmitting(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/40" onClick={handleClose} />
            <div data-ui="dialog" className="relative bg-card rounded-lg shadow-xl w-full max-w-md animate-in fade-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between p-4 border-b border-border">
                    <div>
                        <h2 className="text-lg font-semibold">{t('ten.profile.roommateRating.title')}</h2>
                        <p className="text-sm text-muted-foreground">{targetName}</p>
                    </div>
                    <button onClick={handleClose} className="w-8 h-8 inline-flex items-center justify-center rounded-md hover:bg-muted transition-colors">
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-4 space-y-4">
                    {error && (
                        <div className="p-2.5 bg-red-50 rounded-md text-sm text-red-800">
                            {error}
                        </div>
                    )}

                    <div className="space-y-2">
                        <label className="text-sm text-foreground font-medium">
                            {t('ten.profile.roommateRating.title')} <span className="text-destructive">*</span>
                        </label>
                        <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                    key={star}
                                    type="button"
                                    onClick={() => setRating(star)}
                                    onMouseEnter={() => setHovered(star)}
                                    onMouseLeave={() => setHovered(0)}
                                    className="transition-transform"
                                >
                                    <Star className={`w-6 h-6 ${star <= (hovered || rating) ? 'fill-amber-500 text-amber-500' : 'text-input'}`} />
                                </button>
                            ))}
                            {(hovered > 0 || rating > 0) && (
                                <span className="ml-2 text-sm text-muted-foreground font-medium">
                                    {ratingLabels[hovered || rating]}
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-sm text-foreground font-medium">{t('ten.profile.roommateRating.commentLabel')}</label>
                        <textarea
                            rows={3}
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            placeholder={t('ten.profile.roommateRating.commentPlaceholder')}
                            className="w-full px-3 py-2 bg-card border border-input rounded-md resize-none focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm"
                        />
                    </div>

                    <div className="flex gap-2">
                        <button type="button" onClick={handleClose}
                            className="flex-1 h-8 px-3 border border-border rounded-md text-sm font-medium hover:bg-muted transition-colors">
                            {t('ten.profile.roommateRating.cancel')}
                        </button>
                        <button type="submit" disabled={submitting}
                            className="flex-1 h-8 px-3 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary-hover transition-colors disabled:opacity-60">
                            {submitting ? t('ten.profile.roommateRating.submitting') : t('ten.profile.roommateRating.submit')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
