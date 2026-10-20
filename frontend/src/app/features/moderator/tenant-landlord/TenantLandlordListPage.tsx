import { useEffect, useState } from 'react';
import { AlertTriangle, Ban, CheckCircle2, Eye, LockOpen, X, XCircle } from 'lucide-react';
import { authFetch } from '@/lib/api';

interface UserItem {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
    avatarUrl: string | null;
    role: string;
    status: string;
    warningCount: number;
    createdAt: string;
}

interface UserDetail extends UserItem {
    updated_at: string | null;
    wallet: { id: string; balance: string; created_at: string } | null;
    rentals: Array<{
        id: string;
        title: string;
        status: string;
        createdAt: string;
        rooms: { id: string }[];
    }>;
    preorders: Array<{
        id: string;
        status: string;
        payment_status: string;
        deposit_amount: string | null;
        createdAt: string;
    }>;
    stats: {
        totalRentals: number;
        totalFavorites: number;
        totalPreorders: number;
    };
    preference?: {
        budget_min: number | null;
        budget_max: number | null;
        preferredLocation: string | null;
        preferred_gender: string | null;
    } | null;
    lifestyleProfile?: {
        personalityType: string | null;
    } | null;
}

interface Pagination {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

const roleBadge: Record<string, string> = {
    TENANT: 'bg-muted text-muted-foreground',
    LANDLORD: 'bg-primary-soft text-primary-hover',
    MODERATOR: 'bg-amber-50 text-amber-800',
    ADMIN: 'bg-red-50 text-red-800',
    GUEST: 'bg-muted text-muted-foreground',
};

const roleLabel: Record<string, string> = {
    TENANT: 'Người thuê',
    LANDLORD: 'Chủ trọ',
    MODERATOR: 'Moderator',
    ADMIN: 'Admin',
    GUEST: 'Khách',
};

const statusBadge: Record<string, string> = {
    ACTIVE: 'bg-emerald-50 text-emerald-800',
    INACTIVE: 'bg-muted text-muted-foreground',
    SUSPENDED: 'bg-amber-50 text-amber-800',
    BANNED: 'bg-red-50 text-red-800',
};

const statusLabel: Record<string, string> = {
    ACTIVE: 'Hoạt động',
    INACTIVE: 'Ngừng hoạt động',
    SUSPENDED: 'Tạm khóa',
    BANNED: 'Bị cấm',
};

const rentalStatusMap: Record<string, { label: string; cls: string }> = {
    AVAILABLE: { label: 'Đang hiển thị', cls: 'bg-emerald-50 text-emerald-800' },
    UNAVAILABLE: { label: 'Tạm ngưng', cls: 'bg-muted text-muted-foreground' },
    HIDDEN: { label: 'Đã ẩn', cls: 'bg-muted text-muted-foreground' },
    VIOLATE: { label: 'Vi phạm', cls: 'bg-red-50 text-red-800' },
    PENDING: { label: 'Chờ duyệt', cls: 'bg-amber-50 text-amber-800' },
    SUSPEND: { label: 'Tạm khóa', cls: 'bg-muted text-muted-foreground' },
};

function formatDate(dateString?: string | null) {
    if (!dateString) return '—';
    return new Date(dateString).toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    });
}

function formatMoney(value: string | number | null | undefined) {
    if (value == null) return '—';
    return Number(value).toLocaleString('vi-VN') + ' đ';
}

const DEFAULT_AVATAR =
    'https://ui-avatars.com/api/?background=e2e8f0&color=475569&bold=true&size=40';

/* ═══════════════════════ Toast ═══════════════════════ */
function Toast({ message, type, onClose }: { message: string; type: 'success' | 'error'; onClose: () => void }) {
    useEffect(() => {
        const t = setTimeout(onClose, 3500);
        return () => clearTimeout(t);
    }, [onClose]);

    return (
        <div
            role="status"
            className={`fixed right-5 top-5 z-[9999] flex items-center gap-2 rounded-lg border px-3 py-2.5 text-sm shadow-xl ${
                type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-800'
            }`}
        >
            {type === 'success' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <XCircle className="h-4 w-4 shrink-0" />}
            {message}
            <button type="button" onClick={onClose} aria-label="Đóng" className="ml-1.5 rounded p-0.5 transition-colors hover:bg-black/5">
                <X className="h-3.5 w-3.5" />
            </button>
        </div>
    );
}

