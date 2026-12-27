import { useTranslation } from 'react-i18next';
import { ShieldCheck, BadgeCheck, Sparkles, CheckCircle2 } from 'lucide-react';

export function WhyRentMate() {
    const { t } = useTranslation();

    const pillars = [
        {
            icon: ShieldCheck,
            title: t('home.whyPayment'),
            desc: t('home.whyPaymentDesc'),
            highlights: [
                t('pub.home.whyPaymentHighlight1'),
                t('pub.home.whyPaymentHighlight2'),
            ],
        },
        {
            icon: BadgeCheck,
            title: t('home.whyVerified'),
            desc: t('home.whyVerifiedDesc'),
            highlights: [
                t('pub.home.whyVerifiedHighlight1'),
                t('pub.home.whyVerifiedHighlight2'),
            ],
        },
        {
            icon: Sparkles,
            title: t('home.whyAI'),
            desc: t('home.whyAIDesc'),
            highlights: [
                t('pub.home.whyAIHighlight1'),
                t('pub.home.whyAIHighlight2'),
            ],
        },
    ];

    return (
        <section className="py-12 border-t border-border bg-card/40">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Header */}
                <div className="max-w-2xl mb-8">
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                        {t('home.whyRentMateTitle')}
                    </h2>
                    <p className="text-sm text-muted-foreground mt-1.5">
                        {t('home.whyRentMateSubtitle')}
                    </p>
                </div>

                {/* 3 Pillars Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {pillars.map((item) => {
                        const Icon = item.icon;
                        return (
                            <div
                                key={item.title}
                                className="bg-card border border-border hover:border-primary/40 rounded-xl p-5 sm:p-6 flex flex-col justify-between transition-colors"
                            >
                                <div>
                                    <div className="w-10 h-10 rounded-lg bg-primary-soft text-primary flex items-center justify-center mb-4">
                                        <Icon className="w-5 h-5" />
                                    </div>
                                    <h3 className="text-base font-bold text-foreground">
                                        {item.title}
                                    </h3>
                                    <p className="text-xs sm:text-sm text-muted-foreground mt-1.5 leading-relaxed">
                                        {item.desc}
                                    </p>
                                </div>

                                <div className="mt-5 pt-4 border-t border-border/60 space-y-2">
                                    {item.highlights.map((point) => (
                                        <div key={point} className="flex items-center gap-2 text-xs text-foreground font-medium">
                                            <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0" />
                                            <span>{point}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
