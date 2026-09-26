import { useTranslation } from 'react-i18next';
import { SafetyOutlined, WalletOutlined, TeamOutlined, CheckCircleFilled } from '@ant-design/icons';
import { Typography } from 'antd';

const { Title, Paragraph } = Typography;

export function WhyRentMate() {
    const { t } = useTranslation();

    const features = [
        {
            number: '01',
            icon: <WalletOutlined className="text-2xl text-white" />,
            iconBg: 'bg-linear-to-br from-[#7A5197] to-[#5B3777] shadow-[0_8px_20px_rgba(122,81,151,0.35)]',
            badgeBg: 'bg-[#7A5197]/10 text-[#7A5197]',
            title: t('home.whyPayment') || 'Thanh toán an toàn',
            desc: t('home.whyPaymentDesc') || 'Ví điện tử tích hợp, bảo vệ tiền cọc và thanh toán minh bạch giữa người thuê và chủ nhà.',
            highlights: [
                'Bảo vệ tiền cọc 100%',
                'Hợp đồng thuê điện tử',
                'Lịch sử giao dịch rõ ràng',
            ],
        },
        {
            number: '02',
            icon: <SafetyOutlined className="text-2xl text-white" />,
            iconBg: 'bg-linear-to-br from-emerald-500 to-emerald-700 shadow-[0_8px_20px_rgba(16,185,129,0.35)]',
            badgeBg: 'bg-emerald-500/10 text-emerald-600',
            title: t('home.whyVerified') || 'Xác thực chủ nhà',
            desc: t('home.whyVerifiedDesc') || 'Tất cả chủ nhà đều được xác thực danh tính qua hệ thống KYC và giấy tờ sở hữu bất động sản.',
            highlights: [
                'Xác thực CCCD & KYC 2 bước',
                '100% Tin đăng chính chủ',
                'Cam kết không gian phòng thực',
            ],
        },
        {
            number: '03',
            icon: <TeamOutlined className="text-2xl text-white" />,
            iconBg: 'bg-linear-to-br from-amber-500 to-amber-700 shadow-[0_8px_20px_rgba(245,158,11,0.35)]',
            badgeBg: 'bg-amber-500/10 text-amber-600',
            title: t('home.whyAI') || 'AI Ghép bạn ở thông minh',
            desc: t('home.whyAIDesc') || 'Thuật toán AI phân tích thói quen sinh hoạt, ngân sách để gợi ý bạn ở ghép phù hợp nhất.',
            highlights: [
                'Độ tương thích thói quen > 90%',
                'Gợi ý bạn ở đồng điệu',
                'Nhắn tin làm quen bảo mật',
            ],
        },
    ];

    return (
        <section className="bg-gradient-to-b from-background via-[#FAF7F5] to-background border-t border-border/60 py-16 sm:py-24 relative overflow-hidden">
            {/* Background Ambient Glows */}
            <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-primary/5 rounded-full blur-3xl pointer-events-none" />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                {/* Section Header */}
                <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
                    <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 text-primary font-semibold text-xs uppercase tracking-wider mb-4 border border-primary/20">
                        Ưu điểm vượt trội
                    </span>
                    <Title level={2} className="text-foreground! mb-3.5! font-heading! text-2xl sm:text-3xl lg:text-4xl! font-extrabold tracking-tight">
                        {t('home.whyRentMateTitle') || 'Tại sao chọn RentMate?'}
                    </Title>
                    <Paragraph type="secondary" className="mb-0! text-base sm:text-lg leading-relaxed text-muted-foreground">
                        {t('home.whyRentMateSubtitle') || 'Nền tảng công nghệ tiên phong cho thuê phòng trọ và ở ghép an toàn, tiện lợi nhất.'}
                    </Paragraph>
                </div>

                {/* 3 Premium Feature Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
                    {features.map((item) => (
                        <div
                            key={item.number}
                            className="bg-card rounded-3xl border border-border/80 p-7 sm:p-8 relative overflow-hidden shadow-xs hover:shadow-xl hover:-translate-y-2 hover:border-primary/40 transition-all duration-300 group flex flex-col justify-between"
                        >
                            {/* Card Top Border Accent line on hover */}
                            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-primary to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                            <div>
                                {/* Header: Icon + Number Badge */}
                                <div className="flex items-center justify-between mb-6">
                                    <div className={`w-14 h-14 rounded-2xl ${item.iconBg} flex items-center justify-center transition-transform duration-300 group-hover:scale-110`}>
                                        {item.icon}
                                    </div>
                                    <span className={`text-xs font-bold px-3 py-1 rounded-full ${item.badgeBg}`}>
                                        FEATURE {item.number}
                                    </span>
                                </div>

                                {/* Title & Description */}
                                <h3 className="font-heading font-bold text-xl text-foreground mb-3 group-hover:text-primary transition-colors">
                                    {item.title}
                                </h3>
                                <p className="text-muted-foreground text-sm leading-relaxed mb-6">
                                    {item.desc}
                                </p>
                            </div>

                            {/* Highlights Checklist */}
                            <div className="pt-4 border-t border-border/60 space-y-2.5">
                                {item.highlights.map((h, i) => (
                                    <div key={i} className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-foreground/80">
                                        <CheckCircleFilled className="text-primary text-sm shrink-0" />
                                        <span>{h}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
