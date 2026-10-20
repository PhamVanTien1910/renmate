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
} from 'lucide-react';
import { getMyVipStatusRequest, getVipPackagesRequest, createVipPurchaseRequest, type VipStatusData, type VipPurchaseHistory, type VipPackageItem } from '@/lib/api';
import { useAuth } from '@/app/context/useAuth';
import { Header } from '@/app/features/home/components';

function formatDate(dateStr: string | null | undefined): string {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    });
}

function formatPrice(amount: number): string {
    return `${Math.round(amount).toLocaleString('vi-VN')} VND`;
}

function formatDuration(days: number, t: (k: string, o?: Record<string, unknown>) => string): string {
    if (days % 30 === 0) return `${days / 30} ${t('vip.months', { defaultValue: 'tháng' })}`;
    return `${days} ${t('vip.days', { defaultValue: 'ngày' })}`;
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
        <div className={`flex flex-col rounded-lg border bg-card p-5 transition-colors ${
            isRenewal ? 'border-primary' : 'border-border hover:border-primary/40'
        }`}>
            <div className="flex items-start justify-between gap-2.5">
                <h3 className="text-base font-semibold text-foreground">{pkg.name}</h3>
                {isRenewal && (
                    <span className="shrink-0 bg-primary-soft text-foreground text-xs font-medium px-2.5 py-0.5 rounded-full">
                        {t('vip.popularRenewal') || 'Khuyên dùng gia hạn'}
                    </span>
                )}
            </div>
            {pkg.description && (
                <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{pkg.description}</p>
            )}
            <div className="mt-4 mb-4 flex-1">
                <div className="text-xl font-bold text-foreground tabular-nums">{formatPrice(pkg.price)}</div>
                <div className="text-sm text-muted-foreground mt-0.5 flex items-center justify-between gap-2">
                    <span>{formatDuration(pkg.durationDays, t)}</span>
                    {pkg.durationDays >= 60 && (
                        <span className="tabular-nums">
                            ≈ {formatPrice(pricePerMonth)}{t('vip.perMonth') || '/tháng'}
                        </span>
                    )}
                </div>
            </div>
            <button
                type="button"
                onClick={() => onBuy(pkg)}
                disabled={loading}
                className={`w-full h-8 px-3 rounded-md text-sm font-medium transition-colors disabled:opacity-50 cursor-pointer active:scale-[0.98] ${
                    isRenewal
                        ? 'bg-primary hover:bg-primary-hover text-white'
                        : 'border border-border bg-card text-foreground hover:bg-muted'
                }`}
            >
                {loading ? (
                    <span className="inline-flex items-center justify-center gap-2">
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        {t('vip.processing') || 'Đang xử lý...'}
                    </span>
                ) : (
                    t('vip.renewNowBtn') || 'Gia hạn ngay'
                )}
            </button>
        </div>
    );
}

