import type { ReactNode } from 'react';

export type Kpi = { label: ReactNode; value: ReactNode; sub?: ReactNode; key?: string };

const COLS: Record<number, string> = {
    2: 'grid-cols-2',
    3: 'grid-cols-2 lg:grid-cols-3',
    4: 'grid-cols-2 lg:grid-cols-4',
    5: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5',
    6: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6',
};

/** One container split by hairlines: label (14px grey) over value (26px, tabular). No icons, no colour. */
export function KpiStrip({ items, className = '' }: { items: Kpi[]; className?: string }) {
    return (
        <div
            className={`grid gap-px overflow-hidden rounded-lg border border-border bg-border ${COLS[items.length] ?? COLS[4]} ${className}`}
        >
            {items.map((item, i) => (
                <div key={item.key ?? i} className="min-w-0 bg-card p-4">
                    <div className="truncate text-sm text-muted-foreground">{item.label}</div>
                    <div className="mt-1 truncate text-2xl font-semibold tabular-nums text-foreground">{item.value}</div>
                    {item.sub && <div className="mt-1 text-sm text-muted-foreground">{item.sub}</div>}
                </div>
            ))}
        </div>
    );
}
