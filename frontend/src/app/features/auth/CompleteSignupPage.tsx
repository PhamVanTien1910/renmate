import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { User, Mail, Phone, Loader2 } from 'lucide-react';
import { registerOAuthRequest } from '@/lib/api';
import { Logo } from '@/app/components/Logo';

const PENDING_KEY = 'pendingOAuth';

export function CompleteSignupPage() {
    const navigate = useNavigate();
    const { t } = useTranslation();
    const [pending, setPending] = useState<{ email: string; full_name: string; avatar_url: string } | null>(null);
    const [form, setForm] = useState({ fullName: '', phone: '', role: 'TENANT' as 'TENANT' | 'LANDLORD' });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        try {
            const raw = sessionStorage.getItem(PENDING_KEY);
            if (!raw) {
                navigate('/register', { replace: true });
                return;
            }
            const data = JSON.parse(raw);
            setPending({ email: data.email ?? '', full_name: data.full_name ?? '', avatar_url: data.avatar_url ?? '' });
            setForm((f) => ({ ...f, fullName: data.full_name || f.fullName }));
        } catch {
            navigate('/register', { replace: true });
        }
    }, [navigate]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!pending) return;
        setError(null);
        setLoading(true);
        try {
            await registerOAuthRequest({
                email: pending.email,
                fullName: form.fullName.trim(),
                phone: form.phone.trim() || undefined,
                avatarUrl: pending.avatar_url || undefined,
                role: form.role,
            });
            sessionStorage.removeItem(PENDING_KEY);
            window.location.href = '/home';
        } catch (err) {
            setError(err instanceof Error ? err.message : t('common.error'));
        } finally {
            setLoading(false);
        }
    };

    if (!pending) {
        return (
            <div className="min-h-dvh flex items-center justify-center bg-background">
                <p className="text-muted-foreground">{t('completeSignup.loading')}</p>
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
                    <h1 className="text-2xl font-semibold text-foreground text-center mb-2">{t('completeSignup.title')}</h1>
                    <p className="text-muted-foreground text-sm text-center mb-8">
                        {t('completeSignup.subtitle')}
                    </p>

                    {error && (
                        <div className="mb-4 px-4 py-2.5 bg-red-50 rounded-md text-red-800 text-sm">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-foreground mb-1.5">Email</label>
                            <div className="flex items-center gap-2 h-8 px-2.5 bg-muted rounded-md text-sm text-foreground">
                                <Mail className="w-4 h-4 text-muted-foreground" />
                                <span>{pending.email}</span>
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-foreground mb-1.5">{t('completeSignup.fullName')}</label>
                            <div className="relative">
                                <User className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                <input
                                    type="text"
                                    value={form.fullName}
                                    onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                                    placeholder={t('pub.auth.fullNameExample')}
                                    className="w-full h-8 pl-9 pr-2.5 bg-card border border-input rounded-md text-sm text-foreground placeholder:text-muted-subtle focus:outline-none focus:border-primary transition-colors"
                                    required
                                    minLength={2}
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-foreground mb-1.5">{t('completeSignup.phone')}</label>
                            <div className="relative">
                                <Phone className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                <input
                                    type="tel"
                                    value={form.phone}
                                    onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                                    placeholder="0123456789"
                                    className="w-full h-8 pl-9 pr-2.5 bg-card border border-input rounded-md text-sm text-foreground placeholder:text-muted-subtle focus:outline-none focus:border-primary transition-colors"
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-foreground mb-1.5">{t('completeSignup.role')}</label>
                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => setForm((f) => ({ ...f, role: 'TENANT' }))}
                                    className={`h-8 px-3 rounded-md border text-sm font-medium transition-colors cursor-pointer ${form.role === 'TENANT'
                                        ? 'border-primary bg-primary-soft text-foreground'
                                        : 'border-input text-foreground hover:bg-muted'
                                        }`}
                                >
                                    {t('pub.auth.roleTenant')}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setForm((f) => ({ ...f, role: 'LANDLORD' }))}
                                    className={`h-8 px-3 rounded-md border text-sm font-medium transition-colors cursor-pointer ${form.role === 'LANDLORD'
                                        ? 'border-primary bg-primary-soft text-foreground'
                                        : 'border-input text-foreground hover:bg-muted'
                                        }`}
                                >
                                    {t('pub.auth.roleLandlord')}
                                </button>
                            </div>
                        </div>
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full h-10 bg-primary text-primary-foreground rounded-md font-medium text-sm hover:bg-primary-hover transition-colors disabled:bg-muted disabled:text-muted-foreground disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2"
                        >
                            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                            {loading ? t('completeSignup.processing') : t('completeSignup.submit')}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
