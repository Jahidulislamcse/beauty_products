import React, { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import StorefrontLayout from '@/Layouts/StorefrontLayout';
import { sanitizeImageUrl } from '@/Utils/image';

export default function Cart({ cart: initialCart, recommendedProducts = [] }) {
    const { settings = {}, cart: sharedCart } = usePage().props;
    const cart = sharedCart || initialCart || { items: [] };
    const currencySymbol = settings.currency_symbol || settings.default_currency_symbol || '৳';

    const [updatingId, setUpdatingId] = useState(null);
    const [removingId, setRemovingId] = useState(null);
    const [isClearing, setIsClearing] = useState(false);
    const [couponInput, setCouponInput] = useState('');
    const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);
    const [couponLocalError, setCouponLocalError] = useState(null);
    const [addingRecId, setAddingRecId] = useState(null);

    const items = cart?.items || [];
    const hasItems = items.length > 0;

    const handleUpdateQuantity = (itemId, newQty) => {
        if (newQty < 1) {
            handleRemoveItem(itemId);
            return;
        }
        setUpdatingId(itemId);
        router.patch(
            route('cart.items.update', itemId),
            { quantity: newQty },
            {
                preserveScroll: true,
                onFinish: () => setUpdatingId(null),
            }
        );
    };

    const handleRemoveItem = (itemId) => {
        setRemovingId(itemId);
        router.delete(route('cart.items.destroy', itemId), {
            preserveScroll: true,
            onFinish: () => setRemovingId(null),
        });
    };

    const handleClearCart = () => {
        if (isClearing || !hasItems) return;
        setIsClearing(true);
        router.delete(route('cart.clear'), {
            preserveScroll: true,
            onFinish: () => setIsClearing(false),
        });
    };

    const handleApplyCoupon = (e) => {
        e.preventDefault();
        if (!couponInput.trim()) return;
        setIsApplyingCoupon(true);
        setCouponLocalError(null);

        router.post(
            route('cart.coupon.apply'),
            { code: couponInput.trim() },
            {
                preserveScroll: true,
                onSuccess: () => setCouponInput(''),
                onError: (errors) => {
                    setCouponLocalError(errors.code || 'Invalid or expired promo code.');
                },
                onFinish: () => setIsApplyingCoupon(false),
            }
        );
    };

    const handleRemoveCoupon = () => {
        router.delete(route('cart.coupon.remove'), { preserveScroll: true });
    };

    const handleQuickAddRecommended = (rec) => {
        if (!rec || addingRecId === rec.id) return;
        setAddingRecId(rec.id);
        router.post(
            route('cart.items.store'),
            { product_id: rec.id, quantity: 1 },
            {
                preserveScroll: true,
                onFinish: () => setAddingRecId(null),
            }
        );
    };

    const formatMoney = (val) =>
        `${currencySymbol}${Number(val || 0).toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })}`;

    return (
        <StorefrontLayout>
            <Head title="Shopping Cart" />

            <div className="py-3 py-md-4" style={{ paddingBottom: hasItems ? '90px' : '40px' }}>
                {/* Breadcrumb & Page Header */}
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3 pb-3 border-bottom">
                    <div>
                        <nav aria-label="breadcrumb" className="mb-1">
                            <ol className="breadcrumb mb-0 font-size-12">
                                <li className="breadcrumb-item">
                                    <Link href="/" className="text-muted text-decoration-none">Home</Link>
                                </li>
                                <li className="breadcrumb-item active text-dark fw-semibold" aria-current="page">
                                    Shopping Cart
                                </li>
                            </ol>
                        </nav>
                        <h1 className="h4 fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                            <span>Your Shopping Cart</span>
                            <span className="badge bg-dark rounded-pill font-size-12 px-2.5 py-1">
                                {cart?.count || 0} {cart?.count === 1 ? 'item' : 'items'}
                            </span>
                        </h1>
                    </div>

                    <Link
                        href="/shop"
                        className="btn btn-outline-dark btn-sm rounded-pill px-3 py-1.5 font-size-12 fw-semibold d-inline-flex align-items-center gap-1"
                    >
                        <i className="ri-arrow-left-line" />
                        <span>Continue Shopping</span>
                    </Link>
                </div>

                {/* Free Shipping Progress Bar */}
                {hasItems && (
                    <div className="bg-light border rounded-3 p-3 mb-4">
                        {cart.is_free_shipping ? (
                            <div className="d-flex align-items-center gap-2 text-success font-size-13 fw-bold">
                                <i className="ri-truck-fill font-size-18" />
                                <span>Congratulations! Your order qualifies for FREE Delivery!</span>
                            </div>
                        ) : (
                            <div>
                                <div className="d-flex justify-content-between align-items-center font-size-13 mb-2 gap-2 flex-wrap">
                                    <span className="text-muted">
                                        Add <strong className="text-dark">{currencySymbol}{Number(cart.amount_for_free_shipping || 0).toLocaleString()}</strong> more to unlock <strong className="text-success">FREE Delivery</strong>
                                    </span>
                                    <span className="fw-bold text-dark font-mono">{cart.free_shipping_progress || 0}%</span>
                                </div>
                                <div className="progress rounded-pill" style={{ height: '8px' }}>
                                    <div
                                        className="progress-bar bg-warning rounded-pill transition-all"
                                        role="progressbar"
                                        style={{ width: `${cart.free_shipping_progress || 0}%` }}
                                        aria-valuenow={cart.free_shipping_progress || 0}
                                        aria-valuemin="0"
                                        aria-valuemax="100"
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {hasItems ? (
                    <div className="row g-4 align-items-start">
                        {/* Left Column: Cart Items */}
                        <div className="col-lg-8">
                            <div className="bg-white border rounded-3 shadow-xs overflow-hidden">
                                <div className="d-flex align-items-center justify-content-between px-3 px-md-4 py-3 bg-light border-bottom">
                                    <span className="fw-bold font-size-13 text-uppercase tracking-wider text-dark">
                                        Cart Items ({items.length})
                                    </span>
                                    <button
                                        type="button"
                                        onClick={handleClearCart}
                                        disabled={isClearing}
                                        className="btn btn-sm btn-link text-danger text-decoration-none p-0 font-size-12 fw-semibold d-inline-flex align-items-center gap-1"
                                    >
                                        <i className="ri-delete-bin-line" />
                                        <span>{isClearing ? 'Clearing...' : 'Clear Cart'}</span>
                                    </button>
                                </div>

                                <div className="divide-y">
                                    {items.map((item) => {
                                        const isBusy = updatingId === item.id || removingId === item.id;
                                        return (
                                            <div
                                                key={item.id}
                                                className={`p-3 p-md-4 border-bottom last:border-bottom-0 transition ${isBusy ? 'opacity-50' : ''}`}
                                            >
                                                <div className="d-flex gap-3 align-items-start">
                                                    {/* Product Thumbnail */}
                                                    <Link
                                                        href={`/products/${item.product_slug}`}
                                                        className="flex-shrink-0 border rounded-3 overflow-hidden bg-light"
                                                        style={{ width: '84px', height: '84px' }}
                                                    >
                                                        {item.image_url ? (
                                                            <img
                                                                src={sanitizeImageUrl(item.image_url)}
                                                                alt={item.product_name}
                                                                className="w-100 h-100"
                                                                style={{ objectFit: 'cover' }}
                                                            />
                                                        ) : (
                                                            <div className="w-100 h-100 d-flex align-items-center justify-content-center text-muted">
                                                                <i className="ri-image-line font-size-22" />
                                                            </div>
                                                        )}
                                                    </Link>

                                                    {/* Item Details & Controls */}
                                                    <div className="flex-grow-1 min-width-0">
                                                        <div className="d-flex justify-content-between align-items-start gap-2">
                                                            <div className="min-width-0">
                                                                <Link
                                                                    href={`/products/${item.product_slug}`}
                                                                    className="text-dark fw-bold font-size-15 text-decoration-none d-block text-truncate hover-text-warning"
                                                                >
                                                                    {item.product_name}
                                                                </Link>

                                                                <div className="d-flex flex-wrap align-items-center gap-2 mt-1">
                                                                    {item.variant_summary && (
                                                                        <span className="badge bg-light text-dark border font-size-11 fw-medium">
                                                                            {item.variant_summary}
                                                                        </span>
                                                                    )}
                                                                    <span className="font-size-12 text-muted font-mono">
                                                                        {formatMoney(item.unit_price)} each
                                                                    </span>
                                                                    {item.available_stock > 0 && item.available_stock <= 5 && (
                                                                        <span className="font-size-11 text-danger fw-semibold">
                                                                            Only {item.available_stock} left
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            </div>

                                                            {/* Remove Item */}
                                                            <button
                                                                type="button"
                                                                onClick={() => handleRemoveItem(item.id)}
                                                                disabled={isBusy}
                                                                className="btn btn-sm btn-light border text-muted hover-text-danger rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                                                                style={{ width: '32px', height: '32px' }}
                                                                title="Remove item"
                                                                aria-label="Remove item"
                                                            >
                                                                <i className="ri-delete-bin-6-line font-size-14" />
                                                            </button>
                                                        </div>

                                                        {/* Bottom Row: Quantity Stepper + Line Total */}
                                                        <div className="d-flex align-items-center justify-content-between mt-3 pt-2 border-top border-light flex-wrap gap-2">
                                                            <div className="d-inline-flex align-items-center border rounded-2 bg-light">
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-sm btn-link text-dark p-0 d-flex align-items-center justify-content-center text-decoration-none"
                                                                    style={{ width: '34px', height: '34px' }}
                                                                    onClick={() => handleUpdateQuantity(item.id, item.quantity - 1)}
                                                                    disabled={isBusy}
                                                                    aria-label="Decrease quantity"
                                                                >
                                                                    <i className="ri-subtract-line font-size-14" />
                                                                </button>
                                                                <span className="px-3 font-size-13 fw-bold font-mono bg-white h-100 d-flex align-items-center border-start border-end" style={{ minHeight: '34px' }}>
                                                                    {item.quantity}
                                                                </span>
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-sm btn-link text-dark p-0 d-flex align-items-center justify-content-center text-decoration-none"
                                                                    style={{ width: '34px', height: '34px' }}
                                                                    onClick={() => handleUpdateQuantity(item.id, item.quantity + 1)}
                                                                    disabled={isBusy || item.quantity >= item.available_stock}
                                                                    aria-label="Increase quantity"
                                                                >
                                                                    <i className="ri-add-line font-size-14" />
                                                                </button>
                                                            </div>

                                                            <div className="text-end">
                                                                <span className="font-size-11 text-muted d-block">Line Total</span>
                                                                <span className="fw-bold font-size-16 text-dark font-mono">
                                                                    {formatMoney(item.line_total)}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        {/* Right Column: Sticky Order Summary */}
                        <div className="col-lg-4">
                            <div className="bg-white border rounded-3 shadow-xs p-3 p-md-4 position-sticky" style={{ top: '96px' }}>
                                <h2 className="font-size-15 fw-bold text-uppercase tracking-wider text-dark pb-3 mb-3 border-bottom">
                                    Order Summary
                                </h2>

                                {/* Promo / Coupon Code */}
                                <div className="mb-3 pb-3 border-bottom">
                                    <label className="font-size-12 fw-bold text-muted text-uppercase mb-1.5 d-block">
                                        Promo / Coupon Code
                                    </label>
                                    {cart.coupon ? (
                                        <div className="d-flex align-items-center justify-content-between p-2.5 rounded-2 bg-success-subtle border border-success-subtle">
                                            <div className="d-flex align-items-center gap-2">
                                                <i className="ri-coupon-3-fill text-success font-size-16" />
                                                <div>
                                                    <div className="fw-bold font-size-13 text-dark">{cart.coupon.code}</div>
                                                    <div className="font-size-11 text-success">
                                                        Saved {formatMoney(cart.discount_amount)}
                                                    </div>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={handleRemoveCoupon}
                                                className="btn btn-sm btn-link text-danger p-0 font-size-12 fw-semibold text-decoration-none"
                                            >
                                                Remove
                                            </button>
                                        </div>
                                    ) : (
                                        <form onSubmit={handleApplyCoupon}>
                                            <div className="input-group input-group-sm">
                                                <input
                                                    type="text"
                                                    className="form-control text-uppercase font-mono"
                                                    placeholder="Enter promo code"
                                                    value={couponInput}
                                                    onChange={(e) => {
                                                        setCouponInput(e.target.value.toUpperCase());
                                                        setCouponLocalError(null);
                                                    }}
                                                    disabled={isApplyingCoupon}
                                                />
                                                <button
                                                    type="submit"
                                                    className="btn btn-dark fw-bold font-size-11 text-uppercase px-3"
                                                    disabled={isApplyingCoupon || !couponInput.trim()}
                                                >
                                                    {isApplyingCoupon ? 'Applying...' : 'Apply'}
                                                </button>
                                            </div>
                                            {(couponLocalError || cart.coupon_error) && (
                                                <div className="text-danger font-size-11 mt-1.5">
                                                    {couponLocalError || cart.coupon_error}
                                                </div>
                                            )}
                                        </form>
                                    )}
                                </div>

                                {/* Totals Breakdown */}
                                <div className="d-flex flex-column gap-2 mb-3">
                                    <div className="d-flex justify-content-between font-size-14 text-muted">
                                        <span>Subtotal</span>
                                        <span className="font-mono text-dark fw-medium">{formatMoney(cart.subtotal)}</span>
                                    </div>

                                    {Number(cart.discount_amount || 0) > 0 && (
                                        <div className="d-flex justify-content-between font-size-14 text-success">
                                            <span>Coupon Discount</span>
                                            <span className="font-mono fw-semibold">-{formatMoney(cart.discount_amount)}</span>
                                        </div>
                                    )}

                                    <div className="d-flex justify-content-between font-size-13 text-muted">
                                        <span>Delivery</span>
                                        <span>{cart.is_free_shipping ? <strong className="text-success">FREE</strong> : 'Calculated at checkout'}</span>
                                    </div>

                                    <div className="d-flex justify-content-between align-items-baseline pt-3 mt-1 border-top">
                                        <span className="fw-bold text-dark font-size-15">Estimated Total</span>
                                        <span className="fw-bold font-size-20 text-dark font-mono">
                                            {formatMoney(cart.grand_total || cart.subtotal)}
                                        </span>
                                    </div>
                                </div>

                                <Link
                                    href="/checkout"
                                    className="btn btn-dark w-100 py-3 fw-bold text-uppercase font-size-13 tracking-wider d-flex align-items-center justify-content-center gap-2 rounded-2 shadow-sm"
                                >
                                    <span>Proceed to Checkout</span>
                                    <i className="ri-arrow-right-line" />
                                </Link>

                                <div className="mt-3 pt-3 border-top d-flex flex-column gap-1.5 font-size-12 text-muted">
                                    <div className="d-flex align-items-center gap-2">
                                        <i className="ri-shield-check-line text-success font-size-15" />
                                        <span>100% Authentic Products Guaranteed</span>
                                    </div>
                                    <div className="d-flex align-items-center gap-2">
                                        <i className="ri-hand-coin-line text-dark font-size-15" />
                                        <span>Cash on Delivery Available Nationwide</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    /* Empty Cart State */
                    <div className="bg-white border rounded-3 p-5 text-center my-4 shadow-xs">
                        <div className="d-inline-flex align-items-center justify-content-center rounded-circle bg-light mb-3" style={{ width: '76px', height: '76px' }}>
                            <i className="ri-shopping-cart-2-line font-size-32 text-muted" />
                        </div>
                        <h2 className="h5 fw-bold text-dark mb-2">Your cart is empty</h2>
                        <p className="text-muted font-size-14 mb-4 mx-auto" style={{ maxWidth: '400px' }}>
                            Looks like you haven&apos;t added any beauty essentials yet. Explore our latest arrivals and curated combos!
                        </p>
                        <Link
                            href="/shop"
                            className="btn btn-dark px-4 py-2.5 fw-bold text-uppercase font-size-12 tracking-wider rounded-pill"
                        >
                            Explore Products
                        </Link>
                    </div>
                )}

                {/* Recommended Add-Ons */}
                {recommendedProducts && recommendedProducts.length > 0 && (
                    <section className="mt-5 pt-4 border-top">
                        <div className="d-flex align-items-center justify-content-between mb-3">
                            <h2 className="h5 fw-bold text-dark mb-0">You May Also Like</h2>
                            <Link href="/shop" className="font-size-13 fw-semibold text-dark text-decoration-underline">
                                View All
                            </Link>
                        </div>
                        <div className="row g-3">
                            {recommendedProducts.map((rec) => {
                                const imgUrl = sanitizeImageUrl(
                                    rec.primary_image_url || rec.primary_image?.image_url || rec.images?.[0]?.image_url,
                                    '/storefront/img/product/1.jpg'
                                );
                                const price = rec.sale_price && rec.sale_price < rec.base_price ? rec.sale_price : rec.base_price;
                                return (
                                    <div key={rec.id} className="col-6 col-md-3">
                                        <div className="bg-white border rounded-3 overflow-hidden h-100 d-flex flex-column shadow-xs">
                                            <Link href={`/products/${rec.slug}`} className="d-block bg-light" style={{ aspectRatio: '1 / 1' }}>
                                                <img
                                                    src={imgUrl}
                                                    alt={rec.name}
                                                    className="w-100 h-100"
                                                    style={{ objectFit: 'cover' }}
                                                    loading="lazy"
                                                />
                                            </Link>
                                            <div className="p-2.5 p-md-3 d-flex flex-column flex-grow-1 justify-content-between gap-2">
                                                <div>
                                                    <Link
                                                        href={`/products/${rec.slug}`}
                                                        className="text-dark fw-semibold font-size-13 text-decoration-none d-block text-truncate"
                                                    >
                                                        {rec.name}
                                                    </Link>
                                                    <div className="fw-bold text-dark font-size-14 font-mono mt-1">
                                                        {currencySymbol}{Number(price || 0).toLocaleString()}
                                                    </div>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => handleQuickAddRecommended(rec)}
                                                    disabled={addingRecId === rec.id}
                                                    className="btn btn-outline-dark btn-sm w-100 fw-semibold font-size-12 d-flex align-items-center justify-content-center gap-1"
                                                >
                                                    <i className="ri-shopping-cart-2-line" />
                                                    <span>{addingRecId === rec.id ? 'Adding...' : 'Add to Cart'}</span>
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </section>
                )}
            </div>

            {/* Mobile Sticky Bottom Checkout Bar */}
            {hasItems && (
                <div
                    className="d-lg-none position-fixed bottom-0 start-0 w-100 bg-white border-top shadow-lg px-3 py-2.5"
                    style={{ zIndex: 1030 }}
                >
                    <div className="d-flex align-items-center justify-content-between gap-3">
                        <div className="min-width-0">
                            <span className="font-size-11 text-muted d-block">Estimated Total</span>
                            <span className="fw-bold font-size-16 text-dark font-mono">
                                {formatMoney(cart.grand_total || cart.subtotal)}
                            </span>
                        </div>
                        <Link
                            href="/checkout"
                            className="btn btn-dark px-4 py-2.5 fw-bold text-uppercase font-size-12 tracking-wider rounded-pill d-inline-flex align-items-center gap-1.5 flex-shrink-0"
                        >
                            <span>Checkout</span>
                            <i className="ri-arrow-right-line" />
                        </Link>
                    </div>
                </div>
            )}
        </StorefrontLayout>
    );
}
