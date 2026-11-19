import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Dropdown } from 'antd';
import type { MenuProps } from 'antd';
import {
    User,
    Mail,
    Phone,
    Lock,
    Eye,
    EyeOff,
    Loader2,
    Sparkles,
    Check,
    Circle,
    ArrowRight,
    ChevronDown,
    Globe,
    Heart,
    MapPin,
    Search,
    ShieldCheck,
    Star,
} from 'lucide-react';
import { useAuth } from '@/app/context/useAuth';
import { useAppLanguage } from '@/app/context/useAppLanguage';
import { suggestPasswordRequest, registerRequest } from '@/lib/api';
import { Logo } from '@/app/components/Logo';

function passwordRequirements(pwd: string) {
    return {
        length: pwd.length >= 8,
        upper: /[A-Z]/.test(pwd),
        number: /[0-9]/.test(pwd),
        special: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(pwd),
    };
}

export function RegisterPage() {
    const navigate = useNavigate();
    const { t } = useTranslation();
    const { user, signInWithGoogle, isLoading } = useAuth();
    const { language, switchLanguage } = useAppLanguage();

    const [form, setForm] = useState({
        fullName: '',
        email: '',
        phone: '',
        password: '',
        confirmPassword: '',
        role: 'TENANT' as 'TENANT' | 'LANDLORD',
    });
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [loading, setLoading] = useState(false);
    const [suggestLoading, setSuggestLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [fieldErrors, setFieldErrors] = useState<string[]>([]);
    const [showProfileReminder, setShowProfileReminder] = useState(false);
    const pwdReqs = passwordRequirements(form.password);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const name = e.target.name;
        const value = e.target.value;
        setForm((f) => ({ ...f, [name]: value }));
        setError(null);
        setFieldErrors([]);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setFieldErrors([]);
        setLoading(true);

        try {
            await registerRequest({
                fullName: form.fullName.trim(),
                email: form.email.trim(),
                phone: form.phone.trim() || undefined,
                password: form.password,
                confirmPassword: form.confirmPassword,
                role: form.role,
            });
            setShowProfileReminder(true);
        } catch (err: unknown) {
            const e = err as Error & { errors?: unknown[] };
            setError(e.message || t('auth.registerError', 'Đăng ký thất bại'));
            if (Array.isArray(e.errors)) setFieldErrors(e.errors as string[]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!isLoading && user) {
            navigate('/home', { replace: true });
        }
    }, [user, isLoading, navigate]);

    const handleGoogleRegister = () => {
        setError(null);
        setFieldErrors([]);
        signInWithGoogle(form.role).catch((err) => {
            console.error('Google sign-up error:', err);
            setError(err instanceof Error ? err.message : t('auth.googleError', 'Đăng ký với Google thất bại. Vui lòng thử lại.'));
        });
    };

    const handleSuggestPassword = async () => {
        setSuggestLoading(true);
        setError(null);
        try {
            const { suggestedPassword } = await suggestPasswordRequest();
            setForm((f) => ({ ...f, password: suggestedPassword, confirmPassword: suggestedPassword }));
        } catch {
            setError(t('auth.suggestPasswordError', 'Không thể tạo mật khẩu gợi ý. Thử lại sau.'));
        } finally {
            setSuggestLoading(false);
        }
    };

    const goToLogin = (focusProfile: boolean) => {
        navigate('/login', {
            state: {
                registered: true,
                postLoginRedirect: focusProfile ? '/profile' : undefined,
            },
        });
    };

    const handleLanguageMenuClick = ({ key }: { key: string }) => {
        switchLanguage(key as 'vi' | 'en');
    };

    const languageMenuItems: MenuProps['items'] = [
        {
            key: 'vi',
            label: (
                <div className="flex items-center gap-2 py-1 px-1">
                    <span className="text-base">🇻🇳</span>
                    <span className={language === 'vi' ? 'font-semibold text-[#1F3D99]' : 'text-slate-700'}>
                        Tiếng Việt
                    </span>
                </div>
            ),
        },
        {
            key: 'en',
            label: (
                <div className="flex items-center gap-2 py-1 px-1">
                    <span className="text-base">🇬🇧</span>
                    <span className={language === 'en' ? 'font-semibold text-[#1F3D99]' : 'text-slate-700'}>
                        English
                    </span>
                </div>
            ),
        },
    ];

    const inputWrapClass =
        'flex items-center w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-sm transition-all focus-within:border-[#1F3D99] focus-within:shadow-[0_0_0_2px_rgba(31,61,153,0.12)] hover:border-[#1F3D99]';
    const textInputClass =
        'w-full bg-transparent border-none text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none';

    return (
        <div className="min-h-screen bg-[#F0F4FA] flex items-center justify-center p-3 sm:p-6 lg:p-8">
            <div className="w-full max-w-[1080px] bg-white rounded-3xl sm:rounded-[32px] shadow-2xl shadow-blue-950/10 overflow-hidden border border-slate-100 grid grid-cols-1 lg:grid-cols-12 min-h-[720px]">
                {/* Left Side: Brand & Showcase (System Blue themed) */}
                <div className="lg:col-span-7 bg-gradient-to-br from-[#F5F8FF] via-[#EEF4FE] to-[#E3EDFD] p-6 sm:p-10 lg:p-12 relative flex flex-col justify-between overflow-hidden">
                    {/* Background SVG Wave decoration */}
                    <svg
                        className="absolute inset-0 w-full h-full pointer-events-none select-none z-0"
                        viewBox="0 0 600 700"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        preserveAspectRatio="none"
                    >
                        {/* Outer ambient wave */}
                        <path
                            d="M-50 700 C 50 630, 130 460, 260 440 C 390 420, 480 500, 650 460 L 650 700 Z"
                            fill="url(#wave-gradient-1)"
                            opacity="0.8"
                        />
                        {/* Inner soft blue curve */}
                        <path
                            d="M-50 700 C 100 660, 180 520, 310 500 C 430 480, 500 560, 650 530 L 650 700 Z"
                            fill="url(#wave-gradient-2)"
                            opacity="0.85"
                        />
                        {/* Bottom-left accent wave */}
                        <path
                            d="M-40 700 C 30 570, 110 550, 190 630 C 230 670, 250 700, 300 700 Z"
                            fill="#DDE9FD"
                            opacity="0.6"
                        />
                        <defs>
                            <linearGradient id="wave-gradient-1" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stopColor="#D8E5FC" stopOpacity="0.85" />
                                <stop offset="100%" stopColor="#C2D8FA" stopOpacity="0.5" />
                            </linearGradient>
                            <linearGradient id="wave-gradient-2" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stopColor="#CBDDFD" stopOpacity="0.9" />
                                <stop offset="100%" stopColor="#B6CEFB" stopOpacity="0.7" />
                            </linearGradient>
                        </defs>
                    </svg>

                    {/* Ambient subtle dot matrices */}
                    <div className="absolute top-[38%] right-8 sm:right-14 grid grid-cols-5 gap-2 opacity-35 pointer-events-none select-none z-0">
                        {Array.from({ length: 25 }).map((_, i) => (
                            <span key={i} className="w-1 h-1 rounded-full bg-[#1F3D99]" />
                        ))}
                    </div>
                    <div className="absolute bottom-32 left-44 grid grid-cols-4 gap-2 opacity-25 pointer-events-none select-none hidden sm:grid z-0">
                        {Array.from({ length: 16 }).map((_, i) => (
                            <span key={i} className="w-1 h-1 rounded-full bg-[#1F3D99]" />
                        ))}
                    </div>

                    {/* Top Content: Logo, Tag, Hero Heading & Value Props */}
                    <div className="relative z-10">
                        {/* Logo */}
                        <div className="mb-4">
                            <Link to="/home" className="inline-flex items-center transition-opacity hover:opacity-90">
                                <Logo size="lg" />
                            </Link>
                        </div>

                        {/* Pill Tag */}
                        <div className="mb-3.5">
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-[#EBF0FF] text-[#1F3D99] border border-blue-200/60 shadow-xs">
                                {t('auth.easyRoomFinding', 'Tìm trọ dễ dàng hơn')}
                            </span>
                        </div>

                        {/* Headline */}
                        <h1 className="text-2xl sm:text-3xl lg:text-[34px] font-extrabold text-slate-900 tracking-tight leading-[1.22] mb-3">
                            {t('auth.registerHeroTitle1', 'Gia nhập cộng đồng')}{' '}
                            <br />
                            {t('auth.registerHeroTitle2', 'cùng')}{' '}
                            <span className="text-[#1F3D99]">RentMate</span>
                        </h1>

                        {/* Subtitle */}
                        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-[340px] mb-6">
                            {t('auth.registerHeroDesc', 'Đăng ký tài khoản để tìm kiếm phòng trọ ưng ý hoặc đăng tin cho thuê phòng nhanh chóng, an toàn và tiện lợi.')}
                        </p>

                        {/* 3 Value Proposition Bullets */}
                        <div className="space-y-3.5 max-w-xs">
                            {/* Feature 1 */}
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-xl bg-blue-100/90 flex items-center justify-center text-[#1F3D99] shrink-0 shadow-xs">
                                    <Search className="w-4 h-4 text-[#1F3D99]" />
                                </div>
                                <div>
                                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                                        {t('auth.featureSmartSearch', 'Tìm kiếm thông minh')}
                                    </h4>
                                    <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
                                        {t('auth.featureSmartSearchDesc', 'Lọc theo vị trí, giá, tiện ích dễ dàng')}
                                    </p>
                                </div>
                            </div>

                            {/* Feature 2 */}
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-xl bg-indigo-100/90 flex items-center justify-center text-[#1F3D99] shrink-0 shadow-xs">
                                    <ShieldCheck className="w-4 h-4 text-[#1F3D99]" />
                                </div>
                                <div>
                                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                                        {t('auth.featureTransparent', 'Thông tin minh bạch')}
                                    </h4>
                                    <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
                                        {t('auth.featureTransparentDesc', 'Hình ảnh, giá cả và đánh giá thực tế')}
                                    </p>
                                </div>
                            </div>

                            {/* Feature 3 */}
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-xl bg-rose-100/90 flex items-center justify-center text-rose-500 shrink-0 shadow-xs">
                                    <Heart className="w-4 h-4 fill-rose-500 text-rose-500" />
                                </div>
                                <div>
                                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                                        {t('auth.featureQuickConnect', 'Kết nối nhanh chóng')}
                                    </h4>
                                    <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
                                        {t('auth.featureQuickConnectDesc', 'Liên hệ trực tiếp với chủ trọ')}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Floating Card 1: Sample Rental Listing (Tilted chéo chéo ~ -6.5deg) */}
                    <div className="absolute top-[41%] sm:top-[43%] right-4 sm:right-8 lg:right-11 bg-white rounded-2xl p-2 sm:p-2.5 shadow-2xl border border-white/95 z-20 w-[170px] sm:w-[190px] rotate-[-6.5deg] hover:rotate-[-3.5deg] hover:scale-105 transition-all duration-300">
                        <div className="relative rounded-xl overflow-hidden aspect-[4/3] mb-1.5 bg-slate-100">
                            <img
                                src="/login-room-thumb.jpg"
                                alt={t('auth.sampleRoomTitle', 'Phòng trọ cao cấp')}
                                className="w-full h-full object-cover"
                            />
                            <div className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-white/90 backdrop-blur-xs flex items-center justify-center shadow-xs">
                                <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />
                            </div>
                        </div>
                        <div className="px-0.5">
                            <p className="text-xs font-bold text-slate-900 truncate">
                                {t('auth.sampleRoomTitle', 'Phòng trọ cao cấp')}
                            </p>
                            <div className="flex items-center gap-1 text-[11px] text-slate-500 mt-0.5">
                                <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                                <span className="truncate">{t('auth.sampleRoomCity', 'Đà Nẵng')}</span>
                            </div>
                            <p className="text-xs sm:text-sm font-bold text-[#1F3D99] mt-1">
                                {t('auth.sampleRoomPrice', '3.500.000đ/tháng')}
                            </p>
                        </div>
                    </div>

                    {/* Main Room Image anchored at bottom right */}
                    <div className="absolute bottom-0 right-0 w-[54%] sm:w-[56%] max-w-[345px] pointer-events-none z-10">
                        <div className="relative rounded-tl-3xl overflow-hidden shadow-2xl border-t-2 border-l-2 border-white/90">
                            <img
                                src="/login-room-hero.jpg"
                                alt="Phòng trọ RentMate"
                                className="w-full h-auto object-cover block"
                            />
                        </div>
                    </div>

                    {/* Floating Card 2: Rating & Verified Avatars */}
                    <div className="absolute bottom-6 left-6 sm:left-10 lg:left-12 bg-white/95 backdrop-blur-md rounded-2xl p-2.5 sm:p-3 shadow-xl border border-white/90 z-20 flex items-center gap-3 transition-all hover:-translate-y-1 duration-300">
                        <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200/60 flex items-center justify-center shrink-0">
                            <Star className="w-4 h-4 sm:w-5 sm:h-5 fill-amber-400 text-amber-400" />
                        </div>
                        <div>
                            <p className="text-xs font-bold text-slate-900 leading-tight">
                                {t('auth.ratingScore', 'Đánh giá 4.8/5')}
                            </p>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                                {t('auth.ratingSource', 'Từ người thuê thực tế')}
                            </p>
                            <img
                                src="/login-avatars.png"
                                alt="Tenants"
                                className="h-5 sm:h-5.5 w-auto object-contain mt-1"
                            />
                        </div>
                    </div>
                </div>

                {/* Right Side: Registration Form */}
                <div className="lg:col-span-5 bg-white p-6 sm:p-10 lg:p-12 flex flex-col justify-between relative overflow-y-auto">
                    {/* Top Language Switcher */}
                    <div className="flex justify-end mb-2">
                        <Dropdown
                            menu={{
                                items: languageMenuItems,
                                onClick: handleLanguageMenuClick,
                            }}
                            trigger={['click']}
                            placement="bottomRight"
                        >
                            <button
                                type="button"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors shadow-2xs cursor-pointer select-none"
                            >
                                <Globe className="w-3.5 h-3.5 text-slate-500" />
                                <span>{language === 'vi' ? 'Tiếng Việt' : 'English'}</span>
                                <ChevronDown className="w-3 h-3 text-slate-400" />
                            </button>
                        </Dropdown>
                    </div>

                    {/* Centered Register Content */}
                    <div className="my-auto w-full max-w-[360px] mx-auto py-2">
                        <div className="text-center mb-5">
                            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-1.5">
                                {t('auth.register', 'Đăng ký')}
                            </h2>
                            <p className="text-xs sm:text-sm text-slate-500">
                                {t('auth.registerSubtitle', 'Tạo tài khoản mới để bắt đầu khám phá RentMate')}
                            </p>
                        </div>

                        {error && (
                            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs">
                                <p className="font-semibold">{error}</p>
                                {fieldErrors.length > 0 && (
                                    <ul className="mt-1.5 list-disc list-inside space-y-0.5">
                                        {fieldErrors.map((e, i) => (
                                            <li key={i}>{e}</li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} autoComplete="off" className="space-y-3">
                            {/* Full Name */}
                            <div>
                                <label className="block text-xs font-semibold text-slate-800 mb-1">
                                    {t('auth.fullName', 'Họ và tên')}
                                </label>
                                <div className={inputWrapClass}>
                                    <User className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
                                    <input
                                        type="text"
                                        name="fullName"
                                        value={form.fullName}
                                        onChange={handleChange}
                                        placeholder="Nguyễn Văn A"
                                        className={textInputClass}
                                        required
                                        autoComplete="off"
                                    />
                                </div>
                            </div>

                            {/* Email */}
                            <div>
                                <label className="block text-xs font-semibold text-slate-800 mb-1">
                                    {t('auth.email', 'Email')}
                                </label>
                                <div className={inputWrapClass}>
                                    <Mail className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
                                    <input
                                        type="email"
                                        name="email"
                                        value={form.email}
                                        onChange={handleChange}
                                        placeholder="your.email@example.com"
                                        className={textInputClass}
                                        required
                                        autoComplete="off"
                                    />
                                </div>
                            </div>

                            {/* Phone */}
                            <div>
                                <label className="block text-xs font-semibold text-slate-800 mb-1">
                                    {t('auth.phone', 'Số điện thoại')}
                                </label>
                                <div className={inputWrapClass}>
                                    <Phone className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
                                    <input
                                        type="tel"
                                        name="phone"
                                        value={form.phone}
                                        onChange={handleChange}
                                        placeholder="0123456789"
                                        className={textInputClass}
                                        autoComplete="off"
                                    />
                                </div>
                            </div>

                            {/* Role selection */}
                            <div>
                                <label className="block text-xs font-semibold text-slate-800 mb-1">
                                    {t('auth.accountRole', 'Vai trò tài khoản')}
                                </label>
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setForm((f) => ({ ...f, role: 'TENANT' }))}
                                        className={`h-9 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer flex items-center justify-center ${
                                            form.role === 'TENANT'
                                                ? 'border-[#1F3D99] bg-[#EBF0FF] text-[#1F3D99] shadow-xs'
                                                : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                                        }`}
                                    >
                                        <span>{t('auth.roleTenant', 'Người thuê')}</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setForm((f) => ({ ...f, role: 'LANDLORD' }))}
                                        className={`h-9 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer flex items-center justify-center ${
                                            form.role === 'LANDLORD'
                                                ? 'border-[#1F3D99] bg-[#EBF0FF] text-[#1F3D99] shadow-xs'
                                                : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                                        }`}
                                    >
                                        <span>{t('auth.roleLandlord', 'Chủ nhà')}</span>
                                    </button>
                                </div>
                            </div>

                            {/* Password */}
                            <div>
                                <div className="flex items-center justify-between gap-2 mb-1">
                                    <label className="block text-xs font-semibold text-slate-800">
                                        {t('auth.password', 'Mật khẩu')}
                                    </label>
                                    <button
                                        type="button"
                                        onClick={handleSuggestPassword}
                                        disabled={suggestLoading}
                                        className="flex items-center gap-1 text-[11px] font-semibold text-[#1F3D99] hover:underline disabled:opacity-50 cursor-pointer"
                                    >
                                        {suggestLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                                        {t('auth.suggestPassword', 'Gợi ý mật khẩu')}
                                    </button>
                                </div>
                                <div className={inputWrapClass}>
                                    <Lock className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        name="password"
                                        value={form.password}
                                        onChange={handleChange}
                                        placeholder="••••••••••"
                                        className={textInputClass}
                                        required
                                        minLength={8}
                                        autoComplete="new-password"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="text-slate-400 hover:text-slate-600 ml-1.5 shrink-0"
                                        aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                                    >
                                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>

                                {/* Password Requirements Checklist */}
                                <ul className="mt-1.5 grid grid-cols-2 gap-1 text-[11px] text-slate-500">
                                    <li className={pwdReqs.length ? 'text-emerald-700 font-medium' : ''}>
                                        {pwdReqs.length ? <Check className="w-3 h-3 inline mr-1 text-emerald-600" /> : <Circle className="w-3 h-3 inline mr-1 text-slate-300" />}
                                        Ít nhất 8 ký tự
                                    </li>
                                    <li className={pwdReqs.upper ? 'text-emerald-700 font-medium' : ''}>
                                        {pwdReqs.upper ? <Check className="w-3 h-3 inline mr-1 text-emerald-600" /> : <Circle className="w-3 h-3 inline mr-1 text-slate-300" />}
                                        1 chữ in hoa
                                    </li>
                                    <li className={pwdReqs.number ? 'text-emerald-700 font-medium' : ''}>
                                        {pwdReqs.number ? <Check className="w-3 h-3 inline mr-1 text-emerald-600" /> : <Circle className="w-3 h-3 inline mr-1 text-slate-300" />}
                                        1 chữ số
                                    </li>
                                    <li className={pwdReqs.special ? 'text-emerald-700 font-medium' : ''}>
                                        {pwdReqs.special ? <Check className="w-3 h-3 inline mr-1 text-emerald-600" /> : <Circle className="w-3 h-3 inline mr-1 text-slate-300" />}
                                        1 ký tự đặc biệt
                                    </li>
                                </ul>
                            </div>

                            {/* Confirm Password */}
                            <div>
                                <label className="block text-xs font-semibold text-slate-800 mb-1">
                                    {t('auth.confirmPassword', 'Xác nhận mật khẩu')}
                                </label>
                                <div className={inputWrapClass}>
                                    <Lock className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
                                    <input
                                        type={showConfirm ? 'text' : 'password'}
                                        name="confirmPassword"
                                        value={form.confirmPassword}
                                        onChange={handleChange}
                                        placeholder="••••••••••"
                                        className={textInputClass}
                                        required
                                        autoComplete="new-password"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowConfirm(!showConfirm)}
                                        className="text-slate-400 hover:text-slate-600 ml-1.5 shrink-0"
                                        aria-label={showConfirm ? 'Ẩn' : 'Hiện'}
                                    >
                                        {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>
                            </div>

                            {/* Submit Button */}
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full h-11 bg-[#1F3D99] hover:bg-[#142966] text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2 shadow-md shadow-[#1F3D99]/25 transition-all cursor-pointer disabled:opacity-50 mt-4"
                            >
                                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                                <span>{loading ? t('auth.processing', 'Đang xử lý...') : t('auth.registerNow', 'Đăng ký')}</span>
                                {!loading && <ArrowRight className="w-4 h-4 shrink-0" />}
                            </button>
                        </form>

                        {/* Divider */}
                        <div className="relative flex items-center justify-center my-4">
                            <div className="border-t border-slate-200 w-full" />
                            <span className="bg-white px-3 text-xs text-slate-400">
                                {t('auth.or', 'hoặc')}
                            </span>
                        </div>

                        {/* Google Register */}
                        <button
                            type="button"
                            onClick={handleGoogleRegister}
                            disabled={isLoading}
                            className="w-full h-11 rounded-xl text-sm font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 flex items-center justify-center gap-2.5 transition-all shadow-2xs cursor-pointer"
                        >
                            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none">
                                <path
                                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                                    fill="#4285F4"
                                />
                                <path
                                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                                    fill="#34A853"
                                />
                                <path
                                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                                    fill="#FBBC05"
                                />
                                <path
                                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                                    fill="#EA4335"
                                />
                            </svg>
                            <span>{t('auth.registerWithGoogle', 'Đăng ký với Google')}</span>
                        </button>

                        {/* Login Link */}
                        <p className="text-center text-xs text-slate-500 mt-5 !mb-0">
                            {t('auth.haveAccount', 'Đã có tài khoản?')}{' '}
                            <Link to="/login" className="text-[#1F3D99] font-bold hover:underline ml-1">
                                {t('auth.submitLogin', 'Đăng nhập ngay')}
                            </Link>
                        </p>
                    </div>

                    {/* Bottom Copyright */}
                    <div className="mt-2 text-center">
                        <span className="text-[11px] text-slate-400">
                            © {new Date().getFullYear()} RentMate
                        </span>
                    </div>
                </div>
            </div>

            {/* Profile Completion Modal on Success */}
            {showProfileReminder && (
                <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
                    <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-100 p-6 sm:p-7 text-center animate-in fade-in zoom-in-95 duration-200">
                        <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 text-[#1F3D99] flex items-center justify-center mx-auto mb-4">
                            <Check className="w-6 h-6 text-[#1F3D99]" />
                        </div>
                        <h3 className="text-lg font-bold text-slate-900 mb-2">
                            {t('auth.welcomeRentMate', 'Hoan nghênh bạn đến RentMate')}
                        </h3>
                        <p className="text-xs text-slate-600 leading-relaxed mb-6">
                            Tài khoản của bạn đã được tạo với vai trò{' '}
                            <strong className="text-[#1F3D99]">{form.role === 'LANDLORD' ? 'Chủ trọ (Landlord)' : 'Người thuê (Tenant)'}</strong>.
                            Bạn có thể đăng nhập ngay để bắt đầu sử dụng đầy đủ các tính năng.
                        </p>
                        <div className="flex flex-col sm:flex-row gap-2.5">
                            <button
                                type="button"
                                onClick={() => goToLogin(false)}
                                className="flex-1 h-10 px-4 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                            >
                                {t('auth.skip', 'Bỏ qua')}
                            </button>
                            <button
                                type="button"
                                onClick={() => goToLogin(true)}
                                className="flex-1 h-10 px-4 rounded-xl bg-[#1F3D99] hover:bg-[#142966] text-white text-xs font-semibold shadow-md shadow-[#1F3D99]/20 transition-all cursor-pointer"
                            >
                                {t('auth.loginAndUpdate', 'Đăng nhập ngay')}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
