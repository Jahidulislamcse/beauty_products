import React, { useState, useEffect } from 'react';
import { usePage } from '@inertiajs/react';
import { Check, ShoppingCart, Truck, ShieldCheck, Sparkles, ThumbsUp, Star } from 'lucide-react';
import { sanitizeImageUrl } from '@/Utils/image';

const SCOPED_CSS = `
.lp-scope {
    font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    box-sizing: border-box;
    color: #111827;
    line-height: 1.5;
}
.lp-scope *, .lp-scope *::before, .lp-scope *::after {
    box-sizing: border-box;
}
.lp-grid-main {
    display: grid;
    grid-template-columns: 1fr;
    gap: 24px;
    align-items: start;
}
.lp-grid-two {
    display: grid;
    grid-template-columns: 1fr;
    gap: 10px;
}
@media (min-width: 640px) {
    .lp-grid-two {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
}
@media (min-width: 960px) {
    .lp-desktop .lp-grid-main {
        grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
    }
}
.lp-modern-hero {
    display: grid;
    grid-template-columns: 1fr;
    gap: 20px;
    align-items: center;
}
@media (min-width: 640px) {
    .lp-desktop .lp-modern-hero {
        grid-template-columns: 1.1fr 0.9fr;
    }
}
.lp-input {
    width: 100%;
    padding: 11px 14px;
    border-radius: 10px;
    border: 1.5px solid #d1d5db;
    background: #ffffff;
    color: #111827;
    font-size: 14px;
    outline: none;
    transition: border-color 0.15s ease;
}
.lp-input:focus {
    border-color: var(--lp-accent, #ea580c);
}
.lp-input-err {
    border-color: #dc2626 !important;
}
`;

