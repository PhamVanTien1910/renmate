import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { getPublicRoomsRequest } from '@/lib/api';
import type { ProvinceItem, WardItem } from '@/lib/provinces-api';

const RECENT_STORAGE_KEY = 'rentmate_recent_searches';
const MAX_RECENT_ITEMS = 5;
const DEBOUNCE_MS = 220;
const MIN_LIVE_QUERY_LENGTH = 2;

export type AutocompleteSuggestion =
    | {
          id: string;
          kind: 'recent';
          label: string;
      }
    | {
          id: string;
          kind: 'location';
          label: string;
          subLabel: string;
          city: string;
          district?: string;
      }
    | {
          id: string;
          kind: 'keyword';
          label: string;
      }
    | {
          id: string;
          kind: 'room';
          roomId: string;
          label: string;
          locationLabel: string;
          priceLabel: string;
          image?: string;
      };

const POPULAR_KEYWORD_KEYS: string[] = [
    'shared.autocomplete.kwCheap',
    'shared.autocomplete.kwStudio',
    'shared.autocomplete.kwAppliances',
    'shared.autocomplete.kwUniversity',
    'shared.autocomplete.kwMiniBalcony',
    'shared.autocomplete.kwCurfewFree',
    'shared.autocomplete.kwLoft',
    'shared.autocomplete.kwStudentRoommate',
    'shared.autocomplete.kwSecurity',
    'shared.autocomplete.kwNearBeach',
];

const POPULAR_AREA_DEFS: Array<{ labelKey: string; subLabelKey: string; city: string; district?: string }> = [
    { labelKey: 'shared.autocomplete.areaDanang', subLabelKey: 'shared.autocomplete.areaDanangFull', city: 'Thành phố Đà Nẵng' },
    { labelKey: 'shared.autocomplete.areaHaiChau', subLabelKey: 'shared.autocomplete.areaDanangFull', city: 'Thành phố Đà Nẵng', district: 'Hải Châu' },
    { labelKey: 'shared.autocomplete.areaNguHanhSon', subLabelKey: 'shared.autocomplete.areaDanangFull', city: 'Thành phố Đà Nẵng', district: 'Ngũ Hành Sơn' },
    { labelKey: 'shared.autocomplete.areaSonTra', subLabelKey: 'shared.autocomplete.areaDanangFull', city: 'Thành phố Đà Nẵng', district: 'Sơn Trà' },
    { labelKey: 'shared.autocomplete.areaLienChieu', subLabelKey: 'shared.autocomplete.areaDanangFull', city: 'Thành phố Đà Nẵng', district: 'Liên Chiểu' },
    { labelKey: 'shared.autocomplete.areaThanhKhe', subLabelKey: 'shared.autocomplete.areaDanangFull', city: 'Thành phố Đà Nẵng', district: 'Thanh Khê' },
    { labelKey: 'shared.autocomplete.areaCamLe', subLabelKey: 'shared.autocomplete.areaDanangFull', city: 'Thành phố Đà Nẵng', district: 'Cẩm Lệ' },
    { labelKey: 'shared.autocomplete.areaHanoi', subLabelKey: 'shared.autocomplete.areaHanoiFull', city: 'Thành phố Hà Nội' },
    { labelKey: 'shared.autocomplete.areaHcm', subLabelKey: 'shared.autocomplete.areaHcmFull', city: 'Thành phố Hồ Chí Minh' },
];

export function normalizeVietnameseText(input: string): string {
    return input
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .toLowerCase()
        .trim();
}

function formatShortPrice(price: number, t: (key: string, opts?: Record<string, unknown>) => string, locale: string): string {
    if (!price || price <= 0) return t('shared.autocomplete.negotiable');
    if (price >= 1_000_000) {
        const millions = price / 1_000_000;
        const formatted = Number.isInteger(millions) ? String(millions) : millions.toFixed(1);
        return t('shared.autocomplete.millionPerMonth', { price: formatted });
    }
    return t('shared.autocomplete.vndPerMonth', { price: price.toLocaleString(locale) });
}

function loadRecentSearches(): string[] {
    if (typeof window === 'undefined') return [];
    try {
        const raw = localStorage.getItem(RECENT_STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        return parsed.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).slice(0, MAX_RECENT_ITEMS);
    } catch {
        return [];
    }
}

function persistRecentSearches(items: string[]) {
    if (typeof window === 'undefined') return;
    try {
        localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(items.slice(0, MAX_RECENT_ITEMS)));
    } catch {
        // Ignore storage quota errors
    }
}

interface UseSearchAutocompleteOptions {
    query: string;
    enabled?: boolean;
    provinces?: ProvinceItem[];
    wardsInSelectedCity?: WardItem[];
    selectedCity?: string;
    onSelectSuggestion?: (item: AutocompleteSuggestion) => void;
}

