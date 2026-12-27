import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { DatePicker } from 'antd';
import type { Dayjs } from 'dayjs';
import { FileText, Clock, CheckCircle2, XCircle, BadgeCheck, Search } from 'lucide-react';
import { getLandlordRentalRequests, confirmRentalRequest, rejectRentalRequest, type RentalRequest } from './requests-storage';
import { Select } from '@/app/components/Select';
import { showToast } from '@/app/components/Toast';
import { parseApiDate } from '@/lib/date';

function formatCurrency(value: number, locale: string) {
    return new Intl.NumberFormat(locale, { style: 'currency', currency: 'VND' }).format(value);
}

function formatDateTime(dateString: string, locale: string) {
    const d = parseApiDate(dateString);
    if (Number.isNaN(d.getTime())) return { date: '—', time: '' };
    const date = d.toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric' });
    const time = d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
    return { date, time };
}

type DisplayStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'EXPIRED';

function getDisplayStatus(r: RentalRequest): DisplayStatus {
    return r.status as DisplayStatus;
}

function getStatusConfig(t: TFunction): Record<DisplayStatus, { label: string; pill: string; icon: React.ReactNode }> {
    return {
        PENDING: {
            label: t('ll.requests.status.PENDING'),
            pill: 'bg-amber-50 text-amber-600 border border-amber-200/60',
            icon: <Clock className="h-3 w-3 text-amber-500" />,
        },
        CONFIRMED: {
            label: t('ll.requests.status.CONFIRMED'),
            pill: 'bg-emerald-50 text-emerald-600 border border-emerald-200/60',
            icon: <CheckCircle2 className="h-3 w-3 text-emerald-500" />,
        },
        CANCELLED: {
            label: t('ll.requests.status.CANCELLED'),
            pill: 'bg-rose-50 text-rose-500 border border-rose-200/60',
            icon: <XCircle className="h-3 w-3 text-rose-500" />,
        },
        EXPIRED: {
            label: t('ll.requests.status.EXPIRED'),
            pill: 'bg-slate-100 text-slate-400 border border-slate-200/60',
            icon: null,
        },
    };
}

