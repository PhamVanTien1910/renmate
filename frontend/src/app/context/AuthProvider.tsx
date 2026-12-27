import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type ReactNode,
} from 'react';
import i18n from '@/i18n';
import {
    authFetch,
    clearStoredAuth,
    loginWithEmail,
    logoutCurrentSessionRequest,
    registerOAuthRequest,
    setStoredAuth,
} from '@/lib/api';
import { getGoogleAuthToken } from '@/lib/auth/googleAuth';
import { disconnectChatSocket } from '@/lib/socket';
import { AuthContext } from './auth-context';
import type { AuthUser } from './auth-context';

function readInitialStoredAuth(): {
    user: AuthUser | null;
    accessToken: string | null;
    isLoading: boolean;
} {
    if (typeof window === 'undefined') {
        return { user: null, accessToken: null, isLoading: false };
    }
    try {
        const token = localStorage.getItem('RentMate_token');
        const stored = localStorage.getItem('RentMate_user');
        if (!token || !stored) {
            return { user: null, accessToken: null, isLoading: false };
        }
        const u = JSON.parse(stored);
        return {
            user: {
                id: u.id,
                email: u.email,
                fullName: u.fullName ?? undefined,
                avatarUrl: u.avatarUrl ?? undefined,
                phone: u.phone,
                role: u.role,
                gender: u.gender ?? undefined,
                isVip: u.isVip === true,
                vipExpiresAt: u.vipExpiresAt ?? null,
            },
            accessToken: token,
            isLoading: false,
        };
    } catch {
        clearStoredAuth();
        return { user: null, accessToken: null, isLoading: false };
    }
}

