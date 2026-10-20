export interface DemoSiteConfig {
    homeBanner: {
        enabled: boolean;
        title: string;
        subtitle: string;
        imageUrl: string;
        ctaText: string;
        ctaLink: string;
    };
    homeLayout: {
        sections: Array<{
            key: 'hero' | 'aiFeature' | 'featuredRooms' | 'recommendedRooms' | 'popularAreas' | 'whyrentmate';
            enabled: boolean;
        }>;
    };
    updatedAt: string | null;
}

export const DEMO_ROOM_TYPES = [
    { value: 'single', label: 'Phòng đơn' },
    { value: 'shared', label: 'Phòng ghép' },
    { value: 'studio', label: 'Studio' },
    { value: 'apartment', label: 'Căn hộ' },
];

export const DEMO_SITE_CONFIG: DemoSiteConfig = {
    homeBanner: {
        enabled: true,
        title: 'Tìm Phòng Trọ & Ở Ghép Thông Minh, Dễ Dàng',
        subtitle: 'Khám phá hàng ngàn phòng trọ chất lượng, căn hộ hiện đại và không gian sống lý tưởng dành riêng cho bạn.',
        imageUrl: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1400&q=80',
        ctaText: 'Khám phá ngay',
        ctaLink: '/rooms',
    },
    homeLayout: {
        sections: [
            { key: 'hero', enabled: true },
            { key: 'aiFeature', enabled: true },
            { key: 'featuredRooms', enabled: true },
            { key: 'recommendedRooms', enabled: true },
            { key: 'popularAreas', enabled: true },
            { key: 'whyrentmate', enabled: true },
        ],
    },
    updatedAt: new Date().toISOString(),
};

export const DEMO_RENTALS = [
    {
        id: 'demo-rental-1',
        title: 'Chung cư mini gần ĐH Duy Tân & Sân bay',
        description: 'Phòng mới 100%, máy lạnh Inverter, cửa sổ thoáng mát, gần đường Nguyễn Văn Linh và ĐH Duy Tân.',
        status: 'AVAILABLE',
        createdAt: '2025-08-15T08:30:00.000Z',
        location: {
            id: 'loc-1',
            address: '145 Nguyễn Văn Linh, Quận Thanh Khê',
            district: 'Thanh Khê',
            city: 'Đà Nẵng',
        },
        images: [
            'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=900&q=80',
        ],
    },
    {
        id: 'demo-rental-2',
        title: 'Phòng trọ cao cấp view Cầu Rồng trung tâm',
        description: 'Đầy đủ nội thất cao cấp, gần sông Hàn, chợ Đống Đa và các trường Đại học trung tâm Hải Châu.',
        status: 'AVAILABLE',
        createdAt: '2025-08-04T09:00:00.000Z',
        location: {
            id: 'loc-2',
            address: '52 Bạch Đằng, Quận Hải Châu',
            district: 'Hải Châu',
            city: 'Đà Nẵng',
        },
        images: [
            'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1448630360428-65456885c650?auto=format&fit=crop&w=900&q=80',
        ],
    },
    {
        id: 'demo-rental-3',
        title: 'Căn hộ Studio ven biển Mỹ Khê',
        description: 'Căn hộ xinh xắn cách biển Mỹ Khê 300m, ban công lộng gió, thích hợp ở ghép hoặc người đi làm.',
        status: 'AVAILABLE',
        createdAt: '2025-07-29T10:20:00.000Z',
        location: {
            id: 'loc-3',
            address: '120 Phạm Văn Đồng, Quận Sơn Trà',
            district: 'Sơn Trà',
            city: 'Đà Nẵng',
        },
        images: [
            'https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=900&q=80',
        ],
    },
    {
        id: 'demo-rental-4',
        title: 'Nhà trọ sinh viên gần ĐH Bách Khoa Đà Nẵng',
        description: 'Phòng rộng rãi, giá rẻ cho sinh viên ĐH Bách Khoa & Sư Phạm, an ninh tốt, giờ giấc tự do.',
        status: 'AVAILABLE',
        createdAt: '2025-08-11T15:40:00.000Z',
        location: {
            id: 'loc-4',
            address: '78 Tôn Đức Thắng, Quận Liên Chiểu',
            district: 'Liên Chiểu',
            city: 'Đà Nẵng',
        },
        images: [
            'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=900&q=80',
        ],
    },
    {
        id: 'demo-rental-5',
        title: 'Phòng trọ studio gần ĐH Y Dược Đà Nẵng',
        description: 'Khu vực yên tĩnh, thoáng mát, đầy đủ tiện nghi máy giặt, điều hòa, chỗ để xe rộng rãi.',
        status: 'AVAILABLE',
        createdAt: '2025-08-18T11:15:00.000Z',
        location: {
            id: 'loc-5',
            address: '35 Lê Văn Hiến, Quận Ngũ Hành Sơn',
            district: 'Ngũ Hành Sơn',
            city: 'Đà Nẵng',
        },
        images: [
            'https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80',
        ],
    },
    {
        id: 'demo-rental-6',
        title: 'Nhà trọ nguyên căn khu sinh thái Hòa Xuân',
        description: 'Phòng mới tinh, thiết kế hiện đại, giếng trời đón sáng, không gian sống xanh sạch đẹp.',
        status: 'AVAILABLE',
        createdAt: '2025-07-21T07:20:00.000Z',
        location: {
            id: 'loc-6',
            address: '68 Nguyễn Phước Lan, Quận Cẩm Lệ',
            district: 'Cẩm Lệ',
            city: 'Đà Nẵng',
        },
        images: [
            'https://images.unsplash.com/photo-1448630360428-65456885c650?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80',
        ],
    },
];

