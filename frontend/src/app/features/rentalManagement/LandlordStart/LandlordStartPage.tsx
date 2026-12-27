import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Building2, Plus } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Logo } from '@/app/components/Logo';
import { getMyRentalsRequest } from '@/lib/api';

type StartState = 'loading' | 'empty' | 'error';

export function LandlordStartPage() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [state, setState] = useState<StartState>('loading');

    useEffect(() => {
        let active = true;

        const loadRentals = async () => {
            try {
                const result = await getMyRentalsRequest({ limit: 1 });
                if (!active) return;
                if (result.data.length > 0) {
                    navigate('/rental-management/dashboard', { replace: true });
                    return;
                }
                setState('empty');
            } catch {
                if (active) setState('error');
            }
        };

        void loadRentals();
        return () => {
            active = false;
        };
    }, [navigate]);

    if (state === 'loading') {
        return (
            <div className="flex min-h-dvh items-center justify-center bg-background text-sm text-muted-foreground">
                {t('ll.start.loading')}
            </div>
        );
    }

    return (
        <div className="min-h-dvh bg-background">
            <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
                <Link to="/home" aria-label={t('ll.start.homeAriaLabel')} className="rounded-md">
                    <Logo size="md" />
                </Link>
                <Link
                    to="/rental-management/dashboard"
                    className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                    {t('ll.start.goToDashboard')}
                </Link>
            </header>

            <main className="mx-auto flex min-h-[calc(100dvh-88px)] w-full max-w-4xl items-center px-5 pb-16 pt-8 sm:px-8 sm:pt-0">
                <section className="w-full" aria-labelledby="landlord-start-title">
                    <div className="max-w-2xl">
                        <p className="text-sm font-semibold text-primary">{t('ll.start.eyebrow')}</p>
                        <h1 id="landlord-start-title" className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                            {t('ll.start.title')}
                        </h1>
                        <p className="mt-3 max-w-xl text-base text-muted-foreground">
                            {t('ll.start.subtitle')}
                        </p>
                    </div>

                    <nav aria-label={t('ll.start.navAriaLabel')} className="mt-9 grid gap-4 sm:grid-cols-2">
                        <Link
                            to="/rental-management/rentals/create"
                            className="group flex min-h-36 flex-col justify-between rounded-2xl border border-primary/20 bg-primary/5 p-5 text-foreground transition-colors hover:border-primary/35 hover:bg-primary/10"
                        >
                            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-soft text-primary">
                                <Plus className="h-5 w-5" strokeWidth={2.25} />
                            </span>
                            <span className="mt-8 flex items-end justify-between gap-4">
                                <span>
                                    <span className="block text-base font-semibold text-primary">{t('ll.start.createCardTitle')}</span>
                                    <span className="mt-1 block text-sm text-muted-foreground">{t('ll.start.createCardDesc')}</span>
                                </span>
                                <ArrowRight className="mb-1 h-5 w-5 shrink-0 text-primary transition-transform group-hover:translate-x-1" />
                            </span>
                        </Link>

                        <Link
                            to="/rental-management/rentals"
                            className="group flex min-h-36 flex-col justify-between rounded-2xl border border-border bg-card p-5 text-foreground transition-colors hover:border-primary/35 hover:bg-primary-soft/40"
                        >
                            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-soft text-primary">
                                <Building2 className="h-5 w-5" />
                            </span>
                            <span className="mt-8 flex items-end justify-between gap-4">
                                <span>
                                    <span className="block text-base font-semibold">{t('ll.start.listCardTitle')}</span>
                                    <span className="mt-1 block text-sm text-muted-foreground">{t('ll.start.listCardDesc')}</span>
                                </span>
                                <ArrowRight className="mb-1 h-5 w-5 shrink-0 text-primary transition-transform group-hover:translate-x-1" />
                            </span>
                        </Link>
                    </nav>

                    {state === 'error' && (
                        <p className="mt-6 text-center text-xs text-muted-foreground">
                            {t('ll.start.errorHint')}
                        </p>
                    )}
                </section>
            </main>
        </div>
    );
}
