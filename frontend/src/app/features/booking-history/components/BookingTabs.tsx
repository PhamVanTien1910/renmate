import { BOOKING_TABS, type BookingTabValue } from '../constants';

interface BookingTabsProps {
    activeTab: BookingTabValue;
    onTabChange: (tab: BookingTabValue) => void;
}

export function BookingTabs({ activeTab, onTabChange }: BookingTabsProps) {
    return (
        <div className="flex gap-1 mb-6.5 border-b border-border">
            {BOOKING_TABS.map((tab) => (
                <button
                    key={tab.value}
                    onClick={() => onTabChange(tab.value)}
                    className={`h-10 px-4 -mb-px text-sm border-b-2 transition-colors ${activeTab === tab.value
                            ? 'border-primary text-foreground font-medium'
                            : 'border-transparent text-muted-foreground hover:text-foreground'
                        }`}
                >
                    {tab.label}
                </button>
            ))}
        </div>
    );
}