export const DEMO_ROOMS = [
    {
        id: 'demo-room-1',
        rentalId: 'demo-rental-1',
        roomName: 'Phòng 101 - Nguyễn Văn Linh',
        description: 'Phòng đơn full nội thất, máy lạnh Inverter, Wi-Fi tốc độ cao, để xe miễn phí.',
        roomType: 'single',
        price: 3500000,
        sizeM2: 24,
        maxPeople: 2,
        status: 'AVAILABLE',
        createdAt: '2025-08-15T08:30:00.000Z',
        images: [
            'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80',
        ],
        amenities: [
            { id: 'wifi', name: 'Wi‑Fi' },
            { id: 'ac', name: 'Máy lạnh' },
            { id: 'parking', name: 'Chỗ để xe' },
            { id: 'washing', name: 'Máy giặt' },
        ],
        rental: {
            id: 'demo-rental-1',
            title: 'Chung cư mini gần ĐH Duy Tân & Sân bay',
            status: 'AVAILABLE',
            location: {
                address: '145 Nguyễn Văn Linh, Quận Thanh Khê',
                district: 'Thanh Khê',
                city: 'Đà Nẵng',
            },
        },
        title: 'Chung cư mini gần ĐH Duy Tân & Sân bay',
        area: 24,
        thumbnail_url: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80',
    },
    {
        id: 'demo-room-2',
        rentalId: 'demo-rental-2',
        roomName: 'Phòng 204 - Bạch Đằng View Cầu Rồng',
        description: 'Phòng cao cấp view sông Hàn, thích hợp người đi làm & khách du lịch dài hạn.',
        roomType: 'studio',
        price: 4800000,
        sizeM2: 28,
        maxPeople: 2,
        status: 'AVAILABLE',
        createdAt: '2025-08-04T09:00:00.000Z',
        images: [
            'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1448630360428-65456885c650?auto=format&fit=crop&w=900&q=80',
        ],
        amenities: [
            { id: 'wifi', name: 'Wi‑Fi' },
            { id: 'ac', name: 'Máy lạnh' },
            { id: 'balcony', name: 'Ban công' },
        ],
        rental: {
            id: 'demo-rental-2',
            title: 'Phòng trọ cao cấp view Cầu Rồng trung tâm',
            status: 'AVAILABLE',
            location: {
                address: '52 Bạch Đằng, Quận Hải Châu',
                district: 'Hải Châu',
                city: 'Đà Nẵng',
            },
        },
        title: 'Phòng trọ cao cấp view Cầu Rồng trung tâm',
        area: 28,
        thumbnail_url: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=900&q=80',
    },
    {
        id: 'demo-room-3',
        rentalId: 'demo-rental-3',
        roomName: 'Studio BeachView Mỹ Khê',
        description: 'Studio xinh đẹp thoáng đãng, chỉ 3 phút đi bộ ra bãi biển Mỹ Khê.',
        roomType: 'apartment',
        price: 5200000,
        sizeM2: 32,
        maxPeople: 2,
        status: 'AVAILABLE',
        createdAt: '2025-07-29T10:20:00.000Z',
        images: [
            'https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=900&q=80',
        ],
        amenities: [
            { id: 'ac', name: 'Máy lạnh' },
            { id: 'balcony', name: 'Ban công' },
            { id: 'wifi', name: 'Wi‑Fi' },
        ],
        rental: {
            id: 'demo-rental-3',
            title: 'Căn hộ Studio ven biển Mỹ Khê',
            status: 'AVAILABLE',
            location: {
                address: '120 Phạm Văn Đồng, Quận Sơn Trà',
                district: 'Sơn Trà',
                city: 'Đà Nẵng',
            },
        },
        title: 'Căn hộ Studio ven biển Mỹ Khê',
        area: 32,
        thumbnail_url: 'https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=900&q=80',
    },
    {
        id: 'demo-room-4',
        rentalId: 'demo-rental-4',
        roomName: 'Phòng 302 - Tôn Đức Thắng Bách Khoa',
        description: 'Giá rẻ cho sinh viên ĐH Bách Khoa & Sư Phạm, tự do giờ giấc, có camera 24/7.',
        roomType: 'shared',
        price: 2200000,
        sizeM2: 20,
        maxPeople: 2,
        status: 'AVAILABLE',
        createdAt: '2025-08-11T15:40:00.000Z',
        images: [
            'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=900&q=80',
        ],
        amenities: [
            { id: 'ac', name: 'Máy lạnh' },
            { id: 'wifi', name: 'Wi‑Fi' },
            { id: 'parking', name: 'Chỗ để xe' },
        ],
        rental: {
            id: 'demo-rental-4',
            title: 'Nhà trọ sinh viên gần ĐH Bách Khoa Đà Nẵng',
            status: 'AVAILABLE',
            location: {
                address: '78 Tôn Đức Thắng, Quận Liên Chiểu',
                district: 'Liên Chiểu',
                city: 'Đà Nẵng',
            },
        },
        title: 'Nhà trọ sinh viên gần ĐH Bách Khoa Đà Nẵng',
        area: 20,
        thumbnail_url: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80',
    },
    {
        id: 'demo-room-5',
        rentalId: 'demo-rental-5',
        roomName: 'Phòng Studio Ngũ Hành Sơn',
        description: 'Nội thất gỗ hiện đại, máy giặt riêng, giờ giấc tự do.',
        roomType: 'studio',
        price: 3900000,
        sizeM2: 25,
        maxPeople: 2,
        status: 'AVAILABLE',
        createdAt: '2025-08-18T11:15:00.000Z',
        images: [
            'https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80',
        ],
        amenities: [
            { id: 'wifi', name: 'Wi‑Fi' },
            { id: 'ac', name: 'Máy lạnh' },
            { id: 'washing', name: 'Máy giặt' },
        ],
        rental: {
            id: 'demo-rental-5',
            title: 'Phòng trọ studio gần ĐH Y Dược Đà Nẵng',
            status: 'AVAILABLE',
            location: {
                address: '35 Lê Văn Hiến, Quận Ngũ Hành Sơn',
                district: 'Ngũ Hành Sơn',
                city: 'Đà Nẵng',
            },
        },
        title: 'Phòng trọ studio gần ĐH Y Dược Đà Nẵng',
        area: 25,
        thumbnail_url: 'https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=900&q=80',
    },
    {
        id: 'demo-room-6',
        rentalId: 'demo-rental-6',
        roomName: 'Phòng Đơn Hòa Xuân Cẩm Lệ',
        description: 'Không gian sống yên tĩnh, an ninh tốt, phù hợp gia đình trẻ hoặc người đi làm.',
        roomType: 'single',
        price: 2900000,
        sizeM2: 22,
        maxPeople: 2,
        status: 'AVAILABLE',
        createdAt: '2025-07-21T07:20:00.000Z',
        images: [
            'https://images.unsplash.com/photo-1448630360428-65456885c650?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80',
        ],
        amenities: [
            { id: 'wifi', name: 'Wi‑Fi' },
            { id: 'ac', name: 'Máy lạnh' },
            { id: 'parking', name: 'Chỗ để xe' },
        ],
        rental: {
            id: 'demo-rental-6',
            title: 'Nhà trọ nguyên căn khu sinh thái Hòa Xuân',
            status: 'AVAILABLE',
            location: {
                address: '68 Nguyễn Phước Lan, Quận Cẩm Lệ',
                district: 'Cẩm Lệ',
                city: 'Đà Nẵng',
            },
        },
        title: 'Nhà trọ nguyên căn khu sinh thái Hòa Xuân',
        area: 22,
        thumbnail_url: 'https://images.unsplash.com/photo-1448630360428-65456885c650?auto=format&fit=crop&w=900&q=80',
    },
];

