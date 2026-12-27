import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import {
    Crown,
    CheckCircle2,
    Clock,
    RefreshCw,
    ShieldCheck,
    Zap,
    Star,
    Eye,
    MessageCircle,
    Search,
    ChevronRight,
    AlertCircle,
    Wallet,
} from 'lucide-react';
import { getMyVipStatusRequest, getVipPackagesRequest, createVipPurchaseRequest, type VipStatusData, type VipPurchaseHistory, type VipPackageItem } from '@/lib/api';
import { useAuth } from '@/app/context/useAuth';
import { Header } from '@/app/features/home/components';

function formatDate(dateStr: string | null | undefined, lang: string): string {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString(lang === 'en' ? 'en-US' : 'vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    });
}

function formatPrice(amount: number): string {
    return `${Math.round(amount).toLocaleString('vi-VN')} VND`;
}

function formatDuration(days: number, t: (k: string, o?: Record<string, unknown>) => string): string {
    if (days % 30 === 0) return `${days / 30} ${t('vip.months')}`;
    return `${days} ${t('vip.days')}`;
}

const TENANT_BENEFIT_KEYS = [
    { icon: Search, key: 'aiImageSearch' },
    { icon: Eye, key: 'viewContact' },
    { icon: Star, key: 'priorityRecommend' },
    { icon: MessageCircle, key: 'unlimitedChat' },
    { icon: ShieldCheck, key: 'vipBadge' },
];

const LANDLORD_BENEFIT_KEYS = [
    { icon: Star, key: 'postMore' },
    { icon: Eye, key: 'priorityDisplay' },
    { icon: ShieldCheck, key: 'verifiedBadge' },
    { icon: Zap, key: 'analytics' },
    { icon: MessageCircle, key: 'instantNotify' },
    { icon: Search, key: 'aiSearch' },
];

interface PackageCardProps {
    pkg: VipPackageItem;
    onBuy: (pkg: VipPackageItem) => void;
    loading: boolean;
    isRenewal?: boolean;
}

function PackageCard({ pkg, onBuy, loading, isRenewal }: PackageCardProps) {
    const { t } = useTranslation();
    const pricePerMonth = pkg.durationDays >= 30
        ? Math.round(pkg.price / (pkg.durationDays / 30))
        : pkg.price;

    return (
        <div data-ui className={`flex flex-col rounded-xl border p-5 sm:p-6 transition-colors ${
            isRenewal
                ? 'border-primary/70 bg-primary/[0.03]'
                : 'border-border bg-card hover:border-primary/30'
        }`}>
            <div className="flex items-start justify-between gap-2.5">
                <h3 className="text-base font-semibold text-foreground m-0">{pkg.name}</h3>
                {isRenewal && (
                    <span className="shrink-0 bg-primary-soft text-primary text-xs font-semibold px-2.5 py-0.5 rounded-full">
                        {t('vip.popularRenewal')}
                    </span>
                )}
            </div>
            {pkg.description && (
                <p className="text-xs sm:text-sm text-muted-foreground mt-1.5 mb-0 line-clamp-2 leading-relaxed">
                    {pkg.description}
                </p>
            )}
            <div className="my-5 flex-1">
                <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
                    {formatPrice(pkg.price)}
                </div>
                <div className="text-xs text-muted-foreground mt-1 flex items-center justify-between gap-2">
                    <span>{formatDuration(pkg.durationDays, t)}</span>
                    {pkg.durationDays >= 60 && (
                        <span className="tabular-nums">
                            ≈ {formatPrice(pricePerMonth)}{t('vip.perMonth')}
                        </span>
                    )}
                </div>
            </div>
            <button
                type="button"
                onClick={() => onBuy(pkg)}
                disabled={loading}
                className={`w-full h-9 px-4 rounded-lg text-xs sm:text-sm font-semibold transition-colors disabled:opacity-50 cursor-pointer ${
                    isRenewal
                        ? 'bg-primary hover:bg-primary-hover text-white'
                        : 'border border-border bg-card text-foreground hover:bg-muted'
                }`}
            >
                {loading ? (
                    <span className="inline-flex items-center justify-center gap-2">
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        {t('vip.processing')}
                    </span>
                ) : (
                    t('vip.renewNowBtn')
                )}
            </button>
        </div>
    );
}

function PurchaseStatusBadge({ isActive }: { isActive: boolean }) {
    const { t } = useTranslation();
    return (
        <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
            isActive ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400' : 'bg-muted text-muted-foreground'
        }`}>
            {isActive ? t('vip.currentPackage') : t('vip.expiredPackage')}
        </span>
    );
}

function PurchaseRow({ p }: { p: VipPurchaseHistory }) {
    const { t, i18n } = useTranslation();
    const isActive = new Date(p.endDate) > new Date();
    return (
        <div data-ui className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-muted/40 hover:bg-muted/60 transition-colors">
            <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate m-0">{p.packageName}</p>
                <p className="text-xs text-muted-foreground tabular-nums mt-0.5 mb-0">
                    {formatDate(p.startDate, i18n.language)} → {formatDate(p.endDate, i18n.language)}
                    <span className="ml-1.5">· {formatDuration(p.durationDays, t)}</span>
                </p>
            </div>
            <div className="text-right shrink-0">
                <div className="text-sm font-semibold text-foreground tabular-nums">{formatPrice(p.pricePaid)}</div>
                <div className="mt-1">
                    <PurchaseStatusBadge isActive={isActive} />
                </div>
            </div>
        </div>
    );
}

export function VipManagementPage() {
    const navigate = useNavigate();
    const { t, i18n } = useTranslation();
    const { user, refreshUser } = useAuth();

    const [status, setStatus] = useState<VipStatusData | null>(null);
    const [loadingStatus, setLoadingStatus] = useState(true);
    const [packages, setPackages] = useState<VipPackageItem[]>([]);
    const [loadingPackages, setLoadingPackages] = useState(true);
    const [buyingId, setBuyingId] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const userRole = (user?.role as 'TENANT' | 'LANDLORD') || 'TENANT';
    const benefitKeys = userRole === 'LANDLORD' ? LANDLORD_BENEFIT_KEYS : TENANT_BENEFIT_KEYS;

    useEffect(() => {
        setLoadingStatus(true);
        getMyVipStatusRequest()
            .then((r) => setStatus(r.data))
            .catch(() => setStatus(null))
            .finally(() => setLoadingStatus(false));
    }, []);

    useEffect(() => {
        setLoadingPackages(true);
        getVipPackagesRequest(userRole)
            .then((r) => setPackages(r.data || []))
            .catch(() => setPackages([]))
            .finally(() => setLoadingPackages(false));
    }, [userRole]);

    const handleBuy = async (pkg: VipPackageItem) => {
        setBuyingId(pkg.id);
        setError(null);
        try {
            const res = await createVipPurchaseRequest(pkg.id);
            const checkoutUrl = res?.data?.payment?.checkoutUrl;
            if (checkoutUrl) {
                window.location.href = checkoutUrl;
            } else {
                setError(res?.message || t('common.error'));
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : t('common.error'));
        } finally {
            setBuyingId(null);
        }
    };

    const now = new Date();
    const expiryDate = status?.vipExpiresAt ? new Date(status.vipExpiresAt) : null;
    const isVipActive = status?.isVip === true && expiryDate && expiryDate > now;
    const daysLeft = status?.daysRemaining ?? 0;

    const urgencyColor =
        daysLeft > 30 ? 'text-foreground' :
        daysLeft > 7 ? 'text-amber-700 dark:text-amber-400' :
        'text-red-700 dark:text-red-400';

    return (
        <div className="min-h-dvh bg-background text-foreground flex flex-col font-sans">
            <Header />
            <main className="max-w-7xl mx-auto px-4 sm:px-6.5 py-6 flex-1 w-full">
                {/* Clean golden ratio title bar */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                    <div>
                        <h1 className="text-xl sm:text-[1.375rem] font-semibold tracking-tight text-foreground m-0">
                            {t('vip.managementTitle')}
                        </h1>
                        <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 mb-0 max-w-xl">
                            {t('vip.managementSubtitle')}
                        </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                        <button
                            type="button"
                            onClick={() => {
                                setLoadingStatus(true);
                                Promise.all([
                                    getMyVipStatusRequest().then((r) => setStatus(r.data)).catch(() => {}),
                                    refreshUser(),
                                ]).finally(() => setLoadingStatus(false));
                            }}
                            className="inline-flex items-center gap-1.5 h-8 px-3 text-xs sm:text-sm font-medium text-foreground bg-card hover:bg-muted rounded-md border border-border transition-colors cursor-pointer"
                        >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>{t('vip.refreshStatus')}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => navigate('/wallet')}
                            className="inline-flex items-center gap-1.5 h-8 px-3 text-xs sm:text-sm font-medium text-foreground bg-card hover:bg-muted rounded-md border border-border transition-colors cursor-pointer"
                        >
                            <Wallet className="w-3.5 h-3.5" />
                            <span>{t('vip.viewWallet')}</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                    </div>
                </div>

                {/* Golden Ratio Split 61.8% / 38.2% */}
                <div className="grid-phi items-start">
                    {/* Main Column (61.8%) */}
                    <div className="space-y-6 min-w-0">
                        {/* VIP Hero Status Card */}
                        <div data-ui className={`rounded-xl p-5 sm:p-6 border transition-colors ${
                            isVipActive ? 'border-primary/25 bg-primary/[0.03]' : 'border-border bg-card'
                        }`}>
                            {loadingStatus ? (
                                <div className="h-16 flex items-center justify-center text-sm text-muted-foreground gap-2">
                                    <RefreshCw className="w-4 h-4 animate-spin" />
                                    <span>{t('vip.loading')}</span>
                                </div>
                            ) : isVipActive ? (
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                            <span className="text-base sm:text-lg font-semibold text-foreground">
                                                {t('vip.activeStatus')}
                                            </span>
                                            <span className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 text-xs font-semibold px-2.5 py-0.5 rounded-full">
                                                VIP Active
                                            </span>
                                        </div>
                                        <p className="text-xs sm:text-sm text-muted-foreground m-0">
                                            {t('vip.expiresOn')}{' '}
                                            <span className="font-semibold text-foreground tabular-nums">
                                                {formatDate(status?.vipExpiresAt, i18n.language)}
                                            </span>
                                        </p>
                                        <p className={`text-xs sm:text-sm m-0 pt-0.5 flex items-center gap-1.5 ${daysLeft <= 7 ? 'text-amber-700 dark:text-amber-400 font-semibold' : 'text-muted-foreground'}`}>
                                            <Clock className="w-3.5 h-3.5" />
                                            <span>
                                                {daysLeft <= 7
                                                    ? t('vip.expiringSoonWarning', { n: daysLeft })
                                                    : t('vip.daysOk', { n: daysLeft })}
                                            </span>
                                        </p>
                                    </div>

                                    <Link
                                        to="/vip-plans"
                                        className="shrink-0 inline-flex items-center gap-1.5 h-9 px-4 bg-primary hover:bg-primary-hover text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors no-underline cursor-pointer"
                                    >
                                        <RefreshCw className="w-3.5 h-3.5" />
                                        <span>{t('ten.vipPlans.renewVipBtn')}</span>
                                    </Link>
                                </div>
                            ) : (
                                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                            <span className="text-base sm:text-lg font-semibold text-foreground">
                                                {status?.purchases?.length ? t('vip.expiredStatus') : t('vip.noVipStatus')}
                                            </span>
                                            <span className="bg-muted text-muted-foreground text-xs font-semibold px-2.5 py-0.5 rounded-full">
                                                Standard
                                            </span>
                                        </div>
                                        <p className="text-xs sm:text-sm text-muted-foreground m-0 max-w-lg leading-relaxed">
                                            {status?.purchases?.length
                                                ? t('vip.expiredOn', { date: formatDate(status.vipExpiresAt, i18n.language) })
                                                : t('vip.upgradeDesc')}
                                        </p>
                                    </div>
                                    <Link
                                        to="/vip-plans"
                                        className="shrink-0 inline-flex items-center gap-1.5 h-9 px-4 bg-primary hover:bg-primary-hover text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors no-underline cursor-pointer"
                                    >
                                        <Crown className="w-4 h-4" />
                                        <span>{t('vip.buyVip')}</span>
                                    </Link>
                                </div>
                            )}
                        </div>

                        {/* Packages to choose / renew */}
                        <div>
                            <div className="flex items-center justify-between mb-3.5">
                                <h2 className="text-base sm:text-lg font-semibold tracking-tight text-foreground m-0">
                                    {isVipActive ? t('vip.renewVip') : t('vip.choosePackage')}
                                </h2>
                                <Link
                                    to="/vip-plans"
                                    className="text-xs sm:text-sm font-medium text-primary hover:text-primary-hover flex items-center gap-1 no-underline"
                                >
                                    <span>{t('vip.viewAll')}</span>
                                    <ChevronRight className="w-3.5 h-3.5" />
                                </Link>
                            </div>

                            {error && (
                                <div className="mb-4 bg-red-500/10 text-red-700 dark:text-red-400 text-xs sm:text-sm rounded-lg px-3.5 py-2.5 flex items-center gap-2">
                                    <AlertCircle className="w-4 h-4 shrink-0" />
                                    <span>{error}</span>
                                </div>
                            )}

                            {loadingPackages ? (
                                <div data-ui className="py-8 bg-card rounded-xl border border-border text-muted-foreground text-sm flex items-center justify-center gap-2">
                                    <RefreshCw className="w-4 h-4 animate-spin" />
                                    <span>{t('vip.loadingPackages')}</span>
                                </div>
                            ) : packages.length === 0 ? (
                                <div data-ui className="py-8 text-center bg-card rounded-xl border border-border text-muted-foreground text-sm">
                                    {t('vip.noPackages')}
                                </div>
                            ) : (
                                <div className="grid sm:grid-cols-2 gap-4">
                                    {packages.slice(0, 2).map((pkg, i) => (
                                        <PackageCard
                                            key={pkg.id}
                                            pkg={pkg}
                                            onBuy={handleBuy}
                                            loading={buyingId === pkg.id}
                                            isRenewal={i === 0}
                                        />
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Purchase History */}
                        <div data-ui className="bg-card rounded-xl border border-border p-5">
                            <h2 className="text-base sm:text-lg font-semibold tracking-tight text-foreground mb-3.5 m-0">
                                {t('vip.purchaseHistory')}
                            </h2>
                            {loadingStatus ? (
                                <div className="py-4 text-muted-foreground text-sm flex items-center gap-2">
                                    <RefreshCw className="w-4 h-4 animate-spin" />
                                    <span>{t('vip.loadingHistory')}</span>
                                </div>
                            ) : !status?.purchases?.length ? (
                                <p className="py-4 text-muted-foreground text-xs sm:text-sm m-0">
                                    {t('vip.noHistory')}
                                </p>
                            ) : (
                                <div className="space-y-2">
                                    {status.purchases.map((p) => (
                                        <PurchaseRow key={p.id} p={p} />
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Side Column (38.2%) */}
                    <div className="space-y-5">
                        {/* Stats Panel */}
                        <div data-ui className="bg-card rounded-xl border border-border p-4 space-y-3">
                            <div className="grid grid-cols-2 gap-3">
                                <div className="p-3.5 rounded-lg bg-muted/40">
                                    <div className="text-xs text-muted-foreground mb-1">
                                        {t('vip.daysLeft')}
                                    </div>
                                    <div className={`text-2xl font-bold tabular-nums tracking-tight ${isVipActive ? urgencyColor : 'text-foreground'}`}>
                                        {isVipActive ? daysLeft : 0}
                                    </div>
                                </div>
                                <div className="p-3.5 rounded-lg bg-muted/40">
                                    <div className="text-xs text-muted-foreground mb-1">
                                        {t('vip.purchaseCount')}
                                    </div>
                                    <div className="text-2xl font-bold text-foreground tabular-nums tracking-tight">
                                        {status?.purchases?.length ?? 0}
                                    </div>
                                </div>
                            </div>

                            {isVipActive && daysLeft <= 30 && (
                                <div className="bg-amber-500/10 rounded-lg p-3 flex items-start gap-2.5">
                                    <AlertCircle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                                    <div className="text-xs text-amber-800 dark:text-amber-300 space-y-0.5">
                                        <p className="font-semibold m-0">{t('vip.expiringSoon')}</p>
                                        <p className="m-0 leading-normal">{t('vip.expiringSoonDesc')}</p>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Benefits Checklist */}
                        <div data-ui className="bg-card rounded-xl border border-border p-5">
                            <h2 className="text-base font-semibold tracking-tight text-foreground mb-3 m-0">
                                {t('vip.yourBenefits')}
                            </h2>
                            <ul className="space-y-1.5 p-0 m-0 list-none">
                                {benefitKeys.map(({ icon: Icon, key }) => (
                                    <li key={key} className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-muted/30 transition-colors text-xs sm:text-sm">
                                        <span className="w-7 h-7 rounded-md bg-primary-soft text-primary flex items-center justify-center shrink-0">
                                            <Icon className="w-3.5 h-3.5" />
                                        </span>
                                        <span className={isVipActive ? 'text-foreground font-medium' : 'text-muted-foreground'}>
                                            {t(`vip.benefits.${key}`)}
                                        </span>
                                        {isVipActive && <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 ml-auto shrink-0" />}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}