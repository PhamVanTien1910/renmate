import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Loader2, ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { forgotPasswordRequest } from '@/lib/api';
import { Logo } from '@/app/components/Logo';

export function ForgotPasswordPage() {
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);
    const { t } = useTranslation();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setSuccess(null);
        setLoading(true);
        try {
            const { message } = await forgotPasswordRequest(email);
            setSuccess(message);
        } catch (err) {
            setError(err instanceof Error ? err.message : t('forgotPassword.error'));
        } finally {
            setLoading(false);
        }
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
                    <Link
                        to="/login"
                        className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground text-sm font-medium mb-4"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        {t('forgotPassword.backToLogin')}
                    </Link>

                    <div className="text-center mb-6.5">
                        <h1 className="text-2xl font-semibold text-foreground">{t('forgotPassword.title')}</h1>
                        <p className="text-muted-foreground mt-1 text-sm">
                            {t('forgotPassword.subtitle')}
                        </p>
                    </div>

                    {error && (
                        <div className="mb-4 px-4 py-2.5 bg-red-50 rounded-md text-red-800 text-sm" role="alert">
                            {error}
                        </div>
                    )}

                    {success && (
                        <div className="mb-4 px-4 py-2.5 bg-emerald-50 rounded-md text-emerald-800 text-sm">
                            {success}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label htmlFor="forgot-password-email" className="block text-sm font-medium text-foreground mb-1.5">Email</label>
                            <div className="relative">
                                <Mail className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                <input
                                    id="forgot-password-email"
                                    name="email"
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="your.email@example.com"
                                    className="w-full h-8 pl-9 pr-2.5 bg-card border border-input rounded-md text-sm text-foreground placeholder:text-muted-subtle focus:outline-none focus:border-primary transition-colors"
                                    required
                                    autoComplete="email"
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full h-10 bg-primary text-primary-foreground rounded-md font-medium text-sm hover:bg-primary-hover transition-colors disabled:bg-muted disabled:text-muted-foreground disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2"
                        >
                            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                            {loading ? t('forgotPassword.sending') : t('forgotPassword.submit')}
                        </button>
                    </form>

                    <p className="text-center text-sm text-muted-foreground mt-6.5">
                        {t('forgotPassword.rememberPassword')}{' '}
                        <Link to="/login" className="text-primary font-medium hover:underline">
                            {t('auth.login')}
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
