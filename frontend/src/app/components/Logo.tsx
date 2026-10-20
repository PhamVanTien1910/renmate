import React from 'react';

export interface LogoProps {
    className?: string;
    showText?: boolean;
    size?: 'sm' | 'md' | 'lg' | 'xl';
}

/**
 * RentMate Official App Icon (Square Badge)
 */
export function LogoIcon({ size = 36, className = '' }: { size?: number; className?: string }) {
    return (
        <img
            src="/rentmate-app-icon.png"
            alt="RentMate"
            width={size}
            height={size}
            className={`shrink-0 select-none object-contain ${className}`}
            style={{ width: `${size}px`, height: `${size}px` }}
            loading="eager"
            decoding="async"
        />
    );
}

/**
 * RentMate Official Brand Logo
 * High-res official brandmark with stylized custom typography.
 */
export function Logo({ className = '', showText = true, size = 'md' }: LogoProps) {
    const sizeConfig = {
        sm: {
            height: 28,
            iconSize: 28,
        },
        md: {
            height: 36,
            iconSize: 36,
        },
        lg: {
            height: 48,
            iconSize: 48,
        },
        xl: {
            height: 60,
            iconSize: 60,
        },
    }[size];

    if (!showText) {
        return <LogoIcon size={sizeConfig.iconSize} className={className} />;
    }

    return (
        <div className={`inline-flex items-center select-none ${className}`}>
            <img
                src="/rentmate-logo-full.png"
                alt="RentMate"
                height={sizeConfig.height}
                className="shrink-0 object-contain w-auto transition-transform"
                style={{ height: `${sizeConfig.height}px` }}
                loading="eager"
                decoding="async"
            />
        </div>
    );
}