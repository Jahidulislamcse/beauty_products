<?php

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Models\AbandonedCheckout;
use App\Models\Order;
use App\Services\Cart\CartService;
use App\Services\Settings\SettingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AbandonedCheckoutController extends Controller
{
    public function capture(
        Request $request,
        CartService $cartService,
        SettingService $settingService
    ): JsonResponse {
        $data = $request->validate([
            'source' => ['nullable', 'string', 'in:checkout,landing_page'],
            'landing_page_id' => ['nullable', 'integer'],
            'customer_name' => ['nullable', 'string', 'max:255'],
            'customer_phone' => ['nullable', 'string', 'max:40'],
            'shipping_address' => ['nullable', 'string', 'max:1000'],
            'delivery_zone' => ['nullable', 'string', 'in:inside_dhaka,outside_dhaka'],
            'items' => ['nullable', 'array'],
            'subtotal' => ['nullable', 'numeric', 'min:0'],
            'shipping_charge' => ['nullable', 'numeric', 'min:0'],
            'total_amount' => ['nullable', 'numeric', 'min:0'],
        ]);

        $name = trim((string) ($data['customer_name'] ?? ''));
        $phone = trim((string) ($data['customer_phone'] ?? ''));
        $address = trim((string) ($data['shipping_address'] ?? ''));

        // Only capture once the visitor enters at least a phone number or name
        if ($phone === '' && $name === '') {
            return response()->json(['captured' => false]);
        }

        $source = $data['source'] ?? 'checkout';
        $items = $data['items'] ?? [];
        $subtotal = (float) ($data['subtotal'] ?? 0);
        $shippingCharge = (float) ($data['shipping_charge'] ?? 0);
        $totalAmount = (float) ($data['total_amount'] ?? 0);

        if ($source === 'checkout' && empty($items)) {
            $cart = $cartService->getCartForRequest($request);
            $items = $cart->items->map(fn ($item) => [
                'product_id' => $item->product_id,
                'product_variant_id' => $item->product_variant_id,
                'product_name' => $item->product?->name ?? 'Product',
                'product_sku' => $item->variant?->sku ?? $item->product?->sku ?? '',
                'unit_price' => (float) $item->unit_price,
                'quantity' => (int) $item->quantity,
                'line_total' => (float) $item->line_total,
                'image_path' => $item->product?->primary_image_url,
            ])->values()->all();

            if (empty($items)) {
                return response()->json(['captured' => false]);
            }

            $subtotal = (float) $cart->subtotal;
            $insideCharge = (float) $settingService->get('shipping_charge_inside', 70);
            $outsideCharge = (float) $settingService->get('shipping_charge_outside', 130);
            $freeThreshold = (float) $settingService->get('free_shipping_threshold', 2000);
            $zone = $data['delivery_zone'] ?? 'inside_dhaka';
            $shippingCharge = $subtotal >= $freeThreshold
                ? 0.0
                : ($zone === 'inside_dhaka' ? $insideCharge : $outsideCharge);
            $totalAmount = max(0, ($subtotal - (float) ($cart->discount_amount ?? 0)) + $shippingCharge);
        }

        if (empty($items)) {
            return response()->json(['captured' => false]);
        }

        $sessionId = $request->session()->getId();

        $existing = AbandonedCheckout::query()
            ->where('session_id', $sessionId)
            ->where('source', $source)
            ->where('status', AbandonedCheckout::STATUS_ABANDONED)
            ->when(($data['landing_page_id'] ?? null), fn ($q, $lpId) => $q->where('landing_page_id', $lpId))
            ->first();

        $payload = [
            'session_id' => $sessionId,
            'source' => $source,
            'landing_page_id' => $data['landing_page_id'] ?? null,
            'customer_name' => $name !== '' ? $name : ($existing?->customer_name),
            'customer_phone' => $phone !== '' ? $phone : ($existing?->customer_phone),
            'shipping_address' => $address !== '' ? $address : ($existing?->shipping_address),
            'delivery_zone' => $data['delivery_zone'] ?? 'inside_dhaka',
            'cart_items' => $items,
            'subtotal' => round($subtotal, 2),
            'shipping_charge' => round($shippingCharge, 2),
            'total_amount' => round($totalAmount, 2),
            'status' => AbandonedCheckout::STATUS_ABANDONED,
            'ip_address' => $request->ip(),
            'last_active_at' => now(),
        ];

        if ($existing) {
            $existing->update($payload);
        } else {
            AbandonedCheckout::create($payload);
        }

        return response()->json(['captured' => true]);
    }

    public static function markRecovered(Request $request, Order $order): void
    {
        $sessionId = $request->session()->getId();
        $phone = trim((string) ($order->customer_phone ?? ''));

        AbandonedCheckout::query()
            ->where('status', AbandonedCheckout::STATUS_ABANDONED)
            ->where(function ($q) use ($sessionId, $phone) {
                $q->where('session_id', $sessionId);
                if ($phone !== '') {
                    $q->orWhere('customer_phone', $phone);
                }
            })
            ->update([
                'status' => AbandonedCheckout::STATUS_RECOVERED,
                'recovered_order_id' => $order->id,
                'recovered_at' => now(),
            ]);
    }
}
