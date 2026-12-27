import { useTranslation } from 'react-i18next';
import {
    Truck,
    Wifi,
    LampDesk,
    Briefcase,
    ShoppingBag,
    ExternalLink,
} from 'lucide-react';
import { showToast } from '@/app/components/Toast';
import type { MockAdBanner } from './blog-static-data';

function AdIcon({ name, className }: { name: MockAdBanner['iconName']; className: string }) {
    switch (name) {
        case 'truck':
            return <Truck className={className} />;
        case 'wifi':
            return <Wifi className={className} />;
        case 'lamp':
            return <LampDesk className={className} />;
        case 'briefcase':
            return <Briefcase className={className} />;
        case 'bag':
            return <ShoppingBag className={className} />;
    }
}

const VARIANT_CLASSES: Record<
    MockAdBanner['variant'],
    {
        container: string;
        iconBox: string;
        title: string;
        desc: string;
        badge: string;
        highlight: string;
        cta: string;
        meta: string;
    }
> = {
    emerald: {
        container: 'bg-[#065F46] border border-[#047857] text-white',
        iconBox: 'bg-white/15 text-white',
        title: 'text-white',
        desc: 'text-white/90',
        badge: 'bg-white/15 text-white/95',
        highlight: 'bg-[#FBBF24] text-[#111827]',
        cta: 'bg-white text-[#065F46] hover:bg-emerald-50',
        meta: 'text-white/75 border-white/15',
    },
    dark: {
        container: 'bg-[#18181B] border border-[#27272A] text-white',
        iconBox: 'bg-white/10 text-amber-300',
        title: 'text-white',
        desc: 'text-zinc-200',
        badge: 'bg-white/10 text-zinc-200',
        highlight: 'bg-[#EA580C] text-white',
        cta: 'bg-white text-[#18181B] hover:bg-zinc-100',
        meta: 'text-zinc-400 border-white/10',
    },
    indigo: {
        container: 'bg-[#EEF2FF] border border-[#C7D2FE] text-[#1E1B4B]',
        iconBox: 'bg-[#4338CA] text-white',
        title: 'text-[#1E1B4B]',
        desc: 'text-[#312E81]',
        badge: 'bg-white/80 text-[#3730A3]',
        highlight: 'bg-[#4338CA] text-white',
        cta: 'bg-[#3730A3] text-white hover:bg-[#312E81]',
        meta: 'text-[#4338CA] border-[#C7D2FE]',
    },
    light: {
        container: 'bg-card border border-border text-foreground',
        iconBox: 'bg-primary-soft text-primary',
        title: 'text-foreground',
        desc: 'text-muted-foreground',
        badge: 'bg-muted text-muted-foreground',
        highlight: 'bg-price text-white',
        cta: 'bg-foreground text-background hover:opacity-90',
        meta: 'text-muted-foreground border-border',
    },
};

export function BlogAdCard({ ad }: { ad: MockAdBanner }) {
    const { t } = useTranslation();
    const styles = VARIANT_CLASSES[ad.variant];

    const handleClick = () => {
        showToast(t('pub.blog.adPartnerToast', { sponsor: ad.sponsor, domain: ad.domain }), 'info');
    };

    return (
        <aside
            aria-label={`${ad.badgeLabel} ${ad.sponsor}`}
            className={`rounded-xl p-4 flex flex-col ${styles.container}`}
        >
            <div className="flex items-start justify-between gap-2 mb-3">
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${styles.iconBox}`}>
                    <AdIcon name={ad.iconName} className="w-4.5 h-4.5" />
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                    {ad.highlight && (
                        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${styles.highlight}`}>
                            {ad.highlight}
                        </span>
                    )}
                    <span className={`text-[10px] font-medium px-2 py-0.5 rounded-md ${styles.badge}`}>
                        {ad.badgeLabel}
                    </span>
                </div>
            </div>

            <h2 className={`text-sm sm:text-[15px] font-semibold leading-snug m-0 ${styles.title}`}>
                {ad.title}
            </h2>
            <p className={`text-xs mt-1.5 mb-3.5 leading-relaxed ${styles.desc}`}>
                {ad.description}
            </p>

            <button
                type="button"
                onClick={handleClick}
                className={`w-full h-8.5 px-3 rounded-lg text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer ${styles.cta}`}
            >
                <span>{ad.ctaLabel}</span>
                <ExternalLink className="w-3.5 h-3.5" />
            </button>

            <div className={`mt-3 pt-2 border-t flex items-center justify-between text-[11px] ${styles.meta}`}>
                <span className="truncate">{ad.sponsor}</span>
                <span className="shrink-0 font-medium">{ad.domain}</span>
            </div>
        </aside>
    );
}
