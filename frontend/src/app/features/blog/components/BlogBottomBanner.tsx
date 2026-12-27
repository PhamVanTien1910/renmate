import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ShoppingBag, ExternalLink } from 'lucide-react';
import { showToast } from '@/app/components/Toast';
import { getBottomLeaderboardAd } from './blog-static-data';

export function BlogBottomBanner() {
    const { t } = useTranslation();
    const ad = useMemo(() => getBottomLeaderboardAd(t), [t]);

    const handleClick = () => {
        showToast(t('pub.blog.adPartnerToast', { sponsor: ad.sponsor, domain: ad.domain }), 'info');
    };

    return (
        <aside
            aria-label={`${ad.badgeLabel} ${ad.sponsor}`}
            className="mt-10 bg-card border border-border rounded-xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5"
        >
            <div className="flex items-start gap-4 max-w-2xl">
                <div className="w-11 h-11 rounded-lg bg-primary-soft text-primary flex items-center justify-center shrink-0">
                    <ShoppingBag className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base sm:text-lg font-semibold text-foreground m-0">
                            {ad.title}
                        </h2>
                        {ad.highlight && (
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-price text-white">
                                {ad.highlight}
                            </span>
                        )}
                    </div>
                    <p className="text-xs sm:text-sm text-muted-foreground m-0 leading-relaxed">
                        {ad.description}
                    </p>
                    <div className="text-[11px] text-muted-foreground pt-0.5">
                        {ad.badgeLabel} · {ad.domain}
                    </div>
                </div>
            </div>

            <button
                type="button"
                onClick={handleClick}
                className="h-9 px-4 rounded-lg bg-foreground hover:opacity-90 text-background text-xs sm:text-sm font-semibold transition-opacity inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
            >
                <span>{ad.ctaLabel}</span>
                <ExternalLink className="w-3.5 h-3.5" />
            </button>
        </aside>
    );
}
