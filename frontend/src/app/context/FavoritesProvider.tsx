import React, { useState, useEffect, useCallback } from 'react';
import i18n from '@/i18n';
import { getMyFavoritesRequest, addFavoriteRequest, removeFavoriteRequest } from '@/lib/api';
import { useAuth } from './useAuth';
import { FavoritesContext } from './favorites-context';
import type { FavoriteRoom } from './favorites-context';

function mapApiRoomToFavorite(api: {
    id: string;
    title?: string;
    roomName?: string | null;
    price: number;
    area?: number | null;
    address?: string;
    images?: string[];
    available?: boolean;
}): FavoriteRoom {
    return {
        id: api.id,
        name: api.title || api.roomName || i18n.t('shared.roomFallback'),
        price: api.price,
        area: api.area ?? 0,
        address: api.address ?? '',
        image: api.images?.[0] ?? '',
        available: api.available ?? true,
    };
}

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
    const { accessToken, authVerified } = useAuth();
    const [favorites, setFavorites] = useState<FavoriteRoom[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    const refreshFavorites = useCallback(async () => {
        // Clear any old guest favorites stored in localStorage
        localStorage.removeItem('favoriteRooms');

        if (!authVerified || !accessToken) {
            setFavorites([]);
            return;
        }
        setIsLoading(true);
        try {
            const res = await getMyFavoritesRequest({ token: accessToken });
            const list = (res.data || []).map(mapApiRoomToFavorite);
            setFavorites(list);
        } catch {
            setFavorites([]);
        } finally {
            setIsLoading(false);
        }
    }, [authVerified, accessToken]);

    useEffect(() => {
        refreshFavorites();
    }, [refreshFavorites]);

    const addFavorite = useCallback(
        async (room: FavoriteRoom) => {
            if (!accessToken) return;
            setFavorites((prev) => {
                if (prev.some((r) => r.id === room.id)) return prev;
                return [...prev, room];
            });
            try {
                await addFavoriteRequest(room.id, { token: accessToken });
                await refreshFavorites();
            } catch {
                setFavorites((prev) => prev.filter((r) => r.id !== room.id));
            }
        },
        [accessToken, refreshFavorites]
    );

    const removeFavorite = useCallback(
        async (roomId: string) => {
            if (!accessToken) return;
            setFavorites((prev) => prev.filter((room) => room.id !== roomId));
            try {
                await removeFavoriteRequest(roomId, { token: accessToken });
                await refreshFavorites();
            } catch {
                await refreshFavorites();
            }
        },
        [accessToken, refreshFavorites]
    );

    const isFavorite = useCallback(
        (roomId: string): boolean => {
            if (!accessToken) return false;
            return favorites.some((room) => room.id === roomId);
        },
        [favorites, accessToken]
    );

    return (
        <FavoritesContext.Provider
            value={{
                favorites,
                addFavorite,
                removeFavorite,
                isFavorite,
                isLoading,
                refreshFavorites,
            }}
        >
            {children}
        </FavoritesContext.Provider>
    );
}
