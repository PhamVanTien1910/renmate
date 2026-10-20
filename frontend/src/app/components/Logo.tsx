import React from 'react';

export interface LogoProps {
    className?: string;
    showText?: boolean;
    size?: 'sm' | 'md' | 'lg';
}

/**
 * RentMate Official Brand Logo
 * Combines roof architecture (Rent) with twin interlocking links forming 'M' (Roommate)
 * in signature violet and warm terracotta.
 */
export function Logo({ className = '', showText = true, size = 'md' }: LogoProps) {
    const sizeConfig = {
        sm: {
            icon: 26,
            textClass: 'text-base',
            gapClass: 'gap-2',
        },
        md: {
            icon: 32,
            textClass: 'text-lg',
            gapClass: 'gap-2.5',
        },
        lg: {
            icon: 42,
            textClass: 'text-2xl',
            gapClass: 'gap-3',
        },
    }[size];

    return (
        <div className={`inline-flex items-center ${sizeConfig.gapClass} ${className} select-none`}>
            <img
                src="/rentmate-logo.png"
                alt="RentMate Logo"
                width={sizeConfig.icon}
                height={sizeConfig.icon}
                className="shrink-0 rounded-md object-contain"
                style={{ width: `${sizeConfig.icon}px`, height: `${sizeConfig.icon}px` }}
            />

            {showText && (
                <div className={`font-bold tracking-tight ${sizeConfig.textClass} leading-none flex items-center`}>
                    <span className="text-foreground">Rent</span>
                    <span className="text-primary">Mate</span>
                </div>
            )}
        </div>
    );
}
