import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Search, X, ChevronLeft, ChevronRight, BookOpen, ArrowRight } from 'lucide-react';
import { Header, Footer } from '@/app/features/home/components';
import { ImageWithFallback } from '@/app/components/ImageWithFallback';
import { T } from '@/app/components/T';
import { getPublicBlogPostsRequest, type BlogPostItem } from '@/lib/api';

const PAGE_SIZE = 9;

export function BlogListPage() {
    const navigate = useNavigate();
    const { t } = useTranslation();
    const [searchParams, setSearchParams] = useSearchParams();
    const search = searchParams.get('search') || '';
    const pageFromUrl = Math.max(1, parseInt(searchParams.get('page') || '1', 10));

    const [loading, setLoading] = useState(true);
    const [posts, setPosts] = useState<BlogPostItem[]>([]);
    const [pagination, setPagination] = useState({ page: 1, limit: PAGE_SIZE, total: 0, totalPages: 1 });
    const [draftSearch, setDraftSearch] = useState(search);

    useEffect(() => {
        setDraftSearch(search);
    }, [search]);

    useEffect(() => {
        setLoading(true);
        getPublicBlogPostsRequest({
            page: pageFromUrl,
            limit: PAGE_SIZE,
            search: search || undefined,
        })
            .then((res) => {
                setPosts(res.data || []);
                setPagination(res.pagination || { page: 1, limit: PAGE_SIZE, total: 0, totalPages: 1 });
            })
            .catch(() => {
                setPosts([]);
                setPagination((p) => ({ ...p, total: 0, totalPages: 1 }));
            })
            .finally(() => setLoading(false));
    }, [pageFromUrl, search]);

    const updateParams = (updates: { page?: number; search?: string }) => {
        const next = new URLSearchParams(searchParams);
        if (updates.search !== undefined) {
            const value = updates.search.trim();
            if (value) next.set('search', value);
            else next.delete('search');
        }
        if (updates.page !== undefined) {
            if (updates.page > 1) next.set('page', String(updates.page));
            else next.delete('page');
        }
        setSearchParams(next);
    };

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        updateParams({ search: draftSearch, page: 1 });
    };

    const goToPage = (nextPage: number) => {
        if (nextPage < 1 || nextPage > pagination.totalPages) return;
        updateParams({ page: nextPage });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const headerText = useMemo(() => {
        if (search) return t('pub.blog.resultsFor', { search });
        return t('pub.blog.title');
    }, [search, t]);

    return (
        <div className="min-h-dvh bg-background text-foreground flex flex-col font-sans">
            <Header onLogin={() => navigate('/login')} onRegister={() => navigate('/register')} />

            <main className="max-w-7xl mx-auto px-4 sm:px-6.5 py-8 flex-1 w-full">
                {/* Clean golden ratio title bar */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
                    <div>
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary-soft text-primary text-xs font-semibold mb-2">
                            <BookOpen className="w-3.5 h-3.5" />
                            <span>{t('pub.blog.badge')}</span>
                        </div>
                        <h1 className="text-xl sm:text-[1.375rem] font-semibold tracking-tight text-foreground m-0">
                            {headerText}
                        </h1>
                        <p className="text-xs sm:text-sm text-muted-foreground mt-1 mb-0 max-w-xl leading-relaxed">
                            {t('pub.blog.subtitle')}
                        </p>
                    </div>

                    <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 w-full sm:w-auto shrink-0">
                        <div className="relative w-full sm:w-72">
                            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                                value={draftSearch}
                                onChange={(e) => setDraftSearch(e.target.value)}
                                placeholder={t('pub.blog.searchPlaceholder')}
                                aria-label={t('pub.blog.searchPlaceholder')}
                                className="w-full h-8.5 pl-9 pr-8 rounded-lg border border-input bg-card text-xs sm:text-sm text-foreground focus:outline-none focus:border-primary transition-colors"
                            />
                            {draftSearch && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setDraftSearch('');
                                        updateParams({ search: '', page: 1 });
                                    }}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                                    title={t('pub.blog.clearSearch')}
                                >
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            )}
                        </div>
                        <button
                            type="submit"
                            className="h-8.5 px-3.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer shrink-0"
                        >
                            {t('search.search')}
                        </button>
                    </form>
                </div>

                {loading ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {Array.from({ length: 6 }).map((_, i) => (
                            <div key={i} data-ui className="bg-card border border-border rounded-xl overflow-hidden">
                                <div className="aspect-[16/10] bg-muted/70" />
                                <div className="p-5 space-y-3">
                                    <div className="h-4 bg-muted/80 rounded w-1/3" />
                                    <div className="h-5 bg-muted rounded w-4/5" />
                                    <div className="h-4 bg-muted/60 rounded w-full" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : posts.length === 0 ? (
                    <div data-ui className="py-16 text-center rounded-xl border border-dashed border-border bg-card p-6">
                        <p className="text-sm sm:text-base text-muted-foreground m-0">{t('pub.blog.noResults')}</p>
                        <button
                            type="button"
                            onClick={() => updateParams({ search: '', page: 1 })}
                            className="mt-3 text-xs sm:text-sm text-primary font-semibold hover:text-primary-hover transition-colors cursor-pointer"
                        >
                            {t('pub.blog.viewAllPosts')}
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {posts.map((post) => (
                            <article
                                key={post.id}
                                data-ui
                                onClick={() => navigate(`/blog/${post.slug}`)}
                                className="bg-card border border-border rounded-xl overflow-hidden hover:border-primary/40 transition-colors cursor-pointer group flex flex-col"
                            >
                                <div className="aspect-[16/10] overflow-hidden bg-muted relative">
                                    <ImageWithFallback
                                        src={post.coverImageUrl || ''}
                                        alt={post.title}
                                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                                    />
                                    {post.category?.name && (
                                        <span className="absolute top-3 left-3 bg-card text-foreground text-[11px] font-semibold px-2.5 py-0.5 rounded-md">
                                            <T>{post.category.name}</T>
                                        </span>
                                    )}
                                </div>
                                <div className="p-5 flex-1 flex flex-col">
                                    <h2 className="text-base sm:text-lg font-semibold text-foreground group-hover:text-primary transition-colors line-clamp-2 leading-snug m-0">
                                        <T>{post.title}</T>
                                    </h2>
                                    <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2 mt-2 mb-4 leading-relaxed flex-1 m-0">
                                        <T>{post.excerpt || post.content.slice(0, 120) + '...'}</T>
                                    </p>
                                    <div className="flex items-center justify-between pt-2">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            {post.tags.slice(0, 2).map((tag) => (
                                                <span key={tag.id} className="text-[11px] px-2 py-0.5 rounded-md bg-muted text-muted-foreground font-medium">
                                                    #<T>{tag.name}</T>
                                                </span>
                                            ))}
                                        </div>
                                        <span className="text-xs font-semibold text-primary group-hover:translate-x-0.5 transition-transform inline-flex items-center gap-1">
                                            {t('pub.blog.readMore')}
                                            <ArrowRight className="w-3 h-3" />
                                        </span>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                )}

                {pagination.totalPages > 1 && (
                    <div className="flex items-center justify-center gap-3 mt-10">
                        <button
                            type="button"
                            onClick={() => goToPage(pagination.page - 1)}
                            className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-border bg-card text-xs sm:text-sm font-semibold text-foreground hover:bg-muted transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                            disabled={pagination.page <= 1}
                        >
                            <ChevronLeft className="w-3.5 h-3.5" />
                            <span>{t('pub.common.prev')}</span>
                        </button>
                        <span className="text-xs sm:text-sm text-muted-foreground tabular-nums">
                            {t('browse.pageInfo', { page: pagination.page, total: pagination.totalPages })}
                        </span>
                        <button
                            type="button"
                            onClick={() => goToPage(pagination.page + 1)}
                            className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-border bg-card text-xs sm:text-sm font-semibold text-foreground hover:bg-muted transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                            disabled={pagination.page >= pagination.totalPages}
                        >
                            <span>{t('pub.common.next')}</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                    </div>
                )}
            </main>

            <Footer />
        </div>
    );
}
