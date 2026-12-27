import type { TFunction } from 'i18next';
import i18n from '@/i18n';
import type { RoomStatus } from '@/lib/models/room.model';
import type { RentalStatus } from '@/lib/models/rental.model';

// Why a rental cannot take new rooms yet; statuses not listed here are allowed.
export function getRentalCreateRoomBlockedReason(
    t: TFunction = i18n.t.bind(i18n)
): Partial<Record<RentalStatus, string>> {
    return {
        PENDING: t('ll.shared.createRoomBlocked.PENDING'),
        VIOLATE: t('ll.shared.createRoomBlocked.VIOLATE'),
        SUSPEND: t('ll.shared.createRoomBlocked.SUSPEND'),
    };
}

export interface ManagedRoomPostItem {
    room_post_id: string;
    rental_id: string;
    title: string;
    description?: string;
    price: number;
    area: number;
    max_occupants: number;
    status: RoomStatus;
    moderation_status?: import('@/app/features/moderator/shared/types').ModerationDecision;
    thumbnail_url?: string;
    images?: string[];
    amenityIds?: string[];
    amenities?: Array<{ id: string; name: string }>;
    created_at: string;
}

export interface CreateManagedRoomPostInput {
    rental_id: string;
    title: string;
    description?: string;
    price: number;
    area: number;
    max_occupants: number;
    status?: RoomStatus;
    thumbnail_url?: string;
    images?: string[];
    amenityIds?: string[];
}

export function getRoomPostStatusOptions(
    t: TFunction = i18n.t.bind(i18n)
): Array<{ value: RoomStatus; label: string }> {
    return [
        { value: 'PENDING', label: t('ll.shared.roomStatuses.PENDING') },
        { value: 'AVAILABLE', label: t('ll.shared.roomStatuses.AVAILABLE') },
        { value: 'RENTED', label: t('ll.shared.roomStatuses.RENTED') },
        { value: 'MAINTENANCE', label: t('ll.shared.roomStatuses.MAINTENANCE') },
    ];
}
