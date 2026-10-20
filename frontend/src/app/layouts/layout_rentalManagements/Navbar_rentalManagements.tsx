import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
    ArrowLeft,
    Home,
    LogOut,
    Menu,
    Search,
    Settings,
    UserCircle2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/app/context/useAuth';

type RentalManagementNavbarProps = {
    onToggleDrawer: () => void;
    isSidebarOpen: boolean;
    sidebarWidth?: number;
    collapsedWidth?: number;
    title?: string;
    showSearch?: boolean;
    rightActions?: React.ReactNode;
    showBack?: boolean;
};

function useDesktop(breakpoint = 768) {
    const [isDesktop, setIsDesktop] = useState<boolean>(() => {
        if (typeof window === 'undefined') return true;
        return window.matchMedia(`(min-width: ${breakpoint}px)`).matches;
    });

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const media = window.matchMedia(`(min-width: ${breakpoint}px)`);
        const listener = (event: MediaQueryListEvent) => setIsDesktop(event.matches);
        media.addEventListener('change', listener);
        return () => media.removeEventListener('change', listener);
    }, [breakpoint]);

    return isDesktop;
}

function toTitleFromPath(pathname: string) {
    if (pathname.includes('/room-posts/create')) return 'Thêm phòng';
    if (pathname.includes('/room-posts/') && pathname.match(/\/room-posts\/[^/]+$/)) return 'Chi tiết phòng';
    if (pathname.includes('/room-posts')) return 'Danh sách phòng';
    if (pathname.includes('/rentals/create')) return 'Thêm nhà cho thuê';
    if (pathname.includes('/rentals/') && pathname.match(/\/rentals\/[^/]+$/)) return 'Chi tiết nhà cho thuê';
    if (pathname.includes('/rentals')) return 'Danh sách nhà cho thuê';
    if (pathname.includes('/rental-management')) return 'Quản lý cho thuê';
    return 'Quản lý cho thuê';
}

export default function NavbarRentalManagements({
    onToggleDrawer,
    isSidebarOpen,
    sidebarWidth = 232,
    collapsedWidth = 56,
    title,
    showSearch = true,
    rightActions,
    showBack = false,
}: RentalManagementNavbarProps) {
    const navigate = useNavigate();
    const location = useLocation();
    const { signOut } = useAuth();
    const isDesktop = useDesktop();
    const [menuOpen, setMenuOpen] = useState(false);
    const [searchText, setSearchText] = useState('');
    const computedTitle = useMemo(() => {
        return title ?? toTitleFromPath(location.pathname);
    }, [location.pathname, title]);

    const leftOffset = isDesktop ? (isSidebarOpen ? sidebarWidth : collapsedWidth) : 0;
    const navbarWidth = isDesktop ? `calc(100% - ${leftOffset}px)` : '100%';

    return (
        <header
            className="fixed top-0 z-40 h-14 border-b border-border bg-card"
            style={{
                left: leftOffset,
                width: navbarWidth,
                transition: 'left 220ms ease, width 220ms ease',
            }}
        >
            <div className="flex h-full items-center gap-2.5 px-4 sm:px-6.5">
                {showBack ? (
                    <button
                        type="button"
                        onClick={() => navigate(-1)}
                        className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        aria-label="Back"
                    >
                        <ArrowLeft className="h-4 w-4" />
                    </button>
                ) : null}

                <button
                    type="button"
                    onClick={onToggleDrawer}
                    className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    aria-label={isSidebarOpen ? 'Thu gọn menu' : 'Mở rộng menu'}
                >
                    <Menu className="h-4 w-4" />
                </button>

                <span className="truncate text-sm font-medium text-foreground">{computedTitle}</span>

                <div className="ml-auto flex items-center gap-1.5">
                    <Link
                        to="/home"
                        className="hidden h-8 items-center gap-1.5 rounded-md px-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:flex"
                    >
                        <Home className="h-4 w-4" />
                        Trang chủ
                    </Link>
                    {showSearch ? (
                        <label
                            className={cn(
                                'hidden h-8 items-center gap-2 rounded-md border border-input bg-card px-2.5 md:flex',
                                'focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/10'
                            )}
                        >
                            <Search className="h-4 w-4 text-muted-foreground" />
                            <input
                                value={searchText}
                                onChange={(event) => setSearchText(event.target.value)}
                                placeholder="Tìm kiếm..."
                                className="w-40 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground lg:w-56"
                                aria-label="Search"
                            />
                        </label>
                    ) : null}

                    {rightActions}

                    <div className="relative">
                        <button
                            type="button"
                            onClick={() => setMenuOpen((prev) => !prev)}
                            className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                            aria-label="Menu tài khoản"
                        >
                            <UserCircle2 className="h-5 w-5" strokeWidth={1.75} />
                        </button>

                        {menuOpen ? (
                            <div className="absolute right-0 mt-1.5 w-44 rounded-lg border border-border bg-card p-1 shadow-xl">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setMenuOpen(false);
                                        navigate('/profile');
                                    }}
                                    className="flex w-full items-center gap-2 h-8 rounded-md px-2.5 text-left text-sm text-foreground hover:bg-muted transition-colors"
                                >
                                    <Settings className="h-4 w-4" />
                                    Hồ sơ
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setMenuOpen(false);
                                        signOut();
                                        navigate('/home');
                                    }}
                                    className="flex w-full items-center gap-2 h-8 rounded-md px-2.5 text-left text-sm text-destructive hover:bg-destructive/10 transition-colors"
                                >
                                    <LogOut className="h-4 w-4" />
                                    Đăng xuất
                                </button>
                            </div>
                        ) : null}
                    </div>
                </div>
            </div>
        </header>
    );
}
