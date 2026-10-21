import type { ManagedRentalItem } from './types';
import { getRentalByIdRequest } from '@/lib/api';

export async function getManagedRentalById(rentalId: string): Promise<ManagedRentalItem | null> {
    try {
        const res = await getRentalByIdRequest(rentalId);
        if (res && res.data) {
            return {
                rental_id: res.data.id,
                user_id: res.data.owner?.id ?? '',
                title: res.data.title,
                summary: res.data.description ?? undefined,
                description: res.data.description ?? undefined,
                city: res.data.location?.city ?? '',
                district: res.data.location?.district ?? '',
                address: res.data.location?.address ?? '',
                property_type: 'boarding_house',
                available_room: res.data.rooms?.length ?? 1,
                status: res.data.status as ManagedRentalItem['status'],
                created_at: res.data.createdAt,
                thumbnail_url: res.data.images?.[0]
            };
        }
    } catch (err) {
        console.error('Failed to fetch rental:', err);
    }

    return null;
}
