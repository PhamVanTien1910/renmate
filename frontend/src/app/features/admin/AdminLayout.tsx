import { useState } from 'react';
import { Outlet, useNavigate, useLocation, Link } from 'react-router-dom';
import { Layout, Menu, Avatar, Dropdown, Button } from 'antd';
import type { MenuProps } from 'antd';
import {
    HomeOutlined,
    UserOutlined,
    FileTextOutlined,
    SafetyCertificateOutlined,
    CreditCardOutlined,
    SettingOutlined,
    MenuFoldOutlined,
    MenuUnfoldOutlined,
    LogoutOutlined,
    LockOutlined,
    GlobalOutlined,
    EnvironmentOutlined,
    AppstoreOutlined,
} from '@ant-design/icons';
import { useAuth } from '@/app/context/useAuth';
import { useTranslation } from 'react-i18next';

const { Header, Sider, Content } = Layout;

type MenuItem = Required<MenuProps>['items'][number];

function getItem(
    label: React.ReactNode,
    key: string,
    icon?: React.ReactNode,
    children?: MenuItem[]
): MenuItem {
    return { label, key, icon, children } as MenuItem;
}

export function AdminLayout() {
    const [collapsed, setCollapsed] = useState(false);
    const [isPhone, setIsPhone] = useState(false);
    const [manualOpenKeys, setManualOpenKeys] = useState<string[] | null>(null);
    const navigate = useNavigate();
    const location = useLocation();
    const { user, signOut } = useAuth();
    const { t, i18n } = useTranslation();

    const menuItems: MenuItem[] = [
        getItem(t('admin.menu.dashboard', 'Tổng quan'), '/admin', <HomeOutlined />),
        getItem(t('admin.menu.users', 'Người dùng'), '/admin/users', <UserOutlined />),
        getItem(t('admin.menu.rentals', 'Bài đăng'), '/admin/rentals', <HomeOutlined />),
        getItem(t('admin.menu.blogs', 'Blog'), '/admin/blogs', <FileTextOutlined />),
        getItem(t('admin.menu.moderation', 'Kiểm duyệt'), '/moderator', <SafetyCertificateOutlined />),
        getItem(t('admin.menu.wallets', 'Quản lý ví'), '/admin/wallets', <CreditCardOutlined />),
        getItem(t('admin.menu.settingsGroup', 'Thiết lập'), 'settings-group', <SettingOutlined />, [
            getItem(t('admin.menu.locations', 'Khu vực'), '/admin/locations', <EnvironmentOutlined />),
            getItem(t('admin.menu.amenities', 'Tiện ích'), '/admin/amenities', <AppstoreOutlined />),
            getItem(t('admin.menu.vipPackages', 'Gói VIP'), '/admin/vip', <SettingOutlined />),
            getItem(t('admin.menu.systemSettings', 'Cài đặt hệ thống'), '/admin/settings', <SettingOutlined />),
            getItem(t('admin.menu.homeConfig', 'Cấu hình trang chủ'), '/admin/home-config', <HomeOutlined />),
        ]),
    ];

    const handleMenuClick = (e: { key: string }) => {
        if (e.key.startsWith('/')) {
            setManualOpenKeys(null);
            navigate(e.key);
        }
    };

    const handleLogout = async () => {
        await signOut();
        navigate('/login');
    };

    const userMenuItems: MenuProps['items'] = [
        {
            key: 'change-password',
            icon: <LockOutlined />,
            label: t('admin.userMenu.changePassword', 'Đổi mật khẩu'),
            onClick: () => navigate('/profile'),
        },
        {
            type: 'divider',
        },
        {
            key: 'logout',
            icon: <LogoutOutlined />,
            label: t('admin.userMenu.logout', 'Đăng xuất'),
            onClick: handleLogout,
            danger: true,
        },
    ];

    const selectedKey = location.pathname.startsWith('/admin/users')
        ? '/admin/users'
        : location.pathname.startsWith('/admin/rentals')
            ? '/admin/rentals'
            : location.pathname.startsWith('/admin/blogs')
                ? '/admin/blogs'
                : location.pathname.startsWith('/admin/wallets')
                    ? '/admin/wallets'
                    : location.pathname.startsWith('/admin/locations')
                        ? '/admin/locations'
                        : location.pathname.startsWith('/admin/amenities')
                            ? '/admin/amenities'
                            : location.pathname.startsWith('/admin/vip')
                                ? '/admin/vip'
                                : location.pathname.startsWith('/admin/settings')
                                    ? '/admin/settings'
                                    : location.pathname.startsWith('/admin/home-config')
                                        ? '/admin/home-config'
                                        : '/admin';

    const autoOpenKeys = selectedKey.startsWith('/admin/locations') || selectedKey.startsWith('/admin/amenities') || selectedKey.startsWith('/admin/settings')
        || selectedKey.startsWith('/admin/vip') || selectedKey.startsWith('/admin/home-config')
        ? ['settings-group']
        : [];
    const openKeys = manualOpenKeys ?? autoOpenKeys;

    const currentLanguage = i18n.resolvedLanguage === 'en' ? 'en' : 'vi';
    const nextLanguage = currentLanguage === 'vi' ? 'en' : 'vi';

    const toggleLanguage = async () => {
        await i18n.changeLanguage(nextLanguage);
    };

    const closeOnPhone = () => {
        if (isPhone) setCollapsed(true);
    };

    const siderWidth = 220;
    const collapsedWidth = isPhone ? 0 : 64;
    const contentOffset = isPhone ? 0 : collapsed ? collapsedWidth : siderWidth;
    const isDashboard = location.pathname === '/admin' || location.pathname === '/admin/';

    return (
        <Layout className="min-h-screen !bg-[#F8FAFC]">
            <style>{`
                .admin-modern-sidebar.ant-menu {
                    background: transparent !important;
                    border-inline-end: none !important;
                    padding: 8px 8px !important;
                }
                .admin-modern-sidebar .ant-menu-item,
                .admin-modern-sidebar .ant-menu-submenu-title {
                    height: 42px !important;
                    line-height: 42px !important;
                    border-radius: 12px !important;
                    margin: 3px 0 !important;
                    width: 100% !important;
                    color: #475569 !important;
                    font-weight: 500 !important;
                    font-size: 13.5px !important;
                    transition: all 0.15s ease !important;
                    display: flex !important;
                    align-items: center !important;
                }
                .admin-modern-sidebar .ant-menu-item:hover,
                .admin-modern-sidebar .ant-menu-submenu-title:hover {
                    background-color: #F8FAFC !important;
                    color: #0F172A !important;
                }
                .admin-modern-sidebar .ant-menu-item-selected {
                    background-color: #EBF2FF !important;
                    color: #1F3D99 !important;
                    font-weight: 600 !important;
                }
                .admin-modern-sidebar .ant-menu-item-selected .anticon {
                    color: #1F3D99 !important;
                }
                .admin-modern-sidebar .ant-menu-item .anticon,
                .admin-modern-sidebar .ant-menu-submenu-title .anticon {
                    font-size: 16px !important;
                    color: #64748B !important;
                    transition: color 0.15s ease !important;
                }
                .admin-modern-sidebar .ant-menu-item-selected .ant-menu-title-content {
                    color: #1F3D99 !important;
                }
                .admin-modern-sidebar .ant-menu-submenu-arrow {
                    color: #94A3B8 !important;
                    font-size: 10px !important;
                }
                .admin-modern-sidebar .ant-menu-sub {
                    background: transparent !important;
                    padding-left: 6px !important;
                }
            `}</style>

            <Sider
                trigger={null}
                collapsible
                collapsed={collapsed}
                width={siderWidth}
                collapsedWidth={collapsedWidth}
                breakpoint="md"
                onBreakpoint={(broken) => {
                    setIsPhone(broken);
                    setCollapsed(broken);
                }}
                theme="light"
                className="!fixed inset-y-0 left-0 z-30 h-screen overflow-auto border-r border-slate-100 !bg-white"
            >
                <Link
                    to="/admin"
                    className="flex h-14 shrink-0 items-center overflow-hidden border-b border-slate-100 px-4 transition-colors no-underline"
                >
                    {!collapsed ? (
                        <div className="flex items-center gap-2 min-w-0">
                            <img
                                src="/rentmate-logo-full.png"
                                alt="RentMate"
                                className="h-7 w-auto object-contain shrink-0"
                            />
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-blue-50 text-primary border border-blue-100 shrink-0 uppercase tracking-wider">
                                Admin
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

                <Menu
                    theme="light"
                    mode="inline"
                    className="admin-modern-sidebar"
                    selectedKeys={[selectedKey]}
                    openKeys={openKeys}
                    items={menuItems}
                    onOpenChange={(keys) => setManualOpenKeys(keys as string[])}
                    onClick={(e) => {
                        handleMenuClick(e);
                        if (e.key.startsWith('/')) closeOnPhone();
                    }}
                />
            </Sider>

            {isPhone && !collapsed && (
                <div
                    className="fixed inset-0 z-20 bg-black/40"
                    onClick={() => setCollapsed(true)}
                    aria-hidden="true"
                />
            )}

            <Layout
                className="!bg-[#F8FAFC] transition-[margin] duration-200"
                style={{ marginLeft: contentOffset }}
            >
                <Header className="sticky top-0 z-10 flex !h-14 items-center justify-between border-b border-slate-100 !bg-white/95 !backdrop-blur-sm !px-4 md:!px-6 !leading-none">
                    <Button
                        type="text"
                        icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
                        onClick={() => setCollapsed(!collapsed)}
                        aria-label={collapsed ? 'Open menu' : 'Collapse menu'}
                        className="text-slate-600 hover:text-slate-900"
                    />

                    <div className="flex items-center gap-3">
                        <Button
                            type="text"
                            icon={<GlobalOutlined />}
                            onClick={() => void toggleLanguage()}
                            title={t('admin.language.toggleTitle')}
                            className="text-xs font-semibold text-slate-600"
                        >
                            {currentLanguage.toUpperCase()} / {nextLanguage.toUpperCase()}
                        </Button>

                        <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
                            <button
                                type="button"
                                className="flex h-8 items-center gap-2 rounded-xl px-2 text-sm text-slate-700 transition-colors hover:bg-slate-100 cursor-pointer border-0 bg-transparent"
                            >
                                <Avatar
                                    size={26}
                                    src={user?.avatarUrl}
                                    icon={!user?.avatarUrl && <UserOutlined />}
                                    className="!bg-blue-100 !text-primary font-semibold"
                                />
                                <span className="hidden max-w-[180px] truncate font-medium sm:inline text-xs">
                                    {user?.fullName || user?.email || t('admin.defaultUser', 'Admin')}
                                </span>
                            </button>
                        </Dropdown>
                    </div>
                </Header>

                <Content className="p-4 sm:p-6 lg:p-7 min-h-[calc(100vh-3.5rem)] bg-[#F8FAFC]">
                    <Outlet />
                </Content>
            </Layout>
        </Layout>
    );
}
