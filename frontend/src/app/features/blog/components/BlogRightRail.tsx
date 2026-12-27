import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Search, ArrowRight } from 'lucide-react';
import { useProvinces } from '@/app/hooks/useProvinces';
import { buildSearchUrl } from '@/lib/utils/searchUrlBuilder';
import {
    useSearchAutocomplete,
    SearchAutocompleteDropdown,
    type AutocompleteSuggestion,
} from '@/app/components/search-autocomplete';
import { getFallbackProvinceOptions, getRightRailAds } from './blog-static-data';
import { BlogAdCard } from './BlogAdCard';

export function BlogRightRail() {
    const navigate = useNavigate();
    const { t } = useTranslation();
    const { provinces, getWardsFor } = useProvinces();

    const [roomQuery, setRoomQuery] = useState('');
    const [selectedCity, setSelectedCity] = useState('');

    const rightRailAds = useMemo(() => getRightRailAds(t), [t]);
    const provinceOptions = useMemo(() => {
        if (provinces.length > 0) {
            return provinces.map((p) => ({ value: p.name, label: p.name }));
        }
        return getFallbackProvinceOptions(t);
    }, [provinces, t]);

    const wardsInSelectedCity = selectedCity ? getWardsFor(selectedCity) : [];

    const autocomplete = useSearchAutocomplete({
        query: roomQuery,
        provinces,
        wardsInSelectedCity,
        selectedCity,
        onSelectSuggestion: (item: AutocompleteSuggestion) => {
            if (item.kind === 'room') {
                navigate(`/room/${item.roomId}`);
                return;
            }
            if (item.kind === 'location') {
                navigate(buildSearchUrl('', { city: item.city, district: item.district }));
                return;
            }
            setRoomQuery(item.label);
            navigate(buildSearchUrl(item.label, { city: selectedCity }));
        },
    });

    const handleQuickRoomSearch = (e: React.FormEvent) => {
        e.preventDefault();
        autocomplete.saveRecentSearch(roomQuery);
        autocomplete.close();
        const url = buildSearchUrl(roomQuery.trim(), { city: selectedCity });
        navigate(url === '/search' ? '/rooms' : url);
    };

    return (
        <div className="space-y-4">
            {/* Quick Room Search Widget */}
            <section
                aria-label={t('pub.blog.quickSearchAria')}
                className="bg-card border border-border rounded-xl p-4"
            >
                <div className="flex items-center gap-2 mb-1.5">
                    <Search className="w-4 h-4 text-primary shrink-0" />
                    <h2 className="text-sm font-semibold text-foreground m-0">
                        {t('pub.blog.quickSearchTitle')}
                    </h2>
                </div>
                <p className="text-xs text-muted-foreground mb-3 leading-relaxed">
                    {t('pub.blog.quickSearchDesc')}
                </p>

                <form onSubmit={handleQuickRoomSearch} className="space-y-2.5">
                    <div ref={autocomplete.containerRef} className="relative">
                        <label htmlFor="blog-quick-room-query" className="sr-only">
                            {t('pub.blog.quickSearchLabel')}
                        </label>
                        <input
                            id="blog-quick-room-query"
                            type="text"
                            autoComplete="off"
                            role="combobox"
                            aria-expanded={autocomplete.isOpen}
                            aria-autocomplete="list"
                            value={roomQuery}
                            onFocus={autocomplete.open}
                            onKeyDown={autocomplete.handleKeyDown}
                            onChange={(e) => {
                                setRoomQuery(e.target.value);
                                autocomplete.open();
                            }}
                            placeholder={t('pub.blog.quickSearchPlaceholder')}
                            className="w-full h-8.5 px-3 rounded-lg border border-input bg-background text-xs sm:text-[13px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors"
                        />
                        <SearchAutocompleteDropdown
                            {...autocomplete.dropdownProps}
                            className="lg:w-[320px] lg:left-auto lg:right-0"
                        />
                    </div>

                    <div>
                        <label htmlFor="blog-quick-province" className="sr-only">
                            {t('search.selectProvince')}
                        </label>
                        <select
                            id="blog-quick-province"
                            value={selectedCity}
                            onChange={(e) => setSelectedCity(e.target.value)}
                            className="w-full h-8.5 px-2.5 rounded-lg border border-input bg-background text-xs sm:text-[13px] text-foreground focus:outline-none focus:border-primary transition-colors cursor-pointer"
                        >
                            <option value="">{t('pub.rooms.allProvinces')}</option>
                            {provinceOptions.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <button
                        type="submit"
                        className="w-full h-8.5 px-3 rounded-lg bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                        <span>{t('pub.blog.findRoomNow')}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                </form>
            </section>

            {/* Right Mock External Ad Banners */}
            {rightRailAds.map((ad) => (
                <BlogAdCard key={ad.id} ad={ad} />
            ))}
        </div>
    );
}
