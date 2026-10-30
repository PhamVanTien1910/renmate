// Language context + types, in a separate file to avoid circular imports (Fast Refresh).
import { createContext } from 'react';

export type AppLanguage = 'vi' | 'en';

export interface LanguageContextValue {
    language: AppLanguage;
    isTranslating: boolean;
    switchLanguage: (lang: AppLanguage) => Promise<void>;
    tDyn: (text: string | null | undefined) => string;
    registerText: (text: string) => void;
    unregisterText: (text: string) => void;
}

export const LanguageContext = createContext<LanguageContextValue | null>(null);
