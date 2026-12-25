<?php

use App\Http\Controllers\Admin\AbandonedCheckoutController as AdminAbandonedCheckoutController;
use App\Http\Controllers\Admin\Auth\AdminAuthController;
use App\Http\Controllers\Admin\BannerController;
use App\Http\Controllers\Admin\BlocklistController;
use App\Http\Controllers\Admin\BrandController;
use App\Http\Controllers\Admin\CategoryController;
use App\Http\Controllers\Admin\CouponController;
use App\Http\Controllers\Admin\CourierController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\FraudCheckController;
use App\Http\Controllers\Admin\HomepageBentoController;
use App\Http\Controllers\Admin\InventoryController;
use App\Http\Controllers\Admin\LandingPageController as AdminLandingPageController;
use App\Http\Controllers\Admin\NotificationController;
use App\Http\Controllers\Admin\OrderController;
use App\Http\Controllers\Admin\PixelTrackingController;
use App\Http\Controllers\Admin\ProductController;
use App\Http\Controllers\Admin\PurchaseOrderController;
use App\Http\Controllers\Admin\SettingsController;
use App\Http\Controllers\Admin\StaffController;
use App\Http\Controllers\Admin\SupplierController;
use App\Http\Controllers\Auth\AuthController;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

use App\Http\Controllers\Storefront\AbandonedCheckoutController as StorefrontAbandonedCheckoutController;
use App\Http\Controllers\Storefront\CartController;
use App\Http\Controllers\Storefront\CheckoutController;
use App\Http\Controllers\Storefront\HomeController;
use App\Http\Controllers\Storefront\LandingPageController as StorefrontLandingPageController;
use App\Http\Controllers\Storefront\OrderTrackingController;
use App\Http\Controllers\Storefront\PageController;
use App\Http\Controllers\Storefront\ProductDetailController;
use App\Http\Controllers\Storefront\ShopController;
use App\Http\Controllers\Storefront\WishlistController;
use App\Http\Controllers\StorageFileController;

/*
|--------------------------------------------------------------------------
| Storage Static File Fallback Delivery (Guarantees 200 OK across Shared Hosting & Symlinks)
|--------------------------------------------------------------------------
*/
Route::get('/storage/{path}', [StorageFileController::class, 'show'])
    ->where('path', '.*')
    ->name('storage.local');

/*
|--------------------------------------------------------------------------
| Storefront Public Routes
|--------------------------------------------------------------------------
*/
Route::get('/', [HomeController::class, 'index'])->name('home');
Route::get('/lp/{slug}', [StorefrontLandingPageController::class, 'show'])->name('landing.show');
Route::post('/lp/{slug}/order', [StorefrontLandingPageController::class, 'checkout'])->middleware('throttle:10,1')->name('landing.order');
Route::post('/abandoned-checkout/capture', [StorefrontAbandonedCheckoutController::class, 'capture'])->middleware('throttle:30,1')->name('abandoned-checkout.capture');
Route::get('/shop', [ShopController::class, 'index'])->name('shop.index');
Route::get('/products/{slug}', [ProductDetailController::class, 'show'])->name('products.show');
Route::get('/api/search', [ShopController::class, 'search'])->name('shop.search');

// Phase 14: Cart Engine & Mini-Cart Drawer
Route::get('/cart', [CartController::class, 'index'])->name('cart.index');
Route::post('/cart/items', [CartController::class, 'store'])->name('cart.items.store');
Route::post('/cart/items/store', [CartController::class, 'store']);
Route::patch('/cart/items/{cartItem}', [CartController::class, 'update'])->whereNumber('cartItem')->name('cart.items.update');
Route::delete('/cart/items/{cartItem}', [CartController::class, 'destroy'])->whereNumber('cartItem')->name('cart.items.destroy');
Route::delete('/cart', [CartController::class, 'clear'])->name('cart.clear');