export default function LandingPageTemplate({
    landingPage,
    shippingConfig = { inside_charge: 70, outside_charge: 130 },
    currencySymbol: currencySymbolProp = null,
    isPreview = false,
    previewMode = 'desktop',
    formData = null,
    setFormData = null,
    onSubmit = null,
    processing = false,
    errors = {},
}) {
    const { props: pageProps = {} } = usePage();
    const currencySymbol = currencySymbolProp || pageProps?.settings?.currency_symbol || '৳';
    const [localPkgIndex, setLocalPkgIndex] = useState(0);
    const [localZone, setLocalZone] = useState('inside_dhaka');

    const product = landingPage?.product || {};
    const template = landingPage?.template === 'modern' ? 'modern' : 'classic';
    const accent = landingPage?.accent_color || '#ea580c';

    const heroImg = sanitizeImageUrl(
        landingPage?.hero_image_url ||
            product?.primary_image_url ||
            product?.images?.[0]?.image_url ||
            '/storefront/img/product/1.jpg',
        '/storefront/img/product/1.jpg'
    );

    const productThumb = sanitizeImageUrl(
        product?.primary_image_url ||
            product?.images?.[0]?.image_url ||
            landingPage?.hero_image_url ||
            '/storefront/img/product/1.jpg',
        '/storefront/img/product/1.jpg'
    );

    const rawPackages = Array.isArray(landingPage?.packages) && landingPage.packages.length > 0
        ? landingPage.packages
        : [
            {
                label: product?.name || '1 পিস প্যাক',
                quantity: 1,
                regular_price: product?.sale_price && Number(product?.base_price) > Number(product?.sale_price)
                    ? parseFloat(product.base_price)
                    : null,
                price: parseFloat(product?.sale_price || product?.base_price || 0),
                badge: '',
                free_delivery: false,
            },
        ];

    const selectedPkgIndex = isPreview ? localPkgIndex : (formData?.package_index ?? localPkgIndex);
    const safePkgIndex = selectedPkgIndex < rawPackages.length ? selectedPkgIndex : 0;
    const activePkg = rawPackages[safePkgIndex] || rawPackages[0];

    const selectPackage = (idx) => {
        setLocalPkgIndex(idx);
        if (!isPreview && setFormData) {
            setFormData('package_index', idx);
        }
    };

    const deliveryZone = isPreview ? localZone : (formData?.delivery_zone || 'inside_dhaka');
    const selectZone = (zone) => {
        setLocalZone(zone);
        if (!isPreview && setFormData) {
            setFormData('delivery_zone', zone);
        }
    };

    useEffect(() => {
        if (localPkgIndex >= rawPackages.length) {
            setLocalPkgIndex(0);
        }
    }, [rawPackages.length]);

    const pkgPrice = parseFloat(activePkg?.price || 0);
    const isFreeDelivery = Boolean(activePkg?.free_delivery);
    const shippingFee = isFreeDelivery
        ? 0
        : deliveryZone === 'inside_dhaka'
            ? parseFloat(shippingConfig?.inside_charge ?? 70)
            : parseFloat(shippingConfig?.outside_charge ?? 130);
    const grandTotal = pkgPrice + shippingFee;

    // Auto-capture abandoned landing page checkout as visitor types
    useEffect(() => {
        if (isPreview) return;
        const name = (formData?.customer_name || '').trim();
        const phone = (formData?.customer_phone || '').trim();
        if (!name && !phone) return;

        const timer = setTimeout(() => {
            const token = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
            const qty = Math.max(1, parseInt(activePkg?.quantity || 1, 10));
            fetch('/abandoned-checkout/capture', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': token,
                },
                body: JSON.stringify({
                    source: 'landing_page',
                    landing_page_id: landingPage?.id || null,
                    customer_name: name,
                    customer_phone: phone,
                    shipping_address: (formData?.shipping_address || '').trim(),
                    delivery_zone: deliveryZone,
                    items: [
                        {
                            product_id: product?.id || null,
                            product_variant_id: null,
                            product_name: activePkg?.label || product?.name || 'Landing Page Item',
                            product_sku: product?.sku || '',
                            unit_price: Number((pkgPrice / qty).toFixed(2)),
                            quantity: qty,
                            line_total: pkgPrice,
                            image_path: heroImg,
                        },
                    ],
                    subtotal: pkgPrice,
                    shipping_charge: shippingFee,
                    total_amount: grandTotal,
                }),
            }).catch(() => {});
        }, 900);

        return () => clearTimeout(timer);
    }, [
        isPreview,
        formData?.customer_name,
        formData?.customer_phone,
        formData?.shipping_address,
        deliveryZone,
        safePkgIndex,
    ]);

    const whyPoints = Array.isArray(landingPage?.why_points)
        ? landingPage.why_points.filter((p) => p?.text && String(p.text).trim() !== '')
        : [];
    const howToUseSteps = Array.isArray(landingPage?.how_to_use_steps)
        ? landingPage.how_to_use_steps.filter((s) => s?.text && String(s.text).trim() !== '')
        : [];
    const reviews = Array.isArray(landingPage?.reviews)
        ? landingPage.reviews.filter((r) => (r?.name && String(r.name).trim() !== '') || (r?.comment && String(r.comment).trim() !== ''))
        : [];

    const [phoneClientError, setPhoneClientError] = useState('');

    const isValidBdPhone = (val) => {
        const cleaned = String(val || '').replace(/[\s\-()]+/g, '');
        return /^(?:\+?88)?01[3-9]\d{8}$/.test(cleaned);
    };

    const handleFormSubmit = (e) => {
        e.preventDefault();
        if (!isPreview && onSubmit) {
            if (!isValidBdPhone(formData?.customer_phone)) {
                setPhoneClientError('সঠিক ১১ ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 01612152443, 8801612152443 বা +8801612152443)।');
                return;
            }
            setPhoneClientError('');
            onSubmit(e, activePkg, grandTotal);
        }
    };

    const scrollToForm = () => {
        const el = document.getElementById(isPreview ? 'lp-preview-checkout-form' : 'lp-checkout-form');
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const isMobileFrame = isPreview && previewMode === 'mobile';
    const rootClass = `lp-scope ${isMobileFrame ? 'lp-mobile' : 'lp-desktop'}`;

    const renderCheckoutCard = (isModern = false) => (
        <div
            id={isPreview ? 'lp-preview-checkout-form' : 'lp-checkout-form'}
            style={{
                background: '#ffffff',
                borderRadius: isModern ? '18px' : '16px',
                border: isModern ? `2px solid ${accent}` : '1px solid #e5e7eb',
                overflow: 'hidden',
                boxShadow: isModern ? `0 18px 40px -12px ${accent}33` : '0 4px 16px rgba(0,0,0,0.06)',
                position: !isPreview && !isMobileFrame ? 'sticky' : 'static',
                top: '20px',
            }}
        >
            <div
                style={{
                    padding: '16px 18px',
                    background: isModern ? `linear-gradient(135deg, ${accent}, #111827)` : '#111111',
                    color: '#ffffff',
                }}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '15px' }}>
                    <ShoppingCart size={18} />
                    <span>{landingPage?.form_title || 'নিচের ফর্মটি পূরণ করে অর্ডার করুন'}</span>
                </div>
                <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.78)', marginTop: '3px' }}>
                    {landingPage?.form_subtitle || 'পণ্য পেয়ে টাকা দিন - ক্যাশ অন ডেলিভারি'}
                </div>
            </div>

            <form onSubmit={handleFormSubmit} style={{ padding: '18px' }}>
                {(errors?.order_limit || errors?.stock) && (
                    <div
                        style={{
                            background: '#fef2f2',
                            border: '1px solid #fecaca',
                            color: '#b91c1c',
                            fontSize: '12px',
                            padding: '10px 12px',
                            borderRadius: '10px',
                            marginBottom: '14px',
                        }}
                    >
                        {errors.order_limit || errors.stock}
                    </div>
                )}

                <div
                    style={{
                        borderRadius: '12px',
                        padding: '12px 14px',
                        marginBottom: '14px',
                        backgroundColor: `${accent}0d`,
                        border: `1px solid ${accent}33`,
                    }}
                >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '5px' }}>
                        <span>পণ্যের মূল্য</span>
                        <span style={{ fontWeight: 600 }}>{currencySymbol}{Number(pkgPrice).toLocaleString()}</span>
                    </div>
                    <div
                        style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            fontSize: '13px',
                            paddingBottom: '8px',
                            borderBottom: '1px solid rgba(0,0,0,0.08)',
                        }}
                    >
                        <span>ডেলিভারি চার্জ</span>
                        <span style={{ fontWeight: 600, color: isFreeDelivery ? '#0b8253' : '#111111' }}>
                            {isFreeDelivery ? 'ফ্রি ডেলিভারি' : `${currencySymbol}${Number(shippingFee).toLocaleString()}`}
                        </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '8px', fontWeight: 700 }}>
                        <span style={{ fontSize: '14px' }}>মোট</span>
                        <span style={{ fontSize: '19px', color: accent }}>
                            {currencySymbol}{Number(grandTotal).toLocaleString()}
                        </span>
                    </div>
                </div>

                {!isFreeDelivery && (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '14px' }}>
                        <button
                            type="button"
                            onClick={() => selectZone('inside_dhaka')}
                            style={{
                                padding: '9px 8px',
                                borderRadius: '9px',
                                fontSize: '12px',
                                fontWeight: 600,
                                cursor: 'pointer',
                                border: deliveryZone === 'inside_dhaka' ? '1.5px solid #111827' : '1.5px solid #d1d5db',
                                background: deliveryZone === 'inside_dhaka' ? '#111827' : '#ffffff',
                                color: deliveryZone === 'inside_dhaka' ? '#ffffff' : '#374151',
                            }}
                        >
                            ঢাকার ভিতরে ({currencySymbol}{shippingConfig?.inside_charge ?? 70})
                        </button>
                        <button
                            type="button"
                            onClick={() => selectZone('outside_dhaka')}
                            style={{
                                padding: '9px 8px',
                                borderRadius: '9px',
                                fontSize: '12px',
                                fontWeight: 600,
                                cursor: 'pointer',
                                border: deliveryZone === 'outside_dhaka' ? '1.5px solid #111827' : '1.5px solid #d1d5db',
                                background: deliveryZone === 'outside_dhaka' ? '#111827' : '#ffffff',
                                color: deliveryZone === 'outside_dhaka' ? '#ffffff' : '#374151',
                            }}
                        >
                            ঢাকার বাইরে ({currencySymbol}{shippingConfig?.outside_charge ?? 130})
                        </button>
                    </div>
                )}

                <div style={{ marginBottom: '10px' }}>
                    <input
                        type="text"
                        required={!isPreview}
                        value={formData?.customer_name ?? ''}
                        onChange={(e) => setFormData?.('customer_name', e.target.value)}
                        readOnly={isPreview}
                        placeholder="আপনার পুরো নাম *"
                        className={`lp-input ${errors?.customer_name ? 'lp-input-err' : ''}`}
                    />
                    {errors?.customer_name && (
                        <div style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px' }}>{errors.customer_name}</div>
                    )}
                </div>

                <div style={{ marginBottom: '10px' }}>
                    <input
                        type="tel"
                        required={!isPreview}
                        value={formData?.customer_phone ?? ''}
                        onChange={(e) => {
                            setFormData?.('customer_phone', e.target.value);
                            if (phoneClientError) setPhoneClientError('');
                        }}
                        readOnly={isPreview}
                        placeholder="মোবাইল নম্বর (01XXXXXXXXX) *"
                        className={`lp-input ${(errors?.customer_phone || phoneClientError) ? 'lp-input-err' : ''}`}
                    />
                    {(phoneClientError || errors?.customer_phone) && (
                        <div style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px' }}>{phoneClientError || errors.customer_phone}</div>
                    )}
                </div>

                <div style={{ marginBottom: '14px' }}>
                    <textarea
                        rows={3}
                        required={!isPreview}
                        value={formData?.shipping_address ?? ''}
                        onChange={(e) => setFormData?.('shipping_address', e.target.value)}
                        readOnly={isPreview}
                        placeholder="সম্পূর্ণ ডেলিভারি ঠিকানা *"
                        className={`lp-input ${errors?.shipping_address ? 'lp-input-err' : ''}`}
                    />
                    {errors?.shipping_address && (
                        <div style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px' }}>{errors.shipping_address}</div>
                    )}
                </div>

                <button
                    type="submit"
                    disabled={processing}
                    style={{
                        width: '100%',
                        padding: '13px 16px',
                        borderRadius: '11px',
                        border: 'none',
                        backgroundColor: accent,
                        color: '#ffffff',
                        fontWeight: 700,
                        fontSize: '15px',
                        cursor: isPreview ? 'default' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        boxShadow: `0 8px 20px -6px ${accent}88`,
                    }}
                >
                    <ShoppingCart size={17} />
                    <span>{processing ? 'অর্ডার প্রসেস হচ্ছে...' : (landingPage?.cta_text || 'অর্ডার করুন')}</span>
                </button>

                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        fontSize: '11px',
                        color: '#6b7280',
                        marginTop: '10px',
                    }}
                >
                    <Truck size={14} color="#0b8253" />
                    <span>ক্যাশ অন ডেলিভারি — পণ্য পেয়ে টাকা দিন</span>
                </div>

                {isModern && (
                    <div
                        style={{
                            display: 'flex',
                            justifyContent: 'center',
                            gap: '14px',
                            marginTop: '10px',
                            paddingTop: '10px',
                            borderTop: '1px dashed #e5e7eb',
                            fontSize: '11px',
                            color: '#4b5563',
                        }}
                    >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <ShieldCheck size={13} color={accent} /> 100% Original
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <Sparkles size={13} color={accent} /> Fast Delivery
                        </span>
                    </div>
                )}
            </form>
        </div>
    );

    const renderPackages = (isModern = false) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '14px' }}>
            {rawPackages.map((pkg, idx) => {
                const isSelected = safePkgIndex === idx;
                return (
                    <button
                        key={idx}
                        type="button"
                        onClick={() => selectPackage(idx)}
                        style={{
                            position: 'relative',
                            width: '100%',
                            textAlign: 'left',
                            background: isSelected ? `${accent}0f` : '#ffffff',
                            borderRadius: isModern ? '14px' : '12px',
                            padding: '13px 14px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '12px',
                            border: isSelected ? `2px solid ${accent}` : '1.5px solid #e5e7eb',
                            cursor: 'pointer',
                            boxShadow: isSelected && isModern ? `0 8px 20px -10px ${accent}66` : 'none',
                        }}
                    >
                        {pkg.badge && (
                            <span
                                style={{
                                    position: 'absolute',
                                    top: '-10px',
                                    right: '14px',
                                    padding: '2px 10px',
                                    borderRadius: '9999px',
                                    backgroundColor: isModern ? accent : '#dc2626',
                                    color: '#ffffff',
                                    fontWeight: 700,
                                    fontSize: '10px',
                                }}
                            >
                                ★ {pkg.badge}
                            </span>
                        )}

                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, flex: 1 }}>
                            <span
                                style={{
                                    width: '20px',
                                    height: '20px',
                                    borderRadius: '9999px',
                                    border: isSelected ? `2px solid ${accent}` : '2px solid #9ca3af',
                                    backgroundColor: isSelected ? accent : 'transparent',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    flexShrink: 0,
                                }}
                            >
                                {isSelected && <Check size={12} color="#ffffff" strokeWidth={3} />}
                            </span>

                            <img
                                src={productThumb}
                                alt={pkg.label}
                                style={{
                                    width: '52px',
                                    height: '52px',
                                    borderRadius: '10px',
                                    objectFit: 'cover',
                                    border: '1px solid #e5e7eb',
                                    flexShrink: 0,
                                }}
                            />

                            <div style={{ minWidth: 0 }}>
                                <div style={{ fontWeight: 700, color: '#111827', fontSize: '14px', lineHeight: 1.35 }}>
                                    {pkg.label || 'প্যাকেজ'}
                                </div>
                                <div style={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: '8px', marginTop: '3px' }}>
                                    <span style={{ fontWeight: 800, fontSize: '16px', color: accent }}>
                                        {currencySymbol}{Number(pkg.price || 0).toLocaleString()}
                                    </span>
                                    {pkg.regular_price && Number(pkg.regular_price) > Number(pkg.price || 0) && (
                                        <span
                                            style={{
                                                fontSize: '13px',
                                                color: '#9ca3af',
                                                textDecoration: 'line-through',
                                                fontWeight: 500,
                                            }}
                                        >
                                            {currencySymbol}{Number(pkg.regular_price).toLocaleString()}
                                        </span>
                                    )}
                                    {pkg.free_delivery && (
                                        <span
                                            style={{
                                                fontSize: '10px',
                                                fontWeight: 700,
                                                color: '#0b8253',
                                                background: '#dcfce7',
                                                padding: '2px 7px',
                                                borderRadius: '9999px',
                                            }}
                                        >
                                            Free Delivery
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    </button>
                );
            })}
        </div>
    );

    return (
        <div
            className={rootClass}
            style={{
                '--lp-accent': accent,
                fontFamily: "'Plus Jakarta Sans', 'Hind Siliguri', sans-serif",
                backgroundColor: template === 'modern' ? '#f8fafc' : '#fafafa',
                minHeight: isPreview ? 'auto' : '100vh',
                paddingBottom: isPreview ? '24px' : '84px',
            }}
        >
            <style>{SCOPED_CSS}</style>

            {template === 'modern' ? (
                /* ================= MODERN EDITORIAL TEMPLATE ================= */
                <div>
                    {/* Dark Luxury Hero Banner */}
                    <div
                        style={{
                            background: `linear-gradient(135deg, #0f172a 0%, #1e293b 60%, ${accent}33 100%)`,
                            color: '#ffffff',
                            padding: isMobileFrame ? '20px 16px' : '32px 20px',
                        }}
                    >
                        <div style={{ maxWidth: '1100px', margin: '0 auto' }} className="lp-modern-hero">
                            <div>
                                <span
                                    style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '6px',
                                        padding: '4px 12px',
                                        borderRadius: '9999px',
                                        backgroundColor: `${accent}29`,
                                        border: `1px solid ${accent}66`,
                                        color: '#ffffff',
                                        fontSize: '11px',
                                        fontWeight: 700,
                                        marginBottom: '12px',
                                    }}
                                >
                                    <Sparkles size={12} /> 100% Authentic &amp; Cash on Delivery
                                </span>
                                <h1
                                    style={{
                                        fontSize: isMobileFrame ? '22px' : '30px',
                                        fontWeight: 800,
                                        lineHeight: 1.25,
                                        margin: '0 0 12px 0',
                                        color: '#ffffff',
                                    }}
                                >
                                    {landingPage?.title || product?.name || 'Product Landing Page'}
                                </h1>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginBottom: '16px' }}>
                                    <span style={{ fontSize: '22px', fontWeight: 800, color: '#fbbf24' }}>
                                        {currencySymbol}{Number(pkgPrice).toLocaleString()}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={scrollToForm}
                                        style={{
                                            padding: '10px 18px',
                                            borderRadius: '9999px',
                                            border: 'none',
                                            backgroundColor: accent,
                                            color: '#ffffff',
                                            fontWeight: 700,
                                            fontSize: '13px',
                                            cursor: 'pointer',
                                        }}
                                    >
                                        {landingPage?.cta_text || 'অর্ডার করুন'} →
                                    </button>
                                </div>
                            </div>
                            <div
                                style={{
                                    borderRadius: '18px',
                                    overflow: 'hidden',
                                    border: '2px solid rgba(255,255,255,0.15)',
                                    background: '#ffffff',
                                    boxShadow: '0 20px 35px -10px rgba(0,0,0,0.45)',
                                }}
                            >
                                <img
                                    src={heroImg}
                                    alt={landingPage?.title || 'Hero'}
                                    style={{ width: '100%', maxHeight: isMobileFrame ? '240px' : '320px', objectFit: 'cover', display: 'block' }}
                                />
                            </div>
                        </div>
                    </div>

                    <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '24px 16px' }}>
                        <div className="lp-grid-main">
                            <div>
                                {/* Packages */}
                                <div style={{ marginBottom: '24px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
                                        <span style={{ width: '4px', height: '20px', borderRadius: '99px', backgroundColor: accent }} />
                                        <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 800 }}>
                                            {landingPage?.package_heading || 'পণ্য বাছুন'}
                                        </h2>
                                    </div>
                                    {renderPackages(true)}
                                </div>

                                {/* Why Choose */}
                                {whyPoints.length > 0 && (
                                    <div style={{ marginBottom: '24px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                                            <span style={{ width: '4px', height: '20px', borderRadius: '99px', backgroundColor: accent }} />
                                            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 800 }}>
                                                {landingPage?.why_heading || `কেন ${landingPage?.title || 'এই পণ্য'}?`}
                                            </h2>
                                        </div>
                                        <div className="lp-grid-two">
                                            {whyPoints.map((pt, idx) => (
                                                <div
                                                    key={idx}
                                                    style={{
                                                        background: '#ffffff',
                                                        border: '1px solid #e2e8f0',
                                                        borderRadius: '14px',
                                                        padding: '13px',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: '10px',
                                                    }}
                                                >
                                                    <span
                                                        style={{
                                                            width: '30px',
                                                            height: '30px',
                                                            borderRadius: '10px',
                                                            backgroundColor: `${accent}1a`,
                                                            color: accent,
                                                            display: 'inline-flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            flexShrink: 0,
                                                        }}
                                                    >
                                                        <Check size={16} strokeWidth={2.8} />
                                                    </span>
                                                    <span style={{ fontSize: '14px', fontWeight: 700, lineHeight: 1.5, color: '#111827' }}>{pt.text}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* How To Use */}
                                {howToUseSteps.length > 0 && (
                                    <div style={{ marginBottom: '24px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                                            <span style={{ width: '4px', height: '20px', borderRadius: '99px', backgroundColor: accent }} />
                                            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 800 }}>
                                                {landingPage?.how_to_use_heading || 'ব্যবহারবিধি'}
                                            </h2>
                                        </div>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                            {howToUseSteps.map((st, idx) => (
                                                <div
                                                    key={idx}
                                                    style={{
                                                        background: '#ffffff',
                                                        border: '1px solid #e2e8f0',
                                                        borderRadius: '14px',
                                                        padding: '13px 14px',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: '12px',
                                                    }}
                                                >
                                                    <span
                                                        style={{
                                                            width: '28px',
                                                            height: '28px',
                                                            borderRadius: '9999px',
                                                            backgroundColor: accent,
                                                            color: '#ffffff',
                                                            fontWeight: 800,
                                                            fontSize: '12px',
                                                            display: 'inline-flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            flexShrink: 0,
                                                        }}
                                                    >
                                                        {idx + 1}
                                                    </span>
                                                                                                        <span style={{ fontSize: '14px', fontWeight: 700, lineHeight: 1.55, color: '#111827' }}>{st.text}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Reviews */}
                                {reviews.length > 0 && (
                                    <div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                                            <span style={{ width: '4px', height: '20px', borderRadius: '99px', backgroundColor: accent }} />
                                            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 800 }}>কাস্টমারদের মতামত</h2>
                                        </div>
                                        <div className="lp-grid-two">
                                            {reviews.map((rev, idx) => (
                                                <div
                                                    key={idx}
                                                    style={{
                                                        background: '#ffffff',
                                                        border: '1px solid #e2e8f0',
                                                        borderRadius: '14px',
                                                        padding: '14px',
                                                    }}
                                                >
                                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                            <span
                                                                style={{
                                                                    width: '28px',
                                                                    height: '28px',
                                                                    borderRadius: '9999px',
                                                                    backgroundColor: `${accent}1f`,
                                                                    color: accent,
                                                                    fontWeight: 800,
                                                                    fontSize: '12px',
                                                                    display: 'inline-flex',
                                                                    alignItems: 'center',
                                                                    justifyContent: 'center',
                                                                }}
                                                            >
                                                                {(rev.name || 'C').charAt(0).toUpperCase()}
                                                            </span>
                                                            <div>
                                                                <div style={{ fontWeight: 700, fontSize: '13px' }}>{rev.name}</div>
                                                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', marginTop: '2px' }}>
                                                                    {[1, 2, 3, 4, 5].map((s) => (
                                                                        <Star
                                                                            key={s}
                                                                            size={15}
                                                                            fill={s <= (rev.rating || 5) ? '#fbbf24' : 'none'}
                                                                            color={s <= (rev.rating || 5) ? '#f59e0b' : '#d1d5db'}
                                                                            strokeWidth={1.8}
                                                                        />
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <span style={{ fontSize: '10px', fontWeight: 700, color: '#0b8253', background: '#dcfce7', padding: '2px 8px', borderRadius: '99px' }}>
                                                            ✓ Verified
                                                        </span>
                                                    </div>
                                                    <p style={{ margin: 0, fontSize: '12px', color: '#4b5563' }}>{rev.comment}</p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div>{renderCheckoutCard(true)}</div>
                        </div>
                    </div>
                </div>
            ) : (
                /* ================= CLASSIC CONVERSION TEMPLATE ================= */
                <div style={{ maxWidth: '1120px', margin: '0 auto', padding: '18px 16px 24px' }}>
                    <div className="lp-grid-main">
                        <div>
                            {/* Top Accent Title Pill */}
                            <div
                                style={{
                                    backgroundColor: accent,
                                    color: '#ffffff',
                                    textAlign: 'center',
                                    fontWeight: 700,
                                    padding: '10px 16px',
                                    borderRadius: '12px',
                                    fontSize: isMobileFrame ? '17px' : '21px',
                                    marginBottom: '14px',
                                }}
                            >
                                {landingPage?.title || product?.name || 'Product Landing Page'}
                            </div>

                            {/* Hero Banner */}
                            <div
                                style={{
                                    borderRadius: '16px',
                                    overflow: 'hidden',
                                    border: '1px solid #e5e7eb',
                                    background: '#ffffff',
                                    marginBottom: '18px',
                                }}
                            >
                                <img
                                    src={heroImg}
                                    alt={landingPage?.title || 'Hero'}
                                    style={{
                                        width: '100%',
                                        maxHeight: isMobileFrame ? '250px' : '420px',
                                        objectFit: 'cover',
                                        display: 'block',
                                    }}
                                />
                            </div>

                            {/* Package Heading Pill */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: '18px 0' }}>
                                <div style={{ flex: 1, height: '1px', background: '#e5e7eb' }} />
                                <span
                                    style={{
                                        padding: '5px 14px',
                                        borderRadius: '9999px',
                                        backgroundColor: accent,
                                        color: '#ffffff',
                                        fontWeight: 700,
                                        fontSize: '12px',
                                    }}
                                >
                                    {landingPage?.package_heading || 'পণ্য বাছুন'}
                                </span>
                                <div style={{ flex: 1, height: '1px', background: '#e5e7eb' }} />
                            </div>

                            {renderPackages(false)}

                            {/* Selected Summary Strip */}
                            <div
                                style={{
                                    borderRadius: '12px',
                                    padding: '11px 14px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    fontWeight: 700,
                                    fontSize: '13px',
                                    marginBottom: '20px',
                                    border: `1px solid ${accent}44`,
                                    backgroundColor: `${accent}12`,
                                    color: accent,
                                }}
                            >
                                <span>মোট ({activePkg?.label})</span>
                                <span>{currencySymbol}{Number(pkgPrice).toLocaleString()}</span>
                            </div>

                            {/* Why Choose */}
                            {whyPoints.length > 0 && (
                                <div style={{ margin: '20px 0' }}>
                                    <div style={{ textAlign: 'center', marginBottom: '12px' }}>
                                        <h2 style={{ fontWeight: 800, fontSize: '18px', margin: '0 0 6px 0' }}>
                                            {landingPage?.why_heading || `কেন ${landingPage?.title || 'এই পণ্য'}?`}
                                        </h2>
                                        <div style={{ width: '48px', height: '3px', borderRadius: '99px', backgroundColor: accent, margin: '0 auto' }} />
                                    </div>
                                    <div className="lp-grid-two">
                                        {whyPoints.map((pt, idx) => (
                                            <div
                                                key={idx}
                                                style={{
                                                    background: '#ffffff',
                                                    border: '1px solid #e5e7eb',
                                                    borderRadius: '12px',
                                                    padding: '12px',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '10px',
                                                }}
                                            >
                                                <span
                                                    style={{
                                                        width: '30px',
                                                        height: '30px',
                                                        borderRadius: '9999px',
                                                        backgroundColor: `${accent}1a`,
                                                        color: accent,
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        flexShrink: 0,
                                                    }}
                                                >
                                                    <ThumbsUp size={14} />
                                                </span>
                                                <span style={{ fontSize: '14px', fontWeight: 700, lineHeight: 1.5, color: '#111827' }}>{pt.text}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* How To Use */}
                            {howToUseSteps.length > 0 && (
                                <div style={{ margin: '20px 0' }}>
                                    <div style={{ textAlign: 'center', marginBottom: '12px' }}>
                                        <h2 style={{ fontWeight: 800, fontSize: '18px', margin: '0 0 6px 0' }}>
                                            {landingPage?.how_to_use_heading || 'ব্যবহারবিধি'}
                                        </h2>
                                        <div style={{ width: '48px', height: '3px', borderRadius: '99px', backgroundColor: accent, margin: '0 auto' }} />
                                    </div>
                                    <div className="lp-grid-two">
                                        {howToUseSteps.map((st, idx) => (
                                            <div
                                                key={idx}
                                                style={{
                                                    background: '#ffffff',
                                                    border: '1px solid #e5e7eb',
                                                    borderRadius: '12px',
                                                    padding: '12px',
                                                    display: 'flex',
                                                    alignItems: 'flex-start',
                                                    gap: '10px',
                                                }}
                                            >
                                                <span
                                                    style={{
                                                        width: '28px',
                                                        height: '28px',
                                                        borderRadius: '9999px',
                                                        backgroundColor: `${accent}1a`,
                                                        color: accent,
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        flexShrink: 0,
                                                        fontWeight: 700,
                                                        fontSize: '12px',
                                                    }}
                                                >
                                                    {idx + 1}
                                                </span>
                                                                                                    <span style={{ fontSize: '14px', fontWeight: 700, lineHeight: 1.55, color: '#111827' }}>{st.text}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Reviews */}
                            {reviews.length > 0 && (
                                <div style={{ margin: '20px 0' }}>
                                    <div style={{ textAlign: 'center', marginBottom: '12px' }}>
                                        <h2 style={{ fontWeight: 800, fontSize: '18px', margin: '0 0 6px 0' }}>কাস্টমারদের মতামত</h2>
                                        <div style={{ width: '48px', height: '3px', borderRadius: '99px', backgroundColor: accent, margin: '0 auto' }} />
                                    </div>
                                    <div className="lp-grid-two">
                                        {reviews.map((rev, idx) => (
                                            <div
                                                key={idx}
                                                style={{
                                                    background: '#ffffff',
                                                    border: '1px solid #e5e7eb',
                                                    borderRadius: '12px',
                                                    padding: '12px',
                                                }}
                                            >
                                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                                                    <div>
                                                        <div style={{ fontWeight: 700, fontSize: '13px' }}>{rev.name}</div>
                                                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', marginTop: '2px' }}>
                                                            {[1, 2, 3, 4, 5].map((s) => (
                                                                <Star
                                                                    key={s}
                                                                    size={15}
                                                                    fill={s <= (rev.rating || 5) ? '#fbbf24' : 'none'}
                                                                    color={s <= (rev.rating || 5) ? '#f59e0b' : '#d1d5db'}
                                                                    strokeWidth={1.8}
                                                                />
                                                            ))}
                                                        </div>
                                                    </div>
                                                    <span style={{ fontSize: '10px', fontWeight: 700, color: '#0b8253', background: '#dcfce7', padding: '2px 8px', borderRadius: '99px' }}>
                                                        ✓ Verified
                                                    </span>
                                                </div>
                                                <p style={{ margin: 0, fontSize: '12px', color: '#4b5563' }}>{rev.comment}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div>{renderCheckoutCard(false)}</div>
                    </div>
                </div>
            )}

            {/* Mobile Sticky Bottom Quick-Jump CTA (live storefront only) */}
            {!isPreview && (
                <div
                    className="d-lg-none"
                    style={{
                        position: 'fixed',
                        bottom: 0,
                        left: 0,
                        right: 0,
                        background: '#ffffff',
                        borderTop: '1px solid #e5e7eb',
                        padding: '10px 16px',
                        boxShadow: '0 -6px 20px rgba(0,0,0,0.08)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                        zIndex: 50,
                    }}
                >
                    <div>
                        <div style={{ fontSize: '11px', color: '#6b7280' }}>{activePkg?.label}</div>
                        <div style={{ fontWeight: 800, fontSize: '16px', color: accent }}>
                            {currencySymbol}{Number(grandTotal).toLocaleString()}
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={scrollToForm}
                        style={{
                            border: 'none',
                            backgroundColor: accent,
                            color: '#ffffff',
                            fontWeight: 700,
                            padding: '10px 18px',
                            borderRadius: '10px',
                            fontSize: '13px',
                            cursor: 'pointer',
                        }}
                    >
                        {landingPage?.cta_text || 'অর্ডার করুন'}
                    </button>
                </div>
            )}
        </div>
    );
}
