import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    Crown,
    Wallet,
    ArrowUpRight,
    ArrowDownLeft,
    ChevronRight,
    Calendar,
    ChevronDown,
    ArrowDownToLine,
    CreditCard,
    RotateCcw,
    MoreHorizontal,
    Plus,
    ArrowUp,
    FileText,
    Clock,
    Landmark,
    Coins,
    Copy,
    Check,
    X,
} from 'lucide-react';
import { Header, Footer } from '@/app/features/home/components';
import {
    depositWalletRequest,
    createVNPayPaymentUrl,
    getMyWalletRequest,
    getMyWalletTransactionsRequest,
    verifyWalletDepositRequest,
    withdrawWalletRequest,
    type WalletSummary,
    type WalletTransactionItem,
} from '@/lib/api';
import { useAuth } from '@/app/context/useAuth';
import { trackEvent } from '@/lib/analytics';
import { showToast } from '@/app/components/Toast';

type ActionType = 'DEPOSIT' | 'WITHDRAW';
type TransactionFilter = 'ALL' | WalletTransactionItem['type'];

const transactionFilterOptions: Array<{ value: TransactionFilter; label: string }> = [
    { value: 'ALL', label: 'Tất cả' },
    { value: 'PREORDER', label: 'Đặt cọc' },
    { value: 'DEPOSIT', label: 'Nạp tiền' },
    { value: 'WITHDRAW', label: 'Rút tiền' },
    { value: 'PAYMENT', label: 'Thanh toán' },
    { value: 'REFUND', label: 'Hoàn tiền' },
];

function formatVnd(value: number): string {
    return `${new Intl.NumberFormat('vi-VN').format(value || 0)} đ`;
}

function txTypeLabel(type: WalletTransactionItem['type']): string {
    if (type === 'DEPOSIT') return 'Nạp tiền';
    if (type === 'WITHDRAW') return 'Rút tiền';
    if (type === 'REFUND') return 'Hoàn tiền';
    if (type === 'PAYMENT') return 'Thanh toán';
    if (type === 'PREORDER') return 'Đặt cọc';
    return type;
}

