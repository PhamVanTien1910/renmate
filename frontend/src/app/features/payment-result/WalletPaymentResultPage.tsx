import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, XCircle, Loader2, Clock } from 'lucide-react';
import { verifyWalletDepositRequest } from '@/lib/api';

function normalizeStatus(searchParams: URLSearchParams, routeIsCancel: boolean): 'success' | 'cancel' | 'pending' {
    if (routeIsCancel) return 'cancel';
    const code = (searchParams.get('code') || searchParams.get('vnp_ResponseCode') || '').toUpperCase();
    const status = (searchParams.get('status') || searchParams.get('vnp_TransactionStatus') || '').toUpperCase();
    if (code === '00' || status === 'PAID' || status === 'SUCCESS') return 'success';
    if (status === 'CANCELLED' || code === '24') return 'cancel';
    return 'pending';
}

interface WalletPaymentResultPageProps {
    isCancel?: boolean;
}

export function WalletPaymentResultPage({ isCancel = false }: WalletPaymentResultPageProps) {
    const [searchParams] = useSearchParams();
    const initialState = normalizeStatus(searchParams, isCancel);
    const orderCode = searchParams.get('orderCode') || '';
    const amount = searchParams.get('amount') || searchParams.get('vnp_Amount') || '';
    const formattedAmount = amount
        ? Number(amount.length > 8 ? Number(amount) / 100 : amount).toLocaleString('vi-VN') + ' đ'
        : null;

    const [verifying, setVerifying] = useState(initialState === 'success' && !!orderCode);
    const [state, setState] = useState<'success' | 'cancel' | 'pending'>(initialState);
    const [verifyError, setVerifyError] = useState<string | null>(null);

    useEffect(() => {
        if (initialState !== 'success' || !orderCode) return;

        let cancelled = false;
        verifyWalletDepositRequest(orderCode)
            .then((res) => {
                if (cancelled) return;
                setState(res.data?.confirmed || res.data?.alreadyConfirmed ? 'success' : 'pending');
            })
            .catch((err) => {
                if (cancelled) return;
                setVerifyError(err instanceof Error ? err.message : 'Xác minh thất bại');
                setState('pending');
            })
            .finally(() => {
                if (!cancelled) setVerifying(false);
            });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const icon = verifying
        ? <Loader2 className="w-5 h-5 text-muted-foreground animate-spin" aria-hidden />
        : state === 'pending'
            ? <Clock className="w-5 h-5 text-muted-foreground" aria-hidden />
        : state === 'success'
            ? <CheckCircle2 className="w-5 h-5 text-emerald-700" aria-hidden />
            : <XCircle className="w-5 h-5 text-red-700" aria-hidden />;

    const title = verifying
        ? 'Đang xác minh giao dịch...'
        : state === 'success'
            ? 'Nạp tiền ví thành công'
            : state === 'cancel'
                ? 'Bạn đã hủy nạp tiền'
                : 'Đang xử lý giao dịch';

    const description = verifying
        ? 'Vui lòng đợi trong giây lát...'
        : state === 'success'
            ? 'Số tiền đã được cộng vào ví của bạn. Bạn có thể kiểm tra số dư ví ngay bây giờ.'
            : state === 'cancel'
                ? 'Giao dịch nạp tiền đã bị hủy. Bạn có thể thử lại trong trang ví.'
                : verifyError
                    ? `Không thể xác minh tự động: ${verifyError}. Vui lòng kiểm tra ví sau ít phút.`
                    : 'Giao dịch đang được đồng bộ. Vui lòng kiểm tra lại số dư ví trong giây lát.';

    return (
        <main className="min-h-dvh bg-background flex items-center justify-center px-4">
            <section className="w-full max-w-xl rounded-lg border border-border bg-card p-6.5 text-center">
                <div className="flex justify-center mb-2.5">{icon}</div>
                <h1 className="text-2xl font-semibold text-foreground mb-2.5">{title}</h1>
                {state === 'success' && formattedAmount && (
                    <p className="text-2xl font-bold text-emerald-600 mb-2">
                        +{formattedAmount}
                    </p>
                )}
                <p className="text-base text-muted-foreground mb-6.5">{description}</p>

                {!verifying && (
                    <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
                        <Link
                            to="/wallet"
                            className="inline-flex items-center justify-center rounded-md bg-primary h-10 px-4 text-sm text-primary-foreground font-medium hover:bg-primary-hover transition-colors"
                        >
                            Xem ví của tôi
                        </Link>
                        <Link
                            to="/"
                            className="inline-flex items-center justify-center rounded-md border border-input h-10 px-4 text-sm text-foreground font-medium hover:bg-muted transition-colors"
                        >
                            Về trang chủ
                        </Link>
                    </div>
                )}
            </section>
        </main>
    );
}