export function AuthProvider({ children }: { children: ReactNode }) {
    const initialStoredAuth = readInitialStoredAuth();
    const [user, setUser] = useState<AuthUser | null>(initialStoredAuth.user);
    const [session, setSession] = useState<unknown>(null);
    const [accessToken, setAccessToken] = useState<string | null>(initialStoredAuth.accessToken);
    const [isLoading, setIsLoading] = useState(initialStoredAuth.isLoading);
    // True for guests or once /auth/me answered; avoids parallel 401s from token-gated calls
    const [authVerified, setAuthVerified] = useState<boolean>(() => !initialStoredAuth.accessToken);

    const setUserFromBackend = useCallback((data: { user: { id: string; email: string | null; full_name: string | null; avatar_url: string | null; role?: string; phone?: string | null; gender?: string | null; isVip?: boolean; vip_expires_at?: string | null } }) => {
        const u = data.user;
        setUser({
            id: u.id,
            email: u.email ?? undefined,
            fullName: u.full_name ?? undefined,
            avatarUrl: u.avatar_url ?? undefined,
            role: u.role,
            phone: u.phone ?? undefined,
            gender: u.gender ?? undefined,
            isVip: u.isVip === true,
            vipExpiresAt: u.vip_expires_at ?? null,
        });
    }, []);

    const verifiedRef = useRef(false);
    useEffect(() => {
        if (!accessToken) {
            setAuthVerified(true);
            setIsLoading(false);
            return;
        }
        if (verifiedRef.current) return;
        verifiedRef.current = true;
        authFetch('/auth/me', { token: accessToken })
            .then(async (res) => {
                const data = await res.json().catch(() => ({}));
                setAuthVerified(true);
                setIsLoading(false);
                if (res.status === 404 && data.code === 'NEED_REGISTER') {
                    sessionStorage.setItem(
                        'pendingOAuth',
                        JSON.stringify({
                            email: data.email ?? '',
                            full_name: data.full_name ?? '',
                            avatar_url: data.avatar_url ?? '',
                        })
                    );
                    if (window.location.pathname !== '/complete-signup') {
                        window.location.href = '/complete-signup';
                    }
                    return;
                }
                if (res.status === 401) {
                    clearStoredAuth();
                    setUser(null);
                    setSession(null);
                    setAccessToken(null);
                    verifiedRef.current = false;
                    return;
                }
                if (res.ok && data.user) {
                    setUserFromBackend(data);
                    const u = data.user;
                    localStorage.setItem(
                        'RentMate_user',
                        JSON.stringify({
                            id: u.id,
                            email: u.email,
                            fullName: u.full_name,
                            avatarUrl: u.avatar_url,
                            phone: u.phone ?? null,
                            role: u.role,
                            gender: u.gender ?? null,
                            isVip: u.isVip === true,
                            vipExpiresAt: u.vip_expires_at ?? null,
                        })
                    );
                }
            })
            .catch(() => {
                setAuthVerified(true);
                setIsLoading(false);
                verifiedRef.current = false;
            });
    }, [accessToken, setUserFromBackend]);

    const signInWithGoogle = useCallback(async (preferredRole?: 'TENANT' | 'LANDLORD') => {
        setIsLoading(true);
        try {
            // FE only opens Google popup and grabs token
            const { accessToken: googleToken, idToken } = await getGoogleAuthToken();

            // BE does all verification, user lookup/creation, role assignment, and JWT generation
            const res = await registerOAuthRequest({
                accessToken: googleToken,
                idToken,
                role: preferredRole || 'TENANT',
            });

            const token = res.accessToken || (res as Record<string, unknown>).token as string | undefined;
            const backendUser = (res as Record<string, unknown>).user as Record<string, unknown> | undefined;

            if (!token || !backendUser) {
                throw new Error(i18n.t('shared.auth.invalidServerResponse'));
            }

            const mappedUser: AuthUser = {
                id: (backendUser.id as string) || (backendUser.Id as string),
                email: (backendUser.email as string) || (backendUser.Email as string),
                fullName:
                    (backendUser.fullName as string) ||
                    (backendUser.full_name as string) ||
                    (backendUser.FullName as string),
                avatarUrl:
                    (backendUser.avatarUrl as string) ||
                    (backendUser.avatar_url as string) ||
                    (backendUser.AvatarUrl as string),
                phone: (backendUser.phone as string) || (backendUser.Phone as string) || null,
                role: (backendUser.role as string) || (backendUser.Role as string) || preferredRole || 'TENANT',
                gender: (backendUser.gender as string) || (backendUser.Gender as string) || 'OTHER',
                isVip: backendUser.isVip === true || backendUser.is_vip === true || backendUser.IsVip === true,
                vipExpiresAt: (backendUser.vipExpiresAt as string) || (backendUser.vip_expires_at as string) || null,
            };

            setStoredAuth(token, mappedUser as unknown as Record<string, unknown>);
            setUser(mappedUser);
            setAccessToken(token);
            setSession(null);
            setAuthVerified(true);
            verifiedRef.current = false;
        } finally {
            setIsLoading(false);
        }
    }, []);

    const signInWithEmail = useCallback(async (email: string, password: string) => {
        const { accessToken, user: u } = await loginWithEmail(email, password);
        setStoredAuth(accessToken, {
            id: u.id,
            email: u.email,
            fullName: u.fullName,
            avatarUrl: u.avatarUrl ?? null,
            phone: u.phone,
            role: u.role,
            gender: u.gender ?? null,
            isVip: u.isVip === true,
        });
        setUser({
            id: u.id,
            email: u.email,
            fullName: u.fullName ?? undefined,
            avatarUrl: u.avatarUrl ?? undefined,
            phone: u.phone,
            role: u.role,
            gender: u.gender ?? undefined,
            isVip: u.isVip === true,
        });
        setAccessToken(accessToken);
        setSession(null);
        setAuthVerified(false);
        verifiedRef.current = false;
    }, []);

    const refreshUser = useCallback(async () => {
        const res = await authFetch('/auth/me');
        const data = await res.json().catch(() => ({}));
        if (res.ok && data?.user) {
            const u = data.user;
            setUserFromBackend(data);
            const stored = {
                id: u.id,
                email: u.email,
                fullName: u.full_name,
                avatarUrl: u.avatar_url,
                phone: u.phone ?? null,
                role: u.role,
                gender: u.gender ?? null,
                isVip: u.isVip === true,
                vipExpiresAt: u.vip_expires_at ?? null,
            };
            localStorage.setItem('RentMate_user', JSON.stringify(stored));
        }
    }, [setUserFromBackend]);

    const signOut = useCallback(async () => {
        try {
            await logoutCurrentSessionRequest();
        } catch {
            // ignore
        }
        await disconnectChatSocket();
        clearStoredAuth();
        setUser(null);
        setSession(null);
        setAccessToken(null);
        setAuthVerified(true);
    }, []);

    const value = {
        user,
        session,
        accessToken,
        authVerified,
        isLoading,
        refreshUser,
        signInWithGoogle,
        signInWithEmail,
        signOut,
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
