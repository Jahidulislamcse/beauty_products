<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Services\Settings\SettingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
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

    public function test_admin_can_update_pixel_and_analytics_settings(): void
    {
        $response = $this->actingAs($this->admin, 'admin')
            ->post(route('admin.settings.update'), [
                'meta_pixel_enabled' => true,
                'meta_pixel_id' => '123456789012345',
                'google_analytics_id' => 'G-TEST123456',
                'tiktok_pixel_id' => 'TTPIXEL999',
                'custom_header_scripts' => '<meta name="test-header" content="ok">',
                'custom_footer_scripts' => '<script>window.__testFooter=true;</script>',
            ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        /** @var SettingService $service */
        $service = app(SettingService::class);
        $settings = $service->getAllPublicCached();

        $this->assertTrue((bool) $settings['meta_pixel_enabled']);
        $this->assertSame('123456789012345', $settings['meta_pixel_id']);
        $this->assertSame('G-TEST123456', $settings['google_analytics_id']);
        $this->assertSame('TTPIXEL999', $settings['tiktok_pixel_id']);
    }

    public function test_meta_pixel_id_requires_numeric_digits(): void
    {
        $response = $this->actingAs($this->admin, 'admin')
            ->post(route('admin.settings.update'), [
                'meta_pixel_enabled' => true,
                'meta_pixel_id' => 'not-a-valid-pixel-id!',
            ]);

        $response->assertSessionHasErrors('meta_pixel_id');
    }

    public function test_storefront_renders_configured_pixels_and_scripts(): void
    {
        /** @var SettingService $service */
        $service = app(SettingService::class);
        $service->setMany([
            'meta_pixel_enabled' => true,
            'meta_pixel_id' => '987654321098765',
            'google_analytics_id' => 'G-STORE999',
            'tiktok_pixel_id' => 'CTIKTOK888',
            'custom_header_scripts' => '<meta name="custom-head" content="active">',
            'custom_footer_scripts' => '<script>window.__customFooter=1;</script>',
        ]);

        $response = $this->get('/');

        $response->assertOk();
        $response->assertSee("fbq('init', '987654321098765');", false);
        $response->assertSee('https://www.googletagmanager.com/gtag/js?id=G-STORE999', false);
        $response->assertSee("ttq.load('CTIKTOK888');", false);
        $response->assertSee('<meta name="custom-head" content="active">', false);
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
        ]);

        $response = $this->get(route('admin.login'));

        $response->assertOk();
        $response->assertDontSee("fbq('init', '987654321098765');", false);
        $response->assertDontSee('https://www.googletagmanager.com/gtag/js?id=G-STORE999', false);
    }
}
