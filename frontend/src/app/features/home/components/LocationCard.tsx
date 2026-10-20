import { ImageWithFallback } from '@/app/components/ImageWithFallback';

interface Location {
    name: string;
    count: string;
    image: string;
}

interface LocationCardProps {
    location: Location;
    onClick?: (name: string) => void;
}

export function LocationCard({ location, onClick }: LocationCardProps) {
    return (
        <div
            onClick={() => onClick?.(location.name)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && onClick?.(location.name)}
            className="relative aspect-[16/10] rounded-lg overflow-hidden cursor-pointer"
        >
            <ImageWithFallback
                src={location.image}
                alt={location.name}
                className="w-full h-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 bg-black/55 px-4 py-2.5 text-white">
                <h3 className="text-base! font-semibold mb-0 text-white">{location.name}</h3>
                <p className="text-white text-sm mb-0">{location.count}</p>
            </div>
        </div>
    );
}
