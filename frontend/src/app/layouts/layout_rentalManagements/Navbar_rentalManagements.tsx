import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import {
    ArrowLeft,
    Globe,
    Home,
    LogOut,
    Menu,
    Search,
    Settings,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/app/context/useAuth';
import { useAppLanguage } from '@/app/context/useAppLanguage';
import { UserAvatar } from '@/app/components/UserAvatar';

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

function toTitleFromPath(pathname: string, t: TFunction) {
    if (pathname.includes('/room-posts/create')) return t('ll.layout.navbar.titles.createRoom');
    if (pathname.includes('/room-posts/') && pathname.match(/\/room-posts\/[^/]+$/)) return t('ll.layout.navbar.titles.roomDetail');
    if (pathname.includes('/room-posts')) return t('ll.layout.navbar.titles.roomList');
    if (pathname.includes('/rentals/create')) return t('ll.layout.navbar.titles.createRental');
    if (pathname.includes('/rentals/') && pathname.match(/\/rentals\/[^/]+$/)) return t('ll.layout.navbar.titles.rentalDetail');
    if (pathname.includes('/rentals')) return t('ll.layout.navbar.titles.myRentals');
    if (pathname.includes('/rental-management')) return t('ll.layout.navbar.titles.rentalManagement');
    return t('ll.layout.navbar.titles.rentalManagement');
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
    const { t } = useTranslation();
    const { signOut, user } = useAuth();
    const { language, switchLanguage } = useAppLanguage();
    const isDesktop = useDesktop();
    const [menuOpen, setMenuOpen] = useState(false);
    const [searchText, setSearchText] = useState('');
    const computedTitle = useMemo(() => {
        return title ?? toTitleFromPath(location.pathname, t);
    }, [location.pathname, t, title]);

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
                        aria-label={t('ll.layout.navbar.back')}
                    >
                        <ArrowLeft className="h-4 w-4" />
                    </button>
                ) : null}

                <button
                    type="button"
                    onClick={onToggleDrawer}
                    className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    aria-label={isSidebarOpen ? t('ll.layout.navbar.collapseMenu') : t('ll.layout.navbar.expandMenu')}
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
                        {t('ll.layout.navbar.home')}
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
                                placeholder={t('ll.layout.navbar.searchPlaceholder')}
                                className="w-40 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground lg:w-56"
                                aria-label={t('ll.layout.navbar.searchAriaLabel')}
                            />
                        </label>
                    ) : null}

                    {rightActions}

                    <button
                        type="button"
                        onClick={() => void switchLanguage(language === 'vi' ? 'en' : 'vi')}
                        className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
                        title={t('ll.layout.navbar.switchLanguageTitle')}
                    >
                        <Globe className="h-3.5 w-3.5" />
                        <span>{language.toUpperCase()}</span>
                    </button>

                    <div className="relative">
                        <button
                            type="button"
                            onClick={() => setMenuOpen((prev) => !prev)}
                            className="flex h-8 w-8 items-center justify-center rounded-full hover:ring-2 hover:ring-primary/50 transition-all cursor-pointer"
                            aria-label={t('ll.layout.navbar.accountMenu')}
                        >
                            <UserAvatar
                                avatarUrl={user?.avatarUrl}
                                fullName={user?.fullName}
                                email={user?.email}
                                size={30}
                            />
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
                                    {t('ll.layout.navbar.profile')}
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
                                    {t('ll.layout.navbar.logout')}
                                </button>
                            </div>
                        ) : null}
                    </div>
                </div>
            </div>
        </header>
    );
}
