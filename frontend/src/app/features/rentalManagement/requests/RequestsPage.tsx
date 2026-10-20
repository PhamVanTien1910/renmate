import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { getLandlordRentalRequests, confirmRentalRequest, rejectRentalRequest, type RentalRequest } from './requests-storage';

function formatCurrency(value: number) {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);
}

function formatDateTime(dateString: string) {
    return new Date(dateString).toLocaleString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

const statusColors: Record<string, string> = {
    PENDING: 'bg-amber-50 text-amber-800',
    PENDING_PAID: 'bg-sky-50 text-sky-800',
    CONFIRMED: 'bg-emerald-50 text-emerald-800',
    CANCELLED: 'bg-red-50 text-red-800',
    EXPIRED: 'bg-muted text-muted-foreground',
};

const statusLabels: Record<string, string> = {
    PENDING: 'Chờ xác nhận',
    PENDING_PAID: 'Đã thanh toán, chờ xác nhận',
    CONFIRMED: 'Đã duyệt',
    CANCELLED: 'Đã từ chối',
    EXPIRED: 'Hết hạn',
};

const paymentStatusLabels: Record<RentalRequest['paymentStatus'], string> = {
    UNPAID: 'Chưa thanh toán',
    PAID: 'Đã thanh toán',
    REFUNDED: 'Đã hoàn tiền',
};

const paymentStatusColors: Record<RentalRequest['paymentStatus'], string> = {
    UNPAID: 'text-muted-foreground',
    PAID: 'text-emerald-800',
    REFUNDED: 'text-sky-800',
};

function getDisplayStatus(request: RentalRequest) {
    if (request.status === 'PENDING' && request.paymentStatus === 'PAID') {
        return 'PENDING_PAID';
    }
    return request.status;
}

interface GroupedRoom {
    roomId: string;
    roomName: string;
    roomPrice: number;
    requests: RentalRequest[];
}

interface GroupedRental {
    rentalId: string;
    rentalTitle: string;
    rooms: GroupedRoom[];
}

export function RequestsPage() {
    const location = useLocation();
    const navigate = useNavigate();
    const [requests, setRequests] = useState<RentalRequest[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [keyword, setKeyword] = useState('');
    const [statusFilter, setStatusFilter] = useState<'all' | RentalRequest['status']>('all');
    const [actioningId, setActioningId] = useState<string | null>(null);
    const preorderIdFromNav = (location.state as { preorderId?: string } | null)?.preorderId || null;

    useEffect(() => {
        const loadRequests = async () => {
            setIsLoading(true);
            const data = await getLandlordRentalRequests(
                statusFilter === 'all' ? undefined : statusFilter,
                keyword || undefined,
                1,
                200
            );
            setRequests(data);
            setIsLoading(false);
        };

        const debounceTimer = setTimeout(loadRequests, 300);
        return () => clearTimeout(debounceTimer);
    }, [statusFilter, keyword]);

    useEffect(() => {
        if (!preorderIdFromNav || requests.length === 0) return;
        const target = document.getElementById(`preorder-${preorderIdFromNav}`);
        if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }, [preorderIdFromNav, requests]);

    // Statistics
    const stats = useMemo(() => ({
        total: requests.length,
        pending: requests.filter(r => r.status === 'PENDING').length,
        confirmed: requests.filter(r => r.status === 'CONFIRMED').length,
        paidPending: requests.filter(r => r.status === 'PENDING' && r.paymentStatus === 'PAID').length,
    }), [requests]);

    // Group by rental → room
    const grouped = useMemo((): GroupedRental[] => {
        const rentalMap = new Map<string, { rentalId: string; rentalTitle: string; rooms: Map<string, GroupedRoom> }>();

        for (const req of requests) {
            const rentalId = req.rental.id;
            const roomId = req.room.id;

            if (!rentalMap.has(rentalId)) {
                rentalMap.set(rentalId, {
                    rentalId,
                    rentalTitle: req.rental.title,
                    rooms: new Map(),
                });
            }

            const rentalGroup = rentalMap.get(rentalId)!;
            if (!rentalGroup.rooms.has(roomId)) {
                rentalGroup.rooms.set(roomId, {
                    roomId,
                    roomName: req.room.room_name || roomId,
                    roomPrice: req.room.price,
                    requests: [],
                });
            }

            rentalGroup.rooms.get(roomId)!.requests.push(req);
        }

        return Array.from(rentalMap.values()).map(rental => ({
            ...rental,
            rooms: Array.from(rental.rooms.values()),
        }));
    }, [requests]);

    const handleConfirm = async (preorderId: string) => {
        setActioningId(preorderId);
        const success = await confirmRentalRequest(preorderId);
        if (success) {
            setRequests(prev => prev.map(r => r.id === preorderId ? { ...r, status: 'CONFIRMED' } : r));
        }
        setActioningId(null);
    };

    const handleReject = async (preorderId: string) => {
        setActioningId(preorderId);
        const success = await rejectRentalRequest(preorderId);
        if (success) {
            setRequests(prev => prev.map(r => r.id === preorderId ? { ...r, status: 'CANCELLED' } : r));
        }
        setActioningId(null);
    };

    const handleGoToContract = (request: RentalRequest) => {
        navigate(`/rental-management/rentals/${request.rental.id}/room-posts/${request.room.id}`);
    };

    const outlineBtn =
        'inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60';

    return (
        <div className="flex flex-col gap-6.5">
            {/* Page header */}
            <div>
                <h1 className="text-2xl font-semibold text-foreground">Yêu cầu đặt cọc</h1>
                <p className="mt-1 text-sm text-muted-foreground">Quản lý các yêu cầu đặt cọc từ tenant cho tất cả phòng của bạn</p>
            </div>

            {/* Statistics */}
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-4">
                {[
                    { label: 'Tổng yêu cầu', value: stats.total },
                    { label: 'Chờ xác nhận', value: stats.pending },
                    { label: 'Đã đặt cọc', value: stats.paidPending },
                    { label: 'Đã duyệt', value: stats.confirmed },
                ].map((item) => (
                    <div key={item.label} className="bg-card p-4">
                        <div className="text-sm text-muted-foreground">{item.label}</div>
                        <div className="mt-1 text-2xl font-semibold tabular-nums text-foreground">{item.value}</div>
                    </div>
                ))}
            </div>

            <div className="space-y-4">
            {/* Filters */}
            <div className="flex flex-col gap-2.5 sm:flex-row">
                <input
                    type="text"
                    placeholder="Tìm kiếm theo tên, email, phòng..."
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    className="h-8 flex-1 rounded-md border border-input bg-card px-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                />
                <select
                    value={statusFilter}
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    onChange={(e) => setStatusFilter(e.target.value as any)}
                    className="h-8 rounded-md border border-input bg-card px-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 sm:w-52"
                >
                    <option value="all">Tất cả trạng thái</option>
                    <option value="PENDING">Chờ xác nhận</option>
                    <option value="CONFIRMED">Đã duyệt</option>
                    <option value="CANCELLED">Đã từ chối</option>
                </select>
            </div>

            {/* Content */}
            {isLoading ? (
                <div className="flex items-center justify-center py-10.5">
                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-border border-t-muted-foreground" />
                </div>
            ) : grouped.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border bg-card p-6.5 text-center text-sm text-muted-foreground">
                    Không có yêu cầu nào
                </div>
            ) : (
                <div className="space-y-4">
                    {grouped.map((rental) => (
                        <div key={rental.rentalId} className="overflow-hidden rounded-lg border border-border bg-card">
                            {/* Rental header */}
                            <div className="border-b border-border px-4 py-2.5">
                                <h2 className="text-sm font-semibold text-foreground">{rental.rentalTitle}</h2>
                            </div>

                            {/* Rooms */}
                            <div className="divide-y divide-border">
                                {rental.rooms.map((room) => {
                                    const pendingCount = room.requests.filter(r => r.status === 'PENDING').length;
                                    return (
                                        <div key={room.roomId} className="px-4 py-4">
                                            {/* Room header */}
                                            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                                                <div className="text-sm">
                                                    <span className="font-medium text-foreground">{room.roomName}</span>
                                                    <span className="ml-2 tabular-nums text-muted-foreground">{formatCurrency(room.roomPrice)}/tháng</span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    {pendingCount > 0 && (
                                                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
                                                            {pendingCount} chờ duyệt
                                                        </span>
                                                    )}
                                                    <span className="text-xs tabular-nums text-muted-foreground">{room.requests.length} yêu cầu</span>
                                                </div>
                                            </div>

                                            {/* Bidders list */}
                                            <div className="space-y-2.5">
                                                {room.requests.map((request) => {
                                                    const displayStatus = getDisplayStatus(request);
                                                    const isPending = request.status === 'PENDING';
                                                    const isConfirmed = request.status === 'CONFIRMED';
                                                    const isFavoriteOnly = (request.sourceType || 'PREORDER') === 'FAVORITE' && request.paymentStatus === 'UNPAID';

                                                    return (
                                                        <div
                                                            key={request.id}
                                                            id={`preorder-${request.id}`}
                                                            className="rounded-md border border-border p-4"
                                                        >
                                                            <div className="flex flex-col gap-2.5">
                                                                {/* Bidder info + status */}
                                                                <div className="flex items-start justify-between gap-2.5">
                                                                    <div className="flex min-w-0 items-center gap-2.5">
                                                                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-medium text-muted-foreground">
                                                                            {request.user.fullName?.charAt(0)?.toUpperCase() || '?'}
                                                                        </div>
                                                                        <div className="min-w-0">
                                                                            <p className="truncate text-sm font-medium text-foreground">{request.user.fullName}</p>
                                                                            <p className="truncate text-xs text-muted-foreground">
                                                                                {request.user.email}
                                                                                {request.user.phone ? ` · ${request.user.phone}` : ''}
                                                                            </p>
                                                                        </div>
                                                                    </div>
                                                                    <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${statusColors[displayStatus]}`}>
                                                                        {statusLabels[displayStatus]}
                                                                    </span>
                                                                </div>

                                                                {/* Bid details */}
                                                                <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm sm:grid-cols-3">
                                                                    <div>
                                                                        <dt className="text-xs text-muted-foreground">Số tiền đặt cọc</dt>
                                                                        <dd className="font-semibold tabular-nums text-price">
                                                                            {request.depositAmount > 0 ? formatCurrency(request.depositAmount) : '—'}
                                                                        </dd>
                                                                    </div>
                                                                    <div>
                                                                        <dt className="text-xs text-muted-foreground">Thanh toán</dt>
                                                                        <dd className={`font-medium ${paymentStatusColors[request.paymentStatus]}`}>
                                                                            {paymentStatusLabels[request.paymentStatus]}
                                                                        </dd>
                                                                    </div>
                                                                    <div>
                                                                        <dt className="text-xs text-muted-foreground">Ngày yêu cầu</dt>
                                                                        <dd className="tabular-nums text-foreground">{formatDateTime(request.createdAt)}</dd>
                                                                    </div>
                                                                </dl>

                                                                {/* Favorite-only notice */}
                                                                {isPending && isFavoriteOnly && (
                                                                    <p className="rounded-md bg-muted px-2.5 py-1.5 text-xs text-muted-foreground">
                                                                        Tenant chưa đặt cọc (từ wishlist), nhưng bạn vẫn có thể duyệt cho thuê trực tiếp.
                                                                    </p>
                                                                )}

                                                                {/* Actions */}
                                                                {isPending && (
                                                                    <div className="flex gap-2">
                                                                        <button
                                                                            onClick={() => handleConfirm(request.id)}
                                                                            disabled={actioningId === request.id}
                                                                            className="inline-flex h-8 items-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
                                                                        >
                                                                            {actioningId === request.id ? 'Đang xử lý...' : 'Chấp nhận'}
                                                                        </button>
                                                                        <button
                                                                            onClick={() => handleReject(request.id)}
                                                                            disabled={actioningId === request.id}
                                                                            className={`${outlineBtn} text-destructive`}
                                                                        >
                                                                            {actioningId === request.id ? 'Đang xử lý...' : 'Từ chối'}
                                                                        </button>
                                                                    </div>
                                                                )}

                                                                {/* After accepted → go to create contract */}
                                                                {isConfirmed && (
                                                                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                                                                        <p className="text-xs text-muted-foreground">
                                                                            Đã chấp nhận. Tạo hợp đồng với tenant này.
                                                                        </p>
                                                                        <button
                                                                            onClick={() => handleGoToContract(request)}
                                                                            className={outlineBtn}
                                                                        >
                                                                            Tạo hợp đồng
                                                                            <ArrowRight className="h-4 w-4" />
                                                                        </button>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </div>
            )}
            </div>
        </div>
    );
}
