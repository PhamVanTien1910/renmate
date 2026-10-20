import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Logo } from '@/app/components/Logo';

export function Footer() {
    const { t } = useTranslation();

    /** Helper to guarantee no raw i18n key strings ever appear */
    const getT = (key: string, fallback: string) => {
        const res = t(key);
        if (!res || res === key || res.includes('.')) return fallback;
        return res;
    };

    const linkClass = 'text-muted-foreground hover:text-foreground transition-colors no-underline';

    return (
        <footer data-ui className="bg-card border-t border-border text-sm mt-10.5">
            <div className="max-w-7xl mx-auto px-4 sm:px-6.5 py-10.5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6.5 mb-6.5">
                    <div>
                        <Link to="/home" className="no-underline inline-block mb-1">
                            <Logo size="md" />
                        </Link>
                        <p className="text-sm text-muted-foreground mt-1.5 mb-0 max-w-xs">
                            {getT('home.whyRentMateSubtitle', 'Nền tảng cho thuê phòng trọ và ở ghép an toàn, tiện lợi.')}
                        </p>
                    </div>

                    <div>
                        <h4 className="text-sm! font-semibold text-foreground mb-2.5">
                            {getT('footer.services', 'Dịch vụ')}
                        </h4>
                        <ul className="space-y-1.5 list-none p-0 m-0">
                            <li><Link to="/rooms" className={linkClass}>{getT('footer.findRoom', 'Tìm phòng trọ')}</Link></li>
                            <li><Link to="/roommate" className={linkClass}>{getT('footer.aiMatch', 'Ở ghép AI')}</Link></li>
                            <li><Link to="/blog" className={linkClass}>Blog</Link></li>
                        </ul>
                    </div>

                    <div>
                        <h4 className="text-sm! font-semibold text-foreground mb-2.5">
                            {getT('footer.contact', 'Liên hệ')}
                        </h4>
                        <ul className="space-y-1.5 list-none p-0 m-0 text-muted-foreground">
                            <li>
                                <a href="tel:+84917892474" className={linkClass}>+84 917 892 474</a>
                            </li>
                            <li>
                                <a href="mailto:support@rentmate.vn" className={linkClass}>support@rentmate.vn</a>
                            </li>
                        </ul>
                    </div>
                </div>

                <p data-ui className="pt-4 border-t border-border text-sm text-muted-foreground mb-0">
                    © {new Date().getFullYear()} rentmate.vn. Tất cả quyền được bảo lưu.
                </p>
            </div>
        </footer>
    );
}
