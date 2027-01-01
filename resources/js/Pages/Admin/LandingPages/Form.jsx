import React, { useState, useRef, useEffect } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { useCurrency } from '@/Utils/currency';
import Button from '@/Components/Common/Button';
import FormInput from '@/Components/Common/FormInput';
import LandingPageTemplate from '@/Components/Storefront/LandingPageTemplate';
import { ArrowLeft, Save, Plus, Trash2, Image as ImageIcon, Sparkles, ChevronDown, Search, Eye, EyeOff, Monitor, Smartphone, LayoutTemplate } from 'lucide-react';

const COLOR_PRESETS = [
    { label: 'Orange', value: '#ea580c' },
    { label: 'Magenta', value: '#ec4899' },
    { label: 'Emerald', value: '#0b8253' },
    { label: 'Royal Dark', value: '#111111' },
    { label: 'Violet', value: '#7c3aed' },
    { label: 'Crimson', value: '#be123c' },
];

export default function LandingPageForm({ landingPage = null, products = [] }) {
    const { currencySymbol } = useCurrency();
    const isEditing = Boolean(landingPage && landingPage.id);
    const [heroPreview, setHeroPreview] = useState(landingPage?.hero_image_url || null);
    const [productDropdownOpen, setProductDropdownOpen] = useState(false);
    const [productSearch, setProductSearch] = useState('');
    const [showPreview, setShowPreview] = useState(true);
    const [previewMode, setPreviewMode] = useState('mobile');
    const productPickerRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (productPickerRef.current && !productPickerRef.current.contains(e.target)) {
                setProductDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const { data, setData, post, processing, errors } = useForm({
        product_id: landingPage?.product_id ? String(landingPage.product_id) : '',
        title: landingPage?.title || '',
        slug: landingPage?.slug || '',
        template: landingPage?.template || 'classic',
        accent_color: landingPage?.accent_color || '#ea580c',
        hero_image: null,
        package_heading: landingPage?.package_heading || 'পণ্য বাছুন',
        packages: Array.isArray(landingPage?.packages) && landingPage.packages.length > 0
            ? landingPage.packages
            : [
                { label: '1 পিস প্যাক', quantity: 1, regular_price: '', price: '', badge: '', free_delivery: false },
                { label: '2 পিস কম্বো প্যাক', quantity: 2, regular_price: '', price: '', badge: 'ফ্রি ডেলিভারি', free_delivery: true },
            ],
        why_heading: landingPage?.why_heading || '',
        why_points: Array.isArray(landingPage?.why_points) && landingPage.why_points.length > 0
            ? landingPage.why_points
            : [{ text: '' }],
        how_to_use_heading: landingPage?.how_to_use_heading || 'ব্যবহারবিধি',
        how_to_use_steps: Array.isArray(landingPage?.how_to_use_steps) && landingPage.how_to_use_steps.length > 0
            ? landingPage.how_to_use_steps
            : [{ text: '' }],
        reviews: Array.isArray(landingPage?.reviews) ? landingPage.reviews : [],
        form_title: landingPage?.form_title || 'নিচের ফর্মটি পূরণ করে অর্ডার করুন',
        form_subtitle: landingPage?.form_subtitle || 'পণ্য পেয়ে টাকা দিন - ক্যাশ অন ডেলিভারি',
        cta_text: landingPage?.cta_text || 'অর্ডার করুন',
        is_active: landingPage ? Boolean(landingPage.is_active) : true,
    });

    const handleProductChange = (prodId) => {
        const selected = products.find((p) => String(p.id) === String(prodId));
        setData((prev) => {
            const next = { ...prev, product_id: prodId };
            if (selected && !prev.title) {
                next.title = selected.name;
                next.slug = selected.name.toLowerCase().trim().replace(/[^\w\s-]/g, '').replace(/[\s_-]+/g, '-');
                next.why_heading = `কেন ${selected.name}?`;
            }
            if (selected && prev.packages.length > 0 && !prev.packages[0].price) {
                const unitPrice = Number(selected.sale_price || selected.base_price || 0);
                const baseUnitPrice = Number(selected.base_price || unitPrice);
                next.packages = prev.packages.map((pkg, i) => ({
                    ...pkg,
                    regular_price: pkg.regular_price || (baseUnitPrice > unitPrice ? Math.round(baseUnitPrice * pkg.quantity) : ''),
                    price: pkg.price || (i === 0 ? unitPrice : Math.round(unitPrice * pkg.quantity * 0.9)),
                }));
            }
            return next;
        });
    };

    const handleHeroImage = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setData('hero_image', file);
        setHeroPreview(URL.createObjectURL(file));
    };

    const addPackage = () => {
        setData('packages', [
            ...data.packages,
            { label: '', quantity: 1, regular_price: '', price: '', badge: '', free_delivery: false },
        ]);
    };

    const updatePackage = (idx, key, val) => {
        const next = [...data.packages];
        next[idx] = { ...next[idx], [key]: val };
        setData('packages', next);
    };

    const removePackage = (idx) => {
        const next = [...data.packages];
        next.splice(idx, 1);
        setData('packages', next);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (isEditing) {
            post(`/admin/landing-pages/${landingPage.id}`, { forceFormData: true });
        } else {
            post('/admin/landing-pages', { forceFormData: true });
        }
    };

    const getProductThumb = (p) =>
        p?.primary_image_url ||
        p?.primary_image?.image_url ||
        p?.images?.[0]?.image_url ||
        p?.images?.[0]?.image_path ||
        '/storefront/img/product/1.jpg';

    const selectedProduct = products.find((p) => String(p.id) === String(data.product_id)) || null;
    const filteredProducts = products.filter((p) => {
        const q = productSearch.trim().toLowerCase();
        if (!q) return true;
        return (p.name || '').toLowerCase().includes(q) || (p.sku || '').toLowerCase().includes(q);
    });

    const previewLandingPage = {
        ...data,
        hero_image_url: heroPreview || (selectedProduct ? getProductThumb(selectedProduct) : null),
        product: selectedProduct
            ? { ...selectedProduct, primary_image_url: getProductThumb(selectedProduct) }
            : { name: data.title || 'Sample Product', base_price: 590, primary_image_url: '/storefront/img/product/1.jpg' },
    };

    return (
        <AdminLayout title={isEditing ? `Edit Landing Page: ${landingPage.title}` : 'Create Landing Page'}>
            <Head title={isEditing ? 'Edit Landing Page - Admin' : 'Create Landing Page - Admin'} />

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Sticky Top Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-navy-900/80 border border-gold-500/20 p-4 rounded-xl sticky top-4 z-20 backdrop-blur-md">
                    <div className="flex items-center gap-3">
                        <Link
                            href="/admin/landing-pages"
                            className="p-2 rounded-lg text-slate-400 hover:text-slate-200 bg-navy-950 border border-slate-700/80"
                        >
                            <ArrowLeft className="w-4 h-4" />
                        </Link>
                        <div>
                            <h2 className="text-base font-bold text-slate-100">
                                {isEditing ? landingPage.title : 'New Single-Product Landing Page'}
                            </h2>
                            <p className="text-xs text-slate-400 font-mono">
                                Public URL: /lp/{data.slug || 'your-slug'}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2.5 flex-wrap">
                        <button
                            type="button"
                            onClick={() => setShowPreview((v) => !v)}
                            className="px-3 py-2 rounded-lg bg-navy-950 border border-slate-700 text-xs font-semibold text-slate-200 hover:border-gold-500/60 flex items-center gap-1.5"
                        >
                            {showPreview ? <EyeOff className="w-3.5 h-3.5 text-gold-400" /> : <Eye className="w-3.5 h-3.5 text-gold-400" />}
                            {showPreview ? 'Hide Preview' : 'Show Live Preview'}
                        </button>
                        <Button type="submit" variant="primary" icon={Save} disabled={processing}>
                            {processing ? 'Saving...' : 'Save Landing Page'}
                        </Button>
                    </div>
                </div>

                <div className={showPreview ? 'grid grid-cols-1 xl:grid-cols-12 gap-6 items-start' : 'max-w-5xl space-y-6'}>
                <div className={showPreview ? 'xl:col-span-7 space-y-6' : 'space-y-6'}>

                {Object.keys(errors).length > 0 && (
                    <div className="bg-red-500/10 border border-red-500/40 rounded-xl p-4 text-xs text-red-300 space-y-1">
                        <div className="font-bold text-red-200 uppercase tracking-wider">Please fix the following errors:</div>
                        <ul className="list-disc list-inside space-y-0.5">
                            {Object.entries(errors).map(([field, msg]) => (
                                <li key={field}>{msg}</li>
                            ))}
                        </ul>
                    </div>
                )}

                {/* Core Settings */}
                <div className="bg-navy-900/80 border border-gold-500/20 rounded-xl p-6 space-y-5">
                    <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2 border-b border-slate-800 pb-3">
                        <Sparkles className="w-4 h-4 text-gold-400" />
                        Core Setup &amp; Theme
                    </h3>

                    {/* Template / Design Selector */}
                    <div>
                        <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                            <LayoutTemplate className="w-3.5 h-3.5 text-gold-400" />
                            Landing Page Design
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {[
                                {
                                    id: 'classic',
                                    name: 'Classic Conversion',
                                    desc: 'Bright pill header, hero image, radio package list & sticky checkout card.',
                                },
                                {
                                    id: 'modern',
                                    name: 'Modern Editorial',
                                    desc: 'Dark gradient hero split, modern feature cards, avatar reviews & accent-framed form.',
                                },
                            ].map((tpl) => {
                                const active = (data.template || 'classic') === tpl.id;
                                return (
                                    <button
                                        key={tpl.id}
                                        type="button"
                                        onClick={() => setData('template', tpl.id)}
                                        className={`text-left p-3.5 rounded-xl border transition-all ${
                                            active
                                                ? 'bg-gold-500/10 border-gold-500 ring-1 ring-gold-500/40'
                                                : 'bg-navy-950/80 border-slate-700/80 hover:border-slate-500'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-2 mb-1">
                                            <span className="text-xs font-bold text-slate-100">{tpl.name}</span>
                                            {active && (
                                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gold-500 text-navy-950">
                                                    Selected
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-[11px] text-slate-400 leading-snug">{tpl.desc}</p>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="relative" ref={productPickerRef}>
                            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                                Target Product <span className="text-red-400">*</span>
                            </label>
                            <button
                                type="button"
                                onClick={() => setProductDropdownOpen((prev) => !prev)}
                                className="w-full flex items-center justify-between gap-2 bg-navy-950 border border-slate-700/80 hover:border-gold-500/50 rounded-lg px-3 py-2 text-left text-sm text-slate-200"
                            >
                                {selectedProduct ? (
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        <img
                                            src={getProductThumb(selectedProduct)}
                                            alt={selectedProduct.name}
                                            className="w-7 h-7 rounded object-cover border border-slate-700 flex-shrink-0"
                                        />
                                        <div className="min-w-0">
                                            <div className="text-xs font-semibold text-slate-100 truncate">{selectedProduct.name}</div>
                                            <div className="text-[10px] text-slate-400">SKU: {selectedProduct.sku}</div>
                                        </div>
                                    </div>
                                ) : (
                                    <span className="text-slate-400 text-xs">Select a product with image...</span>
                                )}
                                <ChevronDown className="w-4 h-4 text-slate-400 flex-shrink-0" />
                            </button>

                            {errors.product_id && (
                                <p className="text-xs text-red-400 mt-1">{errors.product_id}</p>
                            )}

                            {productDropdownOpen && (
                                <div className="absolute left-0 right-0 mt-1.5 bg-navy-950 border border-gold-500/30 rounded-xl shadow-2xl z-30 overflow-hidden">
                                    <div className="p-2 border-b border-slate-800 flex items-center gap-2">
                                        <Search className="w-3.5 h-3.5 text-slate-400" />
                                        <input
                                            type="text"
                                            value={productSearch}
                                            onChange={(e) => setProductSearch(e.target.value)}
                                            placeholder="Search product by name or SKU..."
                                            className="w-full bg-transparent text-xs text-slate-200 focus:outline-none"
                                        />
                                    </div>
                                    <div className="max-h-64 overflow-y-auto divide-y divide-slate-800/60">
                                        {filteredProducts.length === 0 ? (
                                            <div className="p-4 text-center text-xs text-slate-500">No products found.</div>
                                        ) : (
                                            filteredProducts.map((p) => {
                                                const price = p.sale_price && Number(p.sale_price) < Number(p.base_price)
                                                    ? p.sale_price
                                                    : p.base_price;
                                                const isActive = String(p.id) === String(data.product_id);
                                                return (
                                                    <button
                                                        key={p.id}
                                                        type="button"
                                                        onClick={() => {
                                                            handleProductChange(String(p.id));
                                                            setProductDropdownOpen(false);
                                                        }}
                                                        className={`w-full flex items-center justify-between gap-3 px-3 py-2 text-left hover:bg-navy-900 transition-colors ${
                                                            isActive ? 'bg-gold-500/10' : ''
                                                        }`}
                                                    >
                                                        <div className="flex items-center gap-2.5 min-w-0">
                                                            <img
                                                                src={getProductThumb(p)}
                                                                alt={p.name}
                                                                className="w-9 h-9 rounded-lg object-cover border border-slate-700 flex-shrink-0"
                                                            />
                                                            <div className="min-w-0">
                                                                <div className="text-xs font-semibold text-slate-100 truncate">{p.name}</div>
                                                                <div className="text-[10px] text-slate-400">SKU: {p.sku}</div>
                                                            </div>
                                                        </div>
                                                        <span className="text-xs font-bold text-gold-400 flex-shrink-0">
                                                            {currencySymbol}{Number(price || 0).toLocaleString()}
                                                        </span>
                                                    </button>
                                                );
                                            })
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                        <FormInput
                            label="Headline Title"
                            required
                            value={data.title}
                            onChange={(e) => setData('title', e.target.value)}
                            error={errors.title}
                            placeholder="e.g. Fumira Skin Care Cream"
                        />
                        <FormInput
                            label="URL Slug (/lp/...)"
                            value={data.slug}
                            onChange={(e) => setData('slug', e.target.value)}
                            error={errors.slug}
                            placeholder="skin-care-cream"
                        />
                        <div>
                            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                                Accent Theme Color
                            </label>
                            <div className="flex flex-wrap items-center gap-2">
                                {COLOR_PRESETS.map((c) => (
                                    <button
                                        key={c.value}
                                        type="button"
                                        onClick={() => setData('accent_color', c.value)}
                                        className={`w-7 h-7 rounded-full border-2 transition-transform ${
                                            data.accent_color === c.value ? 'border-white scale-110' : 'border-transparent'
                                        }`}
                                        style={{ backgroundColor: c.value }}
                                        title={c.label}
                                    />
                                ))}
                                <input
                                    type="color"
                                    value={data.accent_color}
                                    onChange={(e) => setData('accent_color', e.target.value)}
                                    className="w-9 h-8 rounded bg-transparent border border-slate-700 cursor-pointer"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Hero Image Upload */}
                    <div>
                        <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                            Hero Banner Image (Optional — defaults to product image)
                        </label>
                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                            {heroPreview && (
                                <img
                                    src={heroPreview}
                                    alt="Hero preview"
                                    className="w-40 h-24 object-cover rounded-lg border border-slate-700"
                                />
                            )}
                            <label className="cursor-pointer px-4 py-2.5 rounded-lg bg-navy-950 border border-dashed border-slate-700 hover:border-gold-500/60 text-xs text-slate-300 flex items-center gap-2">
                                <ImageIcon className="w-4 h-4 text-gold-400" />
                                <span>Upload Hero Banner</span>
                                <input type="file" accept="image/*" onChange={handleHeroImage} className="hidden" />
                            </label>
                        </div>
                    </div>
                </div>

                {/* Packages Builder */}
                <div className="bg-navy-900/80 border border-gold-500/20 rounded-xl p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                        <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">
                            Packages / Offers (পণ্য বাছুন)
                        </h3>
                        <Button type="button" size="sm" variant="secondary" icon={Plus} onClick={addPackage}>
                            Add Package
                        </Button>
                    </div>

                    <FormInput
                        label="Package Section Pill Label"
                        value={data.package_heading}
                        onChange={(e) => setData('package_heading', e.target.value)}
                    />

                    <div className="space-y-3">
                        {data.packages.map((pkg, idx) => (
                            <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end p-4 rounded-xl bg-navy-950 border border-slate-800">
                                <div className="sm:col-span-3">
                                    <FormInput
                                        label="Package Title"
                                        required
                                        value={pkg.label}
                                        onChange={(e) => updatePackage(idx, 'label', e.target.value)}
                                        placeholder="e.g. 2 পিস 4KQ পরিক্রিম"
                                    />
                                </div>
                                <div className="sm:col-span-1">
                                    <FormInput
                                        label="Qty"
                                        type="number"
                                        min="1"
                                        required
                                        value={pkg.quantity}
                                        onChange={(e) => updatePackage(idx, 'quantity', parseInt(e.target.value, 10) || 1)}
                                    />
                                </div>
                                <div className="sm:col-span-2">
                                    <FormInput
                                        label={`Regular (${currencySymbol})`}
                                        type="number"
                                        min="0"
                                        value={pkg.regular_price ?? ''}
                                        onChange={(e) => updatePackage(idx, 'regular_price', e.target.value)}
                                        placeholder="Optional"
                                    />
                                </div>
                                <div className="sm:col-span-2">
                                    <FormInput
                                        label={`Discounted (${currencySymbol})`}
                                        type="number"
                                        min="0"
                                        required
                                        value={pkg.price}
                                        onChange={(e) => updatePackage(idx, 'price', e.target.value)}
                                    />
                                </div>
                                <div className="sm:col-span-2">
                                    <FormInput
                                        label="Ribbon Badge"
                                        value={pkg.badge || ''}
                                        onChange={(e) => updatePackage(idx, 'badge', e.target.value)}
                                        placeholder="ফ্রি ডেলিভারি"
                                    />
                                </div>
                                <div className="sm:col-span-2 flex items-center justify-between gap-2 pb-1">
                                    <label className="flex items-center gap-1.5 text-[11px] text-emerald-400 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={Boolean(pkg.free_delivery)}
                                            onChange={(e) => updatePackage(idx, 'free_delivery', e.target.checked)}
                                            className="rounded border-slate-600"
                                        />
                                        Free Delivery
                                    </label>
                                    {data.packages.length > 1 && (
                                        <button
                                            type="button"
                                            onClick={() => removePackage(idx)}
                                            className="p-1.5 rounded-lg text-red-400 hover:bg-navy-800"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Why Choose & How To Use */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-navy-900/80 border border-gold-500/20 rounded-xl p-6 space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                            <h3 className="text-sm font-bold text-slate-200 uppercase">Why Choose Section</h3>
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                icon={Plus}
                                onClick={() => setData('why_points', [...data.why_points, { text: '' }])}
                            >
                                Add
                            </Button>
                        </div>
                        <FormInput
                            label="Heading"
                            value={data.why_heading}
                            onChange={(e) => setData('why_heading', e.target.value)}
                            placeholder="কেন এই পণ্যটি ব্যবহার করবেন?"
                        />
                        {data.why_points.map((pt, idx) => (
                            <div key={idx} className="flex items-center gap-2">
                                <input
                                    type="text"
                                    value={pt.text}
                                    onChange={(e) => {
                                        const next = [...data.why_points];
                                        next[idx] = { text: e.target.value };
                                        setData('why_points', next);
                                    }}
                                    placeholder={`Feature point ${idx + 1}`}
                                    className="w-full bg-navy-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200"
                                />
                                <button
                                    type="button"
                                    onClick={() => {
                                        const next = [...data.why_points];
                                        next.splice(idx, 1);
                                        setData('why_points', next);
                                    }}
                                    className="p-2 text-red-400"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        ))}
                    </div>

                    <div className="bg-navy-900/80 border border-gold-500/20 rounded-xl p-6 space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                            <h3 className="text-sm font-bold text-slate-200 uppercase">How To Use Steps</h3>
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                icon={Plus}
                                onClick={() => setData('how_to_use_steps', [...data.how_to_use_steps, { text: '' }])}
                            >
                                Add
                            </Button>
                        </div>
                        <FormInput
                            label="Heading"
                            value={data.how_to_use_heading}
                            onChange={(e) => setData('how_to_use_heading', e.target.value)}
                            placeholder="ব্যবহারবিধি"
                        />
                        {data.how_to_use_steps.map((st, idx) => (
                            <div key={idx} className="flex items-center gap-2">
                                <span className="text-xs font-bold text-gold-400 w-5">{idx + 1}.</span>
                                <input
                                    type="text"
                                    value={st.text}
                                    onChange={(e) => {
                                        const next = [...data.how_to_use_steps];
                                        next[idx] = { text: e.target.value };
                                        setData('how_to_use_steps', next);
                                    }}
                                    placeholder={`Step ${idx + 1}`}
                                    className="w-full bg-navy-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200"
                                />
                                <button
                                    type="button"
                                    onClick={() => {
                                        const next = [...data.how_to_use_steps];
                                        next.splice(idx, 1);
                                        setData('how_to_use_steps', next);
                                    }}
                                    className="p-2 text-red-400"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Reviews & Checkout Form Labels */}
                <div className="bg-navy-900/80 border border-gold-500/20 rounded-xl p-6 space-y-5">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                        <h3 className="text-sm font-bold text-slate-200 uppercase">Customer Reviews (Optional)</h3>
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            icon={Plus}
                            onClick={() => setData('reviews', [...data.reviews, { name: '', rating: 5, comment: '' }])}
                        >
                            Add Review
                        </Button>
                    </div>

                    {data.reviews.map((rev, idx) => (
                        <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center p-3 rounded-lg bg-navy-950 border border-slate-800">
                            <input
                                type="text"
                                value={rev.name}
                                onChange={(e) => {
                                    const next = [...data.reviews];
                                    next[idx] = { ...next[idx], name: e.target.value };
                                    setData('reviews', next);
                                }}
                                placeholder="Customer Name"
                                className="sm:col-span-3 bg-navy-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200"
                            />
                            <input
                                type="text"
                                value={rev.comment}
                                onChange={(e) => {
                                    const next = [...data.reviews];
                                    next[idx] = { ...next[idx], comment: e.target.value };
                                    setData('reviews', next);
                                }}
                                placeholder="Review text"
                                className="sm:col-span-8 bg-navy-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200"
                            />
                            <button
                                type="button"
                                onClick={() => {
                                    const next = [...data.reviews];
                                    next.splice(idx, 1);
                                    setData('reviews', next);
                                }}
                                className="sm:col-span-1 p-2 text-red-400 justify-self-end"
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </div>
                    ))}

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-slate-800">
                        <FormInput
                            label="Order Form Title"
                            value={data.form_title}
                            onChange={(e) => setData('form_title', e.target.value)}
                        />
                        <FormInput
                            label="Order Form Subtitle"
                            value={data.form_subtitle}
                            onChange={(e) => setData('form_subtitle', e.target.value)}
                        />
                        <FormInput
                            label="Order Button Text"
                            value={data.cta_text}
                            onChange={(e) => setData('cta_text', e.target.value)}
                        />
                    </div>
                </div>
                </div>

                {/* Live Preview Column */}
                {showPreview && (
                    <div className="xl:col-span-5 xl:sticky xl:top-24 space-y-3">
                        <div className="bg-navy-900/90 border border-gold-500/20 rounded-xl p-3 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <Eye className="w-4 h-4 text-gold-400" />
                                <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                                    Live Preview ({data.template === 'modern' ? 'Modern' : 'Classic'})
                                </span>
                            </div>
                            <div className="flex items-center gap-1 bg-navy-950 p-1 rounded-lg border border-slate-800">
                                <button
                                    type="button"
                                    onClick={() => setPreviewMode('mobile')}
                                    className={`px-2.5 py-1 rounded text-[11px] font-semibold flex items-center gap-1 ${
                                        previewMode === 'mobile' ? 'bg-gold-500 text-navy-950' : 'text-slate-400 hover:text-slate-200'
                                    }`}
                                >
                                    <Smartphone className="w-3 h-3" /> Mobile
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setPreviewMode('desktop')}
                                    className={`px-2.5 py-1 rounded text-[11px] font-semibold flex items-center gap-1 ${
                                        previewMode === 'desktop' ? 'bg-gold-500 text-navy-950' : 'text-slate-400 hover:text-slate-200'
                                    }`}
                                >
                                    <Monitor className="w-3 h-3" /> Desktop
                                </button>
                            </div>
                        </div>

                        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3 overflow-hidden">
                            <div
                                className={`mx-auto rounded-xl overflow-y-auto bg-white shadow-xl border border-slate-700/60 ${
                                    previewMode === 'mobile' ? 'max-w-[390px]' : 'w-full'
                                }`}
                                style={{ maxHeight: '78vh' }}
                            >
                                <LandingPageTemplate
                                    landingPage={previewLandingPage}
                                    isPreview={true}
                                    previewMode={previewMode}
                                />
                            </div>
                        </div>
                    </div>
                )}
                </div>
            </form>
        </AdminLayout>
    );
}
