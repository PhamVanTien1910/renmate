import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { getRecommendRequest } from '@/lib/api';
import { useAuth } from '@/app/context/useAuth';
import { SearchResultCard } from './SearchResultCard';
import { T } from '@/app/components/T';
import type { Room } from '../types';

function recommendItemToRoom(r: {
    id: string;
    rentalId?: string;
    title: string;
    location: { district: string | null; city: string | null } | null;
    images: string[];
    price: number;
    area: number | null;
    amenities?: string[];
    roomStatus?: string;
    available?: boolean;
}): Room {
    return {
        id: r.id,
        title: r.title,
        location: r.location ? [r.location.district, r.location.city].filter(Boolean).join(', ') : 'N/A',
        price: r.price ?? 0,
        area: r.area ?? 0,
        roomType: 'apartment',
        amenities: r.amenities ?? [],
        image: r.images?.[0] || '',
        rating: 0,
        available:
            r.available !== undefined
                ? r.available
                : String(r.roomStatus || '').toUpperCase() === 'AVAILABLE',
        rentalId: r.rentalId || r.id,
    };
}

export function SearchRecommendBlock() {
    const navigate = useNavigate();
    const { t } = useTranslation();
    const { accessToken, authVerified } = useAuth();
    const [rooms, setRooms] = useState<Room[]>([]);
    const [loading, setLoading] = useState(!!accessToken);
    const [hint, setHint] = useState<string>('');

    useEffect(() => {
        if (!authVerified || !accessToken) {
            return;
        }

        const fetchData = async () => {
            setLoading(true);
            try {
                const res = await getRecommendRequest({ token: accessToken });
                setRooms((res.data || []).map(recommendItemToRoom));
                setHint(res.hint || '');
            } catch {
                setRooms([]);
            } finally {
                setLoading(false);
            }
        };

        void fetchData();
    }, [authVerified, accessToken]);

    if (!accessToken || loading || rooms.length === 0) return null;

    return (
        <div className="mb-8">
            <div className="flex items-baseline gap-2 mb-4">
                <h2 className="text-lg sm:text-xl font-semibold text-foreground mb-0">
                    {t('home.recommendedTitle')}
                </h2>
                {hint && <span className="text-xs sm:text-sm font-normal text-muted-foreground">(<T>{hint}</T>)</span>}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                {rooms.slice(0, 6).map((room) => (
                    <SearchResultCard
                        key={room.id}
                        room={room}
                        onViewDetails={() => navigate(`/rental/${room.rentalId || room.id}`)}
                    />
                ))}
            </div>
        </div>
    );
}
