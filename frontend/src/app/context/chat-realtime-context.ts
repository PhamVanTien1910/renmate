import { createContext } from 'react';
import type { ChatMessage, ConversationItem } from '@/lib/api';

export interface ChatRealtimeHandlers {
    /** Return true if this subscriber already displays the sender's thread on screen. */
    onReceiveMessage?: (msg: ChatMessage) => boolean | void;
    onMessageSent?: (msg: ChatMessage) => void;
    onMessagesRead?: (byUserId: string) => void;
    onUserTyping?: (fromUserId: string) => void;
    onUserStoppedTyping?: (fromUserId: string) => void;
    onReconnected?: () => void;
}

export interface ChatRealtimeContextValue {
    isConnected: boolean;
    onlineUsers: Set<string>;
    conversations: ConversationItem[];
    loadingConvs: boolean;
    totalUnread: number;
    refreshConversations: () => void;
    markConversationRead: (peerId: string) => void;
    upsertSentConversation: (peerId: string, lastMessage: ConversationItem['lastMessage']) => void;
    subscribeChatEvents: (handlers: ChatRealtimeHandlers) => () => void;
}

export const ChatRealtimeContext = createContext<ChatRealtimeContextValue | null>(null);
