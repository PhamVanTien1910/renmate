import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { HubConnectionState } from '@microsoft/signalr';
import { useAuth } from './useAuth';
import { getConversationsRequest, type ChatMessage, type ConversationItem } from '@/lib/api';
import {
    disconnectChatSocket,
    getChatConnection,
    invokeMarkAsRead,
    startChatConnection,
} from '@/lib/socket';
import {
    ChatRealtimeContext,
    type ChatRealtimeHandlers,
} from './chat-realtime-context';

export function ChatRealtimeProvider({ children }: { children: ReactNode }) {
    const { user, accessToken } = useAuth();
    const [isConnected, setIsConnected] = useState(false);
    const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());
    const [conversations, setConversations] = useState<ConversationItem[]>([]);
    const [loadingConvs, setLoadingConvs] = useState(false);

    const subscribersRef = useRef<Set<ChatRealtimeHandlers>>(new Set());

    const refreshConversations = useCallback(() => {
        if (!accessToken || !user) return;
        setLoadingConvs(true);
        getConversationsRequest()
            .then((r) => setConversations(r.data || []))
            .catch(() => {})
            .finally(() => setLoadingConvs(false));
    }, [accessToken, user]);

    const refreshConversationsRef = useRef(refreshConversations);
    refreshConversationsRef.current = refreshConversations;

    const markConversationRead = useCallback((peerId: string) => {
        setConversations((prev) =>
            prev.map((c) => (c.peer.id === peerId ? { ...c, unreadCount: 0 } : c))
        );
    }, []);

    const upsertSentConversation = useCallback(
        (peerId: string, lastMessage: ConversationItem['lastMessage']) => {
            setConversations((prev) => {
                const idx = prev.findIndex((c) => c.peer.id === peerId);
                if (idx === -1) {
                    refreshConversationsRef.current();
                    return prev;
                }
                const updated = [...prev];
                updated[idx] = { ...updated[idx], lastMessage };
                const [moved] = updated.splice(idx, 1);
                return [moved, ...updated];
            });
        },
        []
    );

    const subscribeChatEvents = useCallback((handlers: ChatRealtimeHandlers) => {
        subscribersRef.current.add(handlers);
        return () => {
            subscribersRef.current.delete(handlers);
        };
    }, []);

    useEffect(() => {
        if (!accessToken || !user) {
            setIsConnected(false);
            setOnlineUsers(new Set());
            setConversations([]);
            void disconnectChatSocket();
            return;
        }

        refreshConversations();

        const conn = getChatConnection(accessToken);
        let disposed = false;

        const handleOnlineUsers = (ids: string[]) => {
            setOnlineUsers(new Set((ids || []).map((id) => String(id))));
        };

        const handlePresenceChanged = (payload: { userId: string; online: boolean }) => {
            if (!payload?.userId) return;
            const id = String(payload.userId);
            setOnlineUsers((prev) => {
                const next = new Set(prev);
                if (payload.online) {
                    next.add(id);
                } else {
                    next.delete(id);
                }
                return next;
            });
        };

        const handleReceiveMessage = (msg: ChatMessage) => {
            let handledByOpenThread = false;
            subscribersRef.current.forEach((sub) => {
                if (sub.onReceiveMessage?.(msg) === true) {
                    handledByOpenThread = true;
                }
            });

            if (handledByOpenThread) {
                invokeMarkAsRead(msg.senderId);
            }

            setConversations((prev) => {
                const idx = prev.findIndex((c) => c.peer.id === msg.senderId);
                if (idx === -1) {
                    refreshConversationsRef.current();
                    return prev;
                }
                const updated = [...prev];
                const nextUnread = handledByOpenThread ? 0 : updated[idx].unreadCount + 1;
                updated[idx] = {
                    ...updated[idx],
                    lastMessage: {
                        id: msg.id,
                        content: msg.content,
                        created_at: msg.created_at,
                        isFromMe: false,
                    },
                    unreadCount: nextUnread,
                };
                const [moved] = updated.splice(idx, 1);
                return [moved, ...updated];
            });
        };

        const handleMessageSent = (msg: ChatMessage) => {
            subscribersRef.current.forEach((sub) => sub.onMessageSent?.(msg));
            setConversations((prev) => {
                const idx = prev.findIndex((c) => c.peer.id === msg.receiverId);
                if (idx === -1) {
                    refreshConversationsRef.current();
                    return prev;
                }
                const updated = [...prev];
                updated[idx] = {
                    ...updated[idx],
                    lastMessage: {
                        id: msg.id,
                        content: msg.content,
                        created_at: msg.created_at,
                        isFromMe: true,
                    },
                };
                const [moved] = updated.splice(idx, 1);
                return [moved, ...updated];
            });
        };

        const handleMessagesRead = (payload: { byUserId: string }) => {
            if (!payload?.byUserId) return;
            subscribersRef.current.forEach((sub) => sub.onMessagesRead?.(String(payload.byUserId)));
        };

        const handleUserTyping = (payload: { fromUserId: string }) => {
            if (!payload?.fromUserId) return;
            subscribersRef.current.forEach((sub) => sub.onUserTyping?.(String(payload.fromUserId)));
        };

        const handleUserStoppedTyping = (payload: { fromUserId: string }) => {
            if (!payload?.fromUserId) return;
            subscribersRef.current.forEach((sub) => sub.onUserStoppedTyping?.(String(payload.fromUserId)));
        };

        conn.on('OnlineUsers', handleOnlineUsers);
        conn.on('PresenceChanged', handlePresenceChanged);
        conn.on('ReceiveMessage', handleReceiveMessage);
        conn.on('MessageSent', handleMessageSent);
        conn.on('MessagesRead', handleMessagesRead);
        conn.on('UserTyping', handleUserTyping);
        conn.on('UserStoppedTyping', handleUserStoppedTyping);

        conn.onreconnecting(() => {
            if (!disposed) setIsConnected(false);
        });
        conn.onreconnected(() => {
            if (disposed) return;
            setIsConnected(true);
            refreshConversationsRef.current();
            subscribersRef.current.forEach((sub) => sub.onReconnected?.());
        });
        conn.onclose(() => {
            if (!disposed) setIsConnected(false);
        });

        void startChatConnection(conn).then(() => {
            if (!disposed && conn.state === HubConnectionState.Connected) {
                setIsConnected(true);
            }
        });

        return () => {
            disposed = true;
            conn.off('OnlineUsers', handleOnlineUsers);
            conn.off('PresenceChanged', handlePresenceChanged);
            conn.off('ReceiveMessage', handleReceiveMessage);
            conn.off('MessageSent', handleMessageSent);
            conn.off('MessagesRead', handleMessagesRead);
            conn.off('UserTyping', handleUserTyping);
            conn.off('UserStoppedTyping', handleUserStoppedTyping);
        };
    }, [accessToken, user, refreshConversations]);

    const totalUnread = useMemo(
        () => conversations.reduce((sum, c) => sum + c.unreadCount, 0),
        [conversations]
    );

    const value = useMemo(
        () => ({
            isConnected,
            onlineUsers,
            conversations,
            loadingConvs,
            totalUnread,
            refreshConversations,
            markConversationRead,
            upsertSentConversation,
            subscribeChatEvents,
        }),
        [
            isConnected,
            onlineUsers,
            conversations,
            loadingConvs,
            totalUnread,
            refreshConversations,
            markConversationRead,
            upsertSentConversation,
            subscribeChatEvents,
        ]
    );

    return <ChatRealtimeContext.Provider value={value}>{children}</ChatRealtimeContext.Provider>;
}