// Sparkline Mock Icon for Top Cards
function MiniRedTrend() {
    return (
        <svg width="34" height="18" viewBox="0 0 34 18" fill="none" className="text-rose-500 shrink-0">
            <path
                d="M2 13L10 8L18 14L26 4L32 9"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

export function WalletPage() {
    const navigate = useNavigate();
    const location = useLocation();
    const embeddedInRentalMgmt = location.pathname.startsWith('/rental-management');
    const { user } = useAuth();
    const [wallet, setWallet] = useState<WalletSummary | null>(null);
    const [transactions, setTransactions] = useState<WalletTransactionItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [message, setMessage] = useState<string | null>(null);
    const [actionType, setActionType] = useState<ActionType>('DEPOSIT');
    const [amountText, setAmountText] = useState('');
    const [description, setDescription] = useState('');
    const [paymentMethod, setPaymentMethod] = useState('VNPAY');
    const [dateRange, setDateRange] = useState('ALL');
    const [redirectingToPayOS, setRedirectingToPayOS] = useState(false);
    const [verifyingPayOS, setVerifyingPayOS] = useState(false);
    const [filterType, setFilterType] = useState<TransactionFilter>('ALL');
    const [showBankAccountModal, setShowBankAccountModal] = useState(false);
    const [copiedAccount, setCopiedAccount] = useState(false);

    const amount = useMemo(() => Number(amountText), [amountText]);
    const canUpgradeVip =
        user != null &&
        (user.role === 'TENANT' || user.role === 'LANDLORD') &&
        user.isVip !== true;

    const fetchWalletSnapshot = async (selectedFilter: TransactionFilter = filterType) => {
        const transactionType = selectedFilter === 'ALL' ? undefined : selectedFilter;
        const [walletRes, txRes] = await Promise.all([
            getMyWalletRequest(),
            getMyWalletTransactionsRequest({ page: 1, limit: 50, type: transactionType }),
        ]);
        return {
            wallet: walletRes.data,
            transactions: txRes.data || [],
        };
    };

    const loadWallet = async (selectedFilter: TransactionFilter = filterType) => {
        const snapshot = await fetchWalletSnapshot(selectedFilter);
        setWallet(snapshot.wallet);
        setTransactions(snapshot.transactions);
    };

    useEffect(() => {
        setLoading(true);
        loadWallet(filterType)
            .catch((e) => setError(e instanceof Error ? e.message : 'Không tải được ví'))
            .finally(() => setLoading(false));
    }, [filterType]);

    useEffect(() => {
        const pollIntervalMs = 25000;
        const intervalId = window.setInterval(() => {
            const currentBalance = wallet?.balance || 0;

            fetchWalletSnapshot(filterType)
                .then((snapshot) => {
                    setWallet(snapshot.wallet);
                    setTransactions(snapshot.transactions);

                    if (snapshot.wallet.balance > currentBalance) {
                        showToast('Ví đã được cập nhật: bạn vừa nhận thêm tiền.', 'success');
                    }
                })
                .catch(() => {});
        }, pollIntervalMs);

        return () => window.clearInterval(intervalId);
    }, [wallet?.balance, filterType]);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const source = (params.get('source') || '').toLowerCase();
        const type = (params.get('type') || '').toLowerCase();
        const orderCode = params.get('orderCode') || params.get('ordercode') || '';

        if (source !== 'payos') return;

        if (type === 'cancel') {
            showToast('Bạn đã hủy giao dịch nạp tiền.', 'info');
            window.history.replaceState({}, document.title, window.location.pathname);
            return;
        }

        if (!orderCode) {
            setError('Không nhận được mã giao dịch PayOS để xác minh nạp ví.');
            window.history.replaceState({}, document.title, window.location.pathname);
            return;
        }

        setVerifyingPayOS(true);
        setError(null);
        verifyWalletDepositRequest(orderCode)
            .then(async (res) => {
                const confirmed = Boolean(res.data?.confirmed || res.data?.alreadyConfirmed);
                if (!confirmed) {
                    const payosStatus = res.data?.payosStatus || 'PENDING';
                    showToast(`Giao dịch đang ${payosStatus}. Vui lòng kiểm tra lại sau.`, 'info');
                    return;
                }

                showToast('Nạp tiền thành công. Số dư ví đã được cập nhật.', 'success');
                await loadWallet(filterType);
            })
            .catch((e) => {
                setError(e instanceof Error ? e.message : 'Không thể xác minh giao dịch nạp ví');
            })
            .finally(() => {
                setVerifyingPayOS(false);
                window.history.replaceState({}, document.title, window.location.pathname);
            });
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setMessage(null);

        if (!Number.isFinite(amount) || amount <= 0) {
            setError('Vui lòng nhập số tiền hợp lệ lớn hơn 0');
            return;
        }

        setSubmitting(true);
        try {
            const body = {
                amount,
                description: description.trim() || undefined,
            };
            if (actionType === 'DEPOSIT') {
                if (paymentMethod === 'VNPAY') {
                    showToast('Đang tạo liên kết thanh toán VNPay...', 'info');
                    setRedirectingToPayOS(true);
                    const vnpayRes = await createVNPayPaymentUrl({
                        amount,
                        customer_name: user?.fullName || 'Khách hàng RentMate',
                        customer_phone: user?.phoneNumber || '0901234567',
                        return_url: 'http://localhost:5283/vnpay/callback',
                    });

                    const paymentUrl = vnpayRes?.payment_url;
                    if (!paymentUrl) {
                        throw new Error('Không nhận được liên kết thanh toán từ VNPay');
                    }

                    showToast('Đang chuyển hướng tới VNPay Sandbox...', 'success');
                    window.setTimeout(() => {
                        window.location.href = paymentUrl;
                    }, 400);
                    return;
                }

                const res = await depositWalletRequest(body);
                const checkoutUrl = res?.data?.payment?.checkoutUrl;
                if (!checkoutUrl) {
                    throw new Error('Không nhận được link thanh toán cho nạp ví');
                }

                showToast('Đang chuyển tới cổng thanh toán để nạp ví...', 'info');
                setRedirectingToPayOS(true);
                window.setTimeout(() => {
                    window.location.href = checkoutUrl;
                }, 500);
                return;
            } else {
                const res = await withdrawWalletRequest(body);
                showToast(res.message || 'Yêu cầu rút tiền đã được gửi và đang chờ Admin duyệt.', 'info');
            }
            setAmountText('');
            setDescription('');
            await loadWallet(filterType);
        } catch (e) {
            const errStr = e instanceof Error ? e.message : 'Thao tác thất bại';
            setError(errStr);
            showToast(errStr, 'error');
        } finally {
            setSubmitting(false);
        }
    };

    const isCredit = (type: string) => type === 'DEPOSIT' || type === 'REFUND' || type === 'PREORDER';

    // Format transaction timestamp: "HH:mm:ss dd/MM/yyyy"
    const formatTxDate = (isoStr: string) => {
        try {
            const d = new Date(isoStr);
            const time = d.toTimeString().split(' ')[0];
            const date = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
            return `${time} ${date}`;
        } catch {
            return isoStr;
        }
    };

    const handleCopyAccount = () => {
        navigator.clipboard.writeText('1029384756');
        setCopiedAccount(true);
        showToast('Đã sao chép số tài khoản', 'success');
        setTimeout(() => setCopiedAccount(false), 2000);
    };

    const content = (
        <div className="space-y-5">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">Ví tiền</h1>
                <p className="mt-1 text-xs text-slate-500">Quản lý số dư và lịch sử giao dịch.</p>

                {/* VIP Status Link */}
                <div className="mt-2.5">
                    {user?.isVip === true ? (
                        <button
                            type="button"
                            onClick={() => navigate('/vip-plans')}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 hover:text-emerald-700 transition-colors cursor-pointer"
                        >
                            <Crown className="h-3.5 w-3.5 text-emerald-600 fill-emerald-600/20" />
                            <span>Tài khoản VIP đang hoạt động</span>
                            <ChevronRight className="h-3.5 w-3.5 text-emerald-600" />
                        </button>
                    ) : canUpgradeVip ? (
                        <button
                            type="button"
                            onClick={() => {
                                trackEvent('vip_cta_clicked', { source: 'wallet' });
                                navigate('/vip-plans?source=wallet');
                            }}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-600 hover:text-amber-700 transition-colors cursor-pointer"
                        >
                            <Crown className="h-3.5 w-3.5 text-amber-600 fill-amber-600/20" />
                            <span>Nâng cấp VIP để nhận thêm ưu đãi</span>
                            <ChevronRight className="h-3.5 w-3.5 text-amber-600" />
                        </button>
                    ) : null}
                </div>
            </div>

            {redirectingToPayOS && (
                <div className="rounded-xl border border-primary/20 bg-primary-soft px-4 py-2.5 text-xs text-primary">
                    Đang chuyển tới cổng thanh toán PayOS...
                </div>
            )}

            {verifyingPayOS && (
                <div className="rounded-xl border border-primary/20 bg-primary-soft px-4 py-2.5 text-xs text-primary">
                    Đang xác minh giao dịch nạp ví từ PayOS...
                </div>
            )}

            {/* Top 3 Summary Cards */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {/* 1. Số dư hiện tại */}
                <div className="flex items-center justify-between rounded-2xl border border-slate-100 bg-white p-4.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)] transition-shadow hover:shadow-xs">
                    <div className="flex items-center gap-3.5">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-2xs">
                            <Wallet className="h-6 w-6" />
                        </div>
                        <div>
                            <p className="text-xs font-normal text-slate-500">Số dư hiện tại</p>
                            <p className="mt-0.5 text-xl sm:text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                                {formatVnd(wallet?.balance ?? 0)}
                            </p>
                        </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                </div>

                {/* 2. Tổng nạp tiền */}
                <div className="flex items-center justify-between rounded-2xl border border-slate-100 bg-white p-4.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)] transition-shadow hover:shadow-xs">
                    <div className="flex items-center gap-3.5">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                            <ArrowUpRight className="h-6 w-6" />
                        </div>
                        <div>
                            <p className="text-xs font-normal text-slate-500">Tổng nạp tiền</p>
                            <p className="mt-0.5 text-xl sm:text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                                {formatVnd(wallet?.totalDeposited ?? 0)}
                            </p>
                            <p className="mt-0.5 text-[11px] font-normal text-slate-400">+20% so với tháng trước</p>
                        </div>
                    </div>
                    <MiniRedTrend />
                </div>

                {/* 3. Tổng rút tiền */}
                <div className="flex items-center justify-between rounded-2xl border border-slate-100 bg-white p-4.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)] transition-shadow hover:shadow-xs">
                    <div className="flex items-center gap-3.5">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                            <ArrowDownLeft className="h-6 w-6" />
                        </div>
                        <div>
                            <p className="text-xs font-normal text-slate-500">Tổng rút tiền</p>
                            <p className="mt-0.5 text-xl sm:text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                                {formatVnd(wallet?.totalWithdrawn ?? 0)}
                            </p>
                            <p className="mt-0.5 text-[11px] font-normal text-slate-400">-10% so với tháng trước</p>
                        </div>
                    </div>
                    <MiniRedTrend />
                </div>
            </div>

            {/* Main Content Split: Left (History) & Right (Quick actions + Form) */}
            <div className="grid grid-cols-1 items-start gap-4.5 lg:grid-cols-[1fr_320px]">
                {/* Left: Lịch sử giao dịch */}
                <div className="rounded-2xl border border-slate-100 bg-white p-4 sm:p-5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
                    {/* Header with Title and Date Dropdown */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                        <h2 className="text-sm sm:text-base font-bold text-slate-900">Lịch sử giao dịch</h2>
                        <div className="relative">
                            <select
                                value={dateRange}
                                onChange={(e) => setDateRange(e.target.value)}
                                className="h-8 appearance-none rounded-xl border border-slate-200 bg-white pl-8 pr-7 text-xs font-medium text-slate-700 outline-none transition-colors hover:border-slate-300 focus:border-primary focus:ring-2 focus:ring-primary/10 cursor-pointer shadow-2xs"
                            >
                                <option value="ALL">Tất cả thời gian</option>
                                <option value="THIS_MONTH">Tháng này</option>
                                <option value="LAST_MONTH">Tháng trước</option>
                                <option value="LAST_3_MONTHS">3 tháng gần đây</option>
                            </select>
                            <Calendar className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-500" />
                            <ChevronDown className="pointer-events-none absolute right-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                        </div>
                    </div>

                    {/* Filter Tabs */}
                    <div className="mt-3.5 flex flex-wrap gap-1.5 overflow-x-auto pb-1 text-xs">
                        {transactionFilterOptions.map((option) => (
                            <button
                                key={option.value}
                                type="button"
                                onClick={() => setFilterType(option.value)}
                                className={`rounded-lg px-3 py-1.5 text-xs transition-colors cursor-pointer ${
                                    filterType === option.value
                                        ? 'bg-primary-soft text-primary font-semibold'
                                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-normal'
                                }`}
                            >
                                {option.label}
                            </button>
                        ))}
                    </div>

                    {/* Transactions List */}
                    <div className="mt-2 divide-y divide-slate-100">
                        {loading ? (
                            <div className="flex items-center justify-center py-10 text-xs text-slate-500">
                                <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                                Đang tải lịch sử giao dịch...
                            </div>
                        ) : transactions.length === 0 ? (
                            <div className="py-10 text-center text-xs text-slate-500">
                                Chưa có giao dịch nào trong danh mục này.
                            </div>
                        ) : (
                            transactions.map((tx) => {
                                const credit = isCredit(tx.type);

                                // Icon styling per transaction type matching screenshot
                                let iconEl = <ArrowDownToLine className="h-4.5 w-4.5" />;
                                let iconBg = 'bg-emerald-50 text-emerald-600';

                                if (tx.type === 'DEPOSIT') {
                                    iconEl = <ArrowUpRight className="h-4.5 w-4.5" />;
                                    iconBg = 'bg-blue-50 text-primary';
                                } else if (tx.type === 'WITHDRAW') {
                                    iconEl = <ArrowDownLeft className="h-4.5 w-4.5" />;
                                    iconBg = 'bg-amber-50 text-amber-600';
                                } else if (tx.type === 'PAYMENT') {
                                    iconEl = <CreditCard className="h-4.5 w-4.5" />;
                                    iconBg = 'bg-purple-50 text-purple-600';
                                } else if (tx.type === 'REFUND') {
                                    iconEl = <RotateCcw className="h-4.5 w-4.5" />;
                                    iconBg = 'bg-amber-50 text-amber-600';
                                }

                                return (
                                    <div
                                        key={tx.id}
                                        className="flex items-center justify-between gap-3 py-3 px-1 transition-colors hover:bg-slate-50/60 rounded-xl"
                                    >
                                        {/* Left: Icon + Description */}
                                        <div className="flex items-center gap-3 min-w-0 flex-1">
                                            <div
                                                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconBg}`}
                                            >
                                                {iconEl}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p className="text-xs sm:text-sm font-bold text-slate-900">
                                                    {txTypeLabel(tx.type)}
                                                </p>
                                                <p className="mt-0.5 truncate text-xs text-slate-500">
                                                    {tx.description || 'Giao dịch ví điện tử'}
                                                </p>
                                                <p className="mt-0.5 text-[11px] text-slate-400 tabular-nums">
                                                    {formatTxDate(tx.createdAt)}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Right: Amount + Status + Action Menu */}
                                        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
                                            <div className="text-right">
                                                <p
                                                    className={`text-xs sm:text-sm font-bold tabular-nums ${
                                                        credit
                                                            ? 'text-emerald-600'
                                                            : 'text-rose-600'
                                                    }`}
                                                >
                                                    {credit ? '+' : '-'}
                                                    {formatVnd(Math.abs(tx.amount))}
                                                </p>
                                                <div className="mt-0.5">
                                                    {tx.status === 'PENDING' ? (
                                                        <span className="inline-flex rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 border border-amber-200">
                                                            Chờ duyệt
                                                        </span>
                                                    ) : tx.status === 'CANCELLED' || tx.status === 'FAILED' ? (
                                                        <span className="inline-flex rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700 border border-rose-200">
                                                            {tx.status === 'CANCELLED' ? 'Đã từ chối' : 'Thất bại'}
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200">
                                                            Thành công
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            <button
                                                type="button"
                                                aria-label="Thao tác"
                                                className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                                            >
                                                <MoreHorizontal className="h-3.5 w-3.5" />
                                            </button>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>

                {/* Right Column: Quick Actions + Deposit / Withdraw Form */}
                <div className="space-y-4.5">
                    {/* Panel 1: Thao tác nhanh */}
                    <div className="rounded-2xl border border-slate-100 bg-white p-4.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
                        <h2 className="mb-3 text-sm sm:text-base font-bold text-slate-900">Thao tác nhanh</h2>
                        <div className="grid grid-cols-2 gap-2.5">
                            {/* Nạp tiền */}
                            <button
                                type="button"
                                onClick={() => {
                                    setActionType('DEPOSIT');
                                    const input = document.getElementById('wallet-amount-input');
                                    input?.focus();
                                }}
                                className="flex flex-col items-center justify-center gap-1.5 rounded-xl bg-slate-50/70 border border-slate-100/80 p-3 transition-colors hover:bg-slate-100/70 cursor-pointer"
                            >
                                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
                                    <Plus className="h-3.5 w-3.5" />
                                </div>
                                <span className="text-xs font-medium text-slate-700">Nạp tiền</span>
                            </button>

                            {/* Rút tiền */}
                            <button
                                type="button"
                                onClick={() => {
                                    setActionType('WITHDRAW');
                                    const input = document.getElementById('wallet-amount-input');
                                    input?.focus();
                                }}
                                className="flex flex-col items-center justify-center gap-1.5 rounded-xl bg-slate-50/70 border border-slate-100/80 p-3 transition-colors hover:bg-slate-100/70 cursor-pointer"
                            >
                                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-600 text-white">
                                    <ArrowUp className="h-3.5 w-3.5" />
                                </div>
                                <span className="text-xs font-medium text-slate-700">Rút tiền</span>
                            </button>

                            {/* Xem tài khoản */}
                            <button
                                type="button"
                                onClick={() => setShowBankAccountModal(true)}
                                className="flex flex-col items-center justify-center gap-1.5 rounded-xl bg-slate-50/70 border border-slate-100/80 p-3 transition-colors hover:bg-slate-100/70 cursor-pointer"
                            >
                                <FileText className="h-5 w-5 text-primary" />
                                <span className="text-xs font-medium text-slate-700">Xem tài khoản</span>
                            </button>

                            {/* Lịch sử */}
                            <button
                                type="button"
                                onClick={() => {
                                    setFilterType('ALL');
                                    window.scrollTo({ top: 300, behavior: 'smooth' });
                                }}
                                className="flex flex-col items-center justify-center gap-1.5 rounded-xl bg-slate-50/70 border border-slate-100/80 p-3 transition-colors hover:bg-slate-100/70 cursor-pointer"
                            >
                                <Clock className="h-5 w-5 text-purple-500" />
                                <span className="text-xs font-medium text-slate-700">Lịch sử</span>
                            </button>
                        </div>
                    </div>

                    {/* Panel 2: Nạp / Rút tiền */}
                    <div className="rounded-2xl border border-slate-100 bg-white p-4.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
                        <h2 className="mb-3 text-sm sm:text-base font-bold text-slate-900">Nạp / Rút tiền</h2>

                        {error && (
                            <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700">
                                {error}
                            </div>
                        )}
                        {message && (
                            <div className="mb-3 rounded-xl border border-primary/20 bg-primary-soft p-2.5 text-xs text-primary">
                                {message}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-3">
                            {/* Segmented Switcher */}
                            <div className="grid grid-cols-2 rounded-xl bg-slate-100/90 p-1">
                                <button
                                    type="button"
                                    onClick={() => setActionType('DEPOSIT')}
                                    className={`rounded-lg py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                                        actionType === 'DEPOSIT'
                                            ? 'border border-primary bg-white text-primary shadow-2xs'
                                            : 'text-slate-500 hover:text-slate-800'
                                    }`}
                                >
                                    Nạp tiền
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setActionType('WITHDRAW')}
                                    className={`rounded-lg py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                                        actionType === 'WITHDRAW'
                                            ? 'border border-primary bg-white text-primary shadow-2xs'
                                            : 'text-slate-500 hover:text-slate-800'
                                    }`}
                                >
                                    Rút tiền
                                </button>
                            </div>

                            {/* Số tiền (VNĐ) */}
                            <div>
                                <label className="mb-1 block text-xs font-medium text-slate-700">
                                    Số tiền (VNĐ)
                                </label>
                                <div className="relative">
                                    <input
                                        id="wallet-amount-input"
                                        type="number"
                                        min={10000}
                                        step={10000}
                                        value={amountText}
                                        onChange={(e) => setAmountText(e.target.value)}
                                        placeholder="Nhập số tiền"
                                        className="h-9.5 w-full rounded-xl border border-slate-200 bg-white px-3 pr-9 text-xs tabular-nums text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/10"
                                    />
                                    <Coins className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-slate-400" />
                                </div>
                            </div>

                            {/* Phương thức nạp / rút */}
                            <div>
                                <label className="mb-1 block text-xs font-medium text-slate-700">
                                    {actionType === 'DEPOSIT' ? 'Phương thức nạp' : 'Phương thức rút'}
                                </label>
                                <div className="relative">
                                    <select
                                        value={paymentMethod}
                                        onChange={(e) => setPaymentMethod(e.target.value)}
                                        className="h-9.5 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-8 pr-8 text-xs font-medium text-slate-800 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/10 cursor-pointer"
                                    >
                                        {actionType === 'DEPOSIT' ? (
                                            <option value="VNPAY">Cổng VNPay QR (Sandbox)</option>
                                        ) : (
                                            <option value="BANK">Tài khoản ngân hàng liên kết</option>
                                        )}
                                    </select>
                                    <Landmark className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
                                    <ChevronDown className="pointer-events-none absolute right-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                                </div>
                            </div>

                            {/* Ghi chú */}
                            <div>
                                <label className="mb-1 block text-xs font-medium text-slate-700">
                                    {actionType === 'WITHDRAW' ? 'Thông tin nhận tiền / Ghi chú' : 'Ghi chú (không bắt buộc)'}
                                </label>
                                <input
                                    type="text"
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    placeholder={
                                        actionType === 'WITHDRAW'
                                            ? 'Ví dụ: Rút về STK 1903... Techcombank - NGUYEN VAN A'
                                            : 'Ví dụ: Nạp tiền để thanh toán tiền phòng...'
                                    }
                                    className="h-9.5 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/10"
                                />
                            </div>

                            {/* Withdrawal notice */}
                            {actionType === 'WITHDRAW' && (
                                <div className="rounded-xl bg-amber-50/80 border border-amber-200/60 p-3 text-[11px] text-amber-800 flex items-start gap-2.5">
                                    <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                                    <span className="leading-relaxed">
                                        Yêu cầu rút tiền sẽ được gửi tới <strong>hàng đợi chờ Quản trị viên duyệt</strong>. Sau khi được duyệt, số tiền sẽ được chuyển vào tài khoản ngân hàng của bạn.
                                    </span>
                                </div>
                            )}

                            {/* Submit button */}
                            <button
                                type="submit"
                                disabled={submitting}
                                className="mt-2 w-full h-10 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground font-semibold text-xs transition-colors shadow-xs cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {submitting
                                    ? 'Đang xử lý...'
                                    : actionType === 'DEPOSIT'
                                      ? 'Xác nhận nạp tiền'
                                      : 'Xác nhận rút tiền'}
                            </button>
                        </form>
                    </div>
                </div>
            </div>

            {/* Bank Account Modal (Xem tài khoản) */}
            {showBankAccountModal && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
                    onClick={() => setShowBankAccountModal(false)}
                >
                    <div
                        className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-5 shadow-xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <h3 className="text-sm sm:text-base font-bold text-slate-900">Tài khoản ngân hàng liên kết</h3>
                            <button
                                type="button"
                                onClick={() => setShowBankAccountModal(false)}
                                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="mt-4 space-y-3.5 text-xs">
                            <div className="rounded-xl border border-primary/20 bg-primary-soft p-4">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-2xs">
                                        <Landmark className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <p className="font-bold text-slate-900 text-sm">Vietcombank</p>
                                        <p className="text-xs text-slate-500">Ngân hàng TMCP Ngoại thương Việt Nam</p>
                                    </div>
                                </div>

                                <div className="mt-3.5 space-y-2 border-t border-primary/10 pt-3 text-xs">
                                    <div className="flex items-center justify-between">
                                        <span className="text-slate-500">Số tài khoản:</span>
                                        <div className="flex items-center gap-1.5 font-bold tabular-nums text-slate-900">
                                            <span>1029384756</span>
                                            <button
                                                type="button"
                                                onClick={handleCopyAccount}
                                                className="rounded p-1 text-primary hover:bg-primary/10 cursor-pointer"
                                                title="Sao chép"
                                            >
                                                {copiedAccount ? (
                                                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                                                ) : (
                                                    <Copy className="h-3.5 w-3.5" />
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-slate-500">Chủ tài khoản:</span>
                                        <span className="font-semibold text-slate-900 uppercase">
                                            {user?.fullName || 'NGUYEN VAN CHU TRO'}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-slate-500">Trạng thái:</span>
                                        <span className="inline-flex rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                            Đã xác thực chính chủ
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <p className="text-xs text-slate-500 leading-relaxed">
                                Tiền rút từ ví sẽ được chuyển tự động về số tài khoản ngân hàng đã liên kết ở trên trong vòng 5-15 phút.
                            </p>
                        </div>

                        <div className="mt-5 flex justify-end">
                            <button
                                type="button"
                                onClick={() => setShowBankAccountModal(false)}
                                className="h-8.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary-hover cursor-pointer shadow-2xs"
                            >
                                Đóng
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );

    if (embeddedInRentalMgmt) {
        return content;
    }

    return (
        <div className="min-h-dvh bg-slate-50/50 flex flex-col">
            <Header onLogin={() => navigate('/login')} onRegister={() => navigate('/register')} />
            <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6.5">
                {content}
            </main>
            <Footer />
        </div>
    );
}
