import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { createPortal } from 'react-dom';
import { CheckCircle2, XCircle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastItem {
    id: number;
    message: string;
    type: ToastType;
}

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

let nextId = 1;

export function showToast(message: string, type: ToastType = 'success') {
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('rentmate:toast', { detail: { message, type } }));
    }
}

export function ToastContainer() {
    const { t } = useTranslation();
    const [toasts, setToasts] = useState<ToastItem[]>([]);

    useEffect(() => {
        const handleToast = (e: Event) => {
            const customEvent = e as CustomEvent<{ message: string; type: ToastType }>;
            if (!customEvent.detail) return;
            const id = nextId++;
            const item: ToastItem = {
                id,
                message: customEvent.detail.message,
                type: customEvent.detail.type || 'success',
            };
            setToasts((prev) => [...prev, item]);

            window.setTimeout(() => {
                setToasts((prev) => prev.filter((t) => t.id !== id));
            }, TOAST_MS);
        };

        window.addEventListener('rentmate:toast', handleToast);
        return () => {
            window.removeEventListener('rentmate:toast', handleToast);
        };
    }, []);

    const dismiss = (id: number) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    };

    if (toasts.length === 0) return null;

    return createPortal(
        <div className="pointer-events-none fixed right-5 top-5 z-[9999] flex flex-col gap-2">
            {toasts.map((item) => (
                <div
                    key={item.id}
                    role="status"
                    className={`pointer-events-auto flex items-center gap-2 rounded-lg border px-3 py-2.5 text-sm shadow-xl ${TOAST_STYLE[item.type]}`}
                >
                    <ToastIcon type={item.type} />
                    <span className="font-medium">{item.message}</span>
                    <button
                        type="button"
                        onClick={() => dismiss(item.id)}
                        aria-label={t('shared.toast.close')}
                        className="ml-1.5 rounded p-0.5 transition-colors hover:bg-black/5 cursor-pointer"
                    >
                        <X className="h-3.5 w-3.5" />
                    </button>
                </div>
            ))}
        </div>,
        document.body
    );
}
