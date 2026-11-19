/**
 * Lightweight Google Auth Client
 * 
 * Frontend only triggers the Google popup and retrieves the token.
 * All verification, profile extraction, and user creation are handled by the Backend.
 */

declare global {
    interface Window {
        google?: {
            accounts: {
                oauth2: {
                    initTokenClient: (config: {
                        client_id: string;
                        scope: string;
                        callback: (response: { access_token?: string; error?: string }) => void;
                        error_callback?: (err: unknown) => void;
                    }) => { requestAccessToken: (opts?: { prompt?: string }) => void };
                };
            };
        };
    }
}

export function getGoogleClientId(): string {
    return (import.meta.env.VITE_GOOGLE_CLIENT_ID as string)?.trim() || '';
}

export async function loadGoogleScript(): Promise<void> {
    if (typeof window === 'undefined' || window.google?.accounts?.oauth2) return;

    return new Promise<void>((resolve, reject) => {
        const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
        if (existing) {
            existing.addEventListener('load', () => resolve());
            existing.addEventListener('error', () => reject(new Error('Tải Google SDK thất bại')));
            if (window.google?.accounts?.oauth2) resolve();
            return;
        }

        const script = document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.defer = true;
        script.onload = () => resolve();
        script.onerror = () => reject(new Error('Không thể tải Google SDK'));
        document.head.appendChild(script);
    });
}

/**
 * Triggers Google popup and returns token to send directly to Backend.
 */
export async function getGoogleAuthToken(): Promise<{ accessToken?: string; idToken?: string }> {
    const clientId = getGoogleClientId();
    if (!clientId) {
        throw new Error('Chưa cấu hình VITE_GOOGLE_CLIENT_ID trong file frontend/.env');
    }

    await loadGoogleScript();

    return new Promise((resolve, reject) => {
        try {
            const client = window.google!.accounts.oauth2.initTokenClient({
                client_id: clientId,
                scope: 'email profile openid',
                callback: (res) => {
                    if (res.error) {
                        reject(new Error(res.error));
                        return;
                    }
                    if (res.access_token) {
                        resolve({ accessToken: res.access_token });
                    } else {
                        reject(new Error('Không nhận được token từ Google'));
                    }
                },
                error_callback: () => {
                    reject(new Error('Đăng nhập Google đã bị hủy hoặc cửa sổ bị đóng'));
                },
            });

            client.requestAccessToken({ prompt: 'select_account' });
        } catch (err) {
            reject(err instanceof Error ? err : new Error('Lỗi khởi tạo Google Auth'));
        }
    });
}
