import type { ReactNode } from 'react';

/** App-screen title row: h1 noun title (22-24px), optional one-line description, actions on the right. */
export function PageHeader({
    title,
    description,
    actions,
}: {
    title: ReactNode;
    description?: ReactNode;
    actions?: ReactNode;
}) {
    return (
        <div className="mb-6.5 flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
                <h1 className="m-0 text-xl font-semibold tracking-tight text-foreground sm:text-[1.375rem]">{title}</h1>
                {description && <p className="mt-0.5 mb-0 text-xs text-muted-foreground sm:text-sm">{description}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
        </div>
    );
}
