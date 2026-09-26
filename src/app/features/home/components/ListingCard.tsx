import { EnvironmentOutlined, StarFilled, HeartOutlined, HeartFilled, CheckCircleFilled } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { ImageWithFallback } from '@/app/components/ImageWithFallback';
import { useFavorites } from '@/app/context/useFavorites';

interface Listing {
    id: string;
    image: string;
    title: string;
    price: string;
    area: string;
    location: string;
    rating: number;
    verified: boolean;
}

interface ListingCardProps {
    listing: Listing;
    onClick?: (id: string) => void;
}

export function ListingCard({ listing, onClick }: ListingCardProps) {
    const { t } = useTranslation();
    const { isFavorite, addFavorite, removeFavorite } = useFavorites();
    const favorited = isFavorite(listing.id);

    const handleFavoriteClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (favorited) {
            removeFavorite(listing.id);
        } else {
            addFavorite({
                id: listing.id,
                name: listing.title,
                price: parseFloat(listing.price.replace(/[^0-9]/g, '')),
                area: parseFloat(listing.area),
                address: listing.location,
                image: listing.image,
                available: true,
            });
        }
    };

    const HeartIcon = favorited ? HeartFilled : HeartOutlined;

    return (
        <article
            className="group/card bg-card border border-border rounded-2xl overflow-hidden card-elevation-rest card-elevation-hover cursor-pointer flex flex-col h-full"
            onClick={() => onClick?.(listing.id)}
        >
            {/* Image Section - Fixed Aspect Ratio 16:10 */}
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted/30">
                <ImageWithFallback
                    src={listing.image}
                    alt={listing.title}
                    className="w-full h-full object-cover group-hover/card:scale-105 transition-transform duration-300"
                />
                
                {/* Badges Overlay */}
                <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none">
                    {listing.verified ? (
                        <span className="inline-flex items-center gap-1 bg-white/95 backdrop-blur-md text-primary text-xs font-semibold px-2.5 py-1 rounded-lg shadow-sm border border-primary/20 pointer-events-auto">
                            <CheckCircleFilled className="text-primary text-xs" />
                            {t('listing.verified')}
                        </span>
                    ) : <span />}

                    <button
                        type="button"
                        onClick={handleFavoriteClick}
                        className="w-9 h-9 rounded-full bg-white/90 backdrop-blur-md shadow-sm hover:shadow-md hover:bg-white flex items-center justify-center transition-all pointer-events-auto touch-manipulation focus:outline-none focus:ring-2 focus:ring-primary"
                        aria-label={favorited ? t('listing.unfavorite') : t('listing.favorite')}
                    >
                        <HeartIcon className={favorited ? 'text-red-500 text-base' : 'text-foreground/70 hover:text-red-500 text-base transition-colors'} />
                    </button>
                </div>
            </div>

            {/* Card Body */}
            <div className="p-4 flex flex-col flex-1 justify-between gap-2.5">
                <div>
                    {/* Price and Rating */}
                    <div className="flex items-baseline justify-between gap-2 mb-1.5">
                        <div className="flex items-baseline gap-1">
                            <span className="font-heading font-extrabold text-lg sm:text-xl text-[#D9381E]">
                                {listing.price}
                            </span>
                            <span className="text-xs text-muted-foreground font-medium">/{t('listing.perMonth')}</span>
                        </div>
                        {listing.rating > 0 && (
                            <div className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200/60 shrink-0">
                                <StarFilled className="text-amber-500 text-xs" />
                                <span>{listing.rating}</span>
                            </div>
                        )}
                    </div>

                    {/* Title */}
                    <h3 className="font-heading font-bold text-base text-foreground leading-snug line-clamp-2 group-hover/card:text-primary transition-colors mb-2">
                        {listing.title}
                    </h3>

                    {/* Location */}
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <EnvironmentOutlined className="shrink-0 text-primary/70" />
                        <span className="truncate">{listing.location}</span>
                    </div>
                </div>

                {/* Spec Tag Footer */}
                <div className="pt-2.5 border-t border-border/60 flex items-center justify-between text-xs text-muted-foreground">
                    <span className="font-medium bg-muted/60 px-2.5 py-1 rounded-md text-foreground/80">
                        📏 {listing.area}
                    </span>
                    <span className="text-primary font-semibold text-xs group-hover/card:translate-x-0.5 transition-transform flex items-center gap-1">
                        Chi tiết →
                    </span>
                </div>
            </div>
        </article>
    );
}
