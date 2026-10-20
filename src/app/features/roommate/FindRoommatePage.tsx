import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '@/app/features/home/components';
import { useAuth } from '@/app/context/useAuth';
import { useChatBox } from '@/app/context/useChatBox';
import { ImageWithFallback } from '@/app/components/ImageWithFallback';
import { RoommateProfileModal } from './RoommateProfileModal';
import {
    Users,
    UserPlus,
    Loader2,
    Check,
    X,
    MessageCircle,
    Eye,
    Search,
    SlidersHorizontal,
    MapPin,
    Banknote,
    Home,
    DoorOpen,
    Link2,
    Copy,
    ExternalLink,
    TrendingUp,
    ShieldCheck,
    CheckCircle2,
    Compass,
    Award,
    ChevronRight,
    Filter,
} from 'lucide-react';
import {
    getRoommateSuggestionsRequest,
    getRoommateMatchesRequest,
    sendRoommateRequestRequest,
    updateRoommateMatchStatusRequest,
    getMyActiveRoomsRequest,
    inviteRoommateRequest,
    fetchAuthMe,
    type RoommateSuggestionItem,
    type RoommateMatchItem,
    type MyActiveRoomItem,
} from '@/lib/api';

const AVATAR_PLACEHOLDER = '/avatar-facebook-mac-dinh.jpg';

// Mock Roommate Suggestions for Da Nang Tenants
const MOCK_ROOMMATE_SUGGESTIONS: RoommateSuggestionItem[] = [
    {
        user: {
            id: 'mock-1',
            fullName: 'Nguyễn Hoàng Nam',
            avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80',
            gender: 'Nam',
        },
        matchScore: 96,
        cfScore: 90,
        experienceScore: 95,
        wouldLiveAgainRate: 98,
        isSameGender: true,
        matchStatus: null,
        lifestyle: {
            smoking: false,
            drinking: false,
            pets_allowed: true,
            sleep_schedule: '23h00',
            work_from_home: true,
            personalityType: 'Hướng nội',
            social_level: 'Hòa đồng & Lịch sự',
            cleanliness: 'Rất cao (9/10)',
            noise_tolerance: 'Yên tĩnh',
            guest_frequency: 'Thỉnh thoảng',
            interests: ['Công nghệ', 'Bóng rổ', 'Cà phê', 'Nhạc Lo-fi'],
            deal_breakers: 'Hút thuốc trong phòng',
            languages: ['Tiếng Việt', 'Tiếng Anh'],
        },
        preference: {
            preferred_districts: ['Hải Châu', 'Thanh Khê'],
            room_type: 'Phòng khép kín / Căn hộ',
            budget_min: 2500000,
            budget_max: 3500000,
            preferredLocation: 'Hải Châu, Đà Nẵng',
        },
    },
    {
        user: {
            id: 'mock-2',
            fullName: 'Phạm Trần Khánh Linh',
            avatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=300&auto=format&fit=crop&q=80',
            gender: 'Nữ',
        },
        matchScore: 94,
        cfScore: 88,
        experienceScore: 92,
        wouldLiveAgainRate: 96,
        isSameGender: true,
        matchStatus: null,
        lifestyle: {
            smoking: false,
            drinking: false,
            pets_allowed: false,
            sleep_schedule: '22h30',
            work_from_home: false,
            personalityType: 'Thân thiện',
            social_level: 'Thân thiện, Nhẹ nhàng',
            cleanliness: 'Tuyệt đối (10/10)',
            noise_tolerance: 'Rất yên tĩnh',
            guest_frequency: 'Hiếm khi',
            interests: ['Vẽ tranh', 'Sách', 'Cà phê', 'Tiếng Anh'],
            deal_breakers: 'Ồn ào sau 22h, bừa bãi',
            languages: ['Tiếng Việt'],
        },
        preference: {
            preferred_districts: ['Ngũ Hành Sơn', 'Sơn Trà'],
            room_type: 'Phòng trọ sinh viên',
            budget_min: 2000000,
            budget_max: 2800000,
            preferredLocation: 'Ngũ Hành Sơn, Đà Nẵng',
        },
    },
    {
        user: {
            id: 'mock-3',
            fullName: 'Lê Quốc Bảo',
            avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80',
            gender: 'Nam',
        },
        matchScore: 91,
        cfScore: 85,
        experienceScore: 90,
        wouldLiveAgainRate: 94,
        isSameGender: true,
        matchStatus: null,
        lifestyle: {
            smoking: false,
            drinking: false,
            pets_allowed: true,
            sleep_schedule: '24h00',
            work_from_home: true,
            personalityType: 'Hướng ngoại',
            social_level: 'Hướng ngoại & Cởi mở',
            cleanliness: 'Khá (8/10)',
            noise_tolerance: 'Thoải mái',
            guest_frequency: 'Cuối tuần',
            interests: ['Nhiếp ảnh', 'Phượt', 'Mèo', 'UI/UX'],
            deal_breakers: 'Không dọn rác đúng nơi',
            languages: ['Tiếng Việt', 'Tiếng Anh'],
        },
        preference: {
            preferred_districts: ['Sơn Trà', 'Hải Châu'],
            room_type: 'Căn hộ Studio',
            budget_min: 3000000,
            budget_max: 4000000,
            preferredLocation: 'Sơn Trà, Đà Nẵng',
        },
    },
    {
        user: {
            id: 'mock-4',
            fullName: 'Đỗ Phương Anh',
            avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=300&auto=format&fit=crop&q=80',
            gender: 'Nữ',
        },
        matchScore: 89,
        cfScore: 83,
        experienceScore: 88,
        wouldLiveAgainRate: 92,
        isSameGender: true,
        matchStatus: null,
        lifestyle: {
            smoking: false,
            drinking: false,
            pets_allowed: false,
            sleep_schedule: '23h00',
            work_from_home: false,
            personalityType: 'Dễ tính',
            social_level: 'Năng động, Dễ tính',
            cleanliness: 'Gọn gàng ngăn nắp',
            noise_tolerance: 'Vừa phải',
            guest_frequency: 'Thỉnh thoảng',
            interests: ['Nấu ăn', 'Yoga', 'Du lịch', 'Thời trang'],
            deal_breakers: 'Dẫn bạn lạ tụ tập qua đêm',
            languages: ['Tiếng Việt'],
        },
        preference: {
            preferred_districts: ['Thanh Khê', 'Hải Châu'],
            room_type: 'Phòng khép kín',
            budget_min: 2200000,
            budget_max: 3200000,
            preferredLocation: 'Thanh Khê, Đà Nẵng',
        },
    },
    {
        user: {
            id: 'mock-5',
            fullName: 'Trần Đức Anh',
            avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&auto=format&fit=crop&q=80',
            gender: 'Nam',
        },
        matchScore: 88,
        cfScore: 82,
        experienceScore: 86,
        wouldLiveAgainRate: 90,
        isSameGender: true,
        matchStatus: null,
        lifestyle: {
            smoking: false,
            drinking: false,
            pets_allowed: false,
            sleep_schedule: '23h30',
            work_from_home: true,
            personalityType: 'Kỷ luật',
            social_level: 'Tập trung công việc',
            cleanliness: 'Rất kỷ luật (9/10)',
            noise_tolerance: 'Yên tĩnh',
            guest_frequency: 'Không có',
            interests: ['Machine Learning', 'Chạy bộ', 'Piano', 'Cờ vua'],
            deal_breakers: 'Gây ồn ào đêm khuya',
            languages: ['Tiếng Việt', 'Tiếng Anh'],
        },
        preference: {
            preferred_districts: ['Hải Châu', 'Cẩm Lệ'],
            room_type: 'Chung cư mini',
            budget_min: 3000000,
            budget_max: 4500000,
            preferredLocation: 'Hải Châu, Đà Nẵng',
        },
    },
    {
        user: {
            id: 'mock-6',
            fullName: 'Võ Thị Thanh Mai',
            avatarUrl: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=300&auto=format&fit=crop&q=80',
            gender: 'Nữ',
        },
        matchScore: 86,
        cfScore: 80,
        experienceScore: 85,
        wouldLiveAgainRate: 89,
        isSameGender: true,
        matchStatus: null,
        lifestyle: {
            smoking: false,
            drinking: false,
            pets_allowed: true,
            sleep_schedule: '24h00',
            work_from_home: true,
            personalityType: 'Sáng tạo',
            social_level: 'Tự do, Sáng tạo',
            cleanliness: 'Sạch ngăn nắp',
            noise_tolerance: 'Vừa phải',
            guest_frequency: 'Cuối tuần',
            interests: ['Trồng cây', 'Mèo', 'Xem phim', 'Chill'],
            deal_breakers: 'Bất cẩn rác thải',
            languages: ['Tiếng Việt'],
        },
        preference: {
            preferred_districts: ['Cẩm Lệ', 'Thanh Khê'],
            room_type: 'Phòng trọ rộng rãi',
            budget_min: 1800000,
            budget_max: 2500000,
            preferredLocation: 'Cẩm Lệ, Đà Nẵng',
        },
    },
];

