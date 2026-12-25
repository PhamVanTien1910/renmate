export interface QuickTopic {
    label: string;
    keyword: string;
}

export interface MockAdBanner {
    id: string;
    sponsor: string;
    domain: string;
    badgeLabel: 'Quảng cáo' | 'Tài trợ';
    highlight?: string;
    title: string;
    description: string;
    ctaLabel: string;
    variant: 'emerald' | 'dark' | 'indigo' | 'light';
    iconName: 'truck' | 'wifi' | 'lamp' | 'briefcase' | 'bag';
}

export const BLOG_QUICK_TOPICS: QuickTopic[] = [
    { label: 'Tất cả bài viết', keyword: '' },
    { label: 'Kinh nghiệm thuê trọ', keyword: 'thuê trọ' },
    { label: 'Tìm bạn ở ghép', keyword: 'ở ghép' },
    { label: 'Hợp đồng & Tiền cọc', keyword: 'hợp đồng' },
    { label: 'Tiết kiệm chi phí', keyword: 'tiết kiệm' },
    { label: 'An ninh & Pháp lý', keyword: 'an ninh' },
];

export const FALLBACK_PROVINCE_OPTIONS: string[] = [
    'Thành phố Đà Nẵng',
    'Thành phố Hà Nội',
    'Thành phố Hồ Chí Minh',
    'Thành phố Huế',
    'Thành phố Cần Thơ',
    'Thành phố Hải Phòng',
];

export const LEFT_RAIL_ADS: MockAdBanner[] = [
    {
        id: 'gomove-moving',
        sponsor: 'GoMove Logistics',
        domain: 'gomove.vn',
        badgeLabel: 'Quảng cáo',
        highlight: 'Giảm 25%',
        title: 'Chuyển trọ trọn gói nội thành',
        description: 'Xe tải nhỏ 500kg kèm bốc xếp tận phòng. Đặt lịch nhanh có mặt sau 30 phút.',
        ctaLabel: 'Đặt xe chuyển trọ',
        variant: 'emerald',
        iconName: 'truck',
    },
    {
        id: 'netfast-wifi',
        sponsor: 'NetFast Telecom',
        domain: 'netfast.vn',
        badgeLabel: 'Tài trợ',
        title: 'Lắp Wi-Fi phòng trọ 300Mbps',
        description: 'Chỉ từ 165K/tháng, miễn phí modem Wi-Fi 6 và hỗ trợ lắp đặt trong 2 giờ.',
        ctaLabel: 'Xem gói cước',
        variant: 'light',
        iconName: 'wifi',
    },
];

export const RIGHT_RAIL_ADS: MockAdBanner[] = [
    {
        id: 'decortro-combo',
        sponsor: 'DecorTrọ',
        domain: 'decortro.vn',
        badgeLabel: 'Quảng cáo',
        highlight: '-35%',
        title: 'Combo bàn học & kệ phòng trọ',
        description: 'Trọn bộ bàn gỗ, ghế làm việc và đèn kẹp bàn chỉ từ 499K. Giao lắp trong ngày.',
        ctaLabel: 'Mua ngay trên DecorTrọ',
        variant: 'dark',
        iconName: 'lamp',
    },
    {
        id: 'unijob-parttime',
        sponsor: 'UniJob',
        domain: 'unijob.vn',
        badgeLabel: 'Tài trợ',
        title: 'Việc làm part-time gần khu trọ',
        description: 'Hơn 1.200+ vị trí ca linh hoạt tại quán cà phê, cửa hàng và gia sư.',
        ctaLabel: 'Tìm việc ngay',
        variant: 'indigo',
        iconName: 'briefcase',
    },
];

export const BOTTOM_LEADERBOARD_AD: MockAdBanner = {
    id: 'giadungxanh-promo',
    sponsor: 'GiaDungXanh',
    domain: 'giadungxanh.vn',
    badgeLabel: 'Quảng cáo',
    highlight: 'Giảm 150K',
    title: 'Siêu thị đồ gia dụng phòng trọ — Giao nhanh trong 2 giờ',
    description: 'Nồi cơm mini, ấm siêu tốc, quạt tích điện và bộ đồ bếp nhỏ gọn cho người thuê trọ & sinh viên.',
    ctaLabel: 'Săn ưu đãi ngay',
    variant: 'light',
    iconName: 'bag',
};

export function estimateReadingMinutes(content: string): number {
    const words = content.trim().split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.ceil(words / 220));
}
