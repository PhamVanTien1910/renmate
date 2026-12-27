import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { verifyPreorderPaymentRequest } from '@/lib/api';

function normalizeStatus(searchParams: URLSearchParams): 'success' | 'cancel' | 'pending' {
    const code = (searchParams.get('code') || '').toUpperCase();
    const status = (searchParams.get('status') || '').toUpperCase();
    const type = (searchParams.get('type') || '').toLowerCase();

    if (type === 'cancel' || status === 'CANCELLED') return 'cancel';
    if (code === '00' || status === 'PAID' || status === 'SUCCESS') return 'success';
    return 'pending';
}

export function PayOSResultPage() {
    const { t } = useTranslation();
    const [searchParams] = useSearchParams();
    const [verifyMessage, setVerifyMessage] = useState<string | null>(null);
    const [verifiedSuccess, setVerifiedSuccess] = useState(false);

    const preorderId = searchParams.get('preorderId') || '';
    const orderCode = searchParams.get('orderCode') || '';
    const initialState = normalizeStatus(searchParams);
    const [state, setState] = useState<'success' | 'cancel' | 'pending'>(initialState);
    const shouldAttemptVerify = initialState !== 'cancel' && (!!orderCode || !!preorderId);
    const [verifyError, setVerifyError] = useState<string | null>(null);
    const [verifyDone, setVerifyDone] = useState(!shouldAttemptVerify);
    const verifying = shouldAttemptVerify && !verifyDone;

    useEffect(() => {
        if (!shouldAttemptVerify) {
            return;
        }

        let cancelled = false;
        verifyPreorderPaymentRequest({
            orderCode: orderCode || undefined,
            preorderId: preorderId || undefined,
        })
            .then((res) => {
                if (cancelled) return;
                const nextState = res.data?.status || 'pending';
                setState(nextState);

                if (nextState === 'success') {
                    setVerifiedSuccess(true);
                    setVerifyMessage(t('ten.paymentResult.preorderSynced'));
                } else if (nextState === 'pending') {
                    setVerifyMessage(t('ten.paymentResult.preorderPendingMsg'));
                } else {
                    setVerifyMessage(t('ten.paymentResult.preorderFailedOrCancelled'));
                }
            })
            .catch((err) => {
                if (cancelled) return;
                setVerifyError(err instanceof Error ? err.message : t('ten.paymentResult.verifyFailed'));
                setVerifyMessage(err instanceof Error ? err.message : t('ten.paymentResult.syncFailed'));
                setState(initialState === 'success' ? 'pending' : initialState);
            })
            .finally(() => {
                if (!cancelled) setVerifyDone(true);
            });

        return () => {
            cancelled = true;
        };
    }, [shouldAttemptVerify, orderCode, preorderId, initialState, t]);

    const title = verifying
        ? t('ten.paymentResult.verifyingTitle')
        : state === 'success'
            ? t('ten.paymentResult.preorderSuccessTitle')
            : state === 'cancel'
                ? t('ten.paymentResult.preorderCancelTitle')
                : t('ten.paymentResult.preorderPendingTitle');

    const description = verifying
        ? t('ten.paymentResult.preorderVerifyingDesc')
        : state === 'success'
            ? t('ten.paymentResult.preorderSuccessDesc')
            : state === 'cancel'
                ? t('ten.paymentResult.preorderCancelDesc')
                : verifyError
                    ? t('ten.paymentResult.preorderVerifyErrorDesc', { error: verifyError })
                    : t('ten.paymentResult.preorderPendingDesc');

    return (
        <main className="min-h-dvh bg-background flex items-center justify-center px-4">
            <section className="w-full max-w-xl rounded-lg border border-border bg-card p-6.5 text-center">
                <h1 className="text-2xl font-semibold text-foreground mb-2.5">{title}</h1>
                <p className="text-base text-muted-foreground mb-6.5">{description}</p>

                {preorderId && (
                    <p className="text-sm text-muted-foreground mb-4">
                        {t('ten.paymentResult.preorderCodeLabel')}{' '}
                        <span className="font-mono font-medium text-foreground">{preorderId}</span>
                    </p>
                )}

                {(verifying || verifyMessage) && (
                    <p className={`text-sm mb-4 ${verifiedSuccess ? 'text-emerald-800' : 'text-muted-foreground'}`}>
                        {verifying ? t('ten.paymentResult.syncingStatus') : verifyMessage}
                    </p>
                )}

                <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
                    {!verifying && (
                        <Link
                            to="/history"
                            className="inline-flex items-center justify-center rounded-md bg-primary h-10 px-4 text-sm text-primary-foreground font-medium hover:bg-primary-hover transition-colors"
                        >
                            {t('ten.paymentResult.viewRentalHistory')}
                        </Link>
                    )}
                    <Link
                        to="/profile?tab=bookings"
                        className="inline-flex items-center justify-center rounded-md bg-primary h-10 px-4 text-sm text-primary-foreground font-medium hover:bg-primary-hover transition-colors"
                    >
                        {t('ten.paymentResult.viewMyDeposits')}
                    </Link>
                    <Link
                        to="/browse"
                        className="inline-flex items-center justify-center rounded-md border border-input h-10 px-4 text-sm text-foreground font-medium hover:bg-muted transition-colors"
                    >
                        {t('ten.paymentResult.findOtherRooms')}
                    </Link>
                </div>
            </section>
        </main>
    );
}
