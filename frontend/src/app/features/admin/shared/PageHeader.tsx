import type { ReactNode } from 'react';

/** App-screen title row: h1 noun title (26px), optional one-line description, actions on the right. */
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
                <h1 className="m-0 text-2xl font-semibold text-foreground">{title}</h1>
                {description && <p className="mt-1 mb-0 text-sm text-muted-foreground">{description}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
        </div>
    );
}
