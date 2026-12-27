import { ShareModal } from '@/app/components/ShareModal';
import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useAuth } from '@/app/context/useAuth';
import { Avatar, Button, Dropdown, Modal, Tooltip, message } from 'antd';
import {
    UserOutlined,
    StarFilled,
    ShareAltOutlined,
    PlusOutlined,
    CalendarOutlined,
    PhoneOutlined,
    MoreOutlined,
    WarningOutlined,
    LoadingOutlined,
} from '@ant-design/icons';
import { createReportRequest } from '@/lib/api';

interface LandlordProfileHeaderProps {
    landlordId: string;
    user: {
        fullName: string;
        avatarUrl: string | null;
        phone: string | null;
        createdAt: string;
    };
    stats: {
        totalRentals: number;
        activeRentals: number;
        totalRooms: number;
        availableRooms: number;
        totalReviews: number;
        avgRating: number;
    };
}

function getJoinDuration(createdAt: string, t: TFunction): string {
    const created = new Date(createdAt);
    const now = new Date();
    const diffMs = now.getTime() - created.getTime();
    const years = Math.floor(diffMs / (365.25 * 24 * 60 * 60 * 1000));
    const months = Math.floor((diffMs % (365.25 * 24 * 60 * 60 * 1000)) / (30.44 * 24 * 60 * 60 * 1000));
    const parts: string[] = [];
    if (years > 0) parts.push(t('pub.landlord.years', { count: years }));
    if (months > 0) parts.push(t('pub.landlord.months', { count: months }));
    return parts.length > 0 ? parts.join(' ') : t('pub.landlord.justJoined');
}

function getSatisfactionLabel(avg: number, t: TFunction): string {
    if (avg >= 4.5) return t('pub.landlord.satisfaction.verySatisfied');
    if (avg >= 3.5) return t('pub.landlord.satisfaction.satisfied');
    if (avg >= 2.5) return t('pub.landlord.satisfaction.neutral');
    if (avg >= 1.5) return t('pub.landlord.satisfaction.dissatisfied');
    return t('pub.landlord.satisfaction.veryDissatisfied');
}

