import { useState, useRef, useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, Check } from 'lucide-react';
import './CustomDropdown.css';

export interface DropdownOption<T extends string = string> {
    value: T;
    label: string;
    icon?: ReactNode;
}

export interface CustomDropdownProps<T extends string = string> {
    value: T;
    options: DropdownOption<T>[];
    onChange: (value: T) => void;
    placeholder?: string;
    ariaLabel?: string;
    className?: string;
    align?: 'left' | 'right';
    prefix?: ReactNode;
}

export function CustomDropdown<T extends string = string>({
    value,
    options,
    onChange,
    placeholder,
    ariaLabel,
    className = '',
    align = 'left',
    prefix,
}: CustomDropdownProps<T>) {
    const { t } = useTranslation();
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    const selectedOption = options.find((opt) => opt.value === value);
    const displayLabel = selectedOption ? selectedOption.label : (placeholder ?? t('shared.selectPlaceholder'));

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === 'Escape') {
                setIsOpen(false);
            }
        }

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
            document.addEventListener('keydown', handleKeyDown);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen]);

    const handleSelect = (val: T) => {
        onChange(val);
        setIsOpen(false);
    };

    return (
        <div ref={containerRef} className={`custom-dropdown-root ${className}`}>
            <button
                type="button"
                className={`custom-dropdown-trigger ${isOpen ? 'active' : ''}`}
                onClick={() => setIsOpen((prev) => !prev)}
                aria-haspopup="listbox"
                aria-expanded={isOpen}
                aria-label={ariaLabel || displayLabel}
            >
                {prefix && <span className="custom-dropdown-prefix">{prefix}</span>}
                <span className="custom-dropdown-label truncate">{displayLabel}</span>
                <ChevronDown
                    size={14}
                    className={`custom-dropdown-chevron ${isOpen ? 'open' : ''}`}
                    aria-hidden
                />
            </button>

            {isOpen && (
                <div
                    data-ui="dropdown-menu"
                    className={`custom-dropdown-menu ${align === 'right' ? 'align-right' : 'align-left'}`}
                    role="listbox"
                    aria-label={ariaLabel}
                >
                    {options.map((opt) => {
                        const isSelected = opt.value === value;
                        return (
                            <button
                                key={opt.value}
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                className={`custom-dropdown-item ${isSelected ? 'active' : ''}`}
                                onClick={() => handleSelect(opt.value)}
                            >
                                <span className="custom-dropdown-item-text truncate">
                                    {opt.icon && <span className="mr-1.5">{opt.icon}</span>}
                                    {opt.label}
                                </span>
                                {isSelected && (
                                    <Check size={13} className="custom-dropdown-check shrink-0" aria-hidden />
                                )}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
