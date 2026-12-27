import { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Header, Footer } from '@/app/features/home/components';
import {
    ArrowLeft,
    Clock,
    Share2,
    Check,
    BookOpen,
    ArrowRight,
} from 'lucide-react';
import { ImageWithFallback } from '@/app/components/ImageWithFallback';
import { T } from '@/app/components/T';
import { getPublicBlogPostBySlugRequest, type BlogPostItem } from '@/lib/api';
import {
    BlogLeftRail,
    BlogRightRail,
    BlogBottomBanner,
    estimateReadingMinutes,
} from './components';

export function BlogDetailPage() {
    const navigate = useNavigate();
    const { t, i18n } = useTranslation();
    const { slug } = useParams();
    const [post, setPost] = useState<BlogPostItem | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [copied, setCopied] = useState(false);

    const [lastFetchedSlug, setLastFetchedSlug] = useState<string>('');
    const loading = !!slug && lastFetchedSlug !== slug;

    const fetchPost = useCallback(async () => {
        if (!slug) return;
        try {
            const res = await getPublicBlogPostBySlugRequest(slug);
            setPost(res.data);
            setError(null);
        } catch (err) {
            setPost(null);
            setError(err instanceof Error ? err.message : t('pub.blog.loadError'));
        } finally {
            setLastFetchedSlug(slug);
        }
    }, [slug, t]);

    useEffect(() => {
        fetchPost();
    }, [fetchPost]);

    const publishedAt = post?.publishedAt
        ? new Date(post.publishedAt).toLocaleDateString(i18n.language?.toLowerCase().startsWith('en') ? 'en-US' : 'vi-VN')
        : '';

    const readingMinutes = useMemo(() => {
        if (!post?.content) return 1;
        return estimateReadingMinutes(post.content);
    }, [post?.content]);

    const handleCopyLink = async () => {
        try {
            await navigator.clipboard.writeText(window.location.href);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            // Clipboard access may be blocked in non-HTTPS contexts
        }
    };

    return (
        <div className="min-h-dvh bg-background text-foreground flex flex-col font-sans">
            <Header onLogin={() => navigate('/login')} onRegister={() => navigate('/register')} />

            <main className="max-w-[1380px] mx-auto px-4 sm:px-6.5 py-6 sm:py-8 flex-1 w-full">
                <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_280px] xl:grid-cols-[248px_minmax(0,1fr)_280px] gap-6 items-start">
                    {/* Center Stage: Blog Article Content */}
                    <section
                        aria-label={t('pub.blog.articleAria')}
                        className="order-1 xl:order-2 min-w-0"
                    >
                        <div className="flex items-center justify-between gap-3 mb-4">
                            <button
                                type="button"
                                onClick={() => navigate('/blog')}
                                className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                            >
                                <ArrowLeft className="w-4 h-4" />
                                <span>{t('pub.blog.backToBlog')}</span>
                            </button>

                            {post && (
                                <button
                                    type="button"
                                    onClick={handleCopyLink}
                                    className="h-8 px-3 rounded-lg border border-border bg-card hover:bg-muted text-xs font-medium text-foreground inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                                >
                                    {copied ? (
                                        <>
                                            <Check className="w-3.5 h-3.5 text-positive" />
                                            <span>{t('pub.common.copied')}</span>
                                        </>
                                    ) : (
                                        <>
                                            <Share2 className="w-3.5 h-3.5 text-primary" />
                                            <span>{t('pub.blog.shareArticle')}</span>
                                        </>
                                    )}
                                </button>
                            )}
                        </div>

                        {loading ? (
                            <div className="bg-card border border-border rounded-xl p-6 sm:p-8 space-y-4 animate-pulse">
                                <div className="h-8 bg-muted rounded w-3/4" />
                                <div className="h-4 bg-muted rounded w-1/2" />
                                <div className="aspect-[16/9] bg-muted rounded-lg" />
                                <div className="h-4 bg-muted rounded w-full" />
                                <div className="h-4 bg-muted rounded w-5/6" />
                            </div>
                        ) : error ? (
                            <div className="py-14 text-center border border-dashed border-border rounded-xl bg-card p-6">
                                <p className="text-base text-muted-foreground mb-0">{error}</p>
                                <button
                                    type="button"
                                    onClick={() => navigate('/blog')}
                                    className="mt-3 text-sm text-primary font-semibold hover:underline cursor-pointer"
                                >
                                    {t('pub.blog.viewAllPosts')}
                                </button>
                            </div>
                        ) : post ? (
                            <article className="bg-card border border-border rounded-xl p-5 sm:p-8 lg:p-9 space-y-6">
                                <header className="space-y-2.5">
                                    <h1 className="text-xl sm:text-2xl lg:text-[1.75rem] font-semibold text-foreground leading-snug mb-0">
                                        <T>{post.title}</T>
                                    </h1>
                                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm text-muted-foreground">
                                        <span className="font-medium text-primary">
                                            {post.category?.name ? <T>{post.category.name}</T> : t('pub.blog.defaultCategory')}
                                        </span>
                                        <span>·</span>
                                        {publishedAt && (
                                            <>
                                                <span>{publishedAt}</span>
                                                <span>·</span>
                                            </>
                                        )}
                                        <span>{post.author?.fullName || 'RentMate'}</span>
                                        <span>·</span>
                                        <span className="inline-flex items-center gap-1">
                                            <Clock className="w-3.5 h-3.5" />
                                            {t('pub.blog.readingMinutes', { minutes: readingMinutes })}
                                        </span>
                                    </div>
                                </header>

                                {post.coverImageUrl && (
                                    <div className="overflow-hidden rounded-lg bg-muted">
                                        <ImageWithFallback
                                            src={post.coverImageUrl}
                                            alt={post.title}
                                            className="w-full aspect-[16/9] object-cover"
                                        />
                                    </div>
                                )}

                                {post.excerpt && (
                                    <p className="text-base sm:text-lg text-muted-foreground leading-relaxed font-medium mb-0">
                                        <T>{post.excerpt}</T>
                                    </p>
                                )}

                                <div className="max-w-[70ch] text-base text-foreground whitespace-pre-wrap leading-[1.75]">
                                    <T>{post.content}</T>
                                </div>

                                {post.tags.length > 0 && (
                                    <div className="flex flex-wrap items-center gap-1.5 pt-5 border-t border-border">
                                        {post.tags.map((tag) => (
                                            <button
                                                key={tag.id}
                                                type="button"
                                                onClick={() => navigate(`/blog?search=${encodeURIComponent(tag.name)}`)}
                                                className="text-xs px-2.5 py-1 rounded-full bg-muted hover:bg-primary-soft hover:text-primary text-muted-foreground transition-colors cursor-pointer"
                                            >
                                                #<T>{tag.name}</T>
                                            </button>
                                        ))}
                                    </div>
                                )}

                                <footer className="pt-5 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                    <button
                                        type="button"
                                        onClick={() => navigate('/blog')}
                                        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-foreground hover:text-primary transition-colors cursor-pointer"
                                    >
                                        <BookOpen className="w-4 h-4 text-primary" />
                                        <span>{t('pub.blog.moreArticles')}</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => navigate('/rooms')}
                                        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-primary hover:text-primary-hover transition-colors cursor-pointer"
                                    >
                                        <span>{t('pub.blog.findSuitableRoom')}</span>
                                        <ArrowRight className="w-4 h-4" />
                                    </button>
                                </footer>
                            </article>
                        ) : null}
                    </section>

                    {/* Left Flanking Rail: Topics & External Ad Banners */}
                    <aside
                        aria-label={t('pub.blog.leftRailAria')}
                        className="order-3 xl:order-1 xl:sticky xl:top-20"
                    >
                        <BlogLeftRail />
                    </aside>

                    {/* Right Flanking Rail: Quick Room Search & External Ad Banners */}
                    <aside
                        aria-label={t('pub.blog.rightRailAria')}
                        className="order-2 xl:order-3 lg:sticky lg:top-20"
                    >
                        <BlogRightRail />
                    </aside>
                </div>

                {/* Bottom Leaderboard Ad Banner */}
                <BlogBottomBanner />
            </main>

            <Footer />
        </div>
    );
}
