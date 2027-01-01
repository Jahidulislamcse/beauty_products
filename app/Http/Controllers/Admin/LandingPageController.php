<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\LandingPage;
use App\Models\Product;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class LandingPageController extends Controller
{
    public function index(): Response
    {
        $landingPages = LandingPage::query()
            ->with('product:id,name,slug,base_price,sale_price')
            ->orderByDesc('id')
            ->get();

        return Inertia::render('Admin/LandingPages/Index', [
            'landingPages' => $landingPages,
        ]);
    }

    public function create(): Response
    {
        $products = Product::query()
            ->active()
            ->with(['primaryImage', 'images'])
            ->orderBy('name')
            ->get(['id', 'name', 'sku', 'base_price', 'sale_price']);

        return Inertia::render('Admin/LandingPages/Form', [
            'landingPage' => null,
            'products' => $products,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $this->validatePayload($request);
        $validated['slug'] = $this->makeUniqueSlug($validated['slug'] ?: $validated['title']);

        if ($request->hasFile('hero_image')) {
            $path = $request->file('hero_image')->store('landing-pages', 'public');
            $validated['hero_image_path'] = Storage::disk('public')->url($path);
        }

        LandingPage::create($validated);

        return redirect()->route('admin.landing-pages.index')->with('success', 'Landing page created successfully.');
    }

    public function edit(LandingPage $landingPage): Response
    {
        $landingPage->load('product.primaryImage');

        $products = Product::query()
            ->active()
            ->with(['primaryImage', 'images'])
            ->orderBy('name')
            ->get(['id', 'name', 'sku', 'base_price', 'sale_price']);

        return Inertia::render('Admin/LandingPages/Form', [
            'landingPage' => $landingPage,
            'products' => $products,
        ]);
    }

    public function update(Request $request, LandingPage $landingPage): RedirectResponse
    {
        $validated = $this->validatePayload($request, $landingPage->id);
        $validated['slug'] = $this->makeUniqueSlug($validated['slug'] ?: $validated['title'], $landingPage->id);

        if ($request->hasFile('hero_image')) {
            if (!empty($landingPage->hero_image_path)) {
                $rel = Str::after($landingPage->hero_image_path, '/storage/');
                if (Storage::disk('public')->exists($rel)) {
                    Storage::disk('public')->delete($rel);
                }
            }
            $path = $request->file('hero_image')->store('landing-pages', 'public');
            $validated['hero_image_path'] = Storage::disk('public')->url($path);
        }

        $landingPage->update($validated);

        return redirect()->route('admin.landing-pages.index')->with('success', 'Landing page updated successfully.');
    }

    public function toggleActive(LandingPage $landingPage): RedirectResponse
    {
        $landingPage->update(['is_active' => !$landingPage->is_active]);

        return back()->with('success', 'Landing page status updated.');
    }

    public function destroy(LandingPage $landingPage): RedirectResponse
    {
        if (!empty($landingPage->hero_image_path)) {
            $rel = Str::after($landingPage->hero_image_path, '/storage/');
            if (Storage::disk('public')->exists($rel)) {
                Storage::disk('public')->delete($rel);
            }
        }

        $landingPage->delete();

        return redirect()->route('admin.landing-pages.index')->with('success', 'Landing page deleted.');
    }

    protected function validatePayload(Request $request, ?int $ignoreId = null): array
    {
        $validated = $request->validate([
            'product_id' => ['required', 'exists:products,id'],
            'title' => ['required', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:255'],
            'template' => ['nullable', 'string', 'in:classic,modern'],
            'accent_color' => ['nullable', 'string', 'max:20'],
            'hero_image' => ['nullable', 'image', 'mimes:jpeg,png,jpg,webp', 'max:4096'],
            'package_heading' => ['nullable', 'string', 'max:255'],
            'packages' => ['nullable', 'array'],
            'packages.*.label' => ['required', 'string', 'max:255'],
            'packages.*.quantity' => ['required', 'integer', 'min:1'],
            'packages.*.regular_price' => ['nullable', 'numeric', 'min:0'],
            'packages.*.price' => ['required', 'numeric', 'min:0'],
            'packages.*.badge' => ['nullable', 'string', 'max:80'],
            'packages.*.free_delivery' => ['nullable', 'boolean'],
            'why_heading' => ['nullable', 'string', 'max:255'],
            'why_points' => ['nullable', 'array'],
            'why_points.*.text' => ['nullable', 'string', 'max:255'],
            'how_to_use_heading' => ['nullable', 'string', 'max:255'],
            'how_to_use_steps' => ['nullable', 'array'],
            'how_to_use_steps.*.text' => ['nullable', 'string', 'max:500'],
            'reviews' => ['nullable', 'array'],
            'reviews.*.name' => ['nullable', 'string', 'max:100'],
            'reviews.*.rating' => ['nullable', 'integer', 'min:1', 'max:5'],
            'reviews.*.comment' => ['nullable', 'string', 'max:500'],
            'form_title' => ['nullable', 'string', 'max:255'],
            'form_subtitle' => ['nullable', 'string', 'max:255'],
            'cta_text' => ['nullable', 'string', 'max:100'],
            'is_active' => ['nullable', 'boolean'],
        ]);

        unset($validated['hero_image']);

        $validated['template'] = $validated['template'] ?: 'classic';
        $validated['accent_color'] = $validated['accent_color'] ?: '#ea580c';
        $validated['package_heading'] = $validated['package_heading'] ?: 'পণ্য বাছুন';
        $validated['form_title'] = $validated['form_title'] ?: 'নিচের ফর্মটি পূরণ করে অর্ডার করুন';
        $validated['form_subtitle'] = $validated['form_subtitle'] ?: 'পণ্য পেয়ে টাকা দিন - ক্যাশ অন ডেলিভারি';
        $validated['cta_text'] = $validated['cta_text'] ?: 'অর্ডার করুন';
        $validated['is_active'] = $request->boolean('is_active', true);

        $validated['packages'] = array_values(array_map(function ($pkg) {
            $regularPrice = isset($pkg['regular_price']) && $pkg['regular_price'] !== '' && $pkg['regular_price'] !== null
                ? round(max(0, (float) $pkg['regular_price']), 2)
                : null;

            return [
                'label' => trim((string) ($pkg['label'] ?? '')),
                'quantity' => max(1, (int) ($pkg['quantity'] ?? 1)),
                'regular_price' => $regularPrice,
                'price' => round(max(0, (float) ($pkg['price'] ?? 0)), 2),
                'badge' => trim((string) ($pkg['badge'] ?? '')),
                'free_delivery' => filter_var($pkg['free_delivery'] ?? false, FILTER_VALIDATE_BOOLEAN),
            ];
        }, $validated['packages'] ?? []));

        $validated['why_points'] = array_values(array_filter(array_map(
            fn ($p) => ['text' => trim((string) ($p['text'] ?? ''))],
            $validated['why_points'] ?? []
        ), fn ($p) => $p['text'] !== ''));

        $validated['how_to_use_steps'] = array_values(array_filter(array_map(
            fn ($s) => ['text' => trim((string) ($s['text'] ?? ''))],
            $validated['how_to_use_steps'] ?? []
        ), fn ($s) => $s['text'] !== ''));

        $validated['reviews'] = array_values(array_filter(array_map(function ($r) {
            return [
                'name' => trim((string) ($r['name'] ?? '')),
                'rating' => min(5, max(1, (int) ($r['rating'] ?? 5))),
                'comment' => trim((string) ($r['comment'] ?? '')),
            ];
        }, $validated['reviews'] ?? []), fn ($r) => $r['name'] !== '' && $r['comment'] !== ''));

        return $validated;
    }

    protected function makeUniqueSlug(string $source, ?int $ignoreId = null): string
    {
        $base = Str::slug($source) ?: 'offer-' . Str::lower(Str::random(6));
        $slug = $base;
        $counter = 1;

        while (
            LandingPage::query()
                ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
                ->where('slug', $slug)
                ->exists()
        ) {
            $slug = $base . '-' . $counter++;
        }

        return $slug;
    }
}
