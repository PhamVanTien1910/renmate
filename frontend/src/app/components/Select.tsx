import {
    Children,
    Fragment,
    isValidElement,
    useCallback,
    useEffect,
    useId,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
    type KeyboardEvent as ReactKeyboardEvent,
    type ReactElement,
    type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Search } from 'lucide-react';

// Styled drop-in replacement for native <select> (same children and onChange).

export type SelectChangeEvent = {
    target: { value: string };
    currentTarget: { value: string };
};

export interface SelectProps {
    value: string | number;
    onChange?: (event: SelectChangeEvent) => void;
    children: ReactNode;
    disabled?: boolean;
    // Height of the trigger: sm 32px (toolbars), md 36px (forms), lg 40px (search bars).
    size?: 'sm' | 'md' | 'lg';
    // Sizing/spacing classes for the wrapper (width, margin). Visual styling is owned by the component.
    className?: string;
    id?: string;
    'aria-label'?: string;
    invalid?: boolean;
    // Search box inside the menu. Defaults to on when the list is long.
    searchable?: boolean;
    prefix?: ReactNode;
    textSize?: 'xs' | 'sm';
}

interface ParsedOption {
    value: string;
    label: ReactNode;
    text: string;
    disabled: boolean;
}

const SEARCH_THRESHOLD = 10;
const MENU_MAX_HEIGHT = 288;
const MENU_GAP = 4;

function nodeText(node: ReactNode): string {
    if (node === null || node === undefined || typeof node === 'boolean') return '';
    if (typeof node === 'string' || typeof node === 'number') return String(node);
    if (Array.isArray(node)) return node.map(nodeText).join('');
    if (isValidElement(node)) return nodeText((node.props as { children?: ReactNode }).children);
    return '';
}

function parseOptions(children: ReactNode): ParsedOption[] {
    const result: ParsedOption[] = [];
    const walk = (nodes: ReactNode) => {
        Children.forEach(nodes, (child) => {
            if (!isValidElement(child)) return;
            const el = child as ReactElement<{ value?: string | number; disabled?: boolean; children?: ReactNode }>;
            if (el.type === Fragment) {
                walk(el.props.children);
                return;
            }
            if (el.type !== 'option') return;
            const label = el.props.children;
            const text = nodeText(label);
            result.push({
                value: el.props.value === undefined ? text : String(el.props.value),
                label,
                text,
                disabled: Boolean(el.props.disabled),
            });
        });
    };
    walk(children);
    return result;
}

const SIZE_CLASS = { sm: 'h-8', md: 'h-9', lg: 'h-10' } as const;

