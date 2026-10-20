import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Header } from '@/app/features/home/components';
import { ImageWithFallback } from '@/app/components/ImageWithFallback';
import {
    getConversationsRequest,
    getThreadRequest,
    sendMessageRequest,
    getLandlordPeerForRentalPeriodRequest,
    type ConversationItem,
    type ChatMessage,
} from '@/lib/api';
import { useAuth } from '@/app/context/useAuth';
import { getChatSocket } from '@/lib/socket';
import {
    ArrowLeft, Send, Loader2,
    Check, CheckCheck, Circle, ChevronUp,
    Search, MessageSquare, Sparkles, X,
} from 'lucide-react';

const AVATAR_PLACEHOLDER = '/avatar-facebook-mac-dinh.jpg';
const TYPING_CLEAR_MS = 3000;

const QUICK_RENTAL_PROMPTS = [
    'Phòng này hiện còn trống không bạn?',
    'Chi phí điện nước và phí dịch vụ tính thế nào ạ?',
    'Mình có thể hẹn qua xem phòng vào cuối tuần được không?',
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

function formatDateDivider(iso: string): string {
    try {
        const d = new Date(iso);
        const now = new Date();
        if (d.toDateString() === now.toDateString()) return 'Hôm nay';
        const yesterday = new Date(now);
        yesterday.setDate(yesterday.getDate() - 1);
        if (d.toDateString() === yesterday.toDateString()) return 'Hôm qua';
        return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
    } catch { return ''; }
}

function isSameDay(iso1?: string, iso2?: string): boolean {
    if (!iso1 || !iso2) return false;
    try {
        return new Date(iso1).toDateString() === new Date(iso2).toDateString();
    } catch { return false; }
}

function StatusTick({ status, isFromMe }: { status: string; isFromMe: boolean }) {
    if (!isFromMe) return null;
    if (status === 'READ') return <CheckCheck className="w-3.5 h-3.5 text-primary" />;
    if (status === 'DELIVERED') return <CheckCheck className="w-3.5 h-3.5 text-muted-foreground" />;
    return <Check className="w-3.5 h-3.5 text-muted-foreground" />;
}

function TypingBubble({ avatarUrl }: { avatarUrl: string | null }) {
    return (
        <div className="flex gap-2 items-end max-w-[75%]">
            <div className="shrink-0 w-8 h-8 rounded-full overflow-hidden bg-muted">
                <ImageWithFallback src={avatarUrl || AVATAR_PLACEHOLDER} alt="" className="w-full h-full object-cover" />
            </div>
            <div className="bg-muted text-foreground rounded-2xl rounded-bl-sm px-4 py-2.5 flex items-center gap-1.5" aria-label="typing">
                <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground opacity-90" />
                <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground opacity-60" />
                <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground opacity-40" />
            </div>
        </div>
    );
}

function Bubble({
    message,
    isFromMe,
    peerAvatar,
    showAvatar,
}: {
    message: ChatMessage;
    isFromMe: boolean;
    peerAvatar: string | null;
    showAvatar: boolean;
}) {
    return (
        <div className={`flex gap-2 w-full ${isFromMe ? 'flex-row-reverse' : 'flex-row'} items-end max-w-[85%] sm:max-w-[75%] ${isFromMe ? 'ml-auto' : ''}`}>
            {!isFromMe && (
                <div className="shrink-0 w-8 h-8 rounded-full overflow-hidden bg-muted">
                    {showAvatar ? (
                        <ImageWithFallback src={peerAvatar || AVATAR_PLACEHOLDER} alt="" className="w-full h-full object-cover" />
                    ) : (
                        <div className="w-full h-full" />
                    )}
                </div>
            )}
            <div className={`flex flex-col min-w-0 ${isFromMe ? 'items-end' : 'items-start'}`}>
                <div
                    className={`relative px-3.5 py-2 text-sm leading-relaxed ${
                        isFromMe
                            ? 'bg-primary text-primary-foreground rounded-2xl rounded-br-sm'
                            : 'bg-muted text-foreground rounded-2xl rounded-bl-sm'
                    }`}
                >
                    <p className="whitespace-pre-wrap break-words">{message.content}</p>
                </div>
                <div className={`flex items-center gap-1 mt-1 px-1 text-[11px] text-muted-foreground ${isFromMe ? 'flex-row-reverse' : ''}`}>
                    <span>{formatTime(message.created_at)}</span>
                    <StatusTick status={message.status || 'SENT'} isFromMe={isFromMe} />
                </div>
            </div>
            {isFromMe && <div className="w-8 shrink-0" />}
        </div>
    );
}

export function ChatPage() {
    const { userId: paramUserId } = useParams<{ userId?: string }>();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const bookingFromQuery = searchParams.get('booking');
    const { t } = useTranslation();
    const { accessToken } = useAuth();

    const [conversations, setConversations] = useState<ConversationItem[]>([]);
    const [selectedPeerId, setSelectedPeerId] = useState<string | null>(paramUserId || null);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [peer, setPeer] = useState<{ id: string; fullName: string; avatarUrl: string | null } | null>(null);
    const [input, setInput] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [loadingConvs, setLoadingConvs] = useState(true);
    const [loadingThread, setLoadingThread] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [hasMore, setHasMore] = useState(false);
    const [sending, setSending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());
    const [peerTyping, setPeerTyping] = useState(false);
    const [socketConnected, setSocketConnected] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const typingClearRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const selectedPeerIdRef = useRef<string | null>(null);
    selectedPeerIdRef.current = selectedPeerId;

    // ── Socket setup ────────────────────────────────────────────────────────
    useEffect(() => {
        if (!accessToken) return;
        const socket = getChatSocket(accessToken);

        socket.on('connect', () => setSocketConnected(true));
        socket.on('disconnect', () => setSocketConnected(false));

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
                    if (idx === -1) {
                        loadConversationsRef.current();
                        return prev;
                    }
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
                setConversations((prev) => prev.map((c) =>
                    c.peer.id === msg.senderId
                        ? { ...c, lastMessage: { id: msg.id, content: msg.content, created_at: msg.created_at, isFromMe: false }, unreadCount: 0 }
                        : c
                ));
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
            socket.off('connect');
            socket.off('disconnect');
            socket.off('online_users');
            socket.off('presence');
            socket.off('new_message');
            socket.off('new_message_sent');
            socket.off('messages_read');
            socket.off('typing');
            socket.off('stop_typing');
        };
    }, [accessToken]);

    // ── Data loading ─────────────────────────────────────────────────────────
    const loadConversations = useCallback(() => {
        setLoadingConvs(true);
        getConversationsRequest()
            .then((r) => setConversations(r.data || []))
            .catch(() => setConversations([]))
            .finally(() => setLoadingConvs(false));
    }, []);
    const loadConversationsRef = useRef(loadConversations);
    loadConversationsRef.current = loadConversations;

    const loadThread = useCallback((peerId: string) => {
        setLoadingThread(true);
        setError(null);
        setHasMore(false);
        getThreadRequest(peerId, { limit: 50 })
            .then((r) => {
                setMessages(r.data.messages || []);
                setPeer(r.data.peer);
                setHasMore(r.data.hasMore || false);
            })
            .catch((e) => {
                setError(e instanceof Error ? e.message : t('chat.loadError'));
                setMessages([]);
                setPeer(null);
            })
            .finally(() => setLoadingThread(false));
    }, [t]);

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

    useEffect(() => { loadConversations(); }, [loadConversations]);

    /** Deep link /chat?booking=<rentalPeriodId> → open thread with landlord */
    useEffect(() => {
        if (!bookingFromQuery || paramUserId) return;
        let cancelled = false;
        getLandlordPeerForRentalPeriodRequest(bookingFromQuery)
            .then((r) => {
                if (cancelled || !r.data?.landlordId) return;
                navigate(`/chat/${r.data.landlordId}`, { replace: true });
            })
            .catch(() => { /* stay on /chat; user can pick conversation */ });
        return () => { cancelled = true; };
    }, [bookingFromQuery, paramUserId, navigate]);

    useEffect(() => {
        if (paramUserId) setSelectedPeerId(paramUserId);
    }, [paramUserId]);

    useEffect(() => {
        if (selectedPeerId) {
            loadThread(selectedPeerId);
            setPeerTyping(false);
            setConversations((prev) => prev.map((c) =>
                c.peer.id === selectedPeerId ? { ...c, unreadCount: 0 } : c
            ));
            if (!paramUserId || paramUserId !== selectedPeerId) {
                navigate(`/chat/${selectedPeerId}`, { replace: true });
            }
        } else {
            setMessages([]);
            setPeer(null);
            if (paramUserId) navigate('/chat', { replace: true });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedPeerId]);

    useEffect(() => {
        if (!loadingThread) {
            messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages.length, loadingThread]);

    // Typing emit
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

    const handleSend = async (e?: React.FormEvent) => {
        e?.preventDefault();
        const text = input.trim();
        if (!text || !selectedPeerId || sending) return;
        setSending(true);
        setInput('');
        if (accessToken) {
            const socket = getChatSocket(accessToken);
            socket.emit('stop_typing', { toUserId: selectedPeerId });
        }
        try {
            const res = await sendMessageRequest(selectedPeerId, text);
            setMessages((prev) => {
                if (prev.some((m) => m.id === res.data.id)) return prev;
                return [...prev, res.data];
            });
            setConversations((prev) => {
                const idx = prev.findIndex((c) => c.peer.id === selectedPeerId);
                const entry = { id: res.data.id, content: res.data.content, created_at: res.data.created_at, isFromMe: true };
                if (idx === -1) { loadConversations(); return prev; }
                const updated = [...prev];
                updated[idx] = { ...updated[idx], lastMessage: entry };
                return updated;
            });
        } catch (err) {
            setError(err instanceof Error ? err.message : t('chat.sendFailed'));
        } finally {
            setSending(false);
        }
    };

    const handleQuickPromptClick = (promptText: string) => {
        setInput(promptText);
    };

    const showAvatarFor = (index: number) => {
        if (index < 0 || index >= messages.length) return false;
        const m = messages[index];
        if (m.isFromMe) return false;
        const next = messages[index + 1];
        return !next || next.isFromMe || next.senderId !== m.senderId;
    };

    const totalUnread = conversations.reduce((s, c) => s + c.unreadCount, 0);

    const filteredConversations = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return conversations;
        return conversations.filter((c) => {
            const name = (c.peer.fullName || '').toLowerCase();
            const last = (c.lastMessage?.content || '').toLowerCase();
            return name.includes(q) || last.includes(q);
        });
    }, [conversations, searchQuery]);

    return (
        <div className="min-h-dvh bg-background flex flex-col">
            <Header onLogin={() => navigate('/login')} onRegister={() => navigate('/register')} />

            <div className="flex-1 flex flex-col max-w-6xl mx-auto w-full px-2 sm:px-4 py-2 sm:py-4">
                <div data-ui className="flex-1 flex flex-col md:flex-row bg-card border border-border rounded-xl overflow-hidden min-h-[620px] max-h-[calc(100dvh-5.5rem)]">
                    {/* Sidebar */}
                    <aside className="w-full md:w-72 lg:w-80 border-b md:border-b-0 md:border-r border-border bg-card shrink-0 flex flex-col">
                        {/* Sidebar Header */}
                        <div data-ui className="p-3.5 border-b border-border">
                            <div className="flex items-center justify-between mb-2.5">
                                <div className="flex items-center gap-2">
                                    <h1 className="text-base font-semibold text-foreground m-0">
                                        {t('chat.title')}
                                    </h1>
                                    {totalUnread > 0 && (
                                        <span className="min-w-5 h-5 rounded-full bg-primary-soft text-foreground text-xs font-semibold tabular-nums flex items-center justify-center px-1.5">
                                            {totalUnread > 99 ? '99+' : totalUnread}
                                        </span>
                                    )}
                                </div>
                                <span className={`flex items-center gap-1.5 text-xs font-medium ${socketConnected ? 'text-emerald-700' : 'text-muted-foreground'}`}>
                                    <Circle className={`w-2 h-2 ${socketConnected ? 'fill-emerald-600 text-emerald-600' : 'fill-muted-foreground'}`} />
                                    <span>{socketConnected ? t('chat.online') : t('chat.connecting')}</span>
                                </span>
                            </div>

                            {/* Conversation Quick Search */}
                            <div className="relative flex items-center bg-muted rounded-md px-2.5 h-8">
                                <Search className="w-3.5 h-3.5 text-muted-foreground shrink-0 mr-2" />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Tìm liên hệ, tin nhắn..."
                                    className="w-full bg-transparent border-0 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
                                />
                                {searchQuery && (
                                    <button
                                        type="button"
                                        onClick={() => setSearchQuery('')}
                                        className="text-muted-foreground hover:text-foreground cursor-pointer p-0.5"
                                        aria-label="Xóa tìm kiếm"
                                    >
                                        <X className="w-3 h-3" />
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Conversation List */}
                        <div className="flex-1 overflow-y-auto p-1.5 min-h-0">
                            {loadingConvs ? (
                                <div className="p-8 flex justify-center">
                                    <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                                </div>
                            ) : filteredConversations.length === 0 ? (
                                <div className="py-12 px-4 text-center text-muted-foreground text-xs leading-relaxed">
                                    {searchQuery ? 'Không tìm thấy cuộc trò chuyện phù hợp.' : t('chat.noConversations')}
                                </div>
                            ) : (
                                <ul className="list-none p-0 m-0 space-y-1">
                                    {filteredConversations.map((c) => {
                                        const isActive = selectedPeerId === c.peer.id;
                                        const online = onlineUsers.has(c.peer.id);
                                        return (
                                            <li key={c.peer.id}>
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedPeerId(c.peer.id)}
                                                    className={`w-full flex items-center gap-3 p-2.5 rounded-lg text-left transition-colors cursor-pointer border-0 ${
                                                        isActive
                                                            ? 'bg-primary-soft text-foreground'
                                                            : 'bg-transparent hover:bg-muted text-muted-foreground'
                                                    }`}
                                                >
                                                    <div className="relative shrink-0">
                                                        <ImageWithFallback
                                                            src={c.peer.avatarUrl || AVATAR_PLACEHOLDER}
                                                            alt={c.peer.fullName}
                                                            className="w-10 h-10 rounded-full object-cover"
                                                        />
                                                        {online && (
                                                            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-600 ring-2 ring-card" />
                                                        )}
                                                        {c.unreadCount > 0 && (
                                                            <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] rounded-full bg-primary text-primary-foreground text-[10px] tabular-nums flex items-center justify-center font-bold px-1">
                                                                {c.unreadCount > 9 ? '9+' : c.unreadCount}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex items-center justify-between gap-1 mb-0.5">
                                                            <span className={`truncate text-sm ${c.unreadCount > 0 ? 'font-semibold text-foreground' : 'font-medium text-foreground'}`}>
                                                                {c.peer.fullName}
                                                            </span>
                                                            <span className="text-[11px] text-muted-foreground shrink-0 tabular-nums">
                                                                {formatTime(c.lastMessage.created_at)}
                                                            </span>
                                                        </div>
                                                        <p className={`text-xs truncate m-0 ${c.unreadCount > 0 ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
                                                            {c.lastMessage.isFromMe ? `${t('chat.youPrefix')}: ` : ''}{c.lastMessage.content}
                                                        </p>
                                                    </div>
                                                </button>
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                        </div>
                    </aside>

                    {/* Thread Area */}
                    <main className="flex-1 flex flex-col min-h-0 bg-background">
                        {!selectedPeerId ? (
                            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
                                <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center mb-3 text-muted-foreground">
                                    <MessageSquare className="w-6 h-6 stroke-[1.5]" />
                                </div>
                                <h2 className="text-base font-semibold text-foreground mb-1">
                                    {t('chat.selectConversation')}
                                </h2>
                                <p className="text-xs text-muted-foreground max-w-sm leading-relaxed">
                                    Chọn một liên hệ từ danh sách bên trái để bắt đầu nhắn tin trao đổi phòng trọ hoặc tìm bạn cùng phòng.
                                </p>
                            </div>
                        ) : (
                            <>
                                {/* Chat Header */}
                                <header data-ui className="h-14 px-4 bg-card border-b border-border flex items-center justify-between shrink-0">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <button
                                            type="button"
                                            onClick={() => setSelectedPeerId(null)}
                                            className="md:hidden w-8 h-8 inline-flex items-center justify-center -ml-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
                                            aria-label="Quay lại danh sách"
                                        >
                                            <ArrowLeft className="w-4 h-4" />
                                        </button>
                                        {peer && (
                                            <>
                                                <div className="relative shrink-0">
                                                    <ImageWithFallback
                                                        src={peer.avatarUrl || AVATAR_PLACEHOLDER}
                                                        alt={peer.fullName}
                                                        className="w-9 h-9 rounded-full object-cover"
                                                    />
                                                    {onlineUsers.has(peer.id) && (
                                                        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-600 ring-2 ring-card" />
                                                    )}
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="font-semibold text-foreground truncate text-sm m-0 leading-tight">
                                                        {peer.fullName}
                                                    </p>
                                                    <p className="text-[11px] text-muted-foreground m-0 mt-0.5">
                                                        {onlineUsers.has(peer.id) ? (
                                                            <span className="text-emerald-700 font-medium">{t('chat.active')}</span>
                                                        ) : (
                                                            t('chat.inactive')
                                                        )}
                                                    </p>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </header>

                                {error && (
                                    <div className="mx-4 mt-3 p-3 bg-red-50 rounded-lg text-red-800 text-xs">
                                        {error}
                                    </div>
                                )}

                                {/* Message Stream */}
                                <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
                                    {/* Load more */}
                                    {hasMore && (
                                        <div className="flex justify-center mb-3">
                                            <button
                                                type="button"
                                                onClick={loadMoreMessages}
                                                disabled={loadingMore}
                                                className="flex items-center gap-1.5 h-7 px-3 rounded-full bg-muted text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer border-0"
                                            >
                                                {loadingMore ? (
                                                    <Loader2 className="w-3 h-3 animate-spin" />
                                                ) : (
                                                    <ChevronUp className="w-3 h-3" />
                                                )}
                                                <span>{t('chat.loadOlderMessages')}</span>
                                            </button>
                                        </div>
                                    )}

                                    {loadingThread ? (
                                        <div className="flex justify-center py-16">
                                            <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                                        </div>
                                    ) : (
                                        messages.map((m, i) => {
                                            const prev = messages[i - 1];
                                            const isDifferentDay = !prev || !isSameDay(prev.created_at, m.created_at);
                                            const isNewGroup = !prev || prev.isFromMe !== m.isFromMe;

                                            return (
                                                <div key={m.id} className="flex flex-col">
                                                    {isDifferentDay && (
                                                        <div className="flex justify-center my-3">
                                                            <span className="text-[11px] font-medium text-muted-foreground bg-muted/70 px-2.5 py-0.5 rounded-full">
                                                                {formatDateDivider(m.created_at)}
                                                            </span>
                                                        </div>
                                                    )}
                                                    <div className={isNewGroup ? 'mt-2.5' : 'mt-0.5'}>
                                                        <Bubble
                                                            message={m}
                                                            isFromMe={m.isFromMe}
                                                            peerAvatar={peer?.avatarUrl || null}
                                                            showAvatar={showAvatarFor(i)}
                                                        />
                                                    </div>
                                                </div>
                                            );
                                        })
                                    )}

                                    {peerTyping && peer && (
                                        <div className="mt-2">
                                            <TypingBubble avatarUrl={peer.avatarUrl} />
                                        </div>
                                    )}
                                    <div ref={messagesEndRef} />
                                </div>

                                {/* Quick Rental Prompts */}
                                {messages.length < 3 && (
                                    <div data-ui className="px-4 py-2 flex flex-wrap gap-1.5 border-t border-border/50 bg-card/60">
                                        <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground mr-1">
                                            <Sparkles className="w-3 h-3 text-primary" />
                                            <span>Gợi ý:</span>
                                        </span>
                                        {QUICK_RENTAL_PROMPTS.map((prompt, idx) => (
                                            <button
                                                key={idx}
                                                type="button"
                                                onClick={() => handleQuickPromptClick(prompt)}
                                                className="text-xs bg-muted hover:bg-primary-soft text-foreground px-2.5 py-1 rounded-md transition-colors cursor-pointer border-0 text-left"
                                            >
                                                {prompt}
                                            </button>
                                        ))}
                                    </div>
                                )}

                                {/* Input Dock */}
                                <form data-ui onSubmit={handleSend} className="p-3 sm:p-3.5 bg-card border-t border-border shrink-0">
                                    <div className="flex items-end gap-2 rounded-xl bg-muted p-1.5 pl-3 transition-colors">
                                        <textarea
                                            value={input}
                                            onChange={(e) => handleInputChange(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter' && !e.shiftKey) {
                                                    e.preventDefault();
                                                    handleSend();
                                                }
                                            }}
                                            placeholder={t('chat.inputPlaceholder')}
                                            className="flex-1 min-w-0 bg-transparent text-foreground placeholder:text-muted-foreground text-sm py-1.5 focus:outline-none resize-none max-h-32 overflow-y-auto leading-relaxed"
                                            rows={1}
                                            maxLength={5000}
                                            disabled={sending}
                                            style={{ height: 'auto' }}
                                            onInput={(e) => {
                                                const t = e.currentTarget;
                                                t.style.height = 'auto';
                                                t.style.height = `${Math.min(t.scrollHeight, 128)}px`;
                                            }}
                                        />
                                        <button
                                            type="submit"
                                            disabled={sending || !input.trim()}
                                            className="shrink-0 w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center hover:bg-primary-hover active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer border-0"
                                            aria-label="Gửi tin nhắn"
                                        >
                                            {sending ? (
                                                <Loader2 className="w-4 h-4 animate-spin" />
                                            ) : (
                                                <Send className="w-4 h-4" />
                                            )}
                                        </button>
                                    </div>
                                    <div className="flex items-center justify-between text-[11px] text-muted-foreground mt-1.5 px-1">
                                        <span className="hidden sm:inline">Nhấn Enter để gửi · Shift + Enter để xuống dòng</span>
                                        <span className="ml-auto tabular-nums">
                                            {input.length > 0 ? `${input.length}/5000` : ''}
                                        </span>
                                    </div>
                                </form>
                            </>
                        )}
                    </main>
                </div>
            </div>
        </div>
    );
}
