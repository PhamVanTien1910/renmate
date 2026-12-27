import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useChatBox } from '@/app/context/useChatBox';
import { useAuth } from '@/app/context/useAuth';
import { useChatRealtime } from '@/app/context/useChatRealtime';
import { ImageWithFallback } from '@/app/components/ImageWithFallback';
import {
    getThreadRequest,
    sendMessageRequest,
    sendAiChatRequest,
    type ChatMessage,
} from '@/lib/api';
import { emitStopTyping, emitTyping } from '@/lib/socket';
import { parseApiDate } from '@/lib/date';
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

function formatTime(iso: string, lang: string) {
    try {
        const d = parseApiDate(iso);
        if (Number.isNaN(d.getTime())) return '';
        const now = new Date();
        const locale = lang === 'en' ? 'en-US' : 'vi-VN';
        const isToday = d.toDateString() === now.toDateString();
        if (isToday) return d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
        return d.toLocaleDateString(locale, { day: '2-digit', month: '2-digit' });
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
    const { i18n } = useTranslation();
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
                    <span className="text-xs text-muted-foreground">{formatTime(message.created_at, i18n.language)}</span>
                    <StatusTick status={message.status || 'SENT'} isFromMe={isFromMe} />
                </div>
            </div>
            {isFromMe && <div className="w-6 shrink-0" />}
        </div>
    );
}

