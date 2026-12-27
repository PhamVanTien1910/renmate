import { useState } from 'react';
import { cn } from '@/lib/utils';

export interface UserAvatarProps {
    avatarUrl?: string | null;
    fullName?: string | null;
    email?: string | null;
    size?: number;
    className?: string;
    alt?: string;
}

/**
 * Returns the uppercase first character of the user's display name or email.
 */
export function getUserInitial(fullName?: string | null, email?: string | null): string {
    const candidate = fullName?.trim() || email?.trim() || '';
    if (!candidate) return 'U';
    return Array.from(candidate)[0].toUpperCase();
}

/**
 * Renders the user's avatar image, falling back to a circular initial badge
 * when no avatar URL is set or the image fails to load.
 */
export function UserAvatar({
    avatarUrl,
    fullName,
    email,
    size = 32,
    className,
    alt = '',
}: UserAvatarProps) {
    const normalizedUrl = avatarUrl?.trim() || '';
    const [failedUrl, setFailedUrl] = useState<string | null>(null);

    const showImage = Boolean(normalizedUrl) && failedUrl !== normalizedUrl;
    const initial = getUserInitial(fullName, email);
    const fontSize = Math.max(11, Math.round(size * 0.44));

    return (
        <span
            className={cn(
                'inline-flex shrink-0 items-center justify-center rounded-full overflow-hidden select-none',
                !showImage && 'bg-primary text-primary-foreground font-semibold',
                className,
            )}
            style={{ width: size, height: size, fontSize: showImage ? undefined : fontSize }}
        >
            {showImage ? (
                <img
                    src={normalizedUrl}
                    alt={alt}
                    className="w-full h-full object-cover"
                    onError={() => setFailedUrl(normalizedUrl)}
                />
            ) : (
                <span className="leading-none">{initial}</span>
            )}
        </span>
    );
}
