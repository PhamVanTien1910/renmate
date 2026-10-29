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
    Check, CheckCheck, ChevronUp,
    Search, MessageSquare, X,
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
            <div className="bg-card border border-border text-foreground rounded-2xl rounded-bl-sm px-4 py-2.5 flex items-center gap-1.5" aria-label="typing">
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
                            : 'bg-card border border-border text-foreground rounded-2xl rounded-bl-sm'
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

/**
 * Messaging inbox. `embedded` renders it inside the landlord portal (no public header,
 * fills the portal's content area, stays under /rental-management/messages).
 */
export function ChatPage({ embedded = false }: { embedded?: boolean } = {}) {
    const { userId: paramUserId } = useParams<{ userId?: string }>();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const bookingFromQuery = searchParams.get('booking');
    const { t } = useTranslation();
    const { accessToken } = useAuth();
    const basePath = embedded ? '/rental-management/messages' : '/chat';
    const [filter, setFilter] = useState<'all' | 'unread'>('all');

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
                navigate(`${basePath}/${r.data.landlordId}`, { replace: true });
            })
            .catch(() => { /* stay on /chat; user can pick conversation */ });
        return () => { cancelled = true; };
    }, [bookingFromQuery, paramUserId, navigate, basePath]);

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
                navigate(`${basePath}/${selectedPeerId}`, { replace: true });
            }
        } else {
            setMessages([]);
            setPeer(null);
            if (paramUserId) navigate(basePath, { replace: true });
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
        return conversations.filter((c) => {
            if (filter === 'unread' && c.unreadCount === 0) return false;
            if (!q) return true;
            const name = (c.peer.fullName || '').toLowerCase();
            const last = (c.lastMessage?.content || '').toLowerCase();
            return name.includes(q) || last.includes(q);
        });
    }, [conversations, searchQuery, filter]);


    const inbox = (
        <div
            data-ui
            className={`flex flex-col md:flex-row overflow-hidden rounded-lg border border-border bg-card ${
                embedded ? 'h-[calc(100dvh-8rem)] min-h-[480px]' : 'flex-1 min-h-[620px] max-h-[calc(100dvh-5.5rem)]'
            }`}
        >
            {/* Conversation list */}
            <aside className={`${selectedPeerId ? 'hidden md:flex' : 'flex'} w-full md:w-80 shrink-0 flex-col border-b border-border bg-card md:border-b-0 md:border-r`}>
                <div className="border-b border-border p-4">
                    <div className="flex items-center justify-between gap-2">
                        <h1 className="m-0 text-lg font-semibold text-foreground">{t('chat.title')}</h1>
                        <span className={`inline-flex items-center gap-1.5 text-xs ${socketConnected ? 'text-emerald-700' : 'text-muted-foreground'}`}>
                            <span className={`h-2 w-2 rounded-full ${socketConnected ? 'bg-emerald-600' : 'bg-zinc-400'}`} />
                            {socketConnected ? t('chat.online') : t('chat.connecting')}
                        </span>
                    </div>

                    <div className="mt-3 flex items-center rounded-md border border-input bg-card px-2.5 transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/10">
                        <Search className="mr-2 h-4 w-4 shrink-0 text-muted-foreground" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Tìm người hoặc tin nhắn..."
                            className="h-8 w-full border-0 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery('')}
                                className="cursor-pointer rounded p-0.5 text-muted-foreground hover:text-foreground"
                                aria-label="Xóa tìm kiếm"
                            >
                                <X className="h-3.5 w-3.5" />
                            </button>
                        )}
                    </div>

                    <div className="mt-3 inline-flex rounded-md bg-muted p-0.5 text-sm" role="group" aria-label="Lọc hội thoại">
                        {([['all', 'Tất cả'], ['unread', 'Chưa đọc']] as const).map(([value, label]) => (
                            <button
                                key={value}
                                type="button"
                                aria-pressed={filter === value}
                                onClick={() => setFilter(value)}
                                className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded px-3 transition-colors ${
                                    filter === value ? 'bg-card font-medium text-foreground' : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                {label}
                                {value === 'unread' && totalUnread > 0 && (
                                    <span className="min-w-4 rounded-full bg-primary px-1 text-center text-[11px] font-semibold leading-4 tabular-nums text-primary-foreground">
                                        {totalUnread > 99 ? '99+' : totalUnread}
                                    </span>
                                )}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto p-2">
                    {loadingConvs ? (
                        <div className="flex justify-center p-8">
                            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                        </div>
                    ) : filteredConversations.length === 0 ? (
                        <div className="px-4 py-12 text-center text-sm leading-relaxed text-muted-foreground">
                            {searchQuery
                                ? 'Không tìm thấy cuộc trò chuyện phù hợp.'
                                : filter === 'unread'
                                    ? 'Bạn đã đọc hết tin nhắn.'
                                    : embedded
                                        ? 'Chưa có tin nhắn nào. Khi người thuê nhắn hỏi về phòng của bạn, cuộc trò chuyện sẽ hiện ở đây.'
                                        : t('chat.noConversations')}
                        </div>
                    ) : (
                        <ul className="m-0 list-none space-y-0.5 p-0">
                            {filteredConversations.map((c) => {
                                const isActive = selectedPeerId === c.peer.id;
                                const online = onlineUsers.has(c.peer.id);
                                const unread = c.unreadCount > 0;
                                return (
                                    <li key={c.peer.id}>
                                        <button
                                            type="button"
                                            onClick={() => setSelectedPeerId(c.peer.id)}
                                            aria-current={isActive ? 'true' : undefined}
                                            className={`flex w-full cursor-pointer items-center gap-3 rounded-lg border-0 p-2.5 text-left transition-colors ${
                                                isActive ? 'bg-primary-soft' : 'bg-transparent hover:bg-muted'
                                            }`}
                                        >
                                            <div className="relative shrink-0">
                                                <ImageWithFallback
                                                    src={c.peer.avatarUrl || AVATAR_PLACEHOLDER}
                                                    alt=""
                                                    className="h-10 w-10 rounded-full object-cover"
                                                />
                                                {online && (
                                                    <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-600 ring-2 ring-card" />
                                                )}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-baseline justify-between gap-2">
                                                    <span className={`truncate text-sm text-foreground ${unread ? 'font-semibold' : 'font-medium'}`}>
                                                        {c.peer.fullName}
                                                    </span>
                                                    <span className={`shrink-0 text-xs tabular-nums ${unread ? 'font-medium text-primary' : 'text-muted-foreground'}`}>
                                                        {formatTime(c.lastMessage.created_at)}
                                                    </span>
                                                </div>
                                                <div className="mt-0.5 flex items-center justify-between gap-2">
                                                    <p className={`m-0 truncate text-sm ${unread ? 'font-medium text-foreground' : 'text-muted-foreground'}`}>
                                                        {c.lastMessage.isFromMe ? t('chat.youPrefix') : ''}{c.lastMessage.content}
                                                    </p>
                                                    {unread && (
                                                        <span className="min-w-5 shrink-0 rounded-full bg-primary px-1.5 text-center text-[11px] font-semibold leading-5 tabular-nums text-primary-foreground">
                                                            {c.unreadCount > 9 ? '9+' : c.unreadCount}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>
            </aside>

            {/* Thread */}
            <main className={`${selectedPeerId ? 'flex' : 'hidden md:flex'} min-h-0 min-w-0 flex-1 flex-col bg-background`}>
                {!selectedPeerId ? (
                    <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-primary-soft text-primary">
                            <MessageSquare className="h-6 w-6 stroke-[1.5]" />
                        </div>
                        <h2 className="mb-1 text-base font-semibold text-foreground">Chọn một cuộc trò chuyện</h2>
                        <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
                            {embedded
                                ? 'Tin nhắn từ người thuê quan tâm đến khu trọ của bạn sẽ hiện ở đây. Trả lời sớm giúp bạn dễ chốt người thuê hơn.'
                                : 'Chọn một liên hệ ở danh sách bên trái để bắt đầu trao đổi về phòng trọ hoặc bạn cùng phòng.'}
                        </p>
                        {!loadingConvs && conversations.length > 0 && (
                            <p className="mt-4 text-sm tabular-nums text-muted-foreground">
                                {conversations.length} cuộc trò chuyện
                                {totalUnread > 0 && <> · <span className="font-medium text-primary">{totalUnread} chưa đọc</span></>}
                            </p>
                        )}
                    </div>
                ) : (
                    <>
                        <header className="flex h-16 shrink-0 items-center gap-3 border-b border-border bg-card px-4">
                            <button
                                type="button"
                                onClick={() => setSelectedPeerId(null)}
                                className="-ml-1 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-primary hover:bg-muted md:hidden"
                                aria-label="Quay lại danh sách"
                            >
                                <ArrowLeft className="h-4 w-4" />
                            </button>
                            {peer && (
                                <>
                                    <div className="relative shrink-0">
                                        <ImageWithFallback
                                            src={peer.avatarUrl || AVATAR_PLACEHOLDER}
                                            alt=""
                                            className="h-10 w-10 rounded-full object-cover"
                                        />
                                        {onlineUsers.has(peer.id) && (
                                            <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-600 ring-2 ring-card" />
                                        )}
                                    </div>
                                    <div className="min-w-0">
                                        <p className="m-0 truncate text-sm font-semibold leading-tight text-foreground">{peer.fullName}</p>
                                        <p className="m-0 mt-0.5 text-xs text-muted-foreground">
                                            {onlineUsers.has(peer.id) ? (
                                                <span className="font-medium text-emerald-700">{t('chat.active').replace('● ', '')}</span>
                                            ) : (
                                                t('chat.inactive')
                                            )}
                                        </p>
                                    </div>
                                </>
                            )}
                        </header>

                        {error && (
                            <div className="mx-4 mt-3 rounded-md bg-red-50 p-3 text-sm text-red-800">{error}</div>
                        )}

                        <div className="flex-1 space-y-1 overflow-y-auto px-4 py-4">
                            {hasMore && (
                                <div className="mb-3 flex justify-center">
                                    <button
                                        type="button"
                                        onClick={loadMoreMessages}
                                        disabled={loadingMore}
                                        className="flex h-7 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card px-3 text-xs font-medium text-primary transition-colors hover:bg-primary-soft"
                                    >
                                        {loadingMore ? <Loader2 className="h-3 w-3 animate-spin" /> : <ChevronUp className="h-3 w-3" />}
                                        <span>{t('chat.loadOlderMessages')}</span>
                                    </button>
                                </div>
                            )}

                            {loadingThread ? (
                                <div className="flex justify-center py-16">
                                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                                </div>
                            ) : messages.length === 0 ? (
                                <p className="py-16 text-center text-sm text-muted-foreground">
                                    Chưa có tin nhắn. Hãy gửi lời chào đầu tiên.
                                </p>
                            ) : (
                                messages.map((m, i) => {
                                    const prev = messages[i - 1];
                                    const isDifferentDay = !prev || !isSameDay(prev.created_at, m.created_at);
                                    const isNewGroup = !prev || prev.isFromMe !== m.isFromMe;

                                    return (
                                        <div key={m.id} className="flex flex-col">
                                            {isDifferentDay && (
                                                <div className="my-3 flex justify-center">
                                                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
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

                        <form onSubmit={handleSend} className="shrink-0 border-t border-border bg-card p-3">
                            {!embedded && messages.length < 3 && (
                                <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
                                    <span className="mr-1 text-xs text-muted-foreground">Gợi ý:</span>
                                    {QUICK_RENTAL_PROMPTS.map((prompt) => (
                                        <button
                                            key={prompt}
                                            type="button"
                                            onClick={() => handleQuickPromptClick(prompt)}
                                            className="cursor-pointer rounded-full border border-input bg-card px-3 py-1 text-left text-xs text-foreground transition-colors hover:border-primary hover:bg-primary-soft"
                                        >
                                            {prompt}
                                        </button>
                                    ))}
                                </div>
                            )}
                            <div className="flex items-end gap-2 rounded-lg border border-input bg-card p-1.5 pl-3 transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/10">
                                <textarea
                                    value={input}
                                    onChange={(e) => handleInputChange(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' && !e.shiftKey) {
                                            e.preventDefault();
                                            handleSend();
                                        }
                                    }}
                                    placeholder="Nhập tin nhắn..."
                                    className="max-h-32 min-w-0 flex-1 resize-none overflow-y-auto bg-transparent py-1.5 text-sm leading-relaxed text-foreground outline-none placeholder:text-muted-foreground"
                                    rows={1}
                                    maxLength={5000}
                                    disabled={sending}
                                    style={{ height: 'auto' }}
                                    onInput={(e) => {
                                        const el = e.currentTarget;
                                        el.style.height = 'auto';
                                        el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
                                    }}
                                />
                                <button
                                    type="submit"
                                    disabled={sending || !input.trim()}
                                    className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-md border-0 bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-40"
                                    aria-label="Gửi tin nhắn"
                                >
                                    {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                                    <span className="hidden sm:inline">Gửi</span>
                                </button>
                            </div>
                            <div className="mt-1.5 flex items-center justify-between px-1 text-xs text-muted-foreground">
                                <span className="hidden sm:inline">Enter để gửi · Shift + Enter để xuống dòng</span>
                                <span className="ml-auto tabular-nums">{input.length > 0 ? `${input.length}/5000` : ''}</span>
                            </div>
                        </form>
                    </>
                )}
            </main>
        </div>
    );

    if (embedded) {
        return <section className="w-full">{inbox}</section>;
    }

    return (
        <div className="flex min-h-dvh flex-col bg-background">
            <Header onLogin={() => navigate('/login')} onRegister={() => navigate('/register')} />
            <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-2 py-2 sm:px-4 sm:py-4">{inbox}</div>
        </div>
    );
}