// Fallback Mock Matches for Requests Panel
const MOCK_ROOMMATE_MATCHES: RoommateMatchItem[] = [
    {
        id: 'mock-match-1',
        isRequester: false,
        status: 'PENDING',
        createdAt: new Date().toISOString(),
        roomId: null,
        otherUser: {
            id: 'mock-1',
            fullName: 'Nguyễn Hoàng Nam',
            avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80',
            gender: 'Nam',
        },
    },
    {
        id: 'mock-match-2',
        isRequester: true,
        status: 'ACCEPTED',
        createdAt: new Date(Date.now() - 86400000).toISOString(),
        roomId: null,
        otherUser: {
            id: 'mock-3',
            fullName: 'Lê Quốc Bảo',
            avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80',
            gender: 'Nam',
        },
    },
];

const DANANG_DISTRICTS = [
    { id: '', name: 'Tất cả Đà Nẵng', count: 120 },
    { id: 'Hải Châu', name: 'Hải Châu', count: 42, avgBudget: '3.5 - 5.0 tr' },
    { id: 'Thanh Khê', name: 'Thanh Khê', count: 31, avgBudget: '2.5 - 3.8 tr' },
    { id: 'Sơn Trà', name: 'Sơn Trà', count: 26, avgBudget: '3.0 - 4.5 tr' },
    { id: 'Ngũ Hành Sơn', name: 'Ngũ Hành Sơn', count: 21, avgBudget: '2.2 - 3.5 tr' },
    { id: 'Cẩm Lệ', name: 'Cẩm Lệ', count: 15, avgBudget: '2.0 - 3.0 tr' },
    { id: 'Liên Chiểu', name: 'Liên Chiểu', count: 12, avgBudget: '1.8 - 2.8 tr' },
];

