import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Tag } from 'lucide-react';
import { getBlogQuickTopics, getLeftRailAds } from './blog-static-data';
import { BlogAdCard } from './BlogAdCard';

interface BlogLeftRailProps {
    activeSearch?: string;
    onSelectTopic?: (keyword: string) => void;
}

export function BlogLeftRail({
    activeSearch = '',
    onSelectTopic,
}: BlogLeftRailProps) {
    const navigate = useNavigate();
    const { t } = useTranslation();

    const quickTopics = useMemo(() => getBlogQuickTopics(t), [t]);
    const leftRailAds = useMemo(() => getLeftRailAds(t), [t]);

    const handleTopicClick = (keyword: string) => {
        if (onSelectTopic) {
            onSelectTopic(keyword);
            return;
        }
        navigate(keyword ? `/blog?search=${encodeURIComponent(keyword)}` : '/blog');
    };

    const normalizedSearch = activeSearch.trim().toLowerCase();

    return (
        <div className="space-y-4">
            {/* Topic Quick Filters */}
            <section
                aria-label={t('pub.blog.topicsAria')}
                className="bg-card border border-border rounded-xl p-4"
            >
                <div className="flex items-center gap-2 mb-3">
                    <Tag className="w-4 h-4 text-primary shrink-0" />
                    <h2 className="text-sm font-semibold text-foreground m-0">
                        {t('pub.blog.featuredTopics')}
                    </h2>
                </div>
                <div className="flex flex-wrap xl:flex-col gap-1.5">
                    {quickTopics.map((topic) => {
                        const isActive =
                            topic.keyword === ''
                                ? normalizedSearch === ''
                                : normalizedSearch === topic.keyword.toLowerCase();
                        return (
                            <button
                                key={topic.keyword || 'all'}
                                type="button"
                                onClick={() => handleTopicClick(topic.keyword)}
                                className={`text-left px-3 py-1.5 rounded-lg text-xs sm:text-[13px] font-medium transition-colors cursor-pointer ${
                                    isActive
                                        ? 'bg-primary-soft text-primary font-semibold'
                                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                }`}
                            >
                                {topic.label}
                            </button>
                        );
                    })}
                </div>
            </section>

            {/* Left Mock External Ad Banners */}
            {leftRailAds.map((ad) => (
                <BlogAdCard key={ad.id} ad={ad} />
            ))}
        </div>
    );
}
