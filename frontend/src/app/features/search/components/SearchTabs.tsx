import { useState } from 'react';
import { Search, Image } from 'lucide-react';
import { useTranslation } from 'react-i18next';

type SearchTabValue = 'text' | 'image';

interface SearchTabsProps {
    defaultTab?: SearchTabValue;
    onTabChange?: (tab: SearchTabValue) => void;
    // Show "Tìm bằng hình ảnh" tab (tenant/VIP only).
    showImageTab?: boolean;
    children: (activeTab: SearchTabValue, setActiveTab: (tab: SearchTabValue) => void) => React.ReactNode;
}

interface TabButtonProps {
    value: SearchTabValue;
    activeTab: SearchTabValue;
    onClick: (value: SearchTabValue) => void;
    icon: React.ReactNode;
    label: string;
}

function TabButton({ value, activeTab, onClick, icon, label }: TabButtonProps) {
    const isActive = activeTab === value;

    return (
        <button
            onClick={() => onClick(value)}
            type="button"
            className={`flex items-center justify-center gap-1.5 h-8 px-3.5 rounded-md text-xs sm:text-sm font-medium transition-colors cursor-pointer active:scale-[0.98] ${
                isActive
                    ? 'bg-card text-foreground font-semibold'
                    : 'text-muted-foreground hover:text-foreground'
            }`}
        >
            {icon}
            <span>{label}</span>
        </button>
    );
}

export function SearchTabs({ defaultTab = 'text', onTabChange, showImageTab = true, children }: SearchTabsProps) {
    const [activeTab, setActiveTab] = useState<SearchTabValue>(defaultTab);
    const { t } = useTranslation();

    const handleTabChange = (tab: SearchTabValue) => {
        setActiveTab(tab);
        onTabChange?.(tab);
    };

    return (
        <div className="w-full">
            {showImageTab && (
                <div className="flex justify-center mb-4">
                    <div className="inline-flex bg-muted/70 p-0.5 rounded-lg">
                        <TabButton
                            value="text"
                            activeTab={activeTab}
                            onClick={handleTabChange}
                            icon={<Search className="w-3.5 h-3.5" />}
                            label={t('search.tabText')}
                        />
                        <TabButton
                            value="image"
                            activeTab={activeTab}
                            onClick={handleTabChange}
                            icon={<Image className="w-3.5 h-3.5" />}
                            label={t('search.tabImage')}
                        />
                    </div>
                </div>
            )}

            {/* Tab Content */}
            {children(showImageTab ? activeTab : 'text', handleTabChange)}
        </div>
    );
}
