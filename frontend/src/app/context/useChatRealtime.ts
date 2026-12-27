import { useContext } from 'react';
import { ChatRealtimeContext } from './chat-realtime-context';

export function useChatRealtime() {
    const ctx = useContext(ChatRealtimeContext);
    if (!ctx) {
        throw new Error('useChatRealtime must be used within ChatRealtimeProvider');
    }
    return ctx;
}
