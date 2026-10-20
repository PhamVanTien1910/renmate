import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Trash2, MapPin, Maximize, GitCompare, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useFavorites } from '@/app/context/useFavorites';
import { Header, Footer } from '@/app/features/home/components';

export function FavoritesPage() {
    const navigate = useNavigate();
    const { t } = useTranslation();
    const { favorites, removeFavorite } = useFavorites();
    const [comparePick, setComparePick] = useState<string[]>([]);
    const [compareOpen, setCompareOpen] = useState(false);

    const toggleCompareRoom = (id: string) => {
        setComparePick((prev) => {
            if (prev.includes(id)) return prev.filter((x) => x !== id);
            if (prev.length < 2) return [...prev, id];
            return [prev[1], id];
        });
    };

    const compareRooms = useMemo(
        () => favorites.filter((r) => comparePick.includes(r.id)),
        [favorites, comparePick],
    );

    const formatPriceShort = (price: number) => `${(price / 1000000).toFixed(1)}M`;

    return (
        <div className="min-h-dvh bg-background flex flex-col">
            <Header onLogin={() => navigate('/login')} onRegister={() => navigate('/register')} />
            <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6.5 space-y-6.5">
                <div>
                    <button
                        type="button"
                        onClick={() => navigate(-1)}
                        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-2.5"
                    >
                        <ArrowLeft className="w-4 h-4" strokeWidth={2} />
                        {t('favorites.back')}
                    </button>
                    <div className="flex flex-wrap items-baseline justify-between gap-2.5">
                        <h1 className="text-2xl font-semibold text-foreground">{t('favorites.title')}</h1>
                        <span className="text-sm text-muted-foreground tabular-nums">{t('favorites.savedCount', { count: favorites.length })}</span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">{t('favorites.subtitle')}</p>
                </div>

                {favorites.length > 0 && (
                    <div className="bg-muted rounded-lg px-4 py-2.5 text-sm">
                        <p className="font-medium text-foreground">{t('favorites.tip')}</p>
                        <p className="text-muted-foreground">{t('favorites.tipDesc')}</p>
                    </div>
                )}

                {favorites.length >= 2 && (
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 rounded-lg border border-border bg-card px-4 py-2.5">
                        <div className="text-sm">
                            <p className="font-medium text-foreground">{t('favorites.compareTitle')}</p>
                            <p className="text-muted-foreground">{t('favorites.compareHint')}</p>
                        </div>
                        <button
                            type="button"
                            disabled={comparePick.length !== 2}
                            onClick={() => setCompareOpen(true)}
                            className="inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-md bg-primary text-primary-foreground font-medium text-sm hover:bg-primary-hover disabled:opacity-50 disabled:pointer-events-none transition-colors shrink-0"
                        >
                            <GitCompare className="w-4 h-4" strokeWidth={2} />
                            {t('favorites.compareOpen')}
                        </button>
                    </div>
                )}

                {favorites.length > 0 ? (
                    <div className="space-y-4">
                        {favorites.map((room) => {
                            const selected = comparePick.includes(room.id);
                            return (
                                <div
                                    key={room.id}
                                    className={`bg-card rounded-lg border overflow-hidden ${selected ? 'border-primary' : 'border-border'}`}
                                >
                                    <div className="flex flex-col md:flex-row gap-4 p-4">
                                        <div className="relative w-full md:w-48 aspect-[4/3] flex-shrink-0 rounded-md overflow-hidden bg-muted">
                                            <img src={room.image} alt={room.name} crossOrigin="anonymous" className="w-full h-full object-cover" />
                                            {!room.available && (
                                                <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                                                    <span className="bg-card text-foreground px-2.5 py-0.5 rounded-full font-medium text-xs">
                                                        {t('favorites.rented')}
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex-1 flex flex-col justify-between gap-2.5 min-w-0">
                                            <div>
                                                <h3 className="text-lg font-semibold text-foreground mb-1 line-clamp-2">
                                                    {room.name}
                                                </h3>
                                                <div className="flex items-start gap-1.5 text-muted-foreground text-sm">
                                                    <MapPin className="w-4 h-4 flex-shrink-0 mt-0.5" strokeWidth={2} />
                                                    <p className="line-clamp-2">{room.address}</p>
                                                </div>
                                                <div className="flex items-center gap-1.5 text-sm text-muted-foreground mt-1">
                                                    <Maximize className="w-4 h-4" strokeWidth={2} />
                                                    <span className="tabular-nums">{room.area}m²</span>
                                                </div>
                                            </div>
                                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                                                <p className="text-xl font-bold text-price tabular-nums">
                                                    {formatPriceShort(room.price)}
                                                    <span className="text-sm font-normal text-muted-foreground"> {t('favorites.perMonth')}</span>
                                                </p>
                                                <div className="flex flex-wrap items-center gap-2 justify-end">
                                                    {favorites.length >= 2 && (
                                                        <button
                                                            type="button"
                                                            onClick={() => toggleCompareRoom(room.id)}
                                                            className={`h-8 px-3 rounded-md text-sm font-medium border transition-colors ${selected
                                                                ? 'border-primary bg-primary-soft text-foreground'
                                                                : 'border-border text-foreground hover:bg-muted'
                                                                }`}
                                                        >
                                                            {selected ? t('favorites.compareSelected') : t('favorites.compareSelect')}
                                                        </button>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => removeFavorite(room.id)}
                                                        className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-border hover:border-red-200 hover:bg-red-50 transition-colors group"
                                                        title={t('favorites.removeTitle')}
                                                    >
                                                        <Trash2 className="w-4 h-4 text-muted-foreground group-hover:text-red-700 transition-colors" strokeWidth={2} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => navigate(`/room/${room.id}`)}
                                                        className="h-8 px-3 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary-hover transition-colors whitespace-nowrap"
                                                    >
                                                        {t('favorites.viewDetail')}
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="bg-card rounded-lg border border-border px-6.5 py-10.5 text-center">
                        <h3 className="text-lg font-semibold text-foreground mb-1">{t('favorites.empty')}</h3>
                        <p className="text-sm text-muted-foreground max-w-md mx-auto mb-4">
                            {t('favorites.emptyDesc')}
                        </p>
                        <button
                            type="button"
                            onClick={() => navigate('/search')}
                            className="h-8 px-3 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary-hover transition-colors"
                        >
                            {t('favorites.explore')}
                        </button>
                    </div>
                )}
            </main>

            {compareOpen && compareRooms.length === 2 && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="favorites-compare-title"
                    onClick={() => setCompareOpen(false)}
                >
                    <div
                        data-ui="dialog" className="bg-card rounded-lg border border-border shadow-xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between px-5 py-2.5 border-b border-border">
                            <h2 id="favorites-compare-title" className="text-lg font-semibold text-foreground">
                                {t('favorites.compareModalTitle')}
                            </h2>
                            <button
                                type="button"
                                onClick={() => setCompareOpen(false)}
                                className="w-8 h-8 inline-flex items-center justify-center rounded-md hover:bg-muted text-muted-foreground transition-colors"
                                aria-label={t('favorites.compareClose')}
                            >
                                <X className="w-4 h-4" strokeWidth={2} />
                            </button>
                        </div>
                        <div className="overflow-x-auto p-5">
                            <table className="w-full text-sm border-collapse min-w-[480px]">
                                <thead>
                                    <tr className="border-b border-border">
                                        <th className="text-left py-2.5 pr-4 font-medium text-muted-foreground w-28">{t('favorites.compareField')}</th>
                                        <th className="text-left py-2.5 px-2 font-medium text-foreground w-[40%]">{t('favorites.compareRoomA')}</th>
                                        <th className="text-left py-2.5 pl-2 font-medium text-foreground w-[40%]">{t('favorites.compareRoomB')}</th>
                                    </tr>
                                </thead>
                                <tbody className="text-foreground">
                                    <tr className="border-b border-border/80 align-top">
                                        <td className="py-2.5 pr-4 text-muted-foreground font-medium">{t('favorites.fieldName')}</td>
                                        <td className="py-2.5 px-2 font-medium">{compareRooms[0].name}</td>
                                        <td className="py-2.5 pl-2 font-medium">{compareRooms[1].name}</td>
                                    </tr>
                                    <tr className="border-b border-border/80 align-top">
                                        <td className="py-2.5 pr-4 text-muted-foreground font-medium">{t('favorites.fieldAddress')}</td>
                                        <td className="py-2.5 px-2 text-muted-foreground">{compareRooms[0].address}</td>
                                        <td className="py-2.5 pl-2 text-muted-foreground">{compareRooms[1].address}</td>
                                    </tr>
                                    <tr className="border-b border-border/80 align-top">
                                        <td className="py-2.5 pr-4 text-muted-foreground font-medium">{t('favorites.fieldArea')}</td>
                                        <td className="py-2.5 px-2">{compareRooms[0].area} m²</td>
                                        <td className="py-2.5 pl-2">{compareRooms[1].area} m²</td>
                                    </tr>
                                    <tr className="border-b border-border/80 align-top">
                                        <td className="py-2.5 pr-4 text-muted-foreground font-medium">{t('favorites.fieldPrice')}</td>
                                        <td className="py-2.5 px-2 font-bold text-price tabular-nums">
                                            {formatPriceShort(compareRooms[0].price)}
                                            <span className="text-xs font-normal text-muted-foreground"> {t('favorites.perMonth')}</span>
                                        </td>
                                        <td className="py-2.5 pl-2 font-bold text-price tabular-nums">
                                            {formatPriceShort(compareRooms[1].price)}
                                            <span className="text-xs font-normal text-muted-foreground"> {t('favorites.perMonth')}</span>
                                        </td>
                                    </tr>
                                    <tr className="align-top">
                                        <td className="py-2.5 pr-4 text-muted-foreground font-medium">{t('favorites.fieldStatus')}</td>
                                        <td className="py-2.5 px-2">
                                            {compareRooms[0].available ? t('favorites.statusAvailable') : t('favorites.statusUnavailable')}
                                        </td>
                                        <td className="py-2.5 pl-2">
                                            {compareRooms[1].available ? t('favorites.statusAvailable') : t('favorites.statusUnavailable')}
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                        <div className="px-5 py-2.5 border-t border-border flex flex-wrap gap-2 justify-end">
                            <button
                                type="button"
                                onClick={() => navigate(`/room/${compareRooms[0].id}`)}
                                className="h-8 px-3 rounded-md border border-border font-medium text-sm hover:bg-muted transition-colors"
                            >
                                {t('favorites.openDetailA')}
                            </button>
                            <button
                                type="button"
                                onClick={() => navigate(`/room/${compareRooms[1].id}`)}
                                className="h-8 px-3 rounded-md border border-border font-medium text-sm hover:bg-muted transition-colors"
                            >
                                {t('favorites.openDetailB')}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <Footer />
        </div>
    );
}

export default FavoritesPage;
