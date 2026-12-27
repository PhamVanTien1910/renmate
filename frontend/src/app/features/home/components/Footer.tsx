import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Logo } from '@/app/components/Logo';
import { Phone, Mail, MapPin, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/app/context/useAuth';

export function Footer() {
    const { t } = useTranslation();
    const { user } = useAuth();
    const isLandlord = user?.role === 'LANDLORD';

    const linkClass = 'text-[13px] text-muted-foreground hover:text-foreground transition-colors no-underline block py-1';

    return (
        <footer data-ui className="bg-card border-t border-border text-foreground mt-14">
            <div className="max-w-7xl mx-auto px-4 sm:px-6.5 py-12">
                {/* Main Content Grid: Brand Statement & Structured Links */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10">
                    {/* Brand Column (5 cols) */}
                    <div className="lg:col-span-5">
                        <Link to="/home" className="no-underline inline-block mb-3" aria-label={t('pub.footer.homeAria')}>
                            <Logo size="md" />
                        </Link>
                        <p className="text-sm text-muted-foreground leading-relaxed max-w-sm mb-4">
                            {t('pub.footer.brandDesc')}
                        </p>

                        <div className="space-y-2 pt-1 text-[13px] text-muted-foreground">
                            <div className="flex items-center gap-2">
                                <ShieldCheck className="w-4 h-4 text-primary shrink-0" aria-hidden />
                                <span>{t('pub.footer.verifiedAddress')}</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <MapPin className="w-4 h-4 text-muted-foreground shrink-0" aria-hidden />
                                <span>{t('pub.footer.cities')}</span>
                            </div>
                        </div>
                    </div>

                    {/* Links Columns (7 cols) */}
                    <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8">
                        {/* Column 1: Dịch vụ */}
                        <div>
                            <h3 className="text-sm font-semibold text-foreground mb-3">
                                {t('pub.footer.services')}
                            </h3>
                            <ul className="list-none p-0 m-0 space-y-0.5">
                                <li>
                                    <Link to="/rooms" className={linkClass}>
                                        {t('pub.footer.findRoom')}
                                    </Link>
                                </li>
                                <li>
                                    <Link to="/search" className={linkClass}>
                                        {t('search.advancedSearch')}
                                    </Link>
                                </li>
                                {!isLandlord && (
                                    <li>
                                        <Link to="/roommate" className={linkClass}>
                                            {t('pub.footer.aiMatch')}
                                        </Link>
                                    </li>
                                )}
                                <li>
                                    <Link to="/vip-plans" className={linkClass}>
                                        {t('pub.footer.vipLandlord')}
                                    </Link>
                                </li>
                            </ul>
                        </div>

                        {/* Column 2: Cẩm nang & Hướng dẫn */}
                        <div>
                            <h3 className="text-sm font-semibold text-foreground mb-3">
                                {t('pub.footer.guidesAndPolicies')}
                            </h3>
                            <ul className="list-none p-0 m-0 space-y-0.5">
                                <li>
                                    <Link to="/blog" className={linkClass}>
                                        {t('pub.footer.rentalTips')}
                                    </Link>
                                </li>
                                {!isLandlord && (
                                    <li>
                                        <Link to="/blog" className={linkClass}>
                                            {t('pub.footer.roommateTips')}
                                        </Link>
                                    </li>
                                )}
                                <li>
                                    <Link to="/blog" className={linkClass}>
                                        {t('pub.footer.communityRules')}
                                    </Link>
                                </li>
                                <li>
                                    <Link to="/blog" className={linkClass}>
                                        {t('footer.privacy')}
                                    </Link>
                                </li>
                            </ul>
                        </div>

                        {/* Column 3: Liên hệ & Hỗ trợ */}
                        <div>
                            <h3 className="text-sm font-semibold text-foreground mb-3">
                                {t('footer.support')}
                            </h3>
                            <ul className="list-none p-0 m-0 space-y-2 text-[13px] text-muted-foreground">
                                <li>
                                    <a
                                        href="tel:+84917892474"
                                        className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors no-underline"
                                    >
                                        <Phone className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden />
                                        <span>+84 355520704</span>
                                    </a>
                                    <div className="text-[11px] text-muted-foreground/80 pl-5.5 mt-0.5">
                                        {t('pub.footer.supportHours')}
                                    </div>
                                </li>
                                <li>
                                    <a
                                        href="mailto:support@rentmate.vn"
                                        className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors no-underline"
                                    >
                                        <Mail className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden />
                                        <span>support@rentmate.vn</span>
                                    </a>
                                    <div className="text-[11px] text-muted-foreground/80 pl-5.5 mt-0.5">
                                        {t('pub.footer.responseTime')}
                                    </div>
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>

                {/* Bottom Bar: Copyright, System Statement & Legal links */}
                <div data-ui className="pt-8 mt-10 border-t border-border flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs text-muted-foreground">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="font-medium text-foreground">© {new Date().getFullYear()} RentMate.</span>
                        <span>{t('pub.footer.allRightsReserved')}</span>
                        <span className="hidden sm:inline text-muted-foreground/60">·</span>
                        <span>{t('pub.footer.noBrokerNote')}</span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 text-xs">
                        <Link to="/blog" className="text-muted-foreground hover:text-foreground transition-colors no-underline">
                            {t('pub.footer.termsShort')}
                        </Link>
                        <span>·</span>
                        <Link to="/blog" className="text-muted-foreground hover:text-foreground transition-colors no-underline">
                            {t('pub.footer.privacyShort')}
                        </Link>
                        <span>·</span>
                        <span>{t('pub.footer.country')}</span>
                    </div>
                </div>
            </div>
        </footer>
    );
}
