import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    ArrowRight,
    Building2,
    Home,
    MapPin,
    Sparkles,
    Users,
    type LucideIcon,
} from 'lucide-react';

type Category = {
    id: string;
    label: string;
    note: string;
    icon: LucideIcon;
    items: Array<{ label: string; note: string; path: string; icon: LucideIcon }>;
};

const CATEGORIES: Category[] = [
    {
        id: 'rooms',
        label: 'Tìm phòng',
        note: 'Chọn kiểu phòng phù hợp',
        icon: Home,
        items: [
            { label: 'Phòng đơn', note: 'Riêng tư, gọn gàng', path: '/rooms?roomType=single', icon: Home },
            { label: 'Phòng đôi', note: 'Chia sẻ chi phí', path: '/rooms?roomType=double', icon: Users },
            { label: 'Studio', note: 'Không gian độc lập', path: '/rooms?roomType=studio', icon: Sparkles },
            { label: 'Căn hộ', note: 'Đầy đủ tiện nghi', path: '/rooms?roomType=apartment', icon: Building2 },
        ],
    },
    {
        id: 'building',
        label: 'Tòa nhà & căn hộ',
        note: 'Sống tiện nghi hơn',
        icon: Building2,
        items: [
            { label: 'Căn hộ mini', note: 'Tối ưu cho người đi làm', path: '/rooms?roomType=apartment', icon: Building2 },
            { label: 'Studio riêng', note: 'Riêng tư, đủ dùng', path: '/rooms?roomType=studio', icon: Sparkles },
            { label: 'Xem tất cả phòng', note: 'Mở danh sách đầy đủ', path: '/rooms', icon: ArrowRight },
        ],
    },
    {
        id: 'roommate',
        label: 'Tìm bạn ở ghép',
        note: 'Hợp gu để ở lâu dài',
        icon: Users,
        items: [
            { label: 'Tìm người ở ghép', note: 'Bắt đầu ghép cặp', path: '/roommate', icon: Users },
            { label: 'Hồ sơ tương thích', note: 'Xem đề xuất phù hợp', path: '/roommate', icon: Sparkles },
        ],
    },
    {
        id: 'areas',
        label: 'Theo khu vực',
        note: 'Bắt đầu từ nơi bạn thích',
        icon: MapPin,
        items: [
            { label: 'Hải Châu', note: 'Trung tâm thành phố', path: '/rooms?district=Hải%20Châu', icon: MapPin },
            { label: 'Sơn Trà', note: 'Gần biển, nhiều tiện ích', path: '/rooms?district=Sơn%20Trà', icon: MapPin },
            { label: 'Ngũ Hành Sơn', note: 'Thoáng và nhiều lựa chọn', path: '/rooms?district=Ngũ%20Hành%20Sơn', icon: MapPin },
        ],
    },
];

export function CategoryHierarchy() {
    const navigate = useNavigate();
    const [activeId, setActiveId] = useState(CATEGORIES[0].id);
    const activeCategory = CATEGORIES.find((category) => category.id === activeId) ?? CATEGORIES[0];
    const ActiveIcon = activeCategory.icon;

    return (
        <section className="border-y border-[#e8e0d7] bg-[#f5efe8] py-10 sm:py-14" aria-labelledby="category-heading">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                    <div>
                        <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-primary">Khám phá theo nhu cầu</p>
                        <h2 id="category-heading" className="font-heading text-2xl font-extrabold tracking-tight text-[#241d2b] sm:text-3xl">
                            Bạn đang tìm điều gì?
                        </h2>
                    </div>
                    <button
                        type="button"
                        onClick={() => navigate('/rooms')}
                        className="group inline-flex items-center gap-1.5 self-start text-sm font-bold text-primary hover:text-primary-hover sm:self-auto"
                    >
                        Xem tất cả phòng
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </button>
                </div>

                <div className="grid gap-5 lg:grid-cols-[minmax(250px,0.8fr)_minmax(0,1.6fr)]">
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-1" role="tablist" aria-label="Danh mục chính">
                        {CATEGORIES.map((category) => {
                            const Icon = category.icon;
                            const isActive = category.id === activeId;
                            return (
                                <button
                                    key={category.id}
                                    type="button"
                                    role="tab"
                                    aria-selected={isActive}
                                    onClick={() => setActiveId(category.id)}
                                    className={`flex min-h-20 items-center gap-3 rounded-xl border px-3 py-3 text-left transition-all sm:px-4 lg:min-h-0 ${isActive
                                        ? 'border-primary bg-primary text-white shadow-[0_10px_24px_-12px_rgba(76,42,97,0.7)]'
                                        : 'border-[#e2d8ce] bg-white/75 text-[#433b45] hover:-translate-y-0.5 hover:border-[#b999c9] hover:bg-white'
                                    }`}
                                >
                                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${isActive ? 'bg-white/15' : 'bg-[#eee5f2] text-primary'}`}>
                                        <Icon className="h-5 w-5" />
                                    </span>
                                    <span className="min-w-0">
                                        <span className="block truncate text-sm font-extrabold">{category.label}</span>
                                        <span className={`mt-0.5 block truncate text-xs ${isActive ? 'text-white/70' : 'text-[#817681]'}`}>{category.note}</span>
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    <div className="rounded-2xl border border-[#e2d8ce] bg-white p-5 shadow-[0_14px_40px_-28px_rgba(45,31,53,0.55)] sm:p-6" role="tabpanel">
                        <div className="mb-5 flex items-start gap-3">
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f1e7f4] text-primary">
                                <ActiveIcon className="h-5 w-5" />
                            </span>
                            <div>
                                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#a184ae]">{activeCategory.label}</p>
                                <p className="mt-1 text-sm text-[#6b616d]">{activeCategory.note}. Chọn một nhánh để bắt đầu.</p>
                            </div>
                        </div>
                        <div className="grid gap-2 sm:grid-cols-2">
                            {activeCategory.items.map((item) => {
                                const ItemIcon = item.icon;
                                return (
                                    <button
                                        key={item.label}
                                        type="button"
                                        onClick={() => navigate(item.path)}
                                        className="group flex items-center justify-between gap-3 rounded-xl border border-[#eee8e2] bg-[#fcfaf8] px-4 py-3.5 text-left transition-all hover:-translate-y-0.5 hover:border-[#c6a8d0] hover:bg-[#f9f3fb] hover:shadow-sm"
                                    >
                                        <span className="flex min-w-0 items-center gap-3">
                                            <ItemIcon className="h-4 w-4 shrink-0 text-primary" />
                                            <span className="min-w-0">
                                                <span className="block truncate text-sm font-bold text-[#342b37]">{item.label}</span>
                                                <span className="mt-0.5 block truncate text-xs text-[#8b818c]">{item.note}</span>
                                            </span>
                                        </span>
                                        <ArrowRight className="h-4 w-4 shrink-0 text-[#b7aaba] transition-transform group-hover:translate-x-1 group-hover:text-primary" />
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
