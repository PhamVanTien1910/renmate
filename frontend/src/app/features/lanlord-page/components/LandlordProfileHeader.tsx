import { ShareModal } from '@/app/components/ShareModal';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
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

function getJoinDuration(createdAt: string): string {
    const created = new Date(createdAt);
    const now = new Date();
    const diffMs = now.getTime() - created.getTime();
    const years = Math.floor(diffMs / (365.25 * 24 * 60 * 60 * 1000));
    const months = Math.floor((diffMs % (365.25 * 24 * 60 * 60 * 1000)) / (30.44 * 24 * 60 * 60 * 1000));
    const parts: string[] = [];
    if (years > 0) parts.push(`${years} năm`);
    if (months > 0) parts.push(`${months} tháng`);
    return parts.length > 0 ? parts.join(' ') : 'Mới tham gia';
}

function getSatisfactionLabel(avg: number): string {
    if (avg >= 4.5) return 'Rất hài lòng';
    if (avg >= 3.5) return 'Hài lòng';
    if (avg >= 2.5) return 'Bình thường';
    if (avg >= 1.5) return 'Không hài lòng';
    return 'Rất không hài lòng';
}

export function LandlordProfileHeader({ landlordId, user, stats }: LandlordProfileHeaderProps) {
    const { user: currentUser } = useAuth();
    const navigate = useNavigate();
    const joinDuration = getJoinDuration(user.createdAt);
    const [reportModalOpen, setReportModalOpen] = useState(false);
    const [shareModalOpen, setShareModalOpen] = useState(false);
    const [reportStep, setReportStep] = useState<1 | 2>(1);
    const [selectedReason, setSelectedReason] = useState('');
    const [reportDesc, setReportDesc] = useState('');
    const [isSubmittingReport, setIsSubmittingReport] = useState(false);
    const [messageApi, contextHolder] = message.useMessage();

    const VIOLATION_OPTIONS = [
        'Hình đại diện sai phạm',
        'Thông tin cá nhân sai phạm',
        'Người bán có dấu hiệu lừa đảo',
        'Lý do khác',
    ];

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
            messageApi.warning('Vui lòng mô tả dấu hiệu sai phạm');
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
            messageApi.success('Đã gửi báo cáo vi phạm. Cảm ơn bạn!');
        } catch (err) {
            const msg = err instanceof Error ? err.message : 'Gửi báo cáo thất bại';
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
                            <Tooltip title={`${stats.avgRating} / 5 (${stats.totalReviews} đánh giá)`}>
                                <span className="flex items-center gap-1 cursor-default">
                                    <StarFilled className="text-amber-500" />
                                    <span className="font-medium text-foreground tabular-nums">{stats.avgRating}</span>
                                    <span className="tabular-nums">({stats.totalReviews} đánh giá)</span>
                                </span>
                            </Tooltip>
                        ) : (
                            <span>Chưa có đánh giá</span>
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
                                <Tooltip title="Đăng nhập để xem số điện thoại">
                                    <button
                                        type="button"
                                        onClick={() => navigate('/login')}
                                        className="flex items-center gap-1 tabular-nums text-muted-foreground hover:text-primary transition-colors bg-transparent border-0 p-0 cursor-pointer text-xs"
                                    >
                                        <PhoneOutlined className="text-xs" />
                                        <span className="filter blur-[3px] select-none">{user.phone.slice(0, 4)}••••••</span>
                                        <span className="text-[11px] text-primary underline underline-offset-2 ml-0.5">Hiện số</span>
                                    </button>
                                </Tooltip>
                            )
                        )}
                        <span className="flex items-center gap-1">
                            <CalendarOutlined className="text-xs" />
                            Đã tham gia: {joinDuration}
                        </span>
                    </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    <Button
                        icon={<ShareAltOutlined />}
                        onClick={() => setShareModalOpen(true)}
                    >
                        Chia sẻ
                    </Button>
                    <Button type="primary" icon={<PlusOutlined />}>
                        Theo dõi
                    </Button>
                    <Dropdown
                        menu={{
                            items: [
                                {
                                    key: 'report',
                                    icon: <WarningOutlined />,
                                    label: 'Báo cáo vi phạm',
                                    onClick: () => setReportModalOpen(true),
                                },
                            ],
                        }}
                        placement="bottomRight"
                        trigger={['click']}
                    >
                        <Button icon={<MoreOutlined />} aria-label="Thêm" />
                    </Dropdown>
                </div>
            </div>

            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6.5">
                <div>
                    <dt className="text-sm text-muted-foreground">Dự án</dt>
                    <dd className="text-xl font-semibold text-foreground tabular-nums">{stats.activeRentals}</dd>
                </div>
                <div>
                    <dt className="text-sm text-muted-foreground">Phòng trống</dt>
                    <dd className="text-xl font-semibold text-foreground tabular-nums">{stats.availableRooms}</dd>
                </div>
                <div>
                    <dt className="text-sm text-muted-foreground">Đánh giá</dt>
                    <dd className="text-xl font-semibold text-foreground tabular-nums">{stats.totalReviews}</dd>
                </div>
                {stats.totalReviews > 0 && (
                    <div>
                        <dt className="text-sm text-muted-foreground">{getSatisfactionLabel(stats.avgRating)}</dt>
                        <dd className="text-xl font-semibold text-foreground tabular-nums">{stats.avgRating} / 5</dd>
                    </div>
                )}
            </dl>

            {/* Report Violation Modal */}
            {contextHolder}
            <Modal
                open={reportModalOpen}
                onCancel={() => { setReportModalOpen(false); resetReport(); }}
                footer={null}
                title={
                    <div className="text-base font-semibold">
                        Báo cáo vi phạm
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
                            Người bán này có vấn đề gì
                        </p>
                        {VIOLATION_OPTIONS.map((opt) => (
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
                            <span className="text-xs text-muted-foreground">Lý do:</span>
                            <span className="text-xs font-medium bg-amber-50 text-amber-800 px-2 py-0.5 rounded-full">
                                {selectedReason}
                            </span>
                        </div>

                        {/* Description */}
                        <div>
                            <textarea
                                placeholder="Mô tả chi tiết dấu hiệu sai phạm *"
                                value={reportDesc}
                                onChange={(e) => setReportDesc(e.target.value)}
                                rows={4}
                                className="w-full px-3 py-2 rounded-md border border-input bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary resize-none transition-colors"
                            />
                        </div>

                        {/* Privacy note */}
                        <div className="bg-muted rounded-md p-2.5 text-sm text-muted-foreground">
                            Thông tin của bạn được bảo mật, chủ nhà sẽ không biết ai đã báo cáo.
                        </div>

                        {/* Submit button */}
                        <button
                            type="button"
                            onClick={handleSubmitReport}
                            disabled={isSubmittingReport}
                            className="w-full h-10 rounded-md bg-primary hover:bg-primary-hover disabled:opacity-60 disabled:cursor-not-allowed text-white font-medium text-sm transition-colors flex items-center justify-center gap-2"
                        >
                            {isSubmittingReport && <LoadingOutlined />}
                            {isSubmittingReport ? 'Đang gửi...' : 'Báo cáo vi phạm'}
                        </button>
                    </div>
                )}
            </Modal>
        </div>
    );
}
