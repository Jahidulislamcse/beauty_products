import React, { useEffect } from 'react';
import { Head, useForm } from '@inertiajs/react';
import LandingPageTemplate from '@/Components/Storefront/LandingPageTemplate';
import { trackViewContent, trackInitiateCheckout } from '@/Utils/pixel';

export default function LandingPage({
    landingPage,
    shippingConfig = { inside_charge: 70, outside_charge: 130 },
    settings = {},
}) {
    if (!landingPage || !landingPage.product) return null;

    const product = landingPage.product;
    const currencySymbol = settings.currency_symbol || '৳';

    const { data, setData, post, processing, errors } = useForm({
        customer_name: '',
        customer_phone: '',
        shipping_address: '',
        delivery_zone: 'inside_dhaka',
        package_index: 0,
    });

    const packages = Array.isArray(landingPage.packages) && landingPage.packages.length > 0
        ? landingPage.packages
        : [{ label: product.name, quantity: 1, price: parseFloat(product.sale_price || product.base_price || 0) }];

    useEffect(() => {
        const firstPkg = packages[0];
        trackViewContent({
            id: product.id,
            name: landingPage.title || product.name,
            price: parseFloat(firstPkg?.price || product.sale_price || product.base_price || 0),
            currency: settings.currency_code || 'BDT',
        });
    }, [landingPage.id]);

    const handleSubmit = (e, activePkg, grandTotal) => {
        e.preventDefault();
        trackInitiateCheckout({
            items: [{
                product_id: product.id,
                product_name: activePkg?.label || product.name,
                unit_price: parseFloat(activePkg?.price || 0),
                quantity: activePkg?.quantity || 1,
            }],
            total: grandTotal,
            currency: settings.currency_code || 'BDT',
        });
        post(`/lp/${landingPage.slug}/order`, {
            preserveScroll: true,
        });
    };

    return (
        <>
            <Head title={landingPage.title || product.name} />
            <LandingPageTemplate
                landingPage={landingPage}
                shippingConfig={shippingConfig}
                currencySymbol={currencySymbol}
                isPreview={false}
                formData={data}
                setFormData={setData}
                onSubmit={handleSubmit}
                processing={processing}
                errors={errors}
            />
        </>
    );
}