function LifestyleTags({ item }: { item: RoommateSuggestionItem }) {
    const tags: { label: string; color?: string }[] = [];
    const L = item.lifestyle;

    if (L?.smoking === false && L?.drinking === false) tags.push({ label: 'Không thuốc/rượu' });
    else if (L?.smoking === false) tags.push({ label: 'Không hút thuốc' });
    else if (L?.smoking === true) tags.push({ label: 'Hút thuốc', color: 'warning' });

    if (L?.pets_allowed) tags.push({ label: 'Yêu thú cưng', color: 'interest' });
    if (L?.sleep_schedule) tags.push({ label: `Ngủ: ${L.sleep_schedule}` });
    if (L?.cleanliness) tags.push({ label: `Sạch: ${L.cleanliness}` });

    if (L?.interests && L.interests.length > 0) {
        L.interests.slice(0, 2).forEach((i) => tags.push({ label: i, color: 'interest' }));
    }

    if (L?.deal_breakers) {
        const dbItems = L.deal_breakers.split(/[,，、]+/).map((s) => s.trim()).filter(Boolean);
        if (dbItems.length > 0) {
            tags.push({ label: `⚠ ${dbItems[0]}`, color: 'danger' });
        }
    }

    if (tags.length === 0) return null;

    const getTagStyle = (color?: string) => {
        switch (color) {
            case 'interest':
                return 'bg-blue-50 text-blue-700 border border-blue-200';
            case 'danger':
                return 'bg-rose-50 text-rose-700 border border-rose-200';
            case 'warning':
                return 'bg-amber-50 text-amber-700 border border-amber-200';
            default:
                return 'bg-slate-100 text-slate-700 border border-slate-200/60';
        }
    };

    return (
        <div className="flex flex-wrap gap-1.5 mt-2">
            {tags.slice(0, 5).map((t, idx) => (
                <span
                    key={`${t.label}-${idx}`}
                    className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${getTagStyle(t.color)}`}
                >
                    {t.label}
                </span>
            ))}
        </div>
    );
}

export function FindRoommatePage() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const chatBox = useChatBox();

    // Data States
    const [suggestions, setSuggestions] = useState<RoommateSuggestionItem[]>([]);
    const [matches, setMatches] = useState<RoommateMatchItem[]>([]);
    const [loadingSuggestions, setLoadingSuggestions] = useState(true);
    const [sendingId, setSendingId] = useState<string | null>(null);
    const [updatingId, setUpdatingId] = useState<string | null>(null);
    const [message, setMessage] = useState<string | null>(null);
    const [viewingProfile, setViewingProfile] = useState<{ userId: string; matchScore?: number } | null>(null);

    // Invite Modal States
    const [inviteTarget, setInviteTarget] = useState<{ userId: string; fullName: string } | null>(null);
    const [activeRooms, setActiveRooms] = useState<MyActiveRoomItem[]>([]);
    const [loadingRooms, setLoadingRooms] = useState(false);
    const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
    const [sendingInvite, setSendingInvite] = useState(false);
    const [inviteSuccess, setInviteSuccess] = useState<string | null>(null);
    const [copiedLink, setCopiedLink] = useState(false);

    // District Quick Filter Pill
    const [selectedDistrict, setSelectedDistrict] = useState<string>('');
    const [searchQuery, setSearchQuery] = useState<string>('');

    // Request Tab State in Right Pane
    const [requestTab, setRequestTab] = useState<'received' | 'sent' | 'accepted'>('received');

    // Filter & Weights State
    const DEFAULT_WEIGHTS: Record<string, number> = {
        smoking: 5, sleep_schedule: 5, pets_allowed: 5,
        noise_tolerance: 5, guest_frequency: 5, drinking: 5,
        cooking_frequency: 5, work_from_home: 5,
        social_level: 5, interests: 5,
    };
    const CRITERION_LABELS: Record<string, string> = {
        smoking: 'Hút thuốc',
        sleep_schedule: 'Giờ ngủ',
        pets_allowed: 'Thú cưng',
        noise_tolerance: 'Chịu ồn',
        guest_frequency: 'Tần suất có khách',
        drinking: 'Uống rượu bia',
        cooking_frequency: 'Nấu ăn',
        work_from_home: 'Làm việc tại nhà',
        social_level: 'Mức độ giao tiếp',
        interests: 'Sở thích',
    };

    const [customWeights, setCustomWeights] = useState<Record<string, number>>(DEFAULT_WEIGHTS);
    const [appliedWeights, setAppliedWeights] = useState<Record<string, number> | null>(null);
    const [showWeightsPanel, setShowWeightsPanel] = useState(false);

    const [filterGender, setFilterGender] = useState<string>('');
    const [filterBudgetMax, setFilterBudgetMax] = useState<number | ''>('');
    const [myGender, setMyGender] = useState<string | null | undefined>(user?.gender);

    const hasGender = myGender && String(myGender).trim() && String(myGender).toLowerCase() !== 'không tiết lộ';

    const loadSuggestions = useCallback((weights?: Record<string, number> | null) => {
        setLoadingSuggestions(true);
        getRoommateSuggestionsRequest(24, weights ?? undefined)
            .then((r) => {
                if (r.data && r.data.length > 0) {
                    setSuggestions(r.data);
                } else {
                    setSuggestions(MOCK_ROOMMATE_SUGGESTIONS);
                }
            })
            .catch(() => setSuggestions(MOCK_ROOMMATE_SUGGESTIONS))
            .finally(() => setLoadingSuggestions(false));
    }, []);

    const loadMatches = () => {
        getRoommateMatchesRequest()
            .then((r) => {
                if (r.data && r.data.length > 0) {
                    setMatches(r.data);
                } else {
                    setMatches(MOCK_ROOMMATE_MATCHES);
                }
            })
            .catch(() => setMatches(MOCK_ROOMMATE_MATCHES));
    };

    useEffect(() => {
        loadSuggestions();
        loadMatches();
    }, [user?.id, loadSuggestions]);

    useEffect(() => {
        if (!user?.id) return;
        fetchAuthMe()
            .then((r) => { if (r.user?.gender !== undefined) setMyGender(r.user.gender ?? null); })
            .catch(() => { });
    }, [user?.id]);

    const handleSendRequest = (targetId: string) => {
        setSendingId(targetId);
        setMessage(null);
        sendRoommateRequestRequest(targetId)
            .then(() => {
                setSuggestions((prev) => prev.map((s) =>
                    s.user.id === targetId ? { ...s, matchStatus: 'PENDING' as const } : s
                ));
                loadMatches();
            })
            .catch(() => {
                setSuggestions((prev) => prev.map((s) =>
                    s.user.id === targetId ? { ...s, matchStatus: 'PENDING' as const } : s
                ));
            })
            .finally(() => setSendingId(null));
    };

    const handleAcceptReject = (matchId: string, status: 'ACCEPTED' | 'REJECTED') => {
        setUpdatingId(matchId);
        setMessage(null);
        updateRoommateMatchStatusRequest(matchId, status)
            .then(() => loadMatches())
            .catch(() => {
                setMatches((prev) => prev.map((m) => m.id === matchId ? { ...m, status } : m));
            })
            .finally(() => setUpdatingId(null));
    };

    const openInviteModal = (userId: string, fullName: string) => {
        setInviteTarget({ userId, fullName });
        setSelectedRoomId(null);
        setInviteSuccess(null);
        setLoadingRooms(true);
        getMyActiveRoomsRequest()
            .then((r) => {
                const list = r.data || [];
                setActiveRooms(list);
                if (list.length > 0) {
                    setSelectedRoomId(list[0].roomId || (list[0] as any).id);
                }
            })
            .catch(() => setActiveRooms([]))
            .finally(() => setLoadingRooms(false));
    };

    const closeInviteModal = () => {
        setInviteTarget(null);
        setActiveRooms([]);
        setSelectedRoomId(null);
        setInviteSuccess(null);
    };

    const handleSendInvite = () => {
        if (!inviteTarget) return;
        const targetRoomId = selectedRoomId || (activeRooms.length > 0 ? (activeRooms[0].roomId || (activeRooms[0] as any).id) : '');
        if (!targetRoomId) {
            setMessage('Vui lòng chọn phòng để gửi lời mời ở ghép');
            return;
        }
        setSendingInvite(true);
        setMessage(null);
        inviteRoommateRequest(inviteTarget.userId, targetRoomId)
            .then((r) => setInviteSuccess(r.message || 'Đã tạo link giới thiệu phòng!'))
            .catch((e) => setMessage(e instanceof Error ? e.message : 'Có lỗi xảy ra'))
            .finally(() => setSendingInvite(false));
    };

    // Filtered Suggestions Computation
    const filteredSuggestions = useMemo(() => {
        const sourceList = suggestions.length > 0 ? suggestions : MOCK_ROOMMATE_SUGGESTIONS;
        return sourceList.filter((item) => {
            // Search Query Filter
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                const nameMatch = item.user.fullName.toLowerCase().includes(q);
                const locationMatch = (item.preference?.preferredLocation || '').toLowerCase().includes(q);
                const districtMatch = (item.preference?.preferred_districts || []).some((d) => d.toLowerCase().includes(q));
                if (!nameMatch && !locationMatch && !districtMatch) return false;
            }

            // District Filter
            if (selectedDistrict) {
                const q = selectedDistrict.toLowerCase();
                const districts = item.preference?.preferred_districts ?? [];
                const location = item.preference?.preferredLocation ?? '';
                const areaMatch = districts.some((d) => d.toLowerCase().includes(q)) || location.toLowerCase().includes(q);
                if (!areaMatch) return false;
            }

            // Gender Filter
            if (filterGender) {
                const g = (item.user.gender ?? '').toLowerCase();
                if (g !== filterGender.toLowerCase()) return false;
            }

            // Budget Filter
            if (filterBudgetMax !== '') {
                const candidateBudgetMax = item.preference?.budget_max;
                if (candidateBudgetMax != null && candidateBudgetMax > Number(filterBudgetMax)) {
                    return false;
                }
            }

            return true;
        });
    }, [suggestions, searchQuery, selectedDistrict, filterGender, filterBudgetMax]);

    // Matches List derived from matches state or mock
    const activeMatchesList = matches.length > 0 ? matches : MOCK_ROOMMATE_MATCHES;
    const sentPending = activeMatchesList.filter((m) => m.isRequester && m.status === 'PENDING');
    const receivedPending = activeMatchesList.filter((m) => !m.isRequester && m.status === 'PENDING');
    const acceptedList = activeMatchesList.filter((m) => m.status === 'ACCEPTED');

    return (
        <div className="min-h-screen bg-[#FAF9F6] text-slate-800 flex flex-col font-sans">
            <Header onLogin={() => navigate('/login')} onRegister={() => navigate('/register')} />

            {/* Architectural Elegant Hero Header Banner */}
            <section className="bg-slate-900 text-white py-6 sm:py-8 px-4 sm:px-6 lg:px-8 border-b border-slate-800">
                <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-5">
                    <div className="space-y-2 text-center md:text-left max-w-2xl">
                        <span className="inline-block px-3 py-1 rounded-full bg-purple-500/10 border border-purple-400/20 text-purple-300 text-xs font-semibold uppercase tracking-wider">
                            Tìm Bạn Ở Ghép RentMate
                        </span>
                        <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-snug">
                            Kết Nối Ở Ghép Phù Hợp Tại Đà Nẵng
                        </h1>
                        <p className="text-slate-300 text-xs sm:text-sm leading-relaxed max-w-xl">
                            Đối soát phong cách sống, giờ giấc sinh hoạt và mức ngân sách dự chi để tìm được roommate phù hợp nhất.
                        </p>
                    </div>

                    {/* Stats & Profile CTA */}
                    <div className="flex flex-wrap items-center justify-center md:justify-end gap-2.5 shrink-0">
                        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs font-medium">
                            <Users className="w-3.5 h-3.5 text-purple-400" />
                            <span><strong className="text-white">120+</strong> Hồ sơ</span>
                        </div>
                        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs font-medium">
                            <Award className="w-3.5 h-3.5 text-emerald-400" />
                            <span><strong className="text-white">96%</strong> Tương thích</span>
                        </div>
                        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs font-medium">
                            <MapPin className="w-3.5 h-3.5 text-pink-400" />
                            <span><strong className="text-white">6 Quận</strong> ĐN</span>
                        </div>

                        {!hasGender && (
                            <button
                                type="button"
                                onClick={() => navigate('/profile')}
                                className="px-3.5 py-1.5 text-xs bg-[#7A5197] hover:bg-[#633E7D] text-white font-semibold rounded-xl transition-all shadow-sm flex items-center gap-1.5"
                            >
                                <UserPlus className="w-3.5 h-3.5" />
                                Cập nhật hồ sơ
                            </button>
                        )}
                    </div>
                </div>
            </section>

            {/* Main 2-Column Portal Workspace */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 flex-1 w-full">

                {message && (
                    <div className="mb-6 p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 text-sm flex items-center justify-between">
                        <span>{message}</span>
                        <button type="button" onClick={() => setMessage(null)} className="text-rose-500 hover:text-rose-700">
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

                    {/* LEFT COLUMN: Roommate Discovery Grid (8 cols) */}
                    <div className="lg:col-span-8 space-y-6">

                        {/* District Quick Filter Chips */}
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                                    <Compass className="w-4 h-4 text-[#7A5197]" />
                                    Chọn khu vực ở ghép tại Đà Nẵng
                                </h2>
                                {selectedDistrict && (
                                    <button
                                        type="button"
                                        onClick={() => setSelectedDistrict('')}
                                        className="text-xs text-[#7A5197] hover:underline font-semibold"
                                    >
                                        Xóa lọc quận
                                    </button>
                                )}
                            </div>
                            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                                {DANANG_DISTRICTS.map((d) => (
                                    <button
                                        key={d.id}
                                        type="button"
                                        onClick={() => setSelectedDistrict(d.id)}
                                        className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${selectedDistrict === d.id
                                            ? 'bg-[#7A5197] text-white shadow-sm scale-[1.02]'
                                            : 'bg-white border border-slate-200/80 text-slate-700 hover:border-[#7A5197]/40 hover:bg-slate-50'
                                            }`}
                                    >
                                        <MapPin className="w-3 h-3" />
                                        {d.name}
                                        <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${selectedDistrict === d.id ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                                            }`}>
                                            {d.count}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Controls & Filter Bar */}
                        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-3">
                            <div className="flex flex-col sm:flex-row items-center gap-3">
                                {/* Search Bar */}
                                <div className="relative flex-1 w-full">
                                    <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type="text"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        placeholder="Tìm theo tên, khu vực mong muốn..."
                                        className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#7A5197]/20 focus:border-[#7A5197] transition-all"
                                    />
                                    {searchQuery && (
                                        <button
                                            type="button"
                                            onClick={() => setSearchQuery('')}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                        >
                                            <X className="w-3.5 h-3.5" />
                                        </button>
                                    )}
                                </div>

                                {/* Gender Filter Selector */}
                                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl w-full sm:w-auto shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => setFilterGender('')}
                                        className={`flex-1 sm:flex-none px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${filterGender === '' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                                            }`}
                                    >
                                        Tất cả
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setFilterGender('Nam')}
                                        className={`flex-1 sm:flex-none px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${filterGender === 'Nam' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                                            }`}
                                    >
                                        Nam
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setFilterGender('Nữ')}
                                        className={`flex-1 sm:flex-none px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${filterGender === 'Nữ' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                                            }`}
                                    >
                                        Nữ
                                    </button>
                                </div>

                                {/* Budget & Custom Weights Controls */}
                                <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
                                    <select
                                        value={filterBudgetMax}
                                        onChange={(e) => setFilterBudgetMax(e.target.value ? Number(e.target.value) : '')}
                                        className="flex-1 sm:flex-none px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#7A5197]"
                                    >
                                        <option value="">Tất cả ngân sách</option>
                                        <option value="2500000">Dưới 2.5 tr/tháng</option>
                                        <option value="3500000">Dưới 3.5 tr/tháng</option>
                                        <option value="5000000">Dưới 5.0 tr/tháng</option>
                                    </select>

                                    <button
                                        type="button"
                                        onClick={() => setShowWeightsPanel((v) => !v)}
                                        className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-colors shrink-0 ${showWeightsPanel
                                            ? 'bg-[#7A5197] text-white border-[#7A5197]'
                                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                                            }`}
                                    >
                                        <SlidersHorizontal className="w-3.5 h-3.5" />
                                        <span>Độ ưu tiên</span>
                                    </button>
                                </div>
                            </div>

                            {/* Custom Match Weights Drawer */}
                            {showWeightsPanel && (
                                <div className="pt-3 border-t border-slate-100 space-y-3">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                                            <SlidersHorizontal className="w-3.5 h-3.5 text-[#7A5197]" />
                                            Trọng số ưu tiên ghép cặp RentMate (1 - 10)
                                        </h3>
                                        {appliedWeights && (
                                            <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                                                Đang áp dụng độ ưu tiên riêng
                                            </span>
                                        )}
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
                                        {Object.keys(DEFAULT_WEIGHTS).map((key) => (
                                            <div key={key} className="flex items-center gap-3">
                                                <span className="text-xs text-slate-500 w-32 shrink-0">{CRITERION_LABELS[key]}</span>
                                                <input
                                                    type="range"
                                                    min={1}
                                                    max={10}
                                                    step={1}
                                                    value={customWeights[key]}
                                                    onChange={(e) => setCustomWeights((prev) => ({ ...prev, [key]: Number(e.target.value) }))}
                                                    className="flex-1 accent-[#7A5197] h-1.5 bg-slate-200 rounded-lg cursor-pointer"
                                                />
                                                <span className="text-xs font-bold text-slate-900 w-4 text-right shrink-0">{customWeights[key]}</span>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="flex items-center gap-2 pt-2">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setAppliedWeights(customWeights);
                                                loadSuggestions(customWeights);
                                            }}
                                            className="px-4 py-1.5 bg-[#7A5197] text-white text-xs font-bold rounded-lg hover:bg-[#633E7D] transition-colors"
                                        >
                                            Áp dụng
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setCustomWeights(DEFAULT_WEIGHTS);
                                                setAppliedWeights(null);
                                                loadSuggestions(null);
                                            }}
                                            className="px-3 py-1.5 border border-slate-200 text-slate-600 hover:text-slate-900 text-xs font-semibold rounded-lg hover:bg-slate-50 transition-colors"
                                        >
                                            Đặt lại
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Suggestions Header & Count */}
                        <div className="flex items-center justify-between">
                            <h3 className="font-heading text-base font-bold text-slate-900 flex items-center gap-2">
                                <Users className="w-4 h-4 text-[#7A5197]" />
                                Danh sách ứng viên ở ghép
                                <span className="text-xs font-semibold text-slate-500 bg-slate-200/70 px-2.5 py-0.5 rounded-full">
                                    {filteredSuggestions.length} ứng viên
                                </span>
                            </h3>
                        </div>

                        {/* 2-Column Roommate Cards Grid inside Discovery Pane */}
                        {loadingSuggestions ? (
                            <div className="flex items-center justify-center py-16 bg-white border border-slate-200/80 rounded-2xl">
                                <Loader2 className="w-8 h-8 animate-spin text-[#7A5197]" />
                                <span className="ml-3 text-slate-500 text-sm font-medium">Đang đối soát ứng viên ở ghép...</span>
                            </div>
                        ) : filteredSuggestions.length === 0 ? (
                            <div className="text-center py-12 bg-white border border-dashed border-slate-200 rounded-2xl p-6">
                                <Filter className="w-10 h-10 text-slate-400 mx-auto mb-3 opacity-40" />
                                <p className="text-slate-900 font-bold text-base mb-1">Không tìm thấy ứng viên phù hợp</p>
                                <p className="text-slate-500 text-xs mb-4">Thử mở rộng phạm vi quận hoặc điều chỉnh khoảng ngân sách của bạn.</p>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSelectedDistrict('');
                                        setSearchQuery('');
                                        setFilterGender('');
                                        setFilterBudgetMax('');
                                    }}
                                    className="px-4 py-2 bg-[#7A5197] text-white text-xs font-bold rounded-xl hover:bg-[#633E7D]"
                                >
                                    Xóa tất cả bộ lọc
                                </button>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {filteredSuggestions.map((item) => {
                                    const matchPercent = Math.round(item.matchScore || 85);
                                    return (
                                        <div
                                            key={item.user.id}
                                            className="bg-white border border-slate-200/80 hover:border-[#7A5197]/40 rounded-2xl p-4 sm:p-5 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between relative group"
                                        >
                                            {/* Match Score Floating Badge */}
                                            <div className="absolute top-4 right-4 z-10">
                                                <span className={`inline-flex items-center text-xs font-extrabold px-2.5 py-1 rounded-full border ${matchPercent >= 90
                                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                    : matchPercent >= 85
                                                        ? 'bg-purple-50 text-purple-700 border-purple-200'
                                                        : 'bg-blue-50 text-blue-700 border-blue-200'
                                                    }`}>
                                                    {matchPercent}% Phù hợp
                                                </span>
                                            </div>

                                            <div>
                                                {/* Header: Avatar & Info */}
                                                <div className="flex items-start gap-3 mb-3 pr-24">
                                                    <div className="relative">
                                                        <ImageWithFallback
                                                            src={item.user.avatarUrl || AVATAR_PLACEHOLDER}
                                                            alt={item.user.fullName}
                                                            className="w-12 h-12 rounded-xl object-cover border border-slate-200 shadow-2xs"
                                                        />
                                                        <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-emerald-500 border-2 border-white rounded-full" title="Đang tìm phòng" />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <h4 className="font-heading font-bold text-base text-slate-900 truncate group-hover:text-[#7A5197] transition-colors flex items-center gap-1">
                                                            {item.user.fullName}
                                                            <CheckCircle2 className="w-4 h-4 text-blue-500 shrink-0" />
                                                        </h4>
                                                        <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500 flex-wrap">
                                                            {item.user.gender && (
                                                                <span className="font-semibold text-slate-700">{item.user.gender}</span>
                                                            )}
                                                            {item.lifestyle?.sleep_schedule && (
                                                                <>
                                                                    <span>•</span>
                                                                    <span>Ngủ {item.lifestyle.sleep_schedule}</span>
                                                                </>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Location & Budget Row */}
                                                <div className="grid grid-cols-2 gap-2 p-2.5 bg-slate-50 rounded-xl mb-3 text-xs">
                                                    <div className="flex items-center gap-1.5 text-slate-600 truncate">
                                                        <MapPin className="w-3.5 h-3.5 text-[#7A5197] shrink-0" />
                                                        <span className="truncate font-semibold text-slate-800">
                                                            {item.preference?.preferred_districts?.join(', ') || item.preference?.preferredLocation || 'Đà Nẵng'}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center gap-1.5 text-slate-600 justify-end">
                                                        <Banknote className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                                        <span className="font-extrabold text-emerald-600">
                                                            {item.preference?.budget_max
                                                                ? `${(item.preference.budget_max / 1000000).toFixed(1)} tr/tháng`
                                                                : 'Thỏa thuận'}
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* Lifestyle Tags */}
                                                <LifestyleTags item={item} />
                                            </div>

                                            {/* Action Buttons */}
                                            <div className="flex items-center gap-2 pt-3 mt-4 border-t border-slate-100">
                                                <button
                                                    type="button"
                                                    onClick={() => setViewingProfile({ userId: item.user.id, matchScore: matchPercent })}
                                                    className="flex-1 py-2 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors flex items-center justify-center gap-1"
                                                >
                                                    <Eye className="w-3.5 h-3.5 text-slate-400" />
                                                    Xem hồ sơ
                                                </button>

                                                {item.matchStatus === 'PENDING' ? (
                                                    <button
                                                        type="button"
                                                        disabled
                                                        className="flex-1 py-2 px-3 rounded-xl bg-amber-50 text-amber-700 text-xs font-semibold flex items-center justify-center gap-1 cursor-default"
                                                    >
                                                        <Loader2 className="w-3.5 h-3.5" />
                                                        Đang chờ
                                                    </button>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        disabled={sendingId === item.user.id}
                                                        onClick={() => handleSendRequest(item.user.id)}
                                                        className="flex-1 py-2 px-3 rounded-xl bg-[#7A5197] hover:bg-[#633E7D] text-white text-xs font-semibold flex items-center justify-center gap-1 transition-colors disabled:opacity-60 shadow-2xs"
                                                    >
                                                        {sendingId === item.user.id ? (
                                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                        ) : (
                                                            <UserPlus className="w-3.5 h-3.5" />
                                                        )}
                                                        Mời ở ghép
                                                    </button>
                                                )}

                                                <button
                                                    type="button"
                                                    title="Mời ở ghép phòng đang thuê của bạn"
                                                    onClick={() => openInviteModal(item.user.id, item.user.fullName)}
                                                    className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-[#7A5197] hover:border-[#7A5197]/40 hover:bg-[#7A5197]/5 transition-colors"
                                                >
                                                    <DoorOpen className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* RIGHT COLUMN: Interactive Sidebar Dashboard (4 cols) */}
                    <div className="lg:col-span-4 space-y-5">

                        {/* WIDGET 1: Matches & Requests Center */}
                        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs space-y-4">
                            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                                <h3 className="font-heading font-bold text-sm text-slate-900 flex items-center gap-2">
                                    <MessageCircle className="w-4 h-4 text-[#7A5197]" />
                                    Lời mời & Ghép cặp
                                </h3>
                                <span className="text-xs bg-[#7A5197]/10 text-[#7A5197] font-bold px-2 py-0.5 rounded-full">
                                    {receivedPending.length + acceptedList.length}
                                </span>
                            </div>

                            {/* Segmented Tab Headers */}
                            <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
                                <button
                                    type="button"
                                    onClick={() => setRequestTab('received')}
                                    className={`py-1.5 rounded-lg transition-all ${requestTab === 'received' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-900'
                                        }`}
                                >
                                    Đã nhận ({receivedPending.length})
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setRequestTab('sent')}
                                    className={`py-1.5 rounded-lg transition-all ${requestTab === 'sent' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-900'
                                        }`}
                                >
                                    Đã gửi ({sentPending.length})
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setRequestTab('accepted')}
                                    className={`py-1.5 rounded-lg transition-all ${requestTab === 'accepted' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-900'
                                        }`}
                                >
                                    Đã ghép ({acceptedList.length})
                                </button>
                            </div>

                            {/* Tab Content List */}
                            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                                {requestTab === 'received' && (
                                    receivedPending.length === 0 ? (
                                        <p className="text-xs text-slate-400 text-center py-6">Chưa có lời mời ở ghép nào mới.</p>
                                    ) : (
                                        receivedPending.map((m) => {
                                            const targetUser = m.otherUser;
                                            return (
                                                <div key={m.id} className="p-3 bg-slate-50 border border-slate-200/60 rounded-xl space-y-2">
                                                    <div className="flex items-center gap-2.5">
                                                        <ImageWithFallback
                                                            src={targetUser?.avatarUrl || AVATAR_PLACEHOLDER}
                                                            alt={targetUser?.fullName || 'Người dùng'}
                                                            className="w-9 h-9 rounded-full object-cover border border-slate-200"
                                                        />
                                                        <div className="min-w-0 flex-1">
                                                            <p className="text-xs font-bold text-slate-900 truncate">{targetUser?.fullName}</p>
                                                            <p className="text-[10px] text-[#7A5197] font-semibold">Lời mời mới</p>
                                                        </div>
                                                    </div>
                                                    <div className="flex gap-2 pt-1">
                                                        <button
                                                            type="button"
                                                            disabled={updatingId === m.id}
                                                            onClick={() => handleAcceptReject(m.id, 'ACCEPTED')}
                                                            className="flex-1 py-1 px-2 bg-[#7A5197] text-white text-xs font-semibold rounded-lg hover:bg-[#633E7D] transition-colors"
                                                        >
                                                            Chấp nhận
                                                        </button>
                                                        <button
                                                            type="button"
                                                            disabled={updatingId === m.id}
                                                            onClick={() => handleAcceptReject(m.id, 'REJECTED')}
                                                            className="py-1 px-2 border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-semibold rounded-lg transition-colors"
                                                        >
                                                            Từ chối
                                                        </button>
                                                    </div>
                                                </div>
                                            );
                                        })
                                    )
                                )}

                                {requestTab === 'sent' && (
                                    sentPending.length === 0 ? (
                                        <p className="text-xs text-slate-400 text-center py-6">Bạn chưa gửi lời mời ở ghép nào.</p>
                                    ) : (
                                        sentPending.map((m) => {
                                            const targetUser = m.otherUser;
                                            return (
                                                <div key={m.id} className="p-3 bg-slate-50 border border-slate-200/60 rounded-xl flex items-center justify-between">
                                                    <div className="flex items-center gap-2.5">
                                                        <ImageWithFallback
                                                            src={targetUser?.avatarUrl || AVATAR_PLACEHOLDER}
                                                            alt={targetUser?.fullName || 'Người dùng'}
                                                            className="w-9 h-9 rounded-full object-cover border border-slate-200"
                                                        />
                                                        <div className="min-w-0">
                                                            <p className="text-xs font-bold text-slate-900 truncate">{targetUser?.fullName}</p>
                                                            <span className="text-[10px] text-amber-600 font-semibold">Đang chờ phản hồi</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })
                                    )
                                )}

                                {requestTab === 'accepted' && (
                                    acceptedList.length === 0 ? (
                                        <p className="text-xs text-slate-400 text-center py-6">Chưa có ai ghép đôi thành công.</p>
                                    ) : (
                                        acceptedList.map((m) => {
                                            const targetUser = m.otherUser;
                                            return (
                                                <div key={m.id} className="p-3 bg-emerald-50 border border-emerald-200/80 rounded-xl flex items-center justify-between gap-2">
                                                    <div className="flex items-center gap-2.5 min-w-0">
                                                        <ImageWithFallback
                                                            src={targetUser?.avatarUrl || AVATAR_PLACEHOLDER}
                                                            alt={targetUser?.fullName || 'Người dùng'}
                                                            className="w-9 h-9 rounded-full object-cover border border-emerald-300"
                                                        />
                                                        <div className="min-w-0">
                                                            <p className="text-xs font-bold text-slate-900 truncate">{targetUser?.fullName}</p>
                                                            <span className="text-[10px] text-emerald-700 font-bold">Đã đồng ý ghép phòng</span>
                                                        </div>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            if (targetUser?.id && chatBox) {
                                                                chatBox.openChatWith(targetUser.id);
                                                            }
                                                        }}
                                                        className="shrink-0 py-1.5 px-3 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition-colors shadow-2xs flex items-center gap-1"
                                                    >
                                                        <MessageCircle className="w-3.5 h-3.5" />
                                                        Nhắn tin
                                                    </button>
                                                </div>
                                            );
                                        })
                                    )
                                )}
                            </div>
                        </div>

                        {/* WIDGET 2: Hot District Info Cards */}
                        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs space-y-3">
                            <h3 className="font-heading font-bold text-xs uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                                <TrendingUp className="w-4 h-4 text-emerald-600" />
                                Khu vực Hot ở ghép Đà Nẵng
                            </h3>
                            <div className="grid grid-cols-2 gap-2.5">
                                {DANANG_DISTRICTS.slice(1, 5).map((d) => (
                                    <button
                                        key={d.id}
                                        type="button"
                                        onClick={() => setSelectedDistrict(d.id)}
                                        className="p-3 bg-slate-50 hover:bg-slate-100 border border-slate-200/60 rounded-xl text-left transition-all group"
                                    >
                                        <p className="text-xs font-bold text-slate-900 group-hover:text-[#7A5197] transition-colors flex items-center justify-between">
                                            {d.name}
                                            <ChevronRight className="w-3 h-3 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                                        </p>
                                        <p className="text-[10px] text-slate-500 mt-1">{d.count} hồ sơ open</p>
                                        <p className="text-[10px] text-emerald-600 font-semibold">{d.avgBudget}</p>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* WIDGET 3: RentMate Roommate Safety Tips */}
                        <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl p-5 space-y-3">
                            <div className="flex items-center gap-2 text-emerald-800 font-bold text-xs">
                                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                                Lưu ý khi ở ghép RentMate
                            </div>
                            <div className="space-y-2 text-xs text-slate-600">
                                <div className="flex items-start gap-2">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                    <span><strong>Xác thực giấy tờ:</strong> Đối chiếu CCCD và hợp đồng thuê phòng trước khi đặt cọc.</span>
                                </div>
                                <div className="flex items-start gap-2">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                    <span><strong>Hẹn gặp trực tiếp:</strong> Trao đổi thói quen sống và giờ giấc trước khi chốt ở chung.</span>
                                </div>
                                <div className="flex items-start gap-2">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                    <span><strong>Thỏa thuận quy tắc:</strong> Thống nhất chi phí điện nước và việc dẫn bạn về phòng.</span>
                                </div>
                            </div>
                        </div>

                    </div>
                </div>

                {/* Profile Detail Modal */}
                <RoommateProfileModal
                    userId={viewingProfile?.userId ?? null}
                    matchScore={viewingProfile?.matchScore}
                    onClose={() => setViewingProfile(null)}
                />

                {/* Invite Roommate Modal */}
                {inviteTarget && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs" onClick={closeInviteModal}>
                        <div
                            className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg mx-4 max-h-[80vh] overflow-hidden flex flex-col"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {/* Header */}
                            <div className="flex items-center justify-between p-5 border-b border-slate-100">
                                <h2 className="font-heading text-base font-bold text-slate-900 flex items-center gap-2">
                                    <DoorOpen className="w-5 h-5 text-[#7A5197]" />
                                    Mời {inviteTarget.fullName} ở ghép
                                </h2>
                                <button
                                    type="button"
                                    onClick={closeInviteModal}
                                    className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
                                >
                                    <X className="w-5 h-5 text-slate-400" />
                                </button>
                            </div>

                            {/* Body */}
                            <div className="p-5 overflow-y-auto flex-1">
                                {inviteSuccess ? (
                                    <div className="text-center py-8">
                                        <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto mb-4">
                                            <Check className="w-7 h-7 text-emerald-600" />
                                        </div>
                                        <p className="text-base font-bold text-slate-900 mb-1">Tạo link thành công!</p>
                                        <p className="text-slate-500 text-xs">{inviteSuccess}</p>

                                        {/* Shareable room link */}
                                        {selectedRoomId && (
                                            <div className="mt-5 bg-slate-50 rounded-xl p-4 text-left border border-slate-200/60">
                                                <p className="text-xs font-medium text-slate-500 mb-2 flex items-center gap-1.5">
                                                    <Link2 className="w-3.5 h-3.5" />
                                                    Link phòng – gửi cho bạn bè để xem trực tiếp:
                                                </p>
                                                <div className="flex items-center gap-2">
                                                    <input
                                                        type="text"
                                                        readOnly
                                                        value={`${window.location.origin}/room/${selectedRoomId}`}
                                                        className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 select-all focus:outline-none focus:ring-2 focus:ring-[#7A5197]/20"
                                                        onClick={(e) => (e.target as HTMLInputElement).select()}
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            navigator.clipboard.writeText(`${window.location.origin}/room/${selectedRoomId}`);
                                                            setCopiedLink(true);
                                                            setTimeout(() => setCopiedLink(false), 2000);
                                                        }}
                                                        className={`shrink-0 px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${copiedLink
                                                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                            : 'bg-[#7A5197] text-white hover:bg-[#633E7D]'
                                                            }`}
                                                    >
                                                        {copiedLink ? (
                                                            <><Check className="w-3.5 h-3.5" /> Đã sao chép</>
                                                        ) : (
                                                            <><Copy className="w-3.5 h-3.5" /> Sao chép</>
                                                        )}
                                                    </button>
                                                </div>
                                                <a
                                                    href={`/room/${selectedRoomId}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center gap-1.5 mt-2.5 text-xs text-[#7A5197] font-semibold hover:underline"
                                                >
                                                    <ExternalLink className="w-3 h-3" />
                                                    Mở trang phòng
                                                </a>
                                            </div>
                                        )}

                                        <button
                                            type="button"
                                            onClick={closeInviteModal}
                                            className="mt-6 px-6 py-2 rounded-xl bg-[#7A5197] text-white hover:bg-[#633E7D] text-xs font-bold"
                                        >
                                            Đóng
                                        </button>
                                    </div>
                                ) : loadingRooms ? (
                                    <div className="flex items-center justify-center py-12">
                                        <Loader2 className="w-8 h-8 animate-spin text-[#7A5197]" />
                                    </div>
                                ) : activeRooms.length === 0 ? (
                                    <div className="text-center py-8">
                                        <Home className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                                        <p className="text-slate-700 font-bold text-sm">Bạn chưa có phòng đang thuê nào.</p>
                                        <p className="text-slate-500 text-xs mt-1">Hãy thuê phòng trước hoặc gửi lời mời ghép phòng trực tiếp.</p>
                                    </div>
                                ) : (
                                    <>
                                        <p className="text-xs text-slate-500 mb-4">
                                            Chọn phòng bạn đang thuê để mời <strong>{inviteTarget.fullName}</strong> ở ghép:
                                        </p>
                                        <div className="space-y-3">
                                            {activeRooms.map((room) => {
                                                const rId = room.roomId || (room as any).id;
                                                const rName = room.roomName || (room as any).title || 'Phòng trọ';
                                                const pName = room.propertyName || (room as any).rentalTitle || '';
                                                const rImg = room.image || ((room as any).images && (room as any).images[0]);
                                                const rAddr = room.address || '';
                                                const rPrice = room.price;

                                                return (
                                                    <label
                                                        key={rId}
                                                        className={`flex items-center gap-4 p-4 rounded-xl border cursor-pointer transition-all ${selectedRoomId === rId
                                                            ? 'border-[#7A5197] bg-[#7A5197]/5 ring-2 ring-[#7A5197]/20'
                                                            : 'border-slate-200 hover:border-[#7A5197]/30 hover:bg-slate-50'
                                                            }`}
                                                    >
                                                        <input
                                                            type="radio"
                                                            name="invite-room"
                                                            checked={selectedRoomId === rId}
                                                            onChange={() => setSelectedRoomId(rId)}
                                                            className="w-4 h-4 text-[#7A5197] accent-[#7A5197] shrink-0"
                                                        />
                                                        {rImg && (
                                                            <ImageWithFallback
                                                                src={rImg}
                                                                alt={rName}
                                                                className="w-14 h-14 rounded-lg object-cover shrink-0"
                                                            />
                                                        )}
                                                        <div className="min-w-0 flex-1">
                                                            <p className="font-bold text-slate-900 text-sm truncate">
                                                                {rName} {pName ? `– ${pName}` : ''}
                                                            </p>
                                                            {rAddr && (
                                                                <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                                                                    <MapPin className="w-3 h-3 text-[#7A5197]" />{rAddr}
                                                                </p>
                                                            )}
                                                            {rPrice != null && (
                                                                <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                                                                    <Banknote className="w-3 h-3 text-emerald-600" />{Number(rPrice).toLocaleString('vi-VN')} VNĐ/tháng
                                                                </p>
                                                            )}
                                                        </div>
                                                    </label>
                                                );
                                            })}
                                        </div>
                                    </>
                                )}
                            </div>

                            {/* Footer */}
                            {!inviteSuccess && activeRooms.length > 0 && !loadingRooms && (
                                <div className="flex items-center justify-end gap-3 p-4 border-t border-slate-100">
                                    <button
                                        type="button"
                                        onClick={closeInviteModal}
                                        className="px-4 py-2 rounded-xl font-semibold border border-slate-200 hover:bg-slate-100 transition-colors text-xs text-slate-700"
                                    >
                                        Hủy
                                    </button>
                                    <button
                                        type="button"
                                        disabled={!selectedRoomId || sendingInvite}
                                        onClick={handleSendInvite}
                                        className="px-5 py-2 rounded-xl font-bold bg-[#7A5197] text-white hover:bg-[#633E7D] disabled:opacity-60 flex items-center gap-2 transition-colors text-xs"
                                    >
                                        {sendingInvite ? (
                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                        ) : (
                                            <Link2 className="w-3.5 h-3.5" />
                                        )}
                                        Tạo link mời ở ghép
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
