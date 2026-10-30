import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import NavbarModerator from './NavbarModerator';
import SidebarModerator from './SidebarModerator';
import { ModeratorFeedbackProvider } from '@/app/features/moderator/shared/ModeratorFeedbackProvider';

const SIDEBAR_WIDTH = 240;
const SIDEBAR_COLLAPSED = 64;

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

export default function LayoutModerator() {
    const [open, setOpen] = useState(true);
    const isDesktop = useDesktop();
    const leftOffset = isDesktop ? (open ? SIDEBAR_WIDTH : SIDEBAR_COLLAPSED) : 0;

    return (
        <ModeratorFeedbackProvider>
            <div className="min-h-screen bg-[#F8FAFC]">
                <NavbarModerator
                    onToggleDrawer={() => setOpen((prev) => !prev)}
                    isSidebarOpen={open}
                    sidebarWidth={SIDEBAR_WIDTH}
                    collapsedWidth={SIDEBAR_COLLAPSED}
                />

                <SidebarModerator
                    open={open}
                    onToggle={() => setOpen((prev) => !prev)}
                    sidebarWidth={SIDEBAR_WIDTH}
                    collapsedWidth={SIDEBAR_COLLAPSED}
                />

                <main
                    className="min-h-screen px-4 pb-12 pt-[4.75rem] sm:px-7"
                    style={{
                        marginLeft: leftOffset,
                        transition: 'margin-left 220ms ease',
                    }}
                >
                    <div className="mx-auto w-full max-w-[100rem]">
                        <Outlet />
                    </div>
                </main>
            </div>
        </ModeratorFeedbackProvider>
    );
}
