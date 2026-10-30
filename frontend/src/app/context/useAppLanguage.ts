// Hook kept separate so LanguageContext.tsx stays component-only (Fast Refresh).
import { useContext } from 'react';
import { LanguageContext, type LanguageContextValue, type AppLanguage } from './language-context-ref';

export type { AppLanguage, LanguageContextValue };

export function useAppLanguage(): LanguageContextValue {
    const ctx = useContext(LanguageContext);
    if (!ctx) throw new Error('useAppLanguage must be used inside <LanguageProvider>');
    return ctx;
}
