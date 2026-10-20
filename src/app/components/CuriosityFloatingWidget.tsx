import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { MapPin, X, ArrowRight, Sparkles } from 'lucide-react';
import { ImageWithFallback } from '@/app/components/ImageWithFallback';
import { MOCK_NEARBY_ROOMMATES } from '@/app/features/roommate/mockNearbyRoommates';
import { NearbyRoommatesModal } from '@/app/components/NearbyRoommatesModal';

export function CuriosityFloatingWidget() {
    const location = useLocation();
    const [isVisible, setIsVisible] = useState(false);
    const [isDismissed, setIsDismissed] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);

    // Only show on public browsing pages (like /home, /, /rooms, /browse)
    const allowedPaths = ['/', '/home', '/rooms', '/browse'];
    const shouldShowOnPath = allowedPaths.includes(location.pathname);

    useEffect(() => {
        // Check session storage if user closed it previously
        const dismissed = sessionStorage.getItem('ezroom_dismissed_nearby_widget') === 'true';
        if (dismissed) {
            setIsDismissed(true);
            return;
        }

        // Delay 1.5 seconds for a pleasant pop-in effect
        const timer = setTimeout(() => {
            setIsVisible(true);
        }, 1500);

        return () => clearTimeout(timer);
    }, []);

    const handleDismiss = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsVisible(false);
        setIsDismissed(true);
        sessionStorage.setItem('ezroom_dismissed_nearby_widget', 'true');
    };

    if (!shouldShowOnPath || isDismissed || !isVisible) {
        return (
            <NearbyRoommatesModal
                open={isModalOpen}
                onClose={() => setIsModalOpen(false)}
            />
        );
    }

    return (
        <>
            <div
                role="button"
                tabIndex={0}
                onClick={() => setIsModalOpen(true)}
                onKeyDown={(e) => e.key === 'Enter' && setIsModalOpen(true)}
                className="fixed bottom-6 left-6 z-[9990] max-w-[340px] sm:max-w-[370px] bg-white/95 backdrop-blur-md border border-purple-200/90 rounded-2xl p-3.5 shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-[1.02] cursor-pointer group animate-in fade-in slide-in-from-bottom-5"
            >
                {/* Header row with live indicator & close button */}
                <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 text-[10px] font-bold uppercase tracking-wider">
                        <span className="relative flex h-1.5 w-1.5">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
                        </span>
                        Đà Nẵng &bull; Gần bạn &lt; 2km
                    </span>
                    <button
                        type="button"
                        onClick={handleDismiss}
                        className="text-slate-400 hover:text-slate-600 p-1 rounded-full hover:bg-slate-100 transition-colors"
                        title="Đóng thông báo"
                    >
                        <X className="w-3.5 h-3.5" />
                    </button>
                </div>

                {/* Content */}
                <div className="flex items-center gap-3">
                    {/* Face pile */}
                    <div className="flex items-center -space-x-3 shrink-0">
                        {MOCK_NEARBY_ROOMMATES.map((r, i) => (
                            <div
                                key={r.id}
                                className="relative rounded-full p-0.5 bg-white shadow-xs"
                                style={{ zIndex: 10 - i }}
                            >
                                <ImageWithFallback
                                    src={r.avatarUrl}
                                    alt={r.fullName}
                                    className="w-9 h-9 rounded-full object-cover border border-purple-200"
                                />
                                {r.isOnline && (
                                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white" />
                                )}
                            </div>
                        ))}
                    </div>

                    {/* Text */}
                    <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-slate-900 group-hover:text-purple-700 transition-colors truncate">
                            Có 3 người đang tìm ở ghép gần đây!
                        </p>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5 flex items-center gap-1">
                            <span>Tương thích đến 96%</span>
                            <span className="text-slate-300">&bull;</span>
                            <span className="text-purple-600 font-semibold">2 - 3.5 tr</span>
                        </p>
                    </div>

                    {/* Arrow CTA */}
                    <span className="shrink-0 w-7 h-7 rounded-xl bg-purple-50 group-hover:bg-[#7A5197] group-hover:text-white text-[#7A5197] flex items-center justify-center transition-colors">
                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                </div>
            </div>

            {/* Interactive Modal */}
            <NearbyRoommatesModal
                open={isModalOpen}
                onClose={() => setIsModalOpen(false)}
            />
        </>
    );
}
