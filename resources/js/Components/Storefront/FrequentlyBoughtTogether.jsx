import React, { useState, useMemo } from 'react';
import { router } from '@inertiajs/react';
import { sanitizeImageUrl } from '@/Utils/image';

export default function FrequentlyBoughtTogether({
    mainProduct,
    bundles = [],
    currencySymbol = '৳',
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
                badgeLabel: b.badge_label || 'Curated Companion',
            };
        }).filter(b => b.product && b.product.id !== mainProduct.id);
    }, [bundles, mainProduct]);

    if (bundleItems.length === 0) {
        return null;
    }

    // Checked state for items (main product is always index 0, companion items are indices 1..N)
    const [selectedMap, setSelectedMap] = useState(() => {
        const initial = { main: true };
        bundleItems.forEach((b) => {
            initial[b.product.id] = true;
        });
        return initial;
    });

    // Selected variants state
    const [selectedVariants, setSelectedVariants] = useState(() => {
        const initial = {};
        // Companion products variants
        bundleItems.forEach((b) => {
            const vars = b.product.variants || [];
            const inStock = vars.find(v => v.stock_quantity > 0) || vars[0];
            if (inStock) initial[b.product.id] = inStock.id;
        });
        return initial;
    });

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isOrderingCombo, setIsOrderingCombo] = useState(false);
    const [feedbackMessage, setFeedbackMessage] = useState(null);

    const toggleItem = (key) => {
        // At least main item or one item must remain selectable
        setSelectedMap(prev => ({ ...prev, [key]: !prev[key] }));
    };

    // Calculation
    const mainPrice = parseFloat(mainProduct.effective_price || mainProduct.base_price || 0);

    const { totalOriginal, totalDiscounted, totalSavings, checkedCount } = useMemo(() => {
        let original = 0;
        let count = 0;

        if (selectedMap.main) {
            original += mainPrice;
            count++;
        }

        bundleItems.forEach((b) => {
            if (selectedMap[b.product.id]) {
                const itemPrice = parseFloat(b.product.effective_price || b.product.base_price || 0);
                original += itemPrice;
                count++;
            }
        });

        // Apply 5% bundle discount when at least 2 items are selected
        const discountRate = count >= 2 ? 0.05 : 0.0;
        const savings = original * discountRate;
        const discounted = original - savings;

        return {
            totalOriginal: original,
            totalDiscounted: discounted,
            totalSavings: savings,
            checkedCount: count,
        };
    }, [selectedMap, bundleItems, mainPrice]);

    // Handle 1-click bundle purchase
    const submitBundle = (redirectToCheckout = false) => {
        if (checkedCount === 0) return;

        if (redirectToCheckout) {
            setIsOrderingCombo(true);
        } else {
            setIsSubmitting(true);
        }
        setFeedbackMessage(null);

        const itemsToAdd = [];

        if (selectedMap.main) {
            itemsToAdd.push({
                product_id: mainProduct.id,
                variant_id: null,
                quantity: 1,
            });
        }

        bundleItems.forEach((b) => {
            if (selectedMap[b.product.id]) {
                itemsToAdd.push({
                    product_id: b.product.id,
                    variant_id: selectedVariants[b.product.id] || null,
                    quantity: 1,
                });
            }
        });

        router.post('/bundles/add-to-cart', {
            items: itemsToAdd,
        }, {
            preserveScroll: !redirectToCheckout,
            onSuccess: () => {
                if (redirectToCheckout) {
                    router.visit('/checkout');
                } else {
                    setFeedbackMessage('Combo added to your bag!');
                    window.dispatchEvent(new CustomEvent('open-cart'));
                    setTimeout(() => setFeedbackMessage(null), 4000);
                }
            },
            onFinish: () => {
                setIsSubmitting(false);
                setIsOrderingCombo(false);
            },
        });
    };

    const getImage = (prod) => {
        const raw = prod?.primary_image_url
            || prod?.primary_image?.image_url
            || prod?.primary_image?.image_path
            || prod?.image
            || '/storefront/img/product/1.jpg';
        return sanitizeImageUrl(raw, '/storefront/img/product/1.jpg');
    };

    return (
        <section className="oubd-bundle-section my-3 p-2.5 p-md-3 rounded-3 bg-light border overflow-hidden">
            <div className="d-flex align-items-center justify-content-between pb-2 mb-2.5 border-bottom gap-2 flex-wrap">
                <div className="d-flex align-items-center gap-2">
                    <span className="badge bg-dark text-white fw-bold font-size-10 text-uppercase tracking-wider px-2 py-1">
                        Best Combo
                    </span>
                    <span className="fw-bold font-size-13 text-dark">
                        Buy Together &amp; Save {totalSavings > 0 ? `${currencySymbol}${Math.round(totalSavings).toLocaleString()}` : '5%'}
                    </span>
                </div>
                <span className="font-size-11 text-muted">
                    Select items below
                </span>
            </div>

            {feedbackMessage && (
                <div className="alert alert-success d-flex align-items-center gap-2 py-2 font-size-12 mb-3" role="alert">
                    <i className="ri-checkbox-circle-fill font-size-15" />
                    <span>{feedbackMessage}</span>
                </div>
            )}

            <div className="d-flex flex-column gap-2.5">
                {/* Main Product Row */}
                <label
                    htmlFor="bundle-main-check"
                    className={`d-flex align-items-center gap-2 p-2 rounded-3 border bg-white cursor-pointer transition w-100 overflow-hidden ${
                        selectedMap.main ? 'border-dark' : 'opacity-50'
                    }`}
                >
                    <input
                        className="form-check-input mt-0 cursor-pointer flex-shrink-0"
                        type="checkbox"
                        id="bundle-main-check"
                        checked={!!selectedMap.main}
                        onChange={() => toggleItem('main')}
                    />
                    <img
                        src={getImage(mainProduct)}
                        alt={mainProduct.name}
                        className="rounded-2 border flex-shrink-0"
                        style={{ width: '42px', height: '42px', objectFit: 'cover' }}
                        loading="lazy"
                    />
                    <div className="flex-grow-1 overflow-hidden" style={{ minWidth: 0 }}>
                        <div className="font-size-12 fw-semibold text-dark text-truncate">
                            <span className="text-muted me-1">This item:</span>
                            {mainProduct.name}
                        </div>
                        <div className="font-size-12 fw-bold text-dark">
                            {currencySymbol}{Number(mainPrice).toLocaleString()}
                        </div>
                    </div>
                </label>

                {/* Companion Items Rows */}
                {bundleItems.map((b) => {
                    const compPrice = parseFloat(b.product.effective_price || b.product.base_price || 0);
                    const variants = b.product.variants || [];
                    const isChecked = !!selectedMap[b.product.id];

                    return (
                        <div
                            key={b.product.id}
                            className={`p-2 rounded-3 border bg-white transition w-100 overflow-hidden ${
                                isChecked ? 'border-dark' : 'opacity-50'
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
                    );
                })}

                {/* Clear Total & Dual Combo Actions (Add to Bag / Order Combo Now) */}
                <div className="pt-2 mt-1 border-top">
                    <div className="d-flex align-items-center justify-content-between mb-2.5">
                        <span className="font-size-12 text-muted fw-medium">
                            Combo Total ({checkedCount} {checkedCount === 1 ? 'item' : 'items'}):
                        </span>
                        <div className="d-flex align-items-baseline gap-2">
                            <span className="fw-bold font-size-16 text-dark">
                                {currencySymbol}{Math.round(totalDiscounted).toLocaleString()}
                            </span>
                            {totalSavings > 0 && (
                                <span className="text-decoration-line-through text-muted font-size-12">
                                    {currencySymbol}{Math.round(totalOriginal).toLocaleString()}
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="d-flex align-items-center gap-2">
                        <button
                            type="button"
                            onClick={() => submitBundle(false)}
                            disabled={isSubmitting || isOrderingCombo || checkedCount === 0}
                            className="btn btn-outline-dark btn-sm flex-grow-1 py-2 fw-semibold font-size-12 d-flex align-items-center justify-content-center gap-1.5"
                        >
                            <i className="ri-shopping-cart-2-line font-size-14" />
                            <span>{isSubmitting ? 'Adding...' : 'Add Combo to Bag'}</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => submitBundle(true)}
                            disabled={isSubmitting || isOrderingCombo || checkedCount === 0}
                            className="btn btn-dark btn-sm flex-grow-1 py-2 fw-semibold font-size-12 d-flex align-items-center justify-content-center gap-1.5"
                        >
                            <i className="ri-shopping-bag-3-line font-size-14" />
                            <span>{isOrderingCombo ? 'Processing...' : 'Order Combo Now'}</span>
                        </button>
                    </div>
                </div>
            </div>
        </section>
    );
}
