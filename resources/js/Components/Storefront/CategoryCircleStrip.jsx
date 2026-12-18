import React from 'react';
import { Link } from '@inertiajs/react';

export default function CategoryCircleStrip({ categories = [] }) {
    if (!categories || categories.length === 0) return null;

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

                    return (
                        <Link
                            key={cat.id || index}
                            href={href}
                            className="oubd-cat-circle-item"
                        >
                            <div className="oubd-cat-circle-thumb">
                                <img
                                    src={imgSrc}
                                    alt={cat.title || 'Category'}
                                    loading="lazy"
                                />
                            </div>
                            <span className="oubd-cat-circle-label">
                                {cat.title}
                            </span>
                        </Link>
                    );
                })}
            </div>
        </section>
    );
}
