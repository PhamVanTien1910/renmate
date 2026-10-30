import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowUpDown, RotateCcw, Loader2 } from 'lucide-react';
import { message } from 'antd';
import type { Room, SortOption } from '../types';
import { SORT_OPTIONS } from '../constants';
import { sortRooms } from '../utils';
import { SearchResultCard } from './SearchResultCard';
import { useFavorites } from '@/app/context/useFavorites';
import { useAuth } from '@/app/context/useAuth';
import { Select } from '@/app/components/Select';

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
    const { user, accessToken } = useAuth();
    const [sortBy, setSortBy] = useState<SortOption>('relevant');
    const { isFavorite, addFavorite, removeFavorite } = useFavorites();

    const sortedResults = useMemo(() => sortRooms(results, sortBy), [results, sortBy]);

    const toggleFavorite = (roomId: string) => {
        if (!user || !accessToken) {
            message.warning('Vui lòng đăng nhập để lưu tin yêu thích');
            navigate('/login');
            return;
        }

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
            <div className="mt-8 text-center py-12">
                <div className="inline-flex items-center gap-2 text-muted-foreground text-sm">
                    <Loader2 className="w-5 h-5 animate-spin text-primary" />
                    <span>{t('search.searching')}</span>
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
            <div className="mt-8">
                <div className="bg-muted/30 rounded-lg p-8 sm:p-12 text-center">
                    <div className="max-w-md mx-auto space-y-3">
                        <h3 className="text-base sm:text-lg font-semibold text-foreground mb-1">
                            {t('search.results.noResults')}
                        </h3>
                        <p className="text-sm text-muted-foreground mb-4">
                            {t('search.results.noResultsHint')}
                        </p>
                        {searchError && (
                            <p className="text-destructive text-sm mb-4">
                                {searchError}
                            </p>
                        )}
                        {onReset && (
                            <button
                                onClick={onReset}
                                type="button"
                                className="h-8 px-3.5 bg-muted hover:bg-muted-hover text-foreground rounded-md text-xs sm:text-sm font-medium transition-colors inline-flex items-center gap-1.5 cursor-pointer active:scale-[0.98]"
                            >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>{t('search.results.tryOther')}</span>
                            </button>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="mt-8 space-y-4">
            {/* Results Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                <div>
                    <h2 className="text-lg sm:text-xl font-semibold text-foreground mb-0">
                        {t('search.results.title')}
                    </h2>
                    <p className="text-xs sm:text-sm text-muted-foreground mb-0">
                        {t('search.results.found', { count: results.length })}
                    </p>
                </div>

                {/* Sort Options */}
                <div className="flex items-center gap-2 self-start sm:self-auto">
                    <ArrowUpDown className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                    <Select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as SortOption)}
                        size="sm"
                    >
                        {SORT_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {t(opt.labelKey)}
                            </option>
                        ))}
                    </Select>
                </div>
            </div>

            {/* Results Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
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
