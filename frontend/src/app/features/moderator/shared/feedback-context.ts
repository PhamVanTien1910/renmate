import { createContext, useContext } from 'react';

export type ToastType = 'success' | 'error' | 'info';

export type ConfirmOptions = {
    title: string;
    description?: string;
    confirmLabel?: string;
    danger?: boolean;
};

export type ModeratorFeedback = {
    toast: (message: string, type?: ToastType) => void;
    confirm: (options: ConfirmOptions) => Promise<boolean>;
};

export const ModeratorFeedbackContext = createContext<ModeratorFeedback | null>(null);

export function useModeratorFeedback(): ModeratorFeedback {
    const ctx = useContext(ModeratorFeedbackContext);
    if (!ctx) throw new Error('useModeratorFeedback must be used inside <ModeratorFeedbackProvider>');
    return ctx;
}
