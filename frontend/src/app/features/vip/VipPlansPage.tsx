import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
    ArrowLeft,
    AlertCircle,
    BarChart3,
    Check,
    ChevronDown,
    Crown,
    DoorClosed,
    Gem,
    Headphones,
    Home,
    RefreshCw,
    ShieldCheck,
    Star,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import {
    createVipPurchaseRequest,
    fetchAuthMe,
    getAccessToken,
    getVipPackagesRequest,
    verifyVipPurchaseRequest,
    type VipPackageItem,
} from '@/lib/api';
import { Header } from '@/app/features/home/components';
import { trackEvent } from '@/lib/analytics';

type SupportedRole = 'TENANT' | 'LANDLORD';

function formatPrice(amount: number): string {
    return `${Math.round(amount).toLocaleString('vi-VN')} VND`;
}

interface PlanCardConfig {
    key: string;
    name: string;
    subtitle: string;
    price: number;
    priceSuffix?: string;
    isFree?: boolean;
    isPopular?: boolean;
    icon: LucideIcon;
    iconBg: string;
    iconColor: string;
    packageId?: string;
    buttonText: string;
    buttonVariant: 'current' | 'primary' | 'outline';
    features: string[];
}

export function VipPlansPage() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [activeRole, setActiveRole] = useState<SupportedRole>('LANDLORD');
    const [packages, setPackages] = useState<VipPackageItem[]>([]);
    const [loadingPackages, setLoadingPackages] = useState(true);
    const [pageError, setPageError] = useState<string | null>(null);
    const [purchasePendingId, setPurchasePendingId] = useState<string | null>(null);
    const [verifyMessage, setVerifyMessage] = useState<string | null>(null);
    const [verifyState, setVerifyState] = useState<'idle' | 'loading' | 'pending' | 'success' | 'error'>('idle');
    const [verifyOrderCode, setVerifyOrderCode] = useState<string>('');
    const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);

    const source = (searchParams.get('source') || 'direct').toLowerCase();

    useEffect(() => {
        trackEvent('vip_plans_viewed', { source });
    }, [source]);

    useEffect(() => {
        let mounted = true;
        async function bootstrapRole() {
            const token = await getAccessToken();
            if (!token) return;
            try {
                const me = await fetchAuthMe();
                const role = me?.user?.role;
                if (!mounted) return;
                if (role === 'LANDLORD') setActiveRole('LANDLORD');
                else if (role === 'TENANT') setActiveRole('TENANT');
            } catch {
                // Keep default role if auth check fails.
            }
        }

        bootstrapRole();
        return () => {
            mounted = false;
        };
    }, []);

    useEffect(() => {
        let mounted = true;
        setLoadingPackages(true);
        setPageError(null);
        getVipPackagesRequest(activeRole)
            .then((res) => {
                if (!mounted) return;
                setPackages(res.data || []);
            })
            .catch((err) => {
                if (!mounted) return;
                setPageError(err?.message || t('ten.vipPlans.loadError'));
                setPackages([]);
            })
            .finally(() => {
                if (mounted) setLoadingPackages(false);
            });

        return () => {
            mounted = false;
        };
    }, [activeRole]);

    useEffect(() => {
        let mounted = true;
        const orderCode = searchParams.get('orderCode') || searchParams.get('ordercode') || '';
        const type = (searchParams.get('type') || '').toLowerCase();
        if (!orderCode) return;

        setVerifyOrderCode(orderCode);

        if (type === 'cancel') {
            setVerifyState('error');
            setVerifyMessage(t('ten.vipPlans.cancelledMsg'));
            trackEvent('vip_verify_result', { source, status: 'cancelled' });
            return;
        }

        setVerifyState('loading');
        verifyVipPurchaseRequest(orderCode)
            .then((res) => {
                if (!mounted) return;
                const confirmed = res?.data?.confirmed === true;
                if (confirmed) {
                    setVerifyState('success');
                    setVerifyMessage(res?.message || t('ten.vipPlans.activatedMsg'));
                    trackEvent('vip_verify_result', { source, status: 'success' });
                } else {
                    setVerifyState('pending');
                    setVerifyMessage(res?.message || t('ten.vipPlans.pendingMsg'));
                    trackEvent('vip_verify_result', {
                        source,
                        status: 'not_confirmed',
                        payosStatus: res?.data?.payosStatus || 'unknown',
                    });
                }
            })
            .catch((err) => {
                if (!mounted) return;
                setVerifyState('error');
                setVerifyMessage(err?.message || t('ten.vipPlans.verifyError'));
                trackEvent('vip_verify_result', { source, status: 'error' });
            });

        return () => {
            mounted = false;
        };
    }, [searchParams, source, t]);

    const handleRetryVerify = async () => {
        if (!verifyOrderCode) return;
        setVerifyState('loading');
        try {
            const res = await verifyVipPurchaseRequest(verifyOrderCode);
            const confirmed = res?.data?.confirmed === true;
            if (confirmed) {
                setVerifyState('success');
                setVerifyMessage(res?.message || t('ten.vipPlans.activatedMsg'));
                return;
            }
            setVerifyState('pending');
            setVerifyMessage(res?.message || t('ten.vipPlans.stillPendingMsg'));
        } catch (err) {
            setVerifyState('error');
            setVerifyMessage(err instanceof Error ? err.message : t('ten.vipPlans.verifyError'));
        }
    };

    const handlePurchase = async (pkgId?: string) => {
        if (!pkgId) return;
        setPurchasePendingId(pkgId);
        trackEvent('vip_purchase_clicked', { source, packageId: pkgId });
        try {
            const token = await getAccessToken();
            if (!token) {
                trackEvent('vip_purchase_redirect_login', { source });
                navigate('/login');
                return;
            }

            const result = await createVipPurchaseRequest(pkgId);
            const checkoutUrl = result?.data?.payment?.checkoutUrl;
            if (!checkoutUrl) {
                throw new Error(t('ten.vipPlans.missingCheckoutUrl'));
            }
            window.location.href = checkoutUrl;
        } catch (err) {
            setPageError(err instanceof Error ? err.message : t('ten.vipPlans.createPaymentError'));
        } finally {
            setPurchasePendingId(null);
        }
    };

    // Construct the 3 display plans for Landlord
    const landlordPlans: PlanCardConfig[] = useMemo(() => {
        const goldPkg = packages.find((p) => p.name.includes('Vàng')) || packages[0];
        const platPkg = packages.find((p) => p.name.includes('Bạch Kim')) || packages[1];

        return [
            {
                key: 'basic',
                name: t('ten.vipPlans.plans.basicName'),
                subtitle: t('ten.vipPlans.plans.landlordBasicSubtitle'),
                price: 0,
                priceSuffix: t('ten.vipPlans.free'),
                isFree: true,
                icon: Home,
                iconBg: 'bg-blue-50',
                iconColor: 'text-primary',
                buttonText: t('ten.vipPlans.currentPlanBtn'),
                buttonVariant: 'current',
                features: [
                    t('ten.vipPlans.plans.landlordBasicF1'),
                    t('ten.vipPlans.plans.landlordBasicF2'),
                    t('ten.vipPlans.plans.landlordBasicF3'),
                    t('ten.vipPlans.plans.landlordBasicF4'),
                ],
            },
            {
                key: 'gold',
                name: goldPkg?.name || t('ten.vipPlans.plans.goldName'),
                subtitle: t('ten.vipPlans.plans.goldSubtitle'),
                price: goldPkg?.price ?? 199000,
                priceSuffix: t('ten.vipPlans.perMonth'),
                isPopular: true,
                icon: Crown,
                iconBg: 'bg-amber-100',
                iconColor: 'text-amber-500',
                packageId: goldPkg?.id,
                buttonText: t('ten.vipPlans.upgradeThisBtn'),
                buttonVariant: 'primary',
                features: [
                    t('ten.vipPlans.plans.goldF1'),
                    t('ten.vipPlans.plans.goldF2'),
                    t('ten.vipPlans.plans.goldF3'),
                    t('ten.vipPlans.plans.goldF4'),
                    t('ten.vipPlans.plans.goldF5'),
                    t('ten.vipPlans.plans.goldF6'),
                ],
            },
            {
                key: 'platinum',
                name: platPkg?.name || t('ten.vipPlans.plans.platinumName'),
                subtitle: t('ten.vipPlans.plans.platinumSubtitle'),
                price: platPkg?.price ?? 499000,
                priceSuffix: t('ten.vipPlans.perMonth'),
                icon: Gem,
                iconBg: 'bg-purple-100',
                iconColor: 'text-purple-600',
                packageId: platPkg?.id,
                buttonText: t('ten.vipPlans.upgradeNowBtn'),
                buttonVariant: 'outline',
                features: [
                    t('ten.vipPlans.plans.platinumF1'),
                    t('ten.vipPlans.plans.platinumF2'),
                    t('ten.vipPlans.plans.platinumF3'),
                    t('ten.vipPlans.plans.platinumF4'),
                    t('ten.vipPlans.plans.platinumF5'),
                    t('ten.vipPlans.plans.platinumF6'),
                    t('ten.vipPlans.plans.platinumF7'),
                ],
            },
        ];
    }, [packages, t]);

    // Construct the 3 display plans for Tenant
    const tenantPlans: PlanCardConfig[] = useMemo(() => {
        const dongPkg = packages.find((p) => p.name.includes('Đồng')) || packages[0];
        const bacPkg = packages.find((p) => p.name.includes('Bạc')) || packages[1];

        return [
            {
                key: 'basic_tenant',
                name: t('ten.vipPlans.plans.basicName'),
                subtitle: t('ten.vipPlans.plans.tenantBasicSubtitle'),
                price: 0,
                priceSuffix: t('ten.vipPlans.free'),
                isFree: true,
                icon: Home,
                iconBg: 'bg-blue-50',
                iconColor: 'text-primary',
                buttonText: t('ten.vipPlans.currentPlanBtn'),
                buttonVariant: 'current',
                features: [
                    t('ten.vipPlans.plans.tenantBasicF1'),
                    t('ten.vipPlans.plans.tenantBasicF2'),
                    t('ten.vipPlans.plans.tenantBasicF3'),
                    t('ten.vipPlans.plans.tenantBasicF4'),
                ],
            },
            {
                key: 'dong',
                name: dongPkg?.name || t('ten.vipPlans.plans.dongName'),
                subtitle: t('ten.vipPlans.plans.dongSubtitle'),
                price: dongPkg?.price ?? 49000,
                priceSuffix: t('ten.vipPlans.perMonth'),
                isPopular: true,
                icon: Crown,
                iconBg: 'bg-amber-100',
                iconColor: 'text-amber-500',
                packageId: dongPkg?.id,
                buttonText: t('ten.vipPlans.upgradeThisBtn'),
                buttonVariant: 'primary',
                features: [
                    t('ten.vipPlans.plans.dongF1'),
                    t('ten.vipPlans.plans.dongF2'),
                    t('ten.vipPlans.plans.dongF3'),
                    t('ten.vipPlans.plans.dongF4'),
                    t('ten.vipPlans.plans.dongF5'),
                    t('ten.vipPlans.plans.dongF6'),
                ],
            },
            {
                key: 'bac',
                name: bacPkg?.name || t('ten.vipPlans.plans.bacName'),
                subtitle: t('ten.vipPlans.plans.bacSubtitle'),
                price: bacPkg?.price ?? 99000,
                priceSuffix: t('ten.vipPlans.per2Months'),
                icon: Gem,
                iconBg: 'bg-purple-100',
                iconColor: 'text-purple-600',
                packageId: bacPkg?.id,
                buttonText: t('ten.vipPlans.upgradeNowBtn'),
                buttonVariant: 'outline',
                features: [
                    t('ten.vipPlans.plans.bacF1'),
                    t('ten.vipPlans.plans.bacF2'),
                    t('ten.vipPlans.plans.bacF3'),
                    t('ten.vipPlans.plans.bacF4'),
                    t('ten.vipPlans.plans.bacF5'),
                    t('ten.vipPlans.plans.bacF6'),
                ],
            },
        ];
    }, [packages, t]);

    const activePlans = activeRole === 'LANDLORD' ? landlordPlans : tenantPlans;

    const faqs = useMemo(() => [
        { q: t('ten.vipPlans.faq.q1'), a: t('ten.vipPlans.faq.a1') },
        { q: t('ten.vipPlans.faq.q2'), a: t('ten.vipPlans.faq.a2') },
        { q: t('ten.vipPlans.faq.q3'), a: t('ten.vipPlans.faq.a3') },
        { q: t('ten.vipPlans.faq.q4'), a: t('ten.vipPlans.faq.a4') },
        { q: t('ten.vipPlans.faq.q5'), a: t('ten.vipPlans.faq.a5') },
    ], [t]);

    return (
        <div className="min-h-dvh bg-[#f8faff] text-slate-800 flex flex-col font-sans">
            <Header onLogin={() => navigate('/login')} onRegister={() => navigate('/register')} />

            <main className="max-w-7xl mx-auto px-4 sm:px-6.5 py-6 sm:py-8 flex-1 w-full">
                {/* Header Top Section */}
                <section className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-6">
                    <div>
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-primary text-xs font-semibold mb-2.5">
                            <Crown className="w-3.5 h-3.5" />
                            <span>{t('ten.vipPlans.badge')}</span>
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 m-0">
                            {t('ten.vipPlans.title')}
                        </h1>
                        <p className="mt-1.5 text-xs sm:text-sm text-slate-500 max-w-3xl leading-relaxed m-0">
                            {t('ten.vipPlans.subtitle', {
                                role: activeRole === 'LANDLORD' ? t('ten.vipPlans.roleLandlord') : t('ten.vipPlans.roleTenant'),
                            })}
                        </p>
                    </div>

                    <div className="inline-flex gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200/80 shrink-0 self-start md:self-auto">
                        <button
                            type="button"
                            onClick={() => {
                                setActiveRole('TENANT');
                                trackEvent('vip_role_tab_selected', { source, role: 'TENANT' });
                            }}
                            className={`h-9 px-4 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                                activeRole === 'TENANT'
                                    ? 'bg-white text-slate-900 shadow-sm'
                                    : 'text-slate-500 hover:text-slate-900'
                            }`}
                        >
                            {t('ten.vipPlans.tabTenant')}
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setActiveRole('LANDLORD');
                                trackEvent('vip_role_tab_selected', { source, role: 'LANDLORD' });
                            }}
                            className={`h-9 px-4 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                                activeRole === 'LANDLORD'
                                    ? 'bg-white text-slate-900 shadow-sm'
                                    : 'text-slate-500 hover:text-slate-900'
                            }`}
                        >
                            {t('ten.vipPlans.tabLandlord')}
                        </button>
                    </div>
                </section>

                {verifyMessage && (
                    <section
                        className={`mb-6 rounded-2xl p-4 border ${
                            verifyState === 'success'
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                : verifyState === 'loading' || verifyState === 'pending'
                                    ? 'bg-blue-50 border-blue-200 text-blue-800'
                                    : 'bg-amber-50 border-amber-200 text-amber-800'
                        }`}
                    >
                        <p className="text-sm font-semibold m-0">{verifyMessage}</p>
                        {verifyState === 'pending' && (
                            <button
                                type="button"
                                onClick={() => void handleRetryVerify()}
                                className="mt-2.5 h-8 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer shadow-sm"
                            >
                                {t('ten.vipPlans.retryVerify')}
                            </button>
                        )}
                    </section>
                )}

                {pageError && (
                    <section className="mb-6 rounded-2xl bg-red-50 border border-red-200 text-red-700 p-4 flex items-center gap-2">
                        <AlertCircle className="w-5 h-5 shrink-0" />
                        <p className="text-sm font-medium m-0">{pageError}</p>
                    </section>
                )}

                {/* 3 Pricing Cards Grid */}
                <section className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 items-stretch">
                    {loadingPackages && (
                        <div className="col-span-full rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500 flex items-center justify-center gap-2.5 shadow-sm">
                            <RefreshCw className="w-5 h-5 animate-spin text-primary" />
                            <span>{t('ten.vipPlans.loadingPackages')}</span>
                        </div>
                    )}

                    {!loadingPackages &&
                        activePlans.map((plan) => {
                            const isPending = purchasePendingId === plan.packageId;
                            const PlanIcon = plan.icon;

                            return (
                                <article
                                    key={plan.key}
                                    className={`relative flex flex-col justify-between rounded-2xl bg-white p-6 transition-all ${
                                        plan.isPopular
                                            ? 'border-2 border-primary shadow-md ring-4 ring-primary/5'
                                            : 'border border-slate-200 shadow-sm hover:shadow-md'
                                    }`}
                                >
                                    {plan.isPopular && (
                                        <div className="absolute top-4 right-4 px-3 py-1 rounded-full bg-primary text-white text-[11px] font-bold tracking-wide shadow-sm">
                                            {t('ten.vipPlans.popular')}
                                        </div>
                                    )}

                                    <div>
                                        {/* Icon & Title */}
                                        <div className="flex items-center gap-3 mb-4">
                                            <div
                                                className={`w-11 h-11 rounded-xl ${plan.iconBg} ${plan.iconColor} flex items-center justify-center shrink-0 shadow-sm`}
                                            >
                                                <PlanIcon className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <h2 className="text-base font-bold text-slate-900 m-0">
                                                    {plan.name}
                                                </h2>
                                                <p className="text-xs text-slate-500 mt-0.5 m-0">
                                                    {plan.subtitle}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Price */}
                                        <div className="flex items-baseline gap-2 mb-6">
                                            <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight tabular-nums">
                                                {formatPrice(plan.price)}
                                            </span>
                                            {plan.priceSuffix && (
                                                <span className="text-xs sm:text-sm font-medium text-slate-400">
                                                    {plan.priceSuffix}
                                                </span>
                                            )}
                                        </div>

                                        {/* Action Button */}
                                        {plan.buttonVariant === 'current' ? (
                                            <button
                                                type="button"
                                                disabled
                                                className="w-full h-11 rounded-xl border border-blue-200 bg-white text-primary font-semibold text-sm cursor-default"
                                            >
                                                {plan.buttonText}
                                            </button>
                                        ) : plan.buttonVariant === 'primary' ? (
                                            <button
                                                type="button"
                                                onClick={() => handlePurchase(plan.packageId)}
                                                disabled={isPending}
                                                className="w-full h-11 rounded-xl bg-primary hover:bg-primary-hover text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-60"
                                            >
                                                <Crown className="w-4 h-4" />
                                                <span>{isPending ? t('ten.vipPlans.creatingPayment') : plan.buttonText}</span>
                                            </button>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => handlePurchase(plan.packageId)}
                                                disabled={isPending}
                                                className="w-full h-11 rounded-xl border border-primary text-primary hover:bg-primary-soft bg-white font-semibold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                                            >
                                                <span>{isPending ? t('ten.vipPlans.creatingPayment') : plan.buttonText}</span>
                                            </button>
                                        )}

                                        {/* Feature Checklist */}
                                        <ul className="mt-6 space-y-3.5 text-xs sm:text-sm text-slate-600 list-none p-0">
                                            {plan.features.map((feat, idx) => (
                                                <li key={idx} className="flex items-start gap-2.5">
                                                    <span className="w-4 h-4 rounded-full bg-blue-50 text-primary flex items-center justify-center shrink-0 mt-0.5">
                                                        <Check className="w-3 h-3 stroke-[3]" />
                                                    </span>
                                                    <span className="leading-snug text-slate-700">{feat}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </article>
                            );
                        })}
                </section>

                {/* Bottom Section: Feature Comparison Table & FAQ */}
                <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Left 7 cols: Feature comparison */}
                    <div className="lg:col-span-7 xl:col-span-8 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm overflow-hidden flex flex-col justify-between">
                        <div>
                            {/* Table Header */}
                            <div className="grid grid-cols-4 items-center pb-4 border-b border-slate-100 text-xs sm:text-sm font-bold text-slate-900">
                                <span className="col-span-1">{t('ten.vipPlans.compare.title')}</span>
                                <span className="text-center font-semibold text-slate-600">{t('ten.vipPlans.compare.basic')}</span>
                                <span className="text-center font-bold text-primary">{t('ten.vipPlans.compare.gold')}</span>
                                <span className="text-center font-semibold text-slate-800">{t('ten.vipPlans.compare.platinum')}</span>
                            </div>

                            {/* Table Rows */}
                            {(
                                [
                                    [Home, t('ten.vipPlans.compare.maxProperties'), '3', '10', t('ten.vipPlans.compare.unlimited')],
                                    [DoorClosed, t('ten.vipPlans.compare.maxRooms'), '15', t('ten.vipPlans.compare.unlimited'), t('ten.vipPlans.compare.unlimited')],
                                    [Star, t('ten.vipPlans.compare.priorityDisplay'), '—', '✓', '✓'],
                                    [ShieldCheck, t('ten.vipPlans.compare.verifiedBadge'), '—', '✓', '✓'],
                                    [BarChart3, t('ten.vipPlans.compare.analytics'), t('ten.vipPlans.compare.valBasic'), t('ten.vipPlans.compare.valAdvanced'), t('ten.vipPlans.compare.valPro')],
                                    [Headphones, t('ten.vipPlans.compare.support'), t('ten.vipPlans.compare.valBasic'), t('ten.vipPlans.compare.valPriority'), '24/7'],
                                ] as [LucideIcon, string, string, string, string][]
                            ).map(([FeatureIcon, label, basic, gold, platinum], rIdx) => {
                                return (
                                    <div
                                        key={rIdx}
                                        className="grid grid-cols-4 items-center py-3.5 border-b border-slate-100 text-xs sm:text-sm text-slate-600 last:border-b-0"
                                    >
                                        <span className="flex items-center gap-2.5 font-medium text-slate-700">
                                            <FeatureIcon className="w-4 h-4 text-slate-400 shrink-0" />
                                            <span>{label}</span>
                                        </span>
                                        <span className="text-center text-slate-600 font-medium">{basic}</span>
                                        <span className="text-center font-bold text-primary bg-blue-50/50 py-1.5 rounded-lg flex items-center justify-center">
                                            {gold === '✓' ? (
                                                <Check className="w-4 h-4 text-primary stroke-[3]" />
                                            ) : (
                                                gold
                                            )}
                                        </span>
                                        <span className="text-center font-semibold text-slate-800 flex items-center justify-center">
                                            {platinum === '✓' ? (
                                                <Check className="w-4 h-4 text-primary stroke-[3]" />
                                            ) : (
                                                platinum
                                            )}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Right 5 cols: FAQ */}
                    <div className="lg:col-span-5 xl:col-span-4 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm flex flex-col justify-between">
                        <div>
                            <h2 className="text-base font-bold text-slate-900 mb-4 m-0">
                                {t('ten.vipPlans.faq.title')}
                            </h2>

                            <div className="divide-y divide-slate-100">
                                {faqs.map((faq, idx) => {
                                    const isOpen = openFaqIndex === idx;
                                    return (
                                        <div key={idx} className="py-3 first:pt-0 last:pb-0">
                                            <button
                                                type="button"
                                                onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                                                className="w-full flex items-center justify-between gap-3 text-left text-xs sm:text-sm font-medium text-slate-700 hover:text-primary transition-colors cursor-pointer"
                                            >
                                                <span>{faq.q}</span>
                                                <ChevronDown
                                                    className={`w-4 h-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                                                        isOpen ? 'rotate-180 text-primary' : ''
                                                    }`}
                                                />
                                            </button>
                                            {isOpen && (
                                                <p className="mt-2 text-xs text-slate-500 leading-relaxed pr-2 m-0 animate-fadeIn">
                                                    {faq.a}
                                                </p>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Banner Cần tư vấn thêm */}
                        <div className="mt-6 flex items-center justify-between gap-3 rounded-xl bg-blue-50/70 p-3.5 border border-blue-100/60">
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="w-9 h-9 rounded-full bg-white text-primary flex items-center justify-center shadow-sm shrink-0">
                                    <Headphones className="w-4 h-4" />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-xs font-bold text-slate-900 m-0 truncate">
                                        {t('ten.vipPlans.faq.needHelp')}
                                    </p>
                                    <p className="text-[11px] text-slate-500 m-0 truncate">
                                        {t('ten.vipPlans.faq.needHelpDesc')}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    window.open('tel:19001234', '_blank');
                                }}
                                className="h-8 px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-sm transition-colors shrink-0 cursor-pointer"
                            >
                                {t('ten.vipPlans.faq.contactNow')}
                            </button>
                        </div>
                    </div>
                </section>

                {/* Bottom Back Nav */}
                <div className="mt-8 flex items-center justify-between text-xs sm:text-sm">
                    <Link
                        to="/vip-management"
                        className="text-primary hover:text-primary-hover font-semibold inline-flex items-center gap-1.5 no-underline"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        <span>{t('ten.vipPlans.backToStatus')}</span>
                    </Link>
                    <Link
                        to="/rooms"
                        className="text-slate-500 hover:text-slate-800 transition-colors no-underline font-medium"
                    >
                        {t('ten.vipPlans.backToRooms')}
                    </Link>
                </div>
            </main>
        </div>
    );
}
