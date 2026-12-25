import { useMemo, useState, useEffect, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { Button } from 'antd';
import {
    Header,
    Footer,
    SearchForm,
    HeroSlideshow,
    PopularAreasCard,
    WhyRentMate,
} from './components';
import type { SearchFilters } from './components';
import { usePublicRentals } from './hooks/usePublicRentals';
import { usePopularAreas } from './hooks/usePopularAreas';
import { useRecommendedRooms, type RecommendedRoom } from './hooks/useRecommendedRooms';
import { ImageWithFallback } from '@/app/components/ImageWithFallback';
import { RoomFavoriteButton } from '@/app/components/RoomFavoriteButton';
import { T } from '@/app/components/T';
import type { FavoriteRoom } from '@/app/context/favorites-context';
import { MapPin, ChevronRight, ArrowRight, ShieldCheck, Clock, SlidersHorizontal } from 'lucide-react';
import { buildSearchUrl } from '@/lib/utils/searchUrlBuilder';
import { getPublicRoomsRequest, getPublicSiteConfigRequest, type PublicRoomItem, type PublicSiteConfig } from '@/lib/api';
import { mapPublicRoomToFavorite } from '@/lib/utils/mapPublicRoomToFavorite';
import { useAuth } from '@/app/context/useAuth';

const HOME_PAGE_RENTALS_LIMIT = 20;
const HERO_SLIDES_COUNT = 10;
const FEATURED_COUNT = 8;
const HOME_DEFAULT_SECTIONS = ['hero', 'aiFeature', 'featuredRooms', 'recommendedRooms', 'popularAreas', 'whyRentMate'];

function favoriteFromRecommended(room: RecommendedRoom): FavoriteRoom {
    const loc = room.location;
    const locationStr = loc
        ? [loc.district, loc.city].filter(Boolean).join(', ') || loc.address || ''
        : '';
    return {
        id: room.id,
        name: room.title,
        price: room.price,
        area: room.area ?? 0,
        address: locationStr,
        image: room.images?.[0] || '',
        available: true,
    };
}

export function HomePage() {
    const navigate = useNavigate();
    const { t } = useTranslation();
    const { user } = useAuth();
    const isLandlord = user?.role === 'LANDLORD';
    const { rentals } = usePublicRentals({ limit: HOME_PAGE_RENTALS_LIMIT });

    const heroRentals = useMemo(() => rentals.slice(0, HERO_SLIDES_COUNT), [rentals]);
    const popularAreas = usePopularAreas(rentals, 6);
    const [featuredRooms, setFeaturedRooms] = useState<PublicRoomItem[]>([]);
    const [featuredRoomsLoading, setFeaturedRoomsLoading] = useState(true);
    const [siteConfig, setSiteConfig] = useState<PublicSiteConfig | null>(null);
    const [loadLowerDeferred, setLoadLowerDeferred] = useState(false);

    // Recommended Rooms hook, truyền flag để báo là khoan tải dữ liệu
    const { rooms: recommendedRooms, hint: recommendHint, loading: recommendLoading, isLoggedIn } = useRecommendedRooms({ skip: !loadLowerDeferred });

    useEffect(() => {
        // Trì hoãn load các API bên dưới (Lazy Load) để ưu tiên show Header và Banner Hero đầu tiên
        const timer = setTimeout(() => setLoadLowerDeferred(true), 500);
        const handleScroll = () => setLoadLowerDeferred(true);
        window.addEventListener('scroll', handleScroll, { once: true, passive: true });

        return () => {
            clearTimeout(timer);
            window.removeEventListener('scroll', handleScroll);
        };
    }, []);

    useEffect(() => {
        // System Config thường nhanh và quan trọng cho setup UI layout, nên có thể load bình thường
        getPublicSiteConfigRequest()
            .then((res) => setSiteConfig(res.data || null))
            .catch(() => setSiteConfig(null));
    }, []);

    useEffect(() => {
        if (!loadLowerDeferred) return; // Đợi Lazy Load bật

        getPublicRoomsRequest({ limit: FEATURED_COUNT })
            .then((res) => setFeaturedRooms(res.data || []))
            .catch(() => setFeaturedRooms([]))
            .finally(() => setFeaturedRoomsLoading(false));
    }, [loadLowerDeferred]);

    const isSectionEnabled = (key: string) => {
        const configured = siteConfig?.homeLayout?.sections;
        if (!configured || configured.length === 0) {
            return HOME_DEFAULT_SECTIONS.includes(key);
        }
        const item = configured.find((section) => section.key === key);
        return item ? item.enabled !== false : true;
    };

    const banner = siteConfig?.homeBanner;
    const bannerEnabled = banner?.enabled !== false;
    const heroTitle = bannerEnabled && banner?.title?.trim() ? banner.title.trim() : t('home.heroTitle');
    const heroSubtitle = bannerEnabled && banner?.subtitle?.trim() ? banner.subtitle.trim() : t('home.heroSubtitle');

    const handleSearch = (query: string, filters: SearchFilters, activeTab: 'rooms' | 'rentals' = 'rooms') => {
        const url = buildSearchUrl(query, filters);
        // When the form is submitted with no criteria, go to the listing page (/rooms or /browse) instead of detailed search.
        if (url === '/search') {
            navigate(activeTab === 'rentals' ? '/browse' : '/rooms');
            return;
        }
        navigate(url);
    };

    const handleLogin = () => navigate('/login');
    const handleRegister = () => navigate('/register');
    const handleRoomClick = (id: string) => navigate(`/room/${id}`);

    return (
        <div className="min-h-dvh bg-background">
            <Header onLogin={handleLogin} onRegister={handleRegister} />

            {isSectionEnabled('hero') && (
                <HeroSlideshow
                    rentals={heroRentals}
                    customImageUrl={bannerEnabled ? banner?.imageUrl || undefined : undefined}
                    ctaText={bannerEnabled ? banner?.ctaText || undefined : undefined}
                    ctaLink={bannerEnabled ? banner?.ctaLink || undefined : undefined}
                >
                    <div className="text-center mb-2 max-w-3xl mx-auto">
                        <h1 className="text-white text-2xl lg:text-4xl font-semibold mb-2.5">
                            {heroTitle}
                        </h1>
                        <p className="text-white text-base max-w-xl mx-auto mb-0">
                            {heroSubtitle}
                        </p>
                    </div>
                    <div className="w-full max-w-4xl">
                        <SearchForm onSearch={handleSearch} onLogin={handleLogin} hideRoommates={isLandlord} />
                    </div>
                </HeroSlideshow>
            )}

            {!isLandlord && isSectionEnabled('aiFeature') && (
                <section className={SECTION_CLASS}>
                    <div data-ui className="bg-card border border-border/80 rounded-xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
                        <div className="space-y-2 max-w-2xl">
                            <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-foreground m-0">
                                Tìm bạn ở ghép bằng hệ thống lọc hiện đại
                            </h2>
                            <p className="text-sm text-muted-foreground leading-relaxed m-0">
                                Hệ thống hiện đại phân tích tính cách, thói quen sinh hoạt để tìm roommate phù hợp nhất với bạn.
                            </p>
                            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-muted text-foreground font-medium">
                                    <Clock className="w-3.5 h-3.5 text-primary" />
                                    Giờ giấc sinh hoạt
                                </span>
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-muted text-foreground font-medium">
                                    <SlidersHorizontal className="w-3.5 h-3.5 text-primary" />
                                    Thói quen & Vệ sinh
                                </span>
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-muted text-foreground font-medium">
                                    <ShieldCheck className="w-3.5 h-3.5 text-primary" />
                                    Hồ sơ xác thực
                                </span>
                            </div>
                        </div>

                        <div className="shrink-0 flex items-center">
                            <button
                                type="button"
                                onClick={() => navigate('/roommate')}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-primary hover:bg-primary-hover text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer"
                            >
                                <span>Tìm bạn ở ghép ngay</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    </div>
                </section>
            )}

            {isSectionEnabled('featuredRooms') && (
                <section className={SECTION_CLASS}>
                    <SectionHeader
                        title={t('home.featuredTitle')}
                        subtitle={t('home.featuredSubtitleExplore')}
                        action={<ViewAllLink label={t('home.viewAll')} onClick={() => navigate('/rooms')} />}
                    />
                    {featuredRoomsLoading ? (
                        <RoomGridSkeleton />
                    ) : featuredRooms.length === 0 ? (
                        <EmptyBox message={t('home.noFeatured')} actionLabel={t('home.viewAll')} onAction={() => navigate('/rooms')} />
                    ) : (
                        <div className={GRID_CLASS}>
                            {featuredRooms.map((room) => {
                                const loc = room.rental?.location;
                                const locationStr = loc ? [loc.district, loc.city].filter(Boolean).join(', ') : '—';
                                const name = room.roomName || room.title || t('home.suggestions');
                                return (
                                    <RoomCard
                                        key={room.id}
                                        name={name}
                                        image={room.images?.[0]}
                                        priceLabel={formatPrice(room.price, t)}
                                        location={locationStr}
                                        favorite={mapPublicRoomToFavorite(room, name, locationStr)}
                                        onClick={() => handleRoomClick(room.id)}
                                    />
                                );
                            })}
                        </div>
                    )}
                </section>
            )}

            {isSectionEnabled('recommendedRooms') && (
                <section className={SECTION_CLASS}>
                    <SectionHeader
                        title={isLoggedIn ? t('home.recommendedTitle') : t('home.recommendedLoginTitle')}
                        subtitle={isLoggedIn ? (recommendHint || t('home.recommendedSubtitle')) : t('home.recommendedLoginSubtitle')}
                        action={isLoggedIn && recommendedRooms.length > 0
                            ? <ViewAllLink label={t('home.viewAll')} onClick={() => navigate('/search')} />
                            : undefined}
                    />
                    {!isLoggedIn ? (
                        <div className="rounded-lg border border-dashed border-border bg-card p-6.5 text-center">
                            <p className="text-base text-muted-foreground mb-4 max-w-md mx-auto">{t('home.recommendedLoginDesc')}</p>
                            <Button type="primary" onClick={handleLogin}>
                                {t('home.loginToSeeRecommend')}
                            </Button>
                        </div>
                    ) : recommendLoading ? (
                        <RoomGridSkeleton />
                    ) : recommendedRooms.length === 0 ? (
                        <EmptyBox message={t('home.noRecommended')} actionLabel={t('home.viewAll')} onAction={() => navigate('/search')} />
                    ) : (
                        <div className={GRID_CLASS}>
                            {recommendedRooms.slice(0, 8).map((room) => (
                                <RoomCard
                                    key={room.id}
                                    name={room.title}
                                    image={room.images?.[0]}
                                    priceLabel={formatPrice(room.price, t)}
                                    location={
                                        room.location
                                            ? [room.location.district, room.location.city].filter(Boolean).join(', ') || room.location.address || '—'
                                            : '—'
                                    }
                                    favorite={favoriteFromRecommended(room)}
                                    onClick={() => handleRoomClick(room.id)}
                                />
                            ))}
                        </div>
                    )}
                </section>
            )}

            {isSectionEnabled('popularAreas') && (
                <section className={SECTION_CLASS}>
                    <SectionHeader
                        title="Khu vực cho thuê nổi bật"
                        subtitle="Phòng trọ, chung cư mini và ở ghép tại Hải Châu, Thanh Khê, Sơn Trà, Liên Chiểu..."
                    />
                    {popularAreas.length === 0 ? (
                        <EmptyBox message={t('home.noAreaData')} />
                    ) : (
                        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                            {popularAreas.map((area) => (
                                <PopularAreasCard
                                    key={`${area.district}-${area.city}`}
                                    area={area}
                                />
                            ))}
                        </div>
                    )}
                </section>
            )}

            {isSectionEnabled('whyRentMate') && <WhyRentMate />}

            <Footer />
        </div>
    );
}

const SECTION_CLASS = 'max-w-7xl mx-auto px-4 sm:px-6.5 py-10.5';
const GRID_CLASS = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4';

function formatPrice(price: number, t: TFunction) {
    return price >= 1_000_000
        ? `${(price / 1_000_000).toFixed(price % 1_000_000 === 0 ? 0 : 1)} ${t('listing.pricePerMillion')}`
        : `${price.toLocaleString('vi-VN')} ${t('listing.pricePerDong')}`;
}

function SectionHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
    return (
        <div className="flex items-end justify-between gap-4 mb-4">
            <div className="min-w-0">
                <h2 className="text-xl! font-semibold text-foreground mb-1">{title}</h2>
                {subtitle && <p className="text-base text-muted-foreground mb-0">{subtitle}</p>}
            </div>
            {action}
        </div>
    );
}

