export interface RoomDetailData {
  id: string;
  title: string;
  description: string;
  price: number;
  area: number;
  max_occupants: number;
  roomType?: string;
  status: 'available' | 'occupied' | 'maintenance' | 'nearly_available';
  availableFrom?: string | null;
  daysUntilAvailable?: number | null;
  address: string;
  latitude?: number;
  longitude?: number;
  images: string[];
  amenities: string[];
  rentalName: string;
  averageRating?: number;
  totalReviews?: number;
  landlord: {
    id: string;
    name: string;
    phone: string;
    email: string;
    avatar: string;
    totalRooms?: number;
    experienceYears?: number;
    averageRating?: number;
    totalReviews?: number;
  };
}
