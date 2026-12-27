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

import i18n from '@/i18n';

export function getGoogleClientId(): string {
    return (import.meta.env.VITE_GOOGLE_CLIENT_ID as string)?.trim() || '';
}

export async function loadGoogleScript(): Promise<void> {
    if (typeof window === 'undefined' || window.google?.accounts?.oauth2) return;

    return new Promise<void>((resolve, reject) => {
        const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
        if (existing) {
            existing.addEventListener('load', () => resolve());
            existing.addEventListener('error', () => reject(new Error(i18n.t('shared.googleAuth.loadFailed'))));
            if (window.google?.accounts?.oauth2) resolve();
            return;
        }

        const script = document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.defer = true;
        script.onload = () => resolve();
        script.onerror = () => reject(new Error(i18n.t('shared.googleAuth.cannotLoad')));
        document.head.appendChild(script);
    });
}

/**
 * Triggers Google popup and returns token to send directly to Backend.
 */
export async function getGoogleAuthToken(): Promise<{ accessToken?: string; idToken?: string }> {
    const clientId = getGoogleClientId();
    if (!clientId) {
        throw new Error(i18n.t('shared.googleAuth.missingClientId'));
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
                        reject(new Error(i18n.t('shared.googleAuth.noToken')));
                    }
                },
                error_callback: () => {
                    reject(new Error(i18n.t('shared.googleAuth.cancelled')));
                },
            });

            client.requestAccessToken({ prompt: 'select_account' });
        } catch (err) {
            reject(err instanceof Error ? err : new Error(i18n.t('shared.googleAuth.initError')));
        }
    });
}
