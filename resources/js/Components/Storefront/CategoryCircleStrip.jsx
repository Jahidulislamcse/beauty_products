import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Link } from '@inertiajs/react';

export default function CategoryCircleStrip({
    categories = [],
    variant = 'grid',
    showHeader = true,
    showAllItem = true,
    activeSlug = null,
}) {
    const trackRef = useRef(null);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);

    const updateScrollIndicators = useCallback(() => {
        const el = trackRef.current;
        if (!el) return;
        const maxScroll = el.scrollWidth - el.clientWidth;
        setCanScrollLeft(el.scrollLeft > 8);
        setCanScrollRight(maxScroll > 8 && el.scrollLeft < maxScroll - 8);
    }, []);

    useEffect(() => {
        updateScrollIndicators();
        window.addEventListener('resize', updateScrollIndicators);
        return () => window.removeEventListener('resize', updateScrollIndicators);
    }, [categories.length, showAllItem, updateScrollIndicators]);

    if (!categories || categories.length === 0) return null;

    const handleSlide = (direction) => {
        const el = trackRef.current;
        if (!el) return;
        const step = Math.max(el.clientWidth * 0.75, 220);
        el.scrollBy({
            left: direction === 'next' ? step : -step,
            behavior: 'smooth',
        });
    };

    if (variant === 'strip') {
        return (
            <section className="oubd-cat-circle-section" aria-label="Shop by Category">
                <div className="oubd-cat-circle-track">
                    {categories.map((cat, index) => {
                        const imgSrc =
                            cat.image_url ||
                            (cat.images && cat.images[0]) ||
                            `/storefront/img/category/${(index % 10) + 1}.jpg`;
                        const href = cat.slug
                            ? `/shop?category=${encodeURIComponent(cat.slug)}`
                            : '/shop';
                        const isActive = activeSlug && cat.slug === activeSlug;

                        return (
                            <Link
                                key={cat.id || index}
                                href={href}
                                className={`oubd-cat-circle-item ${isActive ? 'active' : ''}`}
                            >
                                <div className="oubd-cat-circle-thumb">
                                    <img
                                        src={imgSrc}
                                        alt={cat.title || cat.name || 'Category'}
                                        loading="lazy"
                                    />
                                </div>
                                <span className="oubd-cat-circle-label">
                                    {cat.title || cat.name}
                                </span>
                            </Link>
                        );
                    })}
                </div>
            </section>
        );
    }

    // Boxed 6-column "Shop By Categories" grid (Homepage)
    const items = [];
    if (showAllItem) {
        const firstImg =
            categories[0]?.image_url ||
            (categories[0]?.images && categories[0].images[0]) ||
            '/storefront/img/category/1.jpg';
        items.push({
            id: 'all-products',
            title: 'All Products',
            slug: '',
            image_url: firstImg,
        });
    }
    categories.forEach((cat) => items.push(cat));

    return (
        <section className="oubd-cat-grid-section" aria-label="Shop By Categories">
            {showHeader && (
                <div className="oubd-cat-grid-header">
                    <h2 className="oubd-cat-grid-heading">Shop By Categories</h2>
                    <div className="d-flex align-items-center gap-2">
                        {(canScrollLeft || canScrollRight) && (
                            <span className="oubd-cat-slide-hint d-none d-sm-inline-flex align-items-center gap-1 font-size-11 text-muted me-1">
                                <span>Slide for more</span>
                                <i className="ri-arrow-right-line" />
                            </span>
                        )}
                        <Link href="/shop" className="oubd-cat-grid-all-link">
                            <span>Shop All Products</span>
                            <i className="ri-arrow-right-s-line" />
                        </Link>
                    </div>
                </div>
            )}

            <div className="position-relative">
                {canScrollLeft && (
                    <button
                        type="button"
                        onClick={() => handleSlide('prev')}
                        className="oubd-cat-float-arrow left"
                        aria-label="Previous categories"
                    >
                        <i className="ri-arrow-left-s-line" />
                    </button>
                )}

                <div
                    className="oubd-cat-grid-box"
                    ref={trackRef}
                    onScroll={updateScrollIndicators}
                >
                    {items.map((cat, index) => {
                        const imgSrc =
                            cat.image_url ||
                            (cat.images && cat.images[0]) ||
                            `/storefront/img/category/${(index % 10) + 1}.jpg`;
                        const href = cat.slug
                            ? `/shop?category=${encodeURIComponent(cat.slug)}`
                            : '/shop';

                        return (
                            <Link
                                key={cat.id || index}
                                href={href}
                                className="oubd-cat-grid-cell"
                            >
                                <div className="oubd-cat-grid-thumb">
                                    <img
                                        src={imgSrc}
                                        alt={cat.title || cat.name || 'Category'}
                                        loading="lazy"
                                    />
                                </div>
                                <span className="oubd-cat-grid-label">
                                    {cat.title || cat.name}
                                </span>
                            </Link>
                        );
                    })}
                </div>

                {canScrollRight && (
                    <button
                        type="button"
                        onClick={() => handleSlide('next')}
                        className="oubd-cat-float-arrow right"
                        aria-label="Next categories"
                    >
                        <i className="ri-arrow-right-s-line" />
                    </button>
                )}
            </div>
        </section>
    );
}
