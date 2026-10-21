import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, Lock, Mail, Phone } from 'lucide-react';
import { useAuth } from '@/app/context/useAuth';
import { checkQueueStatus, handleViolationReport, listViolationReports, type QueueLockStatus } from '../shared/moderator-storage';
import type { ReportAction, ReportStatus, ViolationReport } from '../shared/types';

const statusBadgeClass: Record<ReportStatus, string> = {
    open: 'bg-amber-50 text-amber-800',
    resolved: 'bg-emerald-50 text-emerald-800',
    dismissed: 'bg-muted text-foreground',
};

const statusLabel: Record<ReportStatus, string> = {
    open: 'Đang chờ',
    resolved: 'Đã xử lý',
    dismissed: 'Bị từ chối',
};

const actionLabel: Record<ReportAction, string> = {
    warning: 'Cảnh cáo người dùng',
    remove_content: 'Gỡ nội dung',
    restrict_content: 'Hạn chế nội dung',
    suspend_user: 'Khóa tài khoản',
    dismiss_report: 'Từ chối báo cáo',
};

function formatDateTime(dateString?: string) {
    if (!dateString) return '—';
    return new Date(dateString).toLocaleString('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

export function HandleReportsPage() {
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
    const [queueLock, setQueueLock] = useState<QueueLockStatus>({ hasQueue: false });
    const { user } = useAuth();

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

    // Check queue lock status when selection changes
    useEffect(() => {
        if (!selectedId) { setQueueLock({ hasQueue: false }); return; }
        checkQueueStatus('REPORT', selectedId).then(setQueueLock);
    }, [selectedId]);

    const onHandleReport = async () => {
        if (!selectedReport || !isReportOpen) return;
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
            setQueueLock({ hasQueue: false });
        } catch (err) {
            alert(err instanceof Error ? err.message : 'Thao tác thất bại');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <section className="mx-auto w-full max-w-7xl space-y-6.5">
            <header>
                <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-[1.375rem]">Xử lý báo cáo vi phạm</h1>
                <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
                    Xem xét và xử lý các báo cáo vi phạm từ người dùng.
                </p>
            </header>

            <div className="-mt-2.5 flex items-center gap-2.5">
                <label htmlFor="report-status-filter" className="text-sm text-muted-foreground">Trạng thái</label>
                <select
                    id="report-status-filter"
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value as 'all' | ReportStatus)}
                    className="h-8 rounded-md border border-input bg-card px-2.5 text-sm outline-none focus:border-primary"
                >
                    <option value="all">Tất cả</option>
                    <option value="open">Đang chờ</option>
                    <option value="resolved">Đã xử lý</option>
                    <option value="dismissed">Bị từ chối</option>
                </select>
            </div>

            {isLoading ? (
                <div className="rounded-lg border border-border bg-card px-4 py-6.5 text-sm text-muted-foreground">
                    Đang tải danh sách báo cáo…
                </div>
            ) : (
                <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.618fr)]">
                    <div className="rounded-lg border border-border bg-card p-1.5">
                        {filteredReports.length === 0 ? (
                            <p className="px-2.5 py-4 text-sm text-muted-foreground">Không có báo cáo nào ở trạng thái này.</p>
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
                                                Mục tiêu: {report.target_type} ({report.target_id})
                                            </p>
                                            <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                                                Đã gửi lúc: {formatDateTime(report.created_at)}
                                            </p>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    <div className="rounded-lg border border-border bg-card p-5">
                        {!selectedReport ? (
                            <p className="text-sm text-muted-foreground">Chọn một báo cáo để xem chi tiết.</p>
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
                                        <dt className="text-xs text-muted-foreground">Người báo cáo</dt>
                                        <dd className="font-medium">{selectedReport.reporter_id}</dd>
                                        {selectedReport.reporter_email && (
                                            <dd className="mt-0.5 flex items-center gap-1 break-all text-xs text-muted-foreground"><Mail className="h-3.5 w-3.5 shrink-0" />{selectedReport.reporter_email}</dd>
                                        )}
                                        {selectedReport.reporter_phone && (
                                            <dd className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground"><Phone className="h-3.5 w-3.5 shrink-0" />{selectedReport.reporter_phone}</dd>
                                        )}
                                    </div>
                                    <div className="bg-card px-3 py-2.5">
                                        <dt className="text-xs text-muted-foreground">Người / Đối tượng bị báo cáo</dt>
                                        <dd className="font-medium">{selectedReport.target_user_id}</dd>
                                        {selectedReport.target_user_email && (
                                            <dd className="mt-0.5 flex items-center gap-1 break-all text-xs text-muted-foreground"><Mail className="h-3.5 w-3.5 shrink-0" />{selectedReport.target_user_email}</dd>
                                        )}
                                        {selectedReport.target_user_phone && (
                                            <dd className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground"><Phone className="h-3.5 w-3.5 shrink-0" />{selectedReport.target_user_phone}</dd>
                                        )}
                                    </div>
                                    <div className="bg-card px-3 py-2.5">
                                        <dt className="text-xs text-muted-foreground">Trạng thái</dt>
                                        <dd className="font-medium">{statusLabel[selectedReport.status]}</dd>
                                    </div>
                                    <div className="bg-card px-3 py-2.5">
                                        <dt className="text-xs text-muted-foreground">Đã xử lý lúc</dt>
                                        <dd className="font-medium tabular-nums">{formatDateTime(selectedReport.resolved_at)}</dd>
                                    </div>
                                </dl>

                                {selectedReport.action_taken ? (
                                    <div className="rounded-lg border border-border bg-background px-3 py-2.5">
                                        <p className="text-xs text-muted-foreground">Hành động đã xử lý</p>
                                        <p className="mt-1 text-sm text-foreground">
                                            {actionLabel[selectedReport.action_taken]}
                                        </p>
                                    </div>
                                ) : null}

                                {queueLock.hasQueue && queueLock.status === 'OPEN' && (
                                    <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-800">
                                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                                        <span>Bạn cần nhận task trong <strong className="font-medium">Hàng đợi kiểm duyệt</strong> trước khi xử lý mục này.</span>
                                    </div>
                                )}
                                {queueLock.hasQueue && queueLock.status === 'IN_PROGRESS' && queueLock.assignedTo !== user?.id && (
                                    <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800">
                                        <Lock className="mt-0.5 h-4 w-4 shrink-0" />
                                        <span>Task này đang được <strong className="font-medium">{queueLock.assignedToName || 'moderator khác'}</strong> xử lý.</span>
                                    </div>
                                )}

                                {isReportOpen && (
                                    <div className="space-y-2">
                                        <p className="text-sm text-foreground">Hành động xử lý</p>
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
                                                Báo cáo không hợp lệ (Dismiss)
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
                                                Cảnh cáo người dùng (Warning)
                                            </label>
                                        </div>
                                    </div>
                                )}

                                <div>
                                    <label className="mb-1.5 block text-sm text-foreground">
                                        Ghi chú
                                    </label>
                                    <textarea
                                        value={note}
                                        onChange={(event) => setNote(event.target.value)}
                                        rows={3}
                                        placeholder="Ghi chú điều tra (không bắt buộc)"
                                        disabled={!isReportOpen}
                                        className="w-full rounded-md border border-input bg-card px-2.5 py-1.5 text-sm outline-none focus:border-primary disabled:bg-muted"
                                    />
                                </div>

                                <button
                                    type="button"
                                    disabled={!isReportOpen || isSubmitting || (queueLock.hasQueue && (queueLock.status === 'OPEN' || (queueLock.status === 'IN_PROGRESS' && queueLock.assignedTo !== user?.id)))}
                                    onClick={onHandleReport}
                                    className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground"
                                >
                                    {isReportOpen ? 'Áp dụng' : 'Báo cáo đã được xử lý'}
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </section>
    );
}
