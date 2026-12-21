import React, { useState, useEffect } from 'react';
import { Head, useForm } from '@inertiajs/react';
import { sanitizeImageUrl } from '@/Utils/image';
import { trackViewContent, trackInitiateCheckout } from '@/Utils/pixel';

export default function LandingPage({
    landingPage,
    shippingConfig = { inside_charge: 70, outside_charge: 130 },
    settings = {},
}) {
    if (!landingPage || !landingPage.product) return null;

    const product = landingPage.product;
    const accent = landingPage.accent_color || '#ea580c';
    const currencySymbol = settings.currency_symbol || '৳';

    const heroImg = sanitizeImageUrl(
        landingPage.hero_image_url ||
            product.primary_image_url ||
            product.images?.[0]?.image_url ||
            '/storefront/img/product/1.jpg',
        '/storefront/img/product/1.jpg'
    );

    const productThumb = sanitizeImageUrl(
        product.primary_image_url ||
            product.images?.[0]?.image_url ||
            landingPage.hero_image_url ||
            '/storefront/img/product/1.jpg',
        '/storefront/img/product/1.jpg'
    );

    const packages = Array.isArray(landingPage.packages) && landingPage.packages.length > 0
        ? landingPage.packages
        : [
            {
                label: product.name,
                quantity: 1,
                price: parseFloat(product.sale_price || product.base_price || 0),
                badge: '',
                free_delivery: false,
            },
        ];

    const [selectedPkgIndex, setSelectedPkgIndex] = useState(0);
    const activePkg = packages[selectedPkgIndex] || packages[0];

    const { data, setData, post, processing, errors } = useForm({
        customer_name: '',
        customer_phone: '',
        shipping_address: '',
        delivery_zone: 'inside_dhaka',
        package_index: 0,
    });

    useEffect(() => {
        setData('package_index', selectedPkgIndex);
    }, [selectedPkgIndex]);

    useEffect(() => {
        trackViewContent({
            id: product.id,
            name: landingPage.title || product.name,
            price: parseFloat(activePkg?.price || product.sale_price || product.base_price || 0),
            currency: settings.currency_code || 'BDT',
        });
    }, [landingPage.id]);

    const pkgPrice = parseFloat(activePkg?.price || 0);
    const isFreeDelivery = Boolean(activePkg?.free_delivery);
    const shippingFee = isFreeDelivery
        ? 0
        : data.delivery_zone === 'inside_dhaka'
            ? parseFloat(shippingConfig.inside_charge || 70)
            : parseFloat(shippingConfig.outside_charge || 130);
    const grandTotal = pkgPrice + shippingFee;

    const handleSubmit = (e) => {
        e.preventDefault();
        trackInitiateCheckout({
            items: [{
                product_id: product.id,
                product_name: activePkg?.label || product.name,
                unit_price: pkgPrice,
                quantity: activePkg?.quantity || 1,
            }],
            total: grandTotal,
            currency: settings.currency_code || 'BDT',
        });
        post(`/lp/${landingPage.slug}/order`, {
            preserveScroll: true,
        });
    };

    const scrollToForm = () => {
        document.getElementById('lp-checkout-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    return (
        <div
            className="lp-page-root"
            style={{
                '--lp-accent': accent,
                backgroundColor: '#fafafa',
                minHeight: '100vh',
                paddingBottom: '88px',
            }}
        >
            <Head title={landingPage.title || product.name} />

            <div className="container" style={{ maxWidth: '1120px', paddingTop: '18px', paddingBottom: '24px' }}>
                <div className="row g-4 align-items-start">
                    {/* === LEFT COLUMN: HERO, PACKAGES, WHY CHOOSE, HOW TO USE, REVIEWS === */}
                    <div className="col-lg-7 col-12">
                        {/* Top Accent Title Pill */}
                        <div
                            className="text-white text-center fw-bold px-3 py-2.5 rounded-3 shadow-xs mb-3"
                            style={{ backgroundColor: accent, fontSize: 'clamp(18px, 3vw, 22px)' }}
                        >
                            {landingPage.title}
                        </div>

                        {/* Hero Banner Image */}
                        <div className="rounded-4 overflow-hidden border bg-white shadow-xs mb-4">
                            <img
                                src={heroImg}
                                alt={landingPage.title}
                                className="w-100 d-block"
                                style={{ maxHeight: '440px', objectFit: 'cover' }}
                            />
                        </div>

                        {/* Package Heading Pill */}
                        <div className="d-flex align-items-center gap-3 my-4">
                            <div className="flex-grow-1 border-bottom" />
                            <span
                                className="px-3 py-1 rounded-pill text-white fw-bold font-size-12"
                                style={{ backgroundColor: accent }}
                            >
                                {landingPage.package_heading || 'পণ্য বাছুন'}
                            </span>
                            <div className="flex-grow-1 border-bottom" />
                        </div>

                        {/* Package Selection Cards */}
                        <div className="d-flex flex-column gap-3 mb-3">
                            {packages.map((pkg, idx) => {
                                const isSelected = selectedPkgIndex === idx;
                                return (
                                    <button
                                        key={idx}
                                        type="button"
                                        onClick={() => setSelectedPkgIndex(idx)}
                                        className="position-relative w-100 text-start bg-white rounded-3 p-3 d-flex align-items-center justify-content-between gap-3 transition"
                                        style={{
                                            border: isSelected ? `2px solid ${accent}` : '1.5px solid #e5e7eb',
                                            backgroundColor: isSelected ? `${accent}0d` : '#ffffff',
                                            cursor: 'pointer',
                                        }}
                                    >
                                        {pkg.badge && (
                                            <span
                                                className="position-absolute px-2.5 py-0.5 rounded-pill text-white fw-bold"
                                                style={{
                                                    top: '-10px',
                                                    right: '14px',
                                                    fontSize: '10px',
                                                    backgroundColor: '#dc2626',
                                                }}
                                            >
                                                ★ {pkg.badge}
                                            </span>
                                        )}

                                        <div className="d-flex align-items-center gap-3 min-width-0">
                                            {/* Radio Circle */}
                                            <span
                                                className="rounded-circle d-inline-flex align-items-center justify-content-center flex-shrink-0"
                                                style={{
                                                    width: '20px',
                                                    height: '20px',
                                                    border: isSelected ? `2px solid ${accent}` : '2px solid #9ca3af',
                                                    backgroundColor: isSelected ? accent : 'transparent',
                                                }}
                                            >
                                                {isSelected && <i className="ri-check-line text-white font-size-12" />}
                                            </span>

                                            <img
                                                src={productThumb}
                                                alt={pkg.label}
                                                className="rounded-2 border flex-shrink-0"
                                                style={{ width: '54px', height: '54px', objectFit: 'cover' }}
                                            />

                                            <div className="min-width-0">
                                                <div className="fw-bold text-dark font-size-14 text-truncate">
                                                    {pkg.label}
                                                </div>
                                                <div className="fw-bold font-size-15 mt-0.5" style={{ color: accent }}>
                                                    {currencySymbol}{Number(pkg.price || 0).toLocaleString()}
                                                </div>
                                            </div>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>

                        {/* Selected Summary Strip */}
                        <div
                            className="rounded-3 px-3 py-2.5 d-flex align-items-center justify-content-between fw-bold font-size-13 mb-4"
                            style={{
                                border: `1px solid ${accent}44`,
                                backgroundColor: `${accent}12`,
                                color: accent,
                            }}
                        >
                            <span>মোট ({activePkg?.label})</span>
                            <span>{currencySymbol}{Number(pkgPrice).toLocaleString()}</span>
                        </div>

                        {/* Why Choose Section */}
                        {Array.isArray(landingPage.why_points) && landingPage.why_points.length > 0 && (
                            <div className="my-4">
                                <div className="text-center mb-3">
                                    <h2 className="fw-bold text-dark font-size-18 mb-1">
                                        {landingPage.why_heading || `কেন ${landingPage.title}?`}
                                    </h2>
                                    <div className="mx-auto rounded-pill" style={{ width: '48px', height: '3px', backgroundColor: accent }} />
                                </div>
                                <div className="row g-2.5">
                                    {landingPage.why_points.map((pt, idx) => (
                                        <div key={idx} className="col-12 col-sm-6">
                                            <div className="bg-white border rounded-3 p-3 d-flex align-items-center gap-2.5 h-100 shadow-xs">
                                                <span
                                                    className="rounded-circle d-inline-flex align-items-center justify-content-center flex-shrink-0"
                                                    style={{
                                                        width: '30px',
                                                        height: '30px',
                                                        backgroundColor: `${accent}1a`,
                                                        color: accent,
                                                    }}
                                                >
                                                    <i className="ri-thumb-up-fill font-size-14" />
                                                </span>
                                                <span className="font-size-13 fw-medium text-dark">{pt.text}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* How To Use Section */}
                        {Array.isArray(landingPage.how_to_use_steps) && landingPage.how_to_use_steps.length > 0 && (
                            <div className="my-4">
                                <div className="text-center mb-3">
                                    <h2 className="fw-bold text-dark font-size-18 mb-1">
                                        {landingPage.how_to_use_heading || 'ব্যবহারবিধি'}
                                    </h2>
                                    <div className="mx-auto rounded-pill" style={{ width: '48px', height: '3px', backgroundColor: accent }} />
                                </div>
                                <div className="row g-2.5">
                                    {landingPage.how_to_use_steps.map((st, idx) => (
                                        <div key={idx} className="col-12 col-sm-6">
                                            <div className="bg-white border rounded-3 p-3 d-flex align-items-start gap-2.5 h-100 shadow-xs">
                                                <span
                                                    className="rounded-circle d-inline-flex align-items-center justify-content-center flex-shrink-0 fw-bold font-size-12"
                                                    style={{
                                                        width: '28px',
                                                        height: '28px',
                                                        backgroundColor: `${accent}1a`,
                                                        color: accent,
                                                    }}
                                                >
                                                    {idx + 1}
                                                </span>
                                                <span className="font-size-13 text-dark">{st.text}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Customer Reviews */}
                        {Array.isArray(landingPage.reviews) && landingPage.reviews.length > 0 && (
                            <div className="my-4">
                                <div className="text-center mb-3">
                                    <h2 className="fw-bold text-dark font-size-18 mb-1">কাস্টমারদের মতামত</h2>
                                    <div className="mx-auto rounded-pill" style={{ width: '48px', height: '3px', backgroundColor: accent }} />
                                </div>
                                <div className="row g-2.5">
                                    {landingPage.reviews.map((rev, idx) => (
                                        <div key={idx} className="col-12 col-sm-6">
                                            <div className="bg-white border rounded-3 p-3 h-100 shadow-xs">
                                                <div className="d-flex align-items-center justify-content-between mb-1.5">
                                                    <div>
                                                        <div className="fw-bold font-size-13 text-dark">{rev.name}</div>
                                                        <div className="text-warning font-size-12">
                                                            {'★'.repeat(rev.rating || 5)}
                                                        </div>
                                                    </div>
                                                    <span className="badge bg-success-subtle text-success font-size-10 px-2 py-1">
                                                        ✓ Verified
                                                    </span>
                                                </div>
                                                <p className="font-size-12 text-secondary mb-0">{rev.comment}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* === RIGHT COLUMN: STICKY DIRECT CHECKOUT FORM === */}
                    <div className="col-lg-5 col-12" id="lp-checkout-form">
                        <div className="bg-white border rounded-4 overflow-hidden shadow-sm" style={{ position: 'sticky', top: '20px' }}>
                            {/* Form Header */}
                            <div className="p-3 text-white" style={{ backgroundColor: '#111111' }}>
                                <div className="fw-bold font-size-15 d-flex align-items-center gap-2">
                                    <i className="ri-shopping-cart-2-line" />
                                    <span>{landingPage.form_title || 'নিচের ফর্মটি পূরণ করে অর্ডার করুন'}</span>
                                </div>
                                <div className="font-size-11 text-white-50 mt-0.5">
                                    {landingPage.form_subtitle || 'পণ্য পেয়ে টাকা দিন - ক্যাশ অন ডেলিভারি'}
                                </div>
                            </div>

                            <form onSubmit={handleSubmit} className="p-3 p-md-4 space-y-3">
                                {(errors.order_limit || errors.stock) && (
                                    <div className="alert alert-danger font-size-12 py-2 px-3 mb-3">
                                        {errors.order_limit || errors.stock}
                                    </div>
                                )}

                                {/* Price Summary Box */}
                                <div className="rounded-3 p-3 mb-3 border" style={{ backgroundColor: `${accent}0d`, borderColor: `${accent}33` }}>
                                    <div className="d-flex justify-content-between font-size-13 text-dark mb-1">
                                        <span>পণ্যের মূল্য</span>
                                        <span className="fw-semibold">{currencySymbol}{Number(pkgPrice).toLocaleString()}</span>
                                    </div>
                                    <div className="d-flex justify-content-between font-size-13 text-dark pb-2 border-bottom">
                                        <span>ডেলিভারি চার্জ</span>
                                        <span className="fw-semibold" style={{ color: isFreeDelivery ? '#0b8253' : '#111111' }}>
                                            {isFreeDelivery ? 'ফ্রি ডেলিভারি' : `${currencySymbol}${Number(shippingFee).toLocaleString()}`}
                                        </span>
                                    </div>
                                    <div className="d-flex justify-content-between align-items-center pt-2 fw-bold">
                                        <span className="font-size-14 text-dark">মোট</span>
                                        <span className="font-size-18" style={{ color: accent }}>
                                            {currencySymbol}{Number(grandTotal).toLocaleString()}
                                        </span>
                                    </div>
                                </div>

                                {!isFreeDelivery && (
                                    <div className="mb-3">
                                        <div className="btn-group w-100" role="group">
                                            <button
                                                type="button"
                                                onClick={() => setData('delivery_zone', 'inside_dhaka')}
                                                className={`btn btn-sm py-2 font-size-12 fw-semibold ${
                                                    data.delivery_zone === 'inside_dhaka' ? 'btn-dark' : 'btn-outline-secondary'
                                                }`}
                                            >
                                                ঢাকার ভিতরে ({currencySymbol}{shippingConfig.inside_charge})
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setData('delivery_zone', 'outside_dhaka')}
                                                className={`btn btn-sm py-2 font-size-12 fw-semibold ${
                                                    data.delivery_zone === 'outside_dhaka' ? 'btn-dark' : 'btn-outline-secondary'
                                                }`}
                                            >
                                                ঢাকার বাইরে ({currencySymbol}{shippingConfig.outside_charge})
                                            </button>
                                        </div>
                                    </div>
                                )}

                                <div className="mb-2.5">
                                    <input
                                        type="text"
                                        required
                                        value={data.customer_name}
                                        onChange={(e) => setData('customer_name', e.target.value)}
                                        placeholder="আপনার পুরো নাম *"
                                        className={`form-control rounded-3 py-2.5 font-size-14 ${errors.customer_name ? 'is-invalid' : ''}`}
                                    />
                                    {errors.customer_name && <div className="invalid-feedback font-size-12">{errors.customer_name}</div>}
                                </div>

                                <div className="mb-2.5">
                                    <input
                                        type="tel"
                                        required
                                        value={data.customer_phone}
                                        onChange={(e) => setData('customer_phone', e.target.value)}
                                        placeholder="মোবাইল নম্বর (01XXXXXXXXX) *"
                                        className={`form-control rounded-3 py-2.5 font-size-14 ${errors.customer_phone ? 'is-invalid' : ''}`}
                                    />
                                    {errors.customer_phone && <div className="invalid-feedback font-size-12">{errors.customer_phone}</div>}
                                </div>

                                <div className="mb-3">
                                    <textarea
                                        rows={3}
                                        required
                                        value={data.shipping_address}
                                        onChange={(e) => setData('shipping_address', e.target.value)}
                                        placeholder="সম্পূর্ণ ডেলিভারি ঠিকানা *"
                                        className={`form-control rounded-3 py-2 font-size-14 ${errors.shipping_address ? 'is-invalid' : ''}`}
                                    />
                                    {errors.shipping_address && <div className="invalid-feedback font-size-12">{errors.shipping_address}</div>}
                                </div>

                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="btn w-100 py-3 text-white fw-bold font-size-15 rounded-3 shadow-sm d-flex align-items-center justify-content-center gap-2"
                                    style={{ backgroundColor: accent, border: 'none' }}
                                >
                                    <i className="ri-shopping-cart-2-line font-size-17" />
                                    <span>{processing ? 'অর্ডার প্রসেস হচ্ছে...' : (landingPage.cta_text || 'অর্ডার করুন')}</span>
                                </button>

                                <div className="text-center font-size-11 text-muted mt-2">
                                    <i className="ri-truck-line me-1 text-success" />
                                    ক্যাশ অন ডেলিভারি — পণ্য পেয়ে টাকা দিন
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>

            {/* Mobile Sticky Bottom Quick-Jump CTA */}
            <div className="d-lg-none fixed-bottom bg-white border-top px-3 py-2.5 shadow-lg d-flex align-items-center justify-content-between gap-3">
                <div>
                    <div className="font-size-11 text-muted">{activePkg?.label}</div>
                    <div className="fw-bold font-size-16" style={{ color: accent }}>
                        {currencySymbol}{Number(grandTotal).toLocaleString()}
                    </div>
                </div>
                <button
                    type="button"
                    onClick={scrollToForm}
                    className="btn text-white fw-bold px-4 py-2.5 rounded-3 font-size-13"
                    style={{ backgroundColor: accent }}
                >
                    {landingPage.cta_text || 'অর্ডার করুন'}
                </button>
            </div>
        </div>
    );
}