/* ═══════════════════════ Confirm Modal ═══════════════════════ */
function ConfirmModal({
    open, title, description, confirmLabel, confirmDanger, loading, onConfirm, onCancel,
}: {
    open: boolean; title: string; description: string; confirmLabel: string;
    confirmDanger?: boolean; loading?: boolean; onConfirm: () => void; onCancel: () => void;
}) {
    if (!open) return null;
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <div role="dialog" aria-modal className="mx-4 w-full max-w-md rounded-lg border border-border bg-card p-5 shadow-xl">
                <h3 className="text-lg font-semibold text-foreground">{title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{description}</p>
                <div className="mt-6.5 flex justify-end gap-2.5">
                    <button
                        onClick={onCancel}
                        disabled={loading}
                        className="h-8 rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50"
                    >
                        Hủy
                    </button>
                    <button
                        onClick={onConfirm}
                        disabled={loading}
                        className={`h-8 rounded-md px-3 text-sm font-medium text-white transition-colors disabled:opacity-50 ${confirmDanger ? 'bg-destructive hover:bg-red-800' : 'bg-primary hover:bg-primary-hover'}`}
                    >
                        {loading ? 'Đang xử lý…' : confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
}

/* ═══════════════════════ Detail Modal (centered) ═══════════════════════ */
function UserDetailModal({
    open, user, loading, onClose,
}: {
    open: boolean; user: UserDetail | null; loading: boolean; onClose: () => void;
}) {
    if (!open) return null;
    return (
        <>
            {/* Overlay */}
            <div className="fixed inset-0 z-40 bg-black/40" onClick={onClose} />
            {/* Centered modal */}
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div role="dialog" aria-modal className="relative max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-border bg-card shadow-xl">
                    {/* Sticky header */}
                    <div className="sticky top-0 z-10 flex items-center justify-between rounded-t-lg border-b border-border bg-card px-5 py-2.5">
                        <h2 className="text-lg font-semibold text-foreground">Chi tiết người dùng</h2>
                        <button type="button" onClick={onClose} aria-label="Đóng" className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
                            <X className="h-4 w-4" />
                        </button>
                    </div>

                    {loading ? (
                        <div className="px-5 py-10.5 text-center text-sm text-muted-foreground">Đang tải…</div>
                    ) : user ? (
                        <div className="space-y-6.5 p-5">
                            {/* Header */}
                            <div className="flex items-center gap-4">
                                <img
                                    src={user.avatarUrl || `${DEFAULT_AVATAR}&name=${encodeURIComponent(user.fullName)}`}
                                    alt={user.fullName}
                                    crossOrigin="anonymous"
                                    className="h-16 w-16 rounded-full object-cover bg-muted"
                                />
                                <div>
                                    <h3 className="text-lg font-semibold text-foreground">{user.fullName}</h3>
                                    <p className="text-sm text-muted-foreground">{user.email}</p>
                                    <div className="mt-1.5 flex gap-2">
                                        <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${roleBadge[user.role] ?? 'bg-muted text-muted-foreground'}`}>
                                            {roleLabel[user.role] ?? user.role}
                                        </span>
                                        <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${statusBadge[user.status] ?? 'bg-muted text-muted-foreground'}`}>
                                            {statusLabel[user.status] ?? user.status}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Basic info */}
                            <div className="rounded-lg border border-border overflow-hidden">
                                <table className="w-full text-sm">
                                    <tbody className="divide-y divide-border">
                                        <tr><td className="w-36 px-4 py-2.5 text-muted-foreground">ID</td><td className="px-4 py-2.5 font-mono text-xs text-foreground">{user.id}</td></tr>
                                        <tr><td className="px-4 py-2.5 text-muted-foreground">SĐT</td><td className="px-4 py-2.5 text-foreground">{user.phone || '—'}</td></tr>
                                        <tr><td className="px-4 py-2.5 text-muted-foreground">Ngày tạo</td><td className="px-4 py-2.5 text-foreground tabular-nums">{formatDate(user.createdAt)}</td></tr>
                                        <tr><td className="px-4 py-2.5 text-muted-foreground">Cập nhật</td><td className="px-4 py-2.5 text-foreground tabular-nums">{formatDate(user.updated_at)}</td></tr>
                                    </tbody>
                                </table>
                            </div>

                            {/* Stats */}
                            <div>
                                <h4 className="mb-2 text-sm font-medium text-muted-foreground">Thống kê</h4>
                                <dl data-ui className="grid grid-cols-3 divide-x divide-border rounded-lg border border-border">
                                    <div className="px-4 py-2.5">
                                        <dt className="text-xs font-medium text-muted-foreground">Bài đăng</dt>
                                        <dd className="text-lg font-semibold tabular-nums text-foreground sm:text-xl">{user.stats.totalRentals}</dd>
                                    </div>
                                    <div className="px-4 py-2.5">
                                        <dt className="text-xs font-medium text-muted-foreground">Yêu thích</dt>
                                        <dd className="text-lg font-semibold tabular-nums text-foreground sm:text-xl">{user.stats.totalFavorites}</dd>
                                    </div>
                                    <div className="px-4 py-2.5">
                                        <dt className="text-xs font-medium text-muted-foreground">Đặt cọc</dt>
                                        <dd className="text-lg font-semibold tabular-nums text-foreground sm:text-xl">{user.stats.totalPreorders}</dd>
                                    </div>
                                </dl>
                            </div>

                            {/* Wallet */}
                            {user.wallet && (
                                <div>
                                    <h4 className="mb-2 text-sm font-medium text-muted-foreground">Ví</h4>
                                    <div className="rounded-lg border border-border px-4 py-2.5">
                                        <div className="text-lg font-semibold tabular-nums text-foreground sm:text-xl">{formatMoney(user.wallet.balance)}</div>
                                        <div className="mt-0.5 text-xs text-muted-foreground tabular-nums">Tạo ngày {formatDate(user.wallet.created_at)}</div>
                                    </div>
                                </div>
                            )}

                            {/* Preferences */}
                            {user.preference && (
                                <div>
                                    <h4 className="mb-2 text-sm font-medium text-muted-foreground">Sở thích tìm phòng</h4>
                                    <div className="rounded-lg border border-border overflow-hidden">
                                        <table className="w-full text-sm">
                                            <tbody className="divide-y divide-border">
                                                <tr>
                                                    <td className="w-36 px-4 py-2.5 text-muted-foreground">Ngân sách</td>
                                                    <td className="px-4 py-2.5 text-foreground">
                                                        {user.preference.budget_min && user.preference.budget_max
                                                            ? `${formatMoney(user.preference.budget_min)} - ${formatMoney(user.preference.budget_max)}`
                                                            : '—'}
                                                    </td>
                                                </tr>
                                                <tr>
                                                    <td className="px-4 py-2.5 text-muted-foreground">Khu vực</td>
                                                    <td className="px-4 py-2.5 text-foreground">{user.preference.preferredLocation || '—'}</td>
                                                </tr>
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}

                            {/* Rentals (Landlord) */}
                            {user.role === 'LANDLORD' && user.rentals.length > 0 && (
                                <div>
                                    <h4 className="mb-2 text-sm font-medium text-muted-foreground">Bài đăng ({user.rentals.length})</h4>
                                    <div className="divide-y divide-border rounded-lg border border-border">
                                        {user.rentals.map((r) => {
                                            const st = rentalStatusMap[r.status] || { label: r.status, cls: 'bg-muted text-muted-foreground' };
                                            return (
                                                <div key={r.id} className="flex items-center justify-between gap-2.5 px-4 py-2.5">
                                                    <div className="min-w-0">
                                                        <p className="truncate text-sm font-medium text-foreground">{r.title}</p>
                                                        <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">{r.rooms.length} phòng · {formatDate(r.createdAt)}</p>
                                                    </div>
                                                    <span className={`inline-block flex-none whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${st.cls}`}>
                                                        {st.label}
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* Preorders */}
                            {user.preorders.length > 0 && (
                                <div>
                                    <h4 className="mb-2 text-sm font-medium text-muted-foreground">Đặt cọc gần đây</h4>
                                    <div className="divide-y divide-border rounded-lg border border-border">
                                        {user.preorders.map((p) => (
                                            <div key={p.id} className="flex items-center justify-between gap-2.5 px-4 py-2.5">
                                                <div className="flex gap-2">
                                                    <span className="inline-block whitespace-nowrap rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">{p.status}</span>
                                                    <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${p.payment_status === 'PAID' ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'}`}>
                                                        {p.payment_status}
                                                    </span>
                                                </div>
                                                <div className="text-right">
                                                    {p.deposit_amount && <span className="text-sm font-medium tabular-nums text-foreground">{formatMoney(p.deposit_amount)}</span>}
                                                    <p className="text-xs text-muted-foreground tabular-nums">{formatDate(p.createdAt)}</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Landlord warning */}
                            {user.role === 'LANDLORD' && (
                                <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-800">
                                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                                    <p>Dữ liệu chủ trọ có thể liên kết với nhiều bài đăng, phòng, đặt cọc và giao dịch.</p>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="px-5 py-10.5 text-center text-sm text-muted-foreground">Không tìm thấy thông tin.</div>
                    )}
                </div>
            </div>
        </>
    );
}

/* ═══════════════════════ Main Page ═══════════════════════ */
export function TenantLandlordListPage() {
    const [users, setUsers] = useState<UserItem[]>([]);
    const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 10, total: 0, totalPages: 0 });
    const [isLoading, setIsLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [roleFilter, setRoleFilter] = useState<string>('all');
    const [statusFilter, setStatusFilter] = useState<string>('all');
    const [debouncedSearch, setDebouncedSearch] = useState('');

    // Toast
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

    // Confirm modal
    const [confirm, setConfirm] = useState<{
        user: UserItem; action: 'BAN' | 'UNBAN';
    } | null>(null);
    const [confirmLoading, setConfirmLoading] = useState(false);

    // Detail modal
    const [modalOpen, setModalOpen] = useState(false);
    const [detailUser, setDetailUser] = useState<UserDetail | null>(null);
    const [detailLoading, setDetailLoading] = useState(false);

    // Debounce search
    useEffect(() => {
        const timer = setTimeout(() => setDebouncedSearch(search), 350);
        return () => clearTimeout(timer);
    }, [search]);

    const loadUsers = async (page = 1) => {
        setIsLoading(true);
        try {
            const params = new URLSearchParams();
            params.set('page', String(page));
            params.set('limit', '10');
            if (roleFilter !== 'all') params.set('role', roleFilter);
            if (statusFilter !== 'all') params.set('status', statusFilter);
            if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());

            const res = await authFetch(`/moderator/users?${params.toString()}`);
            const data = await res.json();
            if (data.success) {
                setUsers(data.data);
                setPagination(data.pagination);
            }
        } catch (err) {
            console.error('Failed to load users:', err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        void loadUsers(1);
    }, [roleFilter, statusFilter, debouncedSearch]);

    const goToPage = (page: number) => {
        if (page < 1 || page > pagination.totalPages) return;
        void loadUsers(page);
    };

    /* ── Status toggle ── */
    const handleStatusToggle = async () => {
        if (!confirm) return;
        setConfirmLoading(true);
        try {
            const newStatus = confirm.action === 'BAN' ? 'BANNED' : 'ACTIVE';
            const res = await authFetch(`/moderator/users/${confirm.user.id}/status`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: newStatus }),
            });
            const data = await res.json();
            if (data.success) {
                setToast({ message: data.message || 'Cập nhật thành công', type: 'success' });
                void loadUsers(pagination.page);
            } else {
                setToast({ message: data.message || 'Có lỗi xảy ra', type: 'error' });
            }
        } catch {
            setToast({ message: 'Lỗi kết nối server', type: 'error' });
        } finally {
            setConfirmLoading(false);
            setConfirm(null);
        }
    };

    /* ── View detail ── */
    const handleViewDetail = async (user: UserItem) => {
        setModalOpen(true);
        setDetailLoading(true);
        setDetailUser(null);
        try {
            const res = await authFetch(`/moderator/users/${user.id}`);
            const data = await res.json();
            if (data.success) {
                setDetailUser(data.data);
            }
        } catch (err) {
            console.error('Failed to load user detail:', err);
        } finally {
            setDetailLoading(false);
        }
    };

    return (
        <section className="mx-auto w-full max-w-7xl space-y-6.5">
            {/* Toast */}
            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

            <header>
                <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-[1.375rem]">Người thuê / Chủ trọ</h1>
                <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
                    Xem danh sách người thuê và chủ trọ trên hệ thống.
                </p>
            </header>

            {/* ── Filters ── */}
            <div className="-mt-2.5 flex flex-wrap items-center gap-2.5">
                <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Tìm theo tên, email, số điện thoại…"
                    className="h-8 w-full rounded-md border border-input bg-card px-2.5 text-sm outline-none focus:border-primary sm:w-80"
                />
                <select
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                    className="h-8 rounded-md border border-input bg-card px-2.5 text-sm outline-none focus:border-primary"
                >
                    <option value="all">Tất cả vai trò</option>
                    <option value="TENANT">Người thuê</option>
                    <option value="LANDLORD">Chủ trọ</option>
                </select>
                <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="h-8 rounded-md border border-input bg-card px-2.5 text-sm outline-none focus:border-primary"
                >
                    <option value="all">Tất cả trạng thái</option>
                    <option value="ACTIVE">Hoạt động</option>
                    <option value="INACTIVE">Ngừng hoạt động</option>
                    <option value="SUSPENDED">Tạm khóa</option>
                    <option value="BANNED">Bị cấm</option>
                </select>
            </div>

            {/* ── Table ── */}
            <div className="overflow-hidden rounded-lg border border-border bg-card">
                {isLoading ? (
                    <div className="px-4 py-6.5 text-sm text-muted-foreground">Đang tải danh sách…</div>
                ) : users.length === 0 ? (
                    <div className="px-4 py-6.5 text-sm text-muted-foreground">Không tìm thấy người dùng nào khớp bộ lọc.</div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-border text-left">
                                    <th className="whitespace-nowrap px-4 py-2.5 text-xs font-normal text-muted-foreground">Người dùng</th>
                                    <th className="whitespace-nowrap px-4 py-2.5 text-xs font-normal text-muted-foreground">Email</th>
                                    <th className="whitespace-nowrap px-4 py-2.5 text-xs font-normal text-muted-foreground">Số điện thoại</th>
                                    <th className="whitespace-nowrap px-4 py-2.5 text-xs font-normal text-muted-foreground">Vai trò</th>
                                    <th className="whitespace-nowrap px-4 py-2.5 text-xs font-normal text-muted-foreground">Trạng thái</th>
                                    <th className="whitespace-nowrap px-4 py-2.5 text-right text-xs font-normal text-muted-foreground">Cảnh cáo</th>
                                    <th className="whitespace-nowrap px-4 py-2.5 text-xs font-normal text-muted-foreground">Ngày tham gia</th>
                                    <th className="px-4 py-2.5 text-right text-xs font-normal text-muted-foreground"><span className="sr-only">Hành động</span></th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {users.map((user) => (
                                    <tr key={user.id} className="transition-colors hover:bg-background">
                                        <td className="px-4 py-2.5">
                                            <div className="flex items-center gap-2.5">
                                                <img
                                                    src={user.avatarUrl || `${DEFAULT_AVATAR}&name=${encodeURIComponent(user.fullName)}`}
                                                    alt={user.fullName}
                                                    crossOrigin="anonymous"
                                                    className="h-8 w-8 rounded-full bg-muted object-cover"
                                                />
                                                <span className="font-medium text-foreground">{user.fullName}</span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-2.5 text-muted-foreground">{user.email}</td>
                                        <td className="px-4 py-2.5 text-muted-foreground">{user.phone || '—'}</td>
                                        <td className="px-4 py-2.5">
                                            <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${roleBadge[user.role] ?? 'bg-muted text-muted-foreground'}`}>
                                                {roleLabel[user.role] ?? user.role}
                                            </span>
                                        </td>
                                        <td className="px-4 py-2.5">
                                            <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${statusBadge[user.status] ?? 'bg-muted text-muted-foreground'}`}>
                                                {statusLabel[user.status] ?? user.status}
                                            </span>
                                        </td>
                                        <td className="px-4 py-2.5 text-right tabular-nums">
                                            {user.warningCount > 0 ? (
                                                <span className="font-medium text-red-700">{user.warningCount}</span>
                                            ) : (
                                                <span className="text-muted-foreground">0</span>
                                            )}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-2.5 text-muted-foreground tabular-nums">{formatDate(user.createdAt)}</td>
                                        <td className="px-4 py-2.5">
                                            <div className="flex items-center justify-end gap-1">
                                                {/* View detail */}
                                                <button
                                                    onClick={() => handleViewDetail(user)}
                                                    type="button"
                                                    title="Xem chi tiết"
                                                    aria-label="Xem chi tiết"
                                                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                                >
                                                    <Eye className="h-4 w-4" />
                                                </button>
                                                {/* Ban / Unban */}
                                                {user.role !== 'ADMIN' && user.role !== 'MODERATOR' && (
                                                    user.status === 'ACTIVE' ? (
                                                        <button
                                                            onClick={() => setConfirm({ user, action: 'BAN' })}
                                                            type="button"
                                                    title="Cấm người dùng"
                                                    aria-label="Cấm người dùng"
                                                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-red-50 hover:text-red-700"
                                                >
                                                    <Ban className="h-4 w-4" />
                                                        </button>
                                                    ) : (
                                                        <button
                                                            onClick={() => setConfirm({ user, action: 'UNBAN' })}
                                                            type="button"
                                                    title="Mở khóa người dùng"
                                                    aria-label="Mở khóa người dùng"
                                                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-emerald-50 hover:text-emerald-800"
                                                >
                                                    <LockOpen className="h-4 w-4" />
                                                        </button>
                                                    )
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* ── Pagination ── */}
                {!isLoading && pagination.totalPages > 1 && (
                    <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-border px-4 py-2.5">
                        <p className="text-sm text-muted-foreground tabular-nums">
                            Hiển thị {(pagination.page - 1) * pagination.limit + 1}-
                            {Math.min(pagination.page * pagination.limit, pagination.total)} / {pagination.total} người dùng
                        </p>
                        <div className="flex gap-1">
                            <button
                                type="button"
                                onClick={() => goToPage(pagination.page - 1)}
                                disabled={pagination.page <= 1}
                                className="h-8 rounded-md px-3 text-sm text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                Trước
                            </button>
                            {Array.from({ length: pagination.totalPages }, (_, i) => i + 1)
                                .filter((p) => {
                                    const dist = Math.abs(p - pagination.page);
                                    return dist <= 2 || p === 1 || p === pagination.totalPages;
                                })
                                .map((p, idx, arr) => {
                                    const showEllipsis = idx > 0 && p - arr[idx - 1] > 1;
                                    return (
                                        <span key={p} className="flex items-center">
                                            {showEllipsis && <span className="px-1 text-muted-foreground">…</span>}
                                            <button
                                                type="button"
                                                onClick={() => goToPage(p)}
                                                className={`h-8 min-w-8 rounded-md px-2 text-sm tabular-nums transition-colors ${p === pagination.page
                                                    ? 'bg-primary-soft font-medium text-foreground'
                                                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                                    }`}
                                            >
                                                {p}
                                            </button>
                                        </span>
                                    );
                                })}
                            <button
                                type="button"
                                onClick={() => goToPage(pagination.page + 1)}
                                disabled={pagination.page >= pagination.totalPages}
                                className="h-8 rounded-md px-3 text-sm text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                Sau
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* ── Confirm Modal ── */}
            <ConfirmModal
                open={!!confirm}
                title={confirm?.action === 'BAN' ? 'Cấm người dùng?' : 'Mở khóa người dùng?'}
                description={
                    confirm?.action === 'BAN'
                        ? `Bạn có chắc muốn cấm "${confirm?.user.fullName}"? Người dùng sẽ không thể đăng nhập sau khi bị cấm.`
                        : `Bạn có chắc muốn mở khóa "${confirm?.user.fullName}"? Người dùng sẽ có thể đăng nhập lại bình thường.`
                }
                confirmLabel={confirm?.action === 'BAN' ? 'Cấm' : 'Mở khóa'}
                confirmDanger={confirm?.action === 'BAN'}
                loading={confirmLoading}
                onConfirm={handleStatusToggle}
                onCancel={() => setConfirm(null)}
            />

            {/* ── Detail Modal (centered) ── */}
            <UserDetailModal
                open={modalOpen}
                user={detailUser}
                loading={detailLoading}
                onClose={() => { setModalOpen(false); setDetailUser(null); }}
            />
        </section>
    );
}
