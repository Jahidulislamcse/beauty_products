import { usePage } from '@inertiajs/react';

export function getCurrencySymbol(settings = {}) {
    return settings?.currency_symbol || settings?.default_currency_symbol || '৳';
}

export function getCurrencyCode(settings = {}) {
    return settings?.currency_code || settings?.default_currency_code || 'BDT';
}

export function formatMoney(amount, settings = {}, options = {}) {
    const symbol = getCurrencySymbol(settings);
    const position = settings?.currency_position || 'left';
    const num = Number(amount || 0);
    const formatted = num.toLocaleString(undefined, options);

    return position === 'right' ? `${formatted}${symbol}` : `${symbol}${formatted}`;
}

export function useCurrency() {
    const { props = {} } = usePage();
    const settings = props?.settings || {};
    const currencySymbol = getCurrencySymbol(settings);
    const currencyCode = getCurrencyCode(settings);
    const currencyPosition = settings?.currency_position || 'left';

    const format = (amount, options = {}) => formatMoney(amount, settings, options);

    return {
        currencySymbol,
        currencyCode,
        currencyPosition,
        format,
    };
}
