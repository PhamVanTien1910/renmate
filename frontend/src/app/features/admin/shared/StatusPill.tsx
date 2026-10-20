import type { ReactNode } from 'react';

/**
 * Pale status pill (tint + dark ink of the same hue). Accepts the antd-style tone names used
 * across the admin pages so existing status maps keep working.
 */
const TONES: Record<string, string> = {
    success: 'bg-emerald-50 text-emerald-800',
    green: 'bg-emerald-50 text-emerald-800',
    error: 'bg-red-50 text-red-800',
    red: 'bg-red-50 text-red-800',
    warning: 'bg-amber-50 text-amber-800',
    orange: 'bg-amber-50 text-amber-800',
    gold: 'bg-amber-50 text-amber-800',
    processing: 'bg-sky-50 text-sky-800',
    blue: 'bg-sky-50 text-sky-800',
    default: 'bg-muted text-muted-foreground',
};

export function StatusPill({ tone, children }: { tone?: string; children: ReactNode }) {
    const cls = TONES[tone ?? 'default'] ?? TONES.default;
    return (
        <span
            className={`inline-flex h-5 flex-none items-center whitespace-nowrap rounded-full px-2 text-xs font-medium ${cls}`}
        >
            {children}
        </span>
    );
}
