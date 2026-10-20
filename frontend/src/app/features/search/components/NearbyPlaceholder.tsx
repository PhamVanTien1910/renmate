import { useState } from 'react';
import { MapPin, X, Loader2, School, Utensils, Hospital, ShoppingBag, Bus, Trees, Shield, ChevronDown, ChevronUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useGeolocation } from '@/app/hooks/useGeolocation';
import type { NearbyPOICategory } from '../types';

interface NearbySearchBlockProps {
    onSearchNearby: (lat: number, lng: number, radius?: number) => void;
    isSearching: boolean;
    results?: Array<{ nearbyPOIs?: Record<string, NearbyPOICategory>; distanceKm?: number }>;
    isLoggedIn: boolean;
}

const RADIUS_OPTIONS = [
    { value: 1, label: '1 km' },
    { value: 2, label: '2 km' },
    { value: 5, label: '5 km' },
    { value: 10, label: '10 km' },
    { value: 20, label: '20 km' },
];

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
    education: <School className="w-3.5 h-3.5" />,
    food: <Utensils className="w-3.5 h-3.5" />,
    healthcare: <Hospital className="w-3.5 h-3.5" />,
    shopping: <ShoppingBag className="w-3.5 h-3.5" />,
    transport: <Bus className="w-3.5 h-3.5" />,
    park: <Trees className="w-3.5 h-3.5" />,
    safety: <Shield className="w-3.5 h-3.5" />,
};

export function NearbyPlaceholder({ onSearchNearby, isSearching, isLoggedIn }: NearbySearchBlockProps) {
    const geo = useGeolocation();
    const { t } = useTranslation();
    const [radius, setRadius] = useState(5);
    const [showDetails, setShowDetails] = useState(false);

    if (!isLoggedIn) return null;

    const handleGetLocationAndSearch = () => {
        if (geo.hasLocation) {
            onSearchNearby(geo.latitude!, geo.longitude!, radius);
            return;
        }

        geo.requestLocation();
    };

    return (
        <div className="mb-6 p-4 sm:p-5 rounded-lg bg-muted/40">
            <h2 className="text-base sm:text-lg font-semibold text-foreground mb-1">
                {t('nearby.title')}
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground mb-3">
                {t('nearby.desc')}
            </p>

            <div className="flex flex-wrap items-center gap-2 mb-3">
                {/* Radius selector */}
                <div className="flex items-center gap-1.5">
                    <label className="text-xs sm:text-sm text-foreground">{t('nearby.radius')}</label>
                    <select
                        value={radius}
                        onChange={(e) => setRadius(Number(e.target.value))}
                        className="h-8 px-2 bg-muted/60 focus:bg-background focus:ring-1 focus:ring-primary rounded-md text-xs sm:text-sm text-foreground transition-colors cursor-pointer"
                    >
                        {RADIUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                    </select>
                </div>

                {/* Find nearby button */}
                <button
                    onClick={handleGetLocationAndSearch}
                    disabled={isSearching || geo.loading}
                    type="button"
                    className="inline-flex items-center gap-1.5 h-8 px-3.5 bg-primary text-primary-foreground rounded-md text-xs sm:text-sm font-medium hover:bg-primary-hover active:scale-[0.98] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                    {geo.loading ? (
                        <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>{t('nearby.gettingLocation')}</span>
                        </>
                    ) : isSearching ? (
                        <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>{t('search.searching')}</span>
                        </>
                    ) : (
                        <>
                            <MapPin className="w-3.5 h-3.5" />
                            <span>{t('nearby.findNearby')}</span>
                        </>
                    )}
                </button>

                {/* Location status */}
                {geo.hasLocation && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 text-xs font-medium">
                        <MapPin className="w-3 h-3" />
                        <span>{t('nearby.locationDetected')}</span>
                        <button
                            type="button"
                            onClick={geo.clearLocation}
                            className="ml-0.5 text-emerald-800 hover:text-emerald-950 transition-colors cursor-pointer"
                            title={t('nearby.clearLocation')}
                            aria-label={t('nearby.clearLocation')}
                        >
                            <X className="w-3 h-3" />
                        </button>
                    </span>
                )}
            </div>

            {/* Error message */}
            {geo.error && (
                <div className="mb-3 px-3 py-2 bg-red-50 rounded-md text-xs sm:text-sm text-red-800">
                    {geo.error}
                </div>
            )}

            {/* POI category legend */}
            <button
                type="button"
                onClick={() => setShowDetails(!showDetails)}
                className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
                {showDetails ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                <span>{t('nearby.showCategories')}</span>
            </button>

            {showDetails && (
                <div className="mt-2 flex flex-wrap gap-1">
                    {Object.entries(CATEGORY_ICONS).map(([key, icon]) => (
                        <span
                            key={key}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-muted text-muted-foreground text-xs"
                        >
                            {icon} {t(`nearby.categories.${key}`)}
                        </span>
                    ))}
                </div>
            )}
        </div>
    );
}