export const DEMO_RECOMMENDATIONS = [
    {
        id: 'demo-room-1',
        title: 'Phòng 101 - Nguyễn Văn Linh Thanh Khê',
        description: 'Full nội thất, máy lạnh Inverter, gần ĐH Duy Tân & Sân bay.',
        location: { district: 'Thanh Khê', city: 'Đà Nẵng' },
        images: ['https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80'],
        price: 3500000,
        area: 24,
        amenities: ['Wi‑Fi', 'Máy lạnh', 'Chỗ để xe'],
    },
    {
        id: 'demo-room-2',
        title: 'Phòng 204 - View Cầu Rồng Hải Châu',
        description: 'Phòng cao cấp view sông Hàn, trung tâm Hải Châu.',
        location: { district: 'Hải Châu', city: 'Đà Nẵng' },
        images: ['https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=900&q=80'],
        price: 4800000,
        area: 28,
        amenities: ['Wi‑Fi', 'Máy lạnh', 'Ban công'],
    },
    {
        id: 'demo-room-3',
        title: 'Studio BeachView Sơn Trà',
        description: 'Căn hộ Studio ven biển Mỹ Khê lộng gió.',
        location: { district: 'Sơn Trà', city: 'Đà Nẵng' },
        images: ['https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=900&q=80'],
        price: 5200000,
        area: 32,
        amenities: ['Ban công', 'Máy lạnh', 'Wi‑Fi'],
    },
    {
        id: 'demo-room-4',
        title: 'Phòng 302 - Bách Khoa Liên Chiểu',
        description: 'Phòng giá rẻ cho sinh viên ĐH Bách Khoa & Sư Phạm Đà Nẵng.',
        location: { district: 'Liên Chiểu', city: 'Đà Nẵng' },
        images: ['https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80'],
        price: 2200000,
        area: 20,
        amenities: ['Wi‑Fi', 'Máy lạnh', 'Chỗ để xe'],
    },
];

export function sortDemoRentals(items: typeof DEMO_RENTALS, sort?: string) {
    const list = [...items];
    switch (sort) {
        case 'createdAt_asc':
            return list.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
        case 'title_asc':
            return list.sort((a, b) => a.title.localeCompare(b.title));
        case 'title_desc':
            return list.sort((a, b) => b.title.localeCompare(a.title));
        case 'createdAt_desc':
        default:
            return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
}

export function getDemoRentalById(rentalId: string) {
    return DEMO_RENTALS.find((rental) => rental.id === rentalId);
}

export function getDemoRoomById(roomId: string) {
    return DEMO_ROOMS.find((room) => room.id === roomId);
}

export function filterDemoRentals(items: typeof DEMO_RENTALS, params?: { district?: string; city?: string }) {
    return items.filter((item) => {
        const matchesDistrict = !params?.district || item.location?.district === params.district;
        const matchesCity = !params?.city || item.location?.city === params.city;
        return matchesDistrict && matchesCity;
    });
}

export function buildDemoPagination(page: number, limit: number, total: number) {
    const totalPages = Math.max(1, Math.ceil(total / limit));
    return {
        page: Math.min(page, totalPages),
        limit,
        total,
        totalPages,
        pages: totalPages,
    };
}
