export interface NearbyRoommate {
    id: string;
    fullName: string;
    age: number;
    gender: 'Nam' | 'Nữ';
    avatarUrl: string;
    occupation: string;
    distance: string;
    distanceMeters: number;
    district: string;
    areaDetail: string;
    budgetMin: number;
    budgetMax: number;
    budgetText: string;
    roomType: string;
    matchScore: number;
    statusText: string;
    isOnline: boolean;
    bio: string;
    lifestyle: {
        cleanliness: string;
        sleepSchedule: string;
        smoking: boolean;
        drinking: boolean;
        petsAllowed: boolean;
        workFromHome: boolean;
        socialLevel: string;
        interests: string[];
        dealBreakers: string;
    };
    highlights: string[];
}

export const MOCK_NEARBY_ROOMMATES: NearbyRoommate[] = [
    {
        id: 'nearby-1',
        fullName: 'Nguyễn Hoàng Nam',
        age: 22,
        gender: 'Nam',
        avatarUrl: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=300&auto=format&fit=crop&q=80',
        occupation: 'Lập trình viên (SV ĐH Bách Khoa)',
        distance: 'Cách bạn 850m',
        distanceMeters: 850,
        district: 'Hải Châu',
        areaDetail: 'Quanh ĐH Bách Khoa / ĐH Sư Phạm Kỹ Thuật, Hải Châu',
        budgetMin: 2500000,
        budgetMax: 3500000,
        budgetText: '2.5 - 3.5 triệu/tháng',
        roomType: 'Phòng khép kín / Căn hộ mini',
        matchScore: 96,
        statusText: '⚡ Cần tìm người ghép gấp trong tuần này',
        isOnline: true,
        bio: 'Mình đi làm ban ngày, tối về tự học code hoặc tập thể thao. Lối sống gọn gàng, tôn trọng không gian riêng, không hút thuốc. Muốn tìm bạn nam lịch sự share tiền phòng để tối ưu chi phí sinh hoạt.',
        lifestyle: {
            cleanliness: 'Rất cao (9/10)',
            sleepSchedule: '23h30',
            smoking: false,
            drinking: false,
            petsAllowed: true,
            workFromHome: true,
            socialLevel: 'Hòa đồng & Lịch sự',
            interests: ['Lập trình', 'Chạy bộ', 'Cà phê', 'Nhạc Lo-fi'],
            dealBreakers: 'Hút thuốc trong phòng, tụ tập ồn ào quá 23h',
        },
        highlights: ['Không hút thuốc', 'Ngủ trước 23h30', 'Sạch sẽ ngăn nắp', 'Giờ giấc tự do'],
    },
    {
        id: 'nearby-2',
        fullName: 'Phạm Trần Khánh Linh',
        age: 21,
        gender: 'Nữ',
        avatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=300&auto=format&fit=crop&q=80',
        occupation: 'Thiết kế đồ họa (SV ĐH Ngoại Ngữ)',
        distance: 'Cách bạn 1.2 km',
        distanceMeters: 1200,
        district: 'Ngũ Hành Sơn',
        areaDetail: 'Gần Làng Đại học / Cầu Tuyên Sơn, Ngũ Hành Sơn',
        budgetMin: 2000000,
        budgetMax: 2800000,
        budgetText: '2.0 - 2.8 triệu/tháng',
        roomType: 'Phòng trọ tiện nghi, có bếp nấu ăn',
        matchScore: 94,
        statusText: '🟢 Trực tuyến 5 phút trước • Cần phòng vào đầu tháng',
        isOnline: true,
        bio: 'Tính mình nhẹ nhàng, thích nấu ăn và trang trí phòng. Đồ đạc cá nhân luôn giữ gọn gàng, tôn trọng sự riêng tư. Rất thích mèo và muốn tìm bạn nữ cùng chia tiền phòng.',
        lifestyle: {
            cleanliness: 'Tuyệt đối (10/10)',
            sleepSchedule: '22h30',
            smoking: false,
            drinking: false,
            petsAllowed: true,
            workFromHome: false,
            socialLevel: 'Nhẹ nhàng, Thân thiện',
            interests: ['Vẽ tranh', 'Nấu ăn', 'Mèo', 'Đọc sách'],
            dealBreakers: 'Bừa bãi không dọn rác, làm ồn sau 22h',
        },
        highlights: ['Thân thiện', 'Yêu thú cưng', 'Rất sạch sẽ', 'Thích nấu ăn'],
    },
    {
        id: 'nearby-3',
        fullName: 'Lê Quốc Bảo',
        age: 24,
        gender: 'Nam',
        avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80',
        occupation: 'Chuyên viên Truyền thông & Marketing',
        distance: 'Cách bạn 1.8 km',
        distanceMeters: 1800,
        district: 'Sơn Trà',
        areaDetail: 'Gần Cầu Rồng / Đường Võ Văn Kiệt, Sơn Trà',
        budgetMin: 3000000,
        budgetMax: 4200000,
        budgetText: '3.0 - 4.2 triệu/tháng',
        roomType: 'Căn hộ Studio / Chung cư mini full nội thất',
        matchScore: 91,
        statusText: '🔥 Đã xem 4 căn phòng quanh khu vực bạn',
        isOnline: false,
        bio: 'Công việc ổn định giờ hành chính. Hòa đồng, thích giao lưu lành mạnh cuối tuần, thích thể thao và du lịch. Muốn tìm bạn cùng thuê căn hộ đẹp để nâng cao chất lượng cuộc sống.',
        lifestyle: {
            cleanliness: 'Khá tốt (8/10)',
            sleepSchedule: '24h00',
            smoking: false,
            drinking: false,
            petsAllowed: false,
            workFromHome: true,
            socialLevel: 'Hướng ngoại, Năng động',
            interests: ['Nhiếp ảnh', 'Cầu lông', 'Du lịch', 'Podcasts'],
            dealBreakers: 'Chậm trễ chia sẻ chi phí sinh hoạt chung',
        },
        highlights: ['Đi làm ổn định', 'Tôn trọng riêng tư', 'Biết nấu ăn', 'Thích thể thao'],
    },
];
