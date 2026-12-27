import { useState, useCallback, useRef } from 'react';
import i18n from '@/i18n';

interface GeolocationState {
    latitude: number | null;
    longitude: number | null;
    accuracy: number | null;
    loading: boolean;
    error: string | null;
    supported: boolean;
    permitted: boolean | null;
}

interface UseGeolocationReturn extends GeolocationState {
    requestLocation: () => void;
    clearLocation: () => void;
    hasLocation: boolean;
}

export function useGeolocation(): UseGeolocationReturn {
    const supported = typeof navigator !== 'undefined' && 'geolocation' in navigator;
    const watchIdRef = useRef<number | null>(null);

    const [state, setState] = useState<GeolocationState>({
        latitude: null,
        longitude: null,
        accuracy: null,
        loading: false,
        error: null,
        supported,
        permitted: null,
    });

    const requestLocation = useCallback(() => {
        if (!supported) {
            setState((prev) => ({ ...prev, error: i18n.t('shared.geo.unsupported'), permitted: false }));
            return;
        }

        setState((prev) => ({ ...prev, loading: true, error: null }));

        navigator.geolocation.getCurrentPosition(
            (position) => {
                setState({
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude,
                    accuracy: position.coords.accuracy,
                    loading: false,
                    error: null,
                    supported: true,
                    permitted: true,
                });
            },
            (err) => {
                let errorMessage: string;
                switch (err.code) {
                    case err.PERMISSION_DENIED:
                        errorMessage = i18n.t('shared.geo.denied');
                        break;
                    case err.POSITION_UNAVAILABLE:
                        errorMessage = i18n.t('shared.geo.unavailable');
                        break;
                    case err.TIMEOUT:
                        errorMessage = i18n.t('shared.geo.timeout');
                        break;
                    default:
                        errorMessage = i18n.t('shared.geo.unknown');
                }
                setState((prev) => ({
                    ...prev,
                    loading: false,
                    error: errorMessage,
                    permitted: err.code === err.PERMISSION_DENIED ? false : prev.permitted,
                }));
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 5 * 60 * 1000, // cache for 5 minutes
            },
        );
    }, [supported]);

    const clearLocation = useCallback(() => {
        if (watchIdRef.current != null) {
            navigator.geolocation.clearWatch(watchIdRef.current);
            watchIdRef.current = null;
        }
        setState({
            latitude: null,
            longitude: null,
            accuracy: null,
            loading: false,
            error: null,
            supported,
            permitted: null,
        });
    }, [supported]);

    return {
        ...state,
        requestLocation,
        clearLocation,
        hasLocation: state.latitude != null && state.longitude != null,
    };
}