export function useSearchAutocomplete({
    query,
    enabled = true,
    provinces = [],
    wardsInSelectedCity = [],
    selectedCity = '',
    onSelectSuggestion,
}: UseSearchAutocompleteOptions) {
    const { t, i18n } = useTranslation();
    const locale = i18n.language.startsWith('en') ? 'en-US' : 'vi-VN';
    const [recentQueries, setRecentQueries] = useState<string[]>(() => loadRecentSearches());
    const [roomResults, setRoomResults] = useState<Array<Extract<AutocompleteSuggestion, { kind: 'room' }>>>([]);
    const [loadingRooms, setLoadingRooms] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const [activeIndex, setActiveIndex] = useState(-1);

    const containerRef = useRef<HTMLDivElement>(null);
    const requestSeqRef = useRef(0);

    const trimmedQuery = query.trim();
    const normalizedQuery = useMemo(() => normalizeVietnameseText(trimmedQuery), [trimmedQuery]);

    const saveRecentSearch = useCallback((value: string) => {
        const clean = value.trim();
        if (clean.length < 2) return;
        setRecentQueries((prev) => {
            const norm = normalizeVietnameseText(clean);
            const next = [clean, ...prev.filter((item) => normalizeVietnameseText(item) !== norm)].slice(0, MAX_RECENT_ITEMS);
            persistRecentSearches(next);
            return next;
        });
    }, []);

    const removeRecentSearch = useCallback((value: string) => {
        setRecentQueries((prev) => {
            const next = prev.filter((item) => item !== value);
            persistRecentSearches(next);
            return next;
        });
    }, []);

    const clearRecentSearches = useCallback(() => {
        setRecentQueries([]);
        persistRecentSearches([]);
    }, []);

    // Close dropdown on click outside
    useEffect(() => {
        if (!isOpen) return;
        const handleOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setIsOpen(false);
                setActiveIndex(-1);
            }
        };
        document.addEventListener('mousedown', handleOutside);
        return () => document.removeEventListener('mousedown', handleOutside);
    }, [isOpen]);

    // Debounced live room fetch
    useEffect(() => {
        if (!enabled || trimmedQuery.length < MIN_LIVE_QUERY_LENGTH) {
            setRoomResults([]);
            setLoadingRooms(false);
            return;
        }

        const seq = ++requestSeqRef.current;
        setLoadingRooms(true);

        const timer = window.setTimeout(async () => {
            try {
                const res = await getPublicRoomsRequest({
                    q: trimmedQuery,
                    limit: 4,
                    page: 1,
                });
                if (seq !== requestSeqRef.current) return;

                const mapped: Array<Extract<AutocompleteSuggestion, { kind: 'room' }>> = (res.data || []).map((room) => {
                    const loc = room.rental?.location;
                    const locationLabel = loc
                        ? [loc.district, loc.city].filter(Boolean).join(', ') || loc.address || ''
                        : '';
                    return {
                        id: `room-${room.id}`,
                        kind: 'room',
                        roomId: room.id,
                        label: room.roomName || room.title || t('shared.roomFallback'),
                        locationLabel,
                        priceLabel: formatShortPrice(room.price, t, locale),
                        image: room.images?.[0] || room.thumbnail_url || undefined,
                    };
                });
                setRoomResults(mapped);
            } catch {
                if (seq === requestSeqRef.current) {
                    setRoomResults([]);
                }
            } finally {
                if (seq === requestSeqRef.current) {
                    setLoadingRooms(false);
                }
            }
        }, DEBOUNCE_MS);

        return () => {
            window.clearTimeout(timer);
        };
    }, [enabled, locale, t, trimmedQuery]);

    const recentSuggestions = useMemo<Array<Extract<AutocompleteSuggestion, { kind: 'recent' }>>>(() => {
        if (!enabled) return [];
        const filtered = normalizedQuery
            ? recentQueries.filter((item) => normalizeVietnameseText(item).includes(normalizedQuery))
            : recentQueries;
        return filtered.slice(0, 3).map((label) => ({
            id: `recent-${label}`,
            kind: 'recent',
            label,
        }));
    }, [enabled, normalizedQuery, recentQueries]);

    const popularAreas = useMemo(
        () => POPULAR_AREA_DEFS.map((a) => ({ label: t(a.labelKey), subLabel: t(a.subLabelKey), city: a.city, district: a.district })),
        [t]
    );

    const popularKeywords = useMemo(
        () => POPULAR_KEYWORD_KEYS.map((key) => t(key)),
        [t]
    );

    const locationSuggestions = useMemo<Array<Extract<AutocompleteSuggestion, { kind: 'location' }>>>(() => {
        if (!enabled) return [];

        if (!normalizedQuery) {
            return popularAreas.slice(0, 4).map((area) => ({
                id: `loc-${area.city}-${area.district || 'all'}`,
                kind: 'location',
                label: area.label,
                subLabel: area.subLabel,
                city: area.city,
                district: area.district,
            }));
        }

        const matches: Array<Extract<AutocompleteSuggestion, { kind: 'location' }>> = [];
        const seen = new Set<string>();

        const pushMatch = (label: string, subLabel: string, city: string, district?: string) => {
            const key = `${normalizeVietnameseText(city)}|${normalizeVietnameseText(district || '')}`;
            if (seen.has(key)) return;
            seen.add(key);
            matches.push({
                id: `loc-${key}`,
                kind: 'location',
                label,
                subLabel,
                city,
                district,
            });
        };

        for (const area of popularAreas) {
            if (
                normalizeVietnameseText(area.label).includes(normalizedQuery) ||
                normalizeVietnameseText(area.subLabel).includes(normalizedQuery)
            ) {
                pushMatch(area.label, area.subLabel, area.city, area.district);
            }
        }

        if (selectedCity && wardsInSelectedCity.length > 0) {
            for (const ward of wardsInSelectedCity) {
                if (normalizeVietnameseText(ward.name).includes(normalizedQuery)) {
                    pushMatch(ward.name, selectedCity, selectedCity, ward.name);
                }
            }
        }

        for (const province of provinces) {
            if (normalizeVietnameseText(province.name).includes(normalizedQuery)) {
                pushMatch(province.name, t('search.city'), province.name);
            }
        }

        return matches.slice(0, 4);
    }, [enabled, normalizedQuery, popularAreas, provinces, selectedCity, t, wardsInSelectedCity]);

    const keywordSuggestions = useMemo<Array<Extract<AutocompleteSuggestion, { kind: 'keyword' }>>>(() => {
        if (!enabled) return [];

        const matched = normalizedQuery
            ? popularKeywords.filter((kw) => normalizeVietnameseText(kw).includes(normalizedQuery))
            : popularKeywords.slice(0, 4);

        return matched.slice(0, 4).map((label) => ({
            id: `kw-${label}`,
            kind: 'keyword',
            label,
        }));
    }, [enabled, normalizedQuery, popularKeywords]);

    const flatItems = useMemo<AutocompleteSuggestion[]>(() => {
        if (!enabled) return [];
        return [
            ...recentSuggestions,
            ...locationSuggestions,
            ...keywordSuggestions,
            ...roomResults,
        ];
    }, [enabled, recentSuggestions, locationSuggestions, keywordSuggestions, roomResults]);

    const open = useCallback(() => {
        if (!enabled) return;
        setIsOpen(true);
    }, [enabled]);

    const close = useCallback(() => {
        setIsOpen(false);
        setActiveIndex(-1);
    }, []);

    const selectItem = useCallback(
        (item: AutocompleteSuggestion) => {
            if (item.kind !== 'room') {
                saveRecentSearch(item.label);
            }
            close();
            onSelectSuggestion?.(item);
        },
        [close, onSelectSuggestion, saveRecentSearch]
    );

    const handleKeyDown = useCallback(
        (e: KeyboardEvent<HTMLInputElement>) => {
            if (!enabled) return;

            if (e.key === 'Escape') {
                if (isOpen) {
                    e.preventDefault();
                    close();
                }
                return;
            }

            if (e.key === 'ArrowDown') {
                e.preventDefault();
                if (!isOpen) {
                    setIsOpen(true);
                    setActiveIndex(flatItems.length > 0 ? 0 : -1);
                } else if (flatItems.length > 0) {
                    setActiveIndex((prev) => (prev + 1) % flatItems.length);
                }
                return;
            }

            if (e.key === 'ArrowUp') {
                if (!isOpen || flatItems.length === 0) return;
                e.preventDefault();
                setActiveIndex((prev) => (prev <= 0 ? flatItems.length - 1 : prev - 1));
                return;
            }

            if (e.key === 'Enter' && isOpen && activeIndex >= 0 && activeIndex < flatItems.length) {
                e.preventDefault();
                selectItem(flatItems[activeIndex]);
            }
        },
        [activeIndex, close, enabled, flatItems, isOpen, selectItem]
    );

    const dropdownProps = {
        open: enabled && isOpen,
        query,
        recentSuggestions,
        locationSuggestions,
        keywordSuggestions,
        roomSuggestions: roomResults,
        flatItems,
        activeIndex,
        loadingRooms,
        onHoverIndex: setActiveIndex,
        onSelect: selectItem,
        onRemoveRecent: removeRecentSearch,
        onClearRecent: clearRecentSearches,
    };

    return {
        containerRef,
        isOpen: enabled && isOpen,
        open,
        close,
        setActiveIndex,
        handleKeyDown,
        saveRecentSearch,
        dropdownProps,
    };
}
