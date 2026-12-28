import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { DatePicker } from 'antd';
import type { Dayjs } from 'dayjs';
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
import { getApiUrl } from '@/lib/api-config';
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
import { parseApiDate } from '@/lib/date';

type ActionType = 'DEPOSIT' | 'WITHDRAW';
type TransactionFilter = 'ALL' | WalletTransactionItem['type'];

function getTransactionFilterOptions(t: TFunction): Array<{ value: TransactionFilter; label: string }> {
    return [
        { value: 'ALL', label: t('ten.wallet.filters.ALL') },
        { value: 'PREORDER', label: t('ten.wallet.filters.PREORDER') },
        { value: 'DEPOSIT', label: t('ten.wallet.filters.DEPOSIT') },
        { value: 'WITHDRAW', label: t('ten.wallet.filters.WITHDRAW') },
        { value: 'PAYMENT', label: t('ten.wallet.filters.PAYMENT') },
        { value: 'REFUND', label: t('ten.wallet.filters.REFUND') },
    ];
}

function formatVnd(value: number): string {
    return `${new Intl.NumberFormat('vi-VN').format(value || 0)} đ`;
}

function txTypeLabel(type: WalletTransactionItem['type'], t: TFunction): string {
    if (type === 'DEPOSIT') return t('ten.wallet.txType.DEPOSIT');
    if (type === 'WITHDRAW') return t('ten.wallet.txType.WITHDRAW');
    if (type === 'REFUND') return t('ten.wallet.txType.REFUND');
    if (type === 'PAYMENT') return t('ten.wallet.txType.PAYMENT');
    if (type === 'PREORDER') return t('ten.wallet.txType.PREORDER');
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
    const { t } = useTranslation();
    const navigate = useNavigate();
    const location = useLocation();
    const embeddedInRentalMgmt = location.pathname.startsWith('/rental-management');
    const { user } = useAuth();
    const transactionFilterOptions = useMemo(() => getTransactionFilterOptions(t), [t]);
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
    const [selectedDate, setSelectedDate] = useState<Dayjs | null>(null);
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
            .catch((e) => setError(e instanceof Error ? e.message : t('ten.wallet.loadError')))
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
                        showToast(t('ten.wallet.balanceUpdatedToast'), 'success');
                    }
                })
                .catch(() => {});
        }, pollIntervalMs);

        return () => window.clearInterval(intervalId);
    }, [wallet?.balance, filterType, t]);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const source = (params.get('source') || '').toLowerCase();
        const type = (params.get('type') || '').toLowerCase();
        const orderCode = params.get('orderCode') || params.get('ordercode') || '';

        if (source !== 'payos') return;

        if (type === 'cancel') {
            showToast(t('ten.wallet.depositCancelledToast'), 'info');
            window.history.replaceState({}, document.title, window.location.pathname);
            return;
        }

        if (!orderCode) {
            setError(t('ten.wallet.missingOrderCodeError'));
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
                    showToast(t('ten.wallet.txPendingToast', { status: payosStatus }), 'info');
                    return;
                }

                showToast(t('ten.wallet.depositSuccessToast'), 'success');
                await loadWallet(filterType);
            })
            .catch((e) => {
                setError(e instanceof Error ? e.message : t('ten.wallet.verifyDepositError'));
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
            setError(t('ten.wallet.invalidAmountError'));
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
                    showToast(t('ten.wallet.creatingVnpayToast'), 'info');
                    setRedirectingToPayOS(true);
                    const vnpayRes = await createVNPayPaymentUrl({
                        amount,
                        customer_name: user?.fullName || t('ten.wallet.defaultCustomerName'),
                        customer_phone: user?.phone || '0901234567',
                        return_url: getApiUrl('/vnpay/callback'),
                    });

                    const paymentUrl = vnpayRes?.payment_url;
                    if (!paymentUrl) {
                        throw new Error(t('ten.wallet.missingVnpayUrlError'));
                    }

                    showToast(t('ten.wallet.redirectingVnpayToast'), 'success');
                    window.setTimeout(() => {
                        window.location.href = paymentUrl;
                    }, 400);
                    return;
                }

                const res = await depositWalletRequest(body);
                const checkoutUrl = res?.data?.payment?.checkoutUrl;
                if (!checkoutUrl) {
                    throw new Error(t('ten.wallet.missingPayosUrlError'));
                }

                showToast(t('ten.wallet.redirectingPayosToast'), 'info');
                setRedirectingToPayOS(true);
                window.setTimeout(() => {
                    window.location.href = checkoutUrl;
                }, 500);
                return;
            } else {
                const res = await withdrawWalletRequest(body);
                showToast(res.message || t('ten.wallet.withdrawSubmittedToast'), 'info');
            }
            setAmountText('');
            setDescription('');
            await loadWallet(filterType);
        } catch (e) {
            const errStr = e instanceof Error ? e.message : t('ten.wallet.actionFailed');
            setError(errStr);
            showToast(errStr, 'error');
        } finally {
            setSubmitting(false);
        }
    };

    const isCredit = (type: string, txAmount: number) =>
        txAmount >= 0 && (type === 'DEPOSIT' || type === 'REFUND' || type === 'PREORDER');

    // Format transaction timestamp: "HH:mm:ss dd/MM/yyyy"
    const formatTxDate = (isoStr: string) => {
        try {
            const d = parseApiDate(isoStr);
            if (Number.isNaN(d.getTime())) return isoStr;
            const time = d.toTimeString().split(' ')[0];
            const date = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
            return `${time} ${date}`;
        } catch {
            return isoStr;
        }
    };

    const filteredTransactions = useMemo(() => {
        if (selectedDate) {
            return transactions.filter((tx) => {
                const d = parseApiDate(tx.createdAt);
                return (
                    !Number.isNaN(d.getTime()) &&
                    d.getFullYear() === selectedDate.year() &&
                    d.getMonth() === selectedDate.month() &&
                    d.getDate() === selectedDate.date()
                );
            });
        }
        if (dateRange === 'ALL') return transactions;

        const now = new Date();
        let start: Date;
        let end: Date | null = null;
        if (dateRange === 'THIS_MONTH') {
            start = new Date(now.getFullYear(), now.getMonth(), 1);
        } else if (dateRange === 'LAST_MONTH') {
            start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
            end = new Date(now.getFullYear(), now.getMonth(), 1);
        } else {
            // LAST_3_MONTHS
            start = new Date(now.getFullYear(), now.getMonth() - 2, 1);
        }

        return transactions.filter((tx) => {
            const d = parseApiDate(tx.createdAt);
            if (Number.isNaN(d.getTime())) return false;
            return d >= start && (!end || d < end);
        });
    }, [transactions, dateRange, selectedDate]);

    const handleCopyAccount = () => {
        navigator.clipboard.writeText('1029384756');
        setCopiedAccount(true);
        showToast(t('ten.wallet.copiedAccountToast'), 'success');
        setTimeout(() => setCopiedAccount(false), 2000);
    };

    const content = (
        <div className="space-y-5">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">{t('ten.wallet.title')}</h1>
                <p className="mt-1 text-xs text-slate-500">{t('ten.wallet.subtitle')}</p>

                {/* VIP Status Link */}
                <div className="mt-2.5">
                    {user?.isVip === true ? (
                        <button
                            type="button"
                            onClick={() => navigate('/vip-plans')}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 hover:text-emerald-700 transition-colors cursor-pointer"
                        >
                            <Crown className="h-3.5 w-3.5 text-emerald-600 fill-emerald-600/20" />
                            <span>{t('ten.wallet.vipActive')}</span>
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
                            <span>{t('ten.wallet.upgradeVip')}</span>
                            <ChevronRight className="h-3.5 w-3.5 text-amber-600" />
                        </button>
                    ) : null}
                </div>
            </div>

            {redirectingToPayOS && (
                <div className="rounded-xl border border-primary/20 bg-primary-soft px-4 py-2.5 text-xs text-primary">
                    {t('ten.wallet.redirectingPayosBanner')}
                </div>
            )}

            {verifyingPayOS && (
                <div className="rounded-xl border border-primary/20 bg-primary-soft px-4 py-2.5 text-xs text-primary">
                    {t('ten.wallet.verifyingPayosBanner')}
                </div>
            )}

            {/* Top 3 Summary Cards */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {/* 1. Current Balance */}
                <div className="flex items-center justify-between rounded-2xl border border-slate-100 bg-white p-4.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)] transition-shadow hover:shadow-xs">
                    <div className="flex items-center gap-3.5">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-2xs">
                            <Wallet className="h-6 w-6" />
                        </div>
                        <div>
                            <p className="text-xs font-normal text-slate-500">{t('ten.wallet.currentBalance')}</p>
                            <p className="mt-0.5 text-xl sm:text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                                {formatVnd(wallet?.balance ?? 0)}
                            </p>
                        </div>
                    </div>
                </div>

                {/* 2. Total Deposited */}
                <div className="flex items-center justify-between rounded-2xl border border-slate-100 bg-white p-4.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)] transition-shadow hover:shadow-xs">
                    <div className="flex items-center gap-3.5">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                            <ArrowUpRight className="h-6 w-6" />
                        </div>
                        <div>
                            <p className="text-xs font-normal text-slate-500">{t('ten.wallet.totalDeposited')}</p>
                            <p className="mt-0.5 text-xl sm:text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                                {formatVnd(wallet?.totalDeposited ?? 0)}
                            </p>
                            <p className="mt-0.5 text-[11px] font-normal text-slate-400">{t('ten.wallet.depositedTrend')}</p>
                        </div>
                    </div>
                    <MiniRedTrend />
                </div>

                {/* 3. Total Withdrawn */}
                <div className="flex items-center justify-between rounded-2xl border border-slate-100 bg-white p-4.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)] transition-shadow hover:shadow-xs">
                    <div className="flex items-center gap-3.5">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                            <ArrowDownLeft className="h-6 w-6" />
                        </div>
                        <div>
                            <p className="text-xs font-normal text-slate-500">{t('ten.wallet.totalWithdrawn')}</p>
                            <p className="mt-0.5 text-xl sm:text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                                {formatVnd(wallet?.totalWithdrawn ?? 0)}
                            </p>
                            <p className="mt-0.5 text-[11px] font-normal text-slate-400">{t('ten.wallet.withdrawnTrend')}</p>
                        </div>
                    </div>
                    <MiniRedTrend />
                </div>
            </div>

            {/* Main Content Split: Left (History) & Right (Quick actions + Form) */}
            <div className="grid grid-cols-1 items-start gap-4.5 lg:grid-cols-[1fr_320px]">
                {/* Left: Transaction History */}
                <div className="rounded-2xl border border-slate-100 bg-white p-4 sm:p-5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
                    {/* Header with Title and Date Dropdown */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                        <h2 className="text-sm sm:text-base font-bold text-slate-900">{t('ten.wallet.transactionHistory')}</h2>
                        <div className="flex flex-wrap items-center gap-2">
                            <DatePicker
                                value={selectedDate}
                                onChange={(date) => {
                                    setSelectedDate(date);
                                    if (date) setDateRange('ALL');
                                }}
                                placeholder={t('ten.wallet.selectDate')}
                                format="DD/MM/YYYY"
                                allowClear
                                className="h-8 w-36 rounded-xl text-xs"
                            />
                            <div className="relative">
                                <select
                                    value={dateRange}
                                    onChange={(e) => {
                                        setDateRange(e.target.value);
                                        setSelectedDate(null);
                                    }}
                                    className="h-8 appearance-none rounded-xl border border-slate-200 bg-white pl-8 pr-7 text-xs font-medium text-slate-700 outline-none transition-colors hover:border-slate-300 focus:border-primary focus:ring-2 focus:ring-primary/10 cursor-pointer shadow-2xs"
                                >
                                    <option value="ALL">{t('ten.wallet.range.all')}</option>
                                    <option value="THIS_MONTH">{t('ten.wallet.range.thisMonth')}</option>
                                    <option value="LAST_MONTH">{t('ten.wallet.range.lastMonth')}</option>
                                    <option value="LAST_3_MONTHS">{t('ten.wallet.range.last3Months')}</option>
                                </select>
                                <Calendar className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-500" />
                                <ChevronDown className="pointer-events-none absolute right-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                            </div>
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
                                {t('ten.wallet.loadingTransactions')}
                            </div>
                        ) : filteredTransactions.length === 0 ? (
                            <div className="py-10 text-center text-xs text-slate-500">
                                {t('ten.wallet.emptyTransactions')}
                            </div>
                        ) : (
                            filteredTransactions.map((tx) => {
                                const credit = isCredit(tx.type, tx.amount);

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
                                                    {txTypeLabel(tx.type, t)}
                                                </p>
                                                <p className="mt-0.5 truncate text-xs text-slate-500">
                                                    {tx.description || t('ten.wallet.defaultTxDescription')}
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
                                                            {t('ten.wallet.txStatus.pending')}
                                                        </span>
                                                    ) : tx.status === 'CANCELLED' || tx.status === 'FAILED' ? (
                                                        <span className="inline-flex rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700 border border-rose-200">
                                                            {tx.status === 'CANCELLED' ? t('ten.wallet.txStatus.rejected') : t('ten.wallet.txStatus.failed')}
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200">
                                                            {t('ten.wallet.txStatus.success')}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>

                {/* Right Column: Quick Actions + Deposit / Withdraw Form */}
                <div className="space-y-4.5">
                    {/* Panel 1: Quick Actions */}
                    <div className="rounded-2xl border border-slate-100 bg-white p-4.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
                        <h2 className="mb-3 text-sm sm:text-base font-bold text-slate-900">{t('ten.wallet.quickActions')}</h2>
                        <div className="grid grid-cols-2 gap-2.5">
                            {/* Top up */}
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
                                <span className="text-xs font-medium text-slate-700">{t('ten.wallet.actions.deposit')}</span>
                            </button>

                            {/* Withdraw */}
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
                                <span className="text-xs font-medium text-slate-700">{t('ten.wallet.actions.withdraw')}</span>
                            </button>

                            {/* View account */}
                            <button
                                type="button"
                                onClick={() => setShowBankAccountModal(true)}
                                className="flex flex-col items-center justify-center gap-1.5 rounded-xl bg-slate-50/70 border border-slate-100/80 p-3 transition-colors hover:bg-slate-100/70 cursor-pointer"
                            >
                                <FileText className="h-5 w-5 text-primary" />
                                <span className="text-xs font-medium text-slate-700">{t('ten.wallet.actions.viewAccount')}</span>
                            </button>

                            {/* History */}
                            <button
                                type="button"
                                onClick={() => {
                                    setFilterType('ALL');
                                    window.scrollTo({ top: 300, behavior: 'smooth' });
                                }}
                                className="flex flex-col items-center justify-center gap-1.5 rounded-xl bg-slate-50/70 border border-slate-100/80 p-3 transition-colors hover:bg-slate-100/70 cursor-pointer"
                            >
                                <Clock className="h-5 w-5 text-purple-500" />
                                <span className="text-xs font-medium text-slate-700">{t('ten.wallet.actions.history')}</span>
                            </button>
                        </div>
                    </div>

                    {/* Panel 2: Deposit / Withdraw */}
                    <div className="rounded-2xl border border-slate-100 bg-white p-4.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
                        <h2 className="mb-3 text-sm sm:text-base font-bold text-slate-900">{t('ten.wallet.depositWithdrawTitle')}</h2>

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
                                    {t('ten.wallet.actions.deposit')}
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
                                    {t('ten.wallet.actions.withdraw')}
                                </button>
                            </div>

                            {/* Amount (VND) */}
                            <div>
                                <label className="mb-1 block text-xs font-medium text-slate-700">
                                    {t('ten.wallet.amountLabel')}
                                </label>
                                <div className="relative">
                                    <input
                                        id="wallet-amount-input"
                                        type="number"
                                        min={10000}
                                        step={10000}
                                        value={amountText}
                                        onChange={(e) => setAmountText(e.target.value)}
                                        placeholder={t('ten.wallet.amountPlaceholder')}
                                        className="h-9.5 w-full rounded-xl border border-slate-200 bg-white px-3 pr-9 text-xs tabular-nums text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/10"
                                    />
                                    <Coins className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-slate-400" />
                                </div>
                            </div>

                            {/* Method */}
                            <div>
                                <label className="mb-1 block text-xs font-medium text-slate-700">
                                    {actionType === 'DEPOSIT' ? t('ten.wallet.depositMethodLabel') : t('ten.wallet.withdrawMethodLabel')}
                                </label>
                                <div className="relative">
                                    <select
                                        value={paymentMethod}
                                        onChange={(e) => setPaymentMethod(e.target.value)}
                                        className="h-9.5 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-8 pr-8 text-xs font-medium text-slate-800 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/10 cursor-pointer"
                                    >
                                        {actionType === 'DEPOSIT' ? (
                                            <option value="VNPAY">{t('ten.wallet.methodVnpay')}</option>
                                        ) : (
                                            <option value="BANK">{t('ten.wallet.methodBank')}</option>
                                        )}
                                    </select>
                                    <Landmark className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
                                    <ChevronDown className="pointer-events-none absolute right-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                                </div>
                            </div>

                            {/* Note */}
                            <div>
                                <label className="mb-1 block text-xs font-medium text-slate-700">
                                    {actionType === 'WITHDRAW' ? t('ten.wallet.withdrawNoteLabel') : t('ten.wallet.depositNoteLabel')}
                                </label>
                                <input
                                    type="text"
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    placeholder={
                                        actionType === 'WITHDRAW'
                                            ? t('ten.wallet.withdrawNotePlaceholder')
                                            : t('ten.wallet.depositNotePlaceholder')
                                    }
                                    className="h-9.5 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/10"
                                />
                            </div>

                            {/* Withdrawal notice */}
                            {actionType === 'WITHDRAW' && (
                                <div className="rounded-xl bg-amber-50/80 border border-amber-200/60 p-3 text-[11px] text-amber-800 flex items-start gap-2.5">
                                    <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                                    <span className="leading-relaxed">
                                        {t('ten.wallet.withdrawNoticePrefix')} <strong>{t('ten.wallet.withdrawNoticeStrong')}</strong>{t('ten.wallet.withdrawNoticeSuffix')}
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
                                    ? t('ten.wallet.submitting')
                                    : actionType === 'DEPOSIT'
                                      ? t('ten.wallet.confirmDeposit')
                                      : t('ten.wallet.confirmWithdraw')}
                            </button>
                        </form>
                    </div>
                </div>
            </div>

            {/* Bank Account Modal */}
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
                            <h3 className="text-sm sm:text-base font-bold text-slate-900">{t('ten.wallet.bankModal.title')}</h3>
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
                                        <p className="text-xs text-slate-500">{t('ten.wallet.bankModal.bankFullName')}</p>
                                    </div>
                                </div>

                                <div className="mt-3.5 space-y-2 border-t border-primary/10 pt-3 text-xs">
                                    <div className="flex items-center justify-between">
                                        <span className="text-slate-500">{t('ten.wallet.bankModal.accountNumberLabel')}</span>
                                        <div className="flex items-center gap-1.5 font-bold tabular-nums text-slate-900">
                                            <span>1029384756</span>
                                            <button
                                                type="button"
                                                onClick={handleCopyAccount}
                                                className="rounded p-1 text-primary hover:bg-primary/10 cursor-pointer"
                                                title={t('ten.wallet.bankModal.copy')}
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
                                        <span className="text-slate-500">{t('ten.wallet.bankModal.accountHolderLabel')}</span>
                                        <span className="font-semibold text-slate-900 uppercase">
                                            {user?.fullName || t('ten.wallet.bankModal.defaultAccountHolder')}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-slate-500">{t('ten.wallet.bankModal.statusLabel')}</span>
                                        <span className="inline-flex rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                            {t('ten.wallet.bankModal.verifiedBadge')}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <p className="text-xs text-slate-500 leading-relaxed">
                                {t('ten.wallet.bankModal.note')}
                            </p>
                        </div>

                        <div className="mt-5 flex justify-end">
                            <button
                                type="button"
                                onClick={() => setShowBankAccountModal(false)}
                                className="h-8.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary-hover cursor-pointer shadow-2xs"
                            >
                                {t('ten.wallet.bankModal.close')}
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
