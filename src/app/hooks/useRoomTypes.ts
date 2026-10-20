import { useState, useEffect } from 'react';
import { getPublicRoomTypesRequest } from '@/lib/api';

export function useRoomTypes() {
    const [options, setOptions] = useState<Array<{ value: string; label: string }>>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        getPublicRoomTypesRequest()
            .then((res) => {
                const raw = (res.data as unknown[]) || [];
                const labelMap: Record<string, string> = {
                    single: 'Phòng riêng',
                    private: 'Phòng riêng',
                    shared: 'Phòng ghép',
                    studio: 'Studio',
                    apartment: 'Căn hộ',
                };
                const normalized = raw.map((item) => {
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
                        label: obj.label || labelMap[val] || obj.value || '',
                    };
                });
                setOptions(normalized);
            })
            .catch((e) => setError(e?.message || 'Lỗi tải loại phòng'))
            .finally(() => setLoading(false));
    }, []);

    return { options, loading, error };
}
