import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/app/context/useAuth';

interface ProtectedRouteProps {
    children: React.ReactNode;
    requiredRole?: string | string[];
    // When true, user must be logged in with `isVip === true`. Others redirect to /vip-plans.
    requireVip?: boolean;
}

// Auth/role guard. Redirects in useEffect because <Navigate> during render breaks the data router.
export function ProtectedRoute({ children, requiredRole, requireVip }: ProtectedRouteProps) {
    const { t } = useTranslation();
    const { user, isLoading } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const userRole = (user as { role?: string } | null)?.role;

    const needsLogin = !isLoading && !user;
    const needsRoleRedirect = !isLoading && !!user && !!requiredRole && (() => {
        const roles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
        return !userRole || !roles.includes(userRole);
    })();
    const needsVipRedirect =
        !isLoading && !!user && requireVip === true && user.isVip !== true;

    useEffect(() => {
        if (needsLogin) {
            navigate('/login', { state: { from: location }, replace: true });
        } else if (needsRoleRedirect) {
            navigate('/home', { replace: true });
        } else if (needsVipRedirect) {
            navigate('/vip-plans', { state: { from: location }, replace: true });
        }
    }, [needsLogin, needsRoleRedirect, needsVipRedirect, navigate, location]);

    // While auth is loading, or while the redirect effect hasn't fired yet,
    // show a neutral loading screen so there's no content flash.
    if (isLoading || needsLogin || needsRoleRedirect || needsVipRedirect) {
        return (
            <div className="min-h-dvh flex items-center justify-center bg-background">
                <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
            </div>
        );
    }

    return <>{children}</>;
}
