import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
    X,
    Loader2,
    Cigarette,
    CigaretteOff,
    PawPrint,
    Moon,
    Sparkles,
    Users,
    Volume2,
    Eye,
    UtensilsCrossed,
    Laptop,
    AlertCircle,
    CheckCircle2,
    HeartHandshake,
} from 'lucide-react';
import { ImageWithFallback } from '@/app/components/ImageWithFallback';
import { getRoommateProfileRequest, type RoommatePublicProfile } from '@/lib/api';

const AVATAR_PLACEHOLDER = '/avatar-facebook-mac-dinh.jpg';

interface RoommateProfileModalProps {
    userId: string | null;
    matchScore?: number;
    onClose: () => void;
}

export function RoommateProfileModal({ userId, matchScore, onClose }: RoommateProfileModalProps) {
    const { t, i18n } = useTranslation();
    const [profile, setProfile] = useState<RoommatePublicProfile | null>(null);
    const [loading, setLoading] = useState(!!userId);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!userId) return;

        let isMounted = true;
        setLoading(true);
        setError(null);

        getRoommateProfileRequest(userId)
            .then((r) => {
                if (isMounted) setProfile(r.data);
            })
            .catch((e) => {
                if (isMounted) setError(e instanceof Error ? e.message : t('ten.roommate.profileModal.loadError'));
            })
            .finally(() => {
                if (isMounted) setLoading(false);
            });

        return () => {
            isMounted = false;
        };
    }, [userId, t]);

    if (!userId) return null;

    const L = profile?.lifestyle;
    const U = profile?.user;

    return (
        <>
            {/* Backdrop */}
            <div
                className="fixed inset-0 bg-black/50 z-50 transition-opacity"
                onClick={onClose}
            />

            {/* Centered modal container */}
            <div
                className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
            >
                <div
                    className="relative w-full max-w-md bg-card border border-border rounded-xl flex flex-col max-h-[88vh] pointer-events-auto"
                    onClick={(e) => e.stopPropagation()}
                >
                    {/* Header */}
                    <div className="flex items-center justify-between px-5 py-3.5 border-b border-border shrink-0">
                        <div className="flex items-center gap-2">
                            <Eye className="w-4 h-4 text-primary" />
                            <h3 className="text-sm font-semibold text-foreground">{t('ten.roommate.profileModal.title')}</h3>
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                            title={t('ten.roommate.profileModal.close')}
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>

                    {/* Content Body */}
                    <div className="flex-1 overflow-y-auto p-5 space-y-4">
                        {loading && (
                            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-2">
                                <Loader2 className="w-6 h-6 animate-spin text-primary" />
                                <span className="text-xs">{t('ten.roommate.profileModal.loading')}</span>
                            </div>
                        )}

                        {error && (
                            <div className="p-4 text-center bg-rose-50 border border-rose-200 rounded-lg text-rose-700 text-xs">
                                {error}
                            </div>
                        )}

                        {profile && !loading && (
                            <>
                                {/* Profile Summary Header */}
                                <div className="flex items-center gap-3.5 pb-4 border-b border-border/80">
                                    <ImageWithFallback
                                        src={U?.avatarUrl || AVATAR_PLACEHOLDER}
                                        alt={U?.fullName || ''}
                                        className="w-16 h-16 rounded-xl object-cover border border-border shrink-0"
                                    />
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                            <h2 className="text-base font-bold text-foreground truncate">
                                                {U?.fullName}
                                            </h2>
                                            <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                                        </div>
                                        <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                                            {U?.gender && <span>{U.gender}</span>}
                                            {U?.memberSince && (
                                                <>
                                                    <span>•</span>
                                                    <span>
                                                        {t('ten.roommate.profileModal.joinedDate', {
                                                            date: new Date(U.memberSince).toLocaleDateString(
                                                                i18n.language === 'en' ? 'en-US' : 'vi-VN',
                                                                { month: '2-digit', year: 'numeric' }
                                                            ),
                                                        })}
                                                    </span>
                                                </>
                                            )}
                                        </div>
                                        {matchScore != null && (
                                            <div className="inline-flex items-center gap-1 mt-2 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold tabular-nums">
                                                <HeartHandshake className="w-3.5 h-3.5 text-emerald-600" />
                                                <span>{t('ten.roommate.profileModal.matchPercent', { score: matchScore })}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Lifestyle Attributes Grid */}
                                {L ? (
                                    <div className="space-y-3">
                                        <h4 className="text-xs font-semibold text-muted-foreground">
                                            {t('ten.roommate.profileModal.lifestyleHeading')}
                                        </h4>
                                        <div className="grid grid-cols-2 gap-2">
                                            {/* Smoking */}
                                            <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/60 text-xs text-foreground">
                                                {L.smoking === false ? (
                                                    <CigaretteOff className="w-4 h-4 text-emerald-600 shrink-0" />
                                                ) : (
                                                    <Cigarette className="w-4 h-4 text-amber-600 shrink-0" />
                                                )}
                                                <span className="truncate">
                                                    {L.smoking === false
                                                        ? t('ten.roommate.profileModal.nonSmoker')
                                                        : L.smoking
                                                            ? t('ten.roommate.profileModal.smoker')
                                                            : t('ten.roommate.profileModal.noSmokeShort')}
                                                </span>
                                            </div>

                                            {/* Pet */}
                                            <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/60 text-xs text-foreground">
                                                <PawPrint className="w-4 h-4 text-primary shrink-0" />
                                                <span className="truncate">
                                                    {L.pets_allowed
                                                        ? t('ten.roommate.profileModal.hasPets')
                                                        : t('ten.roommate.profileModal.noPets')}
                                                </span>
                                            </div>

                                            {/* Sleep */}
                                            {L.sleep_schedule && (
                                                <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/60 text-xs text-foreground">
                                                    <Moon className="w-4 h-4 text-slate-500 shrink-0" />
                                                    <span className="truncate">
                                                        {t('ten.roommate.profileModal.sleepPrefix', { value: L.sleep_schedule })}
                                                    </span>
                                                </div>
                                            )}

                                            {/* Cleanliness */}
                                            {L.cleanliness && (
                                                <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/60 text-xs text-foreground">
                                                    <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                                                    <span className="truncate">{L.cleanliness}</span>
                                                </div>
                                            )}

                                            {/* Noise */}
                                            {L.noise_tolerance && (
                                                <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/60 text-xs text-foreground">
                                                    <Volume2 className="w-4 h-4 text-slate-500 shrink-0" />
                                                    <span className="truncate">{L.noise_tolerance}</span>
                                                </div>
                                            )}

                                            {/* Guests */}
                                            {L.guest_frequency && (
                                                <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/60 text-xs text-foreground">
                                                    <Users className="w-4 h-4 text-slate-500 shrink-0" />
                                                    <span className="truncate">
                                                        {t('ten.roommate.profileModal.guestPrefix', { value: L.guest_frequency })}
                                                    </span>
                                                </div>
                                            )}

                                            {/* Cooking */}
                                            {L.cooking_frequency && (
                                                <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/60 text-xs text-foreground">
                                                    <UtensilsCrossed className="w-4 h-4 text-slate-500 shrink-0" />
                                                    <span className="truncate">
                                                        {t('ten.roommate.profileModal.cookingPrefix', { value: L.cooking_frequency })}
                                                    </span>
                                                </div>
                                            )}

                                            {/* WFH */}
                                            <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/60 text-xs text-foreground">
                                                <Laptop className="w-4 h-4 text-slate-500 shrink-0" />
                                                <span className="truncate">
                                                    {L.work_from_home
                                                        ? t('ten.roommate.profileModal.wfh')
                                                        : t('ten.roommate.profileModal.workOutside')}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Interests */}
                                        {L.interests && L.interests.length > 0 && (
                                            <div className="pt-2">
                                                <span className="text-xs font-semibold text-muted-foreground block mb-1.5">
                                                    {t('ten.roommate.profileModal.interests')}
                                                </span>
                                                <div className="flex flex-wrap gap-1.5">
                                                    {L.interests.map((item) => (
                                                        <span
                                                            key={item}
                                                            className="text-xs px-2.5 py-1 rounded-md font-medium bg-primary-soft text-primary"
                                                        >
                                                            {item}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {/* Deal Breaker Callout */}
                                        {L.deal_breakers && (
                                            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
                                                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                                                <div>
                                                    <span className="font-semibold block">{t('ten.roommate.profileModal.dealBreakers')}</span>
                                                    <p className="text-rose-700 mt-0.5">{L.deal_breakers}</p>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div className="text-center py-6 text-muted-foreground text-xs italic">
                                        {t('ten.roommate.profileModal.noLifestyle')}
                                    </div>
                                )}
                            </>
                        )}
                    </div>

                    {/* Footer */}
                    <div className="px-5 py-3 border-t border-border flex justify-end">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-1.5 rounded-md border border-input text-xs font-medium text-foreground hover:bg-muted transition-colors"
                        >
                            {t('ten.roommate.profileModal.close')}
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
}
