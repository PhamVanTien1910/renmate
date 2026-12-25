import { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LoginOutlined, HeartOutlined, LogoutOutlined, UserOutlined, MenuOutlined, MessageOutlined, WalletOutlined, EnvironmentOutlined, TeamOutlined, CheckOutlined, FileTextOutlined } from '@ant-design/icons';
import { Globe, MessageSquare, Bell } from 'lucide-react';
import { Button, Avatar, Dropdown, Drawer, Modal, Spin } from 'antd';
import type { MenuProps } from 'antd';
import { useFavorites } from '@/app/context/useFavorites';
import { useAuth } from '@/app/context/useAuth';
import { useChatBox } from '@/app/context/useChatBox';
import { supportedLngs, type SupportedLng } from '@/i18n';
import { trackEvent } from '@/lib/analytics';
import { useAppLanguage, type AppLanguage } from '@/app/context/useAppLanguage';
import { Logo } from '@/app/components/Logo';
import {
    getNotificationsRequest,
    getUnreadCountRequest,
    markNotificationReadRequest,
    markAllNotificationsReadRequest,
    getRoomByIdRequest,
    type NotificationItem,
} from '@/lib/api';

interface HeaderProps {
    onLogin?: () => void;
    onRegister?: () => void;
}

const langLabels: Record<SupportedLng, string> = { en: 'English', vi: 'Tiếng Việt' };

// Format relative time in Vietnamese
function timeAgo(dateStr: string): string {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Vừa xong';
    if (mins < 60) return `${mins} phút trước`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours} giờ trước`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days} ngày trước`;
    return new Date(dateStr).toLocaleDateString('vi-VN');
}

// Parsed room data for modal
interface RoomPreview {
    id: string;
    name: string;
    price: number;
    area: number;
    maxPeople: number;
    address: string;
    images: string[];
    amenities: string[];
    rentalName: string;
    status: string;
}

function parseRoomPreview(data: Record<string, unknown>): RoomPreview {
    const rental = (data.rental as { title?: string; location?: { address?: string; district?: string; city?: string } }) || {};
    const loc = rental.location;
    const address = loc ? [loc.address, loc.district, loc.city].filter(Boolean).join(', ') : '';
    const images = (data.images as string[]) || [];
    const amenities = Array.isArray(data.amenities)
        ? (data.amenities as { name?: string }[]).map((a) => (a && typeof a === 'object' && 'name' in a ? String(a.name) : '')).filter(Boolean)
        : [];
    return {
        id: String(data.id ?? ''),
        name: String(data.roomName ?? data.title ?? 'Phòng'),
        price: Number(data.price ?? 0),
        area: Number(data.sizeM2 ?? data.area ?? 0),
        maxPeople: Number(data.maxPeople ?? 1),
        address,
        images: images.length > 0 ? images : [],
        amenities,
        rentalName: String(rental.title ?? ''),
        status: String(data.status ?? ''),
    };
}

