import { createContext } from 'react';

export interface AuthUser {
    id: string;
    email: string | undefined;
    fullName: string | undefined;
    avatarUrl: string | undefined;
    phone?: string | null;
    role?: string;
    gender?: string | null;
    status?: string;
    createdAt?: string;
    isVip?: boolean;
    vipExpiresAt?: string | null;
}

export interface AuthContextValue {
    user: AuthUser | null;
    session: unknown;
    accessToken: string | null;
    // True once auth state is known (guest, or /auth/me answered); gates calls needing a verified token.
    authVerified: boolean;
    isLoading: boolean;
    refreshUser: () => Promise<void>;
    signInWithGoogle: (preferredRole?: 'TENANT' | 'LANDLORD') => Promise<void>;
    signInWithEmail: (email: string, password: string) => Promise<void>;
    signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
