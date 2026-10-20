import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Lock, Eye, EyeOff, Loader2, Sparkles, Check, Circle } from 'lucide-react';
import { resetPasswordRequest, suggestPasswordRequest } from '@/lib/api';
import { Logo } from '@/app/components/Logo';

function passwordRequirements(pwd: string) {
    return {
        length: pwd.length >= 8,
        upper: /[A-Z]/.test(pwd),
        number: /[0-9]/.test(pwd),
        special: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(pwd),
    };
}

export function ResetPasswordPage() {
    const [searchParams] = useSearchParams();
    const token = searchParams.get('token') || '';

    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [loading, setLoading] = useState(false);
    const [suggestLoading, setSuggestLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);
    const pwdReqs = passwordRequirements(newPassword);

    useEffect(() => {
        if (!token) setError('Link đặt lại mật khẩu không hợp lệ hoặc thiếu.');
    }, [token]);

    const handleSuggestPassword = async () => {
        setSuggestLoading(true);
        setError(null);
        try {
            const { suggestedPassword } = await suggestPasswordRequest();
            setNewPassword(suggestedPassword);
            setConfirmPassword(suggestedPassword);
        } catch {
            setError('Không thể tạo mật khẩu gợi ý. Thử lại sau.');
        } finally {
            setSuggestLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        if (!token) return;
        if (!pwdReqs.length || !pwdReqs.upper || !pwdReqs.number || !pwdReqs.special) {
            setError('Mật khẩu cần ít nhất 8 ký tự, 1 in hoa, 1 số, 1 ký tự đặc biệt');
            return;
        }
        if (newPassword !== confirmPassword) {
            setError('Xác nhận mật khẩu không khớp');
            return;
        }
        setLoading(true);
        try {
            await resetPasswordRequest(token, newPassword, confirmPassword);
            setSuccess(true);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Đặt lại mật khẩu thất bại.');
        } finally {
            setLoading(false);
        }
    };

    if (!token) {
        return (
            <div className="min-h-dvh flex items-center justify-center bg-background px-4 py-10.5">
                <div className="w-full max-w-md">
                    <div className="flex justify-center mb-6">
                        <Link to="/home" className="inline-flex items-center transition-opacity hover:opacity-90">
                            <Logo size="lg" />
                        </Link>
                    </div>
                    <div className="bg-card rounded-lg border border-border p-6.5 text-center">
                        <h1 className="text-2xl font-semibold text-foreground mb-2">Link không hợp lệ</h1>
                        <p className="text-muted-foreground text-base mb-6.5">
                            Link đặt lại mật khẩu không tồn tại hoặc đã hết hạn. Vui lòng yêu cầu gửi lại từ trang quên mật khẩu.
                        </p>
                        <Link
                            to="/forgot-password"
                            className="inline-flex items-center justify-center w-full h-10 bg-primary text-primary-foreground rounded-md font-medium text-sm hover:bg-primary-hover transition-colors disabled:bg-muted disabled:text-muted-foreground disabled:cursor-not-allowed cursor-pointer"
                        >
                            Quên mật khẩu
                        </Link>
                        <p className="mt-4 text-sm text-muted-foreground">
                            <Link to="/login" className="text-primary font-medium hover:underline">Quay lại đăng nhập</Link>
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    if (success) {
        return (
            <div className="min-h-dvh flex items-center justify-center bg-background px-4 py-10.5">
                <div className="w-full max-w-md">
                    <div className="flex justify-center mb-6">
                        <Link to="/home" className="inline-flex items-center transition-opacity hover:opacity-90">
                            <Logo size="lg" />
                        </Link>
                    </div>
                    <div className="bg-card rounded-lg border border-border p-6.5 text-center">
                        <h1 className="text-2xl font-semibold text-foreground mb-2">Đặt lại mật khẩu thành công</h1>
                        <p className="text-muted-foreground text-base mb-6.5">
                            Bạn có thể đăng nhập bằng mật khẩu mới ngay bây giờ.
                        </p>
                        <Link
                            to="/login"
                            className="inline-flex items-center justify-center w-full h-10 bg-primary text-primary-foreground rounded-md font-medium text-sm hover:bg-primary-hover transition-colors disabled:bg-muted disabled:text-muted-foreground disabled:cursor-not-allowed cursor-pointer"
                        >
                            Đăng nhập
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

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
                        <h1 className="text-2xl font-semibold text-foreground">Đặt lại mật khẩu</h1>
                        <p className="text-muted-foreground mt-1 text-sm">Nhập mật khẩu mới cho tài khoản của bạn</p>
                    </div>

                    {error && (
                        <div className="mb-4 px-4 py-2.5 bg-red-50 rounded-md text-red-800 text-sm" role="alert">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <div className="flex items-center justify-between gap-2 mb-1.5">
                                <label className="block text-sm font-medium text-foreground">Mật khẩu mới</label>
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
                                <Lock className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    placeholder="••••••••"
                                    className="w-full h-8 pl-9 pr-10 bg-card border border-input rounded-md text-sm text-foreground placeholder:text-muted-subtle focus:outline-none focus:border-primary transition-colors"
                                    required
                                    minLength={8}
                                    autoComplete="new-password"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                    aria-label={showPassword ? 'Ẩn' : 'Hiện'}
                                >
                                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                            </div>
                            <ul className="mt-2 space-y-1 text-xs text-muted-foreground flex flex-wrap gap-x-4 gap-y-0.5">
                                <li className={`flex items-center gap-1.5 ${pwdReqs.length ? 'text-emerald-800' : ''}`}>{pwdReqs.length ? <Check className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5" />} Ít nhất 8 ký tự</li>
                                <li className={`flex items-center gap-1.5 ${pwdReqs.upper ? 'text-emerald-800' : ''}`}>{pwdReqs.upper ? <Check className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5" />} 1 chữ in hoa</li>
                                <li className={`flex items-center gap-1.5 ${pwdReqs.number ? 'text-emerald-800' : ''}`}>{pwdReqs.number ? <Check className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5" />} 1 chữ số</li>
                                <li className={`flex items-center gap-1.5 ${pwdReqs.special ? 'text-emerald-800' : ''}`}>{pwdReqs.special ? <Check className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5" />} 1 ký tự đặc biệt</li>
                            </ul>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-foreground mb-1.5">Xác nhận mật khẩu</label>
                            <div className="relative">
                                <Lock className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                <input
                                    type={showConfirm ? 'text' : 'password'}
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    placeholder="••••••••"
                                    className="w-full h-8 pl-9 pr-10 bg-card border border-input rounded-md text-sm text-foreground placeholder:text-muted-subtle focus:outline-none focus:border-primary transition-colors"
                                    required
                                    minLength={8}
                                    autoComplete="new-password"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowConfirm(!showConfirm)}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                    aria-label={showConfirm ? 'Ẩn' : 'Hiện'}
                                >
                                    {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full h-10 bg-primary text-primary-foreground rounded-md font-medium text-sm hover:bg-primary-hover transition-colors disabled:bg-muted disabled:text-muted-foreground disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2"
                        >
                            {loading && <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2} />}
                            {loading ? 'Đang xử lý...' : 'Đặt lại mật khẩu'}
                        </button>
                    </form>

                    <p className="text-center text-sm text-muted-foreground mt-6.5">
                        <Link to="/login" className="text-primary font-medium hover:underline">Quay lại đăng nhập</Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
