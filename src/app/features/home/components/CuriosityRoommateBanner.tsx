import { useState } from 'react';
import { Sparkles, MapPin, Users, ArrowRight, Eye, Flame, ShieldCheck } from 'lucide-react';
import { ImageWithFallback } from '@/app/components/ImageWithFallback';
import { MOCK_NEARBY_ROOMMATES } from '@/app/features/roommate/mockNearbyRoommates';
import { NearbyRoommatesModal } from '@/app/components/NearbyRoommatesModal';

export function CuriosityRoommateBanner() {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedRoommateId, setSelectedRoommateId] = useState<string | undefined>(undefined);

    const handleOpenModal = (id?: string) => {
        setSelectedRoommateId(id);
        setIsModalOpen(true);
    };

    return (
        <>
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
                <div
                    role="button"
                    tabIndex={0}
                    onClick={() => handleOpenModal()}
                    onKeyDown={(e) => e.key === 'Enter' && handleOpenModal()}
                    className="group relative cursor-pointer overflow-hidden rounded-3xl border border-purple-200/80 bg-gradient-to-r from-purple-50 via-indigo-50/60 to-pink-50/70 p-5 sm:p-6 lg:p-7 shadow-md hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5"
                >
                    {/* Background decorative animated or glowing elements */}
                    <div className="absolute -top-16 -right-16 w-56 h-56 rounded-full bg-purple-400/15 blur-3xl pointer-events-none group-hover:scale-125 transition-transform duration-500" />
                    <div className="absolute -bottom-16 -left-16 w-56 h-56 rounded-full bg-pink-400/15 blur-3xl pointer-events-none" />

                    <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                        {/* Left Side: Intriguing copy & badges */}
                        <div className="space-y-3 flex-1">
                            {/* Live status badge */}
                            <div className="flex items-center gap-2 flex-wrap">
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 text-xs font-bold uppercase tracking-wider shadow-2xs">
                                    <span className="relative flex h-2 w-2">
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                                    </span>
                                    Gợi ý theo vị trí của bạn
                                </span>
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-purple-100 text-purple-800 text-xs font-semibold">
                                    <MapPin className="w-3.5 h-3.5 text-purple-600" />
                                    Đà Nẵng &bull; Bán kính &lt; 2km
                                </span>
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-xs font-semibold">
                                    <Flame className="w-3 h-3 text-amber-500" />
                                    Vừa có người tìm 15 phút trước
                                </span>
                            </div>

                            {/* Main Curiosity Headline */}
                            <div className="space-y-1">
                                <h3 className="text-xl sm:text-2xl lg:text-[1.65rem] font-heading font-extrabold text-slate-900 tracking-tight leading-snug group-hover:text-purple-900 transition-colors">
                                    Có <span className="text-[#7A5197] underline decoration-purple-300 underline-offset-4 decoration-2">3 người</span> đang tìm ở ghép gần khu vực của bạn!
                                </h3>
                                <p className="text-slate-600 text-xs sm:text-sm max-w-2xl leading-relaxed">
                                    Họ có cùng mức ngân sách <strong>2.0 - 4.2 triệu/tháng</strong>, thói quen sạch sẽ và tỷ lệ tương thích lối sống lên tới <strong>96%</strong>.
                                </p>
                            </div>

                            {/* Mini Candidate Previews (District Tags) */}
                            <div className="flex items-center gap-2 pt-1 flex-wrap">
                                {MOCK_NEARBY_ROOMMATES.map((r) => (
                                    <div
                                        key={r.id}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleOpenModal(r.id);
                                        }}
                                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/90 border border-purple-100 hover:border-purple-300 shadow-2xs text-xs text-slate-700 hover:text-purple-700 font-medium transition-all hover:scale-105"
                                    >
                                        <div className="relative">
                                            <ImageWithFallback
                                                src={r.avatarUrl}
                                                alt={r.fullName}
                                                className="w-5 h-5 rounded-full object-cover"
                                            />
                                            {r.isOnline && (
                                                <span className="absolute -bottom-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-emerald-500 border border-white" />
                                            )}
                                        </div>
                                        <span><strong>{r.fullName.split(' ').slice(-1)[0]}</strong> ({r.district} &bull; {r.distance})</span>
                                        <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-1 rounded">
                                            {r.matchScore}%
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Right Side: Stack of Avatars + Interactive Call to Action */}
                        <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between lg:justify-center gap-4 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-purple-100/60">
                            {/* Avatar stack */}
                            <div className="flex items-center -space-x-3.5 hover:space-x-1 transition-all duration-300">
                                {MOCK_NEARBY_ROOMMATES.map((r, idx) => (
                                    <div
                                        key={r.id}
                                        className="relative rounded-2xl p-0.5 bg-gradient-to-tr from-purple-500 to-pink-500 shadow-md transition-transform group-hover:scale-110"
                                        style={{ zIndex: 10 - idx }}
                                    >
                                        <ImageWithFallback
                                            src={r.avatarUrl}
                                            alt={r.fullName}
                                            className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl object-cover border-2 border-white"
                                        />
                                        {r.isOnline && (
                                            <span
                                                className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white"
                                                title="Đang trực tuyến"
                                            />
                                        )}
                                    </div>
                                ))}
                                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-purple-700 text-white font-extrabold text-xs sm:text-sm flex items-center justify-center border-2 border-white shadow-md z-0">
                                    +120
                                </div>
                            </div>

                            {/* CTA Action Button */}
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handleOpenModal();
                                }}
                                className="inline-flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-[#7A5197] to-[#5a3875] hover:from-[#674082] hover:to-[#4e2e67] text-white font-bold text-xs sm:text-sm rounded-2xl shadow-md hover:shadow-lg transition-all group-hover:scale-105 active:scale-95 cursor-pointer"
                            >
                                <Eye className="w-4 h-4 text-purple-200" />
                                <span>Mở xem 3 hồ sơ này</span>
                                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                            </button>
                        </div>
                    </div>
                </div>
            </section>

            {/* Interactive Modal */}
            <NearbyRoommatesModal
                open={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                initialRoommateId={selectedRoommateId}
            />
        </>
    );
}
