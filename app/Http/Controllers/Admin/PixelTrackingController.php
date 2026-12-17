<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\Settings\SettingService;
use App\Services\Tracking\MetaConversionsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PixelTrackingController extends Controller
{
    /**
     * Display the dedicated Pixel & Marketing Tracking dashboard.
     */
    public function index(SettingService $settingService): Response
    {
        $settings = $settingService->getAllPublicCached();

        return Inertia::render('Admin/Pixels/Index', [
            'tracking' => [
                'google_analytics_id' => (string) ($settings['google_analytics_id'] ?? ''),
                'ga4_api_secret' => (string) ($settings['ga4_api_secret'] ?? ''),
                'gtm_container_id' => (string) ($settings['gtm_container_id'] ?? ''),
                'google_ads_id' => (string) ($settings['google_ads_id'] ?? ''),
                'google_ads_conversion_label' => (string) ($settings['google_ads_conversion_label'] ?? ''),
                'meta_pixel_enabled' => filter_var($settings['meta_pixel_enabled'] ?? false, FILTER_VALIDATE_BOOLEAN),
                'meta_pixel_id' => (string) ($settings['meta_pixel_id'] ?? ''),
                'facebook_domain_verification' => (string) ($settings['facebook_domain_verification'] ?? ''),
                'meta_capi_enabled' => filter_var($settings['meta_capi_enabled'] ?? false, FILTER_VALIDATE_BOOLEAN),
                'meta_capi_token' => (string) ($settings['meta_capi_token'] ?? ''),
                'meta_capi_test_code' => (string) ($settings['meta_capi_test_code'] ?? ''),
                'tiktok_pixel_id' => (string) ($settings['tiktok_pixel_id'] ?? ''),
                'custom_header_scripts' => (string) ($settings['custom_header_scripts'] ?? ''),
                'custom_body_scripts' => (string) ($settings['custom_body_scripts'] ?? ''),
                'custom_footer_scripts' => (string) ($settings['custom_footer_scripts'] ?? ''),
            ],
        ]);
    }

    /**
     * Save all Pixel & Marketing Tracking configuration.
     */
    public function update(Request $request, SettingService $settingService): RedirectResponse
    {
        $validated = $request->validate([
            'google_analytics_id' => ['nullable', 'string', 'max:50', 'regex:/^[A-Za-z0-9\-]*$/'],
            'ga4_api_secret' => ['nullable', 'string', 'max:255'],
            'gtm_container_id' => ['nullable', 'string', 'max:50', 'regex:/^[A-Za-z0-9\-]*$/'],
            'google_ads_id' => ['nullable', 'string', 'max:50', 'regex:/^[A-Za-z0-9\-]*$/'],
            'google_ads_conversion_label' => ['nullable', 'string', 'max:100'],
            'meta_pixel_id' => ['nullable', 'string', 'max:50', 'regex:/^[0-9]*$/'],
            'facebook_domain_verification' => ['nullable', 'string', 'max:255'],
            'meta_capi_enabled' => ['nullable', 'boolean'],
            'meta_capi_token' => ['nullable', 'string', 'max:1000'],
            'meta_capi_test_code' => ['nullable', 'string', 'max:50'],
            'tiktok_pixel_id' => ['nullable', 'string', 'max:100', 'regex:/^[A-Za-z0-9_\-]*$/'],
            'custom_header_scripts' => ['nullable', 'string', 'max:10000'],
            'custom_body_scripts' => ['nullable', 'string', 'max:10000'],
            'custom_footer_scripts' => ['nullable', 'string', 'max:10000'],
        ], [
            'meta_pixel_id.regex' => 'Meta Pixel / Dataset ID must contain only numbers.',
            'google_analytics_id.regex' => 'GA4 Measurement ID may only contain letters, numbers, and hyphens.',
            'gtm_container_id.regex' => 'GTM Container ID may only contain letters, numbers, and hyphens.',
            'google_ads_id.regex' => 'Google Ads Tag ID may only contain letters, numbers, and hyphens.',
        ]);

        $metaPixelId = trim((string) ($validated['meta_pixel_id'] ?? ''));

        $payload = [
            'google_analytics_id' => trim((string) ($validated['google_analytics_id'] ?? '')),
            'ga4_api_secret' => trim((string) ($validated['ga4_api_secret'] ?? '')),
            'gtm_container_id' => trim((string) ($validated['gtm_container_id'] ?? '')),
            'google_ads_id' => trim((string) ($validated['google_ads_id'] ?? '')),
            'google_ads_conversion_label' => trim((string) ($validated['google_ads_conversion_label'] ?? '')),
            'meta_pixel_id' => $metaPixelId,
            'meta_pixel_enabled' => $metaPixelId !== '',
            'facebook_domain_verification' => trim((string) ($validated['facebook_domain_verification'] ?? '')),
            'meta_capi_enabled' => $request->boolean('meta_capi_enabled'),
            'meta_capi_token' => trim((string) ($validated['meta_capi_token'] ?? '')),
            'meta_capi_test_code' => trim((string) ($validated['meta_capi_test_code'] ?? '')),
            'tiktok_pixel_id' => trim((string) ($validated['tiktok_pixel_id'] ?? '')),
            'custom_header_scripts' => (string) ($validated['custom_header_scripts'] ?? ''),
            'custom_body_scripts' => (string) ($validated['custom_body_scripts'] ?? ''),
            'custom_footer_scripts' => (string) ($validated['custom_footer_scripts'] ?? ''),
        ];

        $settingService->setMany($payload);

        return redirect()->back()->with('success', 'Pixel & Marketing Tracking settings saved and synchronized.');
    }

    /**
     * Test Meta Conversions API (CAPI) connection with Meta Graph API.
     */
    public function testCapi(Request $request, MetaConversionsService $metaConversionsService): JsonResponse
    {
        $request->validate([
            'meta_pixel_id' => ['required', 'string', 'regex:/^[0-9]+$/'],
            'meta_capi_token' => ['required', 'string'],
            'meta_capi_test_code' => ['nullable', 'string', 'max:50'],
        ]);

        $result = $metaConversionsService->sendTestEvent(
            (string) $request->input('meta_pixel_id'),
            (string) $request->input('meta_capi_token'),
            $request->input('meta_capi_test_code'),
            $request
        );

        return response()->json($result, $result['ok'] ? 200 : 422);
    }
}
