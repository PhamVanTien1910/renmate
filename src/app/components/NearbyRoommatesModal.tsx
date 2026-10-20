import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal } from 'antd';
import {
    MapPin,
    Users,
    Sparkles,
    CheckCircle2,
    MessageCircle,
    ArrowRight,
    Flame,
    Clock,
    DollarSign,
    Home,
    HeartHandshake,
    ShieldCheck,
    X,
} from 'lucide-react';
import { ImageWithFallback } from '@/app/components/ImageWithFallback';
import { MOCK_NEARBY_ROOMMATES, type NearbyRoommate } from '@/app/features/roommate/mockNearbyRoommates';
import { useAuth } from '@/app/context/useAuth';
import { useChatBox } from '@/app/context/useChatBox';

interface NearbyRoommatesModalProps {
    open: boolean;
    onClose: () => void;
    initialRoommateId?: string;
}

export function NearbyRoommatesModal({ open, onClose, initialRoommateId }: NearbyRoommatesModalProps) {
    const navigate = useNavigate();
    const { user } = useAuth();
    const chatBox = useChatBox();
    const [selectedId, setSelectedId] = useState<string>(initialRoommateId || MOCK_NEARBY_ROOMMATES[0].id);

    const activeRoommate = MOCK_NEARBY_ROOMMATES.find((r) => r.id === selectedId) || MOCK_NEARBY_ROOMMATES[0];

    const handleChatWithRoommate = (roommate: NearbyRoommate) => {
        onClose();
        if (!user) {
            navigate('/login');
            return;
        }
        if (chatBox) {
            chatBox.openChat();
        } else {
            navigate('/chat');
        }
    };

    const handleGoToRoommatePortal = () => {
        onClose();
        navigate('/roommate');
    };

    return (
        <Modal
            open={open}
            onCancel={onClose}
            footer={null}
            centered
            width={860}
            className="nearby-roommates-modal overflow-hidden p-0 rounded-3xl"
            closeIcon={
                <span className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors">
                    <X className="w-4 h-4" />
                </span>
            }
        >
            <div className="flex flex-col -m-5 sm:-m-6 bg-white rounded-3xl overflow-hidden">
                {/* Header Banner with Live Radar aesthetic */}
                <div className="relative bg-gradient-to-r from-slate-900 via-indigo-950 to-purple-950 text-white p-6 sm:p-7 overflow-hidden">
                    {/* Decorative ambient background glows */}
                    <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />
                    <div className="absolute bottom-0 left-10 w-48 h-48 bg-pink-500/15 rounded-full blur-2xl pointer-events-none" />

                    <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="space-y-1.5">
                            <div className="flex items-center gap-2">
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-bold tracking-wide">
                                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping inline-block" />
                                    RADAR TRỰC TIẾP
                                </span>
                                <span className="text-xs text-purple-200/90 font-medium flex items-center gap-1">
                                    <MapPin className="w-3.5 h-3.5 text-pink-400" />
                                    Khu vực: TP. Đà Nẵng (Bán kính &lt; 2km)
                                </span>
                            </div>
                            <h2 className="text-xl sm:text-2xl font-bold font-heading text-white tracking-tight flex items-center gap-2">
                                <span>3 Bạn Đang Tìm Ở Ghép Gần Vị Trí Của Bạn</span>
                                <Sparkles className="w-5 h-5 text-amber-300 shrink-0" />
                            </h2>
                            <p className="text-slate-300 text-xs sm:text-sm max-w-xl">
                                Hệ thống đối soát tương thích lối sống, giờ giấc sinh hoạt và mức chi tiêu phòng trọ. Chọn hồ sơ để xem chi tiết hoặc kết nối ngay.
                            </p>
                        </div>

                        {/* Social proof count chip */}
                        <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md border border-white/15 px-3.5 py-2 rounded-2xl shrink-0 self-start md:self-auto">
                            <Users className="w-4 h-4 text-purple-300" />
                            <div className="text-xs leading-tight">
                                <p className="font-extrabold text-white text-sm">120+ ứng viên</p>
                                <p className="text-[11px] text-purple-200">đang tìm người ở ghép</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Body Content */}
                <div className="p-5 sm:p-7 space-y-6">
                    {/* Quick Profile Selector Tabs (Horizontal Card List) */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {MOCK_NEARBY_ROOMMATES.map((r) => {
                            const isSelected = r.id === selectedId;
                            return (
                                <button
                                    key={r.id}
                                    type="button"
                                    onClick={() => setSelectedId(r.id)}
                                    className={`relative text-left p-3.5 rounded-2xl border transition-all duration-200 flex items-center gap-3 cursor-pointer ${
                                        isSelected
                                            ? 'bg-purple-50/80 border-[#7A5197] shadow-sm ring-2 ring-[#7A5197]/20 scale-[1.01]'
                                            : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/60'
                                    }`}
                                >
                                    {/* Avatar with live status */}
                                    <div className="relative shrink-0">
                                        <ImageWithFallback
                                            src={r.avatarUrl}
                                            alt={r.fullName}
                                            className="w-12 h-12 rounded-xl object-cover border border-slate-200"
                                        />
                                        {r.isOnline && (
                                            <span
                                                className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white"
                                                title="Đang trực tuyến"
                                            />
                                        )}
                                    </div>

                                    {/* Basic Info */}
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center justify-between gap-1">
                                            <p className="text-sm font-bold text-slate-900 truncate">
                                                {r.fullName}
                                            </p>
                                            <span className="shrink-0 text-[11px] font-extrabold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-md border border-emerald-200">
                                                {r.matchScore}%
                                            </span>
                                        </div>
                                        <p className="text-xs text-slate-500 truncate flex items-center gap-1 mt-0.5">
                                            <MapPin className="w-3 h-3 text-pink-500 shrink-0" />
                                            <span>{r.distance}</span>
                                        </p>
                                        <p className="text-[11px] font-semibold text-purple-700 truncate mt-0.5">
                                            {r.budgetText}
                                        </p>
                                    </div>
                                </button>
                            );
                        })}
                    </div>

                    {/* Detailed Active Profile Card */}
                    <div className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-5 sm:p-6 space-y-5">
                        {/* Top row with name, badge, and fast actions */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                            <div className="flex items-center gap-4">
                                <ImageWithFallback
                                    src={activeRoommate.avatarUrl}
                                    alt={activeRoommate.fullName}
                                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-white shadow-sm"
                                />
                                <div>
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <h3 className="text-lg sm:text-xl font-bold text-slate-900">
                                            {activeRoommate.fullName}
                                        </h3>
                                        <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                                            {activeRoommate.age} tuổi • {activeRoommate.gender}
                                        </span>
                                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-100/70 px-2.5 py-0.5 rounded-full">
                                            <Sparkles className="w-3 h-3" />
                                            {activeRoommate.matchScore}% Độ Tương Thích
                                        </span>
                                    </div>
                                    <p className="text-xs sm:text-sm text-slate-600 mt-1 font-medium">
                                        {activeRoommate.occupation}
                                    </p>
                                    <div className="flex items-center gap-3 text-xs text-slate-500 mt-1.5 flex-wrap">
                                        <span className="flex items-center gap-1 text-slate-700 font-semibold">
                                            <MapPin className="w-3.5 h-3.5 text-pink-500" />
                                            {activeRoommate.distance} ({activeRoommate.district})
                                        </span>
                                        <span className="text-slate-300">•</span>
                                        <span className="text-purple-700 font-bold">
                                            Ngân sách: {activeRoommate.budgetText}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex items-center gap-2 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => handleChatWithRoommate(activeRoommate)}
                                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#7A5197] hover:bg-[#633E7D] text-white text-xs font-bold rounded-xl shadow-xs transition-all active:scale-95 cursor-pointer"
                                >
                                    <MessageCircle className="w-4 h-4" />
                                    Nhắn tin làm quen
                                </button>
                                <button
                                    type="button"
                                    onClick={handleGoToRoommatePortal}
                                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl transition-all cursor-pointer"
                                >
                                    Xem hồ sơ RentMate
                                </button>
                            </div>
                        </div>

                        {/* Status Teaser Banner */}
                        <div className="flex items-center gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-900 text-xs font-medium">
                            <Flame className="w-4 h-4 text-amber-500 shrink-0" />
                            <span><strong>Trạng thái tìm phòng:</strong> {activeRoommate.statusText}</span>
                        </div>

                        {/* Bio quote */}
                        <div>
                            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                                Giới thiệu & Mong muốn
                            </h4>
                            <p className="text-xs sm:text-sm text-slate-700 bg-white p-3.5 rounded-xl border border-slate-200/60 leading-relaxed italic">
                                &ldquo;{activeRoommate.bio}&rdquo;
                            </p>
                        </div>

                        {/* Lifestyle Matrix Grid */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            <div className="bg-white p-3 rounded-xl border border-slate-200/70">
                                <p className="text-[11px] text-slate-400 font-medium">Độ sạch sẽ</p>
                                <p className="text-xs font-bold text-slate-800 mt-0.5">{activeRoommate.lifestyle.cleanliness}</p>
                            </div>
                            <div className="bg-white p-3 rounded-xl border border-slate-200/70">
                                <p className="text-[11px] text-slate-400 font-medium">Giờ đi ngủ</p>
                                <p className="text-xs font-bold text-slate-800 mt-0.5">{activeRoommate.lifestyle.sleepSchedule}</p>
                            </div>
                            <div className="bg-white p-3 rounded-xl border border-slate-200/70">
                                <p className="text-[11px] text-slate-400 font-medium">Hút thuốc</p>
                                <p className="text-xs font-bold text-emerald-600 mt-0.5">
                                    {activeRoommate.lifestyle.smoking ? 'Có hút thuốc' : 'Tuyệt đối không'}
                                </p>
                            </div>
                            <div className="bg-white p-3 rounded-xl border border-slate-200/70">
                                <p className="text-[11px] text-slate-400 font-medium">Thú cưng</p>
                                <p className="text-xs font-bold text-slate-800 mt-0.5">
                                    {activeRoommate.lifestyle.petsAllowed ? 'Yêu động vật' : 'Không nuôi'}
                                </p>
                            </div>
                        </div>

                        {/* Interests & Tags */}
                        <div>
                            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                                Điểm nổi bật & Sở thích
                            </h4>
                            <div className="flex flex-wrap gap-1.5">
                                {activeRoommate.highlights.map((h, i) => (
                                    <span
                                        key={i}
                                        className="text-xs px-2.5 py-1 rounded-full bg-purple-50 text-[#7A5197] border border-purple-200 font-semibold"
                                    >
                                        ✓ {h}
                                    </span>
                                ))}
                                {activeRoommate.lifestyle.interests.map((it, i) => (
                                    <span
                                        key={`interest-${i}`}
                                        className="text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200 font-medium"
                                    >
                                        #{it}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Bottom CTA to View More Candidates */}
                    <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-purple-900 via-slate-900 to-[#3B224F] text-white flex flex-col sm:flex-row items-center justify-between gap-4">
                        <div className="space-y-1 text-center sm:text-left">
                            <p className="text-sm font-bold flex items-center justify-center sm:justify-start gap-1.5">
                                <HeartHandshake className="w-4 h-4 text-pink-400" />
                                Muốn tìm thêm người ở ghép theo tiêu chí của bạn?
                            </p>
                            <p className="text-xs text-slate-300">
                                RentMate có hơn 120+ hồ sơ sinh viên & người đi làm đã xác thực tại các quận Hải Châu, Ngũ Hành Sơn, Sơn Trà...
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={handleGoToRoommatePortal}
                            className="shrink-0 inline-flex items-center gap-2 px-5 py-2.5 bg-white text-slate-900 hover:bg-slate-100 font-bold text-xs rounded-xl shadow-md transition-all active:scale-95 cursor-pointer"
                        >
                            <span>Khám phá toàn bộ hồ sơ</span>
                            <ArrowRight className="w-4 h-4 text-[#7A5197]" />
                        </button>
                    </div>
                </div>
            </div>
        </Modal>
    );
}