export function RequestsPage() {
    const { t, i18n } = useTranslation();
    const locale = i18n.language === 'en' ? 'en-US' : 'vi-VN';
    const statusConfig = useMemo(() => getStatusConfig(t), [t]);
    const location = useLocation();
    const navigate = useNavigate();
    const [requests, setRequests] = useState<RentalRequest[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [keyword, setKeyword] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [rentalFilter, setRentalFilter] = useState('all');
    const [dateFilter, setDateFilter] = useState<Dayjs | null>(null);
    const [selected, setSelected] = useState<Set<string>>(new Set());
    const [actioningId, setActioningId] = useState<string | null>(null);

    const preorderIdFromNav = (location.state as { preorderId?: string } | null)?.preorderId ?? null;

    useEffect(() => {
        const load = async () => {
            setIsLoading(true);
            const data = await getLandlordRentalRequests(undefined, undefined, 1, 200);
            setRequests(data);
            setIsLoading(false);
        };
        load();
    }, []);

    useEffect(() => {
        if (!preorderIdFromNav || requests.length === 0) return;
        document.getElementById(`row-${preorderIdFromNav}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, [preorderIdFromNav, requests]);

    const rentals = useMemo(() => {
        const map = new Map<string, string>();
        requests.forEach((r) => map.set(r.rental.id, r.rental.title));
        return Array.from(map.entries());
    }, [requests]);

    const filtered = useMemo(() => {
        return requests.filter((r) => {
            if (statusFilter !== 'all' && r.status !== statusFilter) return false;
            if (rentalFilter !== 'all' && r.rental.id !== rentalFilter) return false;
            if (dateFilter) {
                const created = parseApiDate(r.createdAt);
                if (
                    Number.isNaN(created.getTime()) ||
                    created.getFullYear() !== dateFilter.year() ||
                    created.getMonth() !== dateFilter.month() ||
                    created.getDate() !== dateFilter.date()
                ) {
                    return false;
                }
            }
            if (keyword) {
                const kw = keyword.toLowerCase();
                if (
                    !r.user.fullName.toLowerCase().includes(kw) &&
                    !r.user.email.toLowerCase().includes(kw) &&
                    !(r.room.room_name ?? '').toLowerCase().includes(kw) &&
                    !r.rental.title.toLowerCase().includes(kw)
                ) return false;
            }
            return true;
        });
    }, [requests, statusFilter, rentalFilter, dateFilter, keyword]);

    const stats = useMemo(() => ({
        total: requests.length,
        pending: requests.filter((r) => r.status === 'PENDING').length,
        confirmed: requests.filter((r) => r.status === 'CONFIRMED').length,
        cancelled: requests.filter((r) => r.status === 'CANCELLED').length,
    }), [requests]);

    const allSelected = filtered.length > 0 && filtered.every((r) => selected.has(r.id));
    const toggleAll = () => {
        if (allSelected) setSelected(new Set());
        else setSelected(new Set(filtered.map((r) => r.id)));
    };
    const toggleRow = (id: string) => {
        setSelected((prev) => {
            const next = new Set(prev);
            next.has(id) ? next.delete(id) : next.add(id);
            return next;
        });
    };

    const handleConfirm = async (id: string) => {
        setActioningId(id);
        const ok = await confirmRentalRequest(id);
        if (ok) {
            setRequests((prev) => prev.map((r) => r.id === id ? { ...r, status: 'CONFIRMED' } : r));
            showToast(t('ll.requests.toast.confirmSuccess'), 'success');
        } else {
            showToast(t('ll.requests.toast.confirmError'), 'error');
        }
        setActioningId(null);
    };

    const handleReject = async (id: string) => {
        setActioningId(id);
        const ok = await rejectRentalRequest(id);
        if (ok) {
            setRequests((prev) => prev.map((r) => r.id === id ? { ...r, status: 'CANCELLED' } : r));
            showToast(t('ll.requests.toast.rejectSuccess'), 'info');
        } else {
            showToast(t('ll.requests.toast.rejectError'), 'error');
        }
        setActioningId(null);
    };

    const handleView = (r: RentalRequest) => {
        navigate(`/rental-management/rentals/${r.rental.id}/room-posts/${r.room.id}`);
    };

    return (
        <div className="flex flex-col gap-4 max-w-full">
            {/* Page header */}
            <div>
                <h1 className="text-xl font-semibold text-foreground">{t('ll.requests.title')}</h1>
                <p className="mt-0.5 text-xs text-muted-foreground">{t('ll.requests.subtitle')}</p>
            </div>

            {/* Stat cards - compact */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {/* Tổng yêu cầu */}
                <div className="flex items-center gap-3 rounded-lg border border-border/80 bg-card p-3 shadow-2xs">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50">
                        <FileText className="h-4 w-4 text-blue-500" />
                    </div>
                    <div className="min-w-0">
                        <p className="text-[11px] text-muted-foreground">{t('ll.requests.stats.total')}</p>
                        <p className="text-lg font-bold tabular-nums text-foreground">{stats.total}</p>
                        <p className="text-[10px] text-muted-foreground">{t('ll.requests.stats.comparedLastMonth')}</p>
                    </div>
                </div>

                {/* Chờ xác nhận */}
                <div className="flex items-center gap-3 rounded-lg border border-border/80 bg-card p-3 shadow-2xs">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50">
                        <Clock className="h-4 w-4 text-amber-500" />
                    </div>
                    <div className="min-w-0">
                        <p className="text-[11px] text-muted-foreground">{t('ll.requests.stats.pending')}</p>
                        <div className="flex items-baseline gap-1">
                            <p className="text-lg font-bold tabular-nums text-foreground">{stats.pending}</p>
                            {stats.total > 0 && (
                                <span className="text-[10px] text-amber-600">{((stats.pending / stats.total) * 100).toFixed(1)}%</span>
                            )}
                        </div>
                        <p className="text-[10px] text-muted-foreground">{t('ll.requests.stats.needAction')}</p>
                    </div>
                </div>

                {/* Đã đặt cọc */}
                <div className="flex items-center gap-3 rounded-lg border border-border/80 bg-card p-3 shadow-2xs">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    </div>
                    <div className="min-w-0">
                        <p className="text-[11px] text-muted-foreground">{t('ll.requests.stats.confirmed')}</p>
                        <div className="flex items-baseline gap-1">
                            <p className="text-lg font-bold tabular-nums text-foreground">{stats.confirmed}</p>
                            {stats.total > 0 && (
                                <span className="text-[10px] text-emerald-600">{((stats.confirmed / stats.total) * 100).toFixed(1)}%</span>
                            )}
                        </div>
                        <p className="text-[10px] text-muted-foreground">{t('ll.requests.stats.completed')}</p>
                    </div>
                </div>

                {/* Đã từ chối */}
                <div className="flex items-center gap-3 rounded-lg border border-border/80 bg-card p-3 shadow-2xs">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-50">
                        <XCircle className="h-4 w-4 text-rose-500" />
                    </div>
                    <div className="min-w-0">
                        <p className="text-[11px] text-muted-foreground">{t('ll.requests.stats.cancelled')}</p>
                        <div className="flex items-baseline gap-1">
                            <p className="text-lg font-bold tabular-nums text-foreground">{stats.cancelled}</p>
                            {stats.total > 0 && (
                                <span className="text-[10px] text-rose-500">{((stats.cancelled / stats.total) * 100).toFixed(1)}%</span>
                            )}
                        </div>
                        <p className="text-[10px] text-muted-foreground">{t('ll.requests.stats.totalRejected')}</p>
                    </div>
                </div>
            </div>

            {/* Filters - evenly distributed, responsive, no clipping */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-center">
                <div className="relative sm:col-span-2 lg:col-span-4">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                    <input
                        type="text"
                        placeholder={t('ll.requests.filters.searchPlaceholder')}
                        value={keyword}
                        onChange={(e) => setKeyword(e.target.value)}
                        className="h-8 w-full rounded-md border border-input bg-card pl-8 pr-2.5 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-primary/20"
                    />
                </div>

                <div className="sm:col-span-1 lg:col-span-3">
                    <Select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        size="sm"
                        className="h-8 text-xs w-full"
                    >
                        <option value="all">{t('ll.requests.filters.allStatuses')}</option>
                        <option value="PENDING">{t('ll.requests.status.PENDING')}</option>
                        <option value="CONFIRMED">{t('ll.requests.status.CONFIRMED')}</option>
                        <option value="CANCELLED">{t('ll.requests.status.CANCELLED')}</option>
                    </Select>
                </div>

                <div className="sm:col-span-1 lg:col-span-3">
                    <Select
                        value={rentalFilter}
                        onChange={(e) => setRentalFilter(e.target.value)}
                        size="sm"
                        className="h-8 text-xs w-full"
                    >
                        <option value="all">{t('ll.requests.filters.allRentals')}</option>
                        {rentals.map(([id, title]) => (
                            <option key={id} value={id}>{title}</option>
                        ))}
                    </Select>
                </div>

                <div className="sm:col-span-2 lg:col-span-2">
                    <DatePicker
                        value={dateFilter}
                        onChange={(date) => setDateFilter(date)}
                        placeholder={t('ll.requests.filters.datePlaceholder')}
                        format="DD/MM/YYYY"
                        allowClear
                        className="h-8 w-full rounded-md text-xs"
                    />
                </div>
            </div>

            {/* Table - exactly matching reference with compact text to prevent breaking */}
            <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-2xs">
                {isLoading ? (
                    <div className="flex items-center justify-center py-12">
                        <div className="h-5 w-5 animate-spin rounded-full border-2 border-border border-t-primary" />
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="py-12 text-center text-xs text-muted-foreground">
                        {t('ll.requests.empty')}
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-medium text-slate-500">
                                    <th className="w-9 px-3 py-2.5 text-center">
                                        <input
                                            type="checkbox"
                                            checked={allSelected}
                                            onChange={toggleAll}
                                            className="h-3.5 w-3.5 rounded border-slate-300 accent-primary cursor-pointer"
                                        />
                                    </th>
                                    <th className="px-3 py-2.5 whitespace-nowrap">{t('ll.requests.table.tenant')}</th>
                                    <th className="px-3 py-2.5 whitespace-nowrap">{t('ll.requests.table.room')}</th>
                                    <th className="px-3 py-2.5 whitespace-nowrap">{t('ll.requests.table.rental')}</th>
                                    <th className="px-3 py-2.5 whitespace-nowrap">{t('ll.requests.table.depositAmount')}</th>
                                    <th className="px-3 py-2.5 whitespace-nowrap">{t('ll.requests.table.status')}</th>
                                    <th className="px-3 py-2.5 whitespace-nowrap">{t('ll.requests.table.requestDate')}</th>
                                    <th className="px-3 py-2.5 text-right whitespace-nowrap">{t('ll.requests.table.actions')}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-[12px]">
                                {filtered.map((r) => {
                                    const ds = getDisplayStatus(r);
                                    const cfg = statusConfig[ds];
                                    const { date, time } = formatDateTime(r.createdAt, locale);
                                    const isPending = r.status === 'PENDING';
                                    const isActioning = actioningId === r.id;
                                    const isHighlighted = r.id === preorderIdFromNav;

                                    return (
                                        <tr
                                            key={r.id}
                                            id={`row-${r.id}`}
                                            className={`transition-colors hover:bg-slate-50/60 ${isHighlighted ? 'bg-blue-50/40' : ''}`}
                                        >
                                            {/* Checkbox */}
                                            <td className="w-9 px-3 py-2.5 text-center">
                                                <input
                                                    type="checkbox"
                                                    checked={selected.has(r.id)}
                                                    onChange={() => toggleRow(r.id)}
                                                    className="h-3.5 w-3.5 rounded border-slate-300 accent-primary cursor-pointer"
                                                />
                                            </td>

                                            {/* Người thuê */}
                                            <td className="px-3 py-2.5 whitespace-nowrap">
                                                <p className="truncate text-[12px] font-semibold text-slate-800 leading-tight">
                                                    {r.user.fullName}
                                                </p>
                                                <p className="truncate text-[11px] text-slate-400 font-normal leading-tight">
                                                    {r.user.email}
                                                </p>
                                            </td>

                                            {/* Phòng */}
                                            <td className="px-3 py-2.5 whitespace-nowrap">
                                                <p className="truncate text-[12px] font-semibold text-slate-800 leading-tight">
                                                    {r.room.room_name || r.room.id}
                                                </p>
                                                <p className="truncate text-[11px] text-slate-400 font-normal leading-tight">
                                                    {formatCurrency(r.room.price, locale)}{t('ll.shared.common.perMonthShort')}
                                                </p>
                                            </td>

                                            {/* Khu trọ */}
                                            <td className="px-3 py-2.5 whitespace-nowrap">
                                                <p className="text-[12px] text-slate-700 font-normal">
                                                    {r.rental.title}
                                                </p>
                                            </td>

                                            {/* Số tiền đặt cọc */}
                                            <td className="px-3 py-2.5 whitespace-nowrap">
                                                <span className="text-[12px] font-bold tabular-nums text-slate-800">
                                                    {r.depositAmount > 0 ? formatCurrency(r.depositAmount, locale) : '—'}
                                                </span>
                                            </td>

                                            {/* Trạng thái */}
                                            <td className="px-3 py-2.5 whitespace-nowrap">
                                                <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${cfg.pill}`}>
                                                    {cfg.icon}
                                                    {cfg.label}
                                                </span>
                                            </td>

                                            {/* Ngày yêu cầu */}
                                            <td className="px-3 py-2.5 whitespace-nowrap">
                                                <p className="text-[12px] tabular-nums text-slate-700 leading-tight">{date}</p>
                                                <p className="text-[11px] tabular-nums text-slate-400 leading-tight">{time}</p>
                                            </td>

                                            {/* Hành động */}
                                            <td className="px-3 py-2.5 text-right whitespace-nowrap">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    {isPending ? (
                                                        <>
                                                            <button
                                                                onClick={() => handleConfirm(r.id)}
                                                                disabled={isActioning}
                                                                className="h-7 px-2.5 text-[11px] font-medium rounded border border-blue-400 text-blue-600 bg-white hover:bg-blue-50 transition-colors disabled:cursor-not-allowed disabled:opacity-60"
                                                            >
                                                                {isActioning ? '...' : t('ll.requests.table.accept')}
                                                            </button>
                                                            <button
                                                                onClick={() => handleReject(r.id)}
                                                                disabled={isActioning}
                                                                className="h-7 px-2.5 text-[11px] font-medium rounded border border-rose-300 text-rose-500 bg-white hover:bg-rose-50 transition-colors disabled:cursor-not-allowed disabled:opacity-60"
                                                            >
                                                                {isActioning ? '...' : t('ll.requests.table.reject')}
                                                            </button>
                                                        </>
                                                    ) : (
                                                        <button
                                                            onClick={() => handleView(r)}
                                                            className="h-7 px-2.5 text-[11px] font-medium rounded border border-blue-400 text-blue-600 bg-white hover:bg-blue-50 transition-colors"
                                                        >
                                                            {t('ll.requests.table.view')}
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
