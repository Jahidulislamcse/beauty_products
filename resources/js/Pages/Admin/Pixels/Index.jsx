import React, { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import Button from '@/Components/Common/Button';
import FormInput from '@/Components/Common/FormInput';
import {
    Activity,
    Save,
    Zap,
    CheckCircle2,
    AlertCircle,
    Eye,
    EyeOff,
    Code2,
    Globe,
    ShieldCheck,
    Loader2,
} from 'lucide-react';

export default function PixelTrackingIndex({ tracking = {} }) {
    const [activeChannel, setActiveChannel] = useState('all');
    const [showCapiToken, setShowCapiToken] = useState(false);
    const [testingCapi, setTestingCapi] = useState(false);
    const [capiTestResult, setCapiTestResult] = useState(null);

    const { data, setData, post, processing, errors } = useForm({
        google_analytics_id: tracking.google_analytics_id || '',
        ga4_api_secret: tracking.ga4_api_secret || '',
        gtm_container_id: tracking.gtm_container_id || '',
        google_ads_id: tracking.google_ads_id || '',
        google_ads_conversion_label: tracking.google_ads_conversion_label || '',
        meta_pixel_id: tracking.meta_pixel_id || '',
        facebook_domain_verification: tracking.facebook_domain_verification || '',
        meta_capi_enabled: Boolean(tracking.meta_capi_enabled),
        meta_capi_token: tracking.meta_capi_token || '',
        meta_capi_test_code: tracking.meta_capi_test_code || '',
        tiktok_pixel_id: tracking.tiktok_pixel_id || '',
        custom_header_scripts: tracking.custom_header_scripts || '',
        custom_body_scripts: tracking.custom_body_scripts || '',
        custom_footer_scripts: tracking.custom_footer_scripts || '',
    });

    const handleSubmit = (e) => {
        e?.preventDefault();
        post(route('admin.pixels.update'), {
            preserveScroll: true,
        });
    };

    const handleTestCapi = async () => {
        setCapiTestResult(null);

        if (!data.meta_pixel_id || !data.meta_capi_token) {
            setCapiTestResult({
                ok: false,
                message: 'Please enter both Meta Pixel / Dataset ID and Conversions API Access Token first.',
            });
            return;
        }

        setTestingCapi(true);
        try {
            const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
            const res = await fetch(route('admin.pixels.test-capi'), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': csrfToken,
                    'X-Requested-With': 'XMLHttpRequest',
                },
                body: JSON.stringify({
                    meta_pixel_id: data.meta_pixel_id,
                    meta_capi_token: data.meta_capi_token,
                    meta_capi_test_code: data.meta_capi_test_code,
                }),
            });

            const json = await res.json();
            setCapiTestResult({
                ok: Boolean(json.ok),
                message: json.message || (res.ok ? 'Connection verified.' : 'Connection failed.'),
            });
        } catch {
            setCapiTestResult({
                ok: false,
                message: 'Network error while testing Meta Conversions API connection.',
            });
        } finally {
            setTestingCapi(false);
        }
    };

    const channelTabs = [
        { id: 'all', label: 'View All Channels' },
        { id: 'google', label: 'Google (GA4 & Ads)' },
        { id: 'facebook', label: 'Facebook (Pixel & CAPI)' },
        { id: 'tiktok', label: 'TikTok Pixel' },
        { id: 'scripts', label: 'Custom Scripts' },
    ];

    const showGoogle = activeChannel === 'all' || activeChannel === 'google';
    const showFacebook = activeChannel === 'all' || activeChannel === 'facebook';
    const showTiktok = activeChannel === 'all' || activeChannel === 'tiktok';
    const showScripts = activeChannel === 'all' || activeChannel === 'scripts';

    const statusCards = [
        {
            name: 'Google GA4',
            value: data.google_analytics_id || 'Not Connected',
            connected: Boolean(data.google_analytics_id),
            badge: 'G',
            badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
            dotClass: 'bg-emerald-500',
        },
        {
            name: 'Facebook Pixel',
            value: data.meta_pixel_id || 'Not Connected',
            connected: Boolean(data.meta_pixel_id),
            badge: 'f',
            badgeClass: 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30',
            dotClass: 'bg-blue-500',
        },
        {
            name: 'Google Ads',
            value: data.google_ads_id || 'Not Connected',
            connected: Boolean(data.google_ads_id),
            badge: 'Ad',
            badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
            dotClass: 'bg-amber-500',
        },
        {
            name: 'TikTok Pixel',
            value: data.tiktok_pixel_id || 'Not Connected',
            connected: Boolean(data.tiktok_pixel_id),
            badge: 'TT',
            badgeClass: 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-white border-slate-300 dark:border-slate-700',
            dotClass: 'bg-rose-500',
        },
    ];

    return (
        <AdminLayout title="Pixel & Marketing Tracking">
            <Head title="Pixel & Marketing Tracking - Administration" />

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Header Banner */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-[#0E2038] p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-[#1C3E63]/70 shadow-xs">
                    <div className="flex items-center gap-3.5">
                        <div className="p-3 rounded-2xl bg-[#FDFBF5] text-[#926F18] dark:bg-[#071324] dark:text-[#EBD495] border border-[#F5E7C2] dark:border-[#D4AF37]/50 shrink-0 shadow-xs">
                            <Activity className="w-6 h-6 text-[#D4AF37]" />
                        </div>
                        <div>
                            <h1 className="text-xl sm:text-2xl font-extrabold text-[#0E2038] dark:text-white tracking-tight">
                                Pixel &amp; Marketing Tracking
                            </h1>
                            <p className="text-xs sm:text-sm text-slate-500 dark:text-[#8EB0CF] mt-0.5">
                                Configure Facebook Pixel, CAPI, Google Analytics 4, Tag Manager, Google Ads &amp; TikTok Pixel
                            </p>
                        </div>
                    </div>

                    <div className="shrink-0">
                        <Button
                            type="submit"
                            variant="primary"
                            icon={Save}
                            processing={processing}
                            className="shadow-md shadow-[#D4AF37]/20 font-bold"
                        >
                            Save All Settings
                        </Button>
                    </div>
                </div>

                {/* Channel Filter Pills */}
                <div className="flex flex-wrap items-center gap-2 bg-white dark:bg-[#0E2038] p-2 rounded-2xl border border-slate-200 dark:border-[#1C3E63]/70 shadow-xs">
                    {channelTabs.map((tab) => {
                        const isActive = activeChannel === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveChannel(tab.id)}
                                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                                    isActive
                                        ? 'bg-[#D4AF37] text-[#071324] shadow-xs'
                                        : 'text-slate-600 dark:text-[#8EB0CF] hover:bg-slate-100 dark:hover:bg-[#142C49] hover:text-[#0E2038] dark:hover:text-white'
                                }`}
                            >
                                {tab.label}
                            </button>
                        );
                    })}
                </div>

                {/* 4 Status Summary Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {statusCards.map((card) => (
                        <div
                            key={card.name}
                            className="bg-white dark:bg-[#0E2038] p-4 rounded-2xl border border-slate-200 dark:border-[#1C3E63]/70 shadow-xs flex items-center justify-between gap-3"
                        >
                            <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                    <span className={`w-6 h-6 rounded-lg border text-[11px] font-black flex items-center justify-center shrink-0 ${card.badgeClass}`}>
                                        {card.badge}
                                    </span>
                                    <span className="text-xs font-bold text-slate-500 dark:text-[#8EB0CF]">
                                        {card.name}
                                    </span>
                                </div>
                                <p className={`mt-1.5 text-sm font-extrabold truncate font-mono ${
                                    card.connected
                                        ? 'text-[#0E2038] dark:text-white'
                                        : 'text-slate-400 dark:text-[#5E8CB6]'
                                }`}>
                                    {card.value}
                                </p>
                            </div>
                            <span
                                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                                    card.connected ? card.dotClass : 'bg-slate-300 dark:bg-[#1C3E63]'
                                }`}
                                title={card.connected ? 'Connected' : 'Not Connected'}
                            />
                        </div>
                    ))}
                </div>

                {/* SECTION 1: Google Marketing Suite */}
                {showGoogle && (
                    <div className="bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-[#1C3E63]/70 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
                        <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-[#1C3E63]/60">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center font-black text-emerald-600 dark:text-emerald-400">
                                    G
                                </div>
                                <div>
                                    <h3 className="text-base font-extrabold text-[#0E2038] dark:text-white">
                                        Google Marketing Suite
                                    </h3>
                                    <p className="text-xs text-slate-500 dark:text-[#8EB0CF]">
                                        Google Analytics 4 (GA4), Tag Manager &amp; Google Ads Conversions
                                    </p>
                                </div>
                            </div>
                            <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                                data.google_analytics_id
                                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30'
                                    : 'bg-slate-100 dark:bg-[#071324] text-slate-500 dark:text-[#8EB0CF] border-slate-200 dark:border-[#1C3E63]'
                            }`}>
                                {data.google_analytics_id ? 'GA4 Active' : 'Not Configured'}
                            </span>
                        </div>

                        {/* GA4 Sub-card */}
                        <div className="p-4 sm:p-5 rounded-2xl bg-emerald-500/5 dark:bg-emerald-950/20 border border-emerald-500/20 space-y-4">
                            <div className="flex items-center justify-between gap-2">
                                <div>
                                    <h4 className="text-sm font-extrabold text-[#0E2038] dark:text-white">
                                        Google Analytics 4 (GA4)
                                    </h4>
                                    <p className="text-xs text-slate-500 dark:text-[#8EB0CF]">
                                        Track visitors, product views, add to cart, and e-commerce purchases directly in GA4.
                                    </p>
                                </div>
                                <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 shrink-0">
                                    GA4 Standard
                                </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <FormInput
                                    id="google_analytics_id"
                                    label="Google Analytics 4 (GA4) Measurement ID"
                                    value={data.google_analytics_id}
                                    onChange={(e) => setData('google_analytics_id', e.target.value)}
                                    placeholder="G-XXXXXXXXXX"
                                    error={errors.google_analytics_id}
                                    helpText="Found in Google Analytics > Admin > Data Streams > Measurement ID"
                                />

                                <FormInput
                                    id="ga4_api_secret"
                                    label="GA4 Measurement Protocol API Secret (Optional)"
                                    value={data.ga4_api_secret}
                                    onChange={(e) => setData('ga4_api_secret', e.target.value)}
                                    placeholder="API Secret for server measurement"
                                    error={errors.ga4_api_secret}
                                    helpText="From GA4 Data Streams > Measurement Protocol API secrets"
                                />
                            </div>
                        </div>

                        {/* GTM & Google Ads */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <FormInput
                                id="gtm_container_id"
                                label="Google Tag Manager (GTM) Container ID"
                                value={data.gtm_container_id}
                                onChange={(e) => setData('gtm_container_id', e.target.value)}
                                placeholder="GTM-XXXXXXX"
                                error={errors.gtm_container_id}
                                helpText="Injects GTM container in <head> and <noscript> right after <body>."
                            />

                            <FormInput
                                id="google_ads_id"
                                label="Google Ads Conversion ID (Tag ID)"
                                value={data.google_ads_id}
                                onChange={(e) => setData('google_ads_id', e.target.value)}
                                placeholder="e.g. AW-123456789"
                                error={errors.google_ads_id}
                                helpText="Used for Google Ads remarketing and conversion tracking."
                            />
                        </div>

                        <FormInput
                            id="google_ads_conversion_label"
                            label="Google Ads Conversion Label (Optional)"
                            value={data.google_ads_conversion_label}
                            onChange={(e) => setData('google_ads_conversion_label', e.target.value)}
                            placeholder="e.g. AbCdEfGhIjKlMnOp"
                            error={errors.google_ads_conversion_label}
                            helpText="Fires conversion event when customers complete an order."
                        />
                    </div>
                )}

                {/* SECTION 2: Facebook Pixel & Conversions API (CAPI) */}
                {showFacebook && (
                    <div className="bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-[#1C3E63]/70 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
                        <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-[#1C3E63]/60">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center font-black text-lg text-blue-600 dark:text-blue-400">
                                    f
                                </div>
                                <div>
                                    <h3 className="text-base font-extrabold text-[#0E2038] dark:text-white">
                                        Facebook Pixel &amp; Conversions API (CAPI)
                                    </h3>
                                    <p className="text-xs text-slate-500 dark:text-[#8EB0CF]">
                                        Official Meta browser pixel &amp; server-side conversion tracking with deduplication
                                    </p>
                                </div>
                            </div>
                            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-500/30 shrink-0">
                                CAPI &amp; iOS 14.5+ Ready
                            </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <FormInput
                                id="meta_pixel_id"
                                label="Meta Pixel / Dataset ID"
                                value={data.meta_pixel_id}
                                onChange={(e) => setData('meta_pixel_id', e.target.value)}
                                placeholder="e.g. 123456789012345"
                                error={errors.meta_pixel_id}
                                helpText="Found in Meta Events Manager > Data Sources"
                            />

                            <FormInput
                                id="facebook_domain_verification"
                                label="Facebook Domain Verification"
                                value={data.facebook_domain_verification}
                                onChange={(e) => setData('facebook_domain_verification', e.target.value)}
                                placeholder="Verification code or <meta ... />"
                                error={errors.facebook_domain_verification}
                                helpText="From Business Settings > Brand Safety > Domains"
                            />
                        </div>

                        {/* Server-Side CAPI Box */}
                        <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-[#071324] border border-slate-200 dark:border-[#1C3E63]/80 space-y-4">
                            <label className="flex items-start gap-3 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={Boolean(data.meta_capi_enabled)}
                                    onChange={(e) => setData('meta_capi_enabled', e.target.checked)}
                                    className="w-4.5 h-4.5 mt-0.5 rounded border-slate-300 dark:border-[#1C3E63] text-[#D4AF37] focus:ring-[#D4AF37]/40"
                                />
                                <div>
                                    <span className="text-sm font-bold text-[#0E2038] dark:text-white block">
                                        Enable Meta Conversions API (Server-Side Tracking)
                                    </span>
                                    <span className="text-xs text-slate-500 dark:text-[#8EB0CF]">
                                        Sends purchase events directly from server to Meta's Graph API with customer data (hashed phone, email, IP, browser cookies). Bypasses ad-blockers and Safari/iOS tracking limits.
                                    </span>
                                </div>
                            </label>

                            {/* Access Token */}
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-[#BACDE3] mb-1.5">
                                    Conversions API Access Token
                                </label>
                                <div className="relative">
                                    <input
                                        type={showCapiToken ? 'text' : 'password'}
                                        value={data.meta_capi_token}
                                        onChange={(e) => setData('meta_capi_token', e.target.value)}
                                        placeholder="EAA..."
                                        className="block w-full pr-16 py-2.5 px-3.5 bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-[#1C3E63] rounded-xl text-[#0E2038] dark:text-white placeholder-slate-400 dark:placeholder-[#5E8CB6] text-xs sm:text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/30 focus:border-[#D4AF37]"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowCapiToken((prev) => !prev)}
                                        className="absolute inset-y-0 right-2 px-2.5 flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-[#0E2038] dark:text-[#8EB0CF] dark:hover:text-white cursor-pointer"
                                    >
                                        {showCapiToken ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                        <span>{showCapiToken ? 'Hide' : 'Show'}</span>
                                    </button>
                                </div>
                                <span className="text-[11px] text-slate-400 dark:text-[#5E8CB6] mt-1 block">
                                    Generate in Meta Events Manager &gt; Settings &gt; Conversions API &gt; "Generate access token".
                                </span>
                                {errors.meta_capi_token && (
                                    <p className="mt-1 text-xs text-rose-500">{errors.meta_capi_token}</p>
                                )}
                            </div>

                            {/* Test Code & Test Connection */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                                <FormInput
                                    id="meta_capi_test_code"
                                    label="Test Event Code (Optional)"
                                    value={data.meta_capi_test_code}
                                    onChange={(e) => setData('meta_capi_test_code', e.target.value)}
                                    placeholder="e.g. TEST12345"
                                    error={errors.meta_capi_test_code}
                                    helpText="From Meta Events Manager > Test Events tab. Leave blank for production."
                                />

                                <div className="pb-5">
                                    <button
                                        type="button"
                                        onClick={handleTestCapi}
                                        disabled={testingCapi}
                                        className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition cursor-pointer shadow-xs"
                                    >
                                        {testingCapi ? (
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                        ) : (
                                            <Zap className="w-4 h-4" />
                                        )}
                                        <span>{testingCapi ? 'Testing Connection...' : 'Test Meta CAPI Connection'}</span>
                                    </button>
                                </div>
                            </div>

                            {capiTestResult && (
                                <div className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                                    capiTestResult.ok
                                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400'
                                        : 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-400'
                                }`}>
                                    {capiTestResult.ok ? (
                                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                                    ) : (
                                        <AlertCircle className="w-4 h-4 shrink-0" />
                                    )}
                                    <span>{capiTestResult.message}</span>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* SECTION 3: TikTok Marketing */}
                {showTiktok && (
                    <div className="bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-[#1C3E63]/70 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
                        <div className="flex items-center gap-3 pb-3 border-b border-slate-100 dark:border-[#1C3E63]/60">
                            <div className="w-10 h-10 rounded-xl bg-slate-900 dark:bg-[#071324] border border-slate-700 flex items-center justify-center font-black text-white text-sm">
                                TT
                            </div>
                            <div>
                                <h3 className="text-base font-extrabold text-[#0E2038] dark:text-white">
                                    TikTok Marketing
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-[#8EB0CF]">
                                    Official TikTok Pixel for tracking TikTok Ads performance &amp; conversions
                                </p>
                            </div>
                        </div>

                        <FormInput
                            id="tiktok_pixel_id"
                            label="TikTok Pixel ID"
                            value={data.tiktok_pixel_id}
                            onChange={(e) => setData('tiktok_pixel_id', e.target.value)}
                            placeholder="e.g. CXXXXXXXXXXXXXXX"
                            error={errors.tiktok_pixel_id}
                            helpText="Found in TikTok Ads Manager > Assets > Events"
                        />
                    </div>
                )}

                {/* SECTION 4: Custom Tracking & Header/Body Scripts */}
                {showScripts && (
                    <div className="bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-[#1C3E63]/70 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
                        <div className="flex items-center gap-3 pb-3 border-b border-slate-100 dark:border-[#1C3E63]/60">
                            <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 flex items-center justify-center text-[#D4AF37]">
                                <Code2 className="w-5 h-5" />
                            </div>
                            <div>
                                <h3 className="text-base font-extrabold text-[#0E2038] dark:text-white">
                                    Custom Tracking &amp; Header/Body Scripts
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-[#8EB0CF]">
                                    Inject custom HTML or JavaScript snippets (Pinterest, Snapchat, Microsoft Clarity, Hotjar, etc.)
                                </p>
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-[#BACDE3] mb-1.5">
                                Custom Header Scripts (Injected inside &lt;head&gt;)
                            </label>
                            <textarea
                                rows={4}
                                value={data.custom_header_scripts}
                                onChange={(e) => setData('custom_header_scripts', e.target.value)}
                                placeholder="<!-- Custom <script> or <meta> tags here -->"
                                className="font-mono text-xs block w-full py-2.5 px-3.5 bg-slate-50 dark:bg-[#071324] border border-slate-200 dark:border-[#1C3E63] rounded-xl text-[#0E2038] dark:text-white placeholder-slate-400 dark:placeholder-[#5E8CB6] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/30 focus:border-[#D4AF37]"
                            />
                            <span className="text-[11px] text-slate-400 dark:text-[#5E8CB6] mt-1 block">
                                Injected into all storefront pages right before the closing &lt;/head&gt; tag.
                            </span>
                        </div>

                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-[#BACDE3] mb-1.5">
                                Custom Body Scripts (Injected right after &lt;body&gt;)
                            </label>
                            <textarea
                                rows={4}
                                value={data.custom_body_scripts}
                                onChange={(e) => setData('custom_body_scripts', e.target.value)}
                                placeholder="<!-- Custom <body> noscript or tracking tags here -->"
                                className="font-mono text-xs block w-full py-2.5 px-3.5 bg-slate-50 dark:bg-[#071324] border border-slate-200 dark:border-[#1C3E63] rounded-xl text-[#0E2038] dark:text-white placeholder-slate-400 dark:placeholder-[#5E8CB6] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/30 focus:border-[#D4AF37]"
                            />
                            <span className="text-[11px] text-slate-400 dark:text-[#5E8CB6] mt-1 block">
                                Injected right after the opening &lt;body&gt; tag on all storefront pages.
                            </span>
                        </div>

                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-[#BACDE3] mb-1.5">
                                Custom Footer Scripts (Injected before &lt;/body&gt;)
                            </label>
                            <textarea
                                rows={3}
                                value={data.custom_footer_scripts}
                                onChange={(e) => setData('custom_footer_scripts', e.target.value)}
                                placeholder="<!-- Live chat widgets or footer remarketing tags -->"
                                className="font-mono text-xs block w-full py-2.5 px-3.5 bg-slate-50 dark:bg-[#071324] border border-slate-200 dark:border-[#1C3E63] rounded-xl text-[#0E2038] dark:text-white placeholder-slate-400 dark:placeholder-[#5E8CB6] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/30 focus:border-[#D4AF37]"
                            />
                        </div>
                    </div>
                )}

                {/* Bottom Save Button */}
                <div className="flex items-center justify-start pt-2">
                    <Button
                        type="submit"
                        variant="primary"
                        size="lg"
                        icon={Save}
                        processing={processing}
                        className="shadow-md shadow-[#D4AF37]/20 font-bold"
                    >
                        Save Tracking Settings
                    </Button>
                </div>
            </form>
        </AdminLayout>
    );
}
