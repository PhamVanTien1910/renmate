import { useNavigate } from 'react-router-dom';
import { Typography } from 'antd';
import { ImageWithFallback } from '@/app/components/ImageWithFallback';

const { Title } = Typography;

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
            className="relative h-48 sm:h-56 rounded-3xl overflow-hidden group cursor-pointer shadow-md border border-white/20 hover:shadow-2xl hover:-translate-y-1 active:scale-[0.99] transition-all duration-300"
        >
            <ImageWithFallback
                src={area.image}
                alt={area.district}
                crossOrigin="anonymous"
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out"
            />
            {/* Rich gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />

            {/* Top Badge: City name */}
            <div className="absolute top-3 left-3">
                <span className="px-2.5 py-1 rounded-full bg-black/40 backdrop-blur-md text-white/90 text-[11px] font-medium border border-white/20 shadow-xs">
                    📍 {area.city || 'Đà Nẵng'}
                </span>
            </div>

            {/* Bottom Content */}
            <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between">
                <div>
                    <h4 className="font-heading font-extrabold text-lg sm:text-xl text-white drop-shadow-md mb-0 group-hover:text-amber-300 transition-colors">
                        Quận {area.district}
                    </h4>
                    <p className="text-white/80 text-xs font-normal mb-0">
                        {area.count > 0 ? `${area.count} tin đăng khả dụng` : 'Phòng trọ giá tốt'}
                    </p>
                </div>
                <div className="w-8 h-8 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center text-white text-xs font-bold opacity-80 group-hover:opacity-100 group-hover:bg-[#7A5197] group-hover:scale-110 transition-all">
                    →
                </div>
            </div>
        </div>
    );
}
