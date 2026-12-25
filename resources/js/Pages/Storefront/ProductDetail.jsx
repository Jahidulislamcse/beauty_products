import React, { useState, useEffect } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import StorefrontLayout from '@/Layouts/StorefrontLayout';
import ProductCard from '@/Components/Storefront/ProductCard';
import VariantSelector from '@/Components/Storefront/VariantSelector';
import FrequentlyBoughtTogether from '@/Components/Storefront/FrequentlyBoughtTogether';
import { sanitizeImageUrl } from '@/Utils/image';
import { trackViewContent, trackAddToCart } from '@/Utils/pixel';

export default function ProductDetail({
    product,
    relatedProducts = [],
    navCategories = [],
    settings = {},
}) {
    if (!product) return null;

    const currencySymbol = settings.currency_symbol || '৳';

    // Gallery images preparation safely sanitized against loopbacks
    const allImages = [];
    if (product.images && product.images.length > 0) {
        product.images.forEach(img => {
            const url = img.image_url || img.image_path;
            if (url) {
                allImages.push(sanitizeImageUrl(url));
            }
        });
    }
    if (allImages.length === 0 && product.image) {
        allImages.push(sanitizeImageUrl(product.image));
    }
    if (allImages.length === 0) {
        allImages.push('/storefront/img/product/1.jpg');
    }

    const [activeImageIndex, setActiveImageIndex] = useState(0);
    const [isZoomOpen, setIsZoomOpen] = useState(false);
    const [lightboxScale, setLightboxScale] = useState(1);
    const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
    const [touchStart, setTouchStart] = useState(null);
    const [isHoverZooming, setIsHoverZooming] = useState(false);
    const [hoverPosition, setHoverPosition] = useState({ x: 50, y: 50 });

    // Auto-cycle product gallery images every 3.5 seconds when not zooming/lightboxed
    useEffect(() => {
        if (allImages.length <= 1 || isHoverZooming || isZoomOpen) return;

        const timer = setInterval(() => {
            setActiveImageIndex((prev) => (prev + 1) % allImages.length);
        }, 3500);

        return () => clearInterval(timer);
    }, [allImages.length, isHoverZooming, isZoomOpen, activeImageIndex]);

    // Variant selection state
    const variants = product.variants || [];
    const [selectedVariant, setSelectedVariant] = useState(
        variants.length > 0 ? (variants.find(v => v.stock_quantity > 0) || variants[0]) : null
    );

    // Quantity state
    const [quantity, setQuantity] = useState(1);
    const [addedNotice, setAddedNotice] = useState(false);
    const [activeTab, setActiveTab] = useState('description');
    const [isOrderingNow, setIsOrderingNow] = useState(false);
    const [addingRecId, setAddingRecId] = useState(null);

    // Wishlist & Stock Alert state
    const { wishlistProductIds = [], auth = {} } = usePage().props;
    const isInitiallyWishlisted = Array.isArray(wishlistProductIds) && wishlistProductIds.includes(product.id);
    const [isWishlisted, setIsWishlisted] = useState(isInitiallyWishlisted);
    const [notifyEmail, setNotifyEmail] = useState(auth?.user?.email || '');
    const [stockNotified, setStockNotified] = useState(false);
    const [isSubmittingStockNotify, setIsSubmittingStockNotify] = useState(false);

    useEffect(() => {
        setIsWishlisted(Array.isArray(wishlistProductIds) && wishlistProductIds.includes(product.id));
    }, [wishlistProductIds, product.id]);

    useEffect(() => {
        trackViewContent({
            id: product.id,
            name: product.name,
            category: product.category?.name || '',
            price: parseFloat(product.effective_price || product.base_price || 0),
            currency: settings.currency_code || 'BDT',
        });
    }, [product.id]);

    const handleToggleWishlist = () => {
        const next = !isWishlisted;
        setIsWishlisted(next);
        router.post('/wishlist/toggle', {
            product_id: product.id,
        }, {
            preserveScroll: true,
            preserveState: true,
        });
    };

    const handleStockNotificationSubmit = (e) => {
        e.preventDefault();
        if (!notifyEmail) return;
        setIsSubmittingStockNotify(true);
        router.post('/stock-notifications', {
            product_id: product.id,
            product_variant_id: selectedVariant?.id || null,
            email: notifyEmail,
        }, {
            preserveScroll: true,
            onSuccess: () => setStockNotified(true),
            onFinish: () => setIsSubmittingStockNotify(false),
        });
    };

    // Price calculation
    const baseEffective = parseFloat(product.effective_price || product.base_price || 0);
    const baseOriginal = parseFloat(product.base_price || 0);
    const adjustment = selectedVariant ? parseFloat(selectedVariant.price_adjustment || 0) : 0;

    const currentPrice = baseEffective + adjustment;
    const originalPrice = product.sale_price && product.sale_price < baseOriginal
        ? baseOriginal + adjustment
        : null;

    const hasDiscount = originalPrice !== null && originalPrice > currentPrice;
    const discountPercent = hasDiscount && originalPrice > 0
        ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
        : null;

    // Stock availability calculation
    const currentStock = selectedVariant ? selectedVariant.stock_quantity : (product.stock_quantity || 0);
    const isOutOfStock = currentStock <= 0;
    const threshold = product.low_stock_threshold || 5;
    const isLowStock = !isOutOfStock && currentStock <= threshold;

    // Handle variant selection
    const handleVariantChange = (variant) => {
        setSelectedVariant(variant);
        if (quantity > variant.stock_quantity && variant.stock_quantity > 0) {
            setQuantity(variant.stock_quantity);
        }
    };

    const handleQuantityChange = (delta) => {
        const newQty = quantity + delta;
        if (newQty >= 1 && (newQty <= currentStock || isOutOfStock)) {
            setQuantity(newQty);
        }
    };

    const [isAddingToCart, setIsAddingToCart] = useState(false);

    const handleAddToCart = () => {
        if (isOutOfStock || isAddingToCart) return;

        setIsAddingToCart(true);

        // Safety timeout so the button state is always released
        const safetyTimer = setTimeout(() => {
            setIsAddingToCart(false);
        }, 3000);

        router.post(
            route('cart.items.store'),
            {
                product_id: product.id,
                product_variant_id: selectedVariant ? selectedVariant.id : null,
                quantity: quantity,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    clearTimeout(safetyTimer);
                    setIsAddingToCart(false);
                    setAddedNotice(true);
                    setTimeout(() => setAddedNotice(false), 3500);
                    trackAddToCart({
                        id: product.id,
                        name: product.name,
                        price: currentPrice,
                        quantity,
                        currency: settings.currency_code || 'BDT',
                    });
                    window.dispatchEvent(new CustomEvent('open-cart'));
                },
                onError: () => {
                    clearTimeout(safetyTimer);
                    setIsAddingToCart(false);
                },
                onFinish: () => {
                    clearTimeout(safetyTimer);
                    setIsAddingToCart(false);
                },
            }
        );
    };

    const handleOrderNow = () => {
        if (isOutOfStock || isOrderingNow) return;
        setIsOrderingNow(true);
        router.post(
            route('cart.items.store'),
            {
                product_id: product.id,
                product_variant_id: selectedVariant ? selectedVariant.id : null,
                quantity: quantity,
            },
            {
                onSuccess: () => {
                    trackAddToCart({
                        id: product.id,
                        name: product.name,
                        price: currentPrice,
                        quantity,
                        currency: settings.currency_code || 'BDT',
                    });
                    router.visit('/checkout');
                },
                onFinish: () => setIsOrderingNow(false),
            }
        );
    };

    const handleQuickAddRecommended = (recProduct) => {
        if (!recProduct || addingRecId === recProduct.id) return;
        setAddingRecId(recProduct.id);
        router.post(
            route('cart.items.store'),
            {
                product_id: recProduct.id,
                product_variant_id: null,
                quantity: 1,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    trackAddToCart({
                        id: recProduct.id,
                        name: recProduct.name,
                        price: parseFloat(recProduct.effective_price || recProduct.sale_price || recProduct.base_price || 0),
                        quantity: 1,
                        currency: settings.currency_code || 'BDT',
                    });
                    window.dispatchEvent(new CustomEvent('open-cart'));
                },
                onFinish: () => setAddingRecId(null),
            }
        );
    };

    // Showcase Desktop Hover Loupe Handlers
    const handleShowcaseMouseMove = (e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        setHoverPosition({
            x: Math.min(100, Math.max(0, x)),
            y: Math.min(100, Math.max(0, y)),
        });
    };

    const handleShowcaseMouseEnter = () => {
        if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(hover: hover)').matches) {
            setIsHoverZooming(true);
        }
    };

    const handleShowcaseMouseLeave = () => {
        setIsHoverZooming(false);
    };

    // Lightbox Gallery Navigation & Zoom Controls
    const handlePrevImage = () => {
        setActiveImageIndex((prev) => (prev === 0 ? allImages.length - 1 : prev - 1));
        setLightboxScale(1);
        setPanOffset({ x: 0, y: 0 });
    };

    const handleNextImage = () => {
        setActiveImageIndex((prev) => (prev === allImages.length - 1 ? 0 : prev + 1));
        setLightboxScale(1);
        setPanOffset({ x: 0, y: 0 });
    };

    const handleZoomIn = () => {
        setLightboxScale((prev) => Math.min(prev + 0.5, 3.5));
    };

    const handleZoomOut = () => {
        setLightboxScale((prev) => {
            const next = Math.max(prev - 0.5, 1);
            if (next === 1) setPanOffset({ x: 0, y: 0 });
            return next;
        });
    };

    const handleResetZoom = () => {
        setLightboxScale(1);
        setPanOffset({ x: 0, y: 0 });
    };

    const handleToggleZoomAtPoint = () => {
        if (isDragging) return;
        if (lightboxScale === 1) {
            setLightboxScale(2.2);
        } else {
            setLightboxScale(1);
            setPanOffset({ x: 0, y: 0 });
        }
    };

    const handleLightboxMouseDown = (e) => {
        if (lightboxScale <= 1) return;
        e.preventDefault();
        setIsDragging(true);
        setDragStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
    };

    const handleLightboxMouseMove = (e) => {
        if (!isDragging || lightboxScale <= 1) return;
        setPanOffset({
            x: e.clientX - dragStart.x,
            y: e.clientY - dragStart.y,
        });
    };

    const handleLightboxMouseUp = () => {
        setIsDragging(false);
    };

    const handleLightboxTouchStart = (e) => {
        if (e.touches.length === 1) {
            const touch = e.touches[0];
            setTouchStart({ x: touch.clientX, y: touch.clientY });
            if (lightboxScale > 1) {
                setIsDragging(true);
                setDragStart({ x: touch.clientX - panOffset.x, y: touch.clientY - panOffset.y });
            }
        }
    };

    const handleLightboxTouchMove = (e) => {
        if (e.touches.length === 1) {
            const touch = e.touches[0];
            if (lightboxScale > 1 && isDragging) {
                setPanOffset({
                    x: touch.clientX - dragStart.x,
                    y: touch.clientY - dragStart.y,
                });
            }
        }
    };

    const handleLightboxTouchEnd = (e) => {
        if (lightboxScale <= 1 && touchStart) {
            const touch = e.changedTouches[0];
            const diffX = touch.clientX - touchStart.x;
            const diffY = touch.clientY - touchStart.y;
            if (Math.abs(diffX) > 50 && Math.abs(diffX) > Math.abs(diffY)) {
                if (diffX > 0) {
                    handlePrevImage();
                } else {
                    handleNextImage();
                }
            }
        }
        setIsDragging(false);
    };

    // Keyboard navigation & scroll locking for Lightbox Modal
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (!isZoomOpen) return;
            if (e.key === 'Escape') {
                setIsZoomOpen(false);
            } else if (e.key === 'ArrowLeft') {
                handlePrevImage();
            } else if (e.key === 'ArrowRight') {
                handleNextImage();
            } else if (e.key === '+' || e.key === '=') {
                handleZoomIn();
            } else if (e.key === '-') {
                handleZoomOut();
            } else if (e.key === '0') {
                handleResetZoom();
            }
        };

        if (isZoomOpen) {
            document.body.style.overflow = 'hidden';
            window.addEventListener('keydown', handleKeyDown);
        } else {
            document.body.style.overflow = '';
        }

        return () => {
            document.body.style.overflow = '';
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [isZoomOpen, activeImageIndex, lightboxScale]);

    const activeImageSrc = allImages[activeImageIndex] || allImages[0];

    return (
        <StorefrontLayout navCategories={navCategories} headerSolid={true}>
            <Head title={`${product.name} | ORIO STYLE`} />

            {/* --- Breadcrumb Bar --- */}
            <div className="oubd-breadcrumb-strip py-2 py-md-3 border-bottom" style={{ backgroundColor: '#fcfcfc' }}>
                <div className="container-fluid px-3 px-md-4" style={{ maxWidth: '1600px' }}>
                    <nav aria-label="breadcrumb">
                        <ol className="breadcrumb mb-0 font-size-11 font-size-md-12 text-uppercase tracking-wider flex-nowrap overflow-auto text-nowrap pb-1">
                            <li className="breadcrumb-item">
                                <Link href="/" className="text-muted text-decoration-none hover-text-dark">Home</Link>
                            </li>
                            <li className="breadcrumb-item">
                                <Link href="/shop" className="text-muted text-decoration-none hover-text-dark">Shop</Link>
                            </li>
                            {product.category && (
                                <li className="breadcrumb-item">
                                    <Link href={`/shop?category=${product.category.slug}`} className="text-muted text-decoration-none hover-text-dark">
                                        {product.category.name}
                                    </Link>
                                </li>
                            )}
                            <li className="breadcrumb-item active text-dark fw-bold text-truncate" style={{ maxWidth: '280px' }} aria-current="page">
                                {product.name}
                            </li>
                        </ol>
                    </nav>
                </div>
            </div>

            {/* --- Main Product Section (Main Content + Right Recommended Sidebar) --- */}
            <section className="py-3 py-md-4">
                <div className="container-fluid px-0" style={{ maxWidth: '1600px' }}>
                    <div className="row g-4 align-items-start">

                        {/* === LEFT / CENTER MAIN COLUMN === */}
                        <div className="col-xl-9 col-lg-8 col-12">
                            <div className="row g-4">

                                {/* --- Product Gallery (Main Image + Bottom Thumbnails) --- */}
                                <div className="col-md-6 col-12">
                                    <div className="d-flex flex-column gap-2">
                                        {/* Main Active Showcase Preview */}
                                        <div
                                            className={`oubd-product-showcase-wrap border rounded-3 shadow-xs ${isHoverZooming ? 'is-zooming' : ''}`}
                                            onMouseMove={handleShowcaseMouseMove}
                                            onMouseEnter={handleShowcaseMouseEnter}
                                            onMouseLeave={handleShowcaseMouseLeave}
                                            onClick={() => {
                                                setIsZoomOpen(true);
                                                setLightboxScale(1);
                                                setPanOffset({ x: 0, y: 0 });
                                            }}
                                        >
                                            {/* Badges Overlay */}
                                            <div className="position-absolute top-0 start-0 m-2 m-md-3 d-flex flex-column gap-1 pointer-events-none" style={{ zIndex: 10 }}>
                                                {hasDiscount && discountPercent && (
                                                    <span className="badge bg-danger font-size-11 px-2 py-1 text-uppercase fw-bold shadow-xs">
                                                        -{discountPercent}% OFF
                                                    </span>
                                                )}
                                                {product.is_new_arrival && (
                                                    <span className="badge bg-dark font-size-10 px-2 py-1 text-uppercase fw-semibold shadow-xs">
                                                        New Edition
                                                    </span>
                                                )}
                                            </div>

                                            {/* Zoom Hint Icon */}
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setIsZoomOpen(true);
                                                    setLightboxScale(1);
                                                    setPanOffset({ x: 0, y: 0 });
                                                }}
                                                className="btn btn-light btn-sm rounded-circle position-absolute bottom-0 end-0 m-2 m-md-3 shadow-sm d-flex align-items-center justify-content-center"
                                                title="Click to expand"
                                                style={{ width: '34px', height: '34px', zIndex: 10 }}
                                            >
                                                <i className="ri-fullscreen-line font-size-15" />
                                            </button>

                                            {/* Image with Interactive Desktop Hover Loupe Zoom */}
                                            <div className="w-100 h-100 overflow-hidden position-relative">
                                                <img
                                                    src={activeImageSrc}
                                                    alt={product.name}
                                                    className="w-100 h-100"
                                                    style={{
                                                        objectFit: 'cover',
                                                        objectPosition: 'center',
                                                        transformOrigin: `${hoverPosition.x}% ${hoverPosition.y}%`,
                                                        transform: isHoverZooming ? 'scale(2.1)' : 'scale(1)',
                                                        transition: isHoverZooming ? 'transform 0.08s ease-out' : 'transform 0.25s ease-out',
                                                        pointerEvents: 'none',
                                                    }}
                                                />
                                            </div>
                                        </div>

                                        {/* Bottom Thumbnails Grid */}
                                        {allImages.length > 1 && (
                                            <div className="oubd-pd-thumb-grid">
                                                {allImages.map((imgSrc, idx) => (
                                                    <button
                                                        key={idx}
                                                        type="button"
                                                        onClick={() => setActiveImageIndex(idx)}
                                                        className={`oubd-pd-thumb-btn ${
                                                            activeImageIndex === idx ? 'active' : ''
                                                        }`}
                                                    >
                                                        <img
                                                            src={imgSrc}
                                                            alt={`Thumbnail ${idx + 1}`}
                                                        />
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* --- Product Info & Purchase Controls --- */}
                                <div className="col-md-6 col-12">
                                    <div className="product-summary">
                                        {/* Title */}
                                        <h1 className="fw-bold text-dark mb-1" style={{ fontSize: '24px', lineHeight: 1.3 }}>
                                            {product.name}
                                        </h1>

                                        {/* by BRAND */}
                                        {product.brand && (
                                            <div className="font-size-13 text-muted mb-2.5">
                                                by{' '}
                                                <Link
                                                    href={`/shop?brand=${product.brand.slug}`}
                                                    className="text-decoration-none fw-semibold text-uppercase"
                                                    style={{ color: '#2563eb' }}
                                                >
                                                    {product.brand.name}
                                                </Link>
                                            </div>
                                        )}

                                        {/* Price + Save % + Quantity Stepper */}
                                        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-2">
                                            <div className="d-flex align-items-baseline flex-wrap gap-2">
                                                <span className="fw-bold" style={{ fontSize: '24px', color: '#dc2626' }}>
                                                    {currencySymbol}{Number(currentPrice).toLocaleString()}
                                                </span>
                                                {originalPrice && (
                                                    <span className="text-muted text-decoration-line-through font-size-16">
                                                        {currencySymbol}{Number(originalPrice).toLocaleString()}
                                                    </span>
                                                )}
                                                {hasDiscount && discountPercent && (
                                                    <span className="font-size-14 fw-medium text-dark">
                                                        (Save <span className="text-danger fw-bold">{discountPercent}%</span>)
                                                    </span>
                                                )}
                                            </div>

                                            {/* Quantity Stepper */}
                                            <div className="d-inline-flex align-items-center border rounded-pill bg-white px-1">
                                                <button
                                                    type="button"
                                                    onClick={() => handleQuantityChange(-1)}
                                                    disabled={quantity <= 1 || isOutOfStock}
                                                    className="btn btn-sm btn-link text-dark p-1 text-decoration-none"
                                                    style={{ width: '30px', height: '30px' }}
                                                >
                                                    <i className="ri-subtract-line font-size-14" />
                                                </button>
                                                <span className="px-2 fw-bold font-size-14 text-center" style={{ minWidth: '28px' }}>
                                                    {quantity}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => handleQuantityChange(1)}
                                                    disabled={quantity >= currentStock || isOutOfStock}
                                                    className="btn btn-sm btn-link text-dark p-1 text-decoration-none"
                                                    style={{ width: '30px', height: '30px' }}
                                                >
                                                    <i className="ri-add-line font-size-14" />
                                                </button>
                                            </div>
                                        </div>

                                        {/* Star Rating */}
                                        <div className="d-flex align-items-center gap-1 mb-2" style={{ color: '#f59e0b', fontSize: '15px' }}>
                                            {[1, 2, 3, 4, 5].map((s) => (
                                                <i
                                                    key={s}
                                                    className={s <= Math.round(Number(product.rating || 5)) ? 'ri-star-fill' : 'ri-star-line'}
                                                />
                                            ))}
                                        </div>

                                        {/* Stock Status */}
                                        <div className="mb-3">
                                            {isOutOfStock ? (
                                                <span className="d-inline-flex align-items-center gap-1.5 font-size-13 fw-bold text-danger">
                                                    <i className="ri-close-circle-fill font-size-16" />
                                                    Out of Stock
                                                </span>
                                            ) : isLowStock ? (
                                                <span className="d-inline-flex align-items-center gap-1.5 font-size-13 fw-bold text-warning">
                                                    <i className="ri-checkbox-circle-fill font-size-16" />
                                                    Only {currentStock} In Stock
                                                </span>
                                            ) : (
                                                <span className="d-inline-flex align-items-center gap-1.5 font-size-13 fw-bold" style={{ color: '#0b8253' }}>
                                                    <i className="ri-checkbox-circle-fill font-size-16" />
                                                    In Stock
                                                </span>
                                            )}
                                        </div>

                                        {/* Interactive Variant Selector */}
                                        <VariantSelector
                                            variants={variants}
                                            selectedVariant={selectedVariant}
                                            onVariantSelect={handleVariantChange}
                                            currencySymbol={currencySymbol}
                                        />

                                        {/* Quantity Bundle Tier Cards (1 Unit, 2 Units, 3 Units...) */}
                                        {Array.isArray(product.quantity_tiers) && product.quantity_tiers.length > 0 && (
                                            <div className="oubd-qty-tiers my-3">
                                                {/* 1 Unit Regular Price Option */}
                                                <button
                                                    type="button"
                                                    onClick={() => setQuantity(1)}
                                                    className={`oubd-qty-tier-card ${quantity === 1 ? 'active' : ''}`}
                                                >
                                                    <div className="d-flex align-items-center gap-2.5">
                                                        <span className="oubd-qty-radio" />
                                                        <span className="fw-semibold font-size-14 text-dark">1 Unit</span>
                                                        <span className="oubd-qty-save-badge regular">Regular Price</span>
                                                    </div>
                                                    <div className="text-end">
                                                        <div className="fw-bold font-size-15 text-dark">
                                                            {currencySymbol}{Number(currentPrice).toLocaleString()}
                                                        </div>
                                                    </div>
                                                </button>

                                                {/* Admin-Configured Pack Tiers */}
                                                {product.quantity_tiers.map((tier, idx) => {
                                                    const tierQty = parseInt(tier.quantity, 10) || 2;
                                                    const tierPrice = parseFloat(tier.price || 0) + (adjustment * tierQty);
                                                    const regularTotal = currentPrice * tierQty;
                                                    const savings = regularTotal > tierPrice ? Math.round(regularTotal - tierPrice) : 0;
                                                    const isSelected = quantity === tierQty;
                                                    const isDisabled = !isOutOfStock && tierQty > currentStock;

                                                    return (
                                                        <button
                                                            key={idx}
                                                            type="button"
                                                            disabled={isDisabled}
                                                            onClick={() => setQuantity(tierQty)}
                                                            className={`oubd-qty-tier-card ${isSelected ? 'active' : ''}`}
                                                        >
                                                            {tier.badge && (
                                                                <span className="oubd-qty-ribbon">{tier.badge}</span>
                                                            )}
                                                            <div className="d-flex align-items-center gap-2.5 flex-wrap">
                                                                <span className="oubd-qty-radio" />
                                                                <span className="fw-semibold font-size-14 text-dark">
                                                                    {tierQty} Units
                                                                </span>
                                                                {savings > 0 && (
                                                                    <span className="oubd-qty-save-badge">
                                                                        Save {currencySymbol}{savings.toLocaleString()}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div className="text-end">
                                                                <div className="fw-bold font-size-15 text-dark">
                                                                    {currencySymbol}{Number(tierPrice).toLocaleString()}
                                                                </div>
                                                                {regularTotal > tierPrice && (
                                                                    <div className="font-size-12 text-muted text-decoration-line-through">
                                                                        {currencySymbol}{Number(regularTotal).toLocaleString()}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        )}

                                        {/* Best Combo Associated Products (above Add To Cart) */}
                                        <FrequentlyBoughtTogether
                                            mainProduct={product}
                                            bundles={product.bundles || []}
                                            currencySymbol={currencySymbol}
                                        />

                                        {/* Dual Action Buttons: Add to Bag + Buy Now + Wishlist */}
                                        <div className="d-flex align-items-center gap-2 my-3">
                                            <button
                                                type="button"
                                                onClick={handleAddToCart}
                                                disabled={isOutOfStock || isAddingToCart}
                                                className={`btn flex-grow-1 py-2.5 px-3 fw-semibold font-size-13 d-flex align-items-center justify-content-center gap-2 rounded-2 ${
                                                    isOutOfStock ? 'btn-secondary disabled' : 'btn-outline-dark'
                                                }`}
                                            >
                                                <i className="ri-shopping-cart-2-line font-size-15" />
                                                <span>{isAddingToCart ? 'Adding...' : (isOutOfStock ? 'Sold Out' : 'Add to Bag')}</span>
                                            </button>

                                            <button
                                                type="button"
                                                onClick={handleOrderNow}
                                                disabled={isOutOfStock || isOrderingNow}
                                                className={`btn flex-grow-1 py-2.5 px-3 fw-semibold font-size-13 d-flex align-items-center justify-content-center gap-2 rounded-2 ${
                                                    isOutOfStock ? 'btn-secondary disabled' : 'btn-dark'
                                                }`}
                                            >
                                                <i className="ri-shopping-bag-3-line font-size-15" />
                                                <span>{isOrderingNow ? 'Processing...' : 'Buy Now'}</span>
                                            </button>

                                            <button
                                                type="button"
                                                onClick={handleToggleWishlist}
                                                className={`btn py-2.5 px-3 d-flex align-items-center justify-content-center rounded-2 ${
                                                    isWishlisted
                                                        ? 'btn-danger text-white border-danger'
                                                        : 'btn-outline-secondary'
                                                }`}
                                                title={isWishlisted ? 'Remove from Wishlist' : 'Save to Wishlist'}
                                                aria-label="Wishlist"
                                            >
                                                <i className={isWishlisted ? 'ri-heart-fill font-size-16' : 'ri-heart-line font-size-16'} />
                                            </button>
                                        </div>

                                        {/* Product Meta Card (SKU, Brand, Category, Delivery) */}
                                        <div className="bg-white border rounded-3 p-3.5 shadow-sm mb-3">
                                            <div className="row g-2 font-size-13">
                                                <div className="col-4 text-muted">SKU</div>
                                                <div className="col-8 fw-medium text-dark font-monospace">
                                                    {selectedVariant?.sku || product.sku || '—'}
                                                </div>

                                                {product.brand && (
                                                    <>
                                                        <div className="col-4 text-muted">Brand</div>
                                                        <div className="col-8 fw-medium text-dark text-uppercase">
                                                            <Link
                                                                href={`/shop?brand=${product.brand.slug}`}
                                                                className="text-dark text-decoration-none hover-underline"
                                                            >
                                                                {product.brand.name}
                                                            </Link>
                                                        </div>
                                                    </>
                                                )}

                                                {product.category && (
                                                    <>
                                                        <div className="col-4 text-muted">Category</div>
                                                        <div className="col-8 fw-medium text-dark">
                                                            <Link
                                                                href={`/shop?category=${product.category.slug}`}
                                                                className="text-dark text-decoration-none hover-underline"
                                                            >
                                                                {product.category.name}
                                                            </Link>
                                                        </div>
                                                    </>
                                                )}

                                                <div className="col-4 text-muted">Delivery</div>
                                                <div className="col-8 fw-medium" style={{ color: '#0b8253' }}>
                                                    Cash on Delivery Available
                                                </div>
                                            </div>
                                        </div>

                                        {/* Out of Stock Back-In-Stock Alert Form */}
                                        {isOutOfStock && (
                                            <div className="mb-3 p-3 bg-light rounded-3 border">
                                                <div className="d-flex align-items-center justify-content-between mb-2">
                                                    <span className="font-size-12 fw-bold text-dark text-uppercase tracking-wider d-flex align-items-center gap-1">
                                                        <i className="ri-notification-3-line text-warning font-size-15" />
                                                        Notify Me When Back in Stock
                                                    </span>
                                                </div>
                                                {stockNotified ? (
                                                    <div className="alert alert-success py-2 px-3 font-size-12 mb-0">
                                                        You're on the list! We'll alert you when this item is restocked.
                                                    </div>
                                                ) : (
                                                    <form onSubmit={handleStockNotificationSubmit} className="d-flex gap-2">
                                                        <input
                                                            type="email"
                                                            required
                                                            value={notifyEmail}
                                                            onChange={(e) => setNotifyEmail(e.target.value)}
                                                            placeholder="Enter your email address"
                                                            className="form-control form-control-sm font-size-12 bg-white"
                                                        />
                                                        <button
                                                            type="submit"
                                                            disabled={isSubmittingStockNotify}
                                                            className="btn btn-sm btn-dark text-uppercase font-size-11 fw-bold px-3 text-nowrap"
                                                        >
                                                            {isSubmittingStockNotify ? 'Saving...' : 'Alert Me'}
                                                        </button>
                                                    </form>
                                                )}
                                            </div>
                                        )}

                                        {/* Confirmation Toast Feedback */}
                                        {addedNotice && (
                                            <div className="alert alert-success d-flex align-items-center gap-2 py-2 font-size-13 mb-3" role="alert">
                                                <i className="ri-checkbox-circle-fill font-size-16" />
                                                <span>Added <strong>{quantity}x {product.name}</strong> to cart!</span>
                                            </div>
                                        )}

                                        {/* Clean Product Metadata Card (Brand, Type, SKU) */}
                                        <div className="oubd-pd-meta-card">
                                            <div className="oubd-pd-meta-row">
                                                <span className="meta-label">Brand:</span>
                                                <span className="meta-value">{product.brand?.name || 'ORIO STYLE'}</span>
                                            </div>
                                            {product.category && (
                                                <div className="oubd-pd-meta-row">
                                                    <span className="meta-label">Category:</span>
                                                    <span className="meta-value">{product.category.name}</span>
                                                </div>
                                            )}
                                            <div className="oubd-pd-meta-row">
                                                <span className="meta-label">SKU:</span>
                                                <span className="meta-value font-mono">{selectedVariant ? selectedVariant.sku : product.sku}</span>
                                            </div>
                                            {product.short_description && (
                                                <p className="font-size-13 text-secondary mb-0 mt-2 pt-2 border-top">
                                                    {product.short_description}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* --- Tabbed Product Information (Description, Details, Shipping, FAQs) --- */}
                            <div className="oubd-pd-tabs-wrap mt-4">
                                <div className="oubd-pd-tab-nav" role="tablist">
                                    {[
                                        { key: 'description', label: 'Description' },
                                        { key: 'details', label: 'Specifications' },
                                        { key: 'shipping', label: 'Shipping & Returns' },
                                        { key: 'faqs', label: 'FAQs' },
                                    ].map((tab) => (
                                        <button
                                            key={tab.key}
                                            type="button"
                                            role="tab"
                                            aria-selected={activeTab === tab.key}
                                            onClick={() => setActiveTab(tab.key)}
                                            className={`oubd-pd-tab-btn ${activeTab === tab.key ? 'active' : ''}`}
                                        >
                                            {tab.label}
                                        </button>
                                    ))}
                                </div>

                                <div className="oubd-pd-tab-panel">
                                    {activeTab === 'description' && (
                                        <div>
                                            <h5 className="fw-bold text-dark font-size-16 mb-2">Description</h5>
                                            <div className="font-size-14 text-secondary line-height-24" style={{ whiteSpace: 'pre-line' }}>
                                                {product.description || product.short_description || 'Authentic quality product curated for everyday care and style.'}
                                            </div>
                                        </div>
                                    )}
                                    {activeTab === 'details' && (
                                        <div>
                                            <h5 className="fw-bold text-dark font-size-16 mb-3">Specifications</h5>
                                            <div className="row g-2 font-size-13">
                                                <div className="col-sm-6">
                                                    <span className="text-muted">Brand:</span>{' '}
                                                    <strong className="text-dark">{product.brand?.name || 'ORIO STYLE'}</strong>
                                                </div>
                                                <div className="col-sm-6">
                                                    <span className="text-muted">Category:</span>{' '}
                                                    <strong className="text-dark">{product.category?.name || 'General'}</strong>
                                                </div>
                                                <div className="col-sm-6">
                                                    <span className="text-muted">SKU:</span>{' '}
                                                    <strong className="text-dark font-mono">{selectedVariant ? selectedVariant.sku : product.sku}</strong>
                                                </div>
                                                <div className="col-sm-6">
                                                    <span className="text-muted">Availability:</span>{' '}
                                                    <strong className="text-dark">{isOutOfStock ? 'Out of Stock' : `${currentStock} Units`}</strong>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                    {activeTab === 'shipping' && (
                                        <div>
                                            <h5 className="fw-bold text-dark font-size-16 mb-2">Shipping & Returns</h5>
                                            <p className="font-size-14 text-secondary line-height-24 mb-0">
                                                Door-to-door delivery across Bangladesh within 24 to 72 hours. Cash on Delivery and 7-day return/exchange available for unopened items in original packaging.
                                            </p>
                                        </div>
                                    )}
                                    {activeTab === 'faqs' && (
                                        <div>
                                            <h5 className="fw-bold text-dark font-size-16 mb-2">Frequently Asked Questions</h5>
                                            <p className="font-size-13 text-secondary mb-2">
                                                <strong>Are all products 100% authentic?</strong><br />
                                                Yes, every item is sourced directly from verified distributors and brands.
                                            </p>
                                            <p className="font-size-13 text-secondary mb-0">
                                                <strong>How can I track my order?</strong><br />
                                                Use the <Link href="/track-order" className="text-dark fw-semibold">Track Order</Link> page with your order number anytime.
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* === RIGHT SIDEBAR: RECOMMENDED FOR YOU === */}
                        {relatedProducts && relatedProducts.length > 0 && (
                            <aside className="col-xl-3 col-lg-4 col-12">
                                <div className="oubd-pd-rec-sidebar">
                                    <div className="oubd-pd-rec-header">
                                        RECOMMENDED FOR YOU
                                    </div>

                                    <div className="oubd-pd-rec-list">
                                        {relatedProducts.map((rec) => {
                                            const recRawImg =
                                                rec.primary_image_url ||
                                                rec.primary_image?.image_url ||
                                                rec.images?.[0]?.image_url ||
                                                rec.primary_image?.image_path ||
                                                rec.images?.[0]?.image_path ||
                                                rec.image ||
                                                '/storefront/img/product/1.jpg';
                                            const recImg = sanitizeImageUrl(recRawImg, '/storefront/img/product/1.jpg');
                                            const recPrice = parseFloat(rec.sale_price || rec.effective_price || rec.base_price || 0);
                                            const recStock = rec.stock_quantity ?? 0;

                                            return (
                                                <div key={rec.id} className="oubd-pd-rec-card">
                                                    <div className="d-flex gap-2.5 align-items-start">
                                                        <Link href={`/products/${rec.slug}`} className="oubd-pd-rec-thumb">
                                                            <img src={recImg} alt={rec.name} loading="lazy" />
                                                        </Link>
                                                        <div className="flex-grow-1 min-width-0">
                                                            <Link
                                                                href={`/products/${rec.slug}`}
                                                                className="oubd-pd-rec-title"
                                                            >
                                                                {rec.name}
                                                            </Link>
                                                            <div className="d-flex align-items-center justify-content-between gap-2 mt-1">
                                                                <span className="oubd-pd-rec-price">
                                                                    {currencySymbol}{Number(recPrice).toLocaleString()}
                                                                </span>
                                                                <span className="oubd-pd-rec-stock">
                                                                    {recStock > 0 ? `${recStock} In Stock` : 'Sold Out'}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <button
                                                        type="button"
                                                        onClick={() => handleQuickAddRecommended(rec)}
                                                        disabled={recStock <= 0 || addingRecId === rec.id}
                                                        className="btn btn-dark btn-sm w-100 mt-2 fw-semibold font-size-12 d-flex align-items-center justify-content-center gap-1.5"
                                                    >
                                                        <i className="ri-shopping-cart-2-line font-size-13" />
                                                        <span>{addingRecId === rec.id ? 'Adding...' : 'Add To Cart'}</span>
                                                    </button>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </aside>
                        )}

                    </div>
                </div>
            </section>

            {/* --- Full-Screen Interactive Lightbox Gallery Modal --- */}
            {isZoomOpen && (
                <div className="oubd-lightbox-modal">
                    {/* Top Header Bar */}
                    <div className="oubd-lightbox-header">
                        <div className="d-flex align-items-center gap-3">
                            <span className="badge bg-white bg-opacity-15 text-white font-size-12 px-3 py-1.5 rounded-pill font-mono">
                                {activeImageIndex + 1} / {allImages.length}
                            </span>
                            <span className="text-white-50 font-size-13 d-none d-sm-inline text-truncate" style={{ maxWidth: '320px' }}>
                                {product.name}
                            </span>
                        </div>

                        {/* Zoom Actions & Close */}
                        <div className="d-flex align-items-center gap-2">
                            <button
                                type="button"
                                onClick={handleZoomOut}
                                disabled={lightboxScale <= 1}
                                className="btn btn-outline-light btn-sm rounded-circle p-0 d-flex align-items-center justify-content-center"
                                style={{ width: '38px', height: '38px', opacity: lightboxScale <= 1 ? 0.35 : 1 }}
                                title="Zoom Out (-)"
                            >
                                <i className="ri-zoom-out-line font-size-16" />
                            </button>

                            <span className="text-white font-mono font-size-12 px-1 text-center" style={{ minWidth: '42px' }}>
                                {Math.round(lightboxScale * 100)}%
                            </span>

                            <button
                                type="button"
                                onClick={handleZoomIn}
                                disabled={lightboxScale >= 3.5}
                                className="btn btn-outline-light btn-sm rounded-circle p-0 d-flex align-items-center justify-content-center"
                                style={{ width: '38px', height: '38px', opacity: lightboxScale >= 3.5 ? 0.35 : 1 }}
                                title="Zoom In (+)"
                            >
                                <i className="ri-zoom-in-line font-size-16" />
                            </button>

                            {lightboxScale > 1 && (
                                <button
                                    type="button"
                                    onClick={handleResetZoom}
                                    className="btn btn-warning btn-sm rounded-pill font-size-11 fw-bold px-2.5 py-1 text-dark ms-1 d-none d-sm-inline-block"
                                    title="Reset Zoom (0)"
                                >
                                    Reset
                                </button>
                            )}

                            <button
                                type="button"
                                onClick={() => setIsZoomOpen(false)}
                                className="btn btn-light btn-sm rounded-circle p-0 d-flex align-items-center justify-content-center ms-2"
                                title="Close (Esc)"
                                style={{ width: '38px', height: '38px' }}
                            >
                                <i className="ri-close-line font-size-20 text-dark" />
                            </button>
                        </div>
                    </div>

                    {/* Main Zoom Stage with Pan & Swipe */}
                    <div
                        className="oubd-lightbox-main"
                        onMouseDown={handleLightboxMouseDown}
                        onMouseMove={handleLightboxMouseMove}
                        onMouseUp={handleLightboxMouseUp}
                        onMouseLeave={handleLightboxMouseUp}
                        onTouchStart={handleLightboxTouchStart}
                        onTouchMove={handleLightboxTouchMove}
                        onTouchEnd={handleLightboxTouchEnd}
                        onClick={handleToggleZoomAtPoint}
                        style={{
                            cursor: lightboxScale > 1 ? (isDragging ? 'grabbing' : 'grab') : 'zoom-in',
                        }}
                    >
                        {/* Left Navigation Arrow */}
                        {allImages.length > 1 && (
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handlePrevImage();
                                }}
                                className="oubd-lightbox-nav-btn prev"
                                aria-label="Previous Image"
                            >
                                <i className="ri-arrow-left-s-line font-size-24" />
                            </button>
                        )}

                        {/* Active Showcase Image */}
                        <div
                            className="oubd-lightbox-img-wrapper"
                            style={{
                                transform: `scale(${lightboxScale}) translate(${panOffset.x / lightboxScale}px, ${panOffset.y / lightboxScale}px)`,
                                transition: isDragging ? 'none' : 'transform 0.22s cubic-bezier(0.16, 1, 0.3, 1)',
                            }}
                        >
                            <img
                                src={activeImageSrc}
                                alt={product.name}
                                className="oubd-lightbox-img"
                                draggable={false}
                            />
                        </div>

                        {/* Right Navigation Arrow */}
                        {allImages.length > 1 && (
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handleNextImage();
                                }}
                                className="oubd-lightbox-nav-btn next"
                                aria-label="Next Image"
                            >
                                <i className="ri-arrow-right-s-line font-size-24" />
                            </button>
                        )}
                    </div>

                    {/* Bottom Gallery Thumbnail Strip */}
                    {allImages.length > 1 && (
                        <div className="oubd-lightbox-thumbs" onClick={(e) => e.stopPropagation()}>
                            {allImages.map((imgSrc, idx) => (
                                <button
                                    key={idx}
                                    type="button"
                                    onClick={() => {
                                        setActiveImageIndex(idx);
                                        setLightboxScale(1);
                                        setPanOffset({ x: 0, y: 0 });
                                    }}
                                    className={`oubd-lightbox-thumb-btn ${activeImageIndex === idx ? 'active' : ''}`}
                                    title={`View photo ${idx + 1}`}
                                >
                                    <img src={imgSrc} alt="" />
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* --- Mobile Sticky Quick Buy Bar --- */}
            <div className="oubd-mobile-sticky-buy d-lg-none">
                <div className="d-flex align-items-center justify-content-between gap-3">
                    <div className="min-width-0">
                        <div className="fw-bold text-dark font-size-15 font-mono text-truncate">
                            {currencySymbol}{Number(currentPrice).toLocaleString()}
                            {originalPrice && (
                                <span className="text-muted text-decoration-line-through font-size-11 ms-1.5 font-normal">
                                    {currencySymbol}{Number(originalPrice).toLocaleString()}
                                </span>
                            )}
                        </div>
                        <div className="font-size-10 text-muted text-truncate">
                            {selectedVariant ? selectedVariant.name : (variants.length > 0 ? 'Select Size / Variant' : 'In Stock')}
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={handleAddToCart}
                        disabled={isOutOfStock || isAddingToCart}
                        className={`btn py-2 px-3 text-uppercase fw-bold font-size-12 tracking-wider d-flex align-items-center justify-content-center gap-1.5 rounded-pill shadow-sm flex-shrink-0 ${
                            isOutOfStock ? 'btn-secondary disabled' : 'btn-dark'
                        }`}
                        style={{ minWidth: '135px' }}
                    >
                        {isAddingToCart ? (
                            <>
                                <span className="spinner-border spinner-border-sm text-warning" role="status" aria-hidden="true" />
                                <span>Adding...</span>
                            </>
                        ) : (
                            <>
                                <i className="ri-shopping-bag-3-line font-size-14" />
                                <span>{isOutOfStock ? 'Sold Out' : 'Add to Cart'}</span>
                            </>
                        )}
                    </button>
                </div>
            </div>
        </StorefrontLayout>
    );
}
