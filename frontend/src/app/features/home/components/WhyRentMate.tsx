import { useTranslation } from 'react-i18next';

export function WhyRentMate() {
    const { t } = useTranslation();

    const features = [
        {
            title: t('home.whyPayment') || 'Thanh toán an toàn',
            desc: t('home.whyPaymentDesc') || 'Ví điện tử tích hợp, bảo vệ tiền cọc và thanh toán minh bạch giữa người thuê và chủ nhà.',
        },
        {
            title: t('home.whyVerified') || 'Xác thực chủ nhà',
            desc: t('home.whyVerifiedDesc') || 'Tất cả chủ nhà đều được xác thực danh tính qua hệ thống KYC và giấy tờ sở hữu bất động sản.',
        },
        {
            title: t('home.whyAI') || 'AI Ghép bạn ở thông minh',
            desc: t('home.whyAIDesc') || 'Thuật toán AI phân tích thói quen sinh hoạt, ngân sách để gợi ý bạn ở ghép phù hợp nhất.',
        },
    ];

    return (
        <section className="py-10.5">
            <div className="max-w-7xl mx-auto px-4 sm:px-6.5">
                <div className="mb-6.5">
                    <h2 className="text-xl! font-semibold text-foreground mb-1">
                        {t('home.whyRentMateTitle') || 'Tại sao chọn RentMate?'}
                    </h2>
                    <p className="text-base text-muted-foreground mb-0">
                        {t('home.whyRentMateSubtitle') || 'Nền tảng cho thuê phòng trọ và ở ghép an toàn, tiện lợi.'}
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-x-10.5 gap-y-6.5">
                    {features.map((item) => (
                        <div key={item.title} className="min-w-0">
                            <h3 className="text-base! font-semibold text-foreground mb-1">{item.title}</h3>
                            <p className="text-base text-muted-foreground mb-0">{item.desc}</p>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
