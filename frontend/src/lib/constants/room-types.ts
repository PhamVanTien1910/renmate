import i18n from '@/i18n';

// Shared room type definitions. Single source of truth for FE room type options and labels.

export function getRoomTypeOptions(t = i18n.t.bind(i18n)) {
    return [
        { value: '', label: t('shared.roomTypes.allPlaceholder') },
        { value: 'single', label: t('shared.roomTypes.single') },
        { value: 'double', label: t('shared.roomTypes.double') },
        { value: 'studio', label: t('shared.roomTypes.studio') },
        { value: 'apartment', label: t('shared.roomTypes.apartment') },
    ];
}

export const ROOM_TYPE_OPTIONS = [
    { value: '', label: i18n.t('shared.roomTypes.allPlaceholder') },
    { value: 'single', label: i18n.t('shared.roomTypes.single') },
    { value: 'double', label: i18n.t('shared.roomTypes.double') },
    { value: 'studio', label: i18n.t('shared.roomTypes.studio') },
    { value: 'apartment', label: i18n.t('shared.roomTypes.apartment') },
] as const;

const ROOM_TYPE_KEYS: Record<string, string> = {
    single: 'shared.roomTypes.single',
    double: 'shared.roomTypes.double',
    studio: 'shared.roomTypes.studio',
    apartment: 'shared.roomTypes.apartment',
    PRIVATE: 'shared.roomTypes.single',
    SHARED: 'shared.roomTypes.double',
    STUDIO: 'shared.roomTypes.studio',
    APARTMENT: 'shared.roomTypes.apartment',
};

export function getRoomTypeLabel(value: string, t = i18n.t.bind(i18n)): string {
    const key = ROOM_TYPE_KEYS[value];
    return key ? t(key) : value;
}
