import React, { useState, useEffect, useRef } from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import Button from '@/Components/Common/Button';
import FormInput from '@/Components/Common/FormInput';
import FormSelect from '@/Components/Common/FormSelect';
import Badge from '@/Components/Common/Badge';
import {
    Settings,
    Globe,
    Phone,
    Coins,
    Truck,
    Receipt,
    Share2,
    Search,
    Server,
    Save,
    RotateCcw,
    Upload,
    Trash2,
    CheckCircle2,
    AlertCircle,
    Info,
    Sparkles,
    ShieldCheck,
    MessageSquare,
    Clock,
    FileText,
    ExternalLink,
    ChevronDown,
    Check,
    Palette
} from 'lucide-react';

function parseBoolean(val, defaultVal = false) {
    if (val === undefined || val === null || val === '') return defaultVal;
    if (typeof val === 'boolean') return val;
    if (typeof val === 'number') return val === 1;
    if (typeof val === 'string') {
        const lower = val.trim().toLowerCase();
        if (lower === 'true' || lower === '1' || lower === 'on') return true;
        if (lower === 'false' || lower === '0' || lower === 'off') return false;
    }
    return Boolean(val);
}

export default function SettingsIndex({ settings = {}, products = [], system = {} }) {
    const [activeTab, setActiveTab] = useState('general');
    const [logoPreview, setLogoPreview] = useState(null);
    const [logoWhitePreview, setLogoWhitePreview] = useState(null);
    const [faviconPreview, setFaviconPreview] = useState(null);

    const [isProductDropdownOpen, setIsProductDropdownOpen] = useState(false);
    const [productSearchTerm, setProductSearchTerm] = useState('');
    const [hoveredPreviewBtn, setHoveredPreviewBtn] = useState(null);
    const productDropdownRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (productDropdownRef.current && !productDropdownRef.current.contains(event.target)) {
                setIsProductDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const {
        data,
        setData,
        post,
        processing,
        errors,
        isDirty,
        reset
    } = useForm({
        // General & Brand Identity
        site_name: settings.site_name || '',
        site_tagline: settings.site_tagline || '',
        site_logo: null,
        site_logo_white: null,
        site_favicon: null,
        remove_site_logo: false,
        remove_site_logo_white: false,
        remove_site_favicon: false,
        copyright_text: settings.copyright_text || '',
        storefront_btn_primary_bg: settings.storefront_btn_primary_bg || '#e11d48',
        storefront_btn_primary_hover: settings.storefront_btn_primary_hover || '#be123c',
        storefront_btn_primary_text: settings.storefront_btn_primary_text || '#ffffff',
        storefront_btn_secondary_bg: settings.storefront_btn_secondary_bg || '#7c3aed',
        storefront_btn_radius: settings.storefront_btn_radius || 'rounded',
        storefront_btn_gradient: parseBoolean(settings.storefront_btn_gradient, false),
        storefront_product_card_ratio: settings.storefront_product_card_ratio || '1/1',
        storefront_product_grid_cols: String(settings.storefront_product_grid_cols || '4'),

        // Fraud Checker Integration
        fraud_checker_enabled: parseBoolean(settings.fraud_checker_enabled, true),
        fraud_checker_provider: settings.fraud_checker_provider || 'internal',
        fraud_checker_api_url: settings.fraud_checker_api_url || 'https://bdcourier.com/api/courier-check',
        fraud_checker_api_key: settings.fraud_checker_api_key || '',

        // Contact & Store Information
        support_phone: settings.support_phone || '',
        whatsapp_number: settings.whatsapp_number || '',
        support_email: settings.support_email || '',
        store_address: settings.store_address || '',
        google_map_url: settings.google_map_url || '',
        business_hours: settings.business_hours || '',

        // Commerce & Currency
        currency_symbol: settings.currency_symbol || '৳',
        currency_code: settings.currency_code || 'BDT',
        currency_position: settings.currency_position || 'left',
        low_stock_threshold: settings.low_stock_threshold ?? 5,
        timezone: settings.timezone || 'Asia/Dhaka',

        // Shipping & Delivery
        shipping_charge_inside: settings.shipping_charge_inside ?? 70,
        shipping_charge_outside: settings.shipping_charge_outside ?? 130,
        free_shipping_threshold: settings.free_shipping_threshold ?? 2000,
        estimated_delivery_inside: settings.estimated_delivery_inside || '24 - 48 Hours',
        estimated_delivery_outside: settings.estimated_delivery_outside || '3 - 5 Days',

        // Invoicing & Checkout
        vat_percentage: settings.vat_percentage ?? 0,
        vat_inclusive: Boolean(settings.vat_inclusive),
        min_order_amount: settings.min_order_amount ?? 0,
        cash_on_delivery_enabled: settings.cash_on_delivery_enabled !== false,
        online_payment_enabled: settings.online_payment_enabled !== false,
        order_prefix: settings.order_prefix || 'ORD-',
        legal_company_name: settings.legal_company_name || '',
        tax_bin_number: settings.tax_bin_number || '',
        invoice_footer_notes: settings.invoice_footer_notes || '',

        // Social Media
        facebook_url: settings.facebook_url || '',
        instagram_url: settings.instagram_url || '',
        youtube_url: settings.youtube_url || '',
        tiktok_url: settings.tiktok_url || '',
        twitter_url: settings.twitter_url || '',
        linkedin_url: settings.linkedin_url || '',
        whatsapp_chat_enabled: parseBoolean(settings.whatsapp_chat_enabled, true),

        // SEO & Scripts
        meta_title: settings.meta_title || '',
        meta_description: settings.meta_description || '',
        meta_keywords: settings.meta_keywords || '',
        meta_pixel_enabled: parseBoolean(settings.meta_pixel_enabled, false),
        meta_pixel_id: settings.meta_pixel_id || '',
        google_analytics_id: settings.google_analytics_id || '',
        tiktok_pixel_id: settings.tiktok_pixel_id || '',
        custom_header_scripts: settings.custom_header_scripts || '',
        custom_footer_scripts: settings.custom_footer_scripts || '',

        // Quick Links & Public Page Content
        link_track_order: settings.link_track_order || '/track-order',
        link_store_locator: settings.link_store_locator || '/store-locator',
        link_about_us: settings.link_about_us || '/about-us',
        link_blogs: settings.link_blogs || '/blogs',
        link_terms: settings.link_terms || '/terms-of-service',
        link_privacy: settings.link_privacy || '/privacy-policy',
        link_refund: settings.link_refund || '/refund-policy',

        about_title: settings.about_title || '',
        about_subtitle: settings.about_subtitle || '',
        about_content: settings.about_content || '',
        about_mission: settings.about_mission || '',
        about_vision: settings.about_vision || '',
        brand_story_image: null,
        remove_brand_story_image: false,
        brand_mission_title: settings.brand_mission_title || '',
        brand_vision_title: settings.brand_vision_title || '',
        footer_brand_description: settings.footer_brand_description || '',
        footer_brand_story_label: settings.footer_brand_story_label || '',

        store_locator_title: settings.store_locator_title || '',
        store_locator_subtitle: settings.store_locator_subtitle || '',
        store_locator_map_embed: settings.store_locator_map_embed || '',
        store_locations: settings.store_locations || '',

        blogs_title: settings.blogs_title || '',
        blogs_subtitle: settings.blogs_subtitle || '',
        blog_posts: settings.blog_posts || '',

        terms_title: settings.terms_title || '',
        terms_content: settings.terms_content || '',

        privacy_title: settings.privacy_title || '',
        privacy_content: settings.privacy_content || '',

        refund_title: settings.refund_title || '',
        refund_content: settings.refund_content || '',

        // Dynamic Offer Popup
        popup_enabled: parseBoolean(settings.popup_enabled, false),
        popup_product_id: settings.popup_product_id ? String(settings.popup_product_id) : '',
        popup_title: settings.popup_title || 'EXCLUSIVE SPECIAL OFFER',
        popup_subtitle: settings.popup_subtitle || 'Unlock a limited-time luxury discount on our handcrafted signature piece!',
        popup_badge_text: settings.popup_badge_text || 'FLASH DEAL',
        popup_coupon_code: settings.popup_coupon_code || '',
        popup_button_text: settings.popup_button_text || 'Claim Offer Now',
        popup_delay_seconds: settings.popup_delay_seconds ?? 3,
        popup_show_once_per_session: parseBoolean(settings.popup_show_once_per_session, true),
    });

    const handleFileChange = (field, e, setPreview) => {
        const file = e.target.files[0];
        if (file) {
            setData((prev) => ({
                ...prev,
                [field]: file,
                [`remove_${field}`]: false,
            }));
            setPreview(URL.createObjectURL(file));
        }
    };

    const handleRemoveFile = (field, setPreview) => {
        setData((prev) => ({
            ...prev,
            [field]: null,
            [`remove_${field}`]: true,
        }));
        setPreview(null);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const targetUrl = typeof route === 'function' && route().has('admin.settings.update')
            ? route('admin.settings.update')
            : '/admin/settings';

        post(targetUrl, {
            preserveScroll: true,
            forceFormData: true,
            onSuccess: () => {
                setLogoPreview(null);
                setLogoWhitePreview(null);
                setFaviconPreview(null);
            },
        });
    };

    const handleClearCache = () => {
        const targetUrl = typeof route === 'function' && route().has('admin.settings.clear-cache')
            ? route('admin.settings.clear-cache')
            : '/admin/settings/clear-cache';

        router.post(targetUrl, {}, {
            preserveScroll: true,
        });
    };

    const tabs = [
        { id: 'general', label: 'General & Identity', icon: Globe, count: null },
        { id: 'theme', label: 'Theme & Colors', icon: Palette, count: null },
        { id: 'contact', label: 'Store & Contact', icon: Phone, count: null },
        { id: 'commerce', label: 'Currency & Commerce', icon: Coins, count: null },
        { id: 'shipping', label: 'Shipping & Delivery', icon: Truck, count: null },
        { id: 'invoicing', label: 'Invoicing & Tax', icon: Receipt, count: null },
        { id: 'social', label: 'Social & Chat', icon: Share2, count: null },
        { id: 'seo', label: 'SEO & Scripts', icon: Search, count: null },
        { id: 'pages', label: 'Quick Links & Pages', icon: FileText, count: null },
        { id: 'popup', label: 'Offer Popup', icon: Sparkles, count: null },
        { id: 'fraud', label: 'Fraud Checker', icon: ShieldCheck, count: null },
        { id: 'system', label: 'System & Cache', icon: Server, count: null },
    ];

    // Formatted currency preview sample
    const sampleAmount = '2,450.00';
    const currencyFormattedSample =
        data.currency_position === 'left'
            ? `${data.currency_symbol} ${sampleAmount}`
            : `${sampleAmount} ${data.currency_symbol}`;

    return (
        <AdminLayout title="Platform Settings">
            <div className="space-y-4 sm:space-y-6">
                {/* Header Title & Actions */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-[#0E2038] p-4 sm:p-6 rounded-2xl border border-slate-200 dark:border-[#1C3E63]/70 shadow-xs">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap">
                            <div className="p-1.5 sm:p-2 rounded-xl bg-[#FDFBF5] text-[#926F18] dark:bg-[#071324] dark:text-[#EBD495] border border-[#F5E7C2] dark:border-[#D4AF37]/50 shrink-0">
                                <Settings className="w-4.5 sm:w-5 h-4.5 sm:h-5 text-[#D4AF37]" />
                            </div>
                            <h1 className="text-lg sm:text-2xl font-extrabold text-[#0E2038] dark:text-white tracking-tight break-words">
                                Platform Settings & CMS
                            </h1>
                            <span className="px-2 sm:px-2.5 py-0.5 text-[10px] sm:text-xs font-bold rounded-full bg-[#FDFBF5] text-[#926F18] dark:bg-[#071324] dark:text-[#EBD495] border border-[#F5E7C2] dark:border-[#D4AF37]/50">
                                Live Synchronized
                            </span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-[#8EB0CF] pl-0 sm:pl-9 max-w-3xl font-normal">
                            Configure brand identity, storefront logo, contact details, currency rules, shipping zones, tax parameters, and SEO tags.
                        </p>
                    </div>

                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 w-full md:w-auto">
                        <Button
                            variant="secondary"
                            size="md"
                            icon={RotateCcw}
                            onClick={handleClearCache}
                            title="Purge cached public settings"
                            className="flex-1 sm:flex-none text-xs sm:text-sm justify-center"
                        >
                            Flush Cache
                        </Button>
                        <Button
                            variant="primary"
                            size="md"
                            icon={Save}
                            onClick={handleSubmit}
                            processing={processing}
                            className="flex-1 sm:flex-none shadow-xs font-bold justify-center"
                        >
                            Save Settings
                        </Button>
                    </div>
                </div>

                {/* Settings Tabs Bar */}
                <div className="bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-[#1C3E63]/70 rounded-2xl p-1.5 sm:p-2 shadow-xs overflow-x-auto touch-pan-x scrollbar-none">
                    <div className="flex items-center gap-1 sm:gap-1.5 min-w-max">
                        {tabs.map((tab) => {
                            const Icon = tab.icon;
                            const isActive = activeTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer shrink-0 whitespace-nowrap ${
                                        isActive
                                            ? 'bg-[#FDFBF5] text-[#926F18] border border-[#F5E7C2] dark:bg-[#142C49] dark:text-[#EBD495] dark:border-[#D4AF37]/50 shadow-2xs'
                                            : 'text-slate-600 dark:text-[#8EB0CF] hover:text-[#0E2038] dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-[#071324] border border-transparent'
                                    }`}
                                >
                                    <Icon className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isActive ? 'text-[#D4AF37] dark:text-[#EBD495]' : 'text-slate-400 dark:text-[#5E8CB6]'}`} />
                                    <span>{tab.label}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Form Body Container */}
                <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
                    {/* TAB 1: General & Identity */}
                    {activeTab === 'general' && (
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
                            <div className="lg:col-span-2 space-y-4 sm:space-y-6">
                                <div className="bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-[#1C3E63]/70 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
                                    <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-[#1C3E63]/60">
                                        <Globe className="w-5 h-5 text-[#D4AF37]" />
                                        <h3 className="text-base font-extrabold text-[#0E2038] dark:text-white">
                                            Brand & Storefront Identity
                                        </h3>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <FormInput
                                            id="site_name"
                                            label="Storefront Site Name"
                                            value={data.site_name}
                                            onChange={(e) => setData('site_name', e.target.value)}
                                            placeholder="e.g. ORIO STYLE LTD"
                                            required
                                            error={errors.site_name}
                                            helpText="Rendered in headers, title tags, and outgoing notices."
                                        />

                                        <FormInput
                                            id="site_tagline"
                                            label="Brand Slogan / Tagline"
                                            value={data.site_tagline}
                                            onChange={(e) => setData('site_tagline', e.target.value)}
                                            placeholder="e.g. Premium Fashion & Lifestyle Destination"
                                            error={errors.site_tagline}
                                        />
                                    </div>

                                    <FormInput
                                        id="copyright_text"
                                        label="Footer Copyright Statement"
                                        value={data.copyright_text}
                                        onChange={(e) => setData('copyright_text', e.target.value)}
                                        placeholder="e.g. © 2026 ORIO STYLE LTD. All rights reserved."
                                        error={errors.copyright_text}
                                    />
                                </div>

                                {/* Logo & Favicon Upload Cards */}
                                <div className="bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-[#1C3E63]/70 rounded-2xl p-4 sm:p-6 shadow-xs space-y-5">
                                    <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-[#1C3E63]/60">
                                        <Upload className="w-5 h-5 text-[#D4AF37]" />
                                        <h3 className="text-base font-extrabold text-[#0E2038] dark:text-white">
                                            Logos & Visual Assets
                                        </h3>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5">
                                        {/* Main Brand Logo */}
                                        <div className="p-3.5 sm:p-4 bg-[#F4F7FB] dark:bg-[#071324] rounded-xl border border-slate-200 dark:border-[#1C3E63] space-y-3">
                                            <div className="flex items-center justify-between">
                                                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-[#BACDE3]">
                                                    Primary Logo
                                                </span>
                                                <span className="text-[10px] text-slate-400">PNG / WebP</span>
                                            </div>

                                            <div className="h-24 rounded-lg bg-white dark:bg-[#0E2038] border border-dashed border-slate-300 dark:border-[#1C3E63] flex items-center justify-center p-2 relative overflow-hidden">
                                                {logoPreview || (settings.site_logo && !data.remove_site_logo) ? (
                                                    <img
                                                        src={logoPreview || settings.site_logo}
                                                        alt="Site Logo"
                                                        className="max-h-full max-w-full object-contain"
                                                    />
                                                ) : (
                                                    <div className="text-center text-slate-400 text-xs">
                                                        <Sparkles className="w-6 h-6 mx-auto mb-1 text-[#D4AF37]" />
                                                        <span>No Logo Uploaded</span>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="flex items-center gap-2">
                                                <label className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-[#1C3E63] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-[#D4AF37] cursor-pointer transition">
                                                    <Upload className="w-3.5 h-3.5" />
                                                    <span>Choose File</span>
                                                    <input
                                                        type="file"
                                                        accept="image/*"
                                                        className="hidden"
                                                        onChange={(e) => handleFileChange('site_logo', e, setLogoPreview)}
                                                    />
                                                </label>
                                                {(logoPreview || (settings.site_logo && !data.remove_site_logo)) && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveFile('site_logo', setLogoPreview)}
                                                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                                                        title="Remove Logo"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                )}
                                            </div>
                                            {errors.site_logo && <p className="text-xs text-rose-500">{errors.site_logo}</p>}
                                        </div>

                                        {/* White / Dark Mode Logo */}
                                        <div className="p-3.5 sm:p-4 bg-[#F4F7FB] dark:bg-[#071324] rounded-xl border border-slate-200 dark:border-[#1C3E63] space-y-3">
                                            <div className="flex items-center justify-between">
                                                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-[#BACDE3]">
                                                    Light Theme Logo
                                                </span>
                                                <span className="text-[10px] text-slate-400">Optional</span>
                                            </div>

                                            <div className="h-24 rounded-lg bg-[#071324] border border-dashed border-[#1C3E63] flex items-center justify-center p-2 relative overflow-hidden">
                                                {logoWhitePreview || (settings.site_logo_white && !data.remove_site_logo_white) ? (
                                                    <img
                                                        src={logoWhitePreview || settings.site_logo_white}
                                                        alt="Light Logo"
                                                        className="max-h-full max-w-full object-contain"
                                                    />
                                                ) : (
                                                    <div className="text-center text-slate-500 text-xs">
                                                        <Sparkles className="w-6 h-6 mx-auto mb-1 text-[#F5D77F]" />
                                                        <span>Dark Mode Variant</span>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="flex items-center gap-2">
                                                <label className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-[#1C3E63] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-[#D4AF37] cursor-pointer transition">
                                                    <Upload className="w-3.5 h-3.5" />
                                                    <span>Choose File</span>
                                                    <input
                                                        type="file"
                                                        accept="image/*"
                                                        className="hidden"
                                                        onChange={(e) => handleFileChange('site_logo_white', e, setLogoWhitePreview)}
                                                    />
                                                </label>
                                                {(logoWhitePreview || (settings.site_logo_white && !data.remove_site_logo_white)) && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveFile('site_logo_white', setLogoWhitePreview)}
                                                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                                                        title="Remove Logo"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                )}
                                            </div>
                                            {errors.site_logo_white && <p className="text-xs text-rose-500">{errors.site_logo_white}</p>}
                                        </div>

                                        {/* Browser Favicon */}
                                        <div className="p-3.5 sm:p-4 bg-[#F4F7FB] dark:bg-[#071324] rounded-xl border border-slate-200 dark:border-[#1C3E63] space-y-3 sm:col-span-2 md:col-span-1">
                                            <div className="flex items-center justify-between">
                                                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-[#BACDE3]">
                                                    Browser Favicon
                                                </span>
                                                <span className="text-[10px] text-slate-400">ICO / PNG</span>
                                            </div>

                                            <div className="h-24 rounded-lg bg-white dark:bg-[#0E2038] border border-dashed border-slate-300 dark:border-[#1C3E63] flex items-center justify-center p-2 relative overflow-hidden">
                                                {faviconPreview || (settings.site_favicon && !data.remove_site_favicon) ? (
                                                    <img
                                                        src={faviconPreview || settings.site_favicon}
                                                        alt="Favicon"
                                                        className="w-10 h-10 object-contain rounded"
                                                    />
                                                ) : (
                                                    <div className="text-center text-slate-400 text-xs">
                                                        <Globe className="w-6 h-6 mx-auto mb-1 text-[#D4AF37]" />
                                                        <span>16x16 / 32x32</span>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="flex items-center gap-2">
                                                <label className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-[#1C3E63] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-[#D4AF37] cursor-pointer transition">
                                                    <Upload className="w-3.5 h-3.5" />
                                                    <span>Choose File</span>
                                                    <input
                                                        type="file"
                                                        accept="image/*,.ico"
                                                        className="hidden"
                                                        onChange={(e) => handleFileChange('site_favicon', e, setFaviconPreview)}
                                                    />
                                                </label>
                                                {(faviconPreview || (settings.site_favicon && !data.remove_site_favicon)) && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveFile('site_favicon', setFaviconPreview)}
                                                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                                                        title="Remove Favicon"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                )}
                                            </div>
                                            {errors.site_favicon && <p className="text-xs text-rose-500">{errors.site_favicon}</p>}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Sidebar Info Card */}
                            <div className="space-y-4 sm:space-y-6">
                                <div className="bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-[#1C3E63]/70 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3.5">
                                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#0E2038] dark:text-white flex items-center gap-2">
                                        <Sparkles className="w-4 h-4 text-[#D4AF37]" />
                                        <span>Identity Synchronization</span>
                                    </h4>
                                    <p className="text-xs text-slate-600 dark:text-[#8EB0CF] leading-relaxed">
                                        Changes made to brand name, slogans, and logo files are instantly pushed across all client components including the storefront header, admin navigation bar, and invoices without needing server restarts.
                                    </p>
                                    <div className="p-3 bg-[#FDFBF5] dark:bg-[#071324] rounded-xl border border-[#F5E7C2] dark:border-[#D4AF37]/30 text-xs space-y-1">
                                        <span className="font-bold text-[#926F18] dark:text-[#EBD495] block">Current Storefront Name:</span>
                                        <p className="font-mono text-[#0E2038] dark:text-white font-semibold truncate">{data.site_name || 'ORIO STYLE'}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* TAB 2: Storefront Theme & Button Colors */}
                    {activeTab === 'theme' && (() => {
                        const previewRadius =
                            data.storefront_btn_radius === 'pill'
                                ? '9999px'
                                : data.storefront_btn_radius === 'sharp'
                                    ? '4px'
                                    : '10px';
                        const previewPrimaryBg = data.storefront_btn_gradient
                            ? `linear-gradient(135deg, ${data.storefront_btn_primary_bg} 0%, ${data.storefront_btn_secondary_bg} 100%)`
                            : data.storefront_btn_primary_bg;

                        return (
                            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                                {/* Left Controls */}
                                <div className="xl:col-span-7 space-y-5">
                                    <div className="bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-[#1C3E63]/70 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
                                        <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100 dark:border-[#1C3E63]/60">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/30 flex items-center justify-center text-[#D4AF37]">
                                                    <Palette className="w-5 h-5" />
                                                </div>
                                                <div>
                                                    <h3 className="text-base font-extrabold text-[#0E2038] dark:text-white">
                                                        Cosmetics Storefront Button Theme
                                                    </h3>
                                                    <p className="text-xs text-slate-500 dark:text-[#8EB0CF]">
                                                        1. Pick a palette or custom color &rarr; 2. Check the live visitor preview &rarr; 3. Click Save Changes.
                                                    </p>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Step 1: 1-Click Cosmetics Palettes */}
                                        <div className="space-y-2">
                                            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-[#BACDE3]">
                                                Step 1: Choose a Cosmetics Palette (1-Click)
                                            </label>
                                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                                                {[
                                                    { name: 'Rose Berry', primary: '#e11d48', hover: '#be123c', text: '#ffffff', secondary: '#7c3aed' },
                                                    { name: 'Blush Pink', primary: '#ec4899', hover: '#db2777', text: '#ffffff', secondary: '#9333ea' },
                                                    { name: 'Coral Peach', primary: '#f97316', hover: '#ea580c', text: '#ffffff', secondary: '#e11d48' },
                                                    { name: 'Botanical Green', primary: '#059669', hover: '#047857', text: '#ffffff', secondary: '#0d9488' },
                                                    { name: 'Luxury Plum', primary: '#7c3aed', hover: '#6d28d9', text: '#ffffff', secondary: '#db2777' },
                                                    { name: 'Classic Noir', primary: '#111111', hover: '#333333', text: '#ffffff', secondary: '#b45309' },
                                                ].map((preset) => {
                                                    const isSelected =
                                                        data.storefront_btn_primary_bg.toLowerCase() === preset.primary.toLowerCase() &&
                                                        data.storefront_btn_secondary_bg.toLowerCase() === preset.secondary.toLowerCase();
                                                    return (
                                                        <button
                                                            key={preset.name}
                                                            type="button"
                                                            onClick={() => {
                                                                setData((prev) => ({
                                                                    ...prev,
                                                                    storefront_btn_primary_bg: preset.primary,
                                                                    storefront_btn_primary_hover: preset.hover,
                                                                    storefront_btn_primary_text: preset.text,
                                                                    storefront_btn_secondary_bg: preset.secondary,
                                                                }));
                                                            }}
                                                            className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition cursor-pointer ${
                                                                isSelected
                                                                    ? 'border-[#D4AF37] bg-[#D4AF37]/10 ring-1 ring-[#D4AF37]/40'
                                                                    : 'border-slate-200 dark:border-[#1C3E63] bg-[#F4F7FB] dark:bg-[#071324] hover:border-[#D4AF37]/60'
                                                            }`}
                                                        >
                                                            <div className="flex items-center shrink-0">
                                                                <span className="w-4 h-4 rounded-full border border-white/60 shadow-xs" style={{ backgroundColor: preset.primary }} />
                                                                <span className="w-4 h-4 rounded-full border border-white/60 shadow-xs -ml-1.5" style={{ backgroundColor: preset.secondary }} />
                                                            </div>
                                                            <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                                                                {preset.name}
                                                            </span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        {/* Step 2: Fine-Tune Individual Colors */}
                                        <div className="space-y-2.5 pt-2">
                                            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-[#BACDE3]">
                                                Step 2: Customize Individual Colors
                                            </label>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                                {[
                                                    {
                                                        key: 'storefront_btn_primary_bg',
                                                        label: 'Primary Action Color',
                                                        hint: 'Order Now, Place Order, Checkout, Filter Apply',
                                                    },
                                                    {
                                                        key: 'storefront_btn_primary_hover',
                                                        label: 'Primary Hover Color',
                                                        hint: 'Shown when visitor hovers mouse over primary buttons',
                                                    },
                                                    {
                                                        key: 'storefront_btn_secondary_bg',
                                                        label: 'Secondary / Accent Color',
                                                        hint: 'Add to Cart, View All, Support & Promo banners',
                                                    },
                                                    {
                                                        key: 'storefront_btn_primary_text',
                                                        label: 'Button Text Color',
                                                        hint: 'Text color inside Primary buttons (usually White)',
                                                    },
                                                ].map((item) => (
                                                    <div
                                                        key={item.key}
                                                        className="p-3 rounded-xl bg-[#F4F7FB] dark:bg-[#071324] border border-slate-200 dark:border-[#1C3E63] space-y-2"
                                                    >
                                                        <div>
                                                            <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                                                                {item.label}
                                                            </div>
                                                            <div className="text-[11px] text-slate-500 dark:text-[#8EB0CF]">
                                                                {item.hint}
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-2.5 bg-white dark:bg-[#0E2038] p-1.5 rounded-lg border border-slate-200 dark:border-[#1C3E63]">
                                                            <input
                                                                type="color"
                                                                value={data[item.key]}
                                                                onChange={(e) => setData(item.key, e.target.value)}
                                                                className="w-9 h-8 rounded cursor-pointer border-0 bg-transparent shrink-0"
                                                            />
                                                            <input
                                                                type="text"
                                                                value={data[item.key]}
                                                                onChange={(e) => setData(item.key, e.target.value)}
                                                                className="w-full bg-transparent text-xs font-mono font-bold text-slate-800 dark:text-slate-100 focus:outline-none uppercase"
                                                            />
                                                        </div>
                                                        {errors[item.key] && <p className="text-xs text-rose-500">{errors[item.key]}</p>}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Step 3: Button Shape & Gradient Style */}
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-[#1C3E63]/60">
                                            <div className="space-y-2">
                                                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-[#BACDE3]">
                                                    Button Corner Shape
                                                </label>
                                                <div className="grid grid-cols-3 gap-2">
                                                    {[
                                                        { id: 'rounded', label: 'Rounded', radius: '8px' },
                                                        { id: 'pill', label: 'Pill', radius: '9999px' },
                                                        { id: 'sharp', label: 'Sharp', radius: '3px' },
                                                    ].map((shape) => (
                                                        <button
                                                            key={shape.id}
                                                            type="button"
                                                            onClick={() => setData('storefront_btn_radius', shape.id)}
                                                            className={`py-2 px-2 text-xs font-bold border transition cursor-pointer ${
                                                                data.storefront_btn_radius === shape.id
                                                                    ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#0E2038] dark:text-white'
                                                                    : 'border-slate-200 dark:border-[#1C3E63] text-slate-600 dark:text-slate-300'
                                                            }`}
                                                            style={{ borderRadius: shape.radius }}
                                                        >
                                                            {shape.label}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>

                                            <div className="space-y-2">
                                                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-[#BACDE3]">
                                                    Cosmetics Gradient Shine
                                                </label>
                                                <button
                                                    type="button"
                                                    onClick={() => setData('storefront_btn_gradient', !data.storefront_btn_gradient)}
                                                    className={`w-full py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-between transition cursor-pointer ${
                                                        data.storefront_btn_gradient
                                                            ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                                            : 'border-slate-200 dark:border-[#1C3E63] bg-[#F4F7FB] dark:bg-[#071324] text-slate-600 dark:text-slate-300'
                                                    }`}
                                                >
                                                    <span>{data.storefront_btn_gradient ? 'Gradient Enabled (Primary → Secondary)' : 'Solid Color Mode'}</span>
                                                    <span className={`px-2 py-0.5 rounded-full text-[10px] ${data.storefront_btn_gradient ? 'bg-emerald-500 text-white' : 'bg-slate-300 dark:bg-slate-700 text-slate-700 dark:text-slate-200'}`}>
                                                        {data.storefront_btn_gradient ? 'ON' : 'OFF'}
                                                    </span>
                                                </button>
                                            </div>
                                        </div>

                                        {/* Step 4: Product Card Image Ratio */}
                                        <div className="pt-3 border-t border-slate-100 dark:border-[#1C3E63]/60 space-y-2">
                                            <div className="flex items-center justify-between">
                                                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-[#BACDE3]">
                                                    Product Card Image Ratio
                                                </label>
                                                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                                    Applies to storefront product cards
                                                </span>
                                            </div>
                                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                                                {[
                                                    { id: '1/1', label: 'Square', sub: '1:1 (Default)', w: 'w-5', h: 'h-5' },
                                                    { id: '3/4', label: 'Portrait', sub: '3:4 Tall', w: 'w-4', h: 'h-5' },
                                                    { id: '4/5', label: 'Editorial', sub: '4:5', w: 'w-4', h: 'h-5' },
                                                    { id: '4/3', label: 'Landscape', sub: '4:3 Wide', w: 'w-6', h: 'h-4' },
                                                ].map((ratio) => (
                                                    <button
                                                        key={ratio.id}
                                                        type="button"
                                                        onClick={() => setData('storefront_product_card_ratio', ratio.id)}
                                                        className={`p-2.5 rounded-xl border text-left transition cursor-pointer flex items-center gap-2.5 ${
                                                            data.storefront_product_card_ratio === ratio.id
                                                                ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#0E2038] dark:text-white shadow-xs'
                                                                : 'border-slate-200 dark:border-[#1C3E63] text-slate-600 dark:text-slate-300 hover:border-slate-300'
                                                        }`}
                                                    >
                                                        <span className={`${ratio.w} ${ratio.h} rounded-sm border-2 flex-shrink-0 ${
                                                            data.storefront_product_card_ratio === ratio.id
                                                                ? 'border-[#D4AF37] bg-[#D4AF37]/20'
                                                                : 'border-slate-400/70'
                                                        }`} />
                                                        <div className="min-w-0">
                                                            <div className="text-xs font-bold leading-tight">{ratio.label}</div>
                                                            <div className="text-[10px] opacity-75 leading-tight">{ratio.sub}</div>
                                                        </div>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Step 5: Product Cards Per Row (Desktop) */}
                                        <div className="pt-3 border-t border-slate-100 dark:border-[#1C3E63]/60 space-y-2">
                                            <div className="flex items-center justify-between">
                                                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-[#BACDE3]">
                                                    Product Cards Per Row (Desktop)
                                                </label>
                                                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                                    Tablet shows 3, Mobile shows 2
                                                </span>
                                            </div>
                                            <div className="grid grid-cols-3 gap-2.5">
                                                {[
                                                    { id: '4', label: '4 Cards / Row', sub: 'Spacious (Default)' },
                                                    { id: '5', label: '5 Cards / Row', sub: 'Balanced' },
                                                    { id: '6', label: '6 Cards / Row', sub: 'Compact' },
                                                ].map((opt) => (
                                                    <button
                                                        key={opt.id}
                                                        type="button"
                                                        onClick={() => setData('storefront_product_grid_cols', opt.id)}
                                                        className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                                                            String(data.storefront_product_grid_cols) === opt.id
                                                                ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#0E2038] dark:text-white shadow-xs'
                                                                : 'border-slate-200 dark:border-[#1C3E63] text-slate-600 dark:text-slate-300 hover:border-slate-300'
                                                        }`}
                                                    >
                                                        <div className="text-xs font-bold leading-tight">{opt.label}</div>
                                                        <div className="text-[10px] opacity-75 leading-tight mt-0.5">{opt.sub}</div>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Right: Real-Time Interactive Storefront Preview */}
                                <div className="xl:col-span-5 xl:sticky xl:top-24 space-y-3">
                                    <div className="bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-[#1C3E63]/70 rounded-2xl overflow-hidden shadow-sm">
                                        <div className="px-4 py-3 bg-[#071324] border-b border-[#1C3E63] flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                                                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                                                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                                                <span className="ml-2 text-xs font-bold text-slate-200">
                                                    Live Visitor Storefront Preview
                                                </span>
                                            </div>
                                            <span className="text-[10px] font-semibold text-[#F5D77F]">
                                                Hover buttons to test!
                                            </span>
                                        </div>

                                        <div className="p-4 sm:p-5 bg-[#FAFAFA] text-slate-900 space-y-4">
                                            {/* Mini Product Detail Mockup */}
                                            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-xs">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-16 h-16 rounded-lg bg-gradient-to-br from-rose-100 to-purple-100 border border-slate-200 flex items-center justify-center shrink-0">
                                                        <Sparkles className="w-7 h-7 text-rose-500" />
                                                    </div>
                                                    <div>
                                                        <div className="text-xs font-extrabold text-slate-900">
                                                            Vitamin C Glow Brightening Serum
                                                        </div>
                                                        <div className="text-sm font-black text-rose-600 mt-0.5">
                                                            {data.currency_symbol || '৳'}890
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="grid grid-cols-2 gap-2.5">
                                                    <button
                                                        type="button"
                                                        onMouseEnter={() => setHoveredPreviewBtn('cart')}
                                                        onMouseLeave={() => setHoveredPreviewBtn(null)}
                                                        style={{
                                                            borderRadius: previewRadius,
                                                            border: `2px solid ${data.storefront_btn_secondary_bg}`,
                                                            backgroundColor: hoveredPreviewBtn === 'cart' ? data.storefront_btn_secondary_bg : '#ffffff',
                                                            color: hoveredPreviewBtn === 'cart' ? '#ffffff' : data.storefront_btn_secondary_bg,
                                                        }}
                                                        className="py-2.5 px-3 text-xs font-bold transition-all cursor-pointer"
                                                    >
                                                        Add To Cart
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onMouseEnter={() => setHoveredPreviewBtn('order')}
                                                        onMouseLeave={() => setHoveredPreviewBtn(null)}
                                                        style={{
                                                            borderRadius: previewRadius,
                                                            background: hoveredPreviewBtn === 'order' ? data.storefront_btn_primary_hover : previewPrimaryBg,
                                                            color: data.storefront_btn_primary_text,
                                                        }}
                                                        className="py-2.5 px-3 text-xs font-bold shadow-sm transition-all cursor-pointer"
                                                    >
                                                        Order Now
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Mini Checkout & Homepage Buttons */}
                                            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5 shadow-xs">
                                                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                                    Checkout &amp; Homepage Buttons
                                                </div>
                                                <button
                                                    type="button"
                                                    onMouseEnter={() => setHoveredPreviewBtn('checkout')}
                                                    onMouseLeave={() => setHoveredPreviewBtn(null)}
                                                    style={{
                                                        borderRadius: previewRadius,
                                                        background: hoveredPreviewBtn === 'checkout' ? data.storefront_btn_primary_hover : previewPrimaryBg,
                                                        color: data.storefront_btn_primary_text,
                                                    }}
                                                    className="w-full py-2.5 px-4 text-xs font-extrabold uppercase tracking-wider shadow-sm transition-all cursor-pointer"
                                                >
                                                    Confirm &amp; Place Order
                                                </button>
                                                <div className="flex items-center justify-between gap-2 pt-1">
                                                    <button
                                                        type="button"
                                                        onMouseEnter={() => setHoveredPreviewBtn('viewall')}
                                                        onMouseLeave={() => setHoveredPreviewBtn(null)}
                                                        style={{
                                                            borderRadius: previewRadius,
                                                            border: `1.5px solid ${data.storefront_btn_secondary_bg}`,
                                                            backgroundColor: hoveredPreviewBtn === 'viewall' ? data.storefront_btn_secondary_bg : '#ffffff',
                                                            color: hoveredPreviewBtn === 'viewall' ? '#ffffff' : data.storefront_btn_secondary_bg,
                                                        }}
                                                        className="flex-1 py-2 px-3 text-xs font-bold transition-all cursor-pointer"
                                                    >
                                                        View All Products
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onMouseEnter={() => setHoveredPreviewBtn('promo')}
                                                        onMouseLeave={() => setHoveredPreviewBtn(null)}
                                                        style={{
                                                            borderRadius: previewRadius,
                                                            backgroundColor: hoveredPreviewBtn === 'promo' ? data.storefront_btn_primary_bg : data.storefront_btn_secondary_bg,
                                                            color: '#ffffff',
                                                        }}
                                                        className="flex-1 py-2 px-3 text-xs font-bold transition-all cursor-pointer"
                                                    >
                                                        Shop Offer
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })()}

                    {/* TAB 3: Store & Contact Information */}
                    {activeTab === 'contact' && (
                        <div className="bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-[#1C3E63]/70 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4 sm:space-y-6">
                            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-[#1C3E63]/60">
                                <Phone className="w-5 h-5 text-[#D4AF37]" />
                                <div>
                                    <h3 className="text-base font-extrabold text-[#0E2038] dark:text-white">
                                        Customer Contact & Physical Outlets
                                    </h3>
                                    <p className="text-xs text-slate-500 dark:text-[#8EB0CF]">
                                        Public customer helpline numbers, corporate address, and working hours.
                                    </p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                <FormInput
                                    id="support_phone"
                                    label="Customer Support Helpline"
                                    value={data.support_phone}
                                    onChange={(e) => setData('support_phone', e.target.value)}
                                    placeholder="+880 1700-000000"
                                    error={errors.support_phone}
                                />

                                <FormInput
                                    id="whatsapp_number"
                                    label="Direct WhatsApp Number"
                                    value={data.whatsapp_number}
                                    onChange={(e) => setData('whatsapp_number', e.target.value)}
                                    placeholder="+880 1700-000000"
                                    error={errors.whatsapp_number}
                                    helpText="Used for quick customer chat interactions."
                                />

                                <FormInput
                                    id="support_email"
                                    label="Official Support Email"
                                    type="email"
                                    value={data.support_email}
                                    onChange={(e) => setData('support_email', e.target.value)}
                                    placeholder="support@oriostyle.com"
                                    error={errors.support_email}
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <FormInput
                                    id="store_address"
                                    label="Headquarters & Store Address"
                                    value={data.store_address}
                                    onChange={(e) => setData('store_address', e.target.value)}
                                    placeholder="House #12, Road #04, Banani, Dhaka-1213, Bangladesh"
                                    error={errors.store_address}
                                />

                                <FormInput
                                    id="business_hours"
                                    label="Business / Support Working Hours"
                                    value={data.business_hours}
                                    onChange={(e) => setData('business_hours', e.target.value)}
                                    placeholder="Sat - Thu: 9:00 AM - 9:00 PM"
                                    error={errors.business_hours}
                                />
                            </div>

                            <FormInput
                                id="google_map_url"
                                label="Google Map Location Embed Link"
                                value={data.google_map_url}
                                onChange={(e) => setData('google_map_url', e.target.value)}
                                placeholder="https://maps.google.com/..."
                                error={errors.google_map_url}
                                helpText="Optional Google Maps embed link for Contact Us pages."
                            />
                        </div>
                    )}

                    {/* TAB 3: Currency & Commerce */}
                    {activeTab === 'commerce' && (
                        <div className="space-y-4 sm:space-y-6">
                            <div className="bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-[#1C3E63]/70 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4 sm:space-y-6">
                                <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-[#1C3E63]/60">
                                    <Coins className="w-5 h-5 text-[#D4AF37]" />
                                    <div>
                                        <h3 className="text-base font-extrabold text-[#0E2038] dark:text-white">
                                            Localization, Currency & Inventory Thresholds
                                        </h3>
                                        <p className="text-xs text-slate-500 dark:text-[#8EB0CF]">
                                            Define the store's primary trading currency symbol, position, and automated low-stock warnings.
                                        </p>
                                    </div>
                                </div>

                                {/* Live Currency Formatting Preview Banner */}
                                <div className="p-3.5 sm:p-4 rounded-xl bg-gradient-to-r from-[#FDFBF5] via-[#FBF5E6] to-[#FDFBF5] dark:from-[#071324] dark:via-[#0E2038] dark:to-[#071324] border border-[#F5E7C2] dark:border-[#D4AF37]/40 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4">
                                    <div className="space-y-1 text-left">
                                        <span className="text-xs font-bold uppercase tracking-wider text-[#926F18] dark:text-[#EBD495]">
                                            Live Currency Format Simulation
                                        </span>
                                        <p className="text-xs text-slate-600 dark:text-[#8EB0CF]">
                                            This is how product prices and checkout amounts appear across the storefront.
                                        </p>
                                    </div>
                                    <div className="px-4 py-2 sm:px-5 sm:py-2.5 rounded-xl bg-[#0E2038] dark:bg-[#071324] text-[#F5D77F] border border-[#D4AF37]/50 text-lg sm:text-xl font-extrabold tracking-tight font-mono shadow-xs text-center shrink-0">
                                        {currencyFormattedSample}
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                    <FormInput
                                        id="currency_symbol"
                                        label="Currency Symbol"
                                        value={data.currency_symbol}
                                        onChange={(e) => setData('currency_symbol', e.target.value)}
                                        placeholder="৳"
                                        required
                                        error={errors.currency_symbol}
                                    />

                                    <FormInput
                                        id="currency_code"
                                        label="Currency ISO Code"
                                        value={data.currency_code}
                                        onChange={(e) => setData('currency_code', e.target.value)}
                                        placeholder="BDT"
                                        required
                                        error={errors.currency_code}
                                    />

                                    <FormSelect
                                        id="currency_position"
                                        label="Symbol Position"
                                        value={data.currency_position}
                                        onChange={(e) => setData('currency_position', e.target.value)}
                                        options={[
                                            { value: 'left', label: 'Left (e.g. ৳ 500)' },
                                            { value: 'right', label: 'Right (e.g. 500 ৳)' },
                                        ]}
                                        error={errors.currency_position}
                                    />

                                    <FormInput
                                        id="low_stock_threshold"
                                        label="Low Stock Warning Limit"
                                        type="number"
                                        value={data.low_stock_threshold}
                                        onChange={(e) => setData('low_stock_threshold', parseInt(e.target.value) || 0)}
                                        placeholder="5"
                                        error={errors.low_stock_threshold}
                                        helpText="Triggers inventory alert badge."
                                    />
                                </div>

                                <FormInput
                                    id="timezone"
                                    label="Default Platform Timezone"
                                    value={data.timezone}
                                    onChange={(e) => setData('timezone', e.target.value)}
                                    placeholder="Asia/Dhaka"
                                    error={errors.timezone}
                                    helpText="Default standard server timezone for order timestamps and audit logs."
                                />
                            </div>
                        </div>
                    )}

                    {/* TAB 4: Shipping & Delivery */}
                    {activeTab === 'shipping' && (
                        <div className="bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-[#1C3E63]/70 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4 sm:space-y-6">
                            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-[#1C3E63]/60">
                                <Truck className="w-5 h-5 text-[#D4AF37]" />
                                <div>
                                    <h3 className="text-base font-extrabold text-[#0E2038] dark:text-white">
                                        Shipping Zones & Courier Charges
                                    </h3>
                                    <p className="text-xs text-slate-500 dark:text-[#8EB0CF]">
                                        Define automatic delivery charges and free-shipping order milestones.
                                    </p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <FormInput
                                    id="shipping_charge_inside"
                                    label={`Inside Dhaka / Metro (${data.currency_symbol})`}
                                    type="number"
                                    step="0.01"
                                    value={data.shipping_charge_inside}
                                    onChange={(e) => setData('shipping_charge_inside', parseFloat(e.target.value) || 0)}
                                    placeholder="70.00"
                                    error={errors.shipping_charge_inside}
                                    helpText="Standard delivery inside city radius."
                                />

                                <FormInput
                                    id="shipping_charge_outside"
                                    label={`Outside Dhaka / Nationwide (${data.currency_symbol})`}
                                    type="number"
                                    step="0.01"
                                    value={data.shipping_charge_outside}
                                    onChange={(e) => setData('shipping_charge_outside', parseFloat(e.target.value) || 0)}
                                    placeholder="130.00"
                                    error={errors.shipping_charge_outside}
                                    helpText="Nationwide standard courier delivery."
                                />

                                <FormInput
                                    id="free_shipping_threshold"
                                    label={`Free Delivery Order Threshold (${data.currency_symbol})`}
                                    type="number"
                                    step="0.01"
                                    value={data.free_shipping_threshold}
                                    onChange={(e) => setData('free_shipping_threshold', parseFloat(e.target.value) || 0)}
                                    placeholder="2000.00"
                                    error={errors.free_shipping_threshold}
                                    helpText="Set 0 to disable automated free shipping."
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <FormInput
                                    id="estimated_delivery_inside"
                                    label="Estimated Timeline (Inside Metro)"
                                    value={data.estimated_delivery_inside}
                                    onChange={(e) => setData('estimated_delivery_inside', e.target.value)}
                                    placeholder="24 - 48 Hours"
                                    error={errors.estimated_delivery_inside}
                                />

                                <FormInput
                                    id="estimated_delivery_outside"
                                    label="Estimated Timeline (Outside Metro)"
                                    value={data.estimated_delivery_outside}
                                    onChange={(e) => setData('estimated_delivery_outside', e.target.value)}
                                    placeholder="3 - 5 Days"
                                    error={errors.estimated_delivery_outside}
                                />
                            </div>
                        </div>
                    )}

                    {/* TAB 5: Invoicing, Tax & Checkout */}
                    {activeTab === 'invoicing' && (
                        <div className="bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-[#1C3E63]/70 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4 sm:space-y-6">
                            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-[#1C3E63]/60">
                                <Receipt className="w-5 h-5 text-[#D4AF37]" />
                                <div>
                                    <h3 className="text-base font-extrabold text-[#0E2038] dark:text-white">
                                        Taxation, Checkout Policies & Invoicing
                                    </h3>
                                    <p className="text-xs text-slate-500 dark:text-[#8EB0CF]">
                                        Legal business credentials, VAT percentages, invoice footer return terms.
                                    </p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                <FormInput
                                    id="legal_company_name"
                                    label="Registered Corporate Legal Name"
                                    value={data.legal_company_name}
                                    onChange={(e) => setData('legal_company_name', e.target.value)}
                                    placeholder="ORIO STYLE E-Commerce Ltd."
                                    error={errors.legal_company_name}
                                    helpText="Printed on official VAT receipts & thermal invoices."
                                />

                                <FormInput
                                    id="tax_bin_number"
                                    label="Tax BIN / Trade License Number"
                                    value={data.tax_bin_number}
                                    onChange={(e) => setData('tax_bin_number', e.target.value)}
                                    placeholder="BIN-009823412"
                                    error={errors.tax_bin_number}
                                />

                                <FormInput
                                    id="vat_percentage"
                                    label="Government VAT / Sales Tax (%)"
                                    type="number"
                                    step="0.01"
                                    value={data.vat_percentage}
                                    onChange={(e) => setData('vat_percentage', parseFloat(e.target.value) || 0)}
                                    placeholder="0.00"
                                    error={errors.vat_percentage}
                                    helpText="Set 0 for VAT-exempt products."
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <FormInput
                                    id="min_order_amount"
                                    label={`Minimum Order Checkout Value (${data.currency_symbol})`}
                                    type="number"
                                    step="0.01"
                                    value={data.min_order_amount}
                                    onChange={(e) => setData('min_order_amount', parseFloat(e.target.value) || 0)}
                                    placeholder="0"
                                    error={errors.min_order_amount}
                                    helpText="Customers must meet this subtotal to place orders."
                                />

                                <FormInput
                                    id="order_prefix"
                                    label="Order Serial Prefix"
                                    value={data.order_prefix}
                                    onChange={(e) => setData('order_prefix', e.target.value)}
                                    placeholder="ORD-"
                                    error={errors.order_prefix}
                                    helpText="Example: ORD-10023, ORIO-5021."
                                />
                            </div>

                            {/* Payment Method & Tax Toggles */}
                            <div className="p-3.5 sm:p-5 bg-[#F4F7FB] dark:bg-[#071324] rounded-xl border border-slate-200 dark:border-[#1C3E63] flex flex-col sm:flex-row flex-wrap gap-4 sm:gap-6">
                                <label className="flex items-center gap-3 cursor-pointer select-none">
                                    <input
                                        type="checkbox"
                                        checked={data.cash_on_delivery_enabled}
                                        onChange={(e) => setData('cash_on_delivery_enabled', e.target.checked)}
                                        className="w-4 h-4 text-[#D4AF37] rounded border-slate-300 dark:border-[#1C3E63] focus:ring-[#D4AF37] cursor-pointer"
                                    />
                                    <div>
                                        <span className="text-xs sm:text-sm font-bold text-[#0E2038] dark:text-white block">Cash on Delivery (COD)</span>
                                        <span className="text-xs text-slate-500 dark:text-[#8EB0CF]">Enable pay-on-arrival option</span>
                                    </div>
                                </label>

                                <label className="flex items-center gap-3 cursor-pointer select-none">
                                    <input
                                        type="checkbox"
                                        checked={data.online_payment_enabled}
                                        onChange={(e) => setData('online_payment_enabled', e.target.checked)}
                                        className="w-4 h-4 text-[#D4AF37] rounded border-slate-300 dark:border-[#1C3E63] focus:ring-[#D4AF37] cursor-pointer"
                                    />
                                    <div>
                                        <span className="text-xs sm:text-sm font-bold text-[#0E2038] dark:text-white block">Digital Gateway Payments</span>
                                        <span className="text-xs text-slate-500 dark:text-[#8EB0CF]">bKash, Nagad, Visa & Mastercard</span>
                                    </div>
                                </label>

                                <label className="flex items-center gap-3 cursor-pointer select-none">
                                    <input
                                        type="checkbox"
                                        checked={data.vat_inclusive}
                                        onChange={(e) => setData('vat_inclusive', e.target.checked)}
                                        className="w-4 h-4 text-[#D4AF37] rounded border-slate-300 dark:border-[#1C3E63] focus:ring-[#D4AF37] cursor-pointer"
                                    />
                                    <div>
                                        <span className="text-xs sm:text-sm font-bold text-[#0E2038] dark:text-white block">VAT Inclusive Pricing</span>
                                        <span className="text-xs text-slate-500 dark:text-[#8EB0CF]">Prices already include tax</span>
                                    </div>
                                </label>
                            </div>

                            {/* Invoice Footer Notes */}
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-[#BACDE3] mb-1.5">
                                    Invoice & Receipt Return Policy / Terms Note
                                </label>
                                <textarea
                                    rows={3}
                                    value={data.invoice_footer_notes}
                                    onChange={(e) => setData('invoice_footer_notes', e.target.value)}
                                    placeholder="Thank you for shopping with ORIO STYLE! Goods once sold can be exchanged within 7 days with original invoice."
                                    className="block w-full py-2 sm:py-2.5 px-3.5 bg-white dark:bg-[#071324] border border-slate-200 dark:border-[#1C3E63] rounded-xl text-[#0E2038] dark:text-white placeholder-slate-400 dark:placeholder-[#5E8CB6] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/30 focus:border-[#D4AF37] transition font-medium"
                                />
                                {errors.invoice_footer_notes && <p className="mt-1 text-xs text-rose-500">{errors.invoice_footer_notes}</p>}
                            </div>
                        </div>
                    )}

                    {/* TAB 6: Social Media & Floating Widgets */}
                    {activeTab === 'social' && (
                        <div className="bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-[#1C3E63]/70 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4 sm:space-y-6">
                            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-[#1C3E63]/60">
                                <Share2 className="w-5 h-5 text-[#D4AF37]" />
                                <div>
                                    <h3 className="text-base font-extrabold text-[#0E2038] dark:text-white">
                                        Social Media Presence & Live Floating Chat
                                    </h3>
                                    <p className="text-xs text-slate-500 dark:text-[#8EB0CF]">
                                        Public channel links and customer assistance chat widgets.
                                    </p>
                                </div>
                            </div>

                            <div className="p-3.5 sm:p-4 bg-[#FDFBF5] dark:bg-[#071324] rounded-xl border border-[#F5E7C2] dark:border-[#D4AF37]/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shrink-0">
                                        <MessageSquare className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <span className="text-xs sm:text-sm font-bold text-[#0E2038] dark:text-white block">
                                            Floating WhatsApp Chat Widget
                                        </span>
                                        <p className="text-xs text-slate-500 dark:text-[#8EB0CF]">
                                            Shows a floating quick-chat icon at the bottom-right of the customer storefront.
                                        </p>
                                    </div>
                                </div>
                                <label className="relative inline-flex items-center cursor-pointer shrink-0 self-end sm:self-auto">
                                    <input
                                        type="checkbox"
                                        checked={data.whatsapp_chat_enabled}
                                        onChange={(e) => setData('whatsapp_chat_enabled', e.target.checked)}
                                        className="sr-only peer"
                                    />
                                    <div className="w-11 h-6 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#D4AF37]"></div>
                                </label>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                <FormInput
                                    id="facebook_url"
                                    label="Facebook Page URL"
                                    value={data.facebook_url}
                                    onChange={(e) => setData('facebook_url', e.target.value)}
                                    placeholder="https://facebook.com/oriostyle"
                                    error={errors.facebook_url}
                                />

                                <FormInput
                                    id="instagram_url"
                                    label="Instagram Handle URL"
                                    value={data.instagram_url}
                                    onChange={(e) => setData('instagram_url', e.target.value)}
                                    placeholder="https://instagram.com/oriostyle"
                                    error={errors.instagram_url}
                                />

                                <FormInput
                                    id="youtube_url"
                                    label="YouTube Channel URL"
                                    value={data.youtube_url}
                                    onChange={(e) => setData('youtube_url', e.target.value)}
                                    placeholder="https://youtube.com/@oriostyle"
                                    error={errors.youtube_url}
                                />

                                <FormInput
                                    id="tiktok_url"
                                    label="TikTok Profile URL"
                                    value={data.tiktok_url}
                                    onChange={(e) => setData('tiktok_url', e.target.value)}
                                    placeholder="https://tiktok.com/@oriostyle"
                                    error={errors.tiktok_url}
                                />

                                <FormInput
                                    id="twitter_url"
                                    label="Twitter / X Profile URL"
                                    value={data.twitter_url}
                                    onChange={(e) => setData('twitter_url', e.target.value)}
                                    placeholder="https://x.com/oriostyle"
                                    error={errors.twitter_url}
                                />

                                <FormInput
                                    id="linkedin_url"
                                    label="LinkedIn Company Page"
                                    value={data.linkedin_url}
                                    onChange={(e) => setData('linkedin_url', e.target.value)}
                                    placeholder="https://linkedin.com/company/oriostyle"
                                    error={errors.linkedin_url}
                                />
                            </div>
                        </div>
                    )}

                    {/* TAB 7: SEO & Custom Analytics Scripts */}
                    {activeTab === 'seo' && (
                        <div className="bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-[#1C3E63]/70 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4 sm:space-y-6">
                            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-[#1C3E63]/60">
                                <Search className="w-5 h-5 text-[#D4AF37]" />
                                <div>
                                    <h3 className="text-base font-extrabold text-[#0E2038] dark:text-white">
                                        SEO Search Engine Optimization & Tracking Code
                                    </h3>
                                    <p className="text-xs text-slate-500 dark:text-[#8EB0CF]">
                                        Global meta tags, Google Analytics, Meta Pixel tracking headers.
                                    </p>
                                </div>
                            </div>

                            <FormInput
                                id="meta_title"
                                label="Default Storefront Meta Page Title"
                                value={data.meta_title}
                                onChange={(e) => setData('meta_title', e.target.value)}
                                placeholder="ORIO STYLE | Premium Fashion & Lifestyle"
                                error={errors.meta_title}
                                helpText="Rendered in search engine results and social previews."
                            />

                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-[#BACDE3] mb-1.5">
                                    Default Meta Description
                                </label>
                                <textarea
                                    rows={2}
                                    value={data.meta_description}
                                    onChange={(e) => setData('meta_description', e.target.value)}
                                    placeholder="Discover luxury formal wear, designer shirts, and tailored fashion crafted with premium fabrics and impeccable craftsmanship."
                                    className="block w-full py-2 sm:py-2.5 px-3.5 bg-white dark:bg-[#071324] border border-slate-200 dark:border-[#1C3E63] rounded-xl text-[#0E2038] dark:text-white placeholder-slate-400 dark:placeholder-[#5E8CB6] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/30 focus:border-[#D4AF37] transition font-medium"
                                />
                                {errors.meta_description && <p className="mt-1 text-xs text-rose-500">{errors.meta_description}</p>}
                            </div>

                            <FormInput
                                id="meta_keywords"
                                label="SEO Meta Keywords (Comma Separated)"
                                value={data.meta_keywords}
                                onChange={(e) => setData('meta_keywords', e.target.value)}
                                placeholder="fashion, clothing, luxury, men formal shirts, bangladesh ecommerce"
                                error={errors.meta_keywords}
                            />

                            {/* Native Pixel & Analytics Integration */}
                            <div className="pt-4 border-t border-slate-100 dark:border-[#1C3E63]/60 space-y-4">
                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                    <div>
                                        <h4 className="text-sm font-extrabold text-[#0E2038] dark:text-white">
                                            Conversion Pixel &amp; Analytics Integration
                                        </h4>
                                        <p className="text-xs text-slate-500 dark:text-[#8EB0CF]">
                                            Automatically tracks PageView, ViewContent, AddToCart, InitiateCheckout, and Purchase events across Inertia SPA navigation.
                                        </p>
                                    </div>
                                    <label className="inline-flex items-center gap-2.5 cursor-pointer select-none px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#071324] border border-slate-200 dark:border-[#1C3E63]">
                                        <input
                                            type="checkbox"
                                            checked={Boolean(data.meta_pixel_enabled)}
                                            onChange={(e) => setData('meta_pixel_enabled', e.target.checked)}
                                            className="w-4 h-4 rounded border-slate-300 dark:border-[#1C3E63] text-[#D4AF37] focus:ring-[#D4AF37]/40"
                                        />
                                        <span className="text-xs font-bold text-[#0E2038] dark:text-white">
                                            Enable Meta Pixel
                                        </span>
                                    </label>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                    <FormInput
                                        id="meta_pixel_id"
                                        label="Meta (Facebook) Pixel ID"
                                        value={data.meta_pixel_id}
                                        onChange={(e) => setData('meta_pixel_id', e.target.value)}
                                        placeholder="e.g. 123456789012345"
                                        error={errors.meta_pixel_id}
                                        helpText="Numeric Pixel ID from Meta Events Manager."
                                    />

                                    <FormInput
                                        id="google_analytics_id"
                                        label="Google Analytics 4 (GA4) ID"
                                        value={data.google_analytics_id}
                                        onChange={(e) => setData('google_analytics_id', e.target.value)}
                                        placeholder="e.g. G-XXXXXXXXXX"
                                        error={errors.google_analytics_id}
                                        helpText="Measurement ID from Google Analytics."
                                    />

                                    <FormInput
                                        id="tiktok_pixel_id"
                                        label="TikTok Pixel ID"
                                        value={data.tiktok_pixel_id}
                                        onChange={(e) => setData('tiktok_pixel_id', e.target.value)}
                                        placeholder="e.g. CXXXXXXXXXXXXXXX"
                                        error={errors.tiktok_pixel_id}
                                        helpText="Optional TikTok Events Manager Pixel ID."
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                                <div>
                                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-[#BACDE3] mb-1.5">
                                        Custom Header Scripts (&lt;head&gt; Injection)
                                    </label>
                                    <textarea
                                        rows={4}
                                        value={data.custom_header_scripts}
                                        onChange={(e) => setData('custom_header_scripts', e.target.value)}
                                        placeholder="<!-- Google tag (gtag.js), Meta Pixel Code -->"
                                        className="font-mono text-xs block w-full py-2 sm:py-2.5 px-3.5 bg-white dark:bg-[#071324] border border-slate-200 dark:border-[#1C3E63] rounded-xl text-[#0E2038] dark:text-white placeholder-slate-400 dark:placeholder-[#5E8CB6] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/30 focus:border-[#D4AF37] transition font-medium"
                                    />
                                    <span className="text-[11px] text-slate-400 dark:text-[#5E8CB6] mt-1 block">
                                        Injected into the HTML &lt;head&gt; section of public storefront pages.
                                    </span>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-[#BACDE3] mb-1.5">
                                        Custom Footer Scripts (&lt;body&gt; Closing)
                                    </label>
                                    <textarea
                                        rows={4}
                                        value={data.custom_footer_scripts}
                                        onChange={(e) => setData('custom_footer_scripts', e.target.value)}
                                        placeholder="<!-- Live chat scripts, heatmaps, remarketing tags -->"
                                        className="font-mono text-xs block w-full py-2 sm:py-2.5 px-3.5 bg-white dark:bg-[#071324] border border-slate-200 dark:border-[#1C3E63] rounded-xl text-[#0E2038] dark:text-white placeholder-slate-400 dark:placeholder-[#5E8CB6] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/30 focus:border-[#D4AF37] transition font-medium"
                                    />
                                    <span className="text-[11px] text-slate-400 dark:text-[#5E8CB6] mt-1 block">
                                        Injected right before the closing &lt;/body&gt; tag.
                                    </span>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* TAB: Quick Links & Public Pages Content */}
                    {activeTab === 'pages' && (
                        <div className="space-y-4 sm:space-y-6">
                            {/* 1. Quick Links & Footer Navigation Targets */}
                            <div className="bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-[#1C3E63]/70 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4 sm:space-y-6">
                                <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-[#1C3E63]/60">
                                    <FileText className="w-5 h-5 text-[#D4AF37]" />
                                    <div>
                                        <h3 className="text-base font-extrabold text-[#0E2038] dark:text-white">
                                            Footer Quick Links & Routing Destinations
                                        </h3>
                                        <p className="text-xs text-slate-500 dark:text-[#8EB0CF]">
                                            Configure the exact URL destinations for all Quick Links and Terms of Use in your storefront footer.
                                        </p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-4">
                                    <FormInput
                                        label="Track Your Order URL"
                                        name="link_track_order"
                                        value={data.link_track_order}
                                        onChange={(e) => setData('link_track_order', e.target.value)}
                                        error={errors.link_track_order}
                                        placeholder="/track-order"
                                        hint="Default: /track-order"
                                    />
                                    <FormInput
                                        label="Store Locator URL"
                                        name="link_store_locator"
                                        value={data.link_store_locator}
                                        onChange={(e) => setData('link_store_locator', e.target.value)}
                                        error={errors.link_store_locator}
                                        placeholder="/store-locator"
                                        hint="Default: /store-locator"
                                    />
                                    <FormInput
                                        label="About ORIO STYLE URL"
                                        name="link_about_us"
                                        value={data.link_about_us}
                                        onChange={(e) => setData('link_about_us', e.target.value)}
                                        error={errors.link_about_us}
                                        placeholder="/about-us"
                                        hint="Default: /about-us"
                                    />
                                    <FormInput
                                        label="Blogs & Editorial URL"
                                        name="link_blogs"
                                        value={data.link_blogs}
                                        onChange={(e) => setData('link_blogs', e.target.value)}
                                        error={errors.link_blogs}
                                        placeholder="/blogs"
                                        hint="Default: /blogs"
                                    />
                                    <FormInput
                                        label="Terms of Service URL"
                                        name="link_terms"
                                        value={data.link_terms}
                                        onChange={(e) => setData('link_terms', e.target.value)}
                                        error={errors.link_terms}
                                        placeholder="/terms-of-service"
                                        hint="Default: /terms-of-service"
                                    />
                                    <FormInput
                                        label="Privacy Policy URL"
                                        name="link_privacy"
                                        value={data.link_privacy}
                                        onChange={(e) => setData('link_privacy', e.target.value)}
                                        error={errors.link_privacy}
                                        placeholder="/privacy-policy"
                                        hint="Default: /privacy-policy"
                                    />
                                    <FormInput
                                        label="Refund Policy URL"
                                        name="link_refund"
                                        value={data.link_refund}
                                        onChange={(e) => setData('link_refund', e.target.value)}
                                        error={errors.link_refund}
                                        placeholder="/refund-policy"
                                        hint="Default: /refund-policy"
                                    />
                                </div>
                            </div>

                            {/* 2. About ORIO STYLE Page Content */}
                            <div className="bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-[#1C3E63]/70 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
                                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-[#1C3E63]/60">
                                    <h3 className="text-base font-extrabold text-[#0E2038] dark:text-white">
                                        About Us Page Content (/about-us)
                                    </h3>
                                    <a href="/about-us" target="_blank" rel="noopener noreferrer" className="text-xs text-[#D4AF37] hover:underline flex items-center gap-1 font-bold">
                                        View Live Page <ExternalLink className="w-3.5 h-3.5" />
                                    </a>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <FormInput
                                        label="Page Title"
                                        name="about_title"
                                        value={data.about_title}
                                        onChange={(e) => setData('about_title', e.target.value)}
                                        error={errors.about_title}
                                        placeholder="About ORIO STYLE"
                                    />
                                    <FormInput
                                        label="Subtitle / Headline"
                                        name="about_subtitle"
                                        value={data.about_subtitle}
                                        onChange={(e) => setData('about_subtitle', e.target.value)}
                                        error={errors.about_subtitle}
                                        placeholder="Crafting Contemporary Elegance & Everyday Luxury"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <label className="block text-xs font-bold text-[#0E2038] dark:text-white uppercase tracking-wider">
                                        Brand Story & Narrative (Paragraphs separated by blank line)
                                    </label>
                                    <textarea
                                        rows={6}
                                        value={data.about_content}
                                        onChange={(e) => setData('about_content', e.target.value)}
                                        placeholder="Enter the full brand history, philosophy, and tailoring craftsmanship story..."
                                        className="text-xs sm:text-sm block w-full py-2.5 px-3.5 bg-white dark:bg-[#071324] border border-slate-200 dark:border-[#1C3E63] rounded-xl text-[#0E2038] dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/30 focus:border-[#D4AF37] transition font-medium"
                                    />
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <FormInput
                                        label="Homepage Mission Headline"
                                        name="brand_mission_title"
                                        value={data.brand_mission_title}
                                        onChange={(e) => setData('brand_mission_title', e.target.value)}
                                        error={errors.brand_mission_title}
                                        placeholder="Elegance in Every Choice"
                                    />
                                    <FormInput
                                        label="Homepage Vision Headline"
                                        name="brand_vision_title"
                                        value={data.brand_vision_title}
                                        onChange={(e) => setData('brand_vision_title', e.target.value)}
                                        error={errors.brand_vision_title}
                                        placeholder="Inspiring Modern Luxury"
                                    />
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <label className="block text-xs font-bold text-[#0E2038] dark:text-white uppercase tracking-wider">
                                            Mission Statement (Homepage &amp; About Us)
                                        </label>
                                        <textarea
                                            rows={3}
                                            value={data.about_mission}
                                            onChange={(e) => setData('about_mission', e.target.value)}
                                            placeholder="Our mission statement..."
                                            className="text-xs sm:text-sm block w-full py-2.5 px-3.5 bg-white dark:bg-[#071324] border border-slate-200 dark:border-[#1C3E63] rounded-xl text-[#0E2038] dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/30 focus:border-[#D4AF37] transition font-medium"
                                        />
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="block text-xs font-bold text-[#0E2038] dark:text-white uppercase tracking-wider">
                                            Vision Statement (Homepage &amp; About Us)
                                        </label>
                                        <textarea
                                            rows={3}
                                            value={data.about_vision}
                                            onChange={(e) => setData('about_vision', e.target.value)}
                                            placeholder="Our vision statement..."
                                            className="text-xs sm:text-sm block w-full py-2.5 px-3.5 bg-white dark:bg-[#071324] border border-slate-200 dark:border-[#1C3E63] rounded-xl text-[#0E2038] dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/30 focus:border-[#D4AF37] transition font-medium"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100 dark:border-[#1C3E63]/60">
                                    <div className="space-y-1.5">
                                        <label className="block text-xs font-bold text-[#0E2038] dark:text-white uppercase tracking-wider">
                                            Homepage Brand Story Image
                                        </label>
                                        <div className="flex items-center gap-3">
                                            {(data.brand_story_image || (!data.remove_brand_story_image && settings.brand_story_image)) && (
                                                <img
                                                    src={
                                                        data.brand_story_image
                                                            ? URL.createObjectURL(data.brand_story_image)
                                                            : (settings.brand_story_image?.startsWith('http') || settings.brand_story_image?.startsWith('/')
                                                                ? settings.brand_story_image
                                                                : `/storage/${settings.brand_story_image}`)
                                                    }
                                                    alt="Brand Story Preview"
                                                    className="w-16 h-16 rounded-xl object-cover border border-slate-200 dark:border-[#1C3E63]"
                                                />
                                            )}
                                            <div className="flex-1 space-y-1.5">
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    onChange={(e) => {
                                                        const file = e.target.files?.[0] || null;
                                                        setData((prev) => ({
                                                            ...prev,
                                                            brand_story_image: file,
                                                            remove_brand_story_image: false,
                                                        }));
                                                    }}
                                                    className="block w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-[#D4AF37]/15 file:text-[#0E2038] dark:file:text-[#D4AF37] cursor-pointer"
                                                />
                                                {settings.brand_story_image && !data.remove_brand_story_image && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setData((prev) => ({
                                                            ...prev,
                                                            brand_story_image: null,
                                                            remove_brand_story_image: true,
                                                        }))}
                                                        className="text-[11px] font-bold text-rose-500 hover:underline cursor-pointer"
                                                    >
                                                        Reset to default image
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        <div className="space-y-1.5">
                                            <label className="block text-xs font-bold text-[#0E2038] dark:text-white uppercase tracking-wider">
                                                Footer Brand Description
                                            </label>
                                            <textarea
                                                rows={2}
                                                value={data.footer_brand_description}
                                                onChange={(e) => setData('footer_brand_description', e.target.value)}
                                                placeholder="Experience authentic beauty, skincare, and cosmetics curated with care..."
                                                className="text-xs sm:text-sm block w-full py-2 px-3 bg-white dark:bg-[#071324] border border-slate-200 dark:border-[#1C3E63] rounded-xl text-[#0E2038] dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/30 focus:border-[#D4AF37] transition font-medium"
                                            />
                                        </div>
                                        <FormInput
                                            label="Footer Brand Story Link Label"
                                            name="footer_brand_story_label"
                                            value={data.footer_brand_story_label}
                                            onChange={(e) => setData('footer_brand_story_label', e.target.value)}
                                            error={errors.footer_brand_story_label}
                                            placeholder="Discover Our Brand Story ↗"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* 3. Store Locator Page Content */}
                            <div className="bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-[#1C3E63]/70 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
                                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-[#1C3E63]/60">
                                    <h3 className="text-base font-extrabold text-[#0E2038] dark:text-white">
                                        Store Locator Page Content (/store-locator)
                                    </h3>
                                    <a href="/store-locator" target="_blank" rel="noopener noreferrer" className="text-xs text-[#D4AF37] hover:underline flex items-center gap-1 font-bold">
                                        View Live Page <ExternalLink className="w-3.5 h-3.5" />
                                    </a>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <FormInput
                                        label="Page Title"
                                        name="store_locator_title"
                                        value={data.store_locator_title}
                                        onChange={(e) => setData('store_locator_title', e.target.value)}
                                        error={errors.store_locator_title}
                                        placeholder="Flagship Stores & Studios"
                                    />
                                    <FormInput
                                        label="Subtitle"
                                        name="store_locator_subtitle"
                                        value={data.store_locator_subtitle}
                                        onChange={(e) => setData('store_locator_subtitle', e.target.value)}
                                        error={errors.store_locator_subtitle}
                                        placeholder="Experience ORIO STYLE collections in person"
                                    />
                                </div>

                                <FormInput
                                    label="Google Maps Embed URL (iframe src)"
                                    name="store_locator_map_embed"
                                    value={data.store_locator_map_embed}
                                    onChange={(e) => setData('store_locator_map_embed', e.target.value)}
                                    error={errors.store_locator_map_embed}
                                    placeholder="https://www.google.com/maps/embed?pb=..."
                                    hint="Paste standard Google Maps embed URL"
                                />

                                <div className="space-y-1.5">
                                    <label className="block text-xs font-bold text-[#0E2038] dark:text-white uppercase tracking-wider">
                                        Store Locations (JSON Array: name, address, phone, hours, status)
                                    </label>
                                    <textarea
                                        rows={4}
                                        value={data.store_locations}
                                        onChange={(e) => setData('store_locations', e.target.value)}
                                        placeholder='[{"name":"Banani Flagship Studio","address":"House #12, Road #04, Block-B, Banani, Dhaka-1213","phone":"+880 1700-000001","hours":"Sat - Thu: 10:00 AM - 10:00 PM","status":"Open Today"}]'
                                        className="font-mono text-xs block w-full py-2 px-3 bg-white dark:bg-[#071324] border border-slate-200 dark:border-[#1C3E63] rounded-xl text-[#0E2038] dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/30 focus:border-[#D4AF37] transition font-medium"
                                    />
                                </div>
                            </div>

                            {/* 4. Blogs & Editorial Page Content */}
                            <div className="bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-[#1C3E63]/70 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
                                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-[#1C3E63]/60">
                                    <h3 className="text-base font-extrabold text-[#0E2038] dark:text-white">
                                        Blogs & Editorial Journal (/blogs)
                                    </h3>
                                    <a href="/blogs" target="_blank" rel="noopener noreferrer" className="text-xs text-[#D4AF37] hover:underline flex items-center gap-1 font-bold">
                                        View Live Page <ExternalLink className="w-3.5 h-3.5" />
                                    </a>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <FormInput
                                        label="Journal Title"
                                        name="blogs_title"
                                        value={data.blogs_title}
                                        onChange={(e) => setData('blogs_title', e.target.value)}
                                        error={errors.blogs_title}
                                        placeholder="ORIO Journal & Style Editorial"
                                    />
                                    <FormInput
                                        label="Journal Subtitle"
                                        name="blogs_subtitle"
                                        value={data.blogs_subtitle}
                                        onChange={(e) => setData('blogs_subtitle', e.target.value)}
                                        error={errors.blogs_subtitle}
                                        placeholder="Curated narratives on luxury tailoring and craftsmanship"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <label className="block text-xs font-bold text-[#0E2038] dark:text-white uppercase tracking-wider">
                                        Editorial Articles (JSON Array: id, title, category, read_time, date, image, excerpt, content)
                                    </label>
                                    <textarea
                                        rows={4}
                                        value={data.blog_posts}
                                        onChange={(e) => setData('blog_posts', e.target.value)}
                                        placeholder='[{"id":1,"title":"The Architecture of the Perfect Shirt","category":"Tailoring & Craft","date":"Nov 12, 2026","excerpt":"...","content":"..."}]'
                                        className="font-mono text-xs block w-full py-2 px-3 bg-white dark:bg-[#071324] border border-slate-200 dark:border-[#1C3E63] rounded-xl text-[#0E2038] dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/30 focus:border-[#D4AF37] transition font-medium"
                                    />
                                </div>
                            </div>

                            {/* 5. Terms of Service Content */}
                            <div className="bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-[#1C3E63]/70 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
                                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-[#1C3E63]/60">
                                    <h3 className="text-base font-extrabold text-[#0E2038] dark:text-white">
                                        Terms of Service Page Content (/terms-of-service)
                                    </h3>
                                    <a href="/terms-of-service" target="_blank" rel="noopener noreferrer" className="text-xs text-[#D4AF37] hover:underline flex items-center gap-1 font-bold">
                                        View Live Page <ExternalLink className="w-3.5 h-3.5" />
                                    </a>
                                </div>

                                <FormInput
                                    label="Document Title"
                                    name="terms_title"
                                    value={data.terms_title}
                                    onChange={(e) => setData('terms_title', e.target.value)}
                                    error={errors.terms_title}
                                    placeholder="Terms of Service"
                                />

                                <div className="space-y-1.5">
                                    <label className="block text-xs font-bold text-[#0E2038] dark:text-white uppercase tracking-wider">
                                        Terms & Conditions Content (Clauses separated by blank lines)
                                    </label>
                                    <textarea
                                        rows={8}
                                        value={data.terms_content}
                                        onChange={(e) => setData('terms_content', e.target.value)}
                                        placeholder="Enter the full terms of service agreement..."
                                        className="text-xs sm:text-sm block w-full py-2.5 px-3.5 bg-white dark:bg-[#071324] border border-slate-200 dark:border-[#1C3E63] rounded-xl text-[#0E2038] dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/30 focus:border-[#D4AF37] transition font-medium"
                                    />
                                </div>
                            </div>

                            {/* 6. Privacy Policy Content */}
                            <div className="bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-[#1C3E63]/70 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
                                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-[#1C3E63]/60">
                                    <h3 className="text-base font-extrabold text-[#0E2038] dark:text-white">
                                        Privacy Policy Page Content (/privacy-policy)
                                    </h3>
                                    <a href="/privacy-policy" target="_blank" rel="noopener noreferrer" className="text-xs text-[#D4AF37] hover:underline flex items-center gap-1 font-bold">
                                        View Live Page <ExternalLink className="w-3.5 h-3.5" />
                                    </a>
                                </div>

                                <FormInput
                                    label="Document Title"
                                    name="privacy_title"
                                    value={data.privacy_title}
                                    onChange={(e) => setData('privacy_title', e.target.value)}
                                    error={errors.privacy_title}
                                    placeholder="Privacy Policy"
                                />

                                <div className="space-y-1.5">
                                    <label className="block text-xs font-bold text-[#0E2038] dark:text-white uppercase tracking-wider">
                                        Privacy Policy Content (Clauses separated by blank lines)
                                    </label>
                                    <textarea
                                        rows={8}
                                        value={data.privacy_content}
                                        onChange={(e) => setData('privacy_content', e.target.value)}
                                        placeholder="Enter the full privacy policy..."
                                        className="text-xs sm:text-sm block w-full py-2.5 px-3.5 bg-white dark:bg-[#071324] border border-slate-200 dark:border-[#1C3E63] rounded-xl text-[#0E2038] dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/30 focus:border-[#D4AF37] transition font-medium"
                                    />
                                </div>
                            </div>

                            {/* 7. Refund Policy Content */}
                            <div className="bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-[#1C3E63]/70 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
                                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-[#1C3E63]/60">
                                    <h3 className="text-base font-extrabold text-[#0E2038] dark:text-white">
                                        Refund & Exchange Policy Content (/refund-policy)
                                    </h3>
                                    <a href="/refund-policy" target="_blank" rel="noopener noreferrer" className="text-xs text-[#D4AF37] hover:underline flex items-center gap-1 font-bold">
                                        View Live Page <ExternalLink className="w-3.5 h-3.5" />
                                    </a>
                                </div>

                                <FormInput
                                    label="Document Title"
                                    name="refund_title"
                                    value={data.refund_title}
                                    onChange={(e) => setData('refund_title', e.target.value)}
                                    error={errors.refund_title}
                                    placeholder="Refund, Return & Exchange Policy"
                                />

                                <div className="space-y-1.5">
                                    <label className="block text-xs font-bold text-[#0E2038] dark:text-white uppercase tracking-wider">
                                        Refund Policy Content (Clauses separated by blank lines)
                                    </label>
                                    <textarea
                                        rows={8}
                                        value={data.refund_content}
                                        onChange={(e) => setData('refund_content', e.target.value)}
                                        placeholder="Enter the full refund and exchange terms..."
                                        className="text-xs sm:text-sm block w-full py-2.5 px-3.5 bg-white dark:bg-[#071324] border border-slate-200 dark:border-[#1C3E63] rounded-xl text-[#0E2038] dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/30 focus:border-[#D4AF37] transition font-medium"
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* TAB: Promotional Offer Popup */}
                    {activeTab === 'popup' && (
                        <div className="space-y-4 sm:space-y-6">
                            {/* Offer Popup Settings Card */}
                            <div className="bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-[#1C3E63]/70 rounded-2xl p-4 sm:p-6 shadow-xs space-y-5">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 dark:border-[#1C3E63]/60 gap-3">
                                    <div className="flex items-center gap-2.5">
                                        <Sparkles className="w-5 h-5 text-[#D4AF37]" />
                                        <div>
                                            <h3 className="text-base font-extrabold text-[#0E2038] dark:text-white">
                                                Promotional Offer Modal Popup
                                            </h3>
                                            <p className="text-xs text-slate-500 dark:text-[#8EB0CF]">
                                                Display a high-converting promotional popup with a featured catalog item, discount, and optional coupon code.
                                            </p>
                                        </div>
                                    </div>

                                    {/* Enable/Disable Toggle */}
                                    <label className="inline-flex items-center gap-3 cursor-pointer select-none bg-[#F4F7FB] dark:bg-[#071324] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-[#1C3E63]">
                                        <span className="text-xs font-bold text-[#0E2038] dark:text-white">
                                            {data.popup_enabled ? 'Popup Active' : 'Popup Disabled'}
                                        </span>
                                        <input
                                            type="checkbox"
                                            checked={Boolean(data.popup_enabled)}
                                            onChange={(e) => setData('popup_enabled', e.target.checked)}
                                            className="sr-only peer"
                                        />
                                        <div className="relative w-11 h-6 bg-slate-300 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#D4AF37]"></div>
                                    </label>
                                </div>

                                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                                    {/* Form Fields: 7 cols */}
                                    <div className="lg:col-span-7 space-y-4">
                                        {/* Product Selector with Images */}
                                        <div className="relative" ref={productDropdownRef}>
                                            <label className="block text-xs font-bold text-[#0E2038] dark:text-white uppercase tracking-wider mb-1.5">
                                                Select Featured Offer Product
                                            </label>

                                            {/* Custom Trigger */}
                                            {(() => {
                                                const selectedPopupProduct = products.find((p) => String(p.id) === String(data.popup_product_id)) || null;
                                                const filteredPopupProducts = products.filter((p) => {
                                                    if (!productSearchTerm.trim()) return true;
                                                    const term = productSearchTerm.toLowerCase();
                                                    return (p.name && p.name.toLowerCase().includes(term)) || (p.sku && p.sku.toLowerCase().includes(term));
                                                });

                                                return (
                                                    <>
                                                        <button
                                                            type="button"
                                                            onClick={() => setIsProductDropdownOpen(!isProductDropdownOpen)}
                                                            className="w-full flex items-center justify-between p-2.5 bg-white dark:bg-[#071324] border border-slate-200 dark:border-[#1C3E63] rounded-xl text-[#0E2038] dark:text-white hover:border-[#D4AF37] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/30 transition text-left"
                                                        >
                                                            {selectedPopupProduct ? (
                                                                <div className="flex items-center gap-3 truncate min-w-0">
                                                                    <img
                                                                        src={selectedPopupProduct.image_url || '/storefront/img/category/1.jpg'}
                                                                        alt={selectedPopupProduct.name}
                                                                        className="w-10 h-10 rounded-lg object-cover shrink-0 border border-slate-200 dark:border-slate-700 bg-slate-100"
                                                                        onError={(e) => { e.currentTarget.src = '/storefront/img/category/1.jpg'; }}
                                                                    />
                                                                    <div className="truncate">
                                                                        <div className="text-xs sm:text-sm font-bold text-[#0E2038] dark:text-white truncate">
                                                                            {selectedPopupProduct.name}
                                                                        </div>
                                                                        <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                                                                            <span className="font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.2 rounded text-[10px]">
                                                                                SKU: {selectedPopupProduct.sku || 'N/A'}
                                                                            </span>
                                                                            <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                                                                                {data.currency_symbol || '৳'}{selectedPopupProduct.sale_price ? Number(selectedPopupProduct.sale_price).toFixed(2) : Number(selectedPopupProduct.base_price).toFixed(2)}
                                                                            </span>
                                                                            {selectedPopupProduct.sale_price && selectedPopupProduct.sale_price < selectedPopupProduct.base_price && (
                                                                                <span className="line-through text-slate-400">
                                                                                    {data.currency_symbol || '৳'}{Number(selectedPopupProduct.base_price).toFixed(2)}
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            ) : (
                                                                <div className="flex items-center gap-3 truncate min-w-0">
                                                                    <div className="w-10 h-10 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200/60 dark:border-amber-800/40 flex items-center justify-center text-[#D4AF37] shrink-0">
                                                                        <Sparkles className="w-5 h-5" />
                                                                    </div>
                                                                    <div className="truncate">
                                                                        <div className="text-xs sm:text-sm font-bold text-[#0E2038] dark:text-white">
                                                                            Auto-select latest discounted sale item
                                                                        </div>
                                                                        <div className="text-[11px] text-slate-400">
                                                                            Picks newest active product with discounted sale price
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            )}
                                                            <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform shrink-0 ml-2 ${isProductDropdownOpen ? 'rotate-180 text-[#D4AF37]' : ''}`} />
                                                        </button>

                                                        {/* Custom Dropdown Menu with Images */}
                                                        {isProductDropdownOpen && (
                                                            <div className="absolute z-50 left-0 right-0 mt-2 bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-[#1C3E63] rounded-2xl shadow-2xl overflow-hidden">
                                                                {/* Search filter input */}
                                                                <div className="p-2.5 border-b border-slate-100 dark:border-[#1C3E63]/60 bg-slate-50 dark:bg-[#071324]/50">
                                                                    <div className="relative">
                                                                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                                                        <input
                                                                            type="text"
                                                                            value={productSearchTerm}
                                                                            onChange={(e) => setProductSearchTerm(e.target.value)}
                                                                            placeholder="Search product by title or SKU..."
                                                                            className="w-full pl-9 pr-3 py-1.5 text-xs bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-[#1C3E63] rounded-xl text-[#0E2038] dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/30"
                                                                            autoFocus
                                                                        />
                                                                    </div>
                                                                </div>

                                                                {/* Options List */}
                                                                <div className="max-h-64 overflow-y-auto p-1.5 space-y-1 divide-y divide-slate-100 dark:divide-slate-800/50">
                                                                    {/* Auto select fallback option */}
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => {
                                                                            setData('popup_product_id', '');
                                                                            setIsProductDropdownOpen(false);
                                                                            setProductSearchTerm('');
                                                                        }}
                                                                        className={`w-full flex items-center justify-between p-2 rounded-xl transition text-left gap-3 ${
                                                                            !data.popup_product_id
                                                                                ? 'bg-[#D4AF37]/10 text-[#D4AF37] font-bold'
                                                                                : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-200'
                                                                        }`}
                                                                    >
                                                                        <div className="flex items-center gap-3 truncate">
                                                                            <div className="w-10 h-10 rounded-lg bg-amber-50 dark:bg-amber-950/40 flex items-center justify-center text-[#D4AF37] shrink-0 border border-amber-200/60 dark:border-amber-800/40">
                                                                                <Sparkles className="w-4 h-4" />
                                                                            </div>
                                                                            <div>
                                                                                <div className="text-xs font-bold">Auto-select latest discounted product</div>
                                                                                <div className="text-[10px] text-slate-400 font-normal">Features newest active discounted item</div>
                                                                            </div>
                                                                        </div>
                                                                        {!data.popup_product_id && <Check className="w-4 h-4 text-[#D4AF37] shrink-0" />}
                                                                    </button>

                                                                    {/* Filtered Products with Images */}
                                                                    {filteredPopupProducts.map((prod) => {
                                                                        const isSelected = String(data.popup_product_id) === String(prod.id);
                                                                        return (
                                                                            <button
                                                                                type="button"
                                                                                key={prod.id}
                                                                                onClick={() => {
                                                                                    setData('popup_product_id', String(prod.id));
                                                                                    setIsProductDropdownOpen(false);
                                                                                    setProductSearchTerm('');
                                                                                }}
                                                                                className={`w-full flex items-center justify-between p-2 rounded-xl transition text-left gap-3 ${
                                                                                    isSelected
                                                                                        ? 'bg-[#D4AF37]/15 border border-[#D4AF37]/40'
                                                                                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                                                                                }`}
                                                                            >
                                                                                <div className="flex items-center gap-3 truncate min-w-0">
                                                                                    <img
                                                                                        src={prod.image_url || '/storefront/img/category/1.jpg'}
                                                                                        alt={prod.name}
                                                                                        className="w-11 h-11 rounded-lg object-cover shrink-0 border border-slate-200 dark:border-slate-700 bg-white shadow-xs"
                                                                                        onError={(e) => { e.currentTarget.src = '/storefront/img/category/1.jpg'; }}
                                                                                    />
                                                                                    <div className="truncate">
                                                                                        <div className="text-xs font-bold text-[#0E2038] dark:text-white truncate">
                                                                                            {prod.name}
                                                                                        </div>
                                                                                        <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                                                                                            <span className="font-mono bg-slate-100 dark:bg-slate-800 px-1 rounded text-[10px]">
                                                                                                SKU: {prod.sku || 'N/A'}
                                                                                            </span>
                                                                                            <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                                                                                                {data.currency_symbol || '৳'}{prod.sale_price ? Number(prod.sale_price).toFixed(2) : Number(prod.base_price).toFixed(2)}
                                                                                            </span>
                                                                                            {prod.sale_price && prod.sale_price < prod.base_price && (
                                                                                                <span className="line-through text-slate-400 text-[10px]">
                                                                                                    {data.currency_symbol || '৳'}{Number(prod.base_price).toFixed(2)}
                                                                                                </span>
                                                                                            )}
                                                                                        </div>
                                                                                    </div>
                                                                                </div>
                                                                                {isSelected && <Check className="w-4 h-4 text-[#D4AF37] shrink-0" />}
                                                                            </button>
                                                                        );
                                                                    })}

                                                                    {filteredPopupProducts.length === 0 && (
                                                                        <div className="p-4 text-center text-xs text-slate-400">
                                                                            No products match "{productSearchTerm}"
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        )}
                                                    </>
                                                );
                                            })()}

                                            <p className="text-[11px] text-slate-400 mt-1.5">
                                                Select the exact product to feature in the modal. The popup will automatically display its discounted price.
                                            </p>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <FormInput
                                                label="Offer Badge Tag"
                                                name="popup_badge_text"
                                                value={data.popup_badge_text}
                                                onChange={(e) => setData('popup_badge_text', e.target.value)}
                                                placeholder="e.g. FLASH DEAL, SPECIAL OFFER"
                                                error={errors.popup_badge_text}
                                            />
                                            <FormInput
                                                label="Discount Coupon Code (Optional)"
                                                name="popup_coupon_code"
                                                value={data.popup_coupon_code}
                                                onChange={(e) => setData('popup_coupon_code', e.target.value)}
                                                placeholder="e.g. ORIO10"
                                                error={errors.popup_coupon_code}
                                            />
                                        </div>

                                        <FormInput
                                            label="Offer Headline Title"
                                            name="popup_title"
                                            value={data.popup_title}
                                            onChange={(e) => setData('popup_title', e.target.value)}
                                            placeholder="EXCLUSIVE SPECIAL OFFER"
                                            error={errors.popup_title}
                                        />

                                        <div>
                                            <label className="block text-xs font-bold text-[#0E2038] dark:text-white uppercase tracking-wider mb-1.5">
                                                Subtitle & Teaser Text
                                            </label>
                                            <textarea
                                                rows={2}
                                                value={data.popup_subtitle}
                                                onChange={(e) => setData('popup_subtitle', e.target.value)}
                                                placeholder="Unlock a limited-time luxury discount on our handcrafted signature piece!"
                                                className="text-xs sm:text-sm block w-full py-2 px-3 bg-white dark:bg-[#071324] border border-slate-200 dark:border-[#1C3E63] rounded-xl text-[#0E2038] dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/30 focus:border-[#D4AF37] transition font-medium"
                                            />
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <FormInput
                                                label="CTA Button Text"
                                                name="popup_button_text"
                                                value={data.popup_button_text}
                                                onChange={(e) => setData('popup_button_text', e.target.value)}
                                                placeholder="Claim Offer Now"
                                                error={errors.popup_button_text}
                                            />
                                            <FormInput
                                                label="Popup Display Delay (Seconds)"
                                                name="popup_delay_seconds"
                                                type="number"
                                                min="0"
                                                max="60"
                                                value={data.popup_delay_seconds}
                                                onChange={(e) => setData('popup_delay_seconds', e.target.value)}
                                                placeholder="3"
                                                error={errors.popup_delay_seconds}
                                            />
                                        </div>

                                        {/* Frequency Control */}
                                        <div className="pt-2">
                                            <label className="flex items-center gap-2.5 cursor-pointer select-none">
                                                <input
                                                    type="checkbox"
                                                    checked={Boolean(data.popup_show_once_per_session)}
                                                    onChange={(e) => setData('popup_show_once_per_session', e.target.checked)}
                                                    className="w-4 h-4 rounded text-[#D4AF37] border-slate-300 dark:border-[#1C3E63] focus:ring-[#D4AF37]"
                                                />
                                                <span className="text-xs text-slate-700 dark:text-[#8EB0CF]">
                                                    Show once every 24 hours per visitor (does not re-open after visitor closes it).
                                                </span>
                                            </label>
                                        </div>
                                    </div>

                                    {/* Live Visual Preview: 5 cols */}
                                    <div className="lg:col-span-5">
                                        <div className="rounded-2xl border border-slate-200 dark:border-[#1C3E63] bg-[#F8FAFC] dark:bg-[#071324] p-4 space-y-3">
                                            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-[#1C3E63]/60">
                                                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                                    Live Modal Preview
                                                </span>
                                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${data.popup_enabled ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400' : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-400'}`}>
                                                    {data.popup_enabled ? 'Active on Storefront' : 'Inactive'}
                                                </span>
                                            </div>

                                            {/* Preview Card */}
                                            <div className="bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden text-slate-900">
                                                <div className="p-3 bg-gradient-to-r from-slate-900 to-slate-800 text-white flex items-center justify-between">
                                                    <span className="text-[10px] font-bold bg-[#D4AF37] text-slate-950 px-2 py-0.5 rounded-md uppercase tracking-wide">
                                                        {data.popup_badge_text || 'FLASH DEAL'}
                                                    </span>
                                                    <span className="text-slate-400 text-xs">✕</span>
                                                </div>
                                                <div className="p-4 space-y-2.5">
                                                    <h4 className="text-sm font-extrabold uppercase tracking-wide text-slate-900">
                                                        {data.popup_title || 'EXCLUSIVE SPECIAL OFFER'}
                                                    </h4>
                                                    <p className="text-xs text-slate-500 leading-snug">
                                                        {data.popup_subtitle || 'Unlock a limited-time luxury discount on our handcrafted signature piece!'}
                                                    </p>
                                                    {(() => {
                                                        const p = products.find((prod) => String(prod.id) === String(data.popup_product_id)) || products[0];
                                                        return p ? (
                                                            <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100 flex items-center justify-between gap-2 mt-2">
                                                                <div className="truncate">
                                                                    <div className="text-xs font-bold truncate text-slate-800">{p.name}</div>
                                                                    <div className="text-[11px] text-slate-400">SKU: {p.sku || 'N/A'}</div>
                                                                </div>
                                                                <div className="text-right shrink-0">
                                                                    <div className="text-xs font-bold text-amber-600">
                                                                        {data.currency_symbol || '৳'}{p.sale_price || p.base_price}
                                                                    </div>
                                                                    {p.sale_price && (
                                                                        <div className="text-[10px] text-slate-400 line-through">
                                                                            {data.currency_symbol || '৳'}{p.base_price}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        ) : null;
                                                    })()}
                                                    {data.popup_coupon_code && (
                                                        <div className="p-2 rounded bg-amber-50 border border-amber-200/60 text-center">
                                                            <span className="text-[11px] text-amber-800 font-mono font-bold">
                                                                Coupon: {data.popup_coupon_code}
                                                            </span>
                                                        </div>
                                                    )}
                                                    <button
                                                        type="button"
                                                        className="w-full py-2 bg-slate-900 text-white rounded-lg text-xs font-bold uppercase tracking-wider text-center"
                                                    >
                                                        {data.popup_button_text || 'Claim Offer Now'}
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* TAB: Fraud Checker Configuration */}
                    {activeTab === 'fraud' && (
                        <div className="bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-[#1C3E63]/70 rounded-2xl p-4 sm:p-6 shadow-xs space-y-5">
                            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-[#1C3E63]/60">
                                <ShieldCheck className="w-5 h-5 text-[#D4AF37]" />
                                <div>
                                    <h3 className="text-base font-extrabold text-[#0E2038] dark:text-white">
                                        BD Courier &amp; Order Fraud Checker
                                    </h3>
                                    <p className="text-xs text-slate-500 dark:text-[#8EB0CF]">
                                        Check customer delivery vs. return ratio from your store history and optional nationwide BD courier APIs (Steadfast, Pathao, RedX, Paperfly).
                                    </p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <FormSelect
                                    id="fraud_checker_provider"
                                    label="Fraud Check Mode / Provider"
                                    value={data.fraud_checker_provider}
                                    onChange={(e) => setData('fraud_checker_provider', e.target.value)}
                                    options={[
                                        { value: 'internal', label: 'Built-in Store History Only (No API Key Needed)' },
                                        { value: 'bdcourier', label: 'BDCourier API + Store History' },
                                        { value: 'custom', label: 'Custom Fraud Checker API + Store History' },
                                    ]}
                                />

                                <FormInput
                                    id="fraud_checker_api_url"
                                    label="API Endpoint URL"
                                    value={data.fraud_checker_api_url}
                                    onChange={(e) => setData('fraud_checker_api_url', e.target.value)}
                                    placeholder="https://bdcourier.com/api/courier-check"
                                    disabled={data.fraud_checker_provider === 'internal'}
                                    error={errors.fraud_checker_api_url}
                                />
                            </div>

                            <FormInput
                                id="fraud_checker_api_key"
                                label="API Key / Bearer Token"
                                type="password"
                                value={data.fraud_checker_api_key}
                                onChange={(e) => setData('fraud_checker_api_key', e.target.value)}
                                placeholder="Paste your BDCourier / Fraud Checker API Bearer Token"
                                disabled={data.fraud_checker_provider === 'internal'}
                                error={errors.fraud_checker_api_key}
                            />

                            <div className="p-3.5 rounded-xl bg-[#F4F7FB] dark:bg-[#071324] border border-slate-200 dark:border-[#1C3E63] text-xs text-slate-600 dark:text-[#8EB0CF]">
                                <strong className="text-slate-800 dark:text-white">How to use:</strong> Open{' '}
                                <strong>Orders Management</strong>, <strong>Order Details</strong>, or{' '}
                                <strong>Abandoned Checkouts</strong> and click the{' '}
                                <span className="text-emerald-500 font-bold">Fraud Check</span> shield icon on any customer to see their risk score, success rate, and courier breakdown.
                            </div>
                        </div>
                    )}

                    {/* TAB 8: System & Cache Diagnostics */}
                    {activeTab === 'system' && (
                        <div className="bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-[#1C3E63]/70 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4 sm:space-y-6">
                            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-[#1C3E63]/60">
                                <Server className="w-5 h-5 text-[#D4AF37]" />
                                <div>
                                    <h3 className="text-base font-extrabold text-[#0E2038] dark:text-white">
                                        Server Environment & Cache Architecture
                                    </h3>
                                    <p className="text-xs text-slate-500 dark:text-[#8EB0CF]">
                                        Diagnostics, real-time memory caching, and storage system status.
                                    </p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                                <div className="p-3.5 sm:p-4 rounded-xl bg-[#F4F7FB] dark:bg-[#071324] border border-slate-200 dark:border-[#1C3E63] space-y-1">
                                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-[#5E8CB6]">
                                        PHP Runtime
                                    </span>
                                    <p className="text-base sm:text-lg font-extrabold text-[#0E2038] dark:text-white font-mono">
                                        v{system.phpVersion || '8.2+'}
                                    </p>
                                </div>

                                <div className="p-3.5 sm:p-4 rounded-xl bg-[#F4F7FB] dark:bg-[#071324] border border-slate-200 dark:border-[#1C3E63] space-y-1">
                                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-[#5E8CB6]">
                                        Laravel Framework
                                    </span>
                                    <p className="text-base sm:text-lg font-extrabold text-[#0E2038] dark:text-white font-mono">
                                        v{system.laravelVersion || '12.0'}
                                    </p>
                                </div>

                                <div className="p-3.5 sm:p-4 rounded-xl bg-[#F4F7FB] dark:bg-[#071324] border border-slate-200 dark:border-[#1C3E63] space-y-1">
                                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-[#5E8CB6]">
                                        Cache Driver
                                    </span>
                                    <p className="text-base sm:text-lg font-extrabold text-[#D4AF37] dark:text-[#EBD495] font-mono capitalize">
                                        {system.cacheDriver || 'file'}
                                    </p>
                                </div>

                                <div className="p-3.5 sm:p-4 rounded-xl bg-[#F4F7FB] dark:bg-[#071324] border border-slate-200 dark:border-[#1C3E63] space-y-1">
                                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-[#5E8CB6]">
                                        Storage Symbolic Link
                                    </span>
                                    <p className="text-xs sm:text-sm font-bold flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                                        <span>Active & Serving Media</span>
                                    </p>
                                </div>

                                <div className="p-3.5 sm:p-4 rounded-xl bg-[#F4F7FB] dark:bg-[#071324] border border-slate-200 dark:border-[#1C3E63] space-y-1">
                                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-[#5E8CB6]">
                                        Database Optimization
                                    </span>
                                    <p className="text-xs sm:text-sm font-bold flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                                        <ShieldCheck className="w-4 h-4 shrink-0" />
                                        <span>Active & Enforced</span>
                                    </p>
                                </div>

                                <div className="p-3.5 sm:p-4 rounded-xl bg-[#F4F7FB] dark:bg-[#071324] border border-slate-200 dark:border-[#1C3E63] space-y-1">
                                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-[#5E8CB6]">
                                        Server Time
                                    </span>
                                    <p className="text-xs font-mono font-bold text-[#0E2038] dark:text-slate-200">
                                        {system.serverTime || 'Live'}
                                    </p>
                                </div>
                            </div>

                            <div className="p-3.5 sm:p-4 bg-[#FDFBF5] dark:bg-[#071324] rounded-xl border border-[#F5E7C2] dark:border-[#D4AF37]/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5">
                                <div>
                                    <h4 className="text-sm font-bold text-[#0E2038] dark:text-white">
                                        Purge Public Settings Cache
                                    </h4>
                                    <p className="text-xs text-slate-600 dark:text-[#8EB0CF]">
                                        Forces the caching layer to invalidate and re-query fresh database values immediately.
                                    </p>
                                </div>
                                <Button
                                    variant="primary"
                                    size="md"
                                    icon={RotateCcw}
                                    onClick={handleClearCache}
                                    className="w-full sm:w-auto shrink-0 justify-center"
                                >
                                    Purge Cache Now
                                </Button>
                            </div>
                        </div>
                    )}

                    {/* Bottom Floating/Sticky Save Action Bar */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3.5 bg-white dark:bg-[#0E2038] p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-[#1C3E63]/70 shadow-xs">
                        <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
                            <span className="text-xs font-semibold text-slate-600 dark:text-[#8EB0CF]">
                                All parameters are cached for sub-millisecond retrieval.
                            </span>
                        </div>
                        <div className="flex items-center gap-2.5 sm:gap-3">
                            <Button
                                variant="secondary"
                                size="md"
                                onClick={() => reset()}
                                disabled={processing}
                                className="flex-1 sm:flex-none justify-center"
                            >
                                Reset Form
                            </Button>
                            <Button
                                variant="primary"
                                size="md"
                                type="submit"
                                icon={Save}
                                processing={processing}
                                className="flex-1 sm:flex-none shadow-xs font-bold justify-center"
                            >
                                Save All Settings
                            </Button>
                        </div>
                    </div>
                </form>
            </div>
        </AdminLayout>
    );
}
