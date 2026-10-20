import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MapPin, Maximize, Star, Heart, Target, Navigation, School, Utensils, Hospital, ShoppingBag, Bus, Trees, Shield, Eye } from 'lucide-react';
import type { Room } from '../types';
import { formatPrice, getRoomTypeLabel } from '../utils';
import { ImageWithFallback } from '@/app/components/ImageWithFallback';
import { T } from '@/app/components/T';

const POI_ICONS: Record<string, React.ReactNode> = {
    education: <School className="w-3 h-3" />,
    food: <Utensils className="w-3 h-3" />,
    healthcare: <Hospital className="w-3 h-3" />,
    shopping: <ShoppingBag className="w-3 h-3" />,
    transport: <Bus className="w-3 h-3" />,
    park: <Trees className="w-3 h-3" />,
    safety: <Shield className="w-3 h-3" />,
};

interface SearchResultCardProps {
    room: Room;
    isFavorite?: boolean;
    onToggleFavorite?: (roomId: string) => void;
    onViewDetails?: (roomId: string) => void;
}

export function SearchResultCard({
    room,
    isFavorite = false,
    onToggleFavorite,
    onViewDetails,
}: SearchResultCardProps) {
    const { t } = useTranslation();
    return (
        <div className="bg-card rounded-lg overflow-hidden border border-border">
            <div className="relative aspect-[16/10] overflow-hidden bg-muted">
                <ImageWithFallback
                    src={room.image}
                    alt={room.title}
                    className="w-full h-full object-cover"
                />

                {onToggleFavorite && (
                    <button
                        type="button"
                        onClick={() => onToggleFavorite(room.id)}
                        className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-card hover:bg-muted flex items-center justify-center transition-colors"
                    >
                        <Heart
                            className={`w-4 h-4 transition-colors ${isFavorite ? 'fill-red-500 text-red-500' : 'text-muted-foreground'}`}
                        />
                    </button>
                )}

                {/* Available + Match Score + CLIP Similarity */}
                <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
                    <span
                        className={`px-2 py-0.5 rounded-full text-xs font-medium ${room.isNearlyAvailable
                            ? 'bg-amber-50 text-amber-800'
                            : room.available
                                ? 'bg-emerald-50 text-emerald-800'
                                : 'bg-muted text-muted-foreground'
                            }`}
                    >
                        {room.isNearlyAvailable
                            ? `Sắp trống${room.daysUntilAvailable != null ? ` (${room.daysUntilAvailable} ngày)` : ''}`
                            : room.available
                                ? t('listing.available')
                                : t('listing.rented')}
                    </span>
                    {room.clipSimilarity != null && room.clipSimilarity > 0 && (
                        <span
                            className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-card text-foreground tabular-nums"
                            title={`CLIP visual similarity: ${room.clipSimilarity.toFixed(1)}%`}
                        >
                            <Eye className="w-3 h-3" />
                            {room.clipSimilarity.toFixed(1)}%
                        </span>
                    )}
                    {room.matchScore != null && room.matchScore > 0 && room.clipSimilarity == null && (
                        <span
                            className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-card text-foreground tabular-nums"
                            title={`Match score: ${Math.round(room.matchScore)}%`}
                        >
                            <Target className="w-3 h-3" />
                            {Math.round(room.matchScore)}%
                        </span>
                    )}
                </div>
            </div>

            {/* Content */}
            <div className="p-4 space-y-2.5">
                {/* Title */}
                <h3 className="text-base! font-semibold text-foreground line-clamp-2 mb-0">
                    <T>{room.title}</T>
                </h3>

                {/* Location + Distance */}
                <div className="flex items-center gap-2 text-muted-foreground">
                    <MapPin className="w-4 h-4 shrink-0" />
                    <span className="text-sm truncate"><T>{room.location}</T></span>
                    {room.distanceKm != null && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-muted text-muted-foreground text-xs font-medium shrink-0 tabular-nums">
                            <Navigation className="w-3 h-3" />
                            {room.distanceKm < 1
                                ? `${Math.round(room.distanceKm * 1000)}m`
                                : `${room.distanceKm.toFixed(1)}km`}
                        </span>
                    )}
                </div>

                {/* Details */}
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                        <Maximize className="w-4 h-4" />
                        <span>{room.area}m²</span>
                    </div>
                    <div className="flex items-center gap-1">
                        <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                        <span>{room.rating ? room.rating.toFixed(1) : '—'}</span>
                    </div>
                </div>

                {/* Room Type Badge */}
                <span className="inline-block px-2 py-0.5 rounded-full bg-muted text-xs font-medium text-muted-foreground">
                    <T>{getRoomTypeLabel(room.roomType)}</T>
                </span>

                {/* Amenities */}
                <div className="flex flex-wrap gap-1.5">
                    {room.amenities.slice(0, 3).map((amenity) => (
                        <div
                            key={amenity}
                            className="inline-flex items-center px-2 py-0.5 rounded-full bg-muted text-xs text-muted-foreground"
                        >
                            <T>{amenity}</T>
                        </div>
                    ))}
                    {room.amenities.length > 3 && (
                        <div className="inline-flex items-center px-2 py-0.5 rounded-full bg-muted text-xs text-muted-foreground">
                            +{room.amenities.length - 3} {t('listing.amenitiesMore')}
                        </div>
                    )}
                </div>

                {/* Nearby POIs */}
                {room.nearbyPOIs && Object.keys(room.nearbyPOIs).length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                        {Object.entries(room.nearbyPOIs).map(([key, cat]) => (
                            <span
                                key={key}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-muted text-xs text-muted-foreground"
                            >
                                {POI_ICONS[key] || <MapPin className="w-3 h-3" />}
                                <T>{cat.label}</T> ({cat.count})
                            </span>
                        ))}
                    </div>
                )}

                {/* Other rooms in same rental */}
                {room.otherRoomsInRental && room.otherRoomsInRental.length > 0 && (
                    <div className="space-y-2">
                        <p className="text-xs font-medium text-muted-foreground">{t('listing.otherRoomsInRental')}</p>
                        <div className="flex gap-2 overflow-x-auto pb-1">
                            {room.otherRoomsInRental.map((r) => (
                                <Link
                                    key={r.id}
                                    to={`/rental/${room.rentalId}?room=${r.id}`}
                                    className="flex-shrink-0 w-20 rounded-md overflow-hidden border border-border hover:border-primary/50 transition-colors"
                                >
                                    <ImageWithFallback src={r.image} alt={r.roomName || 'Phòng'} className="w-20 h-14 object-cover" />
                                    <div className="p-1.5 text-center">
                                        <p className="text-xs font-medium truncate">{formatPrice(r.price)}</p>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </div>
                )}

                {/* Price */}
                <div className="pt-2.5">
                    <div className="flex items-end justify-between gap-2.5">
                        <div>
                            <p className="text-xl font-bold text-price tabular-nums mb-0">{formatPrice(room.price)}</p>
                            <p className="text-xs text-muted-foreground mb-0">{t('listing.perMonth')}</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => onViewDetails?.(room.id)}
                            className="h-8 px-3 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary-hover transition-colors cursor-pointer"
                        >
                            {t('listing.viewDetail')}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
