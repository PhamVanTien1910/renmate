import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Heart } from 'lucide-react';
import { useFavorites } from '@/app/context/useFavorites';
import { Logo } from '@/app/components/Logo';

interface SearchHeaderProps {
    title?: string;
    subtitle?: string;
}

export function SearchHeader({
    title,
    subtitle,
}: SearchHeaderProps) {
    const navigate = useNavigate();
    const { t } = useTranslation();
    const { favorites } = useFavorites();

    return (
        <header data-ui className="bg-card border-b border-border sticky top-0 z-40">
            <div className="max-w-7xl mx-auto px-4 sm:px-6.5 py-6.5">
                <div className="flex items-center justify-between mb-4">
                    <Link to="/home" className="no-underline flex items-center">
                        <Logo size="md" />
                    </Link>
                    <button
                        type="button"
                        onClick={() => navigate('/favorites')}
                        className="relative h-8 w-8 inline-flex items-center justify-center hover:bg-muted rounded-md transition-colors text-foreground"
                        title={t('nav.favorites')}
                    >
                        <Heart className="w-4 h-4" />
                        {favorites.length > 0 && (
                            <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 bg-muted text-foreground text-xs rounded-full flex items-center justify-center font-medium tabular-nums">
                                {favorites.length}
                            </span>
                        )}
                    </button>
                </div>
                <h1 className="text-2xl font-semibold text-center text-foreground mb-1.5">
                    {title ?? t('pub.search.headerDefaultTitle')}
                </h1>
                <p className="text-base text-center text-muted-foreground mb-0">
                    {subtitle ?? t('pub.search.headerDefaultSubtitle')}
                </p>
            </div>
        </header>
    );
}
