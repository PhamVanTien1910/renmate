import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowUpDown, RotateCcw } from 'lucide-react';
import type { Room, SortOption } from '../types';
import { SORT_OPTIONS } from '../constants';
import { sortRooms } from '../utils';
import { SearchResultCard } from './SearchResultCard';
import { useFavorites } from '@/app/context/useFavorites';

interface SearchResultsProps {
    results: Room[];
    isSearching: boolean;
    hasSearched: boolean;
    searchError?: string | null;
    onReset?: () => void;
}

export function SearchResults({ results, isSearching, hasSearched, searchError = null, onReset }: SearchResultsProps) {
    const navigate = useNavigate();
    const { t } = useTranslation();
    const [sortBy, setSortBy] = useState<SortOption>('relevant');
    const { isFavorite, addFavorite, removeFavorite } = useFavorites();

    const sortedResults = useMemo(() => sortRooms(results, sortBy), [results, sortBy]);

    const toggleFavorite = (roomId: string) => {
        const room = results.find((r) => r.id === roomId);
        if (!room) return;

        if (isFavorite(roomId)) {
            removeFavorite(roomId);
        } else {
            addFavorite({
                id: room.id,
                name: room.title,
                price: room.price,
                area: room.area,
                address: room.location,
                image: room.image,
                available: room.available,
            });
        }
    };

    const handleViewDetails = (roomId: string) => {
        const room = results.find((r) => r.id === roomId);
        if (room?.rentalId) {
            navigate(`/rental/${room.rentalId}`);
        } else if (room) {
            navigate(`/room/${room.id}`);
        }
    };

    // Loading state
    if (isSearching) {
        return (
            <div className="mt-6.5 text-center py-10.5">
                <div className="inline-flex items-center gap-2.5 text-muted-foreground">
                    <div className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                    <span className="text-sm">{t('search.searching')}</span>
                </div>
            </div>
        );
    }

    // Not searched yet
    if (!hasSearched) {
        return null;
    }

    // Empty state
    if (results.length === 0) {
        return (
            <div className="mt-6.5">
                <div className="bg-card rounded-lg border border-border p-10.5 text-center">
                    <div className="flex flex-col items-center space-y-4">
                        <div className="space-y-1.5">
                            <h3 className="text-lg font-semibold text-foreground">
                                {t('search.results.noResults')}
                            </h3>
                            <p className="text-base text-muted-foreground max-w-md mb-0">
                                {t('search.results.noResultsHint')}
                            </p>
                            {searchError && (
                                <p className="text-destructive text-sm max-w-md">
                                    {searchError}
                                </p>
                            )}
                        </div>
                        {onReset && (
                            <button
                                onClick={onReset}
                                type="button"
                                className="h-8 px-3 border border-input rounded-md text-sm font-medium hover:bg-muted transition-colors flex items-center gap-1.5 cursor-pointer"
                            >
                                <RotateCcw className="w-4 h-4" />
                                {t('search.results.tryOther')}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="mt-6.5 space-y-4">
            {/* Results Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h2 className="text-xl font-semibold text-foreground">{t('search.results.title')}</h2>
                    <p className="text-sm text-muted-foreground mt-1 mb-0">
                        {t('search.results.found', { count: results.length })}
                    </p>
                </div>

                {/* Sort Options */}
                <div className="flex items-center gap-2">
                    <ArrowUpDown className="w-4 h-4 text-muted-foreground" />
                    <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as SortOption)}
                        className="h-8 px-2.5 bg-card border border-input rounded-md focus:outline-none focus:border-primary transition-colors text-sm"
                    >
                        {SORT_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {t(opt.labelKey)}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Results Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {sortedResults.map((room) => (
                    <SearchResultCard
                        key={room.id}
                        room={room}
                        isFavorite={isFavorite(room.id)}
                        onToggleFavorite={toggleFavorite}
                        onViewDetails={handleViewDetails}
                    />
                ))}
            </div>
        </div>
    );
}
