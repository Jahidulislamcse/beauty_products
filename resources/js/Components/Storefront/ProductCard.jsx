import React, { useState, useEffect } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import { sanitizeImageUrl } from '@/Utils/image';

export default function ProductCard({
    product,
    currencySymbol = 'Tk ',
    isNew = true,
}) {
    if (!product) return null;

    const { wishlistProductIds = [] } = usePage().props;
    const isInitiallyWishlisted = Array.isArray(wishlistProductIds) && wishlistProductIds.includes(product.id);
    const [isWishlisted, setIsWishlisted] = useState(isInitiallyWishlisted);
    const [isAnimateHeart, setIsAnimateHeart] = useState(false);
    const [isAddingCart, setIsAddingCart] = useState(false);
    const [justAdded, setJustAdded] = useState(false);

    useEffect(() => {
        setIsWishlisted(Array.isArray(wishlistProductIds) && wishlistProductIds.includes(product.id));
    }, [wishlistProductIds, product.id]);

    const handleToggleWishlist = (e) => {
        e.preventDefault();
        e.stopPropagation();

        const nextState = !isWishlisted;
        setIsWishlisted(nextState);
        setIsAnimateHeart(true);
        setTimeout(() => setIsAnimateHeart(false), 500);

        router.post('/wishlist/toggle', {
            product_id: product.id,
        }, {
            preserveScroll: true,
            preserveState: true,
        });
    };

    const handleQuickAddToCart = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (isAddingCart || product.stock_quantity <= 0) return;

        setIsAddingCart(true);
        router.post('/cart/items', {
            product_id: product.id,
            quantity: 1,
        }, {
            preserveScroll: true,
            preserveState: true,
            onSuccess: () => {
                setJustAdded(true);
                setTimeout(() => setJustAdded(false), 1800);
            },
            onFinish: () => setIsAddingCart(false),
        });
    };

    let rawImg = product.primary_image_url
        || product.primary_image?.image_url
        || product.images?.[0]?.image_url
        || product.primary_image?.image_path
        || product.images?.[0]?.image_path
        || product.image
        || '/storefront/img/product/1.jpg';

    const primaryImg = sanitizeImageUrl(rawImg, '/storefront/img/product/1.jpg');
    const priceNum = parseFloat(product.base_price || 0);
    const salePriceNum = product.sale_price ? parseFloat(product.sale_price) : null;
    
    // Determine active price vs comparison price
    const hasDiscount = salePriceNum !== null && salePriceNum < priceNum;
    const currentPrice = hasDiscount ? salePriceNum : priceNum;
    const originalPrice = hasDiscount ? priceNum : null;

    const discountPercent = hasDiscount && priceNum > 0
        ? Math.round(((priceNum - salePriceNum) / priceNum) * 100)
        : null;

    const formattedPrice = Number(currentPrice).toLocaleString();
    const formattedOriginal = originalPrice ? Number(originalPrice).toLocaleString() : null;

    return (
        <div className="oubd-product-card">
            <div className="oubd-product-img-wrap">
                {/* Brand Tag watermark */}
                <span className="oubd-product-brand-tag">
                    {product.brand?.name || 'ORIO STYLE'}
                </span>

                {/* Top-Right Badges & Wishlist Action (Side-by-Side, Zero Overlap) */}
                <div className="oubd-card-top-right">
                    {hasDiscount && discountPercent ? (
                        <span className="oubd-badge oubd-badge-discount">-{discountPercent}%</span>
                    ) : isNew ? (
                        <span className="oubd-badge oubd-badge-new">New</span>
                    ) : null}

                    {/* 1-Click Wishlist Heart Button */}
                    <button
                        type="button"
                        onClick={handleToggleWishlist}
                        className={`oubd-card-wishlist-btn ${isWishlisted ? 'active' : ''} ${isAnimateHeart ? 'heart-bump' : ''}`}
                        title={isWishlisted ? "Remove from Wishlist" : "Save to Wishlist"}
                        aria-label="Wishlist"
                    >
                        <i className={isWishlisted ? "ri-heart-fill text-danger" : "ri-heart-line text-dark"} />
                    </button>
                </div>

                <Link href={product.slug ? `/products/${product.slug}` : '/shop'}>
                    <img
                        src={primaryImg}
                        alt={product.name}
                        loading="lazy"
                    />
                </Link>
            </div>

            <div className="oubd-product-info">
                <h3 className="oubd-product-title">
                    <Link href={product.slug ? `/products/${product.slug}` : '/shop'} className="text-dark text-decoration-none">
                        {product.name}
                    </Link>
                </h3>

                <div className="oubd-product-price">
                    {formattedOriginal && (
                        <span className="original-price">{currencySymbol}{formattedOriginal}</span>
                    )}
                    <span className={hasDiscount ? 'sale-price' : ''}>
                        {currencySymbol}{formattedPrice}
                    </span>
                </div>

                <button
                    type="button"
                    onClick={handleQuickAddToCart}
                    disabled={isAddingCart || product.stock_quantity <= 0}
                    className="btn btn-dark btn-sm w-100 mt-2 py-2 fw-bold font-size-12 d-flex align-items-center justify-content-center gap-1.5 oubd-card-quick-add"
                >
                    <i className={justAdded ? 'ri-check-line font-size-14' : 'ri-shopping-bag-3-line font-size-14'} />
                    <span>
                        {product.stock_quantity <= 0
                            ? 'Out of Stock'
                            : justAdded
                                ? 'Added to Bag'
                                : isAddingCart
                                    ? 'Adding...'
                                    : 'Add to Bag'}
                    </span>
                </button>
            </div>
        </div>
    );
}
