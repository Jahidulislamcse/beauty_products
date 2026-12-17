/**
 * Unified Storefront Pixel & Analytics Event Tracker
 * Supports Meta Pixel (fbq), Google Analytics 4 (gtag), and TikTok Pixel (ttq).
 */

const safeNumber = (val, fallback = 0) => {
    const num = Number(val);
    return Number.isFinite(num) ? num : fallback;
};

export function trackPageView() {
    if (typeof window === 'undefined') return;
    if (window.location.pathname.startsWith('/admin')) return;

    try {
        if (typeof window.fbq === 'function') {
            window.fbq('track', 'PageView');
        }
        if (typeof window.gtag === 'function') {
            window.gtag('event', 'page_view', {
                page_path: window.location.pathname + window.location.search,
                page_title: document.title,
            });
        }
        if (window.ttq && typeof window.ttq.page === 'function') {
            window.ttq.page();
        }
    } catch {
        // Never break storefront UX if an ad-blocker blocks pixel globals
    }
}

export function trackViewContent({ id, name, category = '', price = 0, currency = 'BDT' }) {
    if (typeof window === 'undefined' || !id) return;

    const value = safeNumber(price, 0);

    try {
        if (typeof window.fbq === 'function') {
            window.fbq('track', 'ViewContent', {
                content_ids: [String(id)],
                content_name: name || '',
                content_category: category || '',
                content_type: 'product',
                value,
                currency,
            });
        }
        if (typeof window.gtag === 'function') {
            window.gtag('event', 'view_item', {
                currency,
                value,
                items: [
                    {
                        item_id: String(id),
                        item_name: name || '',
                        item_category: category || '',
                        price: value,
                    },
                ],
            });
        }
        if (window.ttq && typeof window.ttq.track === 'function') {
            window.ttq.track('ViewContent', {
                content_id: String(id),
                content_name: name || '',
                content_type: 'product',
                value,
                currency,
            });
        }
    } catch {
        // Ignore tracker errors
    }
}

export function trackAddToCart({ id, name, price = 0, quantity = 1, currency = 'BDT' }) {
    if (typeof window === 'undefined' || !id) return;

    const unitPrice = safeNumber(price, 0);
    const qty = Math.max(1, safeNumber(quantity, 1));
    const value = unitPrice * qty;

    try {
        if (typeof window.fbq === 'function') {
            window.fbq('track', 'AddToCart', {
                content_ids: [String(id)],
                content_name: name || '',
                content_type: 'product',
                value,
                currency,
                num_items: qty,
            });
        }
        if (typeof window.gtag === 'function') {
            window.gtag('event', 'add_to_cart', {
                currency,
                value,
                items: [
                    {
                        item_id: String(id),
                        item_name: name || '',
                        price: unitPrice,
                        quantity: qty,
                    },
                ],
            });
        }
        if (window.ttq && typeof window.ttq.track === 'function') {
            window.ttq.track('AddToCart', {
                content_id: String(id),
                content_name: name || '',
                content_type: 'product',
                quantity: qty,
                value,
                currency,
            });
        }
    } catch {
        // Ignore tracker errors
    }
}

export function trackInitiateCheckout({ items = [], total = 0, currency = 'BDT' }) {
    if (typeof window === 'undefined' || !items.length) return;

    const value = safeNumber(total, 0);
    const contentIds = items.map((item) => String(item.product_id || item.id || '')).filter(Boolean);
    const numItems = items.reduce((sum, item) => sum + Math.max(1, safeNumber(item.quantity, 1)), 0);

    try {
        if (typeof window.fbq === 'function') {
            window.fbq('track', 'InitiateCheckout', {
                content_ids: contentIds,
                content_type: 'product',
                num_items: numItems,
                value,
                currency,
            });
        }
        if (typeof window.gtag === 'function') {
            window.gtag('event', 'begin_checkout', {
                currency,
                value,
                items: items.map((item) => ({
                    item_id: String(item.product_id || item.id || ''),
                    item_name: item.product_name || item.name || '',
                    price: safeNumber(item.unit_price || item.price, 0),
                    quantity: Math.max(1, safeNumber(item.quantity, 1)),
                })),
            });
        }
        if (window.ttq && typeof window.ttq.track === 'function') {
            window.ttq.track('InitiateCheckout', {
                content_type: 'product',
                quantity: numItems,
                value,
                currency,
            });
        }
    } catch {
        // Ignore tracker errors
    }
}

export function trackPurchase({
    orderNumber,
    items = [],
    total = 0,
    currency = 'BDT',
    googleAdsId = '',
    googleAdsConversionLabel = '',
}) {
    if (typeof window === 'undefined' || !orderNumber) return;

    // Deduplicate Purchase events per order number in this browser session
    const storageKey = `orio_pixel_purchased_${orderNumber}`;
    try {
        if (window.sessionStorage && window.sessionStorage.getItem(storageKey)) {
            return;
        }
        if (window.sessionStorage) {
            window.sessionStorage.setItem(storageKey, '1');
        }
    } catch {
        // Continue even if sessionStorage is restricted
    }

    const value = safeNumber(total, 0);
    const contentIds = items.map((item) => String(item.product_id || item.id || '')).filter(Boolean);
    const numItems = items.reduce((sum, item) => sum + Math.max(1, safeNumber(item.quantity, 1)), 0);

    try {
        if (typeof window.fbq === 'function') {
            window.fbq(
                'track',
                'Purchase',
                {
                    content_ids: contentIds,
                    content_type: 'product',
                    num_items: numItems,
                    value,
                    currency,
                },
                { eventID: String(orderNumber) }
            );
        }
        if (typeof window.gtag === 'function') {
            window.gtag('event', 'purchase', {
                transaction_id: String(orderNumber),
                currency,
                value,
                items: items.map((item) => ({
                    item_id: String(item.product_id || item.id || ''),
                    item_name: item.product_name || item.name || '',
                    price: safeNumber(item.unit_price || item.price, 0),
                    quantity: Math.max(1, safeNumber(item.quantity, 1)),
                })),
            });

            if (googleAdsId && googleAdsConversionLabel) {
                window.gtag('event', 'conversion', {
                    send_to: `${googleAdsId}/${googleAdsConversionLabel}`,
                    value,
                    currency,
                    transaction_id: String(orderNumber),
                });
            }
        }
        if (window.ttq && typeof window.ttq.track === 'function') {
            window.ttq.track('CompletePayment', {
                content_type: 'product',
                quantity: numItems,
                value,
                currency,
            });
        }
    } catch {
        // Ignore tracker errors
    }
}
