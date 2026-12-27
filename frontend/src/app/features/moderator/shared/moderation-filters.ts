import { parseApiDate } from '@/lib/date';
import i18n from '@/i18n';

export function formatModerationDateTime(dateString?: string): string {
    if (!dateString) return '—';
    const d = parseApiDate(dateString);
    if (Number.isNaN(d.getTime())) return dateString;
    const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN';
    const time = d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', hour12: false });
    const date = d.toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric' });
    return `${time} ${date}`;
}

export function matchesCreatedDateFilter(dateString: string | undefined, dateOption: string): boolean {
    if (!dateOption || dateOption === 'all') return true;
    if (!dateString) return false;

    const d = parseApiDate(dateString);
    if (Number.isNaN(d.getTime())) return false;

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfTomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

    if (dateOption === 'today') {
        return d >= startOfToday && d < startOfTomorrow;
    }

    if (dateOption === 'this_week') {
        // Monday as the first day of the week in Vietnam locale.
        const mondayOffset = (now.getDay() + 6) % 7;
        const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - mondayOffset);
        return d >= startOfWeek && d < startOfTomorrow;
    }

    if (dateOption === 'this_month') {
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const startOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
        return d >= startOfMonth && d < startOfNextMonth;
    }

    return true;
}

export function sortByCreatedAt<T extends { created_at?: string }>(items: T[], sortOption: string): T[] {
    const copy = [...items];
    copy.sort((a, b) => {
        const timeA = a.created_at ? parseApiDate(a.created_at).getTime() : 0;
        const timeB = b.created_at ? parseApiDate(b.created_at).getTime() : 0;
        const safeA = Number.isNaN(timeA) ? 0 : timeA;
        const safeB = Number.isNaN(timeB) ? 0 : timeB;
        return sortOption === 'oldest' ? safeA - safeB : safeB - safeA;
    });
    return copy;
}
