import { useEffect, useState, type ReactNode } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import i18n from '@/i18n';
import { RoomDetail } from './components/RoomDetail';
import { getRoomByIdForSearchRoomateRequest } from '@/lib/api';
import type { RoomDetailData } from './types';
import { Header, Footer } from '@/app/features/home/components';

function RoomDetailShell({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  return (
    <div className="min-h-dvh bg-background flex flex-col">
      <Header onLogin={() => navigate('/login')} onRegister={() => navigate('/register')} />
      <div className="flex-1 flex flex-col min-h-0">{children}</div>
      <Footer />
    </div>
  );
}

function mapApiToRoomDetailData(api: Record<string, unknown>): RoomDetailData {
  type LandlordProfile = {
    id?: string;
    fullName?: string;
    phone?: string;
    email?: string;
    avatarUrl?: string;
    totalRooms?: number;
    experienceYears?: number;
    averageRating?: number;
    totalReviews?: number;
  };
  const rental = (api.rental as { title?: string; location?: { address?: string; district?: string; city?: string; latitude?: number; longitude?: number }; owner?: LandlordProfile }) || {};
  const loc = rental.location;
  const address = loc ? [loc.address, loc.district, loc.city].filter(Boolean).join(', ') : String(api.address ?? '');
  const latitude = typeof api.latitude === 'number' ? api.latitude : loc?.latitude;
  const longitude = typeof api.longitude === 'number' ? api.longitude : loc?.longitude;
  const landlordObj = (api.landlord as LandlordProfile) || {};
  const owner = rental.owner || {};
  const images = (api.images as string[]) || [];

  const rawAmenities = Array.isArray(api.amenities)
    ? api.amenities
    : Array.isArray(api.amenityList)
    ? api.amenityList
    : [];

  const amenities = rawAmenities
    .map((a: unknown) => {
      if (typeof a === 'string') return a;
      if (a && typeof a === 'object' && 'name' in a) return String((a as { name?: string }).name);
      return '';
    })
    .filter(Boolean);

  const rawStatus = String(api.status ?? '').toUpperCase();
  const isNearlyAvailable = Boolean(api.isNearlyAvailable);
  const statusMap: Record<string, RoomDetailData['status']> = {
    AVAILABLE: 'available',
    RENTED: 'occupied',
    MAINTENANCE: 'maintenance',
    PENDING: 'available' as RoomDetailData['status'],
  };
  const status = isNearlyAvailable ? 'nearly_available' : (statusMap[rawStatus] ?? 'available');

  return {
    id: String(api.id ?? ''),
    title: String(api.roomName ?? api.title ?? i18n.t('roomDetail.defaultRoomTitle')),
    description: String(api.description ?? ''),
    price: Number(api.price ?? 0),
    area: Number(api.sizeM2 ?? api.area ?? 0),
    max_occupants: Number(api.maxPeople ?? api.max_occupants ?? 1),
    roomType: String(api.roomType ?? ''),
    status,
    availableFrom: (api.availableFrom as string | null) ?? null,
    daysUntilAvailable: (api.daysUntilAvailable as number | null) ?? null,
    address,
    latitude,
    longitude,
    images: images.length > 0 ? images : ['/placeholder-room.svg'],
    amenities,
    rentalName: String(rental.title ?? api.rentalTitle ?? i18n.t('roomDetail.defaultRentalTitle')),
    averageRating: typeof api.averageRating === 'number' ? api.averageRating : (typeof api.rating === 'number' ? api.rating : undefined),
    totalReviews: typeof api.totalReviews === 'number' ? api.totalReviews : (typeof api.reviewCount === 'number' ? api.reviewCount : undefined),
    landlord: {
      id: String(landlordObj.id ?? owner.id ?? ''),
      name: String(landlordObj.fullName ?? owner.fullName ?? i18n.t('roomDetail.defaultLandlordName')),
      phone: String(landlordObj.phone ?? owner.phone ?? ''),
      email: String(landlordObj.email ?? ''),
      avatar: String(landlordObj.avatarUrl ?? owner.avatarUrl ?? ''),
      totalRooms: Number(landlordObj.totalRooms ?? owner.totalRooms ?? 0),
      experienceYears: Number(landlordObj.experienceYears ?? owner.experienceYears ?? 0),
      averageRating: typeof (landlordObj.averageRating ?? owner.averageRating) === 'number' ? Number(landlordObj.averageRating ?? owner.averageRating) : undefined,
      totalReviews: typeof (landlordObj.totalReviews ?? owner.totalReviews) === 'number' ? Number(landlordObj.totalReviews ?? owner.totalReviews) : undefined,
    },
  };
}

export function RoomDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [room, setRoom] = useState<RoomDetailData | null>(null);
  const [loading, setLoading] = useState(!!id);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      return;
    }
    getRoomByIdForSearchRoomateRequest(id)
      .then((res) => setRoom(mapApiToRoomDetailData(res.data as Record<string, unknown>)))
      .catch((e) => setError(e instanceof Error ? e.message : t('roomDetail.loadError')))
      .finally(() => setLoading(false));
  }, [id, t]);

  if (!id) {
    return (
      <RoomDetailShell>
        <div className="flex-1 flex items-center justify-center px-4 py-16">
          <p className="text-muted-foreground">{t('roomDetail.notFound')}</p>
        </div>
      </RoomDetailShell>
    );
  }

  if (loading) {
    return (
      <RoomDetailShell>
        <div className="flex-1 flex items-center justify-center px-4 py-16">
          <div className="text-muted-foreground">{t('roomDetail.loading')}</div>
        </div>
      </RoomDetailShell>
    );
  }

  if (error || !room) {
    return (
      <RoomDetailShell>
        <div className="flex-1 flex items-center justify-center px-4 py-16">
          <p className="text-muted-foreground">{error || t('roomDetail.notFound')}</p>
        </div>
      </RoomDetailShell>
    );
  }

  return (
    <RoomDetailShell>
      <RoomDetail room={room} onBack={() => navigate(-1)} />
    </RoomDetailShell>
  );
}
