import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Phone, Lock, Eye, EyeOff, Loader2, Sparkles, Check, Circle } from 'lucide-react';
import { useAuth } from '@/app/context/useAuth';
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
    const { user, signInWithGoogle, isLoading } = useAuth();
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
            setError(e.message || 'Đăng ký thất bại');
            if (Array.isArray(e.errors)) setFieldErrors(e.errors as string[]);
        } finally {
            setLoading(false);
        }
    };

    // Redirect to home when signed in via OAuth (Google)
    useEffect(() => {
        if (!isLoading && user) {
            navigate('/home', { replace: true });
        }
    }, [user, isLoading, navigate]);

    const handleGoogleRegister = () => {
        setError(null);
        setFieldErrors([]);
        signInWithGoogle().catch((err) => {
            console.error('Google sign-up error:', err);
            setError('Đăng ký với Google thất bại. Vui lòng thử lại.');
        });
    };

    const handleSuggestPassword = async () => {
        setSuggestLoading(true);
        setError(null);
        try {
            const { suggestedPassword } = await suggestPasswordRequest();
            setForm((f) => ({ ...f, password: suggestedPassword, confirmPassword: suggestedPassword }));
        } catch {
            setError('Không thể tạo mật khẩu gợi ý. Thử lại sau.');
        } finally {
            setSuggestLoading(false);
        }
    };

    const inputClass =
        'w-full h-8 pl-9 pr-2.5 bg-card border border-input rounded-md text-sm text-foreground placeholder:text-muted-subtle focus:outline-none focus:border-primary transition-colors';
    const inputClassWithRight = 'w-full h-8 pl-9 pr-10 bg-card border border-input rounded-md text-sm text-foreground placeholder:text-muted-subtle focus:outline-none focus:border-primary transition-colors';
    const iconClass = 'absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground';
    const toggleClass = 'absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors';
    const goToLogin = (focusProfile: boolean) => {
        navigate('/login', {
            state: {
                registered: true,
                postLoginRedirect: focusProfile ? '/profile' : undefined,
            },
        });
    };

    return (
        <div className="min-h-dvh flex items-center justify-center bg-background px-4 py-10.5">
            <div className="w-full max-w-md">
                <div className="flex justify-center mb-6">
                    <Link to="/home" className="inline-flex items-center transition-opacity hover:opacity-90">
                        <Logo size="lg" />
                    </Link>
                </div>
                <div className="bg-card rounded-lg border border-border p-6.5">

                    <div className="text-center mb-6.5">
                        <h1 className="text-2xl font-semibold text-foreground">Đăng ký</h1>
                        <p className="text-muted-foreground mt-1 text-sm">Tạo tài khoản mới để bắt đầu</p>
                    </div>

                    {error && (
                        <div className="mb-4 px-4 py-2.5 bg-red-50 rounded-md text-red-800 text-sm">
                            <p className="font-medium">{error}</p>
                            {fieldErrors.length > 0 && (
                                <ul className="mt-2 list-disc list-inside text-xs">
                                    {fieldErrors.map((e, i) => <li key={i}>{e}</li>)}
                                </ul>
                            )}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-foreground mb-1.5">Họ và tên</label>
                            <div className="relative">
                                <User className={iconClass} />
                                <input type="text" name="fullName" value={form.fullName} onChange={handleChange} placeholder="Nguyễn Văn A" className={inputClass} required />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-foreground mb-1.5">Email</label>
                            <div className="relative">
                                <Mail className={iconClass} />
                                <input type="email" name="email" value={form.email} onChange={handleChange} placeholder="your.email@example.com" className={inputClass} required />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-foreground mb-1.5">Số điện thoại</label>
                            <div className="relative">
                                <Phone className={iconClass} />
                                <input type="tel" name="phone" value={form.phone} onChange={handleChange} placeholder="0123456789" className={inputClass} />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-foreground mb-1.5">Vai trò tài khoản</label>
                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => setForm((f) => ({ ...f, role: 'TENANT' }))}
                                    className={`h-8 px-3 rounded-md border text-sm font-medium transition-colors cursor-pointer ${
                                        form.role === 'TENANT'
                                            ? 'border-primary bg-primary-soft text-foreground'
                                            : 'border-input text-foreground hover:bg-muted'
                                    }`}
                                >
                                    Tenant
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setForm((f) => ({ ...f, role: 'LANDLORD' }))}
                                    className={`h-8 px-3 rounded-md border text-sm font-medium transition-colors cursor-pointer ${
                                        form.role === 'LANDLORD'
                                            ? 'border-primary bg-primary-soft text-foreground'
                                            : 'border-input text-foreground hover:bg-muted'
                                    }`}
                                >
                                    Landlord
                                </button>
                            </div>
                        </div>
                        <div>
                            <div className="flex items-center justify-between gap-2 mb-1.5">
                                <label className="block text-sm font-medium text-foreground">Mật khẩu</label>
                                <button
                                    type="button"
                                    onClick={handleSuggestPassword}
                                    disabled={suggestLoading}
                                    className="flex items-center gap-1.5 text-xs font-medium text-primary hover:underline disabled:text-muted-subtle disabled:no-underline cursor-pointer"
                                >
                                    {suggestLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                                    Gợi ý mật khẩu mạnh
                                </button>
                            </div>
                            <div className="relative">
                                <Lock className={iconClass} />
                                <input type={showPassword ? 'text' : 'password'} name="password" value={form.password} onChange={handleChange} placeholder="••••••••" className={inputClassWithRight} required minLength={8} />
                                <button type="button" onClick={() => setShowPassword(!showPassword)} className={toggleClass} aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}>
                                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                            </div>
                            <ul className="mt-1.5 space-y-1 text-xs text-muted-foreground">
                                <li className={pwdReqs.length ? 'text-emerald-800' : ''}>
                                    {pwdReqs.length ? <Check className="w-3.5 h-3.5 inline mr-1.5" /> : <Circle className="w-3.5 h-3.5 inline mr-1.5" />}
                                    Ít nhất 8 ký tự
                                </li>
                                <li className={pwdReqs.upper ? 'text-emerald-800' : ''}>
                                    {pwdReqs.upper ? <Check className="w-3.5 h-3.5 inline mr-1.5" /> : <Circle className="w-3.5 h-3.5 inline mr-1.5" />}
                                    Ít nhất 1 chữ in hoa
                                </li>
                                <li className={pwdReqs.number ? 'text-emerald-800' : ''}>
                                    {pwdReqs.number ? <Check className="w-3.5 h-3.5 inline mr-1.5" /> : <Circle className="w-3.5 h-3.5 inline mr-1.5" />}
                                    Ít nhất 1 chữ số
                                </li>
                                <li className={pwdReqs.special ? 'text-emerald-800' : ''}>
                                    {pwdReqs.special ? <Check className="w-3.5 h-3.5 inline mr-1.5" /> : <Circle className="w-3.5 h-3.5 inline mr-1.5" />}
                                    Ít nhất 1 ký tự đặc biệt (!@#$%^&*...)
                                </li>
                            </ul>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-foreground mb-1.5">Xác nhận mật khẩu</label>
                            <div className="relative">
                                <Lock className={iconClass} />
                                <input type={showConfirm ? 'text' : 'password'} name="confirmPassword" value={form.confirmPassword} onChange={handleChange} placeholder="••••••••" className={inputClassWithRight} required />
                                <button type="button" onClick={() => setShowConfirm(!showConfirm)} className={toggleClass} aria-label={showConfirm ? 'Ẩn' : 'Hiện'}>
                                    {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full h-10 bg-primary text-primary-foreground rounded-md font-medium text-sm hover:bg-primary-hover transition-colors disabled:bg-muted disabled:text-muted-foreground disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2 mt-2"
                        >
                            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                            {loading ? 'Đang xử lý...' : 'Đăng ký'}
                        </button>
                    </form>

                    <p className="text-center text-sm text-muted-foreground my-4">hoặc</p>

                    <button
                        type="button"
                        onClick={handleGoogleRegister}
                        disabled={isLoading}
                        className="w-full h-8 bg-card border border-input rounded-md text-sm font-medium text-foreground hover:bg-muted transition-colors disabled:text-muted-subtle disabled:pointer-events-none flex items-center justify-center gap-2.5 cursor-pointer"
                    >
                        <svg className="w-4 h-4" viewBox="0 0 24 24">
                            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
                            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                        </svg>
                        Đăng ký với Google
                    </button>

                    <p className="text-center text-sm text-muted-foreground mt-6.5">
                        Đã có tài khoản?{' '}
                        <Link to="/login" className="text-primary font-medium hover:underline">
                            Đăng nhập ngay
                        </Link>
                    </p>
                </div>
            </div>
            {showProfileReminder && (
                <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center px-4">
                    <div data-ui className="w-full max-w-lg bg-card rounded-lg border border-border shadow-xl p-6.5">
                        <h3 className="text-lg font-semibold text-foreground">Hoan nghênh bạn đến RentMate</h3>
                        <p className="text-sm text-muted-foreground mt-1.5">
                            Tài khoản của bạn đã được tạo với vai trò <strong>{form.role === 'LANDLORD' ? 'Landlord' : 'Tenant'}</strong>.
                            Bạn có thể đăng nhập ngay để bắt đầu sử dụng RentMate.
                        </p>
                        <div className="mt-4 flex flex-col sm:flex-row gap-2.5 sm:justify-end">
                            <button
                                type="button"
                                onClick={() => goToLogin(false)}
                                className="h-8 px-3 rounded-md border border-input text-sm font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
                            >
                                Bỏ qua
                            </button>
                            <button
                                type="button"
                                onClick={() => goToLogin(true)}
                                className="h-8 px-3 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-hover transition-colors cursor-pointer"
                            >
                                Đăng nhập và cập nhật ngay
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
