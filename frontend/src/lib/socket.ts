import {
    HubConnection,
    HubConnectionBuilder,
    HubConnectionState,
    LogLevel,
} from '@microsoft/signalr';
import { getApiUrl } from '@/lib/api-config';
import { getStoredToken } from '@/lib/api';

let connection: HubConnection | null = null;
let startPromise: Promise<void> | null = null;
let fallbackToken = '';

export function getChatConnection(token: string): HubConnection {
    fallbackToken = token;
    if (connection) {
        return connection;
    }

    connection = new HubConnectionBuilder()
        .withUrl(getApiUrl('/hubs/chat'), {
            accessTokenFactory: () => getStoredToken() || fallbackToken || '',
        })
        .withAutomaticReconnect([0, 2000, 5000, 10000, 30000])
        .configureLogging(LogLevel.Warning)
        .build();

    return connection;
}

export async function startChatConnection(conn: HubConnection): Promise<void> {
    if (conn.state === HubConnectionState.Connected) {
        return;
    }
    if (startPromise) {
        return startPromise;
    }
    if (conn.state !== HubConnectionState.Disconnected) {
        return;
    }

    startPromise = conn
        .start()
        .catch(() => {
            // Reconnect/retry is handled gracefully when network or auth recovers.
        })
        .finally(() => {
            startPromise = null;
        });

    return startPromise;
}

export async function disconnectChatSocket(): Promise<void> {
    startPromise = null;
    fallbackToken = '';
    if (!connection) return;

    const current = connection;
    connection = null;
    try {
        await current.stop();
    } catch {
        // Ignore stop errors during teardown.
    }
}

export function getCachedChatConnection(): HubConnection | null {
    return connection;
}

export function emitTyping(toUserId: string): void {
    if (!connection || connection.state !== HubConnectionState.Connected) return;
    void connection.invoke('SendTyping', toUserId).catch(() => {});
}

export function emitStopTyping(toUserId: string): void {
    if (!connection || connection.state !== HubConnectionState.Connected) return;
    void connection.invoke('StopTyping', toUserId).catch(() => {});
}

export function invokeMarkAsRead(peerId: string): void {
    if (!connection || connection.state !== HubConnectionState.Connected) return;
    void connection.invoke('MarkAsRead', peerId).catch(() => {});
}
