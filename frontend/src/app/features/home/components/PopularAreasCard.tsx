import { useNavigate } from 'react-router-dom';
import { ImageWithFallback } from '@/app/components/ImageWithFallback';

interface PopularArea {
    district: string;
    city: string;
    count: number;
    image: string;
}

interface PopularAreasCardProps {
    area: PopularArea;
}

export function PopularAreasCard({ area }: PopularAreasCardProps) {
    const navigate = useNavigate();

    const handleClick = () => {
        const p = new URLSearchParams();
        // Only pass real district/city so browse page fetches full filtered list from API (not limited to home's 20 items)
        if (area.district && area.district !== 'N/A') p.set('district', area.district);
        if (area.city && area.city !== 'N/A') p.set('city', area.city);
        navigate(`/browse?${p.toString()}`);
    };

    return (
        <div
            onClick={handleClick}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && handleClick()}
            className="relative aspect-[16/10] rounded-lg overflow-hidden cursor-pointer"
        >
            <ImageWithFallback
                src={area.image}
                alt={area.district}
                crossOrigin="anonymous"
                className="w-full h-full object-cover"
            />
            {/* Flat scrim band behind the label */}
            <div className="absolute inset-x-0 bottom-0 bg-black/55 px-4 py-2.5">
                <div>
                    <h4 className="font-semibold text-sm sm:text-base text-white mb-0">
                        Quận {area.district}
                    </h4>
                    <p className="text-white text-xs sm:text-sm font-normal mb-0">
                        {area.city ? `${area.city} · ` : ''}{area.count > 0 ? `${area.count} tin đăng` : 'Phòng trọ giá tốt'}
                    </p>
                </div>
            </div>
        </div>
    );
}
