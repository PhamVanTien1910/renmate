import type { RoomStatus } from '@/lib/models/room.model';
import type { RentalStatus } from '@/lib/models/rental.model';

// Why a rental cannot take new rooms yet; statuses not listed here are allowed.
export const RENTAL_CREATE_ROOM_BLOCKED_REASON: Partial<Record<RentalStatus, string>> = {
    PENDING: 'Khu trọ đang chờ admin duyệt. Bạn có thể tạo phòng sau khi được duyệt.',
    VIOLATE: 'Khu trọ đã bị từ chối duyệt nên không thể tạo phòng.',
    SUSPEND: 'Khu trọ đang bị tạm khóa nên không thể tạo phòng.',
};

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

export const ROOM_POST_STATUS_OPTIONS: Array<{ value: RoomStatus; label: string }> = [
    { value: 'PENDING', label: 'Chờ duyệt' },
    { value: 'AVAILABLE', label: 'Còn trống' },
    { value: 'RENTED', label: 'Đã có người thuê' },
    { value: 'MAINTENANCE', label: 'Bảo trì' },
];
