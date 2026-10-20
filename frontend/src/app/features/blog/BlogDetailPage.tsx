import { useEffect, useState, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Header, Footer } from '@/app/features/home/components';
import { ArrowLeft } from 'lucide-react';
import { ImageWithFallback } from '@/app/components/ImageWithFallback';
import { getPublicBlogPostBySlugRequest, type BlogPostItem } from '@/lib/api';

export function BlogDetailPage() {
    const navigate = useNavigate();
    const { slug } = useParams();
    const [post, setPost] = useState<BlogPostItem | null>(null);
    const [error, setError] = useState<string | null>(null);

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
            setError(err instanceof Error ? err.message : 'Không tải được bài viết');
        } finally {
            setLastFetchedSlug(slug);
        }
    }, [slug]);

    useEffect(() => {
        fetchPost();
    }, [fetchPost]);

    const publishedAt = post?.publishedAt ? new Date(post.publishedAt).toLocaleDateString('vi-VN') : '';

    return (
        <div className="min-h-dvh bg-background">
            <Header onLogin={() => navigate('/login')} onRegister={() => navigate('/register')} />

            <main className="max-w-3xl mx-auto px-4 sm:px-6.5 py-10.5">
                <button
                    type="button"
                    onClick={() => navigate('/blog')}
                    className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6.5 cursor-pointer"
                >
                    <ArrowLeft className="w-4 h-4" />
                    Quay lại blog
                </button>

                {loading ? (
                    <div className="space-y-4 animate-pulse">
                        <div className="h-8 bg-muted rounded w-3/4" />
                        <div className="h-4 bg-muted rounded w-1/2" />
                        <div className="aspect-[16/10] bg-muted rounded-lg" />
                        <div className="h-4 bg-muted rounded w-full" />
                        <div className="h-4 bg-muted rounded w-5/6" />
                    </div>
                ) : error ? (
                    <div className="py-10.5 text-center border border-dashed border-border rounded-lg bg-card">
                        <p className="text-base text-muted-foreground mb-0">{error}</p>
                        <button
                            type="button"
                            onClick={() => navigate('/blog')}
                            className="mt-2.5 text-sm text-primary font-medium hover:underline cursor-pointer"
                        >
                            Xem danh sách bài viết
                        </button>
                    </div>
                ) : post ? (
                    <article className="space-y-6.5">
                        <div>
                            <h1 className="text-2xl font-semibold text-foreground mb-0">{post.title}</h1>
                            <p className="text-sm text-muted-foreground mt-1.5 mb-0">
                                {post.category?.name || 'Tin tức'}
                                {' · '}
                                {publishedAt && `${publishedAt} · `}
                                {post.author?.fullName || 'RentMate'}
                            </p>
                        </div>

                        {post.coverImageUrl && (
                            <div className="overflow-hidden rounded-lg bg-muted">
                                <ImageWithFallback
                                    src={post.coverImageUrl}
                                    alt={post.title}
                                    className="w-full aspect-[16/10] object-cover"
                                />
                            </div>
                        )}

                        {post.excerpt && (
                            <p className="text-lg text-muted-foreground mb-0">{post.excerpt}</p>
                        )}

                        <div className="max-w-none text-base text-foreground whitespace-pre-wrap">
                            {post.content}
                        </div>

                        {post.tags.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5">
                                {post.tags.map((tag) => (
                                    <span key={tag.id} className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                                        #{tag.name}
                                    </span>
                                ))}
                            </div>
                        )}
                    </article>
                ) : null}
            </main>

            <Footer />
        </div>
    );
}
