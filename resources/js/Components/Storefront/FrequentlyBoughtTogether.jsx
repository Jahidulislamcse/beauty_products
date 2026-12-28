import React, { useState, useMemo, useEffect } from 'react';
import { sanitizeImageUrl } from '@/Utils/image';

export default function FrequentlyBoughtTogether({
    mainProduct,
    bundles = [],
    currencySymbol = '৳',
    onSelectionChange,
}) {
    if (!mainProduct || !bundles || bundles.length === 0) {
        return null;
    }

    // Take top 2 bundle pairings max
    const bundleItems = useMemo(() => {
        return bundles.slice(0, 2).map((b, idx) => {
            const product = b.paired_product || b.pairedProduct;
            return {
                bundleId: b.id || idx,
                product: product,
                discountPercentage: parseFloat(b.discount_percentage || 5.00),
                badgeLabel: b.badge_label || 'Best Combo',
            };
        }).filter(b => b.product && b.product.id !== mainProduct.id);
    }, [bundles, mainProduct]);

    if (bundleItems.length === 0) {
        return null;
    }

    // Do NOT check combo items automatically — start unchecked
    const [selectedMap, setSelectedMap] = useState({});

    // Selected variants state for companion items
    const [selectedVariants, setSelectedVariants] = useState(() => {
        const initial = {};
        bundleItems.forEach((b) => {
            const vars = b.product.variants || [];
            const inStock = vars.find(v => v.stock_quantity > 0) || vars[0];
            if (inStock) initial[b.product.id] = inStock.id;
        });
        return initial;
    });

    const toggleItem = (productId) => {
        setSelectedMap(prev => ({ ...prev, [productId]: !prev[productId] }));
    };

    // Notify parent (ProductDetail) whenever checked combo items or their variants change
    useEffect(() => {
        if (typeof onSelectionChange !== 'function') return;
        const selected = bundleItems
            .filter(b => !!selectedMap[b.product.id])
            .map(b => ({
                product_id: b.product.id,
                variant_id: selectedVariants[b.product.id] || null,
                quantity: 1,
            }));
        onSelectionChange(selected);
    }, [selectedMap, selectedVariants, bundleItems, onSelectionChange]);

    const getImage = (prod) => {
        const raw = prod?.primary_image_url
            || prod?.primary_image?.image_url
            || prod?.primary_image?.image_path
            || prod?.image
            || '/storefront/img/product/1.jpg';
        return sanitizeImageUrl(raw, '/storefront/img/product/1.jpg');
    };

    return (
        <section className="oubd-bundle-section my-3 p-2.5 p-md-3 rounded-3 bg-light border">
            <div className="d-flex align-items-center justify-content-between pb-2 mb-3 border-bottom gap-2 flex-wrap">
                <div className="d-flex align-items-center gap-2">
                    <span className="badge bg-dark text-white fw-bold font-size-10 text-uppercase tracking-wider px-2 py-1">
                        Best Combo
                    </span>
                    <span className="fw-bold font-size-13 text-dark">
                        Buy Together &amp; Save 5%
                    </span>
                </div>
                <span className="font-size-11 text-muted">
                    Check to include
                </span>
            </div>

            <div className="d-flex flex-column gap-3">
                {bundleItems.map((b) => {
                    const compPrice = parseFloat(b.product.effective_price || b.product.base_price || 0);
                    const variants = b.product.variants || [];
                    const isChecked = !!selectedMap[b.product.id];

                    return (
                        <div
                            key={b.product.id}
                            className={`position-relative ${!isChecked ? 'mt-3' : ''}`}
                        >
                            {!isChecked && (
                                <div
                                    className="oubd-combo-bent-arrow position-absolute pointer-events-none"
                                    style={{ top: '-26px', left: '10px', zIndex: 5 }}
                                    aria-hidden="true"
                                >
                                    <svg
                                        width="38"
                                        height="30"
                                        viewBox="0 0 38 30"
                                        fill="none"
                                        xmlns="http://www.w3.org/2000/svg"
                                    >
                                        <path
                                            d="M34 3C22 2 12 9 10 24"
                                            stroke="#e11d48"
                                            strokeWidth="2.8"
                                            strokeLinecap="round"
                                        />
                                        <path
                                            d="M4.5 19.5L9.8 25.8L16.2 20.6"
                                            stroke="#e11d48"
                                            strokeWidth="2.8"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                        />
                                    </svg>
                                </div>
                            )}

                            <div
                                className={`p-2 rounded-3 border bg-white transition w-100 overflow-hidden ${
                                    isChecked
                                        ? 'border-dark shadow-sm'
                                        : 'border-danger-subtle oubd-combo-bump'
                                }`}
                            >
                                <label
                                    htmlFor={`bundle-check-${b.product.id}`}
                                    className="d-flex align-items-center gap-2 cursor-pointer mb-0 w-100 overflow-hidden"
                                >
                                    <input
                                        className="form-check-input mt-0 cursor-pointer flex-shrink-0"
                                        type="checkbox"
                                        id={`bundle-check-${b.product.id}`}
                                        checked={isChecked}
                                        onChange={() => toggleItem(b.product.id)}
                                    />
                                    <img
                                        src={getImage(b.product)}
                                        alt={b.product.name}
                                        className="rounded-2 border flex-shrink-0"
                                        style={{ width: '42px', height: '42px', objectFit: 'cover' }}
                                        loading="lazy"
                                    />
                                    <div className="flex-grow-1 overflow-hidden" style={{ minWidth: 0 }}>
                                        <div className="font-size-12 fw-semibold text-dark text-truncate">
                                            <span className="text-success me-1">+ {b.badgeLabel}:</span>
                                            {b.product.name}
                                        </div>
                                        <div className="font-size-12 fw-bold text-dark">
                                            {currencySymbol}{Number(compPrice).toLocaleString()}
                                        </div>
                                    </div>
                                </label>

                                {variants.length > 0 && isChecked && (
                                    <div className="mt-2 ps-4">
                                        <select
                                            className="form-select form-select-sm font-size-12 border-secondary-subtle"
                                            value={selectedVariants[b.product.id] || ''}
                                            onChange={(e) => {
                                                const val = e.target.value;
                                                setSelectedVariants(prev => ({ ...prev, [b.product.id]: val }));
                                            }}
                                        >
                                            {variants.map(v => (
                                                <option key={v.id} value={v.id} disabled={v.stock_quantity <= 0}>
                                                    {v.title || v.name || `${v.size || ''} ${v.color || ''}`.trim()} {v.stock_quantity <= 0 ? '(Sold Out)' : ''}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}
