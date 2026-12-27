import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import {
    ModeratorFeedbackContext,
    type ConfirmOptions,
    type ToastType,
} from './feedback-context';

type ToastItem = { id: number; message: string; type: ToastType };
type PendingConfirm = ConfirmOptions & { resolve: (value: boolean) => void };

const TOAST_MS = 3500;

const TOAST_STYLE: Record<ToastType, string> = {
    success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    error: 'border-red-200 bg-red-50 text-red-800',
    info: 'border-sky-200 bg-sky-50 text-sky-800',
};

function ToastIcon({ type }: { type: ToastType }) {
    const cls = 'h-4 w-4 shrink-0';
    if (type === 'success') return <CheckCircle2 className={cls} />;
    if (type === 'error') return <XCircle className={cls} />;
    return <Info className={cls} />;
}

export function ModeratorFeedbackProvider({ children }: { children: ReactNode }) {
    const { t } = useTranslation();
    const [toasts, setToasts] = useState<ToastItem[]>([]);
    const [pending, setPending] = useState<PendingConfirm | null>(null);
    const nextId = useRef(1);

    const dismiss = useCallback((id: number) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    const toast = useCallback((message: string, type: ToastType = 'success') => {
        const id = nextId.current++;
        setToasts((prev) => [...prev, { id, message, type }]);
        window.setTimeout(() => dismiss(id), TOAST_MS);
    }, [dismiss]);

    const confirm = useCallback(
        (options: ConfirmOptions) =>
            new Promise<boolean>((resolve) => {
                setPending({ ...options, resolve });
            }),
        []
    );

    const settle = useCallback((value: boolean) => {
        setPending((current) => {
            current?.resolve(value);
            return null;
        });
    }, []);

    useEffect(() => {
        if (!pending) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') settle(false);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [pending, settle]);

    const value = useMemo(() => ({ toast, confirm }), [toast, confirm]);

    return (
        <ModeratorFeedbackContext.Provider value={value}>
            {children}

            <div className="pointer-events-none fixed right-5 top-5 z-[9999] flex flex-col gap-2">
                {toasts.map((item) => (
                    <div
                        key={item.id}
                        role="status"
                        className={`pointer-events-auto flex items-center gap-2 rounded-lg border px-3 py-2.5 text-sm shadow-xl ${TOAST_STYLE[item.type]}`}
                    >
                        <ToastIcon type={item.type} />
                        {item.message}
                        <button
                            type="button"
                            onClick={() => dismiss(item.id)}
                            aria-label={t('mod.feedback.close')}
                            className="ml-1.5 rounded p-0.5 transition-colors hover:bg-black/5"
                        >
                            <X className="h-3.5 w-3.5" />
                        </button>
                    </div>
                ))}
            </div>

            {pending ? (
                <div
                    className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/40 p-4"
                    onClick={() => settle(false)}
                >
                    <div
                        role="dialog"
                        aria-modal
                        className="w-full max-w-md rounded-lg border border-border bg-card p-5 shadow-xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3 className="text-lg font-semibold text-foreground">{pending.title}</h3>
                        {pending.description ? (
                            <p className="mt-2 text-sm text-muted-foreground">{pending.description}</p>
                        ) : null}
                        <div className="mt-6.5 flex justify-end gap-2.5">
                            <button
                                type="button"
                                onClick={() => settle(false)}
                                className="h-8 rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                            >
                                {t('mod.feedback.cancel')}
                            </button>
                            <button
                                type="button"
                                autoFocus
                                onClick={() => settle(true)}
                                className={`h-8 rounded-md px-3 text-sm font-medium text-white transition-colors ${
                                    pending.danger ? 'bg-destructive hover:bg-red-800' : 'bg-primary hover:bg-primary-hover'
                                }`}
                            >
                                {pending.confirmLabel ?? t('mod.feedback.confirm')}
                            </button>
                        </div>
                    </div>
                </div>
            ) : null}
        </ModeratorFeedbackContext.Provider>
    );
}
