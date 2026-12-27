import type { TFunction } from 'i18next';
import type { ReportReason } from './types';

export function getReportReasons(t: TFunction): ReportReason[] {
    return [
        {
            value: 'fraud',
            label: t('ten.bookingHistory.reportReasons.fraud.label'),
            description: t('ten.bookingHistory.reportReasons.fraud.description'),
        },
        {
            value: 'spam',
            label: t('ten.bookingHistory.reportReasons.spam.label'),
            description: t('ten.bookingHistory.reportReasons.spam.description'),
        },
        {
            value: 'fake-images',
            label: t('ten.bookingHistory.reportReasons.fakeImages.label'),
            description: t('ten.bookingHistory.reportReasons.fakeImages.description'),
        },
        {
            value: 'unavailable',
            label: t('ten.bookingHistory.reportReasons.unavailable.label'),
            description: t('ten.bookingHistory.reportReasons.unavailable.description'),
        },
        {
            value: 'inappropriate',
            label: t('ten.bookingHistory.reportReasons.inappropriate.label'),
            description: t('ten.bookingHistory.reportReasons.inappropriate.description'),
        },
        {
            value: 'other',
            label: t('ten.bookingHistory.reportReasons.other.label'),
            description: t('ten.bookingHistory.reportReasons.other.description'),
        },
    ];
}

export function getRatingLabels(t: TFunction): string[] {
    return [
        '',
        t('ten.bookingHistory.rating.1'),
        t('ten.bookingHistory.rating.2'),
        t('ten.bookingHistory.rating.3'),
        t('ten.bookingHistory.rating.4'),
        t('ten.bookingHistory.rating.5'),
    ];
}

export const PROFANITY_WORDS = ['scam', 'lừa đảo', 'tệ hại', 'khốn nạn'];

export type BookingTabValue = 'all' | 'active' | 'completed' | 'cancelled';

export function getBookingTabs(t: TFunction): Array<{ value: BookingTabValue; label: string }> {
    return [
        { value: 'all', label: t('ten.bookingHistory.tabs.all') },
        { value: 'active', label: t('ten.bookingHistory.tabs.active') },
        { value: 'completed', label: t('ten.bookingHistory.tabs.completed') },
        { value: 'cancelled', label: t('ten.bookingHistory.tabs.cancelled') },
    ];
}
