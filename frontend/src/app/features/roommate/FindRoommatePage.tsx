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
    DoorOpen,
    Link2,
    Copy,
    ExternalLink,
    TrendingUp,
    CheckCircle2,
    Clock,
    HeartHandshake,
    Cigarette,
    CigaretteOff,
    PawPrint,
    Moon,
    Laptop,
    Sparkles,
    Volume2,
    AlertCircle,
    ChevronRight,
    ShieldCheck,
} from 'lucide-react';
import {
    getPreferenceRequest,
    upsertPreferenceRequest,
    type UserPreferenceResponse,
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
import { Select } from '@/app/components/Select';

const AVATAR_PLACEHOLDER = '/avatar-facebook-mac-dinh.jpg';

// Gender is stored either as a code (MALE/FEMALE, seed data) or as the profile label (Nam/Nữ).
function genderLabel(gender: string | null | undefined): string | null {
    const g = (gender ?? '').trim().toLowerCase();
    if (g === 'male' || g === 'nam') return 'Nam';
    if (g === 'female' || g === 'nữ') return 'Nữ';
    return null;
}

const DANANG_DISTRICTS = [
    { id: '', name: 'Tất cả', count: 120 },
    { id: 'Hải Châu', name: 'Hải Châu', count: 42, avgBudget: '3.5 - 5.0 tr' },
    { id: 'Thanh Khê', name: 'Thanh Khê', count: 31, avgBudget: '2.5 - 3.8 tr' },
    { id: 'Sơn Trà', name: 'Sơn Trà', count: 26, avgBudget: '3.0 - 4.5 tr' },
    { id: 'Ngũ Hành Sơn', name: 'Ngũ Hành Sơn', count: 21, avgBudget: '2.2 - 3.5 tr' },
    { id: 'Cẩm Lệ', name: 'Cẩm Lệ', count: 15, avgBudget: '2.0 - 3.0 tr' },
    { id: 'Liên Chiểu', name: 'Liên Chiểu', count: 12, avgBudget: '1.8 - 2.8 tr' },
];

// Concise visual badges for roommate lifestyle tokens
function LifestyleBadges({ item }: { item: RoommateSuggestionItem }) {
    const L = item.lifestyle;
    if (!L) return null;

    return (
        <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
            {/* Smoking */}
            {L.smoking === false ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-muted text-muted-foreground" title="Không hút thuốc">
                    <CigaretteOff className="w-3 h-3 text-emerald-600" />
                    Không thuốc
                </span>
            ) : L.smoking === true ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200" title="Có hút thuốc">
                    <Cigarette className="w-3 h-3 text-amber-600" />
                    Hút thuốc
                </span>
            ) : null}

            {/* Pets */}
            {L.pets_allowed && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-muted text-muted-foreground" title="Nuôi thú cưng">
                    <PawPrint className="w-3 h-3 text-primary" />
                    Thú cưng
                </span>
            )}

            {/* Sleep Schedule */}
            {L.sleep_schedule && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-muted text-muted-foreground" title="Giờ ngủ">
                    <Moon className="w-3 h-3 text-slate-500" />
                    {L.sleep_schedule}
                </span>
            )}

            {/* Work from Home */}
            {L.work_from_home && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-muted text-muted-foreground" title="Làm việc tại nhà">
                    <Laptop className="w-3 h-3 text-slate-500" />
                    WFH
                </span>
            )}

            {/* Cleanliness */}
            {L.cleanliness && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-muted text-muted-foreground" title={L.cleanliness}>
                    <Sparkles className="w-3 h-3 text-amber-600" />
                    {L.cleanliness.includes('(') ? L.cleanliness.split('(')[0].trim() : L.cleanliness}
                </span>
            )}

            {/* Noise */}
            {L.noise_tolerance && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-muted text-muted-foreground" title={L.noise_tolerance}>
                    <Volume2 className="w-3 h-3 text-slate-500" />
                    {L.noise_tolerance}
                </span>
            )}

            {/* 1-2 Key Interests */}
            {L.interests && L.interests.slice(0, 2).map((interest) => (
                <span
                    key={interest}
                    className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-primary-soft text-primary"
                >
                    {interest}
                </span>
            ))}

            {/* Deal breaker */}
            {L.deal_breakers && (
                <span
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200 truncate max-w-full"
                    title={`Kiêng kỵ: ${L.deal_breakers}`}
                >
                    <AlertCircle className="w-3 h-3 shrink-0 text-rose-500" />
                    <span className="truncate">Tránh: {L.deal_breakers.split(/[,，、]+/)[0].trim()}</span>
                </span>
            )}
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

    // Roommate Seeking Opt-in State
    const [myPref, setMyPref] = useState<UserPreferenceResponse | null>(null);
    const [togglingLooking, setTogglingLooking] = useState(false);
    const [showActivateModal, setShowActivateModal] = useState(false);
    const [activateBudgetMin, setActivateBudgetMin] = useState<number | ''>(1500000);
    const [activateBudgetMax, setActivateBudgetMax] = useState<number | ''>(3500000);
    const [activateDistricts, setActivateDistricts] = useState<string[]>(['Hải Châu', 'Ngũ Hành Sơn']);

    const isLookingForRoommate = useMemo(() => {
        const rt = (myPref?.room_type ?? '').trim().toUpperCase();
        return rt === 'SHARED';
    }, [myPref]);

    useEffect(() => {
        if (!user) {
            setMyPref(null);
            return;
        }
        getPreferenceRequest()
            .then((res) => {
                if (res.success && res.preference) {
                    setMyPref(res.preference);
                    if (res.preference.budget_min != null) setActivateBudgetMin(res.preference.budget_min);
                    if (res.preference.budget_max != null) setActivateBudgetMax(res.preference.budget_max);
                    if (res.preference.preferred_districts && res.preference.preferred_districts.length > 0) {
                        setActivateDistricts(res.preference.preferred_districts);
                    }
                }
            })
            .catch(() => {});
    }, [user]);

    const handleTurnOffRoommate = async () => {
        if (togglingLooking) return;
        setTogglingLooking(true);
        try {
            const res = await upsertPreferenceRequest({
                ...myPref,
                room_type: 'STUDIO',
            });
            if (res.success && res.preference) {
                setMyPref(res.preference);
            }
        } catch (err: any) {
            setMessage(err?.message || 'Không thể cập nhật trạng thái');
        } finally {
            setTogglingLooking(false);
        }
    };

    const handleActivateRoommate = async () => {
        if (togglingLooking) return;
        setTogglingLooking(true);
        try {
            const res = await upsertPreferenceRequest({
                ...myPref,
                room_type: 'SHARED',
                budget_min: activateBudgetMin === '' ? null : Number(activateBudgetMin),
                budget_max: activateBudgetMax === '' ? null : Number(activateBudgetMax),
                preferred_districts: activateDistricts,
            });
            if (res.success && res.preference) {
                setMyPref(res.preference);
                setShowActivateModal(false);
            }
        } catch (err: any) {
            setMessage(err?.message || 'Không thể lưu cài đặt');
        } finally {
            setTogglingLooking(false);
        }
    };

    const toggleDistrict = (d: string) => {
        setActivateDistricts((prev) =>
            prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]
        );
    };

    // Invite Modal States
    const [inviteTarget, setInviteTarget] = useState<{ userId: string; fullName: string } | null>(null);
    const [activeRooms, setActiveRooms] = useState<MyActiveRoomItem[]>([]);
    const [loadingRooms, setLoadingRooms] = useState(false);
    const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
    const [sendingInvite, setSendingInvite] = useState(false);
    const [inviteSuccess, setInviteSuccess] = useState<string | null>(null);
    const [copiedLink, setCopiedLink] = useState(false);

    // Filters
    const [selectedDistrict, setSelectedDistrict] = useState<string>('');
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [filterGender, setFilterGender] = useState<string>('');
    const [filterBudgetMax, setFilterBudgetMax] = useState<number | ''>('');

    // Tab state in sidebar
    const [requestTab, setRequestTab] = useState<'received' | 'sent' | 'accepted'>('received');

    // Matching Weights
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
        guest_frequency: 'Khách đến chơi',
        drinking: 'Rượu bia',
        cooking_frequency: 'Nấu ăn',
        work_from_home: 'Làm việc WFH',
        social_level: 'Giao tiếp',
        interests: 'Sở thích',
    };

    const [customWeights, setCustomWeights] = useState<Record<string, number>>(DEFAULT_WEIGHTS);
    const [appliedWeights, setAppliedWeights] = useState<Record<string, number> | null>(null);
    const [showWeightsPanel, setShowWeightsPanel] = useState(false);

    const [myGender, setMyGender] = useState<string | null | undefined>(user?.gender);
    const hasGender = myGender && String(myGender).trim() && String(myGender).toLowerCase() !== 'không tiết lộ';

    const loadSuggestions = useCallback((weights?: Record<string, number> | null) => {
        setLoadingSuggestions(true);
        getRoommateSuggestionsRequest(24, weights ?? undefined)
            .then((r) => {
                setSuggestions(r.data || []);
            })
            .catch(() => setSuggestions([]))
            .finally(() => setLoadingSuggestions(false));
    }, []);

    const loadMatches = () => {
        getRoommateMatchesRequest()
            .then((r) => {
                setMatches(r.data || []);
            })
            .catch(() => setMatches([]));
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
        if (user?.id && targetId === user.id) {
            setMessage('Bạn không thể gửi lời mời ghép phòng cho chính mình');
            return;
        }
        setSendingId(targetId);
        setMessage(null);
        sendRoommateRequestRequest(targetId)
            .then(() => {
                setSuggestions((prev) => prev.map((s) =>
                    s.user.id === targetId ? { ...s, matchStatus: 'PENDING' as const } : s
                ));
                loadMatches();
            })
            .catch((e) => setMessage(e instanceof Error ? e.message : 'Gửi lời mời thất bại'))
            .finally(() => setSendingId(null));
    };

    const handleAcceptReject = (matchId: string, status: 'ACCEPTED' | 'REJECTED') => {
        setUpdatingId(matchId);
        setMessage(null);
        updateRoommateMatchStatusRequest(matchId, status)
            .then(() => {
                loadMatches();
                loadSuggestions(appliedWeights);
            })
            .catch((e) => setMessage(e instanceof Error ? e.message : 'Cập nhật thất bại'))
            .finally(() => setUpdatingId(null));
    };

    const openInviteModal = (userId: string, fullName: string) => {
        if (user?.id && userId === user.id) {
            setMessage('Bạn không thể tự mời chính mình vào phòng');
            return;
        }
        setInviteTarget({ userId, fullName });
        setSelectedRoomId(null);
        setInviteSuccess(null);
        setLoadingRooms(true);
        getMyActiveRoomsRequest()
            .then((r) => {
                const list = r.data || [];
                setActiveRooms(list);
                if (list.length > 0) {
                    const firstId = list[0].roomId || (list[0] as unknown as { id: string }).id;
                    setSelectedRoomId(firstId);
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
        const targetRoomId = selectedRoomId || (activeRooms.length > 0 ? (activeRooms[0].roomId || (activeRooms[0] as unknown as { id: string }).id) : '');
        if (!targetRoomId) {
            setMessage('Vui lòng chọn phòng để gửi lời mời ở ghép');
            return;
        }
        setSendingInvite(true);
        setMessage(null);
        inviteRoommateRequest(inviteTarget.userId, targetRoomId)
            .then((r) => setInviteSuccess(r.message || 'Đã tạo link giới thiệu phòng'))
            .catch((e) => setMessage(e instanceof Error ? e.message : 'Có lỗi xảy ra'))
            .finally(() => setSendingInvite(false));
    };

    // Filtered Suggestions Computation
    const filteredSuggestions = useMemo(() => {
        const sourceList = suggestions;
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
                if (genderLabel(item.user.gender) !== filterGender) return false;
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

    // Matches lists
    const activeMatchesList = matches.filter((m) => {
        if (user?.id && m.otherUser?.id === user.id) return false;
        return true;
    });
    const sentPending = activeMatchesList.filter((m) => m.isRequester && m.status === 'PENDING');
    const receivedPending = activeMatchesList.filter((m) => !m.isRequester && m.status === 'PENDING');
    const acceptedList = activeMatchesList.filter((m) => m.status === 'ACCEPTED');

    return (
        <div className="min-h-dvh bg-background text-foreground flex flex-col font-sans">
            <Header onLogin={() => navigate('/login')} onRegister={() => navigate('/register')} />

            {/* Clean, Functional App Workspace Title Bar */}
            <div data-ui className="border-b border-border bg-card">
                <div className="max-w-7xl mx-auto px-4 sm:px-6.5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                        <h1 className="text-lg sm:text-[1.375rem] font-semibold tracking-tight text-foreground">
                            Tìm bạn ở ghép
                        </h1>
                        <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                            Đà Nẵng · {filteredSuggestions.length} ứng viên phù hợp
                        </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                        <button
                            type="button"
                            onClick={() => setShowWeightsPanel((v) => !v)}
                            className={`px-3 py-1.5 rounded-md text-xs font-medium border flex items-center gap-1.5 transition-colors ${showWeightsPanel || appliedWeights
                                ? 'bg-primary-soft text-primary border-primary/30'
                                : 'bg-card border-input text-foreground hover:bg-muted'
                                }`}
                        >
                            <SlidersHorizontal className="w-3.5 h-3.5" />
                            <span>Trọng số ưu tiên</span>
                            {appliedWeights && (
                                <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                            )}
                        </button>

                        {!hasGender && (
                            <button
                                type="button"
                                onClick={() => navigate('/profile')}
                                className="px-3 py-1.5 text-xs bg-primary hover:bg-primary-hover text-white font-semibold rounded-md transition-colors flex items-center gap-1.5"
                            >
                                <UserPlus className="w-3.5 h-3.5" />
                                <span>Cập nhật hồ sơ</span>
                            </button>
                        )}

                        {user && (
                            isLookingForRoommate ? (
                                <button
                                    type="button"
                                    onClick={handleTurnOffRoommate}
                                    disabled={togglingLooking}
                                    className="px-3.5 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-md transition-colors flex items-center gap-2 shadow-xs cursor-pointer"
                                    title="Nhấp để tắt tìm bạn ở ghép"
                                >
                                    {togglingLooking ? (
                                        <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                                    ) : (
                                        <span className="w-2 h-2 rounded-full bg-white shrink-0" />
                                    )}
                                    <span>Đang tìm ở ghép</span>
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => setShowActivateModal(true)}
                                    disabled={togglingLooking}
                                    className="px-3 py-1.5 text-xs font-medium border border-input bg-card hover:bg-muted text-foreground rounded-md transition-colors flex items-center gap-1.5 cursor-pointer"
                                >
                                    <UserPlus className="w-3.5 h-3.5 text-muted-foreground" />
                                    <span>Tìm bạn ở ghép</span>
                                </button>
                            )
                        )}
                    </div>
                </div>
            </div>

            {/* Main Content Area */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6.5 py-5 flex-1 w-full">
                {message && (
                    <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 text-xs flex items-center justify-between">
                        <span>{message}</span>
                        <button type="button" onClick={() => setMessage(null)} className="text-rose-500 hover:text-rose-700">
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                )}

                {/* Priority Weights Drawer */}
                {showWeightsPanel && (
                    <div className="mb-5 bg-card border border-border rounded-xl p-4 space-y-3">
                        <div className="flex items-center justify-between border-b border-border/80 pb-2">
                            <span className="text-xs font-semibold text-foreground">
                                Mức độ ưu tiên khi ghép cặp (1 - 10)
                            </span>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setAppliedWeights(customWeights);
                                        loadSuggestions(customWeights);
                                    }}
                                    className="px-3 py-1 bg-primary text-white text-xs font-medium rounded-md hover:bg-primary-hover transition-colors"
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
                                    className="px-2.5 py-1 border border-input text-muted-foreground hover:text-foreground text-xs font-medium rounded-md hover:bg-muted transition-colors"
                                >
                                    Đặt lại
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-1">
                            {Object.keys(DEFAULT_WEIGHTS).map((key) => (
                                <div key={key} className="space-y-1">
                                    <div className="flex justify-between text-xs">
                                        <span className="text-muted-foreground truncate">{CRITERION_LABELS[key]}</span>
                                        <span className="font-semibold tabular-nums text-foreground">{customWeights[key]}</span>
                                    </div>
                                    <input
                                        type="range"
                                        min={1}
                                        max={10}
                                        step={1}
                                        value={customWeights[key]}
                                        onChange={(e) => setCustomWeights((prev) => ({ ...prev, [key]: Number(e.target.value) }))}
                                        className="w-full h-1 bg-muted rounded-md accent-[#1F3D99] cursor-pointer"
                                    />
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Unified High-Density Filter Toolbar */}
                <div className="bg-card border border-border rounded-xl p-3 mb-5 space-y-2.5">
                    <div className="flex flex-col sm:flex-row items-center gap-2.5">
                        {/* Search Input */}
                        <div className="relative flex-1 w-full">
                            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Tìm theo tên hoặc địa điểm..."
                                className="w-full pl-8 pr-7 py-1.5 bg-muted/50 border border-input rounded-md text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors"
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery('')}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                >
                                    <X className="w-3 h-3" />
                                </button>
                            )}
                        </div>

                        {/* Gender Segmented Filter */}
                        <div className="flex items-center gap-1 bg-muted/60 p-0.5 rounded-md w-full sm:w-auto shrink-0">
                            {[
                                { id: '', label: 'Tất cả' },
                                { id: 'Nam', label: 'Nam' },
                                { id: 'Nữ', label: 'Nữ' },
                            ].map((g) => (
                                <button
                                    key={g.id}
                                    type="button"
                                    onClick={() => setFilterGender(g.id)}
                                    className={`flex-1 sm:flex-none px-2.5 py-1 text-xs font-medium rounded transition-colors ${filterGender === g.id
                                        ? 'bg-card text-foreground shadow-2xs font-semibold'
                                        : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                >
                                    {g.label}
                                </button>
                            ))}
                        </div>

                        {/* Budget Dropdown */}
                        <Select
                            value={filterBudgetMax}
                            onChange={(e) => setFilterBudgetMax(e.target.value ? Number(e.target.value) : '')}
                            aria-label="Lọc theo ngân sách tối đa"
                            className="w-full sm:w-auto shrink-0"
                        >
                            <option value="">Tất cả ngân sách</option>
                            <option value="2500000">&lt; 2.5 tr/tháng</option>
                            <option value="3500000">&lt; 3.5 tr/tháng</option>
                            <option value="5000000">&lt; 5.0 tr/tháng</option>
                        </Select>
                    </div>

                    {/* District Quick Filter Chips */}
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none pt-0.5 border-t border-border/50">
                        {DANANG_DISTRICTS.map((d) => (
                            <button
                                key={d.id}
                                type="button"
                                onClick={() => setSelectedDistrict(d.id)}
                                className={`shrink-0 px-2.5 py-1 rounded-md text-xs transition-colors flex items-center gap-1 ${selectedDistrict === d.id
                                    ? 'bg-primary text-white font-semibold'
                                    : 'bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground border border-transparent'
                                    }`}
                            >
                                <span>{d.name}</span>
                                <span className={`text-[10px] tabular-nums ${selectedDistrict === d.id ? 'text-white/80' : 'text-muted-foreground'}`}>
                                    {d.count}
                                </span>
                            </button>
                        ))}
                    </div>
                </div>

                {/* 2-Column Responsive Workspace */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

                    {/* LEFT COLUMN: Candidate Cards (8 cols) */}
                    <div className="lg:col-span-8 space-y-4">
                        {loadingSuggestions ? (
                            <div className="flex flex-col items-center justify-center py-20 bg-card border border-border rounded-xl">
                                <Loader2 className="w-6 h-6 animate-spin text-primary mb-2" />
                                <span className="text-xs text-muted-foreground">Đang tải danh sách ứng viên...</span>
                            </div>
                        ) : filteredSuggestions.length === 0 ? (
                            <div className="text-center py-16 bg-card border border-dashed border-border rounded-xl p-6">
                                <p className="text-foreground font-semibold text-sm mb-1">Không có ứng viên phù hợp</p>
                                <p className="text-muted-foreground text-xs mb-3">Thử xóa bộ lọc quận hoặc điều chỉnh ngân sách.</p>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSelectedDistrict('');
                                        setSearchQuery('');
                                        setFilterGender('');
                                        setFilterBudgetMax('');
                                    }}
                                    className="px-3 py-1.5 bg-primary text-white text-xs font-medium rounded-md hover:bg-primary-hover"
                                >
                                    Xóa bộ lọc
                                </button>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                                {filteredSuggestions.map((item) => {
                                    const matchPercent = Math.round(item.matchScore ?? 0);

                                    return (
                                        <div
                                            key={item.user.id}
                                            className="bg-card border border-border hover:border-primary/40 rounded-xl p-3.5 transition-colors flex flex-col justify-between"
                                        >
                                            <div>
                                                {/* Header: Avatar, Name, Score */}
                                                <div className="flex items-start justify-between gap-2.5">
                                                    <div className="flex items-center gap-2.5 min-w-0">
                                                        <div className="relative shrink-0">
                                                            <ImageWithFallback
                                                                src={item.user.avatarUrl || AVATAR_PLACEHOLDER}
                                                                alt={item.user.fullName}
                                                                className="w-10 h-10 rounded-lg object-cover border border-border"
                                                            />
                                                            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 border-2 border-white rounded-full" />
                                                        </div>
                                                        <div className="min-w-0">
                                                            <div className="flex items-center gap-1">
                                                                <span className="font-semibold text-sm text-foreground truncate">
                                                                    {item.user.fullName}
                                                                </span>
                                                                <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0" />
                                                            </div>
                                                            <div className="text-xs text-muted-foreground truncate">
                                                                {genderLabel(item.user.gender) ?? 'Chưa cập nhật giới tính'}
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Match Percent Pill */}
                                                    <span className={`shrink-0 text-xs font-semibold px-2 py-0.5 rounded-md border tabular-nums ${matchPercent >= 90
                                                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                                        : 'bg-primary-soft text-primary border-primary/20'
                                                        }`}>
                                                        {matchPercent}%
                                                    </span>
                                                </div>

                                                {/* Location & Budget Row */}
                                                <div className="flex items-center justify-between gap-2 mt-2 pt-2 border-t border-border/60 text-xs">
                                                    <div className="flex items-center gap-1 text-muted-foreground truncate">
                                                        <MapPin className="w-3.5 h-3.5 shrink-0 text-primary" />
                                                        <span className="truncate text-foreground font-medium">
                                                            {item.preference?.preferred_districts?.slice(0, 2).join(', ') || item.preference?.preferredLocation || 'Đà Nẵng'}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center gap-1 shrink-0 font-semibold text-price tabular-nums">
                                                        {item.preference?.budget_max
                                                            ? `${(item.preference.budget_max / 1000000).toFixed(1)} tr/th`
                                                            : 'Thỏa thuận'}
                                                    </div>
                                                </div>

                                                {/* Concise Lifestyle Badges */}
                                                <LifestyleBadges item={item} />
                                            </div>

                                            {/* Action Buttons */}
                                            <div className="flex items-center gap-1.5 pt-2.5 mt-3 border-t border-border/60">
                                                <button
                                                    type="button"
                                                    onClick={() => setViewingProfile({ userId: item.user.id, matchScore: matchPercent })}
                                                    className="px-2.5 py-1.5 rounded-md border border-input text-xs font-medium text-foreground hover:bg-muted transition-colors flex items-center gap-1 shrink-0"
                                                    title="Xem chi tiết hồ sơ"
                                                >
                                                    <Eye className="w-3.5 h-3.5 text-muted-foreground" />
                                                    <span>Hồ sơ</span>
                                                </button>

                                                {item.matchStatus === 'PENDING' ? (
                                                    <button
                                                        type="button"
                                                        disabled
                                                        className="flex-1 py-1.5 px-3 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-xs font-medium flex items-center justify-center gap-1 cursor-default"
                                                    >
                                                        <Clock className="w-3.5 h-3.5 text-amber-600" />
                                                        <span>Đang chờ</span>
                                                    </button>
                                                ) : item.matchStatus === 'ACCEPTED' ? (
                                                    <button
                                                        type="button"
                                                        disabled
                                                        className="flex-1 py-1.5 px-3 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-medium flex items-center justify-center gap-1 cursor-default"
                                                    >
                                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                                        <span>Đã ghép</span>
                                                    </button>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        disabled={sendingId === item.user.id}
                                                        onClick={() => handleSendRequest(item.user.id)}
                                                        className="flex-1 py-1.5 px-3 rounded-md bg-primary hover:bg-primary-hover text-white text-xs font-semibold flex items-center justify-center gap-1 transition-colors disabled:opacity-60"
                                                    >
                                                        {sendingId === item.user.id ? (
                                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                        ) : (
                                                            <UserPlus className="w-3.5 h-3.5" />
                                                        )}
                                                        <span>Mời ở ghép</span>
                                                    </button>
                                                )}

                                                <button
                                                    type="button"
                                                    title="Mời vào phòng bạn đang thuê"
                                                    onClick={() => openInviteModal(item.user.id, item.user.fullName)}
                                                    className="p-1.5 rounded-md border border-input text-muted-foreground hover:text-primary hover:border-primary/40 hover:bg-primary-soft transition-colors shrink-0"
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

                    {/* RIGHT COLUMN: Sidebar (4 cols) */}
                    <div className="lg:col-span-4 space-y-4">

                        {/* WIDGET 1: Requests & Matches Center */}
                        <div className="bg-card border border-border rounded-xl p-4 space-y-3">
                            <div className="flex items-center justify-between border-b border-border/80 pb-2.5">
                                <span className="font-semibold text-xs text-foreground flex items-center gap-1.5">
                                    <MessageCircle className="w-3.5 h-3.5 text-primary" />
                                    Lời mời & Kết nối
                                </span>
                                <span className="text-xs bg-muted px-2 py-0.5 rounded-full font-semibold tabular-nums text-foreground">
                                    {receivedPending.length + acceptedList.length}
                                </span>
                            </div>

                            {/* Tabs */}
                            <div className="grid grid-cols-3 gap-1 bg-muted/60 p-0.5 rounded-md text-xs">
                                <button
                                    type="button"
                                    onClick={() => setRequestTab('received')}
                                    className={`py-1 rounded text-center transition-colors ${requestTab === 'received' ? 'bg-card text-foreground font-semibold shadow-2xs' : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                >
                                    Chờ duyệt ({receivedPending.length})
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setRequestTab('sent')}
                                    className={`py-1 rounded text-center transition-colors ${requestTab === 'sent' ? 'bg-card text-foreground font-semibold shadow-2xs' : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                >
                                    Đã gửi ({sentPending.length})
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setRequestTab('accepted')}
                                    className={`py-1 rounded text-center transition-colors ${requestTab === 'accepted' ? 'bg-card text-foreground font-semibold shadow-2xs' : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                >
                                    Đã ghép ({acceptedList.length})
                                </button>
                            </div>

                            {/* Tab Content */}
                            <div className="space-y-2 max-h-72 overflow-y-auto pr-0.5">
                                {requestTab === 'received' && (
                                    receivedPending.length === 0 ? (
                                        <p className="text-xs text-muted-foreground text-center py-5">Không có lời mời nào.</p>
                                    ) : (
                                        receivedPending.map((m) => {
                                            const targetUser = m.otherUser;
                                            return (
                                                <div key={m.id} className="p-2.5 bg-muted/40 border border-border rounded-lg space-y-2">
                                                    <div className="flex items-center gap-2">
                                                        <ImageWithFallback
                                                            src={targetUser?.avatarUrl || AVATAR_PLACEHOLDER}
                                                            alt={targetUser?.fullName || 'Người dùng'}
                                                            className="w-8 h-8 rounded-full object-cover border border-border"
                                                        />
                                                        <div className="min-w-0 flex-1">
                                                            <p className="text-xs font-semibold text-foreground truncate">{targetUser?.fullName}</p>
                                                            <p className="text-[11px] text-muted-foreground">Muốn ghép phòng với bạn</p>
                                                        </div>
                                                    </div>
                                                    <div className="flex gap-1.5 pt-1">
                                                        <button
                                                            type="button"
                                                            disabled={updatingId === m.id}
                                                            onClick={() => handleAcceptReject(m.id, 'ACCEPTED')}
                                                            className="flex-1 py-1 px-2 bg-primary text-white text-xs font-medium rounded hover:bg-primary-hover transition-colors"
                                                        >
                                                            Đồng ý
                                                        </button>
                                                        <button
                                                            type="button"
                                                            disabled={updatingId === m.id}
                                                            onClick={() => handleAcceptReject(m.id, 'REJECTED')}
                                                            className="py-1 px-2 border border-input text-muted-foreground hover:text-foreground text-xs font-medium rounded hover:bg-muted transition-colors"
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
                                        <p className="text-xs text-muted-foreground text-center py-5">Chưa gửi lời mời nào.</p>
                                    ) : (
                                        sentPending.map((m) => {
                                            const targetUser = m.otherUser;
                                            return (
                                                <div key={m.id} className="p-2.5 bg-muted/40 border border-border rounded-lg flex items-center justify-between">
                                                    <div className="flex items-center gap-2 min-w-0">
                                                        <ImageWithFallback
                                                            src={targetUser?.avatarUrl || AVATAR_PLACEHOLDER}
                                                            alt={targetUser?.fullName || 'Người dùng'}
                                                            className="w-8 h-8 rounded-full object-cover border border-border shrink-0"
                                                        />
                                                        <div className="min-w-0">
                                                            <p className="text-xs font-semibold text-foreground truncate">{targetUser?.fullName}</p>
                                                            <span className="text-[11px] text-amber-700 font-medium">Đang chờ phản hồi</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })
                                    )
                                )}

                                {requestTab === 'accepted' && (
                                    acceptedList.length === 0 ? (
                                        <p className="text-xs text-muted-foreground text-center py-5">Chưa có kết nối nào.</p>
                                    ) : (
                                        acceptedList.map((m) => {
                                            const targetUser = m.otherUser;
                                            return (
                                                <div key={m.id} className="p-2.5 bg-emerald-50/60 border border-emerald-200/80 rounded-lg flex items-center justify-between gap-2">
                                                    <div className="flex items-center gap-2 min-w-0">
                                                        <ImageWithFallback
                                                            src={targetUser?.avatarUrl || AVATAR_PLACEHOLDER}
                                                            alt={targetUser?.fullName || 'Người dùng'}
                                                            className="w-8 h-8 rounded-full object-cover border border-emerald-200 shrink-0"
                                                        />
                                                        <div className="min-w-0">
                                                            <p className="text-xs font-semibold text-foreground truncate">{targetUser?.fullName}</p>
                                                            <span className="text-[11px] text-emerald-700 font-medium">Đã kết nối</span>
                                                        </div>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            if (targetUser?.id && chatBox) {
                                                                chatBox.openChatWith(targetUser.id);
                                                            }
                                                        }}
                                                        className="shrink-0 py-1 px-2.5 bg-emerald-600 text-white rounded text-xs font-medium hover:bg-emerald-700 transition-colors flex items-center gap-1"
                                                    >
                                                        <MessageCircle className="w-3 h-3" />
                                                        <span>Nhắn tin</span>
                                                    </button>
                                                </div>
                                            );
                                        })
                                    )
                                )}
                            </div>
                        </div>

                        {/* WIDGET 2: Hot District Rankings */}
                        <div className="bg-card border border-border rounded-xl p-4 space-y-2.5">
                            <span className="font-semibold text-xs text-foreground flex items-center gap-1.5">
                                <TrendingUp className="w-3.5 h-3.5 text-primary" />
                                Khu vực tìm nhiều
                            </span>
                            <div className="grid grid-cols-2 gap-2">
                                {DANANG_DISTRICTS.slice(1, 5).map((d) => (
                                    <button
                                        key={d.id}
                                        type="button"
                                        onClick={() => setSelectedDistrict(d.id)}
                                        className="p-2.5 bg-muted/40 hover:bg-muted border border-border/80 rounded-lg text-left transition-colors group"
                                    >
                                        <div className="flex items-center justify-between text-xs font-semibold text-foreground group-hover:text-primary">
                                            <span>{d.name}</span>
                                            <ChevronRight className="w-3 h-3 text-muted-foreground" />
                                        </div>
                                        <div className="flex items-center justify-between text-[11px] text-muted-foreground mt-1">
                                            <span>{d.count} hồ sơ</span>
                                            <span className="font-semibold text-price tabular-nums">{d.avgBudget}</span>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* WIDGET 3: User Roommate Profile Status */}
                        <div className="bg-card border border-border rounded-xl p-4 space-y-3">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2 text-foreground font-semibold text-xs">
                                    <Users className="w-4 h-4 text-primary" />
                                    <span>Nhu cầu tìm ở ghép</span>
                                </div>
                                {user && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (togglingLooking) return;
                                            if (isLookingForRoommate) handleTurnOffRoommate();
                                            else setShowActivateModal(true);
                                        }}
                                        disabled={togglingLooking}
                                        className="flex items-center gap-2 cursor-pointer select-none"
                                        title={isLookingForRoommate ? "Nhấp để tắt" : "Nhấp để bật"}
                                    >
                                        <span className={`text-[11px] font-medium transition-colors ${
                                            isLookingForRoommate ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-muted-foreground'
                                        }`}>
                                            {isLookingForRoommate ? 'Đang bật' : 'Đang tắt'}
                                        </span>
                                        <div className={`w-8 h-4.5 rounded-full transition-colors relative flex items-center px-0.5 ${
                                            isLookingForRoommate ? 'bg-emerald-600' : 'bg-zinc-300 dark:bg-zinc-700'
                                        }`}>
                                            <div className={`w-3.5 h-3.5 rounded-full bg-white shadow-xs transition-transform duration-200 ${
                                                isLookingForRoommate ? 'translate-x-3.5' : 'translate-x-0'
                                            }`} />
                                        </div>
                                    </button>
                                )}
                            </div>

                            <p className="text-xs text-muted-foreground leading-relaxed">
                                {!user
                                    ? 'Đăng nhập để nhận và gửi lời mời kết nối ở ghép.'
                                    : isLookingForRoommate
                                        ? 'Hồ sơ của bạn đang hiển thị cho các ứng viên cùng giới tính trên trang Tìm bạn ở ghép.'
                                        : 'Bạn đang tắt chế độ tìm bạn ở ghép. Hồ sơ của bạn sẽ không xuất hiện trong danh sách gợi ý cho người khác.'}
                            </p>

                            {user ? (
                                <div className="pt-0.5">
                                    <button
                                        type="button"
                                        onClick={() => navigate('/profile')}
                                        className="w-full py-1.5 px-3 rounded-md bg-muted hover:bg-muted/80 text-foreground text-xs font-medium border border-input transition-colors text-center cursor-pointer"
                                    >
                                        Chỉnh sửa tiêu chí & thói quen
                                    </button>
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => navigate('/login')}
                                    className="w-full py-1.5 px-3 rounded-md bg-primary text-white text-xs font-medium transition-colors text-center cursor-pointer"
                                >
                                    Đăng nhập ngay
                                </button>
                            )}

                            <div className="pt-2 border-t border-border/60 text-[11px] text-muted-foreground flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                                <span>Khuyên dùng: Xác thực hợp đồng trước khi đặt cọc.</span>
                            </div>
                        </div>

                    </div>
                </div>

                {/* Activate Roommate Modal */}
                {showActivateModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setShowActivateModal(false)}>
                        <div
                            className="bg-card rounded-xl border border-border w-full max-w-md overflow-hidden shadow-lg"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {/* Modal Header */}
                            <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                                <div className="flex items-center gap-2">
                                    <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                                        <UserPlus className="w-4 h-4" />
                                    </div>
                                    <div>
                                        <h2 className="text-sm font-semibold text-foreground">Cài đặt tìm bạn ở ghép</h2>
                                        <p className="text-[11px] text-muted-foreground">Thiết lập ngân sách và khu vực mong muốn</p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setShowActivateModal(false)}
                                    className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>

                            {/* Modal Body */}
                            <div className="p-4 space-y-4 text-xs">
                                <div className="p-3 bg-muted/50 border border-border rounded-lg text-muted-foreground leading-relaxed">
                                    Khi bật, hồ sơ của bạn sẽ hiển thị trên trang Tìm bạn ở ghép kèm các thông tin thói quen để người có cùng lối sống dễ dàng kết nối.
                                </div>

                                {/* Budget Range */}
                                <div className="space-y-1.5">
                                    <label className="font-semibold text-foreground">Ngân sách chi trả dự kiến (VNĐ/tháng)</label>
                                    <div className="grid grid-cols-2 gap-2">
                                        <div>
                                            <span className="text-[11px] text-muted-foreground mb-1 block">Tối thiểu:</span>
                                            <input
                                                type="number"
                                                step="100000"
                                                value={activateBudgetMin}
                                                onChange={(e) => setActivateBudgetMin(e.target.value === '' ? '' : Number(e.target.value))}
                                                placeholder="1.500.000"
                                                className="w-full px-2.5 py-1.5 rounded-md border border-input bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                                            />
                                        </div>
                                        <div>
                                            <span className="text-[11px] text-muted-foreground mb-1 block">Tối đa:</span>
                                            <input
                                                type="number"
                                                step="100000"
                                                value={activateBudgetMax}
                                                onChange={(e) => setActivateBudgetMax(e.target.value === '' ? '' : Number(e.target.value))}
                                                placeholder="3.500.000"
                                                className="w-full px-2.5 py-1.5 rounded-md border border-input bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* Districts */}
                                <div className="space-y-1.5">
                                    <label className="font-semibold text-foreground">Khu vực muốn ở (Đà Nẵng)</label>
                                    <div className="flex flex-wrap gap-1.5">
                                        {['Hải Châu', 'Sơn Trà', 'Ngũ Hành Sơn', 'Thanh Khê', 'Cẩm Lệ', 'Liên Chiểu'].map((dist) => {
                                            const selected = activateDistricts.includes(dist);
                                            return (
                                                <button
                                                    type="button"
                                                    key={dist}
                                                    onClick={() => toggleDistrict(dist)}
                                                    className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                                                        selected
                                                            ? 'bg-primary text-white border-primary'
                                                            : 'bg-card text-foreground border-input hover:bg-muted'
                                                    }`}
                                                >
                                                    {selected && <Check className="w-3 h-3 inline mr-1" />}
                                                    {dist}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>

                            {/* Modal Footer */}
                            <div className="flex items-center justify-end gap-2 px-4 py-3 border-t border-border bg-muted/20">
                                <button
                                    type="button"
                                    onClick={() => setShowActivateModal(false)}
                                    className="px-3 py-1.5 rounded-md text-xs text-muted-foreground hover:bg-muted transition-colors cursor-pointer"
                                >
                                    Hủy
                                </button>
                                <button
                                    type="button"
                                    onClick={handleActivateRoommate}
                                    disabled={togglingLooking}
                                    className="px-3.5 py-1.5 rounded-md text-xs font-semibold bg-primary hover:bg-primary-hover text-white flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                                >
                                    {togglingLooking && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                                    <span>Lưu & Bật tìm kiếm</span>
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Profile Detail Modal */}
                <RoommateProfileModal
                    userId={viewingProfile?.userId ?? null}
                    matchScore={viewingProfile?.matchScore}
                    onClose={() => setViewingProfile(null)}
                />

                {/* Invite Roommate Modal */}
                {inviteTarget && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={closeInviteModal}>
                        <div
                            className="bg-card rounded-xl border border-border w-full max-w-md max-h-[85vh] overflow-hidden flex flex-col"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {/* Modal Header */}
                            <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                                <h2 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                                    <DoorOpen className="w-4 h-4 text-primary" />
                                    Mời {inviteTarget.fullName} ở ghép
                                </h2>
                                <button
                                    type="button"
                                    onClick={closeInviteModal}
                                    className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>

                            {/* Modal Body */}
                            <div className="p-4 overflow-y-auto flex-1 text-xs">
                                {inviteSuccess ? (
                                    <div className="text-center py-6 space-y-3">
                                        <div className="w-10 h-10 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto">
                                            <Check className="w-5 h-5 text-emerald-600" />
                                        </div>
                                        <div>
                                            <p className="font-semibold text-sm text-foreground">Tạo link thành công</p>
                                            <p className="text-muted-foreground text-xs mt-0.5">{inviteSuccess}</p>
                                        </div>

                                        {selectedRoomId && (
                                            <div className="mt-3 bg-muted/50 rounded-lg p-3 text-left border border-border">
                                                <div className="flex items-center gap-1.5">
                                                    <input
                                                        type="text"
                                                        readOnly
                                                        value={`${window.location.origin}/room/${selectedRoomId}`}
                                                        className="flex-1 px-2.5 py-1.5 bg-card border border-input rounded text-xs select-all focus:outline-none"
                                                        onClick={(e) => (e.target as HTMLInputElement).select()}
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            navigator.clipboard.writeText(`${window.location.origin}/room/${selectedRoomId}`);
                                                            setCopiedLink(true);
                                                            setTimeout(() => setCopiedLink(false), 2000);
                                                        }}
                                                        className="shrink-0 px-2.5 py-1.5 rounded bg-primary text-white font-medium flex items-center gap-1"
                                                    >
                                                        {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                                                        <span>{copiedLink ? 'Đã sao chép' : 'Sao chép'}</span>
                                                    </button>
                                                </div>
                                                <a
                                                    href={`/room/${selectedRoomId}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center gap-1 mt-2 text-primary font-medium hover:underline text-xs"
                                                >
                                                    <ExternalLink className="w-3 h-3" />
                                                    Xem phòng trực tiếp
                                                </a>
                                            </div>
                                        )}

                                        <button
                                            type="button"
                                            onClick={closeInviteModal}
                                            className="mt-4 px-4 py-1.5 rounded-md bg-primary text-white text-xs font-semibold"
                                        >
                                            Đóng
                                        </button>
                                    </div>
                                ) : loadingRooms ? (
                                    <div className="flex items-center justify-center py-10">
                                        <Loader2 className="w-6 h-6 animate-spin text-primary" />
                                    </div>
                                ) : activeRooms.length === 0 ? (
                                    <div className="text-center py-6 text-muted-foreground">
                                        <DoorOpen className="w-8 h-8 mx-auto mb-2 opacity-50" />
                                        <p className="font-semibold text-foreground text-xs">Bạn chưa có phòng đang thuê</p>
                                        <p className="text-xs mt-0.5">Hãy thuê phòng trước hoặc gửi lời mời ghép phòng trực tiếp.</p>
                                    </div>
                                ) : (
                                    <div className="space-y-2.5">
                                        <p className="text-muted-foreground text-xs">
                                            Chọn phòng bạn đang thuê để mời ở ghép:
                                        </p>
                                        <div className="space-y-2">
                                            {activeRooms.map((room) => {
                                                const rId = room.roomId || (room as unknown as { id: string }).id;
                                                const rName = room.roomName || (room as unknown as { title: string }).title || 'Phòng trọ';
                                                const pName = room.propertyName || (room as unknown as { rentalTitle: string }).rentalTitle || '';
                                                const rImg = room.image || ((room as unknown as { images: string[] }).images && (room as unknown as { images: string[] }).images[0]);
                                                const rPrice = room.price;

                                                return (
                                                    <label
                                                        key={rId}
                                                        className={`flex items-center gap-3 p-2.5 rounded-lg border cursor-pointer transition-colors ${selectedRoomId === rId
                                                            ? 'border-primary bg-primary-soft'
                                                            : 'border-border hover:bg-muted/50'
                                                            }`}
                                                    >
                                                        <input
                                                            type="radio"
                                                            name="invite-room"
                                                            checked={selectedRoomId === rId}
                                                            onChange={() => setSelectedRoomId(rId)}
                                                            className="w-3.5 h-3.5 accent-[#1F3D99] shrink-0"
                                                        />
                                                        {rImg && (
                                                            <ImageWithFallback
                                                                src={rImg}
                                                                alt={rName}
                                                                className="w-10 h-10 rounded object-cover shrink-0"
                                                            />
                                                        )}
                                                        <div className="min-w-0 flex-1">
                                                            <p className="font-medium text-foreground truncate">
                                                                {rName} {pName ? `– ${pName}` : ''}
                                                            </p>
                                                            {rPrice != null && (
                                                                <p className="text-price font-semibold tabular-nums text-xs mt-0.5">
                                                                    {Number(rPrice).toLocaleString('vi-VN')} đ/tháng
                                                                </p>
                                                            )}
                                                        </div>
                                                    </label>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Modal Footer */}
                            {!inviteSuccess && activeRooms.length > 0 && !loadingRooms && (
                                <div className="flex items-center justify-end gap-2 px-4 py-3 border-t border-border">
                                    <button
                                        type="button"
                                        onClick={closeInviteModal}
                                        className="px-3 py-1.5 rounded-md border border-input text-xs font-medium text-foreground hover:bg-muted"
                                    >
                                        Hủy
                                    </button>
                                    <button
                                        type="button"
                                        disabled={!selectedRoomId || sendingInvite}
                                        onClick={handleSendInvite}
                                        className="px-4 py-1.5 rounded-md font-semibold bg-primary text-white hover:bg-primary-hover disabled:opacity-60 flex items-center gap-1.5 text-xs"
                                    >
                                        {sendingInvite ? (
                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                        ) : (
                                            <Link2 className="w-3.5 h-3.5" />
                                        )}
                                        Tạo link mời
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
