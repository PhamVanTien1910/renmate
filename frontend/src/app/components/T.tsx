// <T> translates DB text to the active language (cached; shows the original while loading).
import { useEffect, type ElementType } from 'react';
import { useAppLanguage } from '@/app/context/useAppLanguage';

interface TProps {
    children: string | null | undefined;
    className?: string;
    as?: ElementType;
    [key: string]: unknown;
}

export function T({ children, className, as: Tag, ...rest }: TProps) {
    const { tDyn, registerText, unregisterText } = useAppLanguage();

    // Register on mount/change, deregister on unmount.
    // This runs unconditionally so switchLanguage always sees the full registry.
    useEffect(() => {
        if (!children) return;
        registerText(children);
        return () => unregisterText(children);
    }, [children, registerText, unregisterText]);

    const output = tDyn(children);

    if (!Tag && !className) {
        return <>{output}</>;
    }

    const Element = Tag ?? 'span';
    return <Element className={className} {...rest}>{output}</Element>;
}