export function Select({
    value,
    onChange,
    children,
    disabled = false,
    size = 'md',
    className = '',
    id,
    'aria-label': ariaLabel,
    invalid = false,
    searchable,
    prefix,
    textSize,
}: SelectProps) {
    const options = useMemo(() => parseOptions(children), [children]);
    const currentValue = value === null || value === undefined ? '' : String(value);
    const selected = options.find((option) => option.value === currentValue);
    // Like a native select, show the first option when nothing matches the value.
    const shown = selected ?? options[0];
    const showSearch = searchable ?? options.length > SEARCH_THRESHOLD;

    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [highlight, setHighlight] = useState(0);
    const [position, setPosition] = useState<{ left: number; width: number; top?: number; bottom?: number; maxHeight: number } | null>(null);

    const triggerRef = useRef<HTMLButtonElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);
    const searchRef = useRef<HTMLInputElement>(null);
    const listId = useId();

    const visible = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return options;
        return options.filter((option) => option.text.toLowerCase().includes(q));
    }, [options, query]);

    const close = useCallback((refocus = false) => {
        setOpen(false);
        setQuery('');
        if (refocus) triggerRef.current?.focus();
    }, []);

    const choose = useCallback(
        (option: ParsedOption) => {
            if (option.disabled) return;
            onChange?.({ target: { value: option.value }, currentTarget: { value: option.value } });
            close(true);
        },
        [onChange, close]
    );

    const place = useCallback(() => {
        const trigger = triggerRef.current;
        if (!trigger) return;
        const rect = trigger.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom - MENU_GAP - 8;
        const spaceAbove = rect.top - MENU_GAP - 8;
        const openUp = spaceBelow < 200 && spaceAbove > spaceBelow;
        const maxHeight = Math.max(120, Math.min(MENU_MAX_HEIGHT, openUp ? spaceAbove : spaceBelow));
        setPosition({
            left: rect.left,
            width: rect.width,
            maxHeight,
            ...(openUp ? { bottom: window.innerHeight - rect.top + MENU_GAP } : { top: rect.bottom + MENU_GAP }),
        });
    }, []);

    useLayoutEffect(() => {
        if (!open) return;
        place();
        window.addEventListener('resize', place);
        window.addEventListener('scroll', place, true);
        return () => {
            window.removeEventListener('resize', place);
            window.removeEventListener('scroll', place, true);
        };
    }, [open, place]);

    // Start on the selected option when the menu opens.
    useEffect(() => {
        if (!open) return;
        const index = visible.findIndex((option) => option.value === currentValue);
        setHighlight(index >= 0 ? index : 0);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    // The menu is only drawn once it has a position, so focus the search box after that.
    const placed = position !== null;
    useEffect(() => {
        if (open && placed && showSearch) searchRef.current?.focus();
    }, [open, placed, showSearch]);

    useEffect(() => {
        if (!open) return;
        const onPointerDown = (event: MouseEvent) => {
            const target = event.target as Node;
            if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return;
            close();
        };
        document.addEventListener('mousedown', onPointerDown);
        return () => document.removeEventListener('mousedown', onPointerDown);
    }, [open, close]);

    useEffect(() => {
        if (!open) return;
        menuRef.current?.querySelector<HTMLElement>(`[data-index="${highlight}"]`)?.scrollIntoView({ block: 'nearest' });
    }, [highlight, open, visible]);

    useEffect(() => {
        if (disabled && open) close();
    }, [disabled, open, close]);

    const move = (delta: number) => {
        if (visible.length === 0) return;
        let next = highlight;
        for (let i = 0; i < visible.length; i += 1) {
            next = (next + delta + visible.length) % visible.length;
            if (!visible[next].disabled) break;
        }
        setHighlight(next);
    };

    const onKeyDown = (event: ReactKeyboardEvent) => {
        if (disabled) return;
        if (!open) {
            if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
                event.preventDefault();
                setOpen(true);
            }
            return;
        }
        switch (event.key) {
            case 'ArrowDown':
                event.preventDefault();
                move(1);
                break;
            case 'ArrowUp':
                event.preventDefault();
                move(-1);
                break;
            case 'Home':
                if (!showSearch) {
                    event.preventDefault();
                    setHighlight(0);
                }
                break;
            case 'End':
                if (!showSearch) {
                    event.preventDefault();
                    setHighlight(Math.max(0, visible.length - 1));
                }
                break;
            case 'Enter':
                event.preventDefault();
                if (visible[highlight]) choose(visible[highlight]);
                break;
            case ' ':
                if (!showSearch) {
                    event.preventDefault();
                    if (visible[highlight]) choose(visible[highlight]);
                }
                break;
            case 'Escape':
                event.preventDefault();
                close(true);
                break;
            case 'Tab':
                close();
                break;
            default:
                break;
        }
    };

    const wide = /\bw-full\b|\bflex-1\b|\bw-\[/.test(className);
    const placeholderShown = !selected || selected.value === '';
    const fontClass = textSize === 'xs' || (size === 'sm' && textSize !== 'sm') ? 'text-xs' : 'text-sm';

    return (
        <div className={`relative ${wide ? 'block' : 'inline-block min-w-[8rem]'} ${className}`}>
            <button
                ref={triggerRef}
                id={id}
                type="button"
                role="combobox"
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-controls={open ? listId : undefined}
                aria-label={ariaLabel}
                aria-invalid={invalid || undefined}
                disabled={disabled}
                onClick={() => setOpen((prev) => !prev)}
                onKeyDown={onKeyDown}
                className={`flex w-full items-center justify-between gap-2 rounded-md border bg-card px-2.5 text-left ${fontClass} outline-none transition-colors disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground ${SIZE_CLASS[size]} ${
                    invalid ? 'border-red-300' : open ? 'border-primary ring-2 ring-primary/10' : 'border-input hover:border-zinc-400'
                } focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/10 ${placeholderShown ? 'text-muted-foreground' : 'text-foreground'}`}
            >
                {prefix && <span className="shrink-0 text-muted-foreground flex items-center">{prefix}</span>}
                <span className="min-w-0 flex-1 truncate">{shown ? shown.label : '\u00A0'}</span>
                <ChevronDown
                    className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`}
                    aria-hidden
                />
            </button>

            {open && position &&
                createPortal(
                    <div
                        ref={menuRef}
                        role="presentation"
                        style={{
                            position: 'fixed',
                            left: position.left,
                            top: position.top,
                            bottom: position.bottom,
                            minWidth: position.width,
                            maxWidth: Math.max(position.width, 360),
                            zIndex: 10000,
                        }}
                        className="flex flex-col overflow-hidden rounded-lg border border-border bg-card shadow-xl"
                        data-ui="select-menu"
                    >
                        {showSearch && (
                            <div className="flex items-center border-b border-border px-2.5">
                                <Search className="mr-2 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                                <input
                                    ref={searchRef}
                                    value={query}
                                    onChange={(event) => {
                                        setQuery(event.target.value);
                                        setHighlight(0);
                                    }}
                                    onKeyDown={onKeyDown}
                                    placeholder="T�m..."
                                    aria-label="T�m trong danh s�ch"
                                    className="h-9 w-full border-0 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
                                />
                            </div>
                        )}
                        <ul
                            id={listId}
                            role="listbox"
                            aria-label={ariaLabel}
                            style={{ maxHeight: position.maxHeight - (showSearch ? 37 : 0) }}
                            className="m-0 list-none overflow-y-auto p-1"
                        >
                            {visible.length === 0 ? (
                                <li className="px-2.5 py-3 text-center text-sm text-muted-foreground">Kh�ng c� k?t qu?</li>
                            ) : (
                                visible.map((option, index) => {
                                    const isSelected = option.value === currentValue;
                                    const isActive = index === highlight;
                                    return (
                                        <li
                                            key={`${option.value}-${index}`}
                                            data-index={index}
                                            role="option"
                                            aria-selected={isSelected}
                                            aria-disabled={option.disabled || undefined}
                                            onMouseEnter={() => setHighlight(index)}
                                            onClick={() => choose(option)}
                                            className={`flex cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 py-1.5 ${fontClass} ${
                                                option.disabled
                                                    ? 'cursor-not-allowed text-muted-foreground opacity-60'
                                                    : isSelected
                                                        ? 'bg-primary-soft font-medium text-foreground'
                                                        : isActive
                                                            ? 'bg-muted text-foreground'
                                                            : 'text-foreground'
                                            }`}
                                        >
                                            <span className="min-w-0 truncate">{option.label}</span>
                                            {isSelected && <Check className="h-4 w-4 shrink-0 text-primary" aria-hidden />}
                                        </li>
                                    );
                                })
                            )}
                        </ul>
                    </div>,
                    document.body
                )}
        </div>
    );
}