export function FloatingChatBox() {
    const { t, i18n } = useTranslation();
    const { user, accessToken } = useAuth();
    const chatBox = useChatBox();
    const {
        onlineUsers,
        conversations,
        loadingConvs,
        totalUnread,
        refreshConversations,
        markConversationRead,
        upsertSentConversation,
        subscribeChatEvents,
    } = useChatRealtime();

    const [activeTab, setActiveTab] = useState<'ai' | 'messages'>('ai');

    const aiQuickPrompts = useMemo(
        () => [
            t('ten.chat.aiPrompt1'),
            t('ten.chat.aiPrompt2'),
            t('ten.chat.aiPrompt3'),
            t('ten.chat.aiPrompt4'),
        ],
        [t]
    );

    const locale = i18n.language === 'en' ? 'en-US' : 'vi-VN';

    // ── AI Chat State ────────────────────────────────────────────────────────
    const [aiMessages, setAiMessages] = useState<AiMessage[]>(() => [
        {
            id: 'welcome',
            role: 'assistant',
            content: t('ten.chat.aiWelcome'),
            timestamp: new Date().toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }),
        },
    ]);
    const [aiInput, setAiInput] = useState('');
    const [aiLoading, setAiLoading] = useState(false);
    const aiMessagesEndRef = useRef<HTMLDivElement>(null);

    // ── Peer Chat State ──────────────────────────────────────────────────────
    const [selectedPeerId, setSelectedPeerId] = useState<string | null>(null);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [peer, setPeer] = useState<{ id: string; fullName: string; avatarUrl: string | null } | null>(null);
    const [input, setInput] = useState('');
    const [loadingThread, setLoadingThread] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [hasMore, setHasMore] = useState(false);
    const [sending, setSending] = useState(false);
    const [peerTyping, setPeerTyping] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const typingClearRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const selectedPeerIdRef = useRef<string | null>(null);
    selectedPeerIdRef.current = selectedPeerId;
    const isThreadVisibleRef = useRef(false);
    isThreadVisibleRef.current = Boolean(chatBox?.isOpen && activeTab === 'messages' && selectedPeerId);

    // ── Data ────────────────────────────────────────────────────────────────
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

    const loadThreadRef = useRef(loadThread);
    loadThreadRef.current = loadThread;

    // ── Realtime subscription ───────────────────────────────────────────────
    useEffect(() => {
        return subscribeChatEvents({
            onReceiveMessage: (msg) => {
                if (!isThreadVisibleRef.current || msg.senderId !== selectedPeerIdRef.current) {
                    return false;
                }
                setMessages((prev) => {
                    if (prev.some((m) => m.id === msg.id)) return prev;
                    return [...prev, msg];
                });
                setPeerTyping(false);
                return true;
            },
            onMessageSent: (msg) => {
                if (msg.receiverId !== selectedPeerIdRef.current) return;
                setMessages((prev) => {
                    if (prev.some((m) => m.id === msg.id)) return prev;
                    return [...prev, msg];
                });
            },
            onMessagesRead: (byUserId) => {
                if (byUserId === selectedPeerIdRef.current) {
                    setMessages((prev) =>
                        prev.map((m) => (m.isFromMe && m.status !== 'READ' ? { ...m, status: 'READ' } : m))
                    );
                }
            },
            onUserTyping: (fromUserId) => {
                if (fromUserId !== selectedPeerIdRef.current) return;
                setPeerTyping(true);
                if (typingClearRef.current) clearTimeout(typingClearRef.current);
                typingClearRef.current = setTimeout(() => setPeerTyping(false), TYPING_CLEAR_MS);
            },
            onUserStoppedTyping: (fromUserId) => {
                if (fromUserId === selectedPeerIdRef.current) setPeerTyping(false);
            },
            onReconnected: () => {
                if (selectedPeerIdRef.current) {
                    loadThreadRef.current(selectedPeerIdRef.current);
                }
            },
        });
    }, [subscribeChatEvents]);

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
            refreshConversations();
        }
    }, [chatBox?.isOpen, activeTab, refreshConversations]);

    useEffect(() => {
        if (!chatBox?.openWithUserId) return;
        setSelectedPeerId(chatBox.openWithUserId);
        setActiveTab('messages');
    }, [chatBox?.openWithUserId]);

    useEffect(() => {
        if (selectedPeerId) {
            loadThread(selectedPeerId);
            setPeerTyping(false);
            markConversationRead(selectedPeerId);
        } else {
            setMessages([]);
            setPeer(null);
        }
    }, [selectedPeerId, loadThread, markConversationRead]);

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
        emitTyping(selectedPeerId);
        if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
        typingTimerRef.current = setTimeout(() => {
            emitStopTyping(selectedPeerId);
        }, 1500);
    }, [selectedPeerId, accessToken]);

    const handleSend = (e: React.FormEvent) => {
        e.preventDefault();
        const text = input.trim();
        if (!text || !selectedPeerId || sending) return;
        setSending(true);
        setInput('');
        if (accessToken) emitStopTyping(selectedPeerId);
        sendMessageRequest(selectedPeerId, text)
            .then((res) => {
                setMessages((prev) => {
                    if (prev.some((m) => m.id === res.data.id)) return prev;
                    return [...prev, res.data];
                });
                upsertSentConversation(selectedPeerId, {
                    id: res.data.id,
                    content: res.data.content,
                    created_at: res.data.created_at,
                    isFromMe: true,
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
            timestamp: new Date().toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }),
        };

        setAiMessages((prev) => [...prev, newMsg]);
        setAiInput('');
        setAiLoading(true);

        try {
            // Prepare conversation history (excluding welcome and error messages, up to 6 recent turns)
            const historyPayload = aiMessages
                .filter((m) => m.id !== 'welcome' && !m.id.startsWith('ai-err'))
                .slice(-6)
                .map((m) => ({ role: m.role, content: m.content }));

            const res = await sendAiChatRequest({
                message: query,
                history: historyPayload,
            });

            const recommendedRooms: AiRecommendedRoom[] = (res.recommended_rooms || []).map((r) => ({
                id: r.id,
                title: r.title,
                price: r.price,
                location: [r.district, r.city].filter(Boolean).join(', ') || r.address || '',
                image: r.image_url || '',
                sizeM2: r.size_m2,
            }));

            const aiMsg: AiMessage = {
                id: `ai-${Date.now()}`,
                role: 'assistant',
                content: res.reply,
                timestamp: new Date().toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }),
                rooms: recommendedRooms.length > 0 ? recommendedRooms : undefined,
            };

            setAiMessages((prev) => [...prev, aiMsg]);
        } catch (err: any) {
            setAiMessages((prev) => [
                ...prev,
                {
                    id: `ai-err-${Date.now()}`,
                    role: 'assistant',
                    content: `⚠️ ${err?.message || t('ten.chat.aiErrorFallback')}`,
                    timestamp: new Date().toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }),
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
                    title={t('ten.chat.aiFabLabel')}
                    aria-label={t('ten.chat.aiFabLabel')}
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
                                <span>{t('ten.chat.aiTab')}</span>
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
                                    <span>{t('ten.chat.messagesTab')}</span>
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
                            title={t('ten.chat.close')}
                            aria-label={t('ten.chat.close')}
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>

                    {/* Content View */}
                    <div className="flex-1 flex flex-col min-h-0 bg-background">
                        {activeTab === 'ai' ? (
                            // ── AI Assistant Mode ───────────────────────────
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
                                                        <p className="whitespace-pre-wrap break-words m-0">
                                                            {msg.id === 'welcome' ? t('ten.chat.aiWelcome') : msg.content}
                                                        </p>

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
                                                                                {(r.price / 1_000_000).toFixed(1)} {t('ten.chat.perMonthShort')}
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
                                                <span>{t('ten.chat.aiThinking')}</span>
                                            </div>
                                        </div>
                                    )}

                                    <div ref={aiMessagesEndRef} />
                                </div>

                                {/* Quick AI Prompts */}
                                {aiMessages.length < 4 && (
                                    <div data-ui className="px-3 py-2 border-t border-border/50 bg-card/60 flex flex-wrap gap-1.5">
                                        {aiQuickPrompts.map((prompt, idx) => (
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
                                            placeholder={t('ten.chat.aiInputPlaceholder')}
                                            className="flex-1 min-w-0 bg-transparent text-foreground placeholder:text-muted-foreground text-xs sm:text-sm py-1 focus:outline-none"
                                            disabled={aiLoading}
                                        />
                                        <button
                                            type="submit"
                                            disabled={aiLoading || !aiInput.trim()}
                                            aria-label={t('ten.chat.sendQuestionAria')}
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
                            // ── Peer Conversations Mode ────────────────────
                            <div className="flex-1 flex flex-col min-h-0">
                                {!selectedPeerId ? (
                                    // Conversation List
                                    <div className="flex-1 overflow-y-auto p-1.5">
                                        {loadingConvs ? (
                                            <div className="p-6 flex justify-center">
                                                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                                            </div>
                                        ) : conversations.length === 0 ? (
                                            <div className="py-12 px-4 text-center text-muted-foreground text-xs">
                                                {t('ten.chat.noPeerConversations')}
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
                                                                            {formatTime(c.lastMessage.created_at, i18n.language)}
                                                                        </span>
                                                                    </div>
                                                                    <p className={`text-xs truncate m-0 ${c.unreadCount > 0 ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
                                                                        {c.lastMessage.isFromMe ? t('chat.youPrefix') : ''}{c.lastMessage.content}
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
                                    // Active Peer Thread
                                    <div className="flex-1 flex flex-col min-h-0">
                                        <header data-ui className="flex items-center gap-2 px-3 py-2 border-b border-border bg-card shrink-0">
                                            <button
                                                type="button"
                                                onClick={() => setSelectedPeerId(null)}
                                                className="w-7 h-7 inline-flex items-center justify-center rounded-md hover:bg-muted text-muted-foreground cursor-pointer border-0 bg-transparent"
                                                aria-label={t('ten.chat.back')}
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
                                                            <p className="text-[10px] text-emerald-700 m-0 leading-tight">{t('ten.chat.peerOnline')}</p>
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
                                                        <span>{t('ten.chat.olderMessages')}</span>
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
                                                    placeholder={t('ten.chat.inputPlaceholder')}
                                                    className="flex-1 min-w-0 bg-transparent text-foreground placeholder:text-muted-foreground text-xs sm:text-sm py-1 focus:outline-none"
                                                    maxLength={5000}
                                                    disabled={sending}
                                                />
                                                <button
                                                    type="submit"
                                                    disabled={sending || !input.trim()}
                                                    aria-label={t('ten.chat.sendBtn')}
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