function ViewAllLink({ label, onClick }: { label: string; onClick: () => void }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="shrink-0 inline-flex items-center gap-1 text-sm font-medium text-primary hover:text-primary-hover transition-colors cursor-pointer"
        >
            {label}
            <ChevronRight className="w-4 h-4" />
        </button>
    );
}

function EmptyBox({ message, actionLabel, onAction }: { message: string; actionLabel?: string; onAction?: () => void }) {
    return (
        <div className="py-10.5 text-center rounded-lg border border-dashed border-border bg-card">
            <p className="text-sm text-muted-foreground mb-0">{message}</p>
            {actionLabel && onAction && (
                <button type="button" onClick={onAction} className="mt-2.5 text-sm text-primary font-medium hover:underline cursor-pointer">
                    {actionLabel}
                </button>
            )}
        </div>
    );
}

function RoomGridSkeleton() {
    return (
        <div className={GRID_CLASS}>
            {[...Array(4)].map((_, i) => (
                <div key={i} className="bg-card rounded-lg border border-border overflow-hidden animate-pulse">
                    <div className="aspect-[4/3] bg-muted" />
                    <div className="p-4 space-y-2">
                        <div className="h-4 bg-muted rounded w-3/4" />
                        <div className="h-3.5 bg-muted rounded w-1/3" />
                        <div className="h-3.5 bg-muted rounded w-1/2" />
                    </div>
                </div>
            ))}
        </div>
    );
}

