import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
    History,
    MapPin,
    Search,
    ArrowUpRight,
    X,
    Loader2,
    Building2,
} from 'lucide-react';
import {
    normalizeVietnameseText,
    type AutocompleteSuggestion,
} from './useSearchAutocomplete';

interface SearchAutocompleteDropdownProps {
    open: boolean;
    query: string;
    recentSuggestions: Array<Extract<AutocompleteSuggestion, { kind: 'recent' }>>;
    locationSuggestions: Array<Extract<AutocompleteSuggestion, { kind: 'location' }>>;
    keywordSuggestions: Array<Extract<AutocompleteSuggestion, { kind: 'keyword' }>>;
    roomSuggestions: Array<Extract<AutocompleteSuggestion, { kind: 'room' }>>;
    flatItems: AutocompleteSuggestion[];
    activeIndex: number;
    loadingRooms: boolean;
    onHoverIndex: (index: number) => void;
    onSelect: (item: AutocompleteSuggestion) => void;
    onRemoveRecent: (label: string) => void;
    onClearRecent: () => void;
    className?: string;
}

function HighlightedText({ text, query }: { text: string; query: string }) {
    const cleanQuery = query.trim();
    if (!cleanQuery) return <>{text}</>;

    const normQuery = normalizeVietnameseText(cleanQuery);
    if (!normQuery) return <>{text}</>;

    // Build index map from normalized chars back to original string positions
    const origChars = Array.from(text);
    const normMap: number[] = [];
    let normStr = '';

    origChars.forEach((ch, idx) => {
        const piece = normalizeVietnameseText(ch);
        for (let i = 0; i < piece.length; i++) {
            normStr += piece[i];
            normMap.push(idx);
        }
    });

    const matchIdx = normStr.indexOf(normQuery);
    if (matchIdx === -1) return <>{text}</>;

    const startOrig = normMap[matchIdx];
    const endOrig = normMap[matchIdx + normQuery.length - 1] + 1;

    return (
        <>
            {origChars.slice(0, startOrig).join('')}
            <mark className="bg-primary-soft text-primary font-semibold rounded-xs px-0.5">
                {origChars.slice(startOrig, endOrig).join('')}
            </mark>
            {origChars.slice(endOrig).join('')}
        </>
    );
}

