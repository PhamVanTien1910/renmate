import { useState } from 'react';
import { HomeOutlined, SendOutlined, ArrowUpOutlined, FacebookOutlined, InstagramOutlined, YoutubeOutlined, GithubOutlined, PhoneOutlined, MailOutlined } from '@ant-design/icons';
import { Input, Button, message } from 'antd';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export function Footer() {
    const { t } = useTranslation();
    const [newsletterEmail, setNewsletterEmail] = useState('');

    /** Helper to guarantee no raw i18n key strings ever appear */
    const getT = (key: string, fallback: string) => {
        const res = t(key);
        if (!res || res === key || res.includes('.')) return fallback;
        return res;
    };

    const handleSubscribe = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newsletterEmail || !newsletterEmail.includes('@')) {
            message.warning(getT('footer.invalidEmail', 'Vui lòng nhập email hợp lệ!'));
            return;
        }
        message.success(getT('footer.subscribeSuccess', 'Đăng ký nhận tin thành công! Cảm ơn bạn.'));
        setNewsletterEmail('');
    };

    const scrollToTop = () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    return (
        <footer className="bg-[#070D1F] text-slate-300 text-sm mt-12 sm:mt-16 border-t border-slate-800/80">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-6 sm:pt-10 sm:pb-8">
                {/* Top 4-Column Compact Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 mb-6">
                    {/* Column 1: Về RentMate */}
                    <div>
                        <h4 className="text-white font-heading font-bold text-base mb-3 tracking-wide">
                            {getT('footer.aboutUs', 'Về RentMate')}
                        </h4>
                        <ul className="space-y-1.5 list-none p-0 m-0 text-slate-400 text-sm">
                            <li><Link to="/about" className="hover:text-white transition-colors no-underline">{getT('footer.intro', 'Giới thiệu')}</Link></li>
                            <li><Link to="/rooms" className="hover:text-white transition-colors no-underline">{getT('footer.allRooms', 'Khám phá phòng')}</Link></li>
                            <li><Link to="/careers" className="hover:text-white transition-colors no-underline">{getT('footer.careers', 'Tuyển dụng')}</Link></li>
                        </ul>
                    </div>

                    {/* Column 2: Dịch vụ */}
                    <div>
                        <h4 className="text-white font-heading font-bold text-base mb-3 tracking-wide">
                            {getT('footer.services', 'Dịch vụ')}
                        </h4>
                        <ul className="space-y-1.5 list-none p-0 m-0 text-slate-400 text-sm">
                            <li><Link to="/rooms" className="hover:text-white transition-colors no-underline">{getT('footer.findRoom', 'Tìm phòng trọ')}</Link></li>
                            <li><Link to="/roommate" className="hover:text-white transition-colors no-underline">{getT('footer.aiMatch', 'Ở ghép AI')}</Link></li>
                            <li><Link to="/help" className="hover:text-white transition-colors no-underline">{getT('footer.support', 'Hỗ trợ 24/7')}</Link></li>
                        </ul>
                    </div>

                    {/* Column 3: Liên hệ */}
                    <div>
                        <h4 className="text-white font-heading font-bold text-base mb-3 tracking-wide">
                            {getT('footer.contact', 'Liên hệ')}
                        </h4>
                        <ul className="space-y-1.5 list-none p-0 m-0 text-slate-400 text-sm">
                            <li><Link to="/home" className="hover:text-white transition-colors no-underline">{getT('footer.home', 'Trang chủ')}</Link></li>
                            <li><Link to="/terms" className="hover:text-white transition-colors no-underline">{getT('footer.terms', 'Điều khoản')}</Link></li>
                            <li><Link to="/privacy" className="hover:text-white transition-colors no-underline">{getT('footer.privacy', 'Chính sách bảo mật')}</Link></li>
                        </ul>
                    </div>

                    {/* Column 4: Newsletter & Contact details */}
                    <div>
                        <h4 className="text-white font-heading font-bold text-base mb-3 tracking-wide">
                            Newsletter
                        </h4>
                        <form onSubmit={handleSubscribe} className="flex items-center gap-2 mb-3">
                            <Input
                                placeholder={getT('footer.emailPlaceholder', 'Email Address')}
                                value={newsletterEmail}
                                onChange={(e) => setNewsletterEmail(e.target.value)}
                                className="bg-white text-slate-900 border-0 rounded-lg h-9 text-xs sm:text-sm px-3 placeholder:text-slate-400 focus:ring-2 focus:ring-[#7A5197]"
                            />
                            <Button
                                type="primary"
                                htmlType="submit"
                                size="middle"
                                icon={<SendOutlined />}
                                className="rounded-lg font-bold bg-[#F2994A] hover:!bg-[#e0883b] text-white border-0 h-9 px-3.5 shrink-0 shadow-sm"
                            >
                                Subscribe
                            </Button>
                        </form>

                        {/* Social Icons Row with Matching Uniform Styling */}
                        <div className="flex items-center gap-2 mb-3">
                            <a
                                href="#facebook"
                                aria-label="Facebook"
                                className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-[#7A5197] text-slate-300 hover:text-white flex items-center justify-center transition-all duration-200 shadow-xs"
                            >
                                <FacebookOutlined className="text-sm" />
                            </a>
                            <a
                                href="#youtube"
                                aria-label="YouTube"
                                className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-[#7A5197] text-slate-300 hover:text-white flex items-center justify-center transition-all duration-200 shadow-xs"
                            >
                                <YoutubeOutlined className="text-sm" />
                            </a>
                            <a
                                href="#instagram"
                                aria-label="Instagram"
                                className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-[#7A5197] text-slate-300 hover:text-white flex items-center justify-center transition-all duration-200 shadow-xs"
                            >
                                <InstagramOutlined className="text-sm" />
                            </a>
                            <a
                                href="https://github.com/phamvantien1910"
                                target="_blank"
                                rel="noreferrer"
                                aria-label="GitHub"
                                className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-[#7A5197] text-slate-300 hover:text-white flex items-center justify-center transition-all duration-200 shadow-xs"
                            >
                                <GithubOutlined className="text-sm" />
                            </a>
                        </div>

                        {/* Contact details */}
                        <div className="text-xs text-slate-400 space-y-1">
                            <div className="flex items-center gap-1.5">
                                <PhoneOutlined className="text-amber-400" />
                                <span>Hotline: +84 917 892 474</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <MailOutlined className="text-amber-400" />
                                <span>Email: support@rentmate.vn</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Thin Middle Divider */}
                <div className="border-t border-slate-800/80 my-5" />

                {/* Bottom Bar */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
                    {/* Brand Logo & Name */}
                    <Link to="/home" className="inline-flex items-center gap-2 no-underline group">
                        <div className="w-7 h-7 bg-linear-to-br from-[#7A5197] to-[#5B3777] rounded-lg flex items-center justify-center shadow-xs">
                            <HomeOutlined className="text-white text-sm" />
                        </div>
                        <span className="font-heading font-extrabold text-lg text-white tracking-tight">RentMate</span>
                    </Link>

                    {/* Copyright & Credit */}
                    <div className="text-center sm:text-left">
                        © {new Date().getFullYear()} rentmate.vn. Tất cả quyền được bảo lưu. <span className="hidden sm:inline">|</span> <span className="text-slate-300 font-medium">Made with ❤️ by phamvantien1910</span>
                    </div>

                    {/* Scroll to top button */}
                    <button
                        type="button"
                        onClick={scrollToTop}
                        aria-label="Back to top"
                        className="w-8 h-8 rounded-lg bg-[#7A5197] hover:bg-[#633E7D] text-white flex items-center justify-center transition-transform hover:scale-105 active:scale-95 shadow-md cursor-pointer"
                    >
                        <ArrowUpOutlined className="text-xs" />
                    </button>
                </div>
            </div>
        </footer>
    );
}
