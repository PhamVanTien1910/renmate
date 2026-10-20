import { useState, useEffect, useRef, useCallback } from 'react';
import { useChatBox } from '@/app/context/useChatBox';
import { useAuth } from '@/app/context/useAuth';
import { ImageWithFallback } from '@/app/components/ImageWithFallback';
import {
    getConversationsRequest,
    getThreadRequest,
    sendMessageRequest,
    smartSearchRequest,
    type ConversationItem,
    type ChatMessage,
} from '@/lib/api';
import { getChatSocket } from '@/lib/socket';
import {
    Sparkles, MessageSquare, ArrowLeft, Send,
    Loader2, X, Check, CheckCheck, ChevronUp,
    MapPin, ExternalLink, Bot,
} from 'lucide-react';

const AVATAR_PLACEHOLDER = '/avatar-facebook-mac-dinh.jpg';
const TYPING_CLEAR_MS = 3000;

interface AiRecommendedRoom {
    id: string;
    title: string;
    price: number;
    location?: string;
    image?: string;
    sizeM2?: number | null;
}

interface AiMessage {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    timestamp: string;
    rooms?: AiRecommendedRoom[];
}

const AI_QUICK_PROMPTS = [
    'Tìm phòng dưới 3 triệu ở Ngũ Hành Sơn',
    'Phòng gần trường Đại học Bách Khoa',
    'Lưu ý quan trọng khi đặt cọc phòng trọ',
    'Cách tìm và chọn bạn ở ghép hòa hợp',
];

function formatTime(iso: string) {
    try {
        const d = new Date(iso);
        const now = new Date();
        const isToday = d.toDateString() === now.toDateString();
        if (isToday) return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
        return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
    } catch { return ''; }
}

function StatusTick({ status, isFromMe }: { status: string; isFromMe: boolean }) {
    if (!isFromMe) return null;
    if (status === 'READ') return <CheckCheck className="w-3.5 h-3.5 text-primary shrink-0" />;
    if (status === 'DELIVERED') return <CheckCheck className="w-3.5 h-3.5 text-muted-foreground shrink-0" />;
    return <Check className="w-3.5 h-3.5 text-muted-foreground shrink-0" />;
}

function TypingBubble({ avatarUrl }: { avatarUrl: string | null }) {
    return (
        <div className="flex gap-1.5 items-end">
            <div className="shrink-0 w-6 h-6 rounded-full overflow-hidden bg-muted">
                <ImageWithFallback src={avatarUrl || AVATAR_PLACEHOLDER} alt="" className="w-full h-full object-cover" />
            </div>
            <div className="bg-muted rounded-2xl rounded-bl-sm px-3 py-1.5 text-xs text-muted-foreground flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground opacity-90" />
                <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground opacity-60" />
                <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground opacity-40" />
            </div>
        </div>
    );
}

function Bubble({ message, isFromMe, peerAvatar, showAvatar }: {
    message: ChatMessage; isFromMe: boolean; peerAvatar: string | null; showAvatar: boolean;
}) {
    return (
        <div className={`flex gap-1.5 w-full ${isFromMe ? 'flex-row-reverse' : 'flex-row'} items-end max-w-[90%] ${isFromMe ? 'ml-auto' : ''}`}>
            {!isFromMe && (
                <div className="shrink-0 w-6 h-6 rounded-full overflow-hidden bg-muted">
                    {showAvatar ? (
                        <ImageWithFallback src={peerAvatar || AVATAR_PLACEHOLDER} alt="" className="w-full h-full object-cover" />
                    ) : (
                        <div className="w-full h-full" />
                    )}
                </div>
            )}
            <div className={`flex flex-col min-w-0 ${isFromMe ? 'items-end' : 'items-start'}`}>
                <div className={`px-3.5 py-2 text-sm leading-relaxed ${isFromMe
                    ? 'bg-primary text-primary-foreground rounded-2xl rounded-br-sm'
                    : 'bg-muted text-foreground rounded-2xl rounded-bl-sm'
                    }`}>
                    <p className="whitespace-pre-wrap break-words">{message.content}</p>
                </div>
                <div className={`flex items-center gap-0.5 mt-0.5 ${isFromMe ? 'flex-row-reverse' : ''}`}>
                    <span className="text-xs text-muted-foreground">{formatTime(message.created_at)}</span>
                    <StatusTick status={message.status || 'SENT'} isFromMe={isFromMe} />
                </div>
            </div>
            {isFromMe && <div className="w-6 shrink-0" />}
        </div>
    );
}