export function SearchAutocompleteDropdown({
    open,
    query,
    recentSuggestions,
    locationSuggestions,
    keywordSuggestions,
    roomSuggestions,
    flatItems,
    activeIndex,
    loadingRooms,
    onHoverIndex,
    onSelect,
    onRemoveRecent,
    onClearRecent,
    className = '',
}: SearchAutocompleteDropdownProps) {
    const { t } = useTranslation();
    const indexById = useMemo(() => {
        const map = new Map<string, number>();
        flatItems.forEach((item, idx) => map.set(item.id, idx));
        return map;
    }, [flatItems]);

    const hasContent =
        flatItems.length > 0 || (query.trim().length >= 2 && loadingRooms);

    if (!open || !hasContent) return null;

    return (
        <div
            role="listbox"
            aria-label={t('shared.autocomplete.ariaLabel')}
            className={`absolute left-0 right-0 top-full mt-1.5 bg-popover text-popover-foreground border border-border rounded-xl shadow-xl overflow-hidden z-50 max-h-[380px] overflow-y-auto text-left ${className}`}
        >
            {/* 1. Recent Searches */}
            {recentSuggestions.length > 0 && (
                <div className="py-1.5 border-b border-border/70">
                    <div className="px-3.5 py-1 flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
                        <span>{t('shared.autocomplete.recentSearches')}</span>
                        <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={onClearRecent}
                            className="text-[11px] font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                        >
                            {t('shared.autocomplete.clearAll')}
                        </button>
                    </div>
                    {recentSuggestions.map((item) => {
                        const idx = indexById.get(item.id) ?? -1;
                        const isActive = idx === activeIndex;
                        return (
                            <div
                                key={item.id}
                                role="option"
                                aria-selected={isActive}
                                onMouseEnter={() => onHoverIndex(idx)}
                                className={`flex items-center justify-between gap-2 px-3.5 py-2 text-sm transition-colors ${
                                    isActive ? 'bg-primary-soft text-foreground' : 'hover:bg-muted'
                                }`}
                            >
                                <button
                                    type="button"
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => onSelect(item)}
                                    className="flex-1 flex items-center gap-2.5 text-left min-w-0 cursor-pointer"
                                >
                                    <History className="w-4 h-4 text-muted-foreground shrink-0" />
                                    <span className="truncate text-foreground">
                                        <HighlightedText text={item.label} query={query} />
                                    </span>
                                </button>
                                <button
                                    type="button"
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onRemoveRecent(item.label);
                                    }}
                                    aria-label={t('shared.autocomplete.removeRecentAria', { label: item.label })}
                                    className="p-1 text-muted-foreground hover:text-foreground rounded cursor-pointer shrink-0"
                                >
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* 2. Location Predictions */}
            {locationSuggestions.length > 0 && (
                <div className="py-1.5 border-b border-border/70">
                    <div className="px-3.5 py-1 text-[11px] font-semibold text-muted-foreground">
                        {t('shared.autocomplete.areasAndLocations')}
                    </div>
                    {locationSuggestions.map((item) => {
                        const idx = indexById.get(item.id) ?? -1;
                        const isActive = idx === activeIndex;
                        return (
                            <button
                                key={item.id}
                                type="button"
                                role="option"
                                aria-selected={isActive}
                                onMouseDown={(e) => e.preventDefault()}
                                onMouseEnter={() => onHoverIndex(idx)}
                                onClick={() => onSelect(item)}
                                className={`w-full flex items-center justify-between gap-3 px-3.5 py-2 text-left text-sm transition-colors cursor-pointer ${
                                    isActive ? 'bg-primary-soft text-foreground' : 'hover:bg-muted'
                                }`}
                            >
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <MapPin className="w-4 h-4 text-primary shrink-0" />
                                    <div className="min-w-0">
                                        <div className="text-sm font-medium text-foreground truncate">
                                            <HighlightedText text={item.label} query={query} />
                                        </div>
                                        <div className="text-[11px] text-muted-foreground truncate">
                                            {item.subLabel}
                                        </div>
                                    </div>
                                </div>
                                <ArrowUpRight className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                            </button>
                        );
                    })}
                </div>
            )}

            {/* 3. Keyword Predictions */}
            {keywordSuggestions.length > 0 && (
                <div className="py-1.5 border-b border-border/70 last:border-b-0">
                    <div className="px-3.5 py-1 text-[11px] font-semibold text-muted-foreground">
                        {t('shared.autocomplete.keywordSuggestions')}
                    </div>
                    {keywordSuggestions.map((item) => {
                        const idx = indexById.get(item.id) ?? -1;
                        const isActive = idx === activeIndex;
                        return (
                            <button
                                key={item.id}
                                type="button"
                                role="option"
                                aria-selected={isActive}
                                onMouseDown={(e) => e.preventDefault()}
                                onMouseEnter={() => onHoverIndex(idx)}
                                onClick={() => onSelect(item)}
                                className={`w-full flex items-center justify-between gap-3 px-3.5 py-2 text-left text-sm transition-colors cursor-pointer ${
                                    isActive ? 'bg-primary-soft text-foreground' : 'hover:bg-muted'
                                }`}
                            >
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <Search className="w-4 h-4 text-muted-foreground shrink-0" />
                                    <span className="truncate text-foreground">
                                        <HighlightedText text={item.label} query={query} />
                                    </span>
                                </div>
                                <ArrowUpRight className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                            </button>
                        );
                    })}
                </div>
            )}

            {/* 4. Live Matching Rooms */}
            {(roomSuggestions.length > 0 || (query.trim().length >= 2 && loadingRooms)) && (
                <div className="py-1.5">
                    <div className="px-3.5 py-1 flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
                        <span>{t('shared.autocomplete.matchingRooms')}</span>
                        {loadingRooms && (
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                        )}
                    </div>

                    {roomSuggestions.map((item) => {
                        const idx = indexById.get(item.id) ?? -1;
                        const isActive = idx === activeIndex;
                        return (
                            <button
                                key={item.id}
                                type="button"
                                role="option"
                                aria-selected={isActive}
                                onMouseDown={(e) => e.preventDefault()}
                                onMouseEnter={() => onHoverIndex(idx)}
                                onClick={() => onSelect(item)}
                                className={`w-full flex items-center justify-between gap-3 px-3.5 py-2 text-left transition-colors cursor-pointer ${
                                    isActive ? 'bg-primary-soft text-foreground' : 'hover:bg-muted'
                                }`}
                            >
                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                    <div className="w-10 h-10 rounded-md overflow-hidden bg-muted shrink-0 flex items-center justify-center">
                                        {item.image ? (
                                            <img
                                                src={item.image}
                                                alt=""
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <Building2 className="w-4 h-4 text-muted-foreground" />
                                        )}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <div className="text-sm font-medium text-foreground truncate">
                                            <HighlightedText text={item.label} query={query} />
                                        </div>
                                        {item.locationLabel && (
                                            <div className="text-xs text-muted-foreground truncate">
                                                {item.locationLabel}
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <span className="text-xs font-semibold text-price tabular-nums shrink-0">
                                    {item.priceLabel}
                                </span>
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
