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
    Receipt,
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
        <div className={`relative rounded-3xl border-2 p-6 transition-all duration-200 hover:-translate-y-1 hover:shadow-xl cursor-pointer ${
            isRenewal 
                ? 'border-purple-500/80 bg-gradient-to-b from-purple-50/90 via-white to-white shadow-md' 
                : 'border-slate-200/80 bg-white hover:border-purple-300 shadow-xs'
        }`}>
            {isRenewal && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-[11px] font-bold tracking-wider uppercase px-3.5 py-1 rounded-full shadow-sm whitespace-nowrap">
                    {t('vip.popularRenewal') || 'Khuyên dùng gia hạn'}
                </span>
            )}
            <div className="mb-3 pt-1">
                <h3 className="font-extrabold text-slate-900 text-base">{pkg.name}</h3>
                {pkg.description && (
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">{pkg.description}</p>
                )}
            </div>
            <div className="mb-5 bg-slate-50/80 p-3.5 rounded-2xl border border-slate-100">
                <div className="text-2xl font-black text-purple-700">{formatPrice(pkg.price)}</div>
                <div className="text-xs text-slate-500 mt-1 flex items-center justify-between">
                    <span className="font-medium">{formatDuration(pkg.durationDays, t)}</span>
                    {pkg.durationDays >= 60 && (
                        <span className="text-purple-600 font-bold bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200/60">
                            ≈ {formatPrice(pricePerMonth)}{t('vip.perMonth') || '/tháng'}
                        </span>
                    )}
                </div>
            </div>
            <button
                type="button"
                onClick={() => onBuy(pkg)}
                disabled={loading}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-sm shadow-md hover:shadow-lg transition-all disabled:opacity-50 cursor-pointer active:scale-95"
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
        <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 ${
            isActive 
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80' 
                : 'bg-slate-100 text-slate-600 border border-slate-200/60'
        }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
            {isActive ? (t('vip.currentPackage') || 'Đang sử dụng') : (t('vip.expiredPackage') || 'Đã hết hạn')}
        </span>
    );
}