// Phase 15: Discount Coupon Engine
Route::post('/cart/coupon', [CartController::class, 'applyCoupon'])->name('cart.coupon.apply');
Route::delete('/cart/coupon', [CartController::class, 'removeCoupon'])->name('cart.coupon.remove');

// Phase 21: Customer Wishlist, Smart Bundles & AI Style
Route::get('/wishlist', [WishlistController::class, 'index'])->name('wishlist.index');
Route::post('/wishlist/toggle', [WishlistController::class, 'toggle'])->name('wishlist.toggle');
Route::delete('/wishlist/{productId}', [WishlistController::class, 'destroy'])->whereNumber('productId')->name('wishlist.destroy');
Route::post('/bundles/add-to-cart', [WishlistController::class, 'addBundleToCart'])->name('bundles.add-to-cart');
Route::post('/stock-notifications', [WishlistController::class, 'notifyStock'])->name('stock-notifications.store');

// Phase 16: Single-Page Checkout & Payment Method Selector
Route::get('/checkout', [CheckoutController::class, 'index'])->name('checkout.index');
Route::post('/checkout', [CheckoutController::class, 'store'])->middleware('throttle:10,1')->name('checkout.store');
Route::get('/order-success/{orderNumber}', [CheckoutController::class, 'success'])->name('checkout.success');

// Customer Order Tracing & Status Tracking
Route::get('/track-order', [OrderTrackingController::class, 'index'])->name('orders.track');
Route::post('/track-order', [OrderTrackingController::class, 'track'])->name('orders.track.post');
Route::get('/orders/{orderNumber}/track', [OrderTrackingController::class, 'show'])->name('orders.track.show');

// Public Dynamic Pages & Quick Links
Route::get('/about-us', [PageController::class, 'about'])->name('pages.about');
Route::get('/about', fn() => redirect()->route('pages.about'));

Route::get('/store-locator', [PageController::class, 'storeLocator'])->name('pages.store_locator');

Route::get('/blogs', [PageController::class, 'blogs'])->name('pages.blogs');
Route::get('/blog', fn() => redirect()->route('pages.blogs'));

Route::get('/terms-of-service', [PageController::class, 'terms'])->name('pages.terms');
Route::get('/terms', fn() => redirect()->route('pages.terms'));

Route::get('/privacy-policy', [PageController::class, 'privacy'])->name('pages.privacy');
Route::get('/privacy', fn() => redirect()->route('pages.privacy'));

Route::get('/refund-policy', [PageController::class, 'refund'])->name('pages.refund');
Route::get('/refund', fn() => redirect()->route('pages.refund'));

/*
|--------------------------------------------------------------------------
| Authentication Routes (Guest Only)
|--------------------------------------------------------------------------
*/
Route::middleware('guest')->group(function () {
    Route::get('/login', [AuthController::class, 'showLoginForm'])->name('login');
    Route::post('/login', [AuthController::class, 'login'])->name('login.store');
    Route::get('/register', [AuthController::class, 'showRegisterForm'])->name('register');
    Route::post('/register', [AuthController::class, 'register'])->name('register.store');

    // Google OAuth Routes
    Route::get('/auth/google/redirect', [AuthController::class, 'redirectToGoogle'])->name('auth.google');
    Route::get('/auth/google/callback', [AuthController::class, 'handleGoogleCallback'])->name('auth.google.callback');
    Route::get('/auth/google/callbac', [AuthController::class, 'handleGoogleCallback']);
});

/*
|--------------------------------------------------------------------------
| Authenticated & Session Termination Routes
|--------------------------------------------------------------------------
*/
Route::post('/logout', [AuthController::class, 'logout'])->name('logout');

