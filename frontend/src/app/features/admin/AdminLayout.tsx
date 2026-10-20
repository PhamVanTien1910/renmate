import { useState } from 'react';
import { Outlet, useNavigate, useLocation, Link } from 'react-router-dom';
import { Layout, Menu, Avatar, Dropdown, Button } from 'antd';
import type { MenuProps } from 'antd';
import {
    DashboardOutlined,
    GlobalOutlined,
    UserOutlined,
    HomeOutlined,
    EnvironmentOutlined,
    AppstoreOutlined,
    WalletOutlined,
    DollarCircleOutlined,
    TeamOutlined,
    MenuFoldOutlined,
    MenuUnfoldOutlined,
    LogoutOutlined,
    SettingOutlined,
    LockOutlined,
    BookOutlined,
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
        getItem(t('admin.menu.dashboard'), '/admin', <DashboardOutlined />),
        getItem(t('admin.menu.users'), '/admin/users', <UserOutlined />),
        getItem(t('admin.menu.rentals'), '/admin/rentals', <HomeOutlined />),
        getItem(t('admin.menu.blogs'), '/admin/blogs', <BookOutlined />),
        getItem(t('admin.menu.wallets'), '/admin/wallets', <WalletOutlined />),
        getItem(t('admin.menu.reportsGroup'), 'reports-group', <DollarCircleOutlined />, [
            getItem(t('admin.menu.finance'), '/admin/finance', <DollarCircleOutlined />),
            getItem(t('admin.menu.moderatorKpis'), '/admin/moderators', <TeamOutlined />),
        ]),
        getItem(t('admin.menu.settingsGroup'), 'settings-group', <SettingOutlined />, [
            getItem(t('admin.menu.locations'), '/admin/locations', <EnvironmentOutlined />),
            getItem(t('admin.menu.amenities'), '/admin/amenities', <AppstoreOutlined />),
            getItem(t('admin.menu.vipPackages'), '/admin/vip', <SettingOutlined />),
            getItem(t('admin.menu.systemSettings'), '/admin/settings', <SettingOutlined />),
            getItem(t('admin.menu.homeConfig'), '/admin/home-config', <HomeOutlined />),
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
            label: t('admin.userMenu.changePassword'),
            onClick: () => navigate('/profile'),
        },
        {
            type: 'divider',
        },
        {
            key: 'logout',
            icon: <LogoutOutlined />,
            label: t('admin.userMenu.logout'),
            onClick: handleLogout,
            danger: true,
        },
    ];

    const selectedKey = location.pathname.startsWith('/admin/users')
        ? '/admin/users'
        : location.pathname.startsWith('/admin/finance')
            ? '/admin/finance'
            : location.pathname.startsWith('/admin/moderators')
                ? '/admin/moderators'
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
    const autoOpenKeys = selectedKey.startsWith('/admin/finance') || selectedKey.startsWith('/admin/moderators')
        ? ['reports-group']
        : selectedKey.startsWith('/admin/locations') || selectedKey.startsWith('/admin/amenities') || selectedKey.startsWith('/admin/settings')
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

    const siderWidth = 224;
    const collapsedWidth = isPhone ? 0 : 64;
    const contentOffset = isPhone ? 0 : collapsed ? collapsedWidth : siderWidth;

    return (
        <Layout className="min-h-screen !bg-background">
            <Sider data-ui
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
                className="!fixed inset-y-0 left-0 z-30 h-screen overflow-auto border-r border-border !bg-card"
            >
                <Link
                    to="/admin"
                    className="flex h-14 shrink-0 items-center overflow-hidden border-b border-border px-4 transition-colors no-underline"
                >
                    {!collapsed ? (
                        <div className="flex items-center gap-2 min-w-0">
                            <img
                                src="/rentmate-logo-full.png"
                                alt="RentMate"
                                className="h-8 w-auto object-contain shrink-0"
                            />
                            <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-muted text-muted-foreground shrink-0">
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
                    className="!border-e-0 py-2.5 text-sm [&_.anticon]:!text-base [&_.anticon]:text-muted-foreground"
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
                className="!bg-background transition-[margin] duration-200"
                style={{ marginLeft: contentOffset }}
            >
                <Header data-ui className="sticky top-0 z-10 flex !h-14 items-center justify-between border-b border-border !bg-card !px-4 !leading-none">
                    <Button
                        type="text"
                        icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
                        onClick={() => setCollapsed(!collapsed)}
                        aria-label={collapsed ? 'Open menu' : 'Collapse menu'}
                    />
                    <div className="flex items-center gap-2.5">
                        <Button
                            type="text"
                            icon={<GlobalOutlined />}
                            onClick={() => void toggleLanguage()}
                            title={t('admin.language.toggleTitle')}
                        >
                            {currentLanguage.toUpperCase()} / {nextLanguage.toUpperCase()}
                        </Button>
                        <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
                            <button
                                type="button"
                                className="flex h-8 items-center gap-2 rounded-md px-1.5 text-sm text-foreground transition-colors hover:bg-muted"
                            >
                                <Avatar
                                    size={24}
                                    src={user?.avatarUrl}
                                    icon={!user?.avatarUrl && <UserOutlined />}
                                    className="!bg-muted !text-muted-foreground"
                                />
                                <span className="hidden max-w-[180px] truncate font-medium sm:inline">
                                    {user?.fullName || user?.email || t('admin.defaultUser')}
                                </span>
                            </button>
                        </Dropdown>
                    </div>
                </Header>
                <Content className="m-4 min-h-[280px] rounded-lg border border-border bg-card p-4 md:m-6.5 md:p-6.5">
                    <Outlet />
                </Content>
            </Layout>
        </Layout>
    );
}