interface RoomCardProps {
    name: string;
    image?: string;
    priceLabel: string;
    location: string;
    favorite: FavoriteRoom;
    onClick: () => void;
}

function RoomCard({ name, image, priceLabel, location, favorite, onClick }: RoomCardProps) {
    return (
        <div
            role="button"
            tabIndex={0}
            onClick={onClick}
            onKeyDown={(e) => e.key === 'Enter' && onClick()}
            className="bg-card rounded-lg border border-border overflow-hidden hover:border-primary/30 transition-colors cursor-pointer group/card"
        >
            <div className="relative aspect-[4/3] overflow-hidden">
                <ImageWithFallback
                    src={image || undefined}
                    alt={name}
                    crossOrigin="anonymous"
                    className="w-full h-full object-cover"
                />
                <div className="absolute top-2.5 right-2.5 z-10">
                    <RoomFavoriteButton favoritePayload={favorite} />
                </div>
            </div>
            <div className="p-4">
                <h3 className="text-base! font-semibold text-foreground mb-1 truncate group-hover/card:text-primary transition-colors"><T>{name}</T></h3>
                <p className="text-sm font-semibold text-price mb-1.5">{priceLabel}</p>
                <div className="flex items-center gap-1.5 text-muted-foreground text-sm">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate"><T>{location}</T></span>
                </div>
            </div>
        </div>
    );
}
