import { useTranslation } from 'react-i18next';
import { Clock, Search } from 'lucide-react';

interface SearchByImageProps {
    onSearch?: (imageFile: File, options?: { district?: string; textHint?: string }) => void;
    isSearching?: boolean;
    imageSearchError?: string | null;
    isVip?: boolean;
    onSwitchToText?: () => void;
}

export function SearchByImage({ onSwitchToText }: SearchByImageProps) {
    const { t } = useTranslation();

    return (
        <div className="bg-card rounded-lg overflow-hidden max-w-4xl mx-auto border border-border">
            <div className="flex items-center justify-between gap-2.5 px-5 py-3.5 bg-muted/40 border-b border-border">
                <div>
                    <h3 className="text-sm font-semibold text-foreground mb-0">
                        {t('search.image.title')}
                    </h3>
                    <p className="text-xs text-muted-foreground mb-0">
                        {t('search.image.subtitle')}
                    </p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-primary-soft text-primary text-xs font-medium shrink-0">
                    {t('search.image.comingSoonBadge')}
                </span>
            </div>

            <div className="p-8 sm:p-10 text-center">
                <div className="w-11 h-11 rounded-full bg-primary-soft flex items-center justify-center mx-auto mb-3.5">
                    <Clock className="w-5 h-5 text-primary" aria-hidden="true" />
                </div>
                <h4 className="text-base font-semibold text-foreground mb-1.5">
                    {t('search.image.comingSoonTitle')}
                </h4>
                <p className="text-sm text-muted-foreground max-w-md mx-auto mb-5">
                    {t('search.image.comingSoonDesc')}
                </p>
                {onSwitchToText && (
                    <button
                        type="button"
                        onClick={onSwitchToText}
                        className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-hover active:scale-[0.98] transition-colors cursor-pointer"
                    >
                        <Search className="w-4 h-4" />
                        <span>{t('search.image.backToTextSearch')}</span>
                    </button>
                )}
            </div>
        </div>
    );
}
