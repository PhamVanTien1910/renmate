import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { Bell, ChevronDown, Globe, Home, LogOut, Menu, ShieldCheck, UserCircle2 } from 'lucide-react';
import { useAuth } from '@/app/context/useAuth';
import { useAppLanguage } from '@/app/context/useAppLanguage';
import { UserAvatar } from '@/app/components/UserAvatar';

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

    return isDesktop;
}

function toTitleFromPath(pathname: string, t: TFunction) {
    if (pathname.includes('/moderator/rentals')) return t('mod.layout.nav.rentals');
    if (pathname.includes('/moderator/room-posts')) return t('mod.layout.nav.roomPosts');
    if (pathname.includes('/moderator/reports')) return t('mod.layout.nav.reports');
    return t('mod.layout.nav.overview');
}

export default function NavbarModerator({
    onToggleDrawer,
    isSidebarOpen,
    sidebarWidth = 240,
    collapsedWidth = 64,
}: NavbarModeratorProps) {
    const navigate = useNavigate();
    const location = useLocation();
    const { signOut, user } = useAuth();
    const { language, switchLanguage } = useAppLanguage();
    const { t } = useTranslation();
    const isDesktop = useDesktop();
    const [menuOpen, setMenuOpen] = useState(false);

    const computedTitle = useMemo(() => {
        return toTitleFromPath(location.pathname, t);
    }, [location.pathname, t]);

    const leftOffset = isDesktop ? (isSidebarOpen ? sidebarWidth : collapsedWidth) : 0;
    const navbarWidth = isDesktop ? `calc(100% - ${leftOffset}px)` : '100%';

    return (
        <header
            className="fixed top-0 z-40 h-14 border-b border-slate-200/80 bg-white"
            style={{
                left: leftOffset,
                width: navbarWidth,
                transition: 'left 220ms ease, width 220ms ease',
            }}
        >
            <div className="flex h-full items-center gap-3 px-4 sm:px-6">
                <button
                    type="button"
                    onClick={onToggleDrawer}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors -ml-1 cursor-pointer"
                    aria-label={isSidebarOpen ? t('mod.layout.collapseMenu') : t('mod.layout.expandMenu')}
                >
                    <Menu className="h-4.5 w-4.5" />
                </button>

                <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-xs sm:text-sm">
                    <span className="text-slate-500 hidden sm:inline">{t('mod.layout.brandRole')}</span>
                    <span className="text-slate-300 hidden sm:inline">/</span>
                    <span className="truncate font-semibold text-slate-900">{computedTitle}</span>
                </nav>

                <div className="ml-auto flex items-center gap-2 sm:gap-3">
                    <Link
                        to="/home"
                        className="hidden h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs sm:text-sm text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 sm:inline-flex no-underline"
                    >
                        <Home className="h-4 w-4 text-slate-500" />
                        <span>{t('mod.layout.home')}</span>
                    </Link>

                    <button
                        type="button"
                        onClick={() => void switchLanguage(language === 'vi' ? 'en' : 'vi')}
                        className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                        title={t('mod.layout.switchLang')}
                    >
                        <Globe className="h-3.5 w-3.5" />
                        <span>{language.toUpperCase()}</span>
                    </button>

                    <button
                        type="button"
                        className="relative inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                        aria-label={t('mod.layout.notifications')}
                    >
                        <Bell className="h-4 w-4" />
                        <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500" />
                    </button>

                    {/* User profile dropdown button */}
                    <div className="relative">
                        <button
                            type="button"
                            onClick={() => setMenuOpen((prev) => !prev)}
                            className="flex items-center gap-1.5 p-1 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
                            aria-label={t('mod.layout.accountMenu')}
                        >
                            <UserAvatar
                                avatarUrl={user?.avatarUrl}
                                fullName={user?.fullName}
                                email={user?.email}
                                size={32}
                            />
                            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                        </button>

                        {menuOpen && (
                            <div className="absolute right-0 mt-2 w-48 rounded-xl border border-slate-100 bg-white p-1.5 shadow-xl z-50">
                                {user?.role === 'ADMIN' && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setMenuOpen(false);
                                            navigate('/admin');
                                        }}
                                        className="flex h-8 w-full items-center gap-2 rounded-lg px-2.5 text-left text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
                                    >
                                        <ShieldCheck className="h-4 w-4 text-[#1F3D99]" />
                                        <span>{t('mod.layout.adminPortal')}</span>
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => {
                                        setMenuOpen(false);
                                        navigate('/profile');
                                    }}
                                    className="flex h-8 w-full items-center gap-2 rounded-lg px-2.5 text-left text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
                                >
                                    <UserCircle2 className="h-4 w-4 text-slate-400" />
                                    <span>{t('mod.layout.profile')}</span>
                                </button>
                                <div className="my-1 border-t border-slate-100" />
                                <button
                                    type="button"
                                    onClick={async () => {
                                        setMenuOpen(false);
                                        await signOut();
                                        navigate('/login');
                                    }}
                                    className="flex h-8 w-full items-center gap-2 rounded-lg px-2.5 text-left text-xs font-medium text-rose-600 transition-colors hover:bg-rose-50 cursor-pointer"
                                >
                                    <LogOut className="h-4 w-4 text-rose-500" />
                                    <span>{t('mod.layout.logout')}</span>
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </header>
    );
}
