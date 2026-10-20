import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Check, Crown, RefreshCw, ArrowLeft, AlertCircle, ShieldCheck } from 'lucide-react';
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

function formatDuration(days: number): string {
    if (days % 30 === 0) {
        return `${days / 30} tháng`;
    }
    return `${days} ngày`;
}

export function VipPlansPage() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [activeRole, setActiveRole] = useState<SupportedRole>('TENANT');
    const [packages, setPackages] = useState<VipPackageItem[]>([]);
    const [loadingPackages, setLoadingPackages] = useState(true);
    const [pageError, setPageError] = useState<string | null>(null);
    const [purchasePendingId, setPurchasePendingId] = useState<string | null>(null);
    const [verifyMessage, setVerifyMessage] = useState<string | null>(null);
    const [verifyState, setVerifyState] = useState<'idle' | 'loading' | 'pending' | 'success' | 'error'>('idle');
    const [verifyOrderCode, setVerifyOrderCode] = useState<string>('');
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
                setPageError(err?.message || 'Không thể tải gói VIP');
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
            setVerifyMessage('Bạn đã hủy thanh toán VIP. Có thể thử lại bất kỳ lúc nào.');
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
                    setVerifyMessage(res?.message || 'Kích hoạt VIP thành công.');
                    trackEvent('vip_verify_result', { source, status: 'success' });
                } else {
                    setVerifyState('pending');
                    setVerifyMessage(res?.message || 'Thanh toán đang chờ xác nhận. Bạn có thể kiểm tra lại sau vài giây.');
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
                setVerifyMessage(err?.message || 'Không thể xác minh thanh toán VIP.');
                trackEvent('vip_verify_result', { source, status: 'error' });
            });

        return () => {
            mounted = false;
        };
    }, [searchParams, source]);

    const handleRetryVerify = async () => {
        if (!verifyOrderCode) return;
        setVerifyState('loading');
        try {
            const res = await verifyVipPurchaseRequest(verifyOrderCode);
            const confirmed = res?.data?.confirmed === true;
            if (confirmed) {
                setVerifyState('success');
                setVerifyMessage(res?.message || 'Kích hoạt VIP thành công.');
                return;
            }
            setVerifyState('pending');
            setVerifyMessage(res?.message || 'Thanh toán vẫn đang chờ xác nhận.');
        } catch (err) {
            setVerifyState('error');
            setVerifyMessage(err instanceof Error ? err.message : 'Không thể xác minh thanh toán VIP.');
        }
    };

    const roleLabel = useMemo(() => {
        return activeRole === 'TENANT' ? 'Người thuê' : 'Chủ trọ';
    }, [activeRole]);

    const handlePurchase = async (pkg: VipPackageItem) => {
        setPurchasePendingId(pkg.id);
        trackEvent('vip_purchase_clicked', {
            source,
            packageId: pkg.id,
            targetRole: pkg.targetRole,
            durationDays: pkg.durationDays,
            price: pkg.price,
        });
        try {
            const token = await getAccessToken();
            if (!token) {
                trackEvent('vip_purchase_redirect_login', { source });
                navigate('/login');
                return;
            }

            const result = await createVipPurchaseRequest(pkg.id);
            const checkoutUrl = result?.data?.payment?.checkoutUrl;
            if (!checkoutUrl) {
                throw new Error('Không nhận được link thanh toán từ hệ thống');
            }
            window.location.href = checkoutUrl;
        } catch (err) {
            setPageError(err instanceof Error ? err.message : 'Không thể tạo thanh toán VIP');
        } finally {
            setPurchasePendingId(null);
        }
    };

    const roleTabClass = (role: SupportedRole) =>
        `h-8 px-3.5 rounded-md text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
            activeRole === role
                ? 'bg-card text-foreground'
                : 'text-muted-foreground hover:text-foreground'
        }`;

    return (
        <div className="min-h-dvh bg-background text-foreground flex flex-col font-sans">
            <Header onLogin={() => navigate('/login')} onRegister={() => navigate('/register')} />

            <main className="max-w-7xl mx-auto px-4 sm:px-6.5 py-8 flex-1 w-full">
                {/* Header section with golden ratio typography */}
                <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
                    <div>
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary-soft text-primary text-xs font-semibold mb-2">
                            <Crown className="w-3.5 h-3.5" />
                            <span>Đặc quyền RentMate VIP</span>
                        </div>
                        <h1 className="text-xl sm:text-[1.375rem] font-semibold tracking-tight text-foreground m-0">
                            Nâng cấp gói VIP RentMate
                        </h1>
                        <p className="mt-1 text-xs sm:text-sm text-muted-foreground max-w-2xl leading-relaxed m-0">
                            Mở khóa tính năng cao cấp cho {roleLabel.toLowerCase()}, ưu tiên trải nghiệm tìm kiếm thông minh và gia tăng hiệu quả tối đa.
                        </p>
                    </div>

                    <div data-ui className="inline-flex gap-1 p-1 rounded-lg bg-muted shrink-0">
                        <button
                            type="button"
                            onClick={() => {
                                setActiveRole('TENANT');
                                trackEvent('vip_role_tab_selected', { source, role: 'TENANT' });
                            }}
                            className={roleTabClass('TENANT')}
                        >
                            Gói cho Người thuê
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setActiveRole('LANDLORD');
                                trackEvent('vip_role_tab_selected', { source, role: 'LANDLORD' });
                            }}
                            className={roleTabClass('LANDLORD')}
                        >
                            Gói cho Chủ trọ
                        </button>
                    </div>
                </section>

                {verifyMessage && (
                    <section
                        data-ui
                        className={`mb-6.5 rounded-xl p-4 ${
                            verifyState === 'success'
                                ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : verifyState === 'loading' || verifyState === 'pending'
                                    ? 'bg-muted text-foreground'
                                    : 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                        }`}
                    >
                        <p className="text-xs sm:text-sm font-semibold m-0">{verifyMessage}</p>
                        {verifyState === 'pending' && (
                            <button
                                type="button"
                                onClick={() => void handleRetryVerify()}
                                className="mt-2.5 h-8 rounded-md border border-border bg-card px-3 text-xs sm:text-sm font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
                            >
                                Kiểm tra lại trạng thái thanh toán
                            </button>
                        )}
                    </section>
                )}

                {pageError && (
                    <section data-ui className="mb-6.5 rounded-xl bg-red-500/10 text-red-700 dark:text-red-400 p-4 flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <p className="text-xs sm:text-sm m-0">{pageError}</p>
                    </section>
                )}

                {/* Plans Grid */}
                <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                    {loadingPackages && (
                        <div data-ui className="col-span-full rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground flex items-center justify-center gap-2">
                            <RefreshCw className="w-4 h-4 animate-spin" />
                            <span>Đang tải danh sách gói VIP...</span>
                        </div>
                    )}

                    {!loadingPackages && packages.length === 0 && (
                        <div data-ui className="col-span-full rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
                            Hiện chưa có gói VIP nào cho nhóm người dùng này.
                        </div>
                    )}

                    {!loadingPackages && packages.map((pkg, index) => {
                        const isPopular = pkg.durationDays === 30 || index === 1;
                        const pricePerMonth = pkg.durationDays >= 30
                            ? Math.round(pkg.price / (pkg.durationDays / 30))
                            : pkg.price;
                        const benefits = activeRole === 'TENANT'
                            ? [
                                'Tìm phòng trọ bằng hệ thống AI thông minh',
                                'Xem trực tiếp số điện thoại & liên hệ chủ trọ',
                                'Không giới hạn gửi lời mời tìm bạn ở ghép',
                                'Ưu tiên hiển thị hồ sơ ghép phòng',
                                'Huy hiệu VIP uy tín trên tài khoản',
                              ]
                            : [
                                'Đăng thêm số lượng tin phòng trọ',
                                'Tin đăng được ưu tiên hiển thị đầu trang',
                                'Huy hiệu xác minh tin đăng uy tín',
                                'Báo cáo thống kê lượt xem & tiếp cận',
                                'Nhận thông báo ngay khi có khách quan tâm',
                              ];

                        return (
                            <article
                                key={pkg.id}
                                data-ui
                                className={`flex flex-col rounded-xl border p-6 transition-colors ${
                                    isPopular
                                        ? 'border-primary/80 bg-primary/[0.02]'
                                        : 'border-border bg-card hover:border-primary/40'
                                }`}
                            >
                                <header className="flex items-start justify-between gap-2.5">
                                    <div>
                                        <h2 className="text-base sm:text-lg font-semibold tracking-tight text-foreground m-0">
                                            {pkg.name}
                                        </h2>
                                        <p className="text-xs text-muted-foreground mt-0.5 mb-0">
                                            Thời hạn: {formatDuration(pkg.durationDays)}
                                        </p>
                                    </div>
                                    {isPopular ? (
                                        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-primary text-white shrink-0">
                                            Phổ biến nhất
                                        </span>
                                    ) : (
                                        <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-muted text-muted-foreground shrink-0">
                                            {formatDuration(pkg.durationDays)}
                                        </span>
                                    )}
                                </header>

                                <div className="my-5">
                                    <div className="flex items-baseline gap-1">
                                        <span className="text-3xl font-bold tracking-tight text-foreground tabular-nums">
                                            {formatPrice(pkg.price)}
                                        </span>
                                    </div>
                                    {pkg.durationDays >= 60 && (
                                        <p className="text-xs text-muted-foreground mt-1 mb-0 tabular-nums">
                                            Tương đương ~ {formatPrice(pricePerMonth)}/tháng
                                        </p>
                                    )}
                                </div>

                                <p className="text-xs sm:text-sm text-muted-foreground min-h-9 leading-relaxed m-0 pb-3">
                                    {pkg.description || 'Gói nâng cấp quyền lợi VIP giúp bạn tối ưu hiệu quả và tiết kiệm chi phí.'}
                                </p>

                                <ul className="my-4 space-y-2.5 text-xs sm:text-sm text-foreground flex-1 list-none p-0">
                                    {benefits.slice(0, 4).map((b, bi) => (
                                        <li key={bi} className="flex items-start gap-2.5">
                                            <span className="w-4 h-4 rounded-full bg-primary-soft text-primary flex items-center justify-center shrink-0 mt-0.5">
                                                <Check className="w-3 h-3" />
                                            </span>
                                            <span className="text-muted-foreground leading-normal">{b}</span>
                                        </li>
                                    ))}
                                </ul>

                                <button
                                    type="button"
                                    onClick={() => handlePurchase(pkg)}
                                    disabled={purchasePendingId === pkg.id}
                                    className={`w-full h-9.5 px-4 rounded-lg text-xs sm:text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer flex items-center justify-center gap-1.5 ${
                                        isPopular
                                            ? 'bg-primary hover:bg-primary-hover text-white'
                                            : 'border border-border bg-card text-foreground hover:bg-muted'
                                    }`}
                                >
                                    <Crown className="w-4 h-4" />
                                    <span>{purchasePendingId === pkg.id ? 'Đang tạo thanh toán...' : 'Nâng cấp gói này'}</span>
                                </button>
                            </article>
                        );
                    })}
                </section>

                {/* Bottom Back Nav */}
                <div className="mt-8 flex items-center justify-between text-xs sm:text-sm">
                    <Link to="/vip-management" className="text-primary hover:text-primary-hover font-semibold inline-flex items-center gap-1.5 no-underline">
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Xem trạng thái VIP hiện tại</span>
                    </Link>
                    <Link to="/rooms" className="text-muted-foreground hover:text-foreground transition-colors no-underline">
                        Quay lại xem phòng
                    </Link>
                </div>
            </main>
        </div>
    );
}