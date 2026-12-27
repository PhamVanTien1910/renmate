import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MapPin, Maximize, Star, Heart, Navigation, School, Utensils, Hospital, ShoppingBag, Bus, Trees, Shield } from 'lucide-react';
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

    const matchPercent = room.clipSimilarity != null && room.clipSimilarity > 0
        ? Math.round(room.clipSimilarity)
        : room.matchScore != null && room.matchScore > 0
            ? Math.round(room.matchScore)
            : null;

    return (
        <div className="bg-card rounded-lg overflow-hidden flex flex-col justify-between transition-colors group">
            {/* Image & Badges */}
            <div className="relative aspect-[16/10] overflow-hidden bg-muted">
                <ImageWithFallback
                    src={room.image}
                    alt={room.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />

                {onToggleFavorite && (
                    <button
                        type="button"
                        onClick={() => onToggleFavorite(room.id)}
                        className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-background/80 hover:bg-background flex items-center justify-center transition-colors cursor-pointer"
                        aria-label={t('pub.search.saveFavoriteAria')}
                    >
                        <Heart
                            className={`w-3.5 h-3.5 transition-colors ${
                                isFavorite ? 'fill-red-500 text-red-500' : 'text-muted-foreground'
                            }`}
                        />
                    </button>
                )}

                {/* Available + Match */}
                <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1">
                    <span
                        className={`px-2 py-0.5 rounded-md text-xs font-medium ${
                            room.isNearlyAvailable
                                ? 'bg-amber-50 text-amber-800'
                                : room.available
                                    ? 'bg-emerald-50 text-emerald-800'
                                    : 'bg-muted text-muted-foreground'
                        }`}
                    >
                        {room.isNearlyAvailable
                            ? (room.daysUntilAvailable != null
                                ? t('pub.search.nearlyAvailableDays', { days: room.daysUntilAvailable })
                                : t('pub.search.nearlyAvailable'))
                            : room.available
                                ? t('listing.available')
                                : t('listing.rented')}
                    </span>

                    {matchPercent != null && (
                        <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-background/90 text-foreground tabular-nums">
                            {t('pub.search.matchPercent', { percent: matchPercent })}
                        </span>
                    )}
                </div>
            </div>

            {/* Content */}
            <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div className="space-y-2">
                    {/* Title */}
                    <h3 className="text-sm sm:text-base font-semibold text-foreground line-clamp-1 mb-0">
                        <T>{room.title}</T>
                    </h3>

                    {/* Location */}
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate"><T>{room.location}</T></span>
                        {room.distanceKm != null && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-md bg-muted text-muted-foreground text-xs font-medium shrink-0 tabular-nums">
                                <Navigation className="w-3 h-3" />
                                {room.distanceKm < 1
                                    ? `${Math.round(room.distanceKm * 1000)}m`
                                    : `${room.distanceKm.toFixed(1)}km`}
                            </span>
                        )}
                    </div>

                    {/* Specs: Area, Rating, Room Type */}
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1 tabular-nums">
                            <Maximize className="w-3.5 h-3.5" />
                            <span>{room.area}m²</span>
                        </div>
                        <div className="flex items-center gap-1 tabular-nums">
                            <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                            <span>{room.rating ? room.rating.toFixed(1) : '—'}</span>
                        </div>
                        <span className="text-muted-subtle">·</span>
                        <span className="truncate"><T>{getRoomTypeLabel(room.roomType)}</T></span>
                    </div>

                    {/* Amenities chips */}
                    {room.amenities.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-0.5">
                            {room.amenities.slice(0, 3).map((amenity) => (
                                <span
                                    key={amenity}
                                    className="px-2 py-0.5 rounded-md bg-muted/60 text-xs text-muted-foreground"
                                >
                                    <T>{amenity}</T>
                                </span>
                            ))}
                            {room.amenities.length > 3 && (
                                <span className="px-2 py-0.5 rounded-md bg-muted/60 text-xs text-muted-foreground">
                                    +{room.amenities.length - 3}
                                </span>
                            )}
                        </div>
                    )}

                    {/* POIs */}
                    {room.nearbyPOIs && Object.keys(room.nearbyPOIs).length > 0 && (
                        <div className="flex flex-wrap gap-1">
                            {Object.entries(room.nearbyPOIs).slice(0, 2).map(([key, cat]) => (
                                <span
                                    key={key}
                                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-muted/50 text-xs text-muted-foreground"
                                >
                                    {POI_ICONS[key] || <MapPin className="w-3 h-3" />}
                                    <T>{cat.label}</T> ({cat.count})
                                </span>
                            ))}
                        </div>
                    )}

                    {/* Other rooms in rental */}
                    {room.otherRoomsInRental && room.otherRoomsInRental.length > 0 && (
                        <div className="pt-1 space-y-1">
                            <p className="text-xs text-muted-foreground mb-0">{t('listing.otherRoomsInRental')}</p>
                            <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                                {room.otherRoomsInRental.map((r) => (
                                    <Link
                                        key={r.id}
                                        to={`/rental/${room.rentalId}?room=${r.id}`}
                                        className="shrink-0 flex items-center gap-1.5 p-1 rounded-md bg-muted/40 hover:bg-muted transition-colors no-underline text-foreground"
                                    >
                                        <ImageWithFallback src={r.image} alt={r.roomName || t('roomDetail.defaultRoomTitle')} className="w-7 h-7 rounded-sm object-cover" />
                                        <span className="text-xs font-medium tabular-nums pr-1">{formatPrice(r.price)}</span>
                                    </Link>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Price & CTA */}
                <div className="pt-2 flex items-end justify-between gap-2">
                    <div>
                        <span className="text-base sm:text-lg font-bold text-price tabular-nums block">
                            {formatPrice(room.price)}
                        </span>
                        <span className="text-xs text-muted-foreground">
                            {t('listing.perMonth')}
                        </span>
                    </div>

                    <button
                        type="button"
                        onClick={() => onViewDetails?.(room.id)}
                        className="h-8 px-3.5 bg-primary text-primary-foreground rounded-md text-xs font-medium hover:bg-primary-hover active:scale-[0.98] transition-colors cursor-pointer"
                    >
                        {t('listing.viewDetail')}
                    </button>
                </div>
            </div>
        </div>
    );
}
