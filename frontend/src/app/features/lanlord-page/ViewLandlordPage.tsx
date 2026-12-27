import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Header, Footer } from '@/app/features/home/components';
import { getLandlordProfileRequest } from '@/lib/api';
import type { LandlordProfileResponse } from '@/lib/api';
import { LandlordProfileHeader } from './components/LandlordProfileHeader';
import { LandlordRentalList } from './components/LandlordRentalList';
import { LandlordReviews } from './components/LandlordReviews';

type LandlordData = LandlordProfileResponse['data'];

export function ViewLandlordPage() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { t } = useTranslation();
    const [data, setData] = useState<LandlordData | null>(null);
    const [loading, setLoading] = useState(!!id);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!id) {
            return;
        }

        const fetchData = async () => {
            setLoading(true);
            setError(null);
            try {
                const res = await getLandlordProfileRequest(id);
                if (!res?.data) {
                    setError(t('rentalDetail.invalidData'));
                    return;
                }
                setData(res.data);
            } catch (e) {
                const msg = e instanceof Error ? e.message : t('pub.landlord.loadError');
                setError(msg);
                console.error('[ViewLandlordPage]', id, e);
            } finally {
                setLoading(false);
            }
        };

        void fetchData();
    }, [id, t]);

    const handleLogin = () => navigate('/login');
    const handleRegister = () => navigate('/register');

    const renderContent = () => {
        if (!id) {
            return (
                <div className="flex flex-col items-center justify-center py-20 gap-4">
                    <p className="text-muted-foreground text-lg">{t('pub.landlord.missingId')}</p>
                    <button
                        type="button"
                        onClick={() => navigate('/browse')}
                        className="text-primary font-medium hover:underline"
                    >
                        {t('rentalDetail.viewAllRentals')}
                    </button>
                </div>
            );
        }

        if (loading) {
            return (
                <div className="flex flex-col items-center justify-center py-20">
                    <div className="animate-spin w-5 h-5 border-2 border-primary border-t-transparent rounded-full mb-2.5" />
                    <p className="text-muted-foreground">{t('pub.landlord.loadingProfile')}</p>
                </div>
            );
        }

        if (error || !data) {
            return (
                <div className="flex flex-col items-center justify-center py-20 gap-4">
                    <p className="text-muted-foreground text-base">
                        {error || t('pub.landlord.notFound')}
                    </p>
                    <button
                        type="button"
                        onClick={() => navigate('/browse')}
                        className="text-primary font-medium hover:underline"
                    >
                        {t('pub.landlord.backToHome')}
                    </button>
                </div>
            );
        }

        const rawAny = data as Record<string, unknown>;
        const user = data.user || {
            fullName: String(rawAny.fullName ?? t('rentalDetail.defaultLandlordName')),
            avatarUrl: (rawAny.avatarUrl as string | null) ?? null,
            phone: (rawAny.phone as string | null) ?? null,
            createdAt: String(rawAny.createdAt ?? new Date().toISOString()),
        };
        const stats = data.stats || {
            totalRentals: Array.isArray(data.rentals) ? data.rentals.length : (Number(rawAny.totalRooms ?? 0) > 0 ? 1 : 0),
            activeRentals: Array.isArray(data.rentals) ? data.rentals.length : (Number(rawAny.totalRooms ?? 0) > 0 ? 1 : 0),
            totalRooms: Number(rawAny.totalRooms ?? 0),
            availableRooms: Number(rawAny.availableRooms ?? rawAny.totalRooms ?? 0),
            totalReviews: Number(rawAny.totalReviews ?? 0),
            avgRating: Number(rawAny.averageRating ?? rawAny.avgRating ?? 5.0),
        };
        const rentals = Array.isArray(data.rentals) ? data.rentals : [];
        const rooms = Array.isArray(data.rooms) ? data.rooms : [];
        const reviews = Array.isArray(data.reviews) ? data.reviews : [];

        return (
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6.5 space-y-6.5">
                <LandlordProfileHeader landlordId={id!} user={user} stats={stats} />
                <LandlordRentalList
                    rentals={rentals}
                    rooms={rooms}
                    stats={stats}
                />
                <LandlordReviews
                    reviews={reviews}
                    avgRating={stats.avgRating}
                    totalReviews={stats.totalReviews}
                />
            </div>
        );
    };

    return (
        <div className="min-h-dvh bg-background">
            <Header onLogin={handleLogin} onRegister={handleRegister} />
            <main className="min-h-[60vh]">{renderContent()}</main>
            <Footer />
        </div>
    );
}
