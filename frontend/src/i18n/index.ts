import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import vi from './locales/vi.json';
import en from './locales/en.json';
import publicVi from './locales/modules/public.vi.json';
import publicEn from './locales/modules/public.en.json';
import tenantVi from './locales/modules/tenant.vi.json';
import tenantEn from './locales/modules/tenant.en.json';
import landlordVi from './locales/modules/landlord.vi.json';
import landlordEn from './locales/modules/landlord.en.json';
import adminModVi from './locales/modules/adminMod.vi.json';
import adminModEn from './locales/modules/adminMod.en.json';

export const defaultNS = 'translation';

export const supportedLngs = ['vi', 'en'] as const;
export type SupportedLng = (typeof supportedLngs)[number];

type PlainObject = Record<string, unknown>;

function isPlainObject(v: unknown): v is PlainObject {
    return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

function deepMerge(target: PlainObject, ...sources: PlainObject[]): PlainObject {
    const out: PlainObject = { ...target };
    for (const src of sources) {
        if (!isPlainObject(src)) continue;
        for (const [key, val] of Object.entries(src)) {
            if (isPlainObject(val) && isPlainObject(out[key])) {
                out[key] = deepMerge(out[key] as PlainObject, val);
            } else {
                out[key] = val;
            }
        }
    }
    return out;
}

const viResources = deepMerge(vi as PlainObject, publicVi, tenantVi, landlordVi, adminModVi);
const enResources = deepMerge(en as PlainObject, publicEn, tenantEn, landlordEn, adminModEn);

i18n.use(initReactI18next).init({
    resources: {
        vi: { [defaultNS]: viResources },
        en: { [defaultNS]: enResources },
    },
    lng: 'vi',
    fallbackLng: 'vi',
    supportedLngs: supportedLngs as unknown as string[],
    defaultNS,
    interpolation: {
        escapeValue: false,
    },
});

export default i18n;
