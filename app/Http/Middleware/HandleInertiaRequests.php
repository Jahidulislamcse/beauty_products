<?php

namespace App\Http\Middleware;

use App\Services\Admin\AdminNotificationService;
use App\Services\Catalog\CategoryService;
use App\Services\Settings\SettingService;
use Illuminate\Http\Request;
use Inertia\Middleware;
use Tighten\Ziggy\Ziggy;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        /** @var SettingService $settingService */
        $settingService = app(SettingService::class);
        $settings = $settingService->getAllPublicCached();

        $adminUser = $request->user('admin');
        $webUser = $request->user('web') ?? $request->user();
        $currentUser = $adminUser ?? $webUser;

        $customerUser = $webUser instanceof \App\Models\User ? $webUser : null;

        return [
            ...parent::share($request),
            'appName' => $settings['site_name'] ?? config('app.name', 'LadyShope'),
            'settings' => $settings,
            'navCategories' => fn () => app(CategoryService::class)->getStorefrontNavTree(),
            'auth' => [
                'user' => $currentUser ? [
                    'id' => $currentUser->id,
                    'name' => $currentUser->name,
                    'email' => $currentUser->email,
                    'phone' => $currentUser->phone ?? null,
                    'role' => $currentUser->role ?? 'customer',
                    'avatar' => $currentUser->avatar ?? null,
                    'is_active' => (bool) ($currentUser->is_active ?? true),
                    'is_admin' => $currentUser instanceof \App\Models\Admin || ($currentUser->hasAdminAccess() ?? false),
                    'permissions' => $currentUser instanceof \App\Models\Admin ? ($currentUser->permissions ?? []) : [],
                ] : null,
                'admin' => $adminUser ? [
                    'id' => $adminUser->id,
                    'name' => $adminUser->name,
                    'email' => $adminUser->email,
                    'phone' => $adminUser->phone ?? null,
                    'role' => $adminUser->role ?? 'admin',
                    'avatar' => $adminUser->avatar ?? null,
                    'is_active' => (bool) ($adminUser->is_active ?? true),
                    'permissions' => $adminUser->permissions ?? [],
                ] : null,
            ],
            'cart' => function () use ($request, $customerUser) {
                /** @var \App\Services\Storefront\CartService $cartService */
                $cartService = app(\App\Services\Storefront\CartService::class);
                $sessionId = $request->header('X-Cart-Session')
                    ?: ($request->cookie('cart_session') ?: $request->session()->getId());
                $cart = $cartService->getOrCreateCart($customerUser, $sessionId);
                return $cartService->formatCartPayload($cart);
            },
            'wishlistCount' => function () use ($request, $customerUser) {
                /** @var \App\Services\Storefront\WishlistService $wishlistService */
                $wishlistService = app(\App\Services\Storefront\WishlistService::class);
                $sessionId = $wishlistService->resolveSessionId($request);
                return $wishlistService->getWishlistCount($customerUser, $sessionId);
            },
            'wishlistProductIds' => function () use ($request, $customerUser) {
                /** @var \App\Services\Storefront\WishlistService $wishlistService */
                $wishlistService = app(\App\Services\Storefront\WishlistService::class);
                $sessionId = $wishlistService->resolveSessionId($request);
                return $wishlistService->getWishlistProductIds($customerUser, $sessionId);
            },
            'ziggy' => fn () => [
                ...(new Ziggy)->toArray(),
                'location' => $request->url(),
                'url' => $request->getSchemeAndHttpHost(),
                'port' => ($request->getPort() !== 80 && $request->getPort() !== 443 && !app()->environment('production')) ? $request->getPort() : null,
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'warning' => fn () => $request->session()->get('warning'),
                'info' => fn () => $request->session()->get('info'),
            ],
            'adminNotifications' => function () use ($adminUser, $currentUser) {
                $user = $adminUser ?? $currentUser;
                if (!$user || !in_array($user->role, ['super_admin', 'admin', 'manager', 'inventory_staff'], true)) {
                    return null;
                }
                return app(AdminNotificationService::class)->getHeaderAlerts();
            },
            'offerPopup' => function () use ($settings) {
                if (empty($settings['popup_enabled']) || !filter_var($settings['popup_enabled'], FILTER_VALIDATE_BOOLEAN)) {
                    return null;
                }

                $productId = $settings['popup_product_id'] ?? null;
                $product = null;

                if ($productId) {
                    $product = \App\Models\Product::query()
                        ->active()
                        ->with(['primaryImage', 'images', 'category:id,name,slug', 'brand:id,name,slug'])
                        ->find($productId);
                }

                if (!$product) {
                    $product = \App\Models\Product::query()
                        ->active()
                        ->whereNotNull('sale_price')
                        ->where('sale_price', '>', 0)
                        ->with(['primaryImage', 'images', 'category:id,name,slug', 'brand:id,name,slug'])
                        ->orderBy('id', 'desc')
                        ->first();
                }

                if (!$product) {
                    $product = \App\Models\Product::query()
                        ->active()
                        ->with(['primaryImage', 'images', 'category:id,name,slug', 'brand:id,name,slug'])
                        ->orderBy('id', 'desc')
                        ->first();
                }

                if (!$product) {
                    return null;
                }

                $rawImg = $product->primaryImage?->image_path ?: ($product->images->first()?->image_path ?? null);
                $imageUrl = \App\Support\UrlSanitizer::sanitize($rawImg);

                $basePrice = (float) ($product->base_price ?? 0);
                $salePrice = $product->sale_price !== null ? (float) $product->sale_price : null;
                $discountPercentage = ($salePrice !== null && $salePrice > 0 && $salePrice < $basePrice && $basePrice > 0)
                    ? (int) round((($basePrice - $salePrice) / $basePrice) * 100)
                    : 0;

                return [
                    'enabled' => true,
                    'title' => $settings['popup_title'] ?: 'EXCLUSIVE SPECIAL OFFER',
                    'subtitle' => $settings['popup_subtitle'] ?: 'Unlock a limited-time luxury discount on our handcrafted signature piece!',
                    'badge_text' => $settings['popup_badge_text'] ?: 'FLASH DEAL',
                    'coupon_code' => $settings['popup_coupon_code'] ?: '',
                    'button_text' => $settings['popup_button_text'] ?: 'Claim Offer Now',
                    'delay_seconds' => (int) ($settings['popup_delay_seconds'] ?? 3),
                    'show_once' => (bool) ($settings['popup_show_once_per_session'] ?? true),
                    'product' => [
                        'id' => $product->id,
                        'name' => $product->name,
                        'slug' => $product->slug,
                        'sku' => $product->sku,
                        'base_price' => $basePrice,
                        'sale_price' => $salePrice,
                        'discount_percentage' => $discountPercentage,
                        'category_name' => $product->category?->name,
                        'brand_name' => $product->brand?->name,
                        'image_url' => $imageUrl,
                        'url' => route('products.show', $product->slug, false),
                    ],
                ];
            },
        ];
    }
}