export function Header({ onLogin, onRegister }: HeaderProps) {
    const navigate = useNavigate();
    const location = useLocation();
    const { t } = useTranslation();
    const { favorites } = useFavorites();
    const { user, signOut } = useAuth();
    const chatBox = useChatBox();
    const { language, isTranslating, switchLanguage } = useAppLanguage();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const showVipNav =
        user != null &&
        (user.role === 'TENANT' || user.role === 'LANDLORD');
    const showVipCta = showVipNav && user.isVip !== true;
    const showConsumerWallet =
        user != null && (user.role === 'TENANT' || user.role === 'LANDLORD');

    // Notification state
    const [notifOpen, setNotifOpen] = useState(false);
    const [notifications, setNotifications] = useState<NotificationItem[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loadingNotifs, setLoadingNotifs] = useState(false);
    const notifRef = useRef<HTMLDivElement>(null);

    // Room preview modal state
    const [roomModalOpen, setRoomModalOpen] = useState(false);
    const [roomPreview, setRoomPreview] = useState<RoomPreview | null>(null);
    const [roomLoading, setRoomLoading] = useState(false);

    // Fetch unread count periodically
    const fetchUnreadCount = useCallback(() => {
        if (!user) return;
        getUnreadCountRequest()
            .then((r) => setUnreadCount(r.unreadCount))
            .catch(() => { });
    }, [user]);

    useEffect(() => {
        fetchUnreadCount();
        const interval = setInterval(fetchUnreadCount, 30000);
        return () => clearInterval(interval);
    }, [fetchUnreadCount]);

    useEffect(() => {
        const onFocus = () => fetchUnreadCount();
        window.addEventListener('focus', onFocus);
        return () => window.removeEventListener('focus', onFocus);
    }, [fetchUnreadCount]);

    // Load notifications when dropdown opens
    const openNotifications = () => {
        setNotifOpen(true);
        setLoadingNotifs(true);
        getNotificationsRequest({ limit: 15 })
            .then((r) => setNotifications(r.data || []))
            .catch(() => setNotifications([]))
            .finally(() => setLoadingNotifs(false));
    };

    const toggleNotifications = () => {
        if (notifOpen) {
            setNotifOpen(false);
        } else {
            openNotifications();
        }
    };

    // Close dropdown on outside click
    useEffect(() => {
        if (!notifOpen) return;
        const handleClick = (e: MouseEvent) => {
            if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
                setNotifOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClick);
        return () => document.removeEventListener('mousedown', handleClick);
    }, [notifOpen]);

    const handleNotifClick = async (notif: NotificationItem) => {
        // Mark as read
        if (notif.status === 'UNREAD') {
            markNotificationReadRequest(notif.id).catch(() => { });
            setNotifications((prev) =>
                prev.map((n) => (n.id === notif.id ? { ...n, status: 'READ' } : n))
            );
            setUnreadCount((c) => Math.max(0, c - 1));
        }
        setNotifOpen(false);

        // If ROOMMATE_INVITE with roomId â†’ show room preview modal
        if (notif.roomId && notif.type === 'ROOMMATE_INVITE') {
            setRoomLoading(true);
            setRoomModalOpen(true);
            setRoomPreview(null);
            try {
                const res = await getRoomByIdRequest(notif.roomId);
                setRoomPreview(parseRoomPreview(res.data as Record<string, unknown>));
            } catch {
                setRoomPreview(null);
            } finally {
                setRoomLoading(false);
            }
        } else if (notif.roomId) {
            navigate(`/room/${notif.roomId}`);
        }
    };

    const handleGoToRoomDetail = () => {
        if (roomPreview) {
            setRoomModalOpen(false);
            navigate(`/room/${roomPreview.id}`);
        }
    };

    const handleMarkAllRead = async () => {
        markAllNotificationsReadRequest().catch(() => { });
        setNotifications((prev) => prev.map((n) => ({ ...n, status: 'READ' })));
        setUnreadCount(0);
    };

    const navLink = (to: string, label: string, icon?: React.ReactNode) => {
        const isActive = location.pathname === to || (to === '/home' && location.pathname === '/') || (to !== '/home' && location.pathname.startsWith(to));
        return (
            <Link
                to={to}
                className={`h-8 px-2.5 rounded-md text-sm transition-colors no-underline ${isActive ? 'bg-primary-soft text-foreground font-medium' : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                    } flex items-center gap-1.5`}
            >
                {icon}
                {label}
            </Link>
        );
    };

    const langMenuItems: MenuProps['items'] = supportedLngs.map((lng) => ({
        key: lng,
        label: (
            <span className="flex items-center gap-2">
                {langLabels[lng as keyof typeof langLabels]}
                {language === lng && <CheckOutlined className="text-xs text-primary" />}
            </span>
        ),
        onClick: () => switchLanguage(lng as AppLanguage),
    }));

    const userMenuItems: MenuProps['items'] = [
        {
            key: 'user-info',
            label: (
                <div data-ui className="px-2 py-1.5 flex items-center gap-2.5 border-b border-border pb-2.5 mb-1 min-w-[210px]" onClick={() => navigate('/profile')}>
                    {user?.avatarUrl ? (
                        <Avatar src={user.avatarUrl} size={32} className="shrink-0" />
                    ) : (
                        <Avatar icon={<UserOutlined />} size={32} className="bg-muted text-muted-foreground shrink-0" />
                    )}
                    <div className="min-w-0 flex-1">
                        <p className="font-semibold text-sm text-foreground truncate m-0">{user?.fullName || 'Người dùng'}</p>
                        <p className="text-xs text-muted-foreground truncate m-0">{user?.email}</p>
                    </div>
                </div>
            ),
        },
        {
            key: 'profile',
            icon: <UserOutlined />,
            label: <span className="font-medium text-sm">{t('nav.account') || 'Tài khoản cá nhân'}</span>,
            onClick: () => navigate('/profile'),
        },
        {
            key: 'favorites',
            icon: <HeartOutlined />,
            label: (
                <div className="flex items-center justify-between w-full font-medium text-sm gap-4">
                    <span>{t('nav.favorites') || 'Danh sách yêu thích'}</span>
                    {favorites.length > 0 && (
                        <span className="bg-muted text-muted-foreground text-xs font-medium px-2 py-0.5 rounded-full tabular-nums">
                            {favorites.length}
                        </span>
                    )}
                </div>
            ),
            onClick: () => navigate('/favorites'),
        },
        {
            key: 'bookings',
            icon: <FileTextOutlined />,
            label: <span className="font-medium text-sm">Phòng đã cọc & thuê</span>,
            onClick: () => navigate('/profile?tab=bookings'),
        },
        ...(showConsumerWallet ? [{
            key: 'wallet',
            icon: <WalletOutlined />,
            label: <span className="font-medium text-sm">{t('nav.wallet') || 'Ví cá nhân'}</span>,
            onClick: () => navigate('/wallet'),
        }] : []),
        {
            type: 'divider',
        },
        {
            key: 'logout',
            icon: <LogoutOutlined />,
            danger: true,
            label: <span className="font-medium text-sm">{t('nav.logout') || 'Đăng xuất'}</span>,
            onClick: () => signOut(),
        },
    ];

    const handleLogin = () => {
        setMobileMenuOpen(false);
        if (onLogin) onLogin();
        else navigate('/login');
    };

    const handleRegister = () => {
        setMobileMenuOpen(false);
        if (onRegister) onRegister();
        else navigate('/register');
    };

    const navLinkClass = "block h-10 leading-10 text-sm text-foreground hover:bg-muted transition-colors font-medium no-underline -mx-2.5 px-2.5 rounded-md";

    return (
        <>
        <header data-ui className="fixed top-0 left-0 right-0 z-40 bg-card border-b border-border safe-area-inset-top">
            <div className="max-w-7xl mx-auto px-4 sm:px-6.5">
                <div className="flex items-center justify-between h-14">
                    <Link to="/home" className="no-underline min-w-0 flex items-center">
                        <Logo size="md" />
                    </Link>

                    <nav className="hidden md:flex items-center gap-1">
                        {navLink('/home', t('nav.home'))}
                        {navLink('/rooms', t('nav.rooms'))}
                        {user?.role !== 'LANDLORD' && navLink('/roommate', t('nav.findRoommate'))}
                        {showVipNav && user?.isVip === true && (
                            <Link
                                to="/vip-management"
                                onClick={() => trackEvent('vip_management_clicked', { source: 'header_desktop' })}
                                className="h-8 px-2.5 rounded-md text-sm transition-colors font-medium no-underline flex items-center gap-1.5 text-primary hover:bg-muted"
                            >
                                VIP
                            </Link>
                        )}
                        {showVipCta && (
                            <Link
                                to="/vip-plans?source=header"
                                onClick={() => trackEvent('vip_cta_clicked', { source: 'header_desktop' })}
                                className="h-8 px-2.5 rounded-md text-sm transition-colors no-underline text-muted-foreground hover:text-foreground hover:bg-muted flex items-center gap-1.5"
                            >
                                VIP
                            </Link>
                        )}
                        {user?.role === 'LANDLORD' && navLink('/rental-management', t('nav.rentalManagement'))}
                        {(user?.role === 'MODERATOR' || user?.role === 'ADMIN') && navLink('/moderator', t('nav.moderation'))}
                        {user?.role === 'ADMIN' && navLink('/admin', t('nav.admin'))}
                        {navLink('/blog', t('nav.blog'))}
                    </nav>

                    <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                        <div className="md:hidden">
                            <Button
                                type="text"
                                icon={<MenuOutlined />}
                                onClick={() => setMobileMenuOpen(true)}
                                className="text-foreground touch-manipulation"
                                aria-label={t('nav.menu') || 'Menu'}
                            />
                        </div>
                        <Dropdown menu={{ items: langMenuItems }} placement="bottomRight" trigger={['click']} disabled={isTranslating}>
                            <button
                                type="button"
                                title={isTranslating ? t('header.translating') : (langLabels[language] ?? 'Language')}
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors touch-manipulation outline-none"
                            >
                                {isTranslating
                                    ? <span className="inline-block w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                                    : <Globe size={16} />}
                            </button>
                        </Dropdown>
                        {user && (
                            <button
                                type="button"
                                onClick={() => (chatBox ? chatBox.openChat() : navigate('/chat'))}
                                title={t('nav.chat')}
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors touch-manipulation outline-none"
                            >
                                <MessageSquare size={16} />
                            </button>
                        )}

                        {/* Notification Bell */}
                        {user && (
                            <div className="relative" ref={notifRef}>
                                <div className="relative">
                                    <button
                                        type="button"
                                        onClick={toggleNotifications}
                                        title={t('nav.notifications')}
                                        className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors touch-manipulation outline-none"
                                    >
                                        <Bell size={16} />
                                    </button>
                                    {unreadCount > 0 && (
                                        <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none pointer-events-none">
                                            {unreadCount > 9 ? '9+' : unreadCount}
                                        </span>
                                    )}
                                </div>

                                {/* Notification Dropdown */}
                                {notifOpen && (
                                    <div data-ui className="absolute right-0 top-full mt-2 w-[360px] max-h-[480px] bg-card border border-border rounded-lg shadow-xl overflow-hidden z-50 flex flex-col">
                                        <div data-ui className="flex items-center justify-between px-4 py-2.5 border-b border-border">
                                            <h3 className="font-semibold text-foreground text-sm">{t('header.notificationsTitle')}</h3>
                                            {unreadCount > 0 && (
                                                <button
                                                    type="button"
                                                    onClick={handleMarkAllRead}
                                                    className="text-xs text-primary hover:text-primary-hover font-medium transition-colors"
                                                >
                                                    {t('header.markAllRead')}
                                                </button>
                                            )}
                                        </div>

                                        <div className="overflow-y-auto flex-1">
                                            {loadingNotifs ? (
                                                <div className="py-10.5 text-center text-muted-foreground text-sm">
                                                    {t('header.loading')}
                                                </div>
                                            ) : notifications.length === 0 ? (
                                                <div className="py-10.5 text-center text-muted-foreground text-sm">
                                                    {t('header.noNotifications')}
                                                </div>
                                            ) : (
                                                notifications.map((notif) => (
                                                    <button
                                                        key={notif.id}
                                                        type="button"
                                                        onClick={() => handleNotifClick(notif)}
                                                        data-ui
                                                        className={`w-full text-left px-4 py-2.5 border-b border-border hover:bg-muted transition-colors flex gap-2.5 items-start ${notif.status === 'UNREAD' ? 'bg-primary-soft' : ''
                                                            }`}
                                                    >
                                                        <div className="pt-1.5 shrink-0">
                                                            {notif.status === 'UNREAD' ? (
                                                                <span className="block w-2 h-2 rounded-full bg-primary" />
                                                            ) : (
                                                                <span className="block w-2 h-2 rounded-full bg-transparent" />
                                                            )}
                                                        </div>
                                                        <div className="min-w-0 flex-1">
                                                            <p className={`text-sm leading-snug ${notif.status === 'UNREAD' ? 'font-semibold text-foreground' : 'text-muted-foreground'
                                                                }`}>
                                                                {notif.title || t('nav.notifications')}
                                                            </p>
                                                            {notif.body && (
                                                                <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                                                                    {notif.body}
                                                                </p>
                                                            )}
                                                            <p className="text-xs text-muted-foreground mt-1">
                                                                {timeAgo(notif.createdAt)}
                                                            </p>
                                                            {notif.roomId && notif.type === 'ROOMMATE_INVITE' && (
                                                                <span className="inline-flex items-center gap-1 text-xs text-primary font-medium mt-1">
                                                                    {t('header.viewRoomInfo')}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </button>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* User Avatar Dropdown */}
                        {user ? (
                            <Dropdown menu={{ items: userMenuItems }} placement="bottomRight" trigger={['click']}>
                                <button
                                    type="button"
                                    title={user.fullName || user.email}
                                    aria-label="Tai khoan"
                                    className="relative w-8 h-8 rounded-full overflow-hidden hover:ring-2 hover:ring-primary/50 transition-all touch-manipulation cursor-pointer outline-none flex-shrink-0"
                                >
                                    {user.avatarUrl ? (
                                        <img src={user.avatarUrl} alt="" className="w-full h-full object-cover" />
                                    ) : (
                                        <span className="w-full h-full bg-primary/10 flex items-center justify-center">
                                            <UserOutlined className="text-primary text-sm" />
                                        </span>
                                    )}
                                    {favorites.length > 0 && (
                                        <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none">
                                            {favorites.length > 9 ? '9+' : favorites.length}
                                        </span>
                                    )}
                                </button>
                            </Dropdown>
                        ) : (
                            <div className="flex items-center gap-2">
                                <Button type="text" onClick={handleLogin} className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground touch-manipulation" icon={<LoginOutlined />}>
                                    <span className="hidden sm:inline">{t('nav.login')}</span>
                                </Button>
                                <Button type="primary" onClick={handleRegister} className="touch-manipulation">
                                    {t('nav.register')}
                                </Button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Room Preview Modal */}
            <Modal
                open={roomModalOpen}
                onCancel={() => setRoomModalOpen(false)}
                footer={null}
                width={520}
                centered
                destroyOnHidden
                className="[&_.ant-modal-content]:rounded-lg [&_.ant-modal-content]:overflow-hidden [&_.ant-modal-content]:p-0 [&_.ant-modal-close]:top-3 [&_.ant-modal-close]:right-3 [&_.ant-modal-close]:z-10"
            >
                {roomLoading ? (
                    <div className="flex items-center justify-center py-17">
                        <Spin />
                    </div>
                ) : roomPreview ? (
                    <div>
                        {/* Image */}
                        {roomPreview.images.length > 0 ? (
                            <div className="relative w-full aspect-[16/10] overflow-hidden">
                                <img
                                    src={roomPreview.images[0]}
                                    alt={roomPreview.name}
                                    crossOrigin="anonymous"
                                    className="w-full h-full object-cover"
                                />
                                <div className="absolute bottom-2.5 left-4 right-4">
                                    <span className="inline-block bg-card text-foreground text-xs font-medium px-2 py-0.5 rounded-full">
                                        {t('header.roommateInvite')}
                                    </span>
                                </div>
                            </div>
                        ) : (
                            <div className="px-5 pt-5">
                                <span className="inline-block bg-muted text-muted-foreground text-xs font-medium px-2 py-0.5 rounded-full">
                                    {t('header.roommateInvite')}
                                </span>
                            </div>
                        )}

                        {/* Content */}
                        <div className="p-5">
                            <h3 className="text-lg font-semibold text-foreground mb-1">{roomPreview.name}</h3>
                            {roomPreview.rentalName && (
                                <p className="text-sm text-muted-foreground mb-3">{roomPreview.rentalName}</p>
                            )}

                            <div className="space-y-2.5 mb-4">
                                {roomPreview.address && (
                                    <div className="flex items-start gap-2 text-sm">
                                        <EnvironmentOutlined className="text-muted-foreground mt-1 shrink-0" />
                                        <span className="text-muted-foreground">{roomPreview.address}</span>
                                    </div>
                                )}
                                <div className="flex items-center gap-4">
                                    <div className="flex items-center gap-1.5 text-sm">
                                        <span className="font-bold text-price tabular-nums">
                                            {roomPreview.price.toLocaleString('vi-VN')} {t('header.perMonth')}
                                        </span>
                                    </div>
                                    {roomPreview.area > 0 && (
                                        <span className="text-sm text-muted-foreground">
                                            {roomPreview.area} m²
                                        </span>
                                    )}
                                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                                        <TeamOutlined />
                                        <span>{t('header.maxPeople', { n: roomPreview.maxPeople })}</span>
                                    </div>
                                </div>
                            </div>

                            {roomPreview.amenities.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 mb-5">
                                    {roomPreview.amenities.slice(0, 6).map((a) => (
                                        <span key={a} className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">
                                            {a}
                                        </span>
                                    ))}
                                    {roomPreview.amenities.length > 6 && (
                                        <span className="text-xs text-muted-foreground px-2 py-0.5">
                                            +{roomPreview.amenities.length - 6}
                                        </span>
                                    )}
                                </div>
                            )}

                            <Button
                                type="primary"
                                block
                                onClick={handleGoToRoomDetail}
                            >
                                {t('header.viewRoomDetail')}
                            </Button>
                        </div>
                    </div>
                ) : (
                    <div className="py-17 text-center text-muted-foreground">
                        <p className="text-sm">{t('header.roomNotFound')}</p>
                    </div>
                )}
            </Modal>

            <Drawer
                open={mobileMenuOpen}
                onClose={() => setMobileMenuOpen(false)}
                placement="right"
                size={320}
                className="md:hidden [&_.ant-drawer-body]:p-4"
                title={<Logo size="sm" />}
            >
                <nav className="flex flex-col">
                    <Link to="/home" className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
                        {t('nav.home')}
                    </Link>
                    <Link to="/rooms" className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
                        {t('nav.rooms')}
                    </Link>
                    {user?.role !== 'LANDLORD' && (
                        <Link to="/roommate" className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
                            {t('nav.findRoommate')}
                        </Link>
                    )}
                    {showVipNav && user?.isVip === true && (
                        <Link
                            to="/vip-management"
                            className={`${navLinkClass} text-primary`}
                            onClick={() => {
                                trackEvent('vip_management_clicked', { source: 'header_mobile' });
                                setMobileMenuOpen(false);
                            }}
                        >
                            {t('nav.vipMine')}
                        </Link>
                    )}
                    {showVipCta && (
                        <Link
                            to="/vip-plans?source=header"
                            className={navLinkClass}
                            onClick={() => {
                                trackEvent('vip_cta_clicked', { source: 'header_mobile' });
                                setMobileMenuOpen(false);
                            }}
                        >
                            VIP
                        </Link>
                    )}
                    {user?.role === 'LANDLORD' && (
                        <Link to="/rental-management" className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
                            {t('nav.rentalManagement')}
                        </Link>
                    )}
                    {(user?.role === 'MODERATOR' || user?.role === 'ADMIN') && (
                        <Link to="/moderator" className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
                            {t('nav.moderation')}
                        </Link>
                    )}
                    {user?.role === 'ADMIN' && (
                        <Link to="/admin" className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
                            {t('nav.admin')}
                        </Link>
                    )}
                    <Link to="/blog" className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
                        {t('nav.blog')}
                    </Link>
                    <div data-ui className="border-t border-border pt-4 mt-4 flex flex-col gap-2.5">
                        {!user ? (
                            <>
                                <Button type="default" block onClick={handleLogin} icon={<LoginOutlined />}>
                                    {t('nav.login')}
                                </Button>
                                <Button type="primary" block onClick={handleRegister}>
                                    {t('nav.register')}
                                </Button>
                            </>
                        ) : (
                            <>
                                <Button
                                    type="default"
                                    block
                                   
                                    icon={<MessageOutlined />}
                                   
                                    onClick={() => {
                                        setMobileMenuOpen(false);
                                        if (chatBox) {
                                            chatBox.openChat();
                                        } else {
                                            navigate('/chat');
                                        }
                                    }}
                                >
                                    {t('nav.chat')}
                                </Button>
                                {showConsumerWallet && (
                                    <Link to="/wallet" onClick={() => setMobileMenuOpen(false)}>
                                        <Button type="default" block icon={<WalletOutlined />}>
                                            {t('nav.wallet')}
                                        </Button>
                                    </Link>
                                )}
                                <Link to="/profile" onClick={() => setMobileMenuOpen(false)}>
                                    <Button type="default" block icon={<UserOutlined />}>
                                        {t('nav.account')}
                                    </Button>
                                </Link>
                                <Button type="default" block onClick={() => { signOut(); setMobileMenuOpen(false); }} icon={<LogoutOutlined />}>
                                    {t('nav.logout')}
                                </Button>
                            </>
                        )}
                    </div>
                </nav>
            </Drawer>
        </header>
        <div aria-hidden="true" className="shrink-0 border-b border-transparent safe-area-inset-top">
            <div className="h-14" />
        </div>
        </>
    );
}