function PurchaseRow({ p }: { p: VipPurchaseHistory }) {
    const { t } = useTranslation();
    const isActive = new Date(p.endDate) > new Date();
    return (
        <div className="flex items-center justify-between gap-3 py-3.5 border-b border-slate-100 last:border-0 hover:bg-slate-50/50 px-2 rounded-xl transition-colors">
            <div className="flex items-center gap-3.5 min-w-0">
                <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 border ${
                    isActive 
                        ? 'bg-purple-50 text-purple-600 border-purple-200/80' 
                        : 'bg-slate-100 text-slate-500 border-slate-200/60'
                }`}>
                    <Crown className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">{p.packageName}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                        {formatDate(p.startDate)} → {formatDate(p.endDate)}
                        <span className="ml-2 font-medium text-slate-600">· {formatDuration(p.durationDays, t)}</span>
                    </p>
                </div>
            </div>
            <div className="text-right shrink-0">
                <div className="text-sm font-bold text-slate-900">{formatPrice(p.pricePaid)}</div>
                <div className="mt-1">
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
        daysLeft > 30 ? 'text-emerald-600' :
        daysLeft > 7 ? 'text-amber-600' :
        'text-rose-600';

    return (
        <div className="min-h-screen bg-[#FAF7F5]">
            <Header />
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
                {/* Top Page Header & Brand Badge */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 pb-6 border-b border-slate-200/80">
                    <div>
                        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-gradient-to-r from-amber-500/10 via-purple-500/10 to-indigo-500/10 border border-amber-500/30 text-amber-800 text-xs font-black uppercase tracking-wider mb-2">
                            <Crown className="w-4 h-4 text-amber-600" />
                            RentMate VIP Privilege
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                            {t('vip.managementTitle') || 'Quản Lý Quyền Lợi & Gói VIP'}
                        </h1>
                        <p className="text-slate-600 text-sm mt-1 max-w-xl">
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
                            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 hover:text-purple-700 bg-white hover:bg-purple-50 px-3.5 py-2.5 rounded-xl border border-slate-200/80 hover:border-purple-200 transition-all cursor-pointer shadow-2xs"
                        >
                            <RefreshCw className="w-3.5 h-3.5" />
                            {t('vip.refreshStatus') || 'Làm mới'}
                        </button>
                        <button
                            type="button"
                            onClick={() => navigate('/wallet')}
                            className="inline-flex items-center gap-2 text-xs font-semibold text-white bg-slate-900 hover:bg-purple-950 px-4 py-2.5 rounded-xl transition-all cursor-pointer shadow-xs"
                        >
                            <span>{t('vip.viewWallet') || 'Ví tiền của tôi'}</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                    </div>
                </div>

                {/* 2-Column Dashboard Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    {/* Left Main Column (7 Cols) */}
                    <div className="lg:col-span-7 space-y-8">
                        {/* VIP Royalty Hero Card */}
                        <div className={`rounded-3xl p-6 sm:p-8 border transition-all relative overflow-hidden shadow-md ${
                            isVipActive 
                                ? 'bg-gradient-to-r from-[#1B0E3D] via-[#2D1B5E] to-[#4A1D6D] border-purple-500/40 text-white' 
                                : 'bg-white border-slate-200/80 text-slate-900'
                        }`}>
                            {isVipActive && (
                                <div className="absolute -right-16 -bottom-16 w-64 h-64 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />
                            )}

                            {loadingStatus ? (
                                <div className="h-24 flex items-center justify-center text-sm font-medium text-slate-400 gap-2">
                                    <RefreshCw className="w-4 h-4 animate-spin text-purple-600" />
                                    {t('vip.loading') || 'Đang tải trạng thái VIP...'}
                                </div>
                            ) : isVipActive ? (
                                <div className="relative z-10 space-y-5">
                                    <div className="flex items-center justify-between gap-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-12 h-12 rounded-2xl bg-amber-400/20 border border-amber-400/40 text-amber-300 flex items-center justify-center shrink-0 shadow-inner">
                                                <Crown className="w-6 h-6" />
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <span className="font-black text-xl text-white">{t('vip.activeStatus') || 'Tài khoản VIP Active'}</span>
                                                    <span className="bg-amber-400/20 border border-amber-400/50 text-amber-300 text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
                                                        VIP MEMBER
                                                    </span>
                                                </div>
                                                <p className="text-purple-200 text-xs mt-0.5">
                                                    {t('vip.expiresOn') || 'Hạn dùng đến:'} <span className="font-bold text-white">{formatDate(status?.vipExpiresAt)}</span>
                                                </p>
                                            </div>
                                        </div>

                                        <Link
                                            to="/vip-plans"
                                            className="shrink-0 inline-flex items-center gap-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-md hover:shadow-lg transition-all cursor-pointer no-underline active:scale-95"
                                        >
                                            <RefreshCw className="w-3.5 h-3.5" />
                                            <span>Gia hạn VIP</span>
                                        </Link>
                                    </div>

                                    <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md px-3.5 py-1.5 rounded-xl border border-white/10 text-xs font-semibold">
                                        <Clock className="w-3.5 h-3.5 text-amber-300" />
                                        <span className={daysLeft <= 7 ? 'text-amber-300 font-bold' : 'text-purple-100'}>
                                            {daysLeft <= 7
                                                ? (t('vip.expiringSoonWarning', { n: daysLeft }) || `Chỉ còn ${daysLeft} ngày sử dụng!`)
                                                : (t('vip.daysOk', { n: daysLeft }) || `Còn lại ${daysLeft} ngày sử dụng`)}
                                        </span>
                                    </div>
                                </div>
                            ) : (
                                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
                                    <div className="flex items-start gap-3.5">
                                        <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0 border border-amber-200">
                                            <AlertCircle className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="font-black text-base text-slate-900">
                                                    {status?.purchases?.length ? (t('vip.expiredStatus') || 'Gói VIP Đã Hết Hạn') : (t('vip.noVipStatus') || 'Chưa Kích Hoạt VIP')}
                                                </span>
                                                <span className="bg-slate-100 text-slate-600 text-[10px] font-bold px-2 py-0.5 rounded-full">STANDARD</span>
                                            </div>
                                            <p className="text-slate-500 text-xs mt-1">
                                                {status?.purchases?.length
                                                    ? (t('vip.expiredOn', { date: formatDate(status.vipExpiresAt) }) || `VIP đã hết hạn ngày ${formatDate(status?.vipExpiresAt)}. Gia hạn ngay để duy trì đặc quyền.`)
                                                    : (t('vip.upgradeDesc') || 'Nâng cấp VIP để tìm kiếm AI, xem liên hệ chính chủ & ưu tiên hiển thị.')}
                                            </p>
                                        </div>
                                    </div>
                                    <Link
                                        to="/vip-plans"
                                        className="shrink-0 inline-flex items-center gap-2 bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-700 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-md hover:shadow-lg transition-all no-underline active:scale-95 cursor-pointer"
                                    >
                                        <Crown className="w-3.5 h-3.5 text-amber-300" />
                                        <span>{t('vip.buyVip') || 'Nâng cấp VIP ngay'}</span>
                                    </Link>
                                </div>
                            )}
                        </div>

                        {/* Renewal / Upgrade Packages */}
                        <div>
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="font-bold text-slate-900 text-base flex items-center gap-2">
                                    <div className="w-7 h-7 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center">
                                        <RefreshCw className="w-4 h-4" />
                                    </div>
                                    <span>{isVipActive ? (t('vip.renewVip') || 'Gia Hạn Gói VIP') : (t('vip.choosePackage') || 'Chọn Gói VIP RentMate')}</span>
                                </h2>
                                <Link
                                    to="/vip-plans"
                                    className="text-xs font-bold text-purple-600 hover:text-purple-700 flex items-center gap-1 no-underline"
                                >
                                    <span>{t('vip.viewAll') || 'Xem tất cả'}</span>
                                    <ChevronRight className="w-3.5 h-3.5" />
                                </Link>
                            </div>

                            {error && (
                                <div className="mb-4 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl px-4 py-3 flex items-center gap-2">
                                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                                    <span>{error}</span>
                                </div>
                            )}

                            {loadingPackages ? (
                                <div className="text-center py-8 bg-white rounded-3xl border border-slate-200/80 text-slate-400 text-xs">
                                    <RefreshCw className="w-4 h-4 animate-spin mx-auto mb-2 text-purple-600" />
                                    {t('vip.loadingPackages') || 'Đang tải gói VIP...'}
                                </div>
                            ) : packages.length === 0 ? (
                                <div className="text-center py-8 bg-white rounded-3xl border border-slate-200/80 text-slate-500 text-xs">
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

                        {/* Purchase History Section */}
                        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs">
                            <h2 className="font-bold text-slate-900 text-base mb-4 flex items-center gap-2">
                                <div className="w-7 h-7 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
                                    <Receipt className="w-4 h-4" />
                                </div>
                                <span>{t('vip.purchaseHistory') || 'Lịch Sử Mua Gói VIP'}</span>
                            </h2>
                            {loadingStatus ? (
                                <div className="py-6 text-center text-slate-400 text-xs flex items-center justify-center gap-2">
                                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-purple-600" />
                                    {t('vip.loadingHistory') || 'Đang tải lịch sử...'}
                                </div>
                            ) : !status?.purchases?.length ? (
                                <div className="py-8 text-center">
                                    <Crown className="w-8 h-8 text-slate-300 mx-auto mb-1.5" />
                                    <p className="text-slate-500 text-xs">{t('vip.noHistory') || 'Bạn chưa có lịch sử mua gói VIP.'}</p>
                                </div>
                            ) : (
                                <div className="divide-y divide-slate-100">
                                    {status.purchases.map((p) => (
                                        <PurchaseRow key={p.id} p={p} />
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right Column (5 Cols) */}
                    <div className="lg:col-span-5 space-y-6">
                        {/* VIP Management Stats Card */}
                        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs">
                            <h2 className="font-bold text-slate-900 text-base mb-4 flex items-center gap-2">
                                <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center">
                                    <Clock className="w-4 h-4" />
                                </div>
                                <span>{t('vip.stats') || 'Thống Kê VIP'}</span>
                            </h2>
                            <div className="grid grid-cols-2 gap-3">
                                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 text-center">
                                    <div className={`text-3xl font-black ${isVipActive ? urgencyColor : 'text-slate-400'}`}>
                                        {isVipActive ? daysLeft : 0}
                                    </div>
                                    <div className="text-xs font-semibold text-slate-500 mt-1">{t('vip.daysLeft') || 'Ngày còn lại'}</div>
                                </div>
                                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 text-center">
                                    <div className="text-3xl font-black text-slate-900">
                                        {status?.purchases?.length ?? 0}
                                    </div>
                                    <div className="text-xs font-semibold text-slate-500 mt-1">{t('vip.purchaseCount') || 'Lần đăng ký'}</div>
                                </div>
                            </div>

                            {isVipActive && daysLeft <= 30 && (
                                <div className="mt-4 bg-amber-50 border border-amber-200/80 rounded-2xl p-3.5 flex items-start gap-3 shadow-2xs">
                                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                                    <div>
                                        <p className="text-xs font-bold text-amber-900">{t('vip.expiringSoon') || 'Sắp hết hạn VIP'}</p>
                                        <p className="text-[11px] text-amber-800 mt-0.5 leading-relaxed">
                                            {t('vip.expiringSoonDesc') || 'Gia hạn sớm để giữ liên tục các tính năng ưu tiên RentMate.'}
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Unlocked Benefits Checklist Card */}
                        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs">
                            <h2 className="font-bold text-slate-900 text-base mb-4 flex items-center gap-2">
                                <div className="w-7 h-7 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center">
                                    <ShieldCheck className="w-4 h-4" />
                                </div>
                                <span>{t('vip.yourBenefits') || 'Đặc Quyền Tài Khoản VIP'}</span>
                            </h2>
                            <ul className="space-y-2.5">
                                {benefitKeys.map(({ icon: Icon, key }) => (
                                    <li key={key} className="flex items-center gap-3 text-xs p-2 rounded-xl hover:bg-slate-50 transition-colors">
                                        <div className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 border ${
                                            isVipActive 
                                                ? 'bg-purple-50 text-purple-600 border-purple-200/80' 
                                                : 'bg-slate-100 text-slate-400 border-slate-200/60'
                                        }`}>
                                            <Icon className="w-3.5 h-3.5" />
                                        </div>
                                        <span className={`font-semibold ${isVipActive ? 'text-slate-800' : 'text-slate-500'}`}>
                                            {t(`vip.benefits.${key}`)}
                                        </span>
                                        {isVipActive && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 ml-auto shrink-0" />}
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
