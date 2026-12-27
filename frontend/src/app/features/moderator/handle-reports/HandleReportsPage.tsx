import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Mail, Phone } from 'lucide-react';
import { useAuth } from '@/app/context/useAuth';
import { handleViolationReport, listViolationReports } from '../shared/moderator-storage';
import type { ReportAction, ReportStatus, ViolationReport } from '../shared/types';
import { useModeratorFeedback } from '../shared/feedback-context';
import { Select } from '@/app/components/Select';

const statusBadgeClass: Record<ReportStatus, string> = {
    open: 'bg-amber-50 text-amber-800',
    resolved: 'bg-emerald-50 text-emerald-800',
    dismissed: 'bg-muted text-foreground',
};

function formatDateTime(dateString: string | undefined, locale: string) {
    if (!dateString) return '—';
    return new Date(dateString).toLocaleString(locale, {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

export function HandleReportsPage() {
    const { t, i18n } = useTranslation();
    const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'en-GB';
    const { toast, confirm } = useModeratorFeedback();

    const statusLabel = useMemo<Record<ReportStatus, string>>(
        () => ({
            open: t('mod.reports.status.open'),
            resolved: t('mod.reports.status.resolved'),
            dismissed: t('mod.reports.status.dismissed'),
        }),
        [t]
    );

    const actionLabel = useMemo<Record<ReportAction, string>>(
        () => ({
            warning: t('mod.reports.action.warning'),
            remove_content: t('mod.reports.action.remove_content'),
            restrict_content: t('mod.reports.action.restrict_content'),
            suspend_user: t('mod.reports.action.suspend_user'),
            dismiss_report: t('mod.reports.action.dismiss_report'),
        }),
        [t]
    );
    const { user } = useAuth();
    const [searchParams, setSearchParams] = useSearchParams();
    const highlightId = searchParams.get('highlight');
    const highlightApplied = useRef(false);

    const [reports, setReports] = useState<ViolationReport[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState<'all' | ReportStatus>('open');
    const [selectedId, setSelectedId] = useState(highlightId ?? '');
    const [note, setNote] = useState('');
    const [selectedAction, setSelectedAction] = useState<ReportAction>('dismiss_report');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const loadData = async () => {
        setIsLoading(true);
        const data = await listViolationReports();
        setReports(data);
        setSelectedId((current) => current || data[0]?.report_id || '');
        setIsLoading(false);
    };

    useEffect(() => {
        void loadData();
    }, []);

    // Auto-select highlighted item from queue navigation
    useEffect(() => {
        if (highlightId && !highlightApplied.current && reports.length > 0) {
            const exists = reports.some((item) => item.report_id === highlightId);
            if (exists) {
                setSelectedId(highlightId);
                setStatusFilter('all');
            }
            highlightApplied.current = true;
            setSearchParams({}, { replace: true });
        }
    }, [reports, highlightId, setSearchParams]);

    const filteredReports = useMemo(() => {
        if (statusFilter === 'all') return reports;
        return reports.filter((item) => item.status === statusFilter);
    }, [reports, statusFilter]);

    useEffect(() => {
        if (filteredReports.length === 0) {
            setSelectedId('');
            return;
        }
        const exists = filteredReports.some((item) => item.report_id === selectedId);
        if (!exists) {
            setSelectedId(filteredReports[0].report_id);
        }
    }, [filteredReports, selectedId]);

    const selectedReport = filteredReports.find((item) => item.report_id === selectedId) ?? null;
    const isReportOpen = selectedReport?.status === 'open';

    const onHandleReport = async () => {
        if (!selectedReport || !isReportOpen) return;
        const dismiss = selectedAction === 'dismiss_report';
        const ok = await confirm({
            title: dismiss ? t('mod.reports.confirm.dismissTitle') : t('mod.reports.confirm.resolveTitle'),
            description: dismiss
                ? t('mod.reports.confirm.dismissDesc')
                : t('mod.reports.confirm.resolveDesc'),
            confirmLabel: dismiss ? t('mod.reports.confirm.dismissBtn') : t('mod.reports.confirm.resolveBtn'),
            danger: !dismiss,
        });
        if (!ok) return;
        setIsSubmitting(true);
        try {
            await handleViolationReport({
                report_id: selectedReport.report_id,
                action: selectedAction,
                note,
                moderator_id: user?.id || '',
            });
            setNote('');
            await loadData();
            toast(dismiss ? t('mod.reports.toast.dismissed') : t('mod.reports.toast.resolved'), 'success');
        } catch (err) {
            toast(err instanceof Error ? err.message : t('mod.common.actionFailed'), 'error');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <section className="w-full space-y-6.5">
            <header>
                <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-[1.375rem]">{t('mod.reports.title')}</h1>
                <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
                    {t('mod.reports.subtitle')}
                </p>
            </header>

            <div className="-mt-2.5 flex items-center gap-2.5">
                <label htmlFor="report-status-filter" className="text-sm text-muted-foreground">{t('mod.reports.statusLabel')}</label>
                <Select
                    id="report-status-filter"
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value as 'all' | ReportStatus)}
                    size="sm"
                >
                    <option value="all">{t('mod.reports.filter.all')}</option>
                    <option value="open">{t('mod.reports.status.open')}</option>
                    <option value="resolved">{t('mod.reports.status.resolved')}</option>
                    <option value="dismissed">{t('mod.reports.status.dismissed')}</option>
                </Select>
            </div>

            {isLoading ? (
                <div className="rounded-lg border border-border bg-card px-4 py-6.5 text-sm text-muted-foreground">
                    {t('mod.reports.loading')}
                </div>
            ) : (
                <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.618fr)]">
                    <div className="rounded-lg border border-border bg-card p-1.5">
                        {filteredReports.length === 0 ? (
                            <p className="px-2.5 py-4 text-sm text-muted-foreground">{t('mod.reports.empty')}</p>
                        ) : (
                            <ul className="space-y-0.5">
                                {filteredReports.map((report) => (
                                    <li key={report.report_id}>
                                        <button
                                            type="button"
                                            onClick={() => setSelectedId(report.report_id)}
                                            className={`w-full rounded-md px-2.5 py-2.5 text-left transition-colors ${selectedId === report.report_id ? 'bg-primary-soft' : 'hover:bg-background'}`}
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <p className="truncate text-sm font-medium text-foreground">{report.category}</p>
                                                <span
                                                    className={`flex-none whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${statusBadgeClass[report.status]}`}
                                                >
                                                    {statusLabel[report.status]}
                                                </span>
                                            </div>
                                            <p className="mt-0.5 truncate text-sm text-muted-foreground">
                                                {t('mod.reports.target', { type: report.target_type, id: report.target_id })}
                                            </p>
                                            <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                                                {t('mod.reports.submittedAt', { time: formatDateTime(report.created_at, locale) })}
                                            </p>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    <div className="rounded-lg border border-border bg-card p-5">
                        {!selectedReport ? (
                            <p className="text-sm text-muted-foreground">{t('mod.reports.selectPrompt')}</p>
                        ) : (
                            <div className="space-y-4">
                                <div>
                                    <h2 className="text-lg font-semibold text-foreground">
                                        {selectedReport.category}
                                    </h2>
                                    <p className="mt-1 text-sm text-foreground">{selectedReport.details}</p>
                                </div>

                                <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border text-sm text-foreground">
                                    <div className="bg-card px-3 py-2.5">
                                        <dt className="text-xs text-muted-foreground">{t('mod.reports.reporter')}</dt>
                                        <dd className="font-medium">{selectedReport.reporter_id}</dd>
                                        {selectedReport.reporter_email && (
                                            <dd className="mt-0.5 flex items-center gap-1 break-all text-xs text-muted-foreground"><Mail className="h-3.5 w-3.5 shrink-0" />{selectedReport.reporter_email}</dd>
                                        )}
                                        {selectedReport.reporter_phone && (
                                            <dd className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground"><Phone className="h-3.5 w-3.5 shrink-0" />{selectedReport.reporter_phone}</dd>
                                        )}
                                    </div>
                                    <div className="bg-card px-3 py-2.5">
                                        <dt className="text-xs text-muted-foreground">{t('mod.reports.reportedTarget')}</dt>
                                        <dd className="font-medium">{selectedReport.target_user_id}</dd>
                                        {selectedReport.target_user_email && (
                                            <dd className="mt-0.5 flex items-center gap-1 break-all text-xs text-muted-foreground"><Mail className="h-3.5 w-3.5 shrink-0" />{selectedReport.target_user_email}</dd>
                                        )}
                                        {selectedReport.target_user_phone && (
                                            <dd className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground"><Phone className="h-3.5 w-3.5 shrink-0" />{selectedReport.target_user_phone}</dd>
                                        )}
                                    </div>
                                    <div className="bg-card px-3 py-2.5">
                                        <dt className="text-xs text-muted-foreground">{t('mod.reports.statusLabel')}</dt>
                                        <dd className="font-medium">{statusLabel[selectedReport.status]}</dd>
                                    </div>
                                    <div className="bg-card px-3 py-2.5">
                                        <dt className="text-xs text-muted-foreground">{t('mod.reports.resolvedAt')}</dt>
                                        <dd className="font-medium tabular-nums">{formatDateTime(selectedReport.resolved_at, locale)}</dd>
                                    </div>
                                </dl>

                                {selectedReport.action_taken ? (
                                    <div className="rounded-lg border border-border bg-background px-3 py-2.5">
                                        <p className="text-xs text-muted-foreground">{t('mod.reports.actionTaken')}</p>
                                        <p className="mt-1 text-sm text-foreground">
                                            {actionLabel[selectedReport.action_taken]}
                                        </p>
                                    </div>
                                ) : null}


                                {isReportOpen && (
                                    <div className="space-y-2">
                                        <p className="text-sm text-foreground">{t('mod.reports.handlingAction')}</p>
                                        <div className="flex flex-col gap-2">
                                            <label className="flex items-center gap-2 text-sm text-foreground cursor-pointer">
                                                <input
                                                    type="radio"
                                                    name="moderator_action"
                                                    value="dismiss_report"
                                                    checked={selectedAction === 'dismiss_report'}
                                                    onChange={(e) => setSelectedAction(e.target.value as ReportAction)}
                                                    className="h-4 w-4 accent-primary"
                                                />
                                                {t('mod.reports.dismissOption')}
                                            </label>
                                            <label className="flex items-center gap-2 text-sm text-foreground cursor-pointer">
                                                <input
                                                    type="radio"
                                                    name="moderator_action"
                                                    value="warning"
                                                    checked={selectedAction === 'warning'}
                                                    onChange={(e) => setSelectedAction(e.target.value as ReportAction)}
                                                    className="h-4 w-4 accent-primary"
                                                />
                                                {t('mod.reports.warningOption')}
                                            </label>
                                        </div>
                                    </div>
                                )}

                                <div>
                                    <label className="mb-1.5 block text-sm text-foreground">
                                        {t('mod.reports.noteLabel')}
                                    </label>
                                    <textarea
                                        value={note}
                                        onChange={(event) => setNote(event.target.value)}
                                        rows={3}
                                        placeholder={t('mod.reports.notePlaceholder')}
                                        disabled={!isReportOpen}
                                        className="w-full rounded-md border border-input bg-card px-2.5 py-1.5 text-sm outline-none focus:border-primary disabled:bg-muted"
                                    />
                                </div>

                                <button
                                    type="button"
                                    disabled={!isReportOpen || isSubmitting}
                                    onClick={onHandleReport}
                                    className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground"
                                >
                                    {isReportOpen ? t('mod.reports.applyBtn') : t('mod.reports.alreadyHandledBtn')}
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </section>
    );
}
