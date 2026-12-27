import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Menu } from 'antd';
import type { MenuProps } from 'antd';
import {
    HomeOutlined,
    ApartmentOutlined,
    AppstoreOutlined,
    FlagOutlined,
    SafetyCertificateOutlined,
    MenuFoldOutlined,
    MenuUnfoldOutlined,
} from '@ant-design/icons';
import { useAuth } from '@/app/context/useAuth';

type SidebarProps = {
    open: boolean;
    onToggle: () => void;
    sidebarWidth?: number;
    collapsedWidth?: number;
};

const defaultSidebarWidth = 240;
const defaultCollapsedWidth = 64;

export default function SidebarModerator({
    open,
    onToggle,
    sidebarWidth = defaultSidebarWidth,
    collapsedWidth = defaultCollapsedWidth,
}: SidebarProps) {
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useAuth();
    const { t } = useTranslation();

    const selectedKey = location.pathname.startsWith('/moderator/rentals')
        ? '/moderator/rentals'
        : location.pathname.startsWith('/moderator/room-posts')
        ? '/moderator/room-posts'
        : location.pathname.startsWith('/moderator/reports')
        ? '/moderator/reports'
        : '/moderator';

    const menuItems: Required<MenuProps>['items'] = [
        {
            key: '/moderator',
            icon: <HomeOutlined />,
            label: t('mod.layout.nav.overview'),
        },
        {
            key: '/moderator/rentals',
            icon: <ApartmentOutlined />,
            label: t('mod.layout.nav.rentals'),
        },
        {
            key: '/moderator/room-posts',
            icon: <AppstoreOutlined />,
            label: t('mod.layout.nav.roomPosts'),
        },
        {
            key: '/moderator/reports',
            icon: <FlagOutlined />,
            label: t('mod.layout.nav.reports'),
        },
    ];

    if (user?.role === 'ADMIN') {
        menuItems.push({
            key: '/admin',
            icon: <SafetyCertificateOutlined />,
            label: t('mod.layout.adminPortal'),
        });
    }

    return (
        <aside
            data-ui
            className="fixed inset-y-0 left-0 z-50 flex flex-col overflow-hidden border-r border-slate-100 bg-white"
            style={{
                width: open ? sidebarWidth : collapsedWidth,
                transition: 'width 220ms ease',
            }}
        >
            <style>{`
                .moderator-modern-sidebar.ant-menu {
                    background: transparent !important;
                    border-inline-end: none !important;
                    padding: 8px 8px !important;
                }
                .moderator-modern-sidebar .ant-menu-item {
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
                .moderator-modern-sidebar .ant-menu-item:hover {
                    background-color: #F8FAFC !important;
                    color: #0F172A !important;
                }
                .moderator-modern-sidebar .ant-menu-item-selected {
                    background-color: #EBF2FF !important;
                    color: #1F3D99 !important;
                    font-weight: 600 !important;
                }
                .moderator-modern-sidebar .ant-menu-item-selected .anticon {
                    color: #1F3D99 !important;
                }
                .moderator-modern-sidebar .ant-menu-item .anticon {
                    font-size: 16px !important;
                    color: #64748B !important;
                    transition: color 0.15s ease !important;
                }
                .moderator-modern-sidebar .ant-menu-item-selected .ant-menu-title-content {
                    color: #1F3D99 !important;
                }
            `}</style>

            {/* Header: Logo + Badge */}
            <Link
                to="/moderator"
                className="flex h-14 shrink-0 items-center overflow-hidden border-b border-slate-100 px-4 transition-colors no-underline"
            >
                {open ? (
                    <div className="flex items-center gap-2 min-w-0">
                        <img
                            src="/rentmate-logo-full.png"
                            alt="RentMate"
                            className="h-7 w-auto object-contain shrink-0"
                        />
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-blue-50 text-[#1F3D99] border border-blue-100 shrink-0 uppercase tracking-wider whitespace-nowrap">
                            {t('mod.layout.brandRole')}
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

            {/* Navigation Menu */}
            <nav className="flex min-h-0 flex-1 flex-col">
                <div className="flex-1 overflow-y-auto">
                    <Menu
                        theme="light"
                        mode="inline"
                        inlineCollapsed={!open}
                        className="moderator-modern-sidebar"
                        selectedKeys={[selectedKey]}
                        items={menuItems}
                        onClick={(e: { key: string }) => navigate(e.key)}
                    />
                </div>

                {/* Bottom Toggle Button */}
                <div className="border-t border-slate-100 p-2 mt-auto">
                    <button
                        type="button"
                        onClick={onToggle}
                        className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-sm text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
                        aria-label={open ? t('mod.layout.collapse') : t('mod.layout.expand')}
                    >
                        {open ? (
                            <MenuFoldOutlined className="text-base shrink-0" />
                        ) : (
                            <MenuUnfoldOutlined className="text-base mx-auto shrink-0" />
                        )}
                        {open && <span className="whitespace-nowrap text-xs font-medium">{t('mod.layout.collapse')}</span>}
                    </button>
                </div>
            </nav>
        </aside>
    );
}
