import { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { getPublicRoomTypesRequest } from '@/lib/api';

export function useRoomTypes() {
    const { t } = useTranslation();
    const [rawItems, setRawItems] = useState<unknown[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        getPublicRoomTypesRequest()
            .then((res) => {
                setRawItems((res.data as unknown[]) || []);
            })
            .catch((e) => setError(e?.message || t('shared.hooks.roomTypesError')))
            .finally(() => setLoading(false));
    }, [t]);

    const options = useMemo(() => {
        const labelMap: Record<string, string> = {
            single: t('shared.roomTypes.private'),
            private: t('shared.roomTypes.private'),
            shared: t('shared.roomTypes.shared'),
            studio: t('shared.roomTypes.studio'),
            apartment: t('shared.roomTypes.apartment'),
        };
        return rawItems.map((item) => {
            if (typeof item === 'string') {
                const val = item.toLowerCase();
                return {
                    value: val,
                    label: labelMap[val] || item,
                };
            }
            const obj = item as { value?: string; label?: string; name?: string };
            const val = (obj.value || obj.name || '').toLowerCase();
            return {
                value: obj.value || val,
                label: labelMap[val] || obj.label || obj.value || '',
            };
        });
    }, [rawItems, t]);

    return { options, loading, error };
}
