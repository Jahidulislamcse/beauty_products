<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Order;
use App\Models\User;
use App\Services\Settings\SettingService;
use App\Services\Tracking\MetaConversionsService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class PixelTrackingSettingsTest extends TestCase
{
    use RefreshDatabase;

    private Admin $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = Admin::create([
            'name' => 'Store Admin',
            'email' => 'pixeladmin@orio.test',
            'password' => Hash::make('password123'),
            'role' => Admin::ROLE_SUPER_ADMIN,
            'is_active' => true,
        ]);
    }

    public function test_admin_can_view_pixel_and_marketing_tracking_page(): void
    {
        $response = $this->actingAs($this->admin, 'admin')
            ->get(route('admin.pixels.index'));

        $response->assertOk();
    }

    public function test_customer_cannot_access_pixel_tracking_page(): void
    {
        $customer = User::factory()->create(['role' => 'customer']);

        $response = $this->actingAs($customer, 'web')
            ->get(route('admin.pixels.index'));

        $response->assertForbidden();
    }

    public function test_admin_can_update_all_pixel_and_capi_settings_from_dedicated_page(): void
    {
        $response = $this->actingAs($this->admin, 'admin')
            ->post(route('admin.pixels.update'), [
                'google_analytics_id' => 'G-TEST123456',
                'ga4_api_secret' => 'sec_12345',
                'gtm_container_id' => 'GTM-ABC1234',
                'google_ads_id' => 'AW-123456789',
                'google_ads_conversion_label' => 'convLabel99',
                'meta_pixel_id' => '45654645645646',
                'facebook_domain_verification' => 'verify_code_xyz',
                'meta_capi_enabled' => true,
                'meta_capi_token' => 'EAAGmTestToken123',
                'meta_capi_test_code' => 'TEST12345',
                'tiktok_pixel_id' => 'CTTPIXEL999',
                'custom_header_scripts' => '<meta name="test-header" content="ok">',
                'custom_body_scripts' => '<!-- body tag -->',
                'custom_footer_scripts' => '<script>window.__testFooter=true;</script>',
            ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        /** @var SettingService $service */
        $service = app(SettingService::class);
        $settings = $service->getAllPublicCached();

        $this->assertTrue((bool) $settings['meta_pixel_enabled']);
        $this->assertSame('45654645645646', $settings['meta_pixel_id']);
        $this->assertSame('verify_code_xyz', $settings['facebook_domain_verification']);
        $this->assertTrue((bool) $settings['meta_capi_enabled']);
        $this->assertSame('EAAGmTestToken123', $settings['meta_capi_token']);
        $this->assertSame('TEST12345', $settings['meta_capi_test_code']);
        $this->assertSame('G-TEST123456', $settings['google_analytics_id']);
        $this->assertSame('sec_12345', $settings['ga4_api_secret']);
        $this->assertSame('GTM-ABC1234', $settings['gtm_container_id']);
        $this->assertSame('AW-123456789', $settings['google_ads_id']);
        $this->assertSame('convLabel99', $settings['google_ads_conversion_label']);
        $this->assertSame('CTTPIXEL999', $settings['tiktok_pixel_id']);
    }

    public function test_meta_pixel_id_requires_numeric_digits(): void
    {
        $response = $this->actingAs($this->admin, 'admin')
            ->post(route('admin.pixels.update'), [
                'meta_pixel_id' => 'not-a-valid-pixel-id!',
            ]);

        $response->assertSessionHasErrors('meta_pixel_id');
    }

    public function test_admin_can_test_meta_capi_connection(): void
    {
        Http::fake([
            'https://graph.facebook.com/v20.0/45654645645646/events' => Http::response([
                'events_received' => 1,
                'fbtrace_id' => 'trace_abc',
            ], 200),
        ]);

        $response = $this->actingAs($this->admin, 'admin')
            ->postJson(route('admin.pixels.test-capi'), [
                'meta_pixel_id' => '45654645645646',
                'meta_capi_token' => 'EAAGmTestToken123',
                'meta_capi_test_code' => 'TEST12345',
            ]);

        $response->assertOk()
            ->assertJson([
                'ok' => true,
            ]);

        Http::assertSent(function ($request) {
            return $request->url() === 'https://graph.facebook.com/v20.0/45654645645646/events'
                && ($request->data()['test_event_code'] ?? null) === 'TEST12345'
                && ($request->data()['data'][0]['event_name'] ?? null) === 'PageView';
        });
    }

    public function test_server_side_meta_capi_purchase_event_dispatches_hashed_customer_data(): void
    {
        Http::fake([
            'https://graph.facebook.com/v20.0/*' => Http::response(['events_received' => 1], 200),
        ]);

        /** @var SettingService $service */
        $service = app(SettingService::class);
        $service->setMany([
            'meta_pixel_enabled' => true,
            'meta_pixel_id' => '45654645645646',
            'meta_capi_enabled' => true,
            'meta_capi_token' => 'EAAGmTestToken123',
            'meta_capi_test_code' => 'TEST99',
            'currency_code' => 'BDT',
        ]);

        $order = Order::create([
            'order_number' => 'ORD-TEST-1001',
            'customer_name' => 'Rahim Ahmed',
            'customer_email' => 'rahim@example.com',
            'customer_phone' => '01711000001',
            'shipping_address' => 'Banani, Dhaka',
            'subtotal' => 2500,
            'shipping_charge' => 70,
            'total_amount' => 2570,
            'payment_method' => 'cod',
            'payment_status' => 'unpaid',
            'order_status' => 'pending',
        ]);

        app(MetaConversionsService::class)->sendPurchaseEvent($order);

        Http::assertSent(function ($request) {
            $data = $request->data();
            $event = $data['data'][0] ?? [];
            return $request->url() === 'https://graph.facebook.com/v20.0/45654645645646/events'
                && ($event['event_name'] ?? null) === 'Purchase'
                && ($event['event_id'] ?? null) === 'ORD-TEST-1001'
                && ($event['custom_data']['value'] ?? null) == 2570
                && ! empty($event['user_data']['em'][0])
                && ! empty($event['user_data']['ph'][0]);
        });
    }

    public function test_storefront_renders_all_configured_pixels_gtm_domain_verification_and_scripts(): void
    {
        /** @var SettingService $service */
        $service = app(SettingService::class);
        $service->setMany([
            'meta_pixel_enabled' => true,
            'meta_pixel_id' => '987654321098765',
            'facebook_domain_verification' => 'fbverify123',
            'google_analytics_id' => 'G-STORE999',
            'gtm_container_id' => 'GTM-TEST777',
            'google_ads_id' => 'AW-99887766',
            'tiktok_pixel_id' => 'CTIKTOK888',
            'custom_header_scripts' => '<meta name="custom-head" content="active">',
            'custom_body_scripts' => '<!-- custom-body-active -->',
            'custom_footer_scripts' => '<script>window.__customFooter=1;</script>',
        ]);

        $response = $this->get('/');

        $response->assertOk();
        $response->assertSee('<meta name="facebook-domain-verification" content="fbverify123" />', false);
        $response->assertSee('https://www.googletagmanager.com/gtm.js?id=', false);
        $response->assertSee('GTM-TEST777', false);
        $response->assertSee("fbq('init', '987654321098765');", false);
        $response->assertSee('https://www.googletagmanager.com/gtag/js?id=G-STORE999', false);
        $response->assertSee("gtag('config', 'AW-99887766');", false);
        $response->assertSee("ttq.load('CTIKTOK888');", false);
        $response->assertSee('<meta name="custom-head" content="active">', false);
        $response->assertSee('<!-- custom-body-active -->', false);
        $response->assertSee('<script>window.__customFooter=1;</script>', false);
    }

    public function test_admin_pages_do_not_inject_storefront_pixels(): void
    {
        /** @var SettingService $service */
        $service = app(SettingService::class);
        $service->setMany([
            'meta_pixel_enabled' => true,
            'meta_pixel_id' => '987654321098765',
            'google_analytics_id' => 'G-STORE999',
            'gtm_container_id' => 'GTM-TEST777',
        ]);

        $response = $this->get(route('admin.login'));

        $response->assertOk();
        $response->assertDontSee("fbq('init', '987654321098765');", false);
        $response->assertDontSee('https://www.googletagmanager.com/gtag/js?id=G-STORE999', false);
        $response->assertDontSee('https://www.googletagmanager.com/gtm.js?id=', false);
    }
}
