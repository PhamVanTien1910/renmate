import { useMemo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { TeamOutlined, SafetyOutlined, WalletOutlined } from '@ant-design/icons';
import { Button, Card, Typography } from 'antd';
import {
    Header,
    Footer,
    SearchForm,
    HeroSlideshow,
    CategoryHierarchy,
    PopularAreasCard,
    WhyRentMate,
    CuriosityRoommateBanner,
} from './components';
import type { SearchFilters } from './components';
import { usePublicRentals } from './hooks/usePublicRentals';
import { usePopularAreas } from './hooks/usePopularAreas';
import { useRecommendedRooms, type RecommendedRoom } from './hooks/useRecommendedRooms';
import { ImageWithFallback } from '@/app/components/ImageWithFallback';
import { RoomFavoriteButton } from '@/app/components/RoomFavoriteButton';
import { T } from '@/app/components/T';
import type { FavoriteRoom } from '@/app/context/favorites-context';
import { MapPin, Users, ChevronRight } from 'lucide-react';
import { buildSearchUrl } from '@/lib/utils/searchUrlBuilder';
import { getPublicRoomsRequest, getPublicSiteConfigRequest, type PublicRoomItem, type PublicSiteConfig } from '@/lib/api';
import { mapPublicRoomToFavorite } from '@/lib/utils/mapPublicRoomToFavorite';

const { Title, Paragraph } = Typography;

const HOME_PAGE_RENTALS_LIMIT = 20;
const HERO_SLIDES_COUNT = 10;
const FEATURED_COUNT = 8;
const HOME_DEFAULT_SECTIONS = ['hero', 'aiFeature', 'featuredRooms', 'recommendedRooms', 'popularAreas', 'whyRentMate'];

function favoriteFromRecommended(room: RecommendedRoom): FavoriteRoom {
    const loc = room.location;
    const locationStr = loc ? [loc.district, loc.city].filter(Boolean).join(', ') : '';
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

    const handleSearch = (query: string, filters: SearchFilters) => {
        const url = buildSearchUrl(query, filters);
        // When the form is submitted with no criteria, navigate with browse=1 so
        // the search page auto-triggers an empty search and displays all rooms.
        navigate(url === '/search' ? '/search?browse=1' : url);
    };

    const handleLogin = () => navigate('/login');
    const handleRegister = () => navigate('/register');
    const handleRoomClick = (id: string) => navigate(`/room/${id}`);

    return (
        <div className="min-h-screen bg-background">
            <Header onLogin={handleLogin} onRegister={handleRegister} />

            {isSectionEnabled('hero') && (
                <HeroSlideshow
                    rentals={heroRentals}
                    customImageUrl={bannerEnabled ? banner?.imageUrl || undefined : undefined}
                    ctaText={bannerEnabled ? banner?.ctaText || undefined : undefined}
                    ctaLink={bannerEnabled ? banner?.ctaLink || undefined : undefined}
                >
                    <div className="text-center mb-6 sm:mb-8 max-w-4xl mx-auto">
                        <h1 className="text-white text-3xl sm:text-4xl md:text-5xl lg:text-[2.75rem] font-extrabold mb-3.5 sm:mb-4 drop-shadow-[0_4px_16px_rgba(0,0,0,0.8)] tracking-tight leading-tight font-heading">
                            {heroTitle}
                        </h1>
                        <p className="text-white/95 text-base sm:text-lg md:text-xl drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)] max-w-2xl mx-auto font-normal leading-relaxed">
                            {heroSubtitle}
                        </p>
                    </div>
                    <div className="w-full max-w-3xl px-2 sm:px-4">
                        <SearchForm onSearch={handleSearch} onLogin={handleLogin} />
                    </div>
                </HeroSlideshow>
            )}

            <CategoryHierarchy />

            <CuriosityRoommateBanner />

            {isSectionEnabled('aiFeature') && (
                <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
                    <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-[#3B224F] text-white rounded-3xl p-6 sm:p-8 lg:p-10 shadow-lg border border-slate-800 relative overflow-hidden group">
                        <div className="flex flex-col lg:flex-row items-center justify-between gap-8 relative z-10">
                            {/* Left Content */}
                            <div className="flex-1 text-center lg:text-left space-y-3">
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-400/20 text-purple-300 text-xs font-semibold uppercase tracking-wider">
                                    <Users className="w-3.5 h-3.5 text-purple-300" />
                                    Tính năng mở rộng
                                </span>
                                <h2 className="text-2xl sm:text-3xl font-heading font-extrabold text-white tracking-tight leading-snug">
                                    {t('home.aiTitle') || 'Tìm Bạn Ở Ghép Phù Hợp Lối Sống'}
                                </h2>
                                <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-xl mx-auto lg:mx-0">
                                    {t('home.aiDesc') || 'Thuật toán tự động đối soát khu vực, khoảng ngân sách, giờ giấc sinh hoạt và thói quen cá nhân giúp bạn tìm roommate ưng ý nhất.'}
                                </p>
                                <div className="pt-2">
                                    <button
                                        type="button"
                                        onClick={() => navigate('/roommate')}
                                        className="inline-flex items-center gap-2 px-6 py-3 bg-[#7A5197] hover:bg-[#633E7D] text-white font-bold text-sm rounded-2xl shadow-md transition-all active:scale-[0.985] cursor-pointer"
                                    >
                                        <span>{t('home.aiCta') || 'Khám phá ứng viên ở ghép'}</span>
                                        <ChevronRight className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>

                            {/* Right Live Preview Cards (Non-plastic candidate showcase) */}
                            <div className="w-full lg:w-80 shrink-0 space-y-2.5">
                                <div className="bg-white/10 backdrop-blur-md border border-white/15 p-3.5 rounded-2xl shadow-md flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <img
                                            src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80"
                                            alt="Candidate"
                                            className="w-10 h-10 rounded-xl object-cover border border-white/20"
                                        />
                                        <div className="min-w-0">
                                            <p className="text-xs font-bold text-white truncate">Nguyễn Hoàng Nam</p>
                                            <p className="text-[11px] text-purple-200 truncate">Hải Châu • 3.5 tr/tháng</p>
                                        </div>
                                    </div>
                                    <span className="shrink-0 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-emerald-500/20 border border-emerald-400/30 text-emerald-300">
                                        96% Match
                                    </span>
                                </div>

                                <div className="bg-white/10 backdrop-blur-md border border-white/15 p-3.5 rounded-2xl shadow-md flex items-center justify-between gap-3 translate-x-2">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <img
                                            src="https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80"
                                            alt="Candidate"
                                            className="w-10 h-10 rounded-xl object-cover border border-white/20"
                                        />
                                        <div className="min-w-0">
                                            <p className="text-xs font-bold text-white truncate">Phạm Trần Khánh Linh</p>
                                            <p className="text-[11px] text-purple-200 truncate">Ngũ Hành Sơn • 2.8 tr/tháng</p>
                                        </div>
                                    </div>
                                    <span className="shrink-0 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-purple-500/20 border border-purple-400/30 text-purple-300">
                                        94% Match
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            )}

            {isSectionEnabled('featuredRooms') && (
                <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                        <div>
                            <Title level={2} className="text-foreground! mb-2! font-heading!">{t('home.featuredTitle')}</Title>
                            <Paragraph type="secondary" className="mb-0!">{t('home.featuredSubtitleExplore')}</Paragraph>
                        </div>
                        <button
                            type="button"
                            onClick={() => navigate('/rooms')}
                            className="p-0 font-semibold flex items-center gap-1.5 text-primary hover:text-primary/80 transition-colors group"
                        >
                            {t('home.viewAll')}
                            <span className="group-hover:translate-x-0.5 transition-transform" aria-hidden>→</span>
                        </button>
                    </div>
                    {featuredRoomsLoading ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                            {[...Array(4)].map((_, i) => (
                                <div key={i} className="bg-card rounded-2xl border border-border overflow-hidden animate-pulse">
                                    <div className="h-48 bg-muted" />
                                    <div className="p-4 space-y-3">
                                        <div className="h-5 bg-muted rounded w-3/4" />
                                        <div className="h-4 bg-muted rounded w-1/2" />
                                        <div className="h-10 bg-muted rounded-xl w-full" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : featuredRooms.length === 0 ? (
                        <div className="py-16 text-center rounded-2xl border-2 border-dashed border-border bg-muted/20">
                            <div className="w-16 h-16 rounded-2xl bg-muted mx-auto mb-4 flex items-center justify-center">
                                <MapPin className="w-8 h-8 text-muted-foreground" />
                            </div>
                            <Paragraph type="secondary" className="mb-0! text-base">{t('home.noFeatured')}</Paragraph>
                            <button
                                type="button"
                                onClick={() => navigate('/rooms')}
                                className="mt-4 text-primary font-semibold hover:underline"
                            >
                                {t('home.viewAll')}
                            </button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                            {featuredRooms.map((room) => {
                                const loc = room.rental?.location;
                                const locationStr = loc ? [loc.district, loc.city].filter(Boolean).join(', ') : '—';
                                const name = room.roomName || room.title || t('home.suggestions');
                                const priceStr = room.price >= 1_000_000
                                    ? `${(room.price / 1_000_000).toFixed(room.price % 1_000_000 === 0 ? 0 : 1)} ${t('listing.pricePerMillion')}`
                                    : `${room.price.toLocaleString('vi-VN')} ${t('listing.pricePerDong')}`;
                                return (
                                    <div
                                        key={room.id}
                                        role="button"
                                        tabIndex={0}
                                        onClick={() => handleRoomClick(room.id)}
                                        onKeyDown={(e) => e.key === 'Enter' && handleRoomClick(room.id)}
                                        className="bg-card rounded-2xl border border-border overflow-hidden shadow-sm hover:shadow-lg hover:-translate-y-0.5 hover:border-primary/20 transition-all duration-200 cursor-pointer group/card"
                                    >
                                        <div className="relative h-48 overflow-hidden">
                                            <ImageWithFallback
                                                src={room.images?.[0] || undefined}
                                                alt={name}
                                                crossOrigin="anonymous"
                                                className="w-full h-full object-cover group-hover/card:scale-105 transition-transform duration-300"
                                            />
                                            <div className="absolute inset-0 bg-linear-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover/card:opacity-100 transition-opacity duration-200" />
                                            <div className="absolute top-3 right-3 z-10">
                                                <RoomFavoriteButton favoritePayload={mapPublicRoomToFavorite(room, name, locationStr)} />
                                            </div>
                                        </div>
                                        <div className="p-4">
                                            <Title level={5} className="font-heading! mb-1! truncate group-hover/card:text-primary transition-colors"><T>{name}</T></Title>
                                            <p className="text-sm font-semibold text-accent mb-2">{priceStr}</p>
                                            <div className="flex items-center gap-2 text-muted-foreground text-sm">
                                                <MapPin className="w-4 h-4 shrink-0" />
                                                <span className="truncate"><T>{locationStr}</T></span>
                                            </div>
                                            <button
                                                type="button"
                                                className="mt-3 w-full py-2.5 bg-primary text-primary-foreground rounded-xl font-medium hover:bg-primary/90 active:scale-[0.98] transition-all"
                                            >
                                                {t('home.viewDetail')}
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>
            )}

            {isSectionEnabled('recommendedRooms') && (
                <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                        <div>
                            <Title level={2} className="text-foreground! mb-2! font-heading!">
                                {isLoggedIn ? t('home.recommendedTitle') : t('home.recommendedLoginTitle')}
                            </Title>
                            <Paragraph type="secondary" className="mb-0!">
                                {isLoggedIn ? (recommendHint || t('home.recommendedSubtitle')) : t('home.recommendedLoginSubtitle')}
                            </Paragraph>
                        </div>
                        {isLoggedIn && recommendedRooms.length > 0 && (
                            <button
                                type="button"
                                onClick={() => navigate('/search')}
                                className="p-0 font-semibold flex items-center gap-1.5 text-primary hover:text-primary/80 transition-colors group"
                            >
                                {t('home.viewAll')}
                                <span className="group-hover:translate-x-0.5 transition-transform" aria-hidden>→</span>
                            </button>
                        )}
                    </div>
                    {!isLoggedIn ? (
                        <div className="rounded-2xl border-2 border-dashed border-border bg-muted/20 p-8 sm:p-12 text-center">
                            <p className="text-muted-foreground mb-6 max-w-md mx-auto">{t('home.recommendedLoginDesc')}</p>
                            <Button type="primary" size="large" className="rounded-xl font-semibold" onClick={handleLogin}>
                                {t('home.loginToSeeRecommend')}
                            </Button>
                        </div>
                    ) : recommendLoading ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                            {[...Array(4)].map((_, i) => (
                                <div key={i} className="bg-card rounded-2xl border border-border overflow-hidden animate-pulse">
                                    <div className="h-48 bg-muted" />
                                    <div className="p-4 space-y-3">
                                        <div className="h-5 bg-muted rounded w-3/4" />
                                        <div className="h-4 bg-muted rounded w-1/2" />
                                        <div className="h-10 bg-muted rounded-xl w-full" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : recommendedRooms.length === 0 ? (
                        <div className="py-12 text-center rounded-2xl border-2 border-dashed border-border bg-muted/20">
                            <Paragraph type="secondary" className="mb-0! text-base">{t('home.noRecommended')}</Paragraph>
                            <button type="button" onClick={() => navigate('/search')} className="mt-4 text-primary font-semibold hover:underline">
                                {t('home.viewAll')}
                            </button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                            {recommendedRooms.slice(0, 8).map((room) => {
                                const priceStr = room.price >= 1_000_000
                                    ? `${(room.price / 1_000_000).toFixed(room.price % 1_000_000 === 0 ? 0 : 1)} ${t('listing.pricePerMillion')}`
                                    : `${room.price.toLocaleString('vi-VN')} ${t('listing.pricePerDong')}`;
                                return (
                                    <div
                                        key={room.id}
                                        role="button"
                                        tabIndex={0}
                                        onClick={() => handleRoomClick(room.id)}
                                        onKeyDown={(e) => e.key === 'Enter' && handleRoomClick(room.id)}
                                        className="bg-card rounded-2xl border border-border overflow-hidden shadow-sm hover:shadow-lg hover:-translate-y-0.5 hover:border-primary/20 transition-all duration-200 cursor-pointer group/card"
                                    >
                                        <div className="relative h-48 overflow-hidden">
                                            <ImageWithFallback
                                                src={room.images?.[0] || undefined}
                                                alt={room.title}
                                                crossOrigin="anonymous"
                                                className="w-full h-full object-cover group-hover/card:scale-105 transition-transform duration-300"
                                            />
                                            <div className="absolute inset-0 bg-linear-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover/card:opacity-100 transition-opacity duration-200" />
                                            <div className="absolute top-3 right-3 z-10">
                                                <RoomFavoriteButton favoritePayload={favoriteFromRecommended(room)} />
                                            </div>
                                        </div>
                                        <div className="p-4">
                                            <Title level={5} className="font-heading! mb-1! truncate group-hover/card:text-primary transition-colors"><T>{room.title}</T></Title>
                                            <p className="text-sm font-semibold text-accent mb-2">{priceStr}</p>
                                            <div className="flex items-center gap-2 text-muted-foreground text-sm">
                                                <MapPin className="w-4 h-4 shrink-0" />
                                                <span className="truncate">
                                                    <T>{room.location ? [room.location.district, room.location.city].filter(Boolean).join(', ') : '—'}</T>
                                                </span>
                                            </div>
                                            <button type="button" className="mt-3 w-full py-2.5 bg-primary text-primary-foreground rounded-xl font-medium hover:bg-primary/90 active:scale-[0.98] transition-all">
                                                {t('home.viewDetail')}
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>
            )}

            {isSectionEnabled('popularAreas') && (
                <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
                    <div className="text-center mb-10">
                        <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-primary/10 text-primary font-semibold text-xs uppercase tracking-wider mb-3">
                            Thành phố Đà Nẵng
                        </span>
                        <Title level={2} className="text-foreground! mb-3! font-heading! text-2xl sm:text-3xl lg:text-4xl! font-extrabold tracking-tight">
                            Khu Vực Cho Thuê Hot Tại Đà Nẵng
                        </Title>
                        <Paragraph type="secondary" className="max-w-xl mx-auto mb-0! text-base text-muted-foreground">
                            Khám phá hàng ngàn phòng trọ, chung cư mini & ở ghép tại Thanh Khê, Hải Châu, Sơn Trà, Liên Chiểu...
                        </Paragraph>
                    </div>
                    {popularAreas.length === 0 ? (
                        <div className="text-center py-16 rounded-2xl border-2 border-dashed border-border bg-muted/20">
                            <div className="w-14 h-14 rounded-2xl bg-muted mx-auto mb-4 flex items-center justify-center">
                                <MapPin className="w-7 h-7 text-muted-foreground" />
                            </div>
                            <Paragraph type="secondary" className="mb-0! text-base">{t('home.noAreaData')}</Paragraph>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 gap-4 sm:gap-6">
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