/*
|--------------------------------------------------------------------------
| Admin Authentication & Backoffice Protected Routes (Separate Admin Login URL)
|--------------------------------------------------------------------------
*/
Route::prefix('admin')->name('admin.')->group(function () {
    Route::middleware('guest:admin')->group(function () {
        Route::get('/login', [AdminAuthController::class, 'showLoginForm'])->name('login');
        Route::post('/login', [AdminAuthController::class, 'login'])->name('login.store');
        Route::post('/login/store', [AdminAuthController::class, 'login']);
    });

    Route::middleware(['auth:admin,web', 'admin'])->group(function () {
        Route::post('/logout', [AdminAuthController::class, 'logout'])->name('logout');
        Route::get('/notifications/poll', [NotificationController::class, 'poll'])->name('notifications.poll');
        Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');
        Route::get('/analytics', fn () => redirect()->route('admin.dashboard'))->name('analytics.index');

        // Phase 4: Category Hierarchy & Taxonomy
        Route::get('/categories', [CategoryController::class, 'index'])->name('categories.index');
        Route::get('/categories/index', fn () => redirect()->route('admin.categories.index'));
        Route::post('/categories', [CategoryController::class, 'store'])->name('categories.store');
        Route::post('/categories/store', [CategoryController::class, 'store']);
        Route::delete('/categories/destroy', [CategoryController::class, 'destroy']);
        Route::match(['post', 'put'], '/categories/update', fn () => redirect()->route('admin.categories.index'));
        Route::put('/categories/{category}', [CategoryController::class, 'update'])->name('categories.update');
        Route::delete('/categories/{category}', [CategoryController::class, 'destroy'])->name('categories.destroy');
        Route::patch('/categories/{category}/toggle-active', [CategoryController::class, 'toggleActive'])->name('categories.toggle-active');
        Route::patch('/categories/{category}/toggle-featured', [CategoryController::class, 'toggleFeatured'])->name('categories.toggle-featured');

        // Phase 6: Brand Catalog Management
        Route::get('/brands', [BrandController::class, 'index'])->name('brands.index');
        Route::get('/brands/index', fn () => redirect()->route('admin.brands.index'));
        Route::post('/brands', [BrandController::class, 'store'])->name('brands.store');
        Route::post('/brands/store', [BrandController::class, 'store']);
        Route::delete('/brands/destroy', [BrandController::class, 'destroy']);
        Route::put('/brands/{brand}', [BrandController::class, 'update'])->name('brands.update');
        Route::delete('/brands/{brand}', [BrandController::class, 'destroy'])->name('brands.destroy');
        Route::patch('/brands/{brand}/toggle-active', [BrandController::class, 'toggleActive'])->name('brands.toggle-active');
        Route::patch('/brands/{brand}/toggle-featured', [BrandController::class, 'toggleFeatured'])->name('brands.toggle-featured');
        Route::patch('/brands/toggle-active', fn () => redirect()->route('admin.brands.index'));
        Route::patch('/brands/toggle-featured', fn () => redirect()->route('admin.brands.index'));
        Route::match(['post', 'put'], '/brands/update', fn () => redirect()->route('admin.brands.index'));

        // Phase 6: Product & Inventory Management
        Route::get('/products', [ProductController::class, 'index'])->name('products.index');
        Route::get('/products/index', fn () => redirect()->route('admin.products.index'));
        Route::get('/products/create', [ProductController::class, 'create'])->name('products.create');
        Route::post('/products', [ProductController::class, 'store'])->name('products.store');
        Route::post('/products/store', [ProductController::class, 'store']);
        Route::post('/products/set-offer', [ProductController::class, 'setOffer'])->name('products.set-offer.standalone');
        Route::delete('/products/destroy', [ProductController::class, 'destroy']);
        Route::get('/products/{product}/edit', [ProductController::class, 'edit'])->name('products.edit');
        Route::get('/products/edit/{product}', [ProductController::class, 'edit']);
        Route::get('/products/edit', fn () => redirect()->route('admin.products.index'));
        Route::put('/products/{product}', [ProductController::class, 'update'])->name('products.update');
        Route::delete('/products/{product}', [ProductController::class, 'destroy'])->name('products.destroy');
        Route::patch('/products/{product}/toggle-active', [ProductController::class, 'toggleActive'])->name('products.toggle-active');
        Route::patch('/products/{product}/toggle-featured', [ProductController::class, 'toggleFeatured'])->name('products.toggle-featured');
        Route::patch('/products/{product}/update-stock', [ProductController::class, 'updateStock'])->name('products.update-stock');
        Route::post('/products/{product}/set-offer', [ProductController::class, 'setOffer'])->name('products.set-offer');
        Route::patch('/products/toggle-active', fn () => redirect()->route('admin.products.index'));
        Route::patch('/products/toggle-featured', fn () => redirect()->route('admin.products.index'));
        Route::patch('/products/update-stock', fn () => redirect()->route('admin.products.index'));
        Route::match(['post', 'put'], '/products/update', fn () => redirect()->route('admin.products.index'));
        Route::get('/variants', fn () => redirect()->route('admin.products.index'))->name('variants.index');

        // Phase 8: Supplier Directory & Payable Balance Ledger
        Route::get('/suppliers', [SupplierController::class, 'index'])->name('suppliers.index');
        Route::get('/suppliers/index', fn () => redirect()->route('admin.suppliers.index'));
        Route::post('/suppliers', [SupplierController::class, 'store'])->name('suppliers.store');
        Route::post('/suppliers/store', [SupplierController::class, 'store']);
        Route::get('/suppliers/{supplier}', [SupplierController::class, 'show'])->name('suppliers.show');
        Route::put('/suppliers/{supplier}', [SupplierController::class, 'update'])->name('suppliers.update');
        Route::delete('/suppliers/{supplier}', [SupplierController::class, 'destroy'])->name('suppliers.destroy');
        Route::patch('/suppliers/{supplier}/toggle-active', [SupplierController::class, 'toggleActive'])->name('suppliers.toggle-active');
        Route::post('/suppliers/{supplier}/payments', [SupplierController::class, 'recordPayment'])->name('suppliers.record-payment');

        // Phase 9: Stock-In Purchase Orders & Inventory Hydration
        Route::get('/purchases', fn () => redirect()->route('admin.purchase-orders.index'));
        Route::get('/purchase-orders', [PurchaseOrderController::class, 'index'])->name('purchase-orders.index');
        Route::get('/purchase-orders/create', [PurchaseOrderController::class, 'create'])->name('purchase-orders.create');
        Route::post('/purchase-orders', [PurchaseOrderController::class, 'store'])->name('purchase-orders.store');
        Route::get('/purchase-orders/{purchaseOrder}', [PurchaseOrderController::class, 'show'])->name('purchase-orders.show');
        Route::get('/purchase-orders/{purchaseOrder}/edit', [PurchaseOrderController::class, 'edit'])->name('purchase-orders.edit');
        Route::put('/purchase-orders/{purchaseOrder}', [PurchaseOrderController::class, 'update'])->name('purchase-orders.update');
        Route::delete('/purchase-orders/{purchaseOrder}', [PurchaseOrderController::class, 'destroy'])->name('purchase-orders.destroy');
        Route::patch('/purchase-orders/{purchaseOrder}/order', [PurchaseOrderController::class, 'markOrdered'])->name('purchase-orders.order');
        Route::post('/purchase-orders/{purchaseOrder}/receive', [PurchaseOrderController::class, 'receive'])->name('purchase-orders.receive');
        Route::post('/purchase-orders/{purchaseOrder}/cancel', [PurchaseOrderController::class, 'cancel'])->name('purchase-orders.cancel');

        // Phase 10: Inventory Ledger & Adjustments
        Route::get('/inventory', [InventoryController::class, 'index'])->name('inventory.index');
        Route::post('/inventory/adjust', [InventoryController::class, 'adjust'])->name('inventory.adjust');
        Route::post('/inventory/damage', [InventoryController::class, 'logDamage'])->name('inventory.damage');
        Route::patch('/inventory/products/{product}/threshold', [InventoryController::class, 'updateThreshold'])->name('inventory.threshold');

        // Phase 14: Orders & Fulfillment Management
        Route::get('/orders', [OrderController::class, 'index'])->name('orders.index');
        Route::post('/fraud-check', [FraudCheckController::class, 'check'])->name('fraud-check.check');

        // Blocklist (IP, Phone, Device)
        Route::get('/blocklist', [BlocklistController::class, 'index'])->name('blocklist.index');
        Route::post('/blocklist', [BlocklistController::class, 'store'])->name('blocklist.store');
        Route::post('/blocklist/quick', [BlocklistController::class, 'quickBlock'])->name('blocklist.quick');
        Route::patch('/blocklist/{blockedEntity}/toggle', [BlocklistController::class, 'toggle'])->name('blocklist.toggle');
        Route::delete('/blocklist/{blockedEntity}', [BlocklistController::class, 'destroy'])->name('blocklist.destroy');
        Route::get('/abandoned-checkouts', [AdminAbandonedCheckoutController::class, 'index'])->name('abandoned-checkouts.index');
        Route::patch('/abandoned-checkouts/{abandonedCheckout}/note', [AdminAbandonedCheckoutController::class, 'updateNote'])->name('abandoned-checkouts.note');
        Route::post('/abandoned-checkouts/{abandonedCheckout}/create-order', [AdminAbandonedCheckoutController::class, 'createOrder'])->name('abandoned-checkouts.create-order');
        Route::patch('/abandoned-checkouts/{abandonedCheckout}/recover', [AdminAbandonedCheckoutController::class, 'markRecovered'])->name('abandoned-checkouts.recover');
        Route::delete('/abandoned-checkouts/{abandonedCheckout}', [AdminAbandonedCheckoutController::class, 'destroy'])->name('abandoned-checkouts.destroy');
        Route::delete('/abandoned-checkouts-clear-recovered', [AdminAbandonedCheckoutController::class, 'clearRecovered'])->name('abandoned-checkouts.clear-recovered');
        Route::delete('/abandoned-checkouts-clear-all', [AdminAbandonedCheckoutController::class, 'clearAll'])->name('abandoned-checkouts.clear-all');
        Route::get('/orders/{order}', [OrderController::class, 'show'])->name('orders.show');
        Route::patch('/orders/{order}/status', [OrderController::class, 'updateStatus'])->name('orders.status');
        Route::patch('/orders/{order}/payment', [OrderController::class, 'updatePayment'])->name('orders.payment');
        Route::post('/orders/{order}/courier-dispatch', [OrderController::class, 'dispatchCourier'])->name('orders.courier-dispatch');
        Route::post('/orders/{order}/courier-sync', [OrderController::class, 'syncCourierStatus'])->name('orders.courier-sync');
        Route::get('/orders/{order}/invoice', [OrderController::class, 'invoice'])->name('orders.invoice');
        Route::get('/invoices', fn () => redirect()->route('admin.orders.index'))->name('invoices.index');

        // Phase 15: Promotional Coupons Management
        Route::get('/coupons', [CouponController::class, 'index'])->name('coupons.index');
        Route::post('/coupons', [CouponController::class, 'store'])->name('coupons.store');
        Route::put('/coupons/{coupon}', [CouponController::class, 'update'])->name('coupons.update');
        Route::delete('/coupons/{coupon}', [CouponController::class, 'destroy'])->name('coupons.destroy');
        Route::patch('/coupons/{coupon}/toggle-active', [CouponController::class, 'toggleActive'])->name('coupons.toggle-active');

        // Dynamic Banners & Sliders CMS
        Route::get('/banners', [BannerController::class, 'index'])->name('banners.index');
        Route::get('/banners/index', fn () => redirect()->route('admin.banners.index'));
        Route::post('/banners', [BannerController::class, 'store'])->name('banners.store');
        Route::post('/banners/store', [BannerController::class, 'store']);
        Route::delete('/banners/destroy', [BannerController::class, 'destroy']);
        Route::match(['put', 'post'], '/banners/{banner}', [BannerController::class, 'update'])->name('banners.update');
        Route::delete('/banners/{banner}', [BannerController::class, 'destroy'])->name('banners.destroy');
        Route::patch('/banners/{banner}/toggle-active', [BannerController::class, 'toggleActive'])->name('banners.toggle-active');

        // Homepage Bento Mosaic Manager
        Route::get('/homepage-bento', [HomepageBentoController::class, 'index'])->name('homepage-bento.index');
        Route::post('/homepage-bento/{slot}', [HomepageBentoController::class, 'update'])->name('homepage-bento.update');
        Route::patch('/homepage-bento/{slot}/toggle-active', [HomepageBentoController::class, 'toggleActive'])->name('homepage-bento.toggle-active');

        // Single-Product Direct Checkout Landing Pages (/lp/{slug})
        Route::get('/landing-pages', [AdminLandingPageController::class, 'index'])->name('landing-pages.index');
        Route::get('/landing-pages/create', [AdminLandingPageController::class, 'create'])->name('landing-pages.create');
        Route::post('/landing-pages', [AdminLandingPageController::class, 'store'])->name('landing-pages.store');
        Route::get('/landing-pages/{landingPage}/edit', [AdminLandingPageController::class, 'edit'])->name('landing-pages.edit');
        Route::post('/landing-pages/{landingPage}', [AdminLandingPageController::class, 'update'])->name('landing-pages.update');
        Route::patch('/landing-pages/{landingPage}/toggle-active', [AdminLandingPageController::class, 'toggleActive'])->name('landing-pages.toggle-active');
        Route::delete('/landing-pages/{landingPage}', [AdminLandingPageController::class, 'destroy'])->name('landing-pages.destroy');

        // Dynamic System Settings & CMS Identity
        Route::get('/settings', [SettingsController::class, 'index'])->name('settings.index');
        Route::post('/settings', [SettingsController::class, 'update'])->name('settings.update');
        Route::post('/settings/clear-cache', [SettingsController::class, 'clearCache'])->name('settings.clear-cache');

        // Pixel & Marketing Tracking Suite (GA4, GTM, Google Ads, Meta Pixel & CAPI, TikTok)
        Route::get('/pixels', [PixelTrackingController::class, 'index'])->name('pixels.index');
        Route::post('/pixels', [PixelTrackingController::class, 'update'])->name('pixels.update');
        Route::post('/pixels/update', [PixelTrackingController::class, 'update']);
        Route::post('/pixels/test-capi', [PixelTrackingController::class, 'testCapi'])->name('pixels.test-capi');

        // Automatic Courier Integration (Steadfast & Pathao)
        Route::get('/courier', [CourierController::class, 'index'])->name('courier.index');
        Route::post('/courier', [CourierController::class, 'update'])->name('courier.update');
        Route::post('/courier/update', [CourierController::class, 'update']);
        Route::post('/courier/test-steadfast', [CourierController::class, 'testSteadfast'])->name('courier.test-steadfast');
        Route::post('/courier/test-pathao', [CourierController::class, 'testPathao'])->name('courier.test-pathao');

        // Staff & Role-Based Access Control (Super Admin Exclusive)
        Route::middleware('role:super_admin')->group(function () {
            Route::get('/staff', [StaffController::class, 'index'])->name('staff.index');
            Route::post('/staff', [StaffController::class, 'store'])->name('staff.store');
            Route::put('/staff/{admin}', [StaffController::class, 'update'])->name('staff.update');
            Route::patch('/staff/{admin}/toggle-active', [StaffController::class, 'toggleActive'])->name('staff.toggle-active');
            Route::delete('/staff/{admin}', [StaffController::class, 'destroy'])->name('staff.destroy');
        });
    });
});
