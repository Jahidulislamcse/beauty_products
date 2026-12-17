<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" class="h-full">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">

    <title inertia>{{ config('app.name', 'ORIO STYLE') }}</title>

    <!-- Fonts -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">

    @if(request()->is('admin*') || request()->is('login') || request()->is('register'))
        <!-- Theme Initialization Script for Admin & Auth -->
        <script>
            (function() {
                try {
                    const savedTheme = localStorage.getItem('theme') || 'dark';
                    if (savedTheme === 'light') {
                        document.documentElement.classList.remove('dark');
                        document.documentElement.classList.add('light');
                    } else {
                        document.documentElement.classList.add('dark');
                        document.documentElement.classList.remove('light');
                    }
                } catch (e) {}
            })();
        </script>
        <!-- Isolated Admin Tailwind CSS -->
        @routes
        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.jsx'])
    @else
        <!-- Isolated Storefront CSS Files -->
        <link href="{{ asset('storefront/css/vendor/materialdesignicons.min.css') }}" rel="stylesheet">
        <link href="{{ asset('storefront/css/vendor/remixicon.css') }}" rel="stylesheet">
        <link href="{{ asset('storefront/css/vendor/bootstrap.min.css') }}" rel="stylesheet">
        <link href="{{ asset('storefront/css/vendor/animate.min.css') }}" rel="stylesheet">
        <link href="{{ asset('storefront/css/vendor/owl.carousel.min.css') }}" rel="stylesheet">
        <link href="{{ asset('storefront/css/vendor/slick.min.css') }}" rel="stylesheet">
        <link href="{{ asset('storefront/css/vendor/swiper-bundle.min.css') }}" rel="stylesheet">
        <link href="{{ asset('storefront/css/vendor/nouislider.css') }}" rel="stylesheet">
        <link id="mainCss" href="{{ asset('storefront/css/style.css') }}?v={{ file_exists(public_path('storefront/css/style.css')) ? filemtime(public_path('storefront/css/style.css')) : time() }}" rel="stylesheet">
        <link href="{{ asset('storefront/css/custom-modern.css') }}?v={{ file_exists(public_path('storefront/css/custom-modern.css')) ? filemtime(public_path('storefront/css/custom-modern.css')) : time() }}" rel="stylesheet">
        @routes
        @viteReactRefresh
        @vite(['resources/js/app.jsx'])
    @endif

    @inertiaHead

    @unless(request()->is('admin*'))
        @php
            try {
                $trackingSettings = app(\App\Services\Settings\SettingService::class)->getAllPublicCached();
            } catch (\Throwable $e) {
                $trackingSettings = [];
            }
            $metaPixelEnabled = filter_var($trackingSettings['meta_pixel_enabled'] ?? false, FILTER_VALIDATE_BOOLEAN);
            $metaPixelId = preg_replace('/[^0-9]/', '', (string) ($trackingSettings['meta_pixel_id'] ?? ''));
            $gaId = preg_replace('/[^A-Za-z0-9\-]/', '', (string) ($trackingSettings['google_analytics_id'] ?? ''));
            $tiktokPixelId = preg_replace('/[^A-Za-z0-9_\-]/', '', (string) ($trackingSettings['tiktok_pixel_id'] ?? ''));
            $customHeaderScripts = (string) ($trackingSettings['custom_header_scripts'] ?? '');
            $customFooterScripts = (string) ($trackingSettings['custom_footer_scripts'] ?? '');
        @endphp

        @if($metaPixelEnabled && $metaPixelId !== '')
            <!-- Meta Pixel Code -->
            <script>
                !function(f,b,e,v,n,t,s)
                {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
                n.callMethod.apply(n,arguments):n.queue.push(arguments)};
                if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
                n.queue=[];t=b.createElement(e);t.async=!0;
                t.src=v;s=b.getElementsByTagName(e)[0];
                s.parentNode.insertBefore(t,s)}(window, document,'script',
                'https://connect.facebook.net/en_US/fbevents.js');
                fbq('init', '{{ $metaPixelId }}');
                fbq('track', 'PageView');
            </script>
            <noscript>
                <img height="1" width="1" style="display:none"
                     src="https://www.facebook.com/tr?id={{ $metaPixelId }}&ev=PageView&noscript=1" />
            </noscript>
            <!-- End Meta Pixel Code -->
        @endif

        @if($gaId !== '')
            <!-- Google tag (gtag.js) -->
            <script async src="https://www.googletagmanager.com/gtag/js?id={{ $gaId }}"></script>
            <script>
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '{{ $gaId }}');
            </script>
            <!-- End Google tag -->
        @endif

        @if($tiktokPixelId !== '')
            <!-- TikTok Pixel Code -->
            <script>
                !function (w, d, t) {
                    w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie","holdConsent","revokeConsent","grantConsent"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e},ttq.load=function(e,n){var r="https://analytics.tiktok.com/i18n/pixel/events.js",o=n&&n.partner;ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=r,ttq._i[e]._t=ttq._t||{},ttq._i[e]._t[e]=+new Date,ttq._i[e]._o=ttq._o||{},ttq._i[e]._o[e]=n||{};n=document.createElement("script");n.type="text/javascript",n.async=!0,n.src=r+"?sdkid="+e+"&lib="+t;e=document.getElementsByTagName("script")[0];e.parentNode.insertBefore(n,e)};
                    ttq.load('{{ $tiktokPixelId }}');
                    ttq.page();
                }(window, document, 'ttq');
            </script>
            <!-- End TikTok Pixel Code -->
        @endif

        @if($customHeaderScripts !== '')
            {!! $customHeaderScripts !!}
        @endif
    @endunless
</head>
<body class="{{ (request()->is('admin*') || request()->is('login') || request()->is('register')) ? 'h-full font-sans antialiased bg-[#F4F7FB] text-slate-800 dark:bg-[#071324] dark:text-slate-100 selection:bg-[#D4AF37] selection:text-[#071324] transition-colors duration-200' : 'sb-default' }}">
    @inertia

    @unless(request()->is('admin*'))
        @if(!empty($customFooterScripts))
            {!! $customFooterScripts !!}
        @endif
    @endunless
</body>
</html>
