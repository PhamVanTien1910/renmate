import type { TFunction } from 'i18next';
import i18n from '@/i18n';
import type { RentalStatus } from '@/lib/models/rental.model';

export type PropertyType = 'boarding_house' | 'apartment' | 'house' | 'studio';

export interface ManagedRentalItem {
    rental_id: string;
    user_id: string;
    title: string;
    summary?: string;
    description?: string;
    city: string;
    district: string;
    address: string;
    property_type: PropertyType;
    available_room: number;
    status: RentalStatus;
    thumbnail_url?: string;
    created_at: string;
}

export interface CreateManagedRentalInput {
    user_id: string;
    title: string;
    summary?: string;
    description?: string;
    city: string;
    district: string;
    address: string;
    property_type: PropertyType;
    available_room: number;
    status: RentalStatus;
    thumbnail_url?: string;
}

export function getPropertyTypeOptions(
    t: TFunction = i18n.t.bind(i18n)
): Array<{ value: PropertyType; label: string }> {
    return [
        { value: 'boarding_house', label: t('ll.shared.propertyTypes.boarding_house') },
        { value: 'apartment', label: t('ll.shared.propertyTypes.apartment') },
        { value: 'house', label: t('ll.shared.propertyTypes.house') },
        { value: 'studio', label: t('ll.shared.propertyTypes.studio') },
    ];
}

export function getRentalStatusOptions(
    t: TFunction = i18n.t.bind(i18n)
): Array<{ value: RentalStatus; label: string }> {
    return [
        { value: 'AVAILABLE', label: t('ll.shared.rentalStatuses.AVAILABLE') },
        { value: 'UNAVAILABLE', label: t('ll.shared.rentalStatuses.UNAVAILABLE') },
        { value: 'HIDDEN', label: t('ll.shared.rentalStatuses.HIDDEN') },
        { value: 'VIOLATE', label: t('ll.shared.rentalStatuses.VIOLATE') },
        { value: 'PENDING', label: t('ll.shared.rentalStatuses.PENDING') },
        { value: 'SUSPEND', label: t('ll.shared.rentalStatuses.SUSPEND') },
    ];
}
