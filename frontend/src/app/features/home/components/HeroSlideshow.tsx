import { useState, useEffect } from 'react';
import { ImageWithFallback } from '@/app/components/ImageWithFallback';
import type { PublicRental } from '@/lib/api';

const SLIDE_INTERVAL_MS = 5000;

interface HeroSlideshowProps {
    /** Rental images for background slides (from API). If empty, one placeholder slide. */
    rentals: PublicRental[];
    /** Search form or any content to overlay in the center */
    children: React.ReactNode;
    customImageUrl?: string;
    ctaText?: string;
    ctaLink?: string;
}

export function HeroSlideshow({ rentals, children, customImageUrl, ctaText, ctaLink }: HeroSlideshowProps) {
    const [currentIndex, setCurrentIndex] = useState(0);

    const rawSlides = rentals.flatMap((r) =>
        (r.images?.length ? r.images : ['']).map((img) => ({ imageUrl: img, rentalId: r.id, rentalTitle: r.title }))
    ).filter((s) => s.imageUrl || s.rentalId);
    const slides =
        rawSlides.length > 0
            ? rawSlides
            : [{ imageUrl: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=1200', rentalId: '', rentalTitle: '' }];
    const displaySlides = customImageUrl
        ? [{ imageUrl: customImageUrl, rentalId: '', rentalTitle: '' }]
        : slides;

    useEffect(() => {
        if (displaySlides.length <= 1) return undefined;
        const id = setInterval(() => {
            setCurrentIndex((i) => (i + 1) % displaySlides.length);
        }, SLIDE_INTERVAL_MS);
        return () => clearInterval(id);
    }, [displaySlides.length]);

    const normalizedIndex = displaySlides.length > 0 ? currentIndex % displaySlides.length : 0;

    return (
        <section className="relative min-h-[420px] sm:min-h-[480px] flex items-center justify-center overflow-hidden py-10.5">
            {/* Background slides – contain repaints so overlay stays stable */}
            <div className="absolute inset-0 contain-[paint]">
                {displaySlides.map((slide, i) => (
                    <div
                        key={`${slide.rentalId}-${i}`}
                        className={`absolute inset-0 transition-opacity duration-700 ${i === normalizedIndex ? 'opacity-100 z-0' : 'opacity-0 z-0'
                            }`}
                    >
                        {slide.imageUrl ? (
                            <ImageWithFallback
                                src={slide.imageUrl}
                                alt=""
                                crossOrigin="anonymous"
                                className="w-full h-full object-cover"
                                loading={i === 0 ? 'eager' : 'lazy'}
                            />
                        ) : (
                            <div className="w-full h-full bg-muted" />
                        )}
                        {/* Flat neutral scrim so overlay text stays readable */}
                        <div className="absolute inset-0 bg-black/45" />
                    </div>
                ))}
            </div>

            {/* Overlay content */}
            <div className="relative z-10 w-full max-w-4xl px-4 sm:px-6.5 flex flex-col items-center gap-4 isolate transform-[translateZ(0)] backface-hidden">
                {children}

                {ctaText && ctaLink && (
                    <a
                        href={ctaLink}
                        className="inline-flex items-center gap-1.5 h-10 px-4 rounded-md bg-card hover:bg-muted text-foreground! hover:text-foreground! no-underline text-sm font-medium transition-colors"
                    >
                        {ctaText}
                        <span aria-hidden>→</span>
                    </a>
                )}
            </div>

            {/* Pagination dots */}
            {displaySlides.length > 1 && (
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex gap-1.5">
                    {displaySlides.map((_, i) => (
                        <button
                            key={i}
                            type="button"
                            aria-label={`Slide ${i + 1}`}
                            onClick={() => setCurrentIndex(i)}
                            className={`rounded-full transition-[width,background-color] duration-300 touch-manipulation ${i === normalizedIndex
                                ? 'w-5 h-1.5 bg-white'
                                : 'w-1.5 h-1.5 bg-white/60 hover:bg-white'
                                }`}
                        />
                    ))}
                </div>
            )}
        </section>
    );
}
