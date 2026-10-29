import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, Home, LogOut, Menu, Settings, ShieldCheck, UserCircle2 } from 'lucide-react';
import { useAuth } from '@/app/context/useAuth';

type NavbarModeratorProps = {
    onToggleDrawer: () => void;
    isSidebarOpen: boolean;
    sidebarWidth?: number;
    collapsedWidth?: number;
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
    if (pathname.includes('/moderator/rentals')) return 'Duyệt khu trọ';
    if (pathname.includes('/moderator/room-posts')) return 'Duyệt phòng';
    if (pathname.includes('/moderator/reports')) return 'Báo cáo vi phạm';
    if (pathname.includes('/moderator/reviews')) return 'Đánh giá';
    return 'Tổng quan';
}

export default function NavbarModerator({
    onToggleDrawer,
    isSidebarOpen,
    sidebarWidth = 232,
    collapsedWidth = 56,
}: NavbarModeratorProps) {
    const navigate = useNavigate();
    const location = useLocation();
    const { signOut, user } = useAuth();
    const isDesktop = useDesktop();
    const [menuOpen, setMenuOpen] = useState(false);

    const computedTitle = useMemo(() => {
        return toTitleFromPath(location.pathname);
    }, [location.pathname]);

    const leftOffset = isDesktop ? (isSidebarOpen ? sidebarWidth : collapsedWidth) : 0;
    const navbarWidth = isDesktop ? `calc(100% - ${leftOffset}px)` : '100%';

    const iconButton =
        'inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground';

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
                <button
                    type="button"
                    onClick={onToggleDrawer}
                    className={`${iconButton} -ml-1.5`}
                    aria-label={isSidebarOpen ? 'Thu gọn menu' : 'Mở rộng menu'}
                >
                    <Menu className="h-4 w-4" />
                </button>

                <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
                    <span className="hidden text-muted-foreground sm:inline">Kiểm duyệt</span>
                    <span className="hidden text-muted-foreground sm:inline">/</span>
                    <span className="truncate font-medium text-foreground">{computedTitle}</span>
                </nav>

                <div className="ml-auto flex items-center gap-1">
                    <Link
                        to="/home"
                        className="hidden h-8 items-center gap-1.5 rounded-md px-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:inline-flex"
                    >
                        <Home className="h-4 w-4" />
                        Trang chủ
                    </Link>

                    <button type="button" className={iconButton} aria-label="Thông báo">
                        <Bell className="h-4 w-4" />
                    </button>

                    <div className="relative">
                        <button
                            type="button"
                            onClick={() => setMenuOpen((prev) => !prev)}
                            className={iconButton}
                            aria-label="Menu tài khoản"
                        >
                            <UserCircle2 className="h-5 w-5" />
                        </button>

                        {menuOpen ? (
                            <div className="absolute right-0 mt-1.5 w-44 rounded-lg border border-border bg-card p-1 shadow-xl">
                                {user?.role === 'ADMIN' ? (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setMenuOpen(false);
                                            navigate('/admin');
                                        }}
                                        className="flex h-8 w-full items-center gap-2 rounded-md px-2.5 text-left text-sm text-foreground transition-colors hover:bg-muted"
                                    >
                                        <ShieldCheck className="h-4 w-4 text-muted-foreground" />
                                        Trang quản trị
                                    </button>
                                ) : null}
                                <button
                                    type="button"
                                    onClick={() => {
                                        setMenuOpen(false);
                                        navigate('/profile');
                                    }}
                                    className="flex h-8 w-full items-center gap-2 rounded-md px-2.5 text-left text-sm text-foreground transition-colors hover:bg-muted"
                                >
                                    <Settings className="h-4 w-4 text-muted-foreground" />
                                    Hồ sơ
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setMenuOpen(false);
                                        signOut();
                                        navigate('/home');
                                    }}
                                    className="flex h-8 w-full items-center gap-2 rounded-md px-2.5 text-left text-sm text-destructive transition-colors hover:bg-red-50"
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