export function FloatingChatBox() {
    const { user } = useAuth();
    const chatBox = useChatBox();
    const { accessToken } = useAuth();

    const [activeTab, setActiveTab] = useState<'ai' | 'messages'>('ai');

    // ── AI Chat State ────────────────────────────────────────────────────────
    const [aiMessages, setAiMessages] = useState<AiMessage[]>([
        {
            id: 'welcome',
            role: 'assistant',
            content: 'Xin chào! Mình là Trợ lý AI RentMate. Mình có thể giúp bạn tìm phòng trọ ưng ý theo ngân sách và vị trí, giải đáp hợp đồng hoặc tư vấn tìm bạn ở ghép.',
            timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        },
    ]);
    const [aiInput, setAiInput] = useState('');
    const [aiLoading, setAiLoading] = useState(false);
    const aiMessagesEndRef = useRef<HTMLDivElement>(null);

    // ── Peer Chat State ──────────────────────────────────────────────────────
    const [conversations, setConversations] = useState<ConversationItem[]>([]);
    const [selectedPeerId, setSelectedPeerId] = useState<string | null>(null);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [peer, setPeer] = useState<{ id: string; fullName: string; avatarUrl: string | null } | null>(null);
    const [input, setInput] = useState('');
    const [loadingConvs, setLoadingConvs] = useState(false);
    const [loadingThread, setLoadingThread] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [hasMore, setHasMore] = useState(false);
    const [sending, setSending] = useState(false);
    const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());
    const [peerTyping, setPeerTyping] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const typingClearRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const selectedPeerIdRef = useRef<string | null>(null);
    selectedPeerIdRef.current = selectedPeerId;

    const totalUnread = conversations.reduce((s, c) => s + c.unreadCount, 0);

    // ── Socket ──────────────────────────────────────────────────────────────
    useEffect(() => {
        if (!accessToken || !user) return;
        const socket = getChatSocket(accessToken);

        socket.on('online_users', (ids: string[]) => setOnlineUsers(new Set(ids)));
        socket.on('presence', ({ userId, online }: { userId: string; online: boolean }) => {
            setOnlineUsers((prev) => {
                const next = new Set(prev);
                if (online) {
                    next.add(userId);
                } else {
                    next.delete(userId);
                }
                return next;
            });
        });
        socket.on('new_message', (msg: ChatMessage) => {
            if (msg.senderId !== selectedPeerIdRef.current) {
                setConversations((prev) => {
                    const idx = prev.findIndex((c) => c.peer.id === msg.senderId);
                    if (idx === -1) { loadConversationsRef.current(); return prev; }
                    const updated = [...prev];
                    updated[idx] = {
                        ...updated[idx],
                        lastMessage: { id: msg.id, content: msg.content, created_at: msg.created_at, isFromMe: false },
                        unreadCount: updated[idx].unreadCount + 1,
                    };
                    return updated;
                });
            } else {
                setMessages((prev) => {
                    if (prev.some((m) => m.id === msg.id)) return prev;
                    return [...prev, msg];
                });
                setPeerTyping(false);
            }
        });
        socket.on('new_message_sent', (msg: ChatMessage) => {
            setMessages((prev) => {
                if (prev.some((m) => m.id === msg.id)) return prev;
                return [...prev, msg];
            });
        });
        socket.on('messages_read', ({ byUserId }: { byUserId: string }) => {
            if (byUserId === selectedPeerIdRef.current) {
                setMessages((prev) => prev.map((m) =>
                    m.isFromMe && m.status !== 'READ' ? { ...m, status: 'READ' } : m
                ));
            }
        });
        socket.on('typing', ({ fromUserId }: { fromUserId: string }) => {
            if (fromUserId !== selectedPeerIdRef.current) return;
            setPeerTyping(true);
            if (typingClearRef.current) clearTimeout(typingClearRef.current);
            typingClearRef.current = setTimeout(() => setPeerTyping(false), TYPING_CLEAR_MS);
        });
        socket.on('stop_typing', ({ fromUserId }: { fromUserId: string }) => {
            if (fromUserId === selectedPeerIdRef.current) setPeerTyping(false);
        });

        return () => {
            socket.off('online_users');
            socket.off('presence');
            socket.off('new_message');
            socket.off('new_message_sent');
            socket.off('messages_read');
            socket.off('typing');
            socket.off('stop_typing');
        };
    }, [accessToken, user]);

    // ── Data ────────────────────────────────────────────────────────────────
    const loadConversations = useCallback(() => {
        if (!accessToken) return;
        setLoadingConvs(true);
        getConversationsRequest()
            .then((r) => setConversations(r.data || []))
            .catch(() => setConversations([]))
            .finally(() => setLoadingConvs(false));
    }, [accessToken]);
    const loadConversationsRef = useRef(loadConversations);
    loadConversationsRef.current = loadConversations;

    const loadThread = useCallback((peerId: string) => {
        if (peerId === user?.id) return;
        setLoadingThread(true);
        setHasMore(false);
        getThreadRequest(peerId, { limit: 50 })
            .then((r) => {
                setMessages(r.data.messages || []);
                setPeer(r.data.peer);
                setHasMore(r.data.hasMore || false);
            })
            .catch(() => { setMessages([]); setPeer(null); })
            .finally(() => setLoadingThread(false));
    }, [user?.id]);

    const loadMoreMessages = useCallback(() => {
        if (!selectedPeerId || loadingMore || !hasMore || messages.length === 0) return;
        const oldest = messages[0];
        setLoadingMore(true);
        getThreadRequest(selectedPeerId, { limit: 50, before: oldest.created_at })
            .then((r) => {
                setMessages((prev) => [...(r.data.messages || []), ...prev]);
                setHasMore(r.data.hasMore || false);
            })
            .finally(() => setLoadingMore(false));
    }, [selectedPeerId, loadingMore, hasMore, messages]);

    useEffect(() => {
        if (chatBox?.isOpen && activeTab === 'messages') {
            loadConversations();
        }
    }, [chatBox?.isOpen, activeTab, loadConversations]);

    useEffect(() => {
        if (!chatBox?.openWithUserId) return;
        setSelectedPeerId(chatBox.openWithUserId);
        setActiveTab('messages');
    }, [chatBox?.openWithUserId]);

    useEffect(() => {
        if (selectedPeerId) {
            loadThread(selectedPeerId);
            setPeerTyping(false);
            setConversations((prev) => prev.map((c) =>
                c.peer.id === selectedPeerId ? { ...c, unreadCount: 0 } : c
            ));
        } else {
            setMessages([]);
            setPeer(null);
        }
    }, [selectedPeerId, loadThread]);

    useEffect(() => {
        if (!loadingThread) {
            messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages.length, loadingThread]);

    useEffect(() => {
        if (activeTab === 'ai') {
            aiMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }
    }, [aiMessages.length, activeTab]);

    const handleInputChange = useCallback((val: string) => {
        setInput(val);
        if (!selectedPeerId || !accessToken) return;
        const socket = getChatSocket(accessToken);
        socket.emit('typing', { toUserId: selectedPeerId });
        if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
        typingTimerRef.current = setTimeout(() => {
            socket.emit('stop_typing', { toUserId: selectedPeerId });
        }, 1500);
    }, [selectedPeerId, accessToken]);

    const handleSend = (e: React.FormEvent) => {
        e.preventDefault();
        const text = input.trim();
        if (!text || !selectedPeerId || sending) return;
        setSending(true);
        setInput('');
        if (accessToken) getChatSocket(accessToken).emit('stop_typing', { toUserId: selectedPeerId });
        sendMessageRequest(selectedPeerId, text)
            .then((res) => {
                setMessages((prev) => {
                    if (prev.some((m) => m.id === res.data.id)) return prev;
                    return [...prev, res.data];
                });
                const entry = { id: res.data.id, content: res.data.content, created_at: res.data.created_at, isFromMe: true };
                setConversations((prev) => {
                    const idx = prev.findIndex((c) => c.peer.id === selectedPeerId);
                    if (idx === -1) { loadConversations(); return prev; }
                    const updated = [...prev];
                    updated[idx] = { ...updated[idx], lastMessage: entry };
                    return updated;
                });
            })
            .finally(() => setSending(false));
    };

    // ── AI Handlers ──────────────────────────────────────────────────────────
    const handleSendAi = async (promptText?: string) => {
        const query = (promptText || aiInput).trim();
        if (!query || aiLoading) return;

        const userMsgId = `user-${Date.now()}`;
        const newMsg: AiMessage = {
            id: userMsgId,
            role: 'user',
            content: query,
            timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        };

        setAiMessages((prev) => [...prev, newMsg]);
        setAiInput('');
        setAiLoading(true);

        try {
            // Check user intent
            const isDepositAdvice = /cọc|hợp đồng|lừa đảo|thủ tục|pháp lý/i.test(query);
            const isRoommateAdvice = /ở ghép|roommate|bạn cùng phòng/i.test(query);
            const isGeneralAdvice = /kinh nghiệm|lưu ý|hướng dẫn|mẹo/i.test(query);
            const isLookingForRoom = !isDepositAdvice && !isRoommateAdvice && !isGeneralAdvice && /phòng|trọ|nhà|thuê|giá|triệu|gần|quận|huyện|đà nẵng|hồ chí minh|hà nội/i.test(query);

            let recommendedRooms: AiRecommendedRoom[] = [];
            if (isLookingForRoom) {
                const searchRes = await smartSearchRequest({ q: query, limit: 3 }).catch(() => null);
                if (searchRes?.data && searchRes.data.length > 0) {
                    recommendedRooms = searchRes.data.slice(0, 3).map((r) => {
                        const loc = r.location;
                        const locationStr = [loc?.district, loc?.city].filter(Boolean).join(', ') || '';
                        return {
                            id: r.id,
                            title: r.title || r.roomName || 'Phòng trọ',
                            price: r.price ?? 0,
                            location: locationStr,
                            image: r.images?.[0] || '',
                            sizeM2: r.area,
                        };
                    });
                }
            }

            let replyText = '';
            if (isDepositAdvice) {
                replyText = `Khi đặt cọc và ký hợp đồng thuê phòng, bạn cần lưu ý:
1. Luôn xem phòng và kiểm tra cơ sở vật chất trực tiếp trước khi cọc tiền.
2. Xác minh danh tính chủ nhà (CCCD, giấy tờ sở hữu nhà hoặc hợp đồng ủy quyền hợp pháp).
3. Hợp đồng cần ghi rõ mức giá, tiền cọc, chi phí dịch vụ (điện, nước, internet), điều kiện hoàn cọc và thời hạn báo trước khi trả phòng.`;
            } else if (isRoommateAdvice) {
                replyText = `Kinh nghiệm tìm bạn ở ghép hòa hợp:
1. Thống nhất rõ từ đầu về ngân sách, giờ giấc sinh hoạt, việc nấu nướng và dẫn bạn bè về phòng.
2. Phân chia rõ ràng trách nhiệm dọn dẹp và đóng tiền nhà đúng hạn.
3. Bạn có thể sử dụng chuyên mục "Tìm người ở ghép" trên RentMate để xem thông tin phong cách sống tương thích.`;
            } else if (recommendedRooms.length > 0) {
                replyText = `Mình đã tìm thấy một số phòng trọ phù hợp với tìm kiếm của bạn. Bạn có thể bấm vào phòng để xem chi tiết nhé:`;
            } else if (isLookingForRoom) {
                replyText = `Hiện tại mình chưa tìm thấy phòng trọ khớp chính xác với tiêu chí "${query}". Bạn có thể thử điều chỉnh mức giá rộng hơn hoặc tìm theo quận lân cận trên thanh tìm kiếm nhé!`;
            } else {
                replyText = `Chào bạn! Mình có thể hỗ trợ bạn tìm phòng theo mức giá, quận huyện, trường đại học hoặc tư vấn về hợp đồng và tìm bạn ở ghép. Hãy nhắn cho mình nhu cầu của bạn nhé!`;
            }

            const aiMsg: AiMessage = {
                id: `ai-${Date.now()}`,
                role: 'assistant',
                content: replyText,
                timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
                rooms: recommendedRooms.length > 0 ? recommendedRooms : undefined,
            };

            setAiMessages((prev) => [...prev, aiMsg]);
        } catch {
            setAiMessages((prev) => [
                ...prev,
                {
                    id: `ai-err-${Date.now()}`,
                    role: 'assistant',
                    content: 'Hệ thống đang bận một chút, bạn thử gửi lại câu hỏi hoặc tìm kiếm trực tiếp trên thanh tìm kiếm nhé!',
                    timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
                },
            ]);
        } finally {
            setAiLoading(false);
        }
    };

    const showAvatarFor = (index: number) => {
        if (index < 0 || index >= messages.length) return false;
        const m = messages[index];
        if (m.isFromMe) return false;
        const next = messages[index + 1];
        return !next || next.isFromMe || next.senderId !== m.senderId;
    };

    if (user?.role === 'ADMIN' || !chatBox) return null;

    return (
        <>
            {/* Floating button: Explicitly AI Chat Assistant */}
            {!chatBox.isOpen && (
                <button
                    type="button"
                    onClick={() => {
                        setActiveTab('ai');
                        chatBox.openChat();
                    }}
                    data-ui="floating-fab"
                    className="fixed bottom-6 right-6 z-[9998] w-12 h-12 rounded-full bg-primary text-primary-foreground shadow-xl hover:bg-primary-hover active:scale-95 transition-transform flex items-center justify-center cursor-pointer border-0 group" /* taste-skill-ignore */
                    title="Chat với Trợ lý AI RentMate"
                    aria-label="Chat với Trợ lý AI RentMate"
                >
                    <Sparkles className="w-5 h-5 text-amber-300" />
                    <span className="absolute -top-1 -right-1 px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[9px] font-bold leading-none shadow-xs pointer-events-none">
                        AI
                    </span>
                    {totalUnread > 0 && (
                        <span className="absolute -bottom-0.5 -left-0.5 min-w-[16px] h-4 px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] flex items-center justify-center font-bold tabular-nums pointer-events-none">
                            {totalUnread > 9 ? '9+' : totalUnread}
                        </span>
                    )}
                </button>
            )}

            {/* Chat Panel */}
            {chatBox.isOpen && (
                <div data-ui className="fixed bottom-6 right-6 z-[9999] w-[380px] h-[560px] sm:w-[400px] sm:h-[600px] flex flex-col rounded-xl overflow-hidden shadow-xl border border-border bg-card">
                    {/* Top Tab Bar: AI Assistant vs Messages */}
                    <div data-ui className="flex items-center justify-between px-3 py-2 border-b border-border bg-card shrink-0">
                        <div className="flex items-center gap-1 bg-muted p-0.5 rounded-lg">
                            <button
                                type="button"
                                onClick={() => setActiveTab('ai')}
                                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer border-0 ${
                                    activeTab === 'ai'
                                        ? 'bg-card text-foreground font-semibold shadow-xs'
                                        : 'bg-transparent text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                <Sparkles className="w-3.5 h-3.5 text-primary" />
                                <span>Trợ lý AI</span>
                            </button>

                            {user && (
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('messages')}
                                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer border-0 ${
                                        activeTab === 'messages'
                                            ? 'bg-card text-foreground font-semibold shadow-xs'
                                            : 'bg-transparent text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    <MessageSquare className="w-3.5 h-3.5" />
                                    <span>Hội thoại</span>
                                    {totalUnread > 0 && (
                                        <span className="min-w-4 h-4 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center px-1 tabular-nums">
                                            {totalUnread > 9 ? '9+' : totalUnread}
                                        </span>
                                    )}
                                </button>
                            )}
                        </div>

                        <button
                            type="button"
                            onClick={chatBox.closeChat}
                            className="w-8 h-8 inline-flex items-center justify-center rounded-md hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer border-0 bg-transparent"
                            title="Đóng"
                            aria-label="Đóng"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>

                    {/* Content View */}
                    <div className="flex-1 flex flex-col min-h-0 bg-background">
                        {activeTab === 'ai' ? (
                            /* ── AI Assistant Mode ─────────────────────────── */
                            <div className="flex-1 flex flex-col min-h-0">
                                {/* Message Stream */}
                                <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3">
                                    {aiMessages.map((msg) => {
                                        const isAi = msg.role === 'assistant';
                                        return (
                                            <div
                                                key={msg.id}
                                                className={`flex gap-2 ${isAi ? 'flex-row' : 'flex-row-reverse'} items-end max-w-[92%] ${
                                                    isAi ? 'mr-auto' : 'ml-auto'
                                                }`}
                                            >
                                                {isAi && (
                                                    <div className="shrink-0 w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                                                        <Bot className="w-4 h-4" />
                                                    </div>
                                                )}
                                                <div className={`flex flex-col ${isAi ? 'items-start' : 'items-end'}`}>
                                                    <div
                                                        data-ui
                                                        className={`px-3.5 py-2 text-xs sm:text-sm leading-relaxed ${
                                                            isAi
                                                                ? 'bg-card border border-border text-foreground rounded-2xl rounded-bl-sm data-ui'
                                                                : 'bg-primary text-primary-foreground rounded-2xl rounded-br-sm'
                                                        }`}
                                                    >
                                                        <p className="whitespace-pre-wrap break-words m-0">{msg.content}</p>

                                                        {/* Suggested Room Cards */}
                                                        {msg.rooms && msg.rooms.length > 0 && (
                                                            <div data-ui className="mt-2.5 pt-2 border-t border-border/60 space-y-2">
                                                                {msg.rooms.map((r) => (
                                                                    <div
                                                                        key={r.id}
                                                                        onClick={() => {
                                                                            chatBox.closeChat();
                                                                            window.location.href = `/room/${r.id}`;
                                                                        }}
                                                                        className="flex items-center gap-2.5 p-2 rounded-lg bg-muted/60 hover:bg-muted transition-colors cursor-pointer group/room"
                                                                    >
                                                                        {r.image ? (
                                                                            <img
                                                                                src={r.image}
                                                                                alt={r.title}
                                                                                className="w-12 h-12 rounded-md object-cover shrink-0"
                                                                            />
                                                                        ) : (
                                                                            <div className="w-12 h-12 rounded-md bg-muted shrink-0" />
                                                                        )}
                                                                        <div className="min-w-0 flex-1">
                                                                            <p className="text-xs font-semibold text-foreground truncate m-0 group-hover/room:text-primary transition-colors">
                                                                                {r.title}
                                                                            </p>
                                                                            <p className="text-xs font-bold text-primary m-0 mt-0.5 tabular-nums">
                                                                                {(r.price / 1_000_000).toFixed(1)} tr/tháng
                                                                                {r.sizeM2 ? ` · ${r.sizeM2} m²` : ''}
                                                                            </p>
                                                                            {r.location && (
                                                                                <p className="text-[11px] text-muted-foreground truncate m-0 flex items-center gap-1 mt-0.5">
                                                                                    <MapPin className="w-3 h-3 shrink-0" />
                                                                                    <span>{r.location}</span>
                                                                                </p>
                                                                            )}
                                                                        </div>
                                                                        <ExternalLink className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>
                                                    <span className="text-[10px] text-muted-foreground mt-0.5 px-1">
                                                        {msg.timestamp}
                                                    </span>
                                                </div>
                                            </div>
                                        );
                                    })}

                                    {aiLoading && (
                                        <div className="flex gap-2 items-end">
                                            <div className="shrink-0 w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                                                <Bot className="w-4 h-4" />
                                            </div>
                                            <div data-ui className="bg-card border border-border rounded-2xl rounded-bl-sm px-3.5 py-2 text-xs text-muted-foreground flex items-center gap-1.5">
                                                <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                                                <span>AI đang tìm kiếm thông tin...</span>
                                            </div>
                                        </div>
                                    )}

                                    <div ref={aiMessagesEndRef} />
                                </div>

                                {/* Quick AI Prompts */}
                                {aiMessages.length < 4 && (
                                    <div data-ui className="px-3 py-2 border-t border-border/50 bg-card/60 flex flex-wrap gap-1.5">
                                        {AI_QUICK_PROMPTS.map((prompt, idx) => (
                                            <button
                                                key={idx}
                                                type="button"
                                                onClick={() => handleSendAi(prompt)}
                                                className="text-xs bg-muted hover:bg-primary-soft text-foreground px-2.5 py-1 rounded-md transition-colors cursor-pointer border-0 text-left"
                                            >
                                                {prompt}
                                            </button>
                                        ))}
                                    </div>
                                )}

                                {/* AI Input Form */}
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        handleSendAi();
                                    }}
                                    data-ui="ai-input-form"
                                    className="p-2.5 bg-card border-t border-border shrink-0" /* taste-skill-ignore */
                                >
                                    <div className="flex items-center gap-2 rounded-lg bg-muted pl-3 pr-1 py-1">
                                        <input
                                            type="text"
                                            value={aiInput}
                                            onChange={(e) => setAiInput(e.target.value)}
                                            placeholder="Hỏi AI về phòng trọ, giá cả, khu vực..."
                                            className="flex-1 min-w-0 bg-transparent text-foreground placeholder:text-muted-foreground text-xs sm:text-sm py-1 focus:outline-none"
                                            disabled={aiLoading}
                                        />
                                        <button
                                            type="submit"
                                            disabled={aiLoading || !aiInput.trim()}
                                            aria-label="Gửi câu hỏi"
                                            className="w-7 h-7 rounded-md bg-primary text-primary-foreground flex items-center justify-center hover:bg-primary-hover disabled:opacity-40 transition-colors cursor-pointer border-0"
                                        >
                                            {aiLoading ? (
                                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                            ) : (
                                                <Send className="w-3.5 h-3.5" />
                                            )}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        ) : (
                            /* ── Peer Conversations Mode ──────────────────── */
                            <div className="flex-1 flex flex-col min-h-0">
                                {!selectedPeerId ? (
                                    /* Conversation List */
                                    <div className="flex-1 overflow-y-auto p-1.5">
                                        {loadingConvs ? (
                                            <div className="p-6 flex justify-center">
                                                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                                            </div>
                                        ) : conversations.length === 0 ? (
                                            <div className="py-12 px-4 text-center text-muted-foreground text-xs">
                                                Chưa có hội thoại nào.
                                            </div>
                                        ) : (
                                            <ul className="list-none p-0 m-0 space-y-1">
                                                {conversations.map((c) => {
                                                    const online = onlineUsers.has(c.peer.id);
                                                    return (
                                                        <li key={c.peer.id}>
                                                            <button
                                                                type="button"
                                                                onClick={() => setSelectedPeerId(c.peer.id)}
                                                                className="w-full flex items-center gap-2.5 p-2 rounded-lg text-left hover:bg-muted transition-colors cursor-pointer border-0 bg-transparent"
                                                            >
                                                                <div className="relative shrink-0">
                                                                    <ImageWithFallback
                                                                        src={c.peer.avatarUrl || AVATAR_PLACEHOLDER}
                                                                        alt=""
                                                                        className="w-9 h-9 rounded-full object-cover"
                                                                    />
                                                                    {online && (
                                                                        <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-emerald-600 ring-2 ring-card" />
                                                                    )}
                                                                </div>
                                                                <div className="min-w-0 flex-1">
                                                                    <div className="flex items-center justify-between gap-1 mb-0.5">
                                                                        <span className={`truncate text-xs ${c.unreadCount > 0 ? 'font-semibold text-foreground' : 'font-medium text-foreground'}`}>
                                                                            {c.peer.fullName}
                                                                        </span>
                                                                        <span className="text-[10px] text-muted-foreground shrink-0 tabular-nums">
                                                                            {formatTime(c.lastMessage.created_at)}
                                                                        </span>
                                                                    </div>
                                                                    <p className={`text-xs truncate m-0 ${c.unreadCount > 0 ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
                                                                        {c.lastMessage.isFromMe ? 'Bạn: ' : ''}{c.lastMessage.content}
                                                                    </p>
                                                                </div>
                                                                {c.unreadCount > 0 && (
                                                                    <span className="min-w-[16px] h-4 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center px-1 tabular-nums shrink-0">
                                                                        {c.unreadCount > 9 ? '9+' : c.unreadCount}
                                                                    </span>
                                                                )}
                                                            </button>
                                                        </li>
                                                    );
                                                })}
                                            </ul>
                                        )}
                                    </div>
                                ) : (
                                    /* Active Peer Thread */
                                    <div className="flex-1 flex flex-col min-h-0">
                                        <header data-ui className="flex items-center gap-2 px-3 py-2 border-b border-border bg-card shrink-0">
                                            <button
                                                type="button"
                                                onClick={() => setSelectedPeerId(null)}
                                                className="w-7 h-7 inline-flex items-center justify-center rounded-md hover:bg-muted text-muted-foreground cursor-pointer border-0 bg-transparent"
                                                aria-label="Quay lại"
                                            >
                                                <ArrowLeft className="w-4 h-4" />
                                            </button>
                                            {peer && (
                                                <>
                                                    <div className="relative shrink-0">
                                                        <ImageWithFallback
                                                            src={peer.avatarUrl || AVATAR_PLACEHOLDER}
                                                            alt={peer.fullName}
                                                            className="w-7 h-7 rounded-full object-cover"
                                                        />
                                                        {onlineUsers.has(peer.id) && (
                                                            <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-emerald-600 ring-2 ring-card" />
                                                        )}
                                                    </div>
                                                    <div className="min-w-0 flex-1">
                                                        <p className="font-semibold text-foreground truncate text-xs m-0 leading-tight">
                                                            {peer.fullName}
                                                        </p>
                                                        {onlineUsers.has(peer.id) && (
                                                            <p className="text-[10px] text-emerald-700 m-0 leading-tight">Đang hoạt động</p>
                                                        )}
                                                    </div>
                                                </>
                                            )}
                                        </header>

                                        {/* Thread Messages */}
                                        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
                                            {hasMore && (
                                                <div className="flex justify-center mb-2">
                                                    <button
                                                        type="button"
                                                        onClick={loadMoreMessages}
                                                        disabled={loadingMore}
                                                        className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-muted text-[11px] text-muted-foreground hover:text-foreground cursor-pointer border-0"
                                                    >
                                                        {loadingMore ? <Loader2 className="w-3 h-3 animate-spin" /> : <ChevronUp className="w-3 h-3" />}
                                                        <span>Tin nhắn cũ</span>
                                                    </button>
                                                </div>
                                            )}
                                            {loadingThread ? (
                                                <div className="flex justify-center py-8">
                                                    <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                                                </div>
                                            ) : (
                                                messages.map((m, i) => (
                                                    <div key={m.id} className={i > 0 ? 'mt-1' : ''}>
                                                        <Bubble
                                                            message={m}
                                                            isFromMe={m.isFromMe}
                                                            peerAvatar={peer?.avatarUrl || null}
                                                            showAvatar={showAvatarFor(i)}
                                                        />
                                                    </div>
                                                ))
                                            )}
                                            {peerTyping && peer && (
                                                <div className="mt-1">
                                                    <TypingBubble avatarUrl={peer.avatarUrl} />
                                                </div>
                                            )}
                                            <div ref={messagesEndRef} />
                                        </div>

                                        {/* Peer Input */}
                                        <form data-ui onSubmit={handleSend} className="p-2 border-t border-border bg-card shrink-0">
                                            <div className="flex items-center gap-1.5 rounded-lg bg-muted pl-3 pr-1 py-1">
                                                <input
                                                    type="text"
                                                    value={input}
                                                    onChange={(e) => handleInputChange(e.target.value)}
                                                    onKeyDown={(e) => {
                                                        if (e.key === 'Enter' && !e.shiftKey) {
                                                            e.preventDefault();
                                                            handleSend(e as unknown as React.FormEvent);
                                                        }
                                                    }}
                                                    placeholder="Nhập tin nhắn..."
                                                    className="flex-1 min-w-0 bg-transparent text-foreground placeholder:text-muted-foreground text-xs sm:text-sm py-1 focus:outline-none"
                                                    maxLength={5000}
                                                    disabled={sending}
                                                />
                                                <button
                                                    type="submit"
                                                    disabled={sending || !input.trim()}
                                                    aria-label="Gửi"
                                                    className="w-7 h-7 rounded-md bg-primary text-primary-foreground flex items-center justify-center hover:bg-primary-hover disabled:opacity-40 shrink-0 transition-colors cursor-pointer border-0"
                                                >
                                                    {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                                                </button>
                                            </div>
                                        </form>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </>
    );
}
