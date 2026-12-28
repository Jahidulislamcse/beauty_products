<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateSettingsRequest;
use App\Models\Product;
use App\Services\Settings\SettingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\File;
use Inertia\Inertia;
use Inertia\Response;

class SettingsController extends Controller
{
    /**
     * Display the settings management panel.
     */
    public function index(SettingService $settingService): Response
    {
        $settings = $settingService->getAllPublicCached();

        $products = Product::query()
            ->active()
            ->with(['primaryImage', 'images'])
            ->orderBy('name')
            ->get(['id', 'name', 'sku', 'slug', 'base_price', 'sale_price'])
            ->map(function (Product $p) {
                return [
                    'id' => $p->id,
                    'name' => $p->name,
                    'sku' => $p->sku,
                    'slug' => $p->slug,
                    'base_price' => (float) $p->base_price,
                    'sale_price' => $p->sale_price !== null ? (float) $p->sale_price : null,
                    'image_url' => $p->primary_image_url ?: '/storefront/img/category/1.jpg',
                ];
            });

        $system = [
            'phpVersion' => PHP_VERSION,
            'laravelVersion' => app()->version(),
            'cacheDriver' => config('cache.default'),
            'storageLinked' => File::exists(public_path('storage')),
            'serverTime' => now()->format('Y-m-d H:i:s T'),
            'timezone' => config('app.timezone'),
        ];

        return Inertia::render('Admin/Settings/Index', [
            'settings' => $settings,
            'products' => $products,
            'system' => $system,
        ]);
    }

    /**
     * Update the platform settings.
     */
    public function update(UpdateSettingsRequest $request, SettingService $settingService): RedirectResponse
    {
        $validated = $request->validated();

        // 1. Handle Brand Logo Upload & Removal
        if ($request->hasFile('site_logo')) {
            $settingService->uploadSettingFile($request->file('site_logo'), 'site_logo', 'general');
        } elseif ($request->boolean('remove_site_logo')) {
            $settingService->deleteSettingFile('site_logo');
        }

        // 2. Handle White/Light Logo Upload & Removal
        if ($request->hasFile('site_logo_white')) {
            $settingService->uploadSettingFile($request->file('site_logo_white'), 'site_logo_white', 'general');
        } elseif ($request->boolean('remove_site_logo_white')) {
            $settingService->deleteSettingFile('site_logo_white');
        }

        // 3. Handle Favicon Upload & Removal
        if ($request->hasFile('site_favicon')) {
            $settingService->uploadSettingFile($request->file('site_favicon'), 'site_favicon', 'general');
        } elseif ($request->boolean('remove_site_favicon')) {
            $settingService->deleteSettingFile('site_favicon');
        }

        // 4. Handle Brand Story Image Upload & Removal
        if ($request->hasFile('brand_story_image')) {
            $settingService->uploadSettingFile($request->file('brand_story_image'), 'brand_story_image', 'pages');
        } elseif ($request->boolean('remove_brand_story_image')) {
            $settingService->deleteSettingFile('brand_story_image');
        }

        // Exclude file inputs and removal booleans from direct batch assignment
        $cleanSettings = collect($validated)->except([
            'site_logo',
            'site_logo_white',
            'site_favicon',
            'brand_story_image',
            'remove_site_logo',
            'remove_site_logo_white',
            'remove_site_favicon',
            'remove_brand_story_image',
        ])->toArray();

        // 4. Batch update remaining text/number/boolean settings
        $settingService->setMany($cleanSettings);

        return redirect()->back()->with('success', 'Dynamic platform settings updated and cache synchronized successfully!');
    }

    /**
     * Purge and refresh the public settings cache.
     */
    public function clearCache(SettingService $settingService): RedirectResponse
    {
        $settingService->clearCache();

        return redirect()->back()->with('success', 'Public settings cache successfully purged and refreshed!');
    }
}
