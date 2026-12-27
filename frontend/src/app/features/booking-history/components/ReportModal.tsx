import React from 'react';
import { useTranslation } from 'react-i18next';
import { X, Flag, AlertTriangle } from 'lucide-react';
import { getReportReasons } from '../constants';
import type { ReportData } from '../types';

interface ReportModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (data: ReportData) => void | Promise<void>;
    propertyName: string;
}

export function ReportModal({ isOpen, onClose, onSubmit, propertyName }: ReportModalProps) {
    const { t } = useTranslation();
    const reportReasons = React.useMemo(() => getReportReasons(t), [t]);
    const [selectedReason, setSelectedReason] = React.useState('');
    const [details, setDetails] = React.useState('');
    const [errors, setErrors] = React.useState<{ reason?: string; details?: string }>({});
    const [submitting, setSubmitting] = React.useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        const newErrors: typeof errors = {};

        if (!selectedReason) {
            newErrors.reason = t('ten.bookingHistory.report.reasonRequired');
        }

        if (!details.trim()) {
            newErrors.details = t('ten.bookingHistory.report.detailsRequired');
        } else if (details.trim().length < 20) {
            newErrors.details = t('ten.bookingHistory.report.detailsMinLength');
        }

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            return;
        }

        setErrors({});
        setSubmitting(true);
        try {
            await onSubmit({ reason: selectedReason, details });
            handleClose();
        } finally {
            setSubmitting(false);
        }
    };

    const handleClose = () => {
        setSelectedReason('');
        setDetails('');
        setErrors({});
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 overflow-y-auto">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/40"
                onClick={handleClose}
            />

            {/* Modal */}
            <div data-ui="dialog" className="relative bg-card rounded-lg shadow-xl w-full max-w-135 my-6 animate-in fade-in zoom-in-95 duration-200">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-border">
                    <div className="flex items-center gap-2.5">
                        <div>
                            <h2 className="text-lg font-semibold">{t('ten.bookingHistory.report.title')}</h2>
                            <p className="text-xs text-muted-foreground">{propertyName}</p>
                        </div>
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
                    {/* Warning */}
                    <div className="flex gap-2 p-2.5 bg-amber-50 rounded-md">
                        <AlertTriangle className="w-4 h-4 text-amber-800 mt-0.5 shrink-0" />
                        <p className="text-sm text-amber-800">
                            {t('ten.bookingHistory.report.moderationNotice')}
                        </p>
                    </div>

                    {/* Reasons */}
                    <div className="space-y-2">
                        <label className="text-sm text-foreground">
                            {t('ten.bookingHistory.report.reasonLabel')} <span className="text-destructive">*</span>
                        </label>

                        <div className="space-y-1.5">
                            {reportReasons.map((reason) => (
                                <label
                                    key={reason.value}
                                    className={`flex items-start gap-2 p-2.5 border rounded-md cursor-pointer transition-colors ${selectedReason === reason.value
                                            ? 'border-primary bg-primary-soft'
                                            : 'border-border hover:bg-muted'
                                        }`}
                                >
                                    <input
                                        type="radio"
                                        name="reason"
                                        value={reason.value}
                                        checked={selectedReason === reason.value}
                                        onChange={(e) => {
                                            setSelectedReason(e.target.value);
                                            if (errors.reason)
                                                setErrors({ ...errors, reason: undefined });
                                        }}
                                        className="mt-1 w-3.5 h-3.5 text-primary focus:ring-primary/20"
                                    />
                                    <div className="flex-1">
                                        <div className="text-sm font-medium">{reason.label}</div>
                                        <div className="text-xs text-muted-foreground">
                                            {reason.description}
                                        </div>
                                    </div>
                                </label>
                            ))}
                        </div>

                        {errors.reason && (
                            <p className="text-xs text-destructive">{errors.reason}</p>
                        )}
                    </div>

                    {/* Details */}
                    <div className="space-y-1.5">
                        <label htmlFor="details" className="text-sm text-foreground">
                            {t('ten.bookingHistory.report.detailsLabel')} <span className="text-destructive">*</span>
                        </label>
                        <textarea
                            id="details"
                            rows={4}
                            value={details}
                            onChange={(e) => {
                                setDetails(e.target.value);
                                if (errors.details) setErrors({ ...errors, details: undefined });
                            }}
                            placeholder={t('ten.bookingHistory.report.detailsPlaceholder')}
                            className={`w-full px-3 py-2 bg-card border rounded-md resize-none focus:outline-none focus:ring-2 text-sm ${errors.details
                                    ? 'border-destructive focus:ring-destructive/20'
                                    : 'border-border focus:ring-primary/20 focus:border-primary'
                                }`}
                        />
                        <div className="flex justify-between text-xs text-muted-foreground">
                            {errors.details ? (
                                <span className="text-destructive">{errors.details}</span>
                            ) : (
                                <span />
                            )}
                            <span>{t('ten.bookingHistory.charCount', { count: details.length })}</span>
                        </div>
                    </div>

                    {/* Privacy */}
                    <div className="bg-muted rounded-md p-2.5 text-sm text-muted-foreground">
                        {t('ten.bookingHistory.report.privacyNote')}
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
                            disabled={submitting}
                            className="flex-1 h-8 px-3 bg-destructive text-destructive-foreground rounded-md text-sm font-medium hover:bg-destructive/90 transition-colors flex items-center justify-center gap-1.5 disabled:opacity-60"
                        >
                            <Flag className="w-3.5 h-3.5" />
                            {submitting ? t('ten.bookingHistory.submitting') : t('ten.bookingHistory.report.submit')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
