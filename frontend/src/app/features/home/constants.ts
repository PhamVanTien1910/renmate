import type { TFunction } from 'i18next';

export function getPriceOptions(t: TFunction) {
    return [
        { value: '', label: t('pub.home.priceOptions.any') },
        { value: '0-3', label: t('pub.home.priceOptions.lt3') },
        { value: '3-5', label: t('pub.home.priceOptions.3to5') },
        { value: '5-8', label: t('pub.home.priceOptions.5to8') },
        { value: '8+', label: t('pub.home.priceOptions.8plus') },
    ];
}
