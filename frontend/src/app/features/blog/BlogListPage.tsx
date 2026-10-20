import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Header, Footer } from '@/app/features/home/components';
import { ImageWithFallback } from '@/app/components/ImageWithFallback';
import { getPublicBlogPostsRequest, type BlogPostItem } from '@/lib/api';

const PAGE_SIZE = 9;

export function BlogListPage() {
    const navigate = useNavigate();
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
        if (search) return `Kết quả cho "${search}"`;
        return 'Blog & tin tức';
    }, [search]);

    return (
        <div className="min-h-dvh bg-background">
            <Header onLogin={() => navigate('/login')} onRegister={() => navigate('/register')} />

            <main className="max-w-6xl mx-auto px-4 sm:px-6.5 py-10.5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-6.5">
                    <div>
                        <h1 className="text-2xl font-semibold text-foreground mb-1.5">{headerText}</h1>
                        <p className="text-base text-muted-foreground mb-0">Khám phá bài viết, kinh nghiệm và tin tức phòng trọ.</p>
                    </div>
                    <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 w-full sm:w-auto">
                        <input
                            value={draftSearch}
                            onChange={(e) => setDraftSearch(e.target.value)}
                            placeholder="Tìm bài viết..."
                            aria-label="Tìm bài viết"
                            className="w-full sm:w-72 h-8 px-2.5 rounded-md border border-input bg-card text-sm text-foreground focus:outline-none focus:border-primary"
                        />
                        <button
                            type="submit"
                            className="h-8 px-3 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-hover transition-colors cursor-pointer"
                        >
                            Tìm
                        </button>
                    </form>
                </div>

                {loading ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {Array.from({ length: 6 }).map((_, i) => (
                            <div key={i} className="bg-card border border-border rounded-lg overflow-hidden animate-pulse">
                                <div className="aspect-[16/10] bg-muted" />
                                <div className="p-5 space-y-2.5">
                                    <div className="h-5 bg-muted rounded w-3/4" />
                                    <div className="h-4 bg-muted rounded w-5/6" />
                                    <div className="h-4 bg-muted rounded w-2/3" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : posts.length === 0 ? (
                    <div className="py-10.5 text-center rounded-lg border border-dashed border-border bg-card">
                        <p className="text-base text-muted-foreground mb-0">Chưa có bài viết phù hợp.</p>
                        <button
                            type="button"
                            onClick={() => updateParams({ search: '', page: 1 })}
                            className="mt-2.5 text-sm text-primary font-medium hover:underline cursor-pointer"
                        >
                            Xem tất cả bài viết
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {posts.map((post) => (
                            <article
                                key={post.id}
                                onClick={() => navigate(`/blog/${post.slug}`)}
                                className="bg-card border border-border rounded-lg overflow-hidden hover:border-primary/30 transition-colors cursor-pointer"
                            >
                                <div className="aspect-[16/10] overflow-hidden bg-muted">
                                    <ImageWithFallback
                                        src={post.coverImageUrl || ''}
                                        alt={post.title}
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                                <div className="p-5">
                                    <h2 className="text-lg font-semibold text-foreground mb-1 line-clamp-2">
                                        {post.title}
                                    </h2>
                                    <p className="text-sm text-muted-foreground mb-2.5">
                                        {post.category?.name || 'Tin tức'}
                                    </p>
                                    <p className="text-base text-muted-foreground line-clamp-3 mb-4">
                                        {post.excerpt || post.content.slice(0, 120) + '...'}
                                    </p>
                                    <div className="flex flex-wrap items-center gap-2">
                                        {post.tags.slice(0, 3).map((tag) => (
                                            <span key={tag.id} className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                                                #{tag.name}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                )}

                {pagination.totalPages > 1 && (
                    <div className="flex items-center justify-center gap-2.5 mt-10.5">
                        <button
                            type="button"
                            onClick={() => goToPage(pagination.page - 1)}
                            className="h-8 px-3 rounded-md border border-input bg-card text-sm font-medium text-foreground hover:bg-muted transition-colors disabled:text-muted-subtle disabled:hover:bg-card cursor-pointer disabled:cursor-not-allowed"
                            disabled={pagination.page <= 1}
                        >
                            Trước
                        </button>
                        <span className="text-sm text-muted-foreground tabular-nums">
                            Trang {pagination.page} / {pagination.totalPages}
                        </span>
                        <button
                            type="button"
                            onClick={() => goToPage(pagination.page + 1)}
                            className="h-8 px-3 rounded-md border border-input bg-card text-sm font-medium text-foreground hover:bg-muted transition-colors disabled:text-muted-subtle disabled:hover:bg-card cursor-pointer disabled:cursor-not-allowed"
                            disabled={pagination.page >= pagination.totalPages}
                        >
                            Sau
                        </button>
                    </div>
                )}
            </main>

            <Footer />
        </div>
    );
}
