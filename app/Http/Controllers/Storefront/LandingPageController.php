<?php

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Models\InventoryMovement;
use App\Models\LandingPage;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\OrderStatusHistory;
use App\Rules\BangladeshPhoneRule;
use App\Services\Settings\SettingService;
use App\Services\Storefront\OrderCooldownService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class LandingPageController extends Controller
{
    public function show(
        Request $request,
        string $slug,
        OrderCooldownService $cooldownService,
        SettingService $settingService
    ): Response {
        $cooldownService->getOrCreateDeviceToken($request);

        $landingPage = LandingPage::query()
            ->where('slug', $slug)
            ->where('is_active', true)
            ->with(['product.primaryImage', 'product.images'])
            ->firstOrFail();

        $shippingConfig = [
            'inside_charge' => (float) $settingService->get('shipping_charge_inside', 70.00),
            'outside_charge' => (float) $settingService->get('shipping_charge_outside', 130.00),
        ];

        return Inertia::render('Storefront/LandingPage', [
            'landingPage' => $landingPage,
            'shippingConfig' => $shippingConfig,
            'settings' => $settingService->getSettings(),
        ]);
    }

    public function checkout(
        Request $request,
        string $slug,
        OrderCooldownService $cooldownService,
        SettingService $settingService
    ): RedirectResponse {
        $landingPage = LandingPage::query()
            ->where('slug', $slug)
            ->where('is_active', true)
            ->with('product.primaryImage')
            ->firstOrFail();

        $validated = $request->validate([
            'customer_name' => ['required', 'string', 'min:2', 'max:100'],
            'customer_phone' => ['required', 'string', new BangladeshPhoneRule(banglaMessage: true)],
            'shipping_address' => ['required', 'string', 'min:5', 'max:1000'],
            'delivery_zone' => ['nullable', 'string', 'in:inside_dhaka,outside_dhaka'],
            'package_index' => ['required', 'integer', 'min:0'],
        ], [
            'customer_name.required' => 'অনুগ্রহ করে আপনার পুরো নাম লিখুন।',
            'customer_phone.required' => 'অনুগ্রহ করে একটি সঠিক মোবাইল নম্বর দিন।',
            'shipping_address.required' => 'অনুগ্রহ করে সম্পূর্ণ ডেলিভারি ঠিকানা লিখুন।',
        ]);

        // Enforce 3-day order cooldown across phone, IP, address, user, and device
        $cooldownService->ensureEligible($request, $validated, $request->user());
        $trackingPayload = $cooldownService->buildOrderTrackingPayload($request, $validated);

        $product = $landingPage->product;
        $packages = $landingPage->packages ?? [];
        $pkgIdx = (int) $validated['package_index'];

        if (!empty($packages) && isset($packages[$pkgIdx])) {
            $selectedPkg = $packages[$pkgIdx];
            $qty = max(1, (int) ($selectedPkg['quantity'] ?? 1));
            $subtotal = round(max(0, (float) ($selectedPkg['price'] ?? 0)), 2);
            $isFreeDelivery = (bool) ($selectedPkg['free_delivery'] ?? false);
            $packageLabel = (string) ($selectedPkg['label'] ?? $product->name);
        } else {
            $qty = 1;
            $subtotal = (float) ($product->sale_price ?: $product->base_price);
            $isFreeDelivery = false;
            $packageLabel = $product->name;
        }

        if ((int) $product->stock_quantity < $qty) {
            throw ValidationException::withMessages([
                'stock' => ["দুঃখিত! পর্যাপ্ত স্টক নেই (উপলব্ধ: {$product->stock_quantity})।"],
            ]);
        }

        $deliveryZone = $validated['delivery_zone'] ?? 'inside_dhaka';
        $shippingCharge = $isFreeDelivery
            ? 0.00
            : (float) ($deliveryZone === 'inside_dhaka'
                ? $settingService->get('shipping_charge_inside', 70.00)
                : $settingService->get('shipping_charge_outside', 130.00));

        $totalAmount = round($subtotal + $shippingCharge, 2);

        $order = DB::transaction(function () use (
            $landingPage,
            $product,
            $validated,
            $trackingPayload,
            $qty,
            $subtotal,
            $shippingCharge,
            $totalAmount,
            $deliveryZone,
            $packageLabel,
            $request,
            $settingService
        ) {
            $orderNumber = 'ORD-' . now()->format('Ymd') . '-' . strtoupper(Str::random(5));
            while (Order::where('order_number', $orderNumber)->exists()) {
                $orderNumber = 'ORD-' . now()->format('Ymd') . '-' . strtoupper(Str::random(5));
            }

            $order = Order::create([
                'order_number' => $orderNumber,
                'user_id' => $request->user()?->id,
                'customer_name' => trim($validated['customer_name']),
                'customer_email' => null,
                'customer_phone' => trim($validated['customer_phone']),
                'shipping_address' => trim($validated['shipping_address']),
                'city' => $deliveryZone === 'inside_dhaka' ? 'Dhaka' : 'Outside Dhaka',
                'zone' => $deliveryZone === 'inside_dhaka' ? 'Dhaka City' : 'Outside Dhaka',
                'payment_method' => Order::METHOD_COD,
                'payment_status' => Order::PAYMENT_UNPAID,
                'order_status' => Order::STATUS_PENDING,
                'subtotal' => $subtotal,
                'shipping_charge' => $shippingCharge,
                'discount_amount' => 0.00,
                'total_amount' => $totalAmount,
                'currency' => (string) $settingService->get('default_currency_code', 'BDT'),
                'customer_notes' => "Landing Page: {$landingPage->title} ({$packageLabel})",
                'ip_address' => $trackingPayload['ip_address'] ?? null,
                'normalized_phone' => $trackingPayload['normalized_phone'] ?? null,
                'address_hash' => $trackingPayload['address_hash'] ?? null,
                'device_token' => $trackingPayload['device_token'] ?? null,
                'user_agent' => $trackingPayload['user_agent'] ?? null,
            ]);

            OrderItem::create([
                'order_id' => $order->id,
                'product_id' => $product->id,
                'product_variant_id' => null,
                'product_name' => $packageLabel,
                'product_sku' => $product->sku,
                'variant_attributes' => null,
                'unit_price' => round($subtotal / $qty, 2),
                'quantity' => $qty,
                'line_total' => $subtotal,
                'image_path' => $landingPage->hero_image_url ?: $product->primary_image_url,
            ]);

            $prevStock = (int) $product->stock_quantity;
            $newStock = max(0, $prevStock - $qty);
            $product->update(['stock_quantity' => $newStock]);

            $unitCost = (float) ($product->cost_price ?? 0.00);
            InventoryMovement::create([
                'product_id' => $product->id,
                'product_variant_id' => null,
                'type' => InventoryMovement::TYPE_ORDER_OUT,
                'quantity' => -$qty,
                'quantity_before' => $prevStock,
                'quantity_after' => $newStock,
                'unit_cost' => $unitCost,
                'total_cost' => round($qty * $unitCost, 2),
                'reason' => "Landing Page Order ({$order->order_number})",
                'reference_type' => 'order',
                'reference_id' => $order->id,
                'notes' => "Landing Page Order #{$order->order_number}",
            ]);

            OrderStatusHistory::create([
                'order_id' => $order->id,
                'from_status' => null,
                'to_status' => Order::STATUS_PENDING,
                'action' => 'order_created',
                'comment' => "Placed via Landing Page (/lp/{$landingPage->slug}).",
            ]);

            return $order;
        });

        AbandonedCheckoutController::markRecovered($request, $order);

        try {
            app(\App\Services\Tracking\MetaConversionsService::class)->sendPurchaseEvent($order, $request);
        } catch (\Throwable $e) {
            report($e);
        }

        return redirect()->route('checkout.success', $order->order_number);
    }
}