export function LandlordProfileHeader({ landlordId, user, stats }: LandlordProfileHeaderProps) {
    const { t } = useTranslation();
    const { user: currentUser } = useAuth();
    const navigate = useNavigate();
    const joinDuration = getJoinDuration(user.createdAt, t);
    const [reportModalOpen, setReportModalOpen] = useState(false);
    const [shareModalOpen, setShareModalOpen] = useState(false);
    const [reportStep, setReportStep] = useState<1 | 2>(1);
    const [selectedReason, setSelectedReason] = useState('');
    const [reportDesc, setReportDesc] = useState('');
    const [isSubmittingReport, setIsSubmittingReport] = useState(false);
    const [messageApi, contextHolder] = message.useMessage();

    const violationOptions = useMemo(() => [
        t('pub.landlord.reportReasons.avatar'),
        t('pub.landlord.reportReasons.profile'),
        t('pub.landlord.reportReasons.scam'),
        t('pub.landlord.reportReasons.other'),
    ], [t]);

    const resetReport = () => {
        setReportStep(1);
        setSelectedReason('');
        setReportDesc('');
    };

    const handleSelectReason = (reason: string) => {
        setSelectedReason(reason);
        setReportStep(2);
    };

    const handleSubmitReport = async () => {
        if (!reportDesc.trim()) {
            messageApi.warning(t('pub.landlord.reportDescRequired'));
            return;
        }

        setIsSubmittingReport(true);
        try {
            await createReportRequest({
                targetType: 'USER',
                targetId: landlordId,
                reason: selectedReason,
                description: reportDesc.trim(),
            });
            setReportModalOpen(false);
            resetReport();
            messageApi.success(t('pub.landlord.reportSuccess'));
        } catch (err) {
            const msg = err instanceof Error ? err.message : t('pub.landlord.reportFailed');
            messageApi.error(msg);
        } finally {
            setIsSubmittingReport(false);
        }
    };

    return (
        <div className="bg-card rounded-lg border border-border p-6.5">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="shrink-0">
                    {user.avatarUrl ? (
                        <Avatar src={user.avatarUrl} size={64} />
                    ) : (
                        <Avatar icon={<UserOutlined />} size={64} className="bg-muted text-muted-foreground" />
                    )}
                </div>

                <div className="flex-1 min-w-0">
                    <h1 className="text-2xl font-semibold text-foreground mb-1 truncate">
                        {user.fullName}
                    </h1>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                        {stats.totalReviews > 0 ? (
                            <Tooltip title={t('pub.landlord.ratingTooltip', { avg: stats.avgRating, count: stats.totalReviews })}>
                                <span className="flex items-center gap-1 cursor-default">
                                    <StarFilled className="text-amber-500" />
                                    <span className="font-medium text-foreground tabular-nums">{stats.avgRating}</span>
                                    <span className="tabular-nums">{t('pub.roomDetail.reviewCountParens', { count: stats.totalReviews })}</span>
                                </span>
                            </Tooltip>
                        ) : (
                            <span>{t('pub.roomDetail.noReviewsYet')}</span>
                        )}
                        {user.phone && (
                            currentUser ? (
                                <a
                                    href={`tel:${user.phone}`}
                                    className="flex items-center gap-1 tabular-nums text-foreground hover:text-primary transition-colors"
                                >
                                    <PhoneOutlined className="text-xs" />
                                    {user.phone}
                                </a>
                            ) : (
                                <Tooltip title={t('pub.roomDetail.loginToViewPhone')}>
                                    <button
                                        type="button"
                                        onClick={() => navigate('/login')}
                                        className="flex items-center gap-1 tabular-nums text-muted-foreground hover:text-primary transition-colors bg-transparent border-0 p-0 cursor-pointer text-xs"
                                    >
                                        <PhoneOutlined className="text-xs" />
                                        <span className="filter blur-[3px] select-none">{user.phone.slice(0, 4)}••••••</span>
                                        <span className="text-[11px] text-primary underline underline-offset-2 ml-0.5">{t('pub.roomDetail.showPhone')}</span>
                                    </button>
                                </Tooltip>
                            )
                        )}
                        <span className="flex items-center gap-1">
                            <CalendarOutlined className="text-xs" />
                            {t('pub.landlord.joined')} {joinDuration}
                        </span>
                    </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    <Button
                        icon={<ShareAltOutlined />}
                        onClick={() => setShareModalOpen(true)}
                    >
                        {t('pub.common.share')}
                    </Button>
                    <Button type="primary" icon={<PlusOutlined />}>
                        {t('pub.landlord.follow')}
                    </Button>
                    <Dropdown
                        menu={{
                            items: [
                                {
                                    key: 'report',
                                    icon: <WarningOutlined />,
                                    label: t('pub.landlord.reportViolation'),
                                    onClick: () => setReportModalOpen(true),
                                },
                            ],
                        }}
                        placement="bottomRight"
                        trigger={['click']}
                    >
                        <Button icon={<MoreOutlined />} aria-label={t('pub.common.more')} />
                    </Dropdown>
                </div>
            </div>

            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6.5">
                <div>
                    <dt className="text-sm text-muted-foreground">{t('pub.landlord.projects')}</dt>
                    <dd className="text-xl font-semibold text-foreground tabular-nums">{stats.activeRentals}</dd>
                </div>
                <div>
                    <dt className="text-sm text-muted-foreground">{t('pub.landlord.availableRooms')}</dt>
                    <dd className="text-xl font-semibold text-foreground tabular-nums">{stats.availableRooms}</dd>
                </div>
                <div>
                    <dt className="text-sm text-muted-foreground">{t('pub.landlord.reviews')}</dt>
                    <dd className="text-xl font-semibold text-foreground tabular-nums">{stats.totalReviews}</dd>
                </div>
                {stats.totalReviews > 0 && (
                    <div>
                        <dt className="text-sm text-muted-foreground">{getSatisfactionLabel(stats.avgRating, t)}</dt>
                        <dd className="text-xl font-semibold text-foreground tabular-nums">{stats.avgRating} / 5</dd>
                    </div>
                )}
            </dl>

            <ShareModal
                isOpen={shareModalOpen}
                onClose={() => setShareModalOpen(false)}
                title={user.fullName}
                description={t('pub.landlord.ratingTooltip', { avg: stats.avgRating, count: stats.totalReviews })}
                image={user.avatarUrl || undefined}
            />

            {/* Report Violation Modal */}
            {contextHolder}
            <Modal
                open={reportModalOpen}
                onCancel={() => { setReportModalOpen(false); resetReport(); }}
                footer={null}
                title={
                    <div className="text-base font-semibold">
                        {t('pub.landlord.reportViolation')}
                    </div>
                }
                centered
                width={420}
                className="[&_.ant-modal-header]:!mb-0 [&_.ant-modal-body]:!pt-4"
            >
                {reportStep === 1 ? (
                    // Step 1: Pick violation reason
                    <div className="space-y-1.5">
                        <p className="text-sm font-medium text-foreground mb-2.5">
                            {t('pub.landlord.reportPrompt')}
                        </p>
                        {violationOptions.map((opt) => (
                            <button
                                key={opt}
                                type="button"
                                onClick={() => handleSelectReason(opt)}
                                className="w-full text-left h-10 px-4 rounded-md border border-border text-sm text-foreground hover:border-primary hover:bg-primary-soft transition-colors"
                            >
                                {opt}
                            </button>
                        ))}
                    </div>
                ) : (
                    // Step 2: Description form
                    <div className="space-y-4">
                        {/* Selected reason badge */}
                        <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">{t('pub.landlord.reportReasonLabel')}</span>
                            <span className="text-xs font-medium bg-amber-50 text-amber-800 px-2 py-0.5 rounded-full">
                                {selectedReason}
                            </span>
                        </div>

                        {/* Description */}
                        <div>
                            <textarea
                                placeholder={t('pub.landlord.reportDescPlaceholder')}
                                value={reportDesc}
                                onChange={(e) => setReportDesc(e.target.value)}
                                rows={4}
                                className="w-full px-3 py-2 rounded-md border border-input bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary resize-none transition-colors"
                            />
                        </div>

                        {/* Privacy note */}
                        <div className="bg-muted rounded-md p-2.5 text-sm text-muted-foreground">
                            {t('pub.landlord.reportPrivacyNote')}
                        </div>

                        {/* Submit button */}
                        <button
                            type="button"
                            onClick={handleSubmitReport}
                            disabled={isSubmittingReport}
                            className="w-full h-10 rounded-md bg-primary hover:bg-primary-hover disabled:opacity-60 disabled:cursor-not-allowed text-white font-medium text-sm transition-colors flex items-center justify-center gap-2"
                        >
                            {isSubmittingReport && <LoadingOutlined />}
                            {isSubmittingReport ? t('pub.common.submitting') : t('pub.landlord.reportViolation')}
                        </button>
                    </div>
                )}
            </Modal>
        </div>
    );
}
