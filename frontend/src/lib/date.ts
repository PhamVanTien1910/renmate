import i18n from '@/i18n';

const ISO_DATETIME_NO_TZ_RE = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/;

/**
 * Parses an API date string, treating timezone-less ISO datetimes as UTC
 * so browsers in UTC+7 do not misinterpret UTC timestamps as local time.
 */
export function parseApiDate(dateStr: string): Date {
    const trimmed = (dateStr || '').trim();
    if (!trimmed) return new Date(NaN);

    if (ISO_DATETIME_NO_TZ_RE.test(trimmed)) {
        return new Date(`${trimmed.replace(' ', 'T')}Z`);
    }

    return new Date(trimmed);
}

/**
 * Formats an API timestamp as a relative time label matching the active app language.
 */
export function formatRelativeTimeVi(dateStr: string, maxDaysBeforeDate = 7): string {
    const date = parseApiDate(dateStr);
    const ms = date.getTime();
    if (Number.isNaN(ms)) return '';

    const isEn = i18n.language?.toLowerCase().startsWith('en');
    const diff = Math.max(0, Date.now() - ms);
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return isEn ? 'Just now' : 'Vừa xong';
    if (mins < 60) return isEn ? `${mins}m ago` : `${mins} phút trước`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return isEn ? `${hours}h ago` : `${hours} giờ trước`;
    const days = Math.floor(hours / 24);
    if (days < maxDaysBeforeDate) return isEn ? `${days}d ago` : `${days} ngày trước`;
    return date.toLocaleDateString(isEn ? 'en-US' : 'vi-VN');
}
