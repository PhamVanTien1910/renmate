import { useMemo } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
    Building2,
    CirclePlus,
    Crown,
    ChevronLeft,
    ChevronRight,
    LayoutDashboard,
    FileText,
    MessageSquare,
    Star,
    Wallet,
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

export default function SidebarRentalManagements({
    open,
    onToggle,
    sidebarWidth = defaultSidebarWidth,
    collapsedWidth = defaultCollapsedWidth,
}: SidebarProps) {
    const { t } = useTranslation();

    const items = useMemo(
        () => [
            { label: t('ll.layout.sidebar.nav.dashboard'), path: '/rental-management/dashboard', Icon: LayoutDashboard },
            { label: t('ll.layout.sidebar.nav.rentals'), path: '/rental-management/rentals', Icon: Building2 },
            { label: t('ll.layout.sidebar.nav.requests'), path: '/rental-management/requests', Icon: FileText },
            { label: t('ll.layout.sidebar.nav.wallet'), path: '/rental-management/wallet', Icon: Wallet },
            { label: t('ll.layout.sidebar.nav.reviews'), path: '/rental-management/reviews', Icon: Star },
            { label: t('ll.layout.sidebar.nav.messages'), path: '/rental-management/messages', Icon: MessageSquare },
            { label: t('ll.layout.sidebar.nav.vip'), path: '/vip-plans?source=landlord-sidebar', Icon: Crown },
            { label: t('ll.layout.sidebar.nav.createRental'), path: '/rental-management/rentals/create', Icon: CirclePlus },
        ],
        [t]
    );

    return (
        <aside
            className="fixed inset-y-0 left-0 z-50 flex flex-col border-r border-border bg-card"
            style={{
                width: open ? sidebarWidth : collapsedWidth,
                transition: 'width 220ms ease',
            }}
        >
            <Link
                to="/home"
                className="flex h-14 shrink-0 items-center overflow-hidden border-b border-border px-4 transition-colors no-underline"
            >
                {open ? (
                    <div className="flex items-center gap-2 min-w-0">
                        <img
                            src="/rentmate-logo-full.png"
                            alt="RentMate"
                            className="h-8 w-auto object-contain shrink-0"
                        />
                        <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-muted text-muted-foreground shrink-0">
                            {t('ll.layout.sidebar.brandBadge')}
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
                <ul className="flex-1 space-y-0.5 overflow-y-auto overflow-x-hidden p-2">
                    {items.map((item) => (
                        <li key={item.path}>
                            <NavLink
                                to={item.path}
                                end={item.path === '/rental-management/dashboard'}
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
                                        'whitespace-nowrap transition-opacity',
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
                        className="flex h-9 w-full items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        aria-label={open ? t('ll.layout.sidebar.collapseMenu') : t('ll.layout.sidebar.expandMenu')}
                    >
                        {open ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                    </button>
                </div>
            </nav>
        </aside>
    );
}
