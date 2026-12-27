import { EnvironmentOutlined, StarFilled, HeartOutlined, HeartFilled, CheckCircleFilled } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { message } from 'antd';
import { ImageWithFallback } from '@/app/components/ImageWithFallback';
import { T } from '@/app/components/T';
import { useFavorites } from '@/app/context/useFavorites';
import { useAuth } from '@/app/context/useAuth';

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
    const navigate = useNavigate();
    const { user, accessToken } = useAuth();
    const { isFavorite, addFavorite, removeFavorite } = useFavorites();
    const favorited = isFavorite(listing.id);

    const handleFavoriteClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (!user || !accessToken) {
            message.warning(t('pub.common.loginToFavorite'));
            navigate('/login');
            return;
        }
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
            className="group/card bg-card border border-border rounded-lg overflow-hidden card-elevation-hover cursor-pointer flex flex-col h-full"
            onClick={() => onClick?.(listing.id)}
        >
            {/* Image Section - Fixed Aspect Ratio 16:10 */}
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
                <ImageWithFallback
                    src={listing.image}
                    alt={listing.title}
                    className="w-full h-full object-cover"
                />
                
                {/* Badges Overlay */}
                <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none">
                    {listing.verified ? (
                        <span className="inline-flex items-center gap-1 bg-card text-foreground text-xs font-medium px-2 py-0.5 rounded-full pointer-events-auto">
                            <CheckCircleFilled className="text-primary text-xs" />
                            {t('listing.verified')}
                        </span>
                    ) : <span />}

                    <button
                        type="button"
                        onClick={handleFavoriteClick}
                        className="w-8 h-8 rounded-full bg-white/90 dark:bg-card/90 hover:bg-white dark:hover:bg-card border border-border/40 shadow-xs flex items-center justify-center transition-transform active:scale-90 pointer-events-auto touch-manipulation focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer"
                        title={favorited ? t('listing.unfavorite') : t('listing.favorite')}
                        aria-label={favorited ? t('listing.unfavorite') : t('listing.favorite')}
                    >
                        <HeartIcon
                            style={{ color: favorited ? '#ef4444' : undefined }}
                            className={`text-base transition-colors ${favorited ? '!text-red-500 text-red-500' : 'text-muted-foreground hover:text-red-500'}`}
                        />
                    </button>
                </div>
            </div>

            {/* Card Body */}
            <div className="p-4 flex flex-col flex-1 justify-between gap-2.5">
                <div>
                    {/* Price and Rating */}
                    <div className="flex items-baseline justify-between gap-2 mb-1.5">
                        <div className="flex items-baseline gap-1">
                            <span className="font-bold text-lg text-price tabular-nums">
                                {listing.price}
                            </span>
                            <span className="text-xs text-muted-foreground font-medium">/{t('listing.perMonth')}</span>
                        </div>
                        {listing.rating > 0 && (
                            <div className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 shrink-0">
                                <StarFilled className="text-amber-500 text-xs" />
                                <span>{listing.rating}</span>
                            </div>
                        )}
                    </div>

                    {/* Title */}
                    <h3 className="font-semibold text-base text-foreground leading-snug line-clamp-2 group-hover/card:text-primary transition-colors mb-2">
                        <T>{listing.title}</T>
                    </h3>

                    {/* Location */}
                    <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                        <EnvironmentOutlined className="shrink-0" />
                        <span className="truncate"><T>{listing.location}</T></span>
                    </div>
                </div>

                {/* Spec Tag Footer */}
                <div className="text-sm text-muted-foreground">
                    {listing.area}
                </div>
            </div>
        </article>
    );
}