function PurchaseStatusBadge({ isActive }: { isActive: boolean }) {
    const { t } = useTranslation();
    return (
        <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
            isActive ? 'bg-emerald-50 text-emerald-800' : 'bg-muted text-muted-foreground'
        }`}>
            {isActive ? (t('vip.currentPackage') || 'Đang sử dụng') : (t('vip.expiredPackage') || 'Đã hết hạn')}
        </span>
    );
}

function PurchaseRow({ p }: { p: VipPurchaseHistory }) {
    const { t } = useTranslation();
    const isActive = new Date(p.endDate) > new Date();
    return (
        <div className="flex items-center justify-between gap-2.5 py-2.5">
            <div className="min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{p.packageName}</p>
                <p className="text-xs text-muted-foreground tabular-nums">
                    {formatDate(p.startDate)} → {formatDate(p.endDate)}
                    <span className="ml-1.5">· {formatDuration(p.durationDays, t)}</span>
                </p>
            </div>
            <div className="text-right shrink-0">
                <div className="text-sm font-semibold text-foreground tabular-nums">{formatPrice(p.pricePaid)}</div>
                <div className="mt-0.5">
                    <PurchaseStatusBadge isActive={isActive} />
                </div>
            </div>
        </div>
    );
}

export function VipManagementPage() {
    const navigate = useNavigate();
    const { t } = useTranslation();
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
        daysLeft > 7 ? 'text-amber-700' :
        'text-red-700';

    return (
        <div className="min-h-dvh bg-background">
            <Header />
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6.5">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6.5">
                    <div>
                        <h1 className="text-2xl font-semibold text-foreground">
                            {t('vip.managementTitle') || 'Quản Lý Quyền Lợi & Gói VIP'}
                        </h1>
                        <p className="text-muted-foreground text-sm mt-1 max-w-xl">
                            {t('vip.managementSubtitle') || 'Theo dõi trạng thái VIP, thời hạn sử dụng và kích hoạt các đặc quyền cao cấp nhất.'}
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
                            className="inline-flex items-center gap-1.5 h-8 px-3 text-sm font-medium text-foreground bg-card hover:bg-muted rounded-md border border-border transition-colors cursor-pointer"
                        >
                            <RefreshCw className="w-4 h-4" />
                            {t('vip.refreshStatus') || 'Làm mới'}
                        </button>
                        <button
                            type="button"
                            onClick={() => navigate('/wallet')}
                            className="inline-flex items-center gap-1.5 h-8 px-3 text-sm font-medium text-foreground bg-card hover:bg-muted rounded-md border border-border transition-colors cursor-pointer"
                        >
                            <span>{t('vip.viewWallet') || 'Ví tiền của tôi'}</span>
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                <div className="grid-phi items-start">
                    {/* Main */}
                    <div className="space-y-6.5 min-w-0">
                        <div className="rounded-lg p-5 border border-border bg-card">
                            {loadingStatus ? (
                                <div className="h-16 flex items-center justify-center text-sm text-muted-foreground gap-2">
                                    <RefreshCw className="w-4 h-4 animate-spin" />
                                    {t('vip.loading') || 'Đang tải trạng thái VIP...'}
                                </div>
                            ) : isVipActive ? (
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="text-lg font-semibold text-foreground">{t('vip.activeStatus') || 'Tài khoản VIP Active'}</span>
                                            <span className="bg-emerald-50 text-emerald-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
                                                VIP
                                            </span>
                                        </div>
                                        <p className="text-sm text-muted-foreground mt-0.5">
                                            {t('vip.expiresOn') || 'Hạn dùng đến:'} <span className="font-medium text-foreground tabular-nums">{formatDate(status?.vipExpiresAt)}</span>
                                        </p>
                                        <p className={`text-sm mt-1 flex items-center gap-1.5 ${daysLeft <= 7 ? 'text-amber-700 font-medium' : 'text-muted-foreground'}`}>
                                            <Clock className="w-4 h-4" />
                                            {daysLeft <= 7
                                                ? (t('vip.expiringSoonWarning', { n: daysLeft }) || `Chỉ còn ${daysLeft} ngày sử dụng!`)
                                                : (t('vip.daysOk', { n: daysLeft }) || `Còn lại ${daysLeft} ngày sử dụng`)}
                                        </p>
                                    </div>

                                    <Link
                                        to="/vip-plans"
                                        className="shrink-0 inline-flex items-center gap-1.5 h-8 px-3 bg-primary hover:bg-primary-hover text-white text-sm font-medium rounded-md transition-colors no-underline"
                                    >
                                        <RefreshCw className="w-4 h-4" />
                                        <span>Gia hạn VIP</span>
                                    </Link>
                                </div>
                            ) : (
                                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="text-lg font-semibold text-foreground">
                                                {status?.purchases?.length ? (t('vip.expiredStatus') || 'Gói VIP Đã Hết Hạn') : (t('vip.noVipStatus') || 'Chưa Kích Hoạt VIP')}
                                            </span>
                                            <span className="bg-muted text-muted-foreground text-xs font-medium px-2.5 py-0.5 rounded-full">Standard</span>
                                        </div>
                                        <p className="text-sm text-muted-foreground mt-0.5">
                                            {status?.purchases?.length
                                                ? (t('vip.expiredOn', { date: formatDate(status.vipExpiresAt) }) || `VIP đã hết hạn ngày ${formatDate(status?.vipExpiresAt)}. Gia hạn ngay để duy trì đặc quyền.`)
                                                : (t('vip.upgradeDesc') || 'Nâng cấp VIP để tìm kiếm AI, xem liên hệ chính chủ & ưu tiên hiển thị.')}
                                        </p>
                                    </div>
                                    <Link
                                        to="/vip-plans"
                                        className="shrink-0 inline-flex items-center gap-1.5 h-8 px-3 bg-primary hover:bg-primary-hover text-white text-sm font-medium rounded-md transition-colors no-underline"
                                    >
                                        <Crown className="w-4 h-4" />
                                        <span>{t('vip.buyVip') || 'Nâng cấp VIP ngay'}</span>
                                    </Link>
                                </div>
                            )}
                        </div>

                        <div>
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="text-lg font-semibold text-foreground">
                                    {isVipActive ? (t('vip.renewVip') || 'Gia Hạn Gói VIP') : (t('vip.choosePackage') || 'Chọn Gói VIP RentMate')}
                                </h2>
                                <Link
                                    to="/vip-plans"
                                    className="text-sm font-medium text-primary hover:text-primary-hover flex items-center gap-1 no-underline"
                                >
                                    <span>{t('vip.viewAll') || 'Xem tất cả'}</span>
                                    <ChevronRight className="w-4 h-4" />
                                </Link>
                            </div>

                            {error && (
                                <div className="mb-4 bg-red-50 text-red-800 text-sm rounded-md px-4 py-2.5 flex items-center gap-2">
                                    <AlertCircle className="w-4 h-4 shrink-0" />
                                    <span>{error}</span>
                                </div>
                            )}

                            {loadingPackages ? (
                                <div className="py-6.5 bg-card rounded-lg border border-border text-muted-foreground text-sm flex items-center justify-center gap-2">
                                    <RefreshCw className="w-4 h-4 animate-spin" />
                                    {t('vip.loadingPackages') || 'Đang tải gói VIP...'}
                                </div>
                            ) : packages.length === 0 ? (
                                <div className="py-6.5 text-center bg-card rounded-lg border border-border text-muted-foreground text-sm">
                                    {t('vip.noPackages') || 'Chưa có gói VIP phù hợp.'}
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

                        <div className="bg-card rounded-lg border border-border p-5">
                            <h2 className="text-lg font-semibold text-foreground mb-2.5">
                                {t('vip.purchaseHistory') || 'Lịch Sử Mua Gói VIP'}
                            </h2>
                            {loadingStatus ? (
                                <div className="py-4 text-muted-foreground text-sm flex items-center gap-2">
                                    <RefreshCw className="w-4 h-4 animate-spin" />
                                    {t('vip.loadingHistory') || 'Đang tải lịch sử...'}
                                </div>
                            ) : !status?.purchases?.length ? (
                                <p className="py-4 text-muted-foreground text-sm">{t('vip.noHistory') || 'Bạn chưa có lịch sử mua gói VIP.'}</p>
                            ) : (
                                <div className="divide-y divide-border">
                                    {status.purchases.map((p) => (
                                        <PurchaseRow key={p.id} p={p} />
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Side */}
                    <div className="space-y-4">
                        <div className="bg-card rounded-lg border border-border">
                            <div className="grid grid-cols-2 divide-x divide-border">
                                <div className="p-5">
                                    <div className="text-sm text-muted-foreground">{t('vip.daysLeft') || 'Ngày còn lại'}</div>
                                    <div className={`text-2xl font-semibold tabular-nums ${isVipActive ? urgencyColor : 'text-foreground'}`}>
                                        {isVipActive ? daysLeft : 0}
                                    </div>
                                </div>
                                <div className="p-5">
                                    <div className="text-sm text-muted-foreground">{t('vip.purchaseCount') || 'Lần đăng ký'}</div>
                                    <div className="text-2xl font-semibold text-foreground tabular-nums">
                                        {status?.purchases?.length ?? 0}
                                    </div>
                                </div>
                            </div>

                            {isVipActive && daysLeft <= 30 && (
                                <div className="mx-5 mb-5 bg-amber-50 rounded-md p-2.5 flex items-start gap-2">
                                    <AlertCircle className="w-4 h-4 text-amber-800 shrink-0 mt-0.5" />
                                    <div className="text-sm text-amber-800">
                                        <p className="font-medium">{t('vip.expiringSoon') || 'Sắp hết hạn VIP'}</p>
                                        <p>{t('vip.expiringSoonDesc') || 'Gia hạn sớm để giữ liên tục các tính năng ưu tiên RentMate.'}</p>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="bg-card rounded-lg border border-border p-5">
                            <h2 className="text-lg font-semibold text-foreground mb-2.5">
                                {t('vip.yourBenefits') || 'Đặc Quyền Tài Khoản VIP'}
                            </h2>
                            <ul className="space-y-2">
                                {benefitKeys.map(({ icon: Icon, key }) => (
                                    <li key={key} className="flex items-center gap-2.5 text-sm">
                                        <Icon className="w-4 h-4 text-muted-foreground shrink-0" />
                                        <span className={isVipActive ? 'text-foreground' : 'text-muted-foreground'}>
                                            {t(`vip.benefits.${key}`)}
                                        </span>
                                        {isVipActive && <CheckCircle2 className="w-4 h-4 text-emerald-700 ml-auto shrink-0" />}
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
