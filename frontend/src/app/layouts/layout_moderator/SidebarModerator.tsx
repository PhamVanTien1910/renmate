import { Link } from 'react-router-dom';
import { NavLink } from 'react-router-dom';
import {
    LayoutDashboard,
    Building2,
    DoorOpen,
    Flag,
    MessageSquareText,
    Users,
    ListTodo,
    PanelLeftClose,
    PanelLeftOpen,
} from 'lucide-react';
import { cn } from '@/lib/utils';

type SidebarProps = {
    open: boolean;
    onToggle: () => void;
    sidebarWidth?: number;
    collapsedWidth?: number;
};

const defaultSidebarWidth = 232;
const defaultCollapsedWidth = 56;

const items = [
    { label: 'Tổng quan', path: '/moderator', Icon: LayoutDashboard },
    { label: 'Hàng đợi kiểm duyệt', path: '/moderator/queue', Icon: ListTodo },
    { label: 'Duyệt nhà cho thuê', path: '/moderator/rentals', Icon: Building2 },
    { label: 'Duyệt bài đăng phòng', path: '/moderator/room-posts', Icon: DoorOpen },
    { label: 'Báo cáo vi phạm', path: '/moderator/reports', Icon: Flag },
    { label: 'Đánh giá', path: '/moderator/reviews', Icon: MessageSquareText },
    { label: 'Người thuê / Chủ trọ', path: '/moderator/users', Icon: Users },
] as const;

export default function SidebarModerator({
    open,
    onToggle,
    sidebarWidth = defaultSidebarWidth,
    collapsedWidth = defaultCollapsedWidth,
}: SidebarProps) {
    return (
        <aside data-ui
            className="fixed inset-y-0 left-0 z-50 flex flex-col overflow-hidden border-r border-border bg-card"
            style={{
                width: open ? sidebarWidth : collapsedWidth,
                transition: 'width 220ms ease',
            }}
        >
            <Link
                to="/moderator"
                className="flex h-14 shrink-0 items-center overflow-hidden border-b border-border px-4 transition-colors no-underline"
            >
                {open ? (
                    <div className="flex items-center gap-2 min-w-0">
                        <img
                            src="/rentmate-logo-full.png"
                            alt="RentMate"
                            className="h-8 w-auto object-contain shrink-0"
                        />
                        <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-muted text-muted-foreground shrink-0">
                            Kiểm duyệt
                        </span>
                    </div>
                ) : (
                    <div className="w-full flex justify-center">
                        <img
                            src="/rentmate-app-icon.png"
                            alt="RentMate"
                            className="h-7 w-7 object-contain shrink-0"
                        />
                    </div>
                )}
            </Link>

            <nav className="flex min-h-0 flex-1 flex-col">
                <ul className="flex-1 space-y-0.5 overflow-y-auto p-2">
                    {items.map((item) => (
                        <li key={item.path}>
                            <NavLink
                                to={item.path}
                                end={item.path === '/moderator'}
                                title={open ? undefined : item.label}
                                className={({ isActive }) =>
                                    cn(
                                        'flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors',
                                        isActive
                                            ? 'bg-primary-soft font-medium text-foreground'
                                            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                    )
                                }
                            >
                                <item.Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                                <span
                                    className={cn(
                                        'truncate whitespace-nowrap transition-opacity',
                                        open ? 'opacity-100' : 'pointer-events-none opacity-0'
                                    )}
                                >
                                    {item.label}
                                </span>
                            </NavLink>
                        </li>
                    ))}
                </ul>

                <div className="border-t border-border p-2">
                    <button
                        type="button"
                        onClick={onToggle}
                        className="flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        aria-label={open ? 'Thu gọn' : 'Mở rộng'}
                    >
                        {open ? (
                            <PanelLeftClose className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                        ) : (
                            <PanelLeftOpen className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                        )}
                        <span className={cn('whitespace-nowrap', open ? '' : 'sr-only')}>Thu gọn</span>
                    </button>
                </div>
            </nav>
        </aside>
    );
}
