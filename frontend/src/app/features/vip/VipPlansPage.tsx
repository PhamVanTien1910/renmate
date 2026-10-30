import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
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
                throw new Error('Không nhận được link thanh toán từ hệ thống');
            }
            window.location.href = checkoutUrl;
        } catch (err) {
            setPageError(err instanceof Error ? err.message : 'Không thể tạo thanh toán VIP');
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
                name: 'Cơ bản',
                subtitle: 'Trải nghiệm các tính năng cơ bản',
                price: 0,
                priceSuffix: 'Miễn phí',
                isFree: true,
                icon: Home,
                iconBg: 'bg-blue-50',
                iconColor: 'text-primary',
                buttonText: 'Gói hiện tại',
                buttonVariant: 'current',
                features: [
                    'Quản lý tối đa 3 khu trọ',
                    'Thêm tối đa 15 phòng',
                    'Tin đăng hiển thị thông thường',
                    'Báo cáo cơ bản',
                ],
            },
            {
                key: 'gold',
                name: goldPkg?.name || 'VIP Vàng',
                subtitle: 'Phù hợp với chủ trọ cá nhân',
                price: goldPkg?.price ?? 199000,
                priceSuffix: '/ tháng',
                isPopular: true,
                icon: Crown,
                iconBg: 'bg-amber-100',
                iconColor: 'text-amber-500',
                packageId: goldPkg?.id,
                buttonText: 'Nâng cấp gói này',
                buttonVariant: 'primary',
                features: [
                    'Đăng tối đa 10 khu trọ',
                    'Thêm không giới hạn phòng',
                    'Tin đăng được ưu tiên hiển thị đầu trang',
                    'Huy hiệu xác minh tin đăng uy tín',
                    'Báo cáo thống kê lượt xem & tiếp cận',
                    'Hỗ trợ khách hàng ưu tiên',
                ],
            },
            {
                key: 'platinum',
                name: platPkg?.name || 'VIP Bạch Kim',
                subtitle: 'Dành cho chủ trọ chuyên nghiệp',
                price: platPkg?.price ?? 499000,
                priceSuffix: '/ tháng',
                icon: Gem,
                iconBg: 'bg-purple-100',
                iconColor: 'text-purple-600',
                packageId: platPkg?.id,
                buttonText: 'Nâng cấp ngay',
                buttonVariant: 'outline',
                features: [
                    'Đăng không giới hạn khu trọ',
                    'Thêm không giới hạn phòng',
                    'Tin đăng hiển thị đầu trang liên tục',
                    'Hỗ trợ gắn nhãn nổi bật',
                    'Báo cáo chuyên sâu & phân tích xu hướng',
                    'Hỗ trợ khách hàng 24/7',
                    'Tư vấn tối ưu doanh thu',
                ],
            },
        ];
    }, [packages]);

    // Construct the 3 display plans for Tenant
    const tenantPlans: PlanCardConfig[] = useMemo(() => {
        const dongPkg = packages.find((p) => p.name.includes('Đồng')) || packages[0];
        const bacPkg = packages.find((p) => p.name.includes('Bạc')) || packages[1];

        return [
            {
                key: 'basic_tenant',
                name: 'Cơ bản',
                subtitle: 'Tìm kiếm phòng thông thường',
                price: 0,
                priceSuffix: 'Miễn phí',
                isFree: true,
                icon: Home,
                iconBg: 'bg-blue-50',
                iconColor: 'text-primary',
                buttonText: 'Gói hiện tại',
                buttonVariant: 'current',
                features: [
                    'Tìm kiếm phòng trọ thông thường',
                    'Liên hệ cơ bản với chủ trọ',
                    'Xem thông tin phòng tiêu chuẩn',
                    'Hỗ trợ cộng đồng',
                ],
            },
            {
                key: 'dong',
                name: dongPkg?.name || 'VIP Đồng',
                subtitle: 'Phù hợp người tìm trọ cá nhân',
                price: dongPkg?.price ?? 49000,
                priceSuffix: '/ tháng',
                isPopular: true,
                icon: Crown,
                iconBg: 'bg-amber-100',
                iconColor: 'text-amber-500',
                packageId: dongPkg?.id,
                buttonText: 'Nâng cấp gói này',
                buttonVariant: 'primary',
                features: [
                    'Tìm phòng trọ bằng hệ thống AI thông minh',
                    'Xem trực tiếp số điện thoại & liên hệ chủ trọ',
                    'Không giới hạn gửi lời mời tìm bạn ở ghép',
                    'Ưu tiên hiển thị hồ sơ ghép phòng',
                    'Huy hiệu VIP uy tín trên tài khoản',
                    'Hỗ trợ khách hàng ưu tiên',
                ],
            },
            {
                key: 'bac',
                name: bacPkg?.name || 'VIP Bạc',
                subtitle: 'Ưu tiên kết nối roommate tốt nhất',
                price: bacPkg?.price ?? 99000,
                priceSuffix: '/ 2 tháng',
                icon: Gem,
                iconBg: 'bg-purple-100',
                iconColor: 'text-purple-600',
                packageId: bacPkg?.id,
                buttonText: 'Nâng cấp ngay',
                buttonVariant: 'outline',
                features: [
                    'Đầy đủ quyền lợi của gói VIP Đồng',
                    'Gợi ý bạn cùng phòng bằng thuật toán AI',
                    'Thông báo phòng ven biển mới tức thì',
                    'Huy hiệu VIP Bạc nổi bật trên hồ sơ',
                    'Đẩy bài tìm người ở ghép lên đầu trang',
                    'Hỗ trợ khách hàng 24/7',
                ],
            },
        ];
    }, [packages]);

    const activePlans = activeRole === 'LANDLORD' ? landlordPlans : tenantPlans;

    const faqs = [
        {
            q: 'Gói VIP có tự động gia hạn không?',
            a: 'Hiện tại RentMate không tự động trừ tiền gia hạn để đảm bảo bạn toàn quyền kiểm soát chi tiêu. Khi gói sắp hết hạn, hệ thống sẽ gửi thông báo nhắc bạn gia hạn nếu muốn duy trì đặc quyền.',
        },
        {
            q: 'Tôi có thể hủy gói VIP bất kỳ lúc nào không?',
            a: 'Gói VIP có chu kỳ sử dụng tương ứng thời hạn đã mua (30 ngày hoặc 60 ngày). Bạn có thể tiếp tục sử dụng trọn vẹn quyền lợi đến hết ngày hết hạn mà không phát sinh thêm bất kỳ chi phí nào.',
        },
        {
            q: 'Có thể nâng cấp hoặc đổi gói không?',
            a: 'Hoàn toàn có thể. Bạn có thể nâng cấp từ gói VIP Vàng lên VIP Bạch Kim bất kỳ lúc nào để mở khóa toàn bộ tính năng và không giới hạn số lượng khu trọ đăng tin.',
        },
        {
            q: 'Hình thức thanh toán nào được chấp nhận?',
            a: 'RentMate hỗ trợ thanh toán trực tuyến bảo mật qua cổng VNPay/PayOS: Quét mã QR VietQR từ mọi ứng dụng ngân hàng, thẻ ATM nội địa, và thẻ thanh toán quốc tế Visa/MasterCard.',
        },
        {
            q: 'Lợi ích khi lên VIP là gì?',
            a: 'Gói VIP giúp tin đăng luôn được ghim lên đầu kết quả tìm kiếm, tiếp cận gấp 5 lần khách thuê, đồng thời mở rộng không giới hạn khu trọ và phòng trọ quản lý trên hệ thống.',
        },
    ];

    return (
        <div className="min-h-dvh bg-[#f8faff] text-slate-800 flex flex-col font-sans">
            <Header onLogin={() => navigate('/login')} onRegister={() => navigate('/register')} />

            <main className="max-w-7xl mx-auto px-4 sm:px-6.5 py-6 sm:py-8 flex-1 w-full">
                {/* Header Top Section */}
                <section className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-6">
                    <div>
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-primary text-xs font-semibold mb-2.5">
                            <Crown className="w-3.5 h-3.5" />
                            <span>Đặc quyền RentMate VIP</span>
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 m-0">
                            Nâng cấp gói VIP RentMate
                        </h1>
                        <p className="mt-1.5 text-xs sm:text-sm text-slate-500 max-w-3xl leading-relaxed m-0">
                            Mở khóa tính năng cao cấp cho {activeRole === 'LANDLORD' ? 'chủ trọ' : 'người thuê'}, ưu tiên trải nghiệm tìm kiếm thông minh và gia tăng hiệu quả tối đa.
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
                            Gói cho Người thuê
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
                            Gói cho Chủ trọ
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
                                Kiểm tra lại trạng thái thanh toán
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
                            <span>Đang tải thông tin gói VIP...</span>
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
                                            Phổ biến nhất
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
                                                <span>{isPending ? 'Đang tạo thanh toán...' : plan.buttonText}</span>
                                            </button>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => handlePurchase(plan.packageId)}
                                                disabled={isPending}
                                                className="w-full h-11 rounded-xl border border-primary text-primary hover:bg-primary-soft bg-white font-semibold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                                            >
                                                <span>{isPending ? 'Đang tạo thanh toán...' : plan.buttonText}</span>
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
                    {/* Left 7 cols: So sánh tính năng */}
                    <div className="lg:col-span-7 xl:col-span-8 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm overflow-hidden flex flex-col justify-between">
                        <div>
                            {/* Table Header */}
                            <div className="grid grid-cols-4 items-center pb-4 border-b border-slate-100 text-xs sm:text-sm font-bold text-slate-900">
                                <span className="col-span-1">So sánh tính năng</span>
                                <span className="text-center font-semibold text-slate-600">Cơ bản</span>
                                <span className="text-center font-bold text-primary">VIP Vàng</span>
                                <span className="text-center font-semibold text-slate-800">VIP Bạch Kim</span>
                            </div>

                            {/* Table Rows */}
                            {(
                                [
                                    [Home, 'Số khu trọ tối đa', '3', '10', 'Không giới hạn'],
                                    [DoorClosed, 'Số phòng tối đa', '15', 'Không giới hạn', 'Không giới hạn'],
                                    [Star, 'Ưu tiên hiển thị tin đăng', '—', '✓', '✓'],
                                    [ShieldCheck, 'Huy hiệu xác minh uy tín', '—', '✓', '✓'],
                                    [BarChart3, 'Báo cáo thống kê', 'Cơ bản', 'Nâng cao', 'Chuyên sâu'],
                                    [Headphones, 'Hỗ trợ khách hàng', 'Cơ bản', 'Ưu tiên', '24/7'],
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

                    {/* Right 5 cols: Câu hỏi thường gặp */}
                    <div className="lg:col-span-5 xl:col-span-4 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm flex flex-col justify-between">
                        <div>
                            <h2 className="text-base font-bold text-slate-900 mb-4 m-0">
                                Câu hỏi thường gặp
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
                                        Cần tư vấn thêm?
                                    </p>
                                    <p className="text-[11px] text-slate-500 m-0 truncate">
                                        Liên hệ đội ngũ RentMate để được hỗ trợ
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
                                Liên hệ ngay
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
                        <span>Xem trạng thái VIP hiện tại</span>
                    </Link>
                    <Link
                        to="/rooms"
                        className="text-slate-500 hover:text-slate-800 transition-colors no-underline font-medium"
                    >
                        Quay lại xem phòng
                    </Link>
                </div>
            </main>
        </div>
    );
}
