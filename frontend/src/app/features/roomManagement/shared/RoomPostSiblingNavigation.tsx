import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { listRoomPostsByRentalId } from './room-post-storage';
import type { ManagedRoomPostItem } from './types';

interface RoomPostSiblingNavigationProps {
    rentalId: string;
    roomPostId: string;
    mode: 'detail' | 'edit';
    confirmNavigation?: () => boolean;
}

export function RoomPostSiblingNavigation({
    rentalId,
    roomPostId,
    mode,
    confirmNavigation,
}: RoomPostSiblingNavigationProps) {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [roomPosts, setRoomPosts] = useState<ManagedRoomPostItem[]>([]);

    useEffect(() => {
        let active = true;
        setRoomPosts([]);

        listRoomPostsByRentalId(rentalId)
            .then((items) => {
                if (active) setRoomPosts(items);
            })
            .catch(() => {
                if (active) setRoomPosts([]);
            });

        return () => {
            active = false;
        };
    }, [rentalId, roomPostId]);

    const navigation = useMemo(() => {
        const currentIndex = roomPosts.findIndex((item) => item.room_post_id === roomPostId);
        if (currentIndex < 0) return null;

        return {
            currentIndex,
            previous: roomPosts[currentIndex - 1],
            next: roomPosts[currentIndex + 1],
            total: roomPosts.length,
        };
    }, [roomPostId, roomPosts]);

    if (!navigation || navigation.total < 2) return null;

    const getPath = (targetId: string) =>
        `/rental-management/rentals/${rentalId}/room-posts/${targetId}${mode === 'edit' ? '/edit' : ''}`;

    const goToRoom = (target: ManagedRoomPostItem | undefined) => {
        if (!target) return;
        if (confirmNavigation && !confirmNavigation()) return;
        navigate(getPath(target.room_post_id));
    };

    return (
        <nav aria-label={t('ll.shared.siblingNav.ariaLabel')} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-3 py-2.5 sm:px-4">
            <button
                type="button"
                onClick={() => goToRoom(navigation.previous)}
                disabled={!navigation.previous}
                className="inline-flex min-w-0 items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
            >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                <span className="min-w-0">
                    <span className="block text-[11px] font-normal text-muted-foreground">{t('ll.shared.siblingNav.previous')}</span>
                    <span className="block max-w-28 truncate">{navigation.previous?.title || t('ll.shared.siblingNav.none')}</span>
                </span>
            </button>

            <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                {navigation.currentIndex + 1}/{navigation.total}
            </span>

            <button
                type="button"
                onClick={() => goToRoom(navigation.next)}
                disabled={!navigation.next}
                className="inline-flex min-w-0 items-center gap-2 rounded-lg px-2 py-1.5 text-right text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
            >
                <span className="min-w-0">
                    <span className="block text-[11px] font-normal text-muted-foreground">{t('ll.shared.siblingNav.next')}</span>
                    <span className="block max-w-28 truncate">{navigation.next?.title || t('ll.shared.siblingNav.none')}</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0" />
            </button>
        </nav>
    );
}
