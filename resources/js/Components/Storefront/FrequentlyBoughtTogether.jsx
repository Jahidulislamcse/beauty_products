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
    const handleAddBundleToCart = () => {
        if (checkedCount === 0) return;

        setIsSubmitting(true);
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
            preserveScroll: true,
            onSuccess: () => {
                setFeedbackMessage('Best combo items added to your cart!');
                window.dispatchEvent(new CustomEvent('open-cart'));
                setTimeout(() => setFeedbackMessage(null), 4000);
            },
            onFinish: () => setIsSubmitting(false),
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
        <section className="oubd-bundle-section my-3 p-3 rounded-3 bg-light border">
            <div className="d-flex align-items-center justify-content-between pb-2 mb-3 border-bottom gap-2">
                <div className="d-flex align-items-center gap-2">
                    <span className="badge bg-dark text-white fw-bold font-size-10 text-uppercase tracking-wider px-2 py-1">
                        Best Combo
                    </span>
                    <span className="fw-bold font-size-13 text-dark">
                        Buy Together &amp; Save 5%
                    </span>
                </div>
            </div>

            {feedbackMessage && (
                <div className="alert alert-success d-flex align-items-center gap-2 py-2 font-size-12 mb-3" role="alert">
                    <i className="ri-checkbox-circle-fill font-size-15" />
                    <span>{feedbackMessage}</span>
                </div>
            )}

            <div className="d-flex flex-column gap-3">
                {/* Visual Image Flow with '+' operators */}
                <div>
                    <div className="d-flex align-items-center flex-wrap gap-2">
                        {/* Main Product Image Card */}
                        <div className={`oubd-bundle-card ${selectedMap.main ? 'active' : 'opacity-40'}`}>
                            <div className="oubd-bundle-img-wrap" style={{ width: '54px', height: '54px' }}>
                                <img src={getImage(mainProduct)} alt={mainProduct.name} loading="lazy" />
                            </div>
                        </div>

                        {/* Plus operators and companions */}
                        {bundleItems.map((b) => (
                            <React.Fragment key={b.product.id}>
                                <div className="oubd-bundle-plus font-size-14 text-muted fw-bold">
                                    +
                                </div>
                                <div className={`oubd-bundle-card ${selectedMap[b.product.id] ? 'active' : 'opacity-40'}`}>
                                    <div className="oubd-bundle-img-wrap" style={{ width: '54px', height: '54px' }}>
                                        <img src={getImage(b.product)} alt={b.product.name} loading="lazy" />
                                    </div>
                                </div>
                            </React.Fragment>
                        ))}
                    </div>

                    {/* Interactive Item Checklist */}
                    <div className="mt-2 pt-2 border-top">
                        {/* Main item check */}
                        <div className="form-check d-flex align-items-center gap-2 mb-1 font-size-12">
                            <input
                                className="form-check-input mt-0 cursor-pointer"
                                type="checkbox"
                                id="bundle-main-check"
                                checked={!!selectedMap.main}
                                onChange={() => toggleItem('main')}
                            />
                            <label className="form-check-label cursor-pointer d-flex align-items-center flex-wrap gap-1" htmlFor="bundle-main-check">
                                <span className="fw-semibold text-dark">This item:</span>
                                <span>{mainProduct.name}</span>
                                <span className="fw-bold text-dark">({currencySymbol}{Number(mainPrice).toLocaleString()})</span>
                            </label>
                        </div>

                        {/* Companion items check */}
                        {bundleItems.map((b) => {
                            const compPrice = parseFloat(b.product.effective_price || b.product.base_price || 0);
                            const variants = b.product.variants || [];

                            return (
                                <div key={b.product.id} className="form-check d-flex align-items-center gap-2 mb-1 font-size-12">
                                    <input
                                        className="form-check-input mt-0 cursor-pointer"
                                        type="checkbox"
                                        id={`bundle-check-${b.product.id}`}
                                        checked={!!selectedMap[b.product.id]}
                                        onChange={() => toggleItem(b.product.id)}
                                    />
                                    <label className="form-check-label cursor-pointer d-flex align-items-center flex-wrap gap-2" htmlFor={`bundle-check-${b.product.id}`}>
                                        <span className="fw-semibold text-dark">{b.badgeLabel}:</span>
                                        <span>{b.product.name}</span>
                                        <span className="fw-bold text-dark">({currencySymbol}{Number(compPrice).toLocaleString()})</span>

                                        {/* Variant selection dropdown if available */}
                                        {variants.length > 0 && selectedMap[b.product.id] && (
                                            <select
                                                className="form-select form-select-sm py-0 px-2 font-size-11 d-inline-block w-auto border-secondary-subtle"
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
                                        )}
                                    </label>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Price summary & 1-click CTA */}
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-2 border-top">
                    <div>
                        <span className="font-size-12 text-muted me-1">Combo Price:</span>
                        <span className="fw-bold font-size-16 text-dark">
                            {currencySymbol}{Math.round(totalDiscounted).toLocaleString()}
                        </span>
                        {totalSavings > 0 && (
                            <span className="text-decoration-line-through text-muted font-size-12 ms-2">
                                {currencySymbol}{Math.round(totalOriginal).toLocaleString()}
                            </span>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={handleAddBundleToCart}
                        disabled={isSubmitting || checkedCount === 0}
                        className="btn btn-dark btn-sm px-3 py-2 fw-semibold font-size-12 d-flex align-items-center gap-1.5"
                    >
                        <i className="ri-shopping-bag-3-line font-size-14" />
                        <span>{isSubmitting ? 'Adding...' : `Add Combo (${checkedCount})`}</span>
                    </button>
                </div>
            </div>
        </section>
    );
}
