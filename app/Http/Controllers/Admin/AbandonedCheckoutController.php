<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AbandonedCheckout;
use App\Models\InventoryMovement;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\OrderStatusHistory;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Services\Orders\OrderCooldownService;
use App\Services\Settings\SettingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class AbandonedCheckoutController extends Controller
{
    public function index(Request $request, SettingService $settingService): Response
    {
        $tab = $request->get('tab', 'abandoned');
        if (!in_array($tab, ['abandoned', 'recovered', 'all'], true)) {
            $tab = 'abandoned';
        }

        $query = AbandonedCheckout::query()
            ->with('recoveredOrder:id,order_number')
            ->orderByDesc('last_active_at')
            ->orderByDesc('id');

        if ($tab === 'abandoned') {
            $query->where('status', AbandonedCheckout::STATUS_ABANDONED);
        } elseif ($tab === 'recovered') {
            $query->where('status', AbandonedCheckout::STATUS_RECOVERED);
        }

        $records = $query->paginate(25)->withQueryString();

        $abandonedCount = AbandonedCheckout::where('status', AbandonedCheckout::STATUS_ABANDONED)->count();
        $recoveredCount = AbandonedCheckout::where('status', AbandonedCheckout::STATUS_RECOVERED)->count();
        $lostValue = (float) AbandonedCheckout::where('status', AbandonedCheckout::STATUS_ABANDONED)->sum('total_amount');
        $recoveredValue = (float) AbandonedCheckout::where('status', AbandonedCheckout::STATUS_RECOVERED)->sum('total_amount');

        return Inertia::render('Admin/AbandonedCheckouts/Index', [
            'records' => $records,
            'activeTab' => $tab,
            'stats' => [
                'abandoned_count' => $abandonedCount,
                'recovered_count' => $recoveredCount,
                'all_count' => $abandonedCount + $recoveredCount,
                'lost_value' => $lostValue,
                'recovered_value' => $recoveredValue,
            ],
            'currencySymbol' => (string) $settingService->get('currency_symbol', '৳'),
        ]);
    }

    public function updateNote(Request $request, AbandonedCheckout $abandonedCheckout): RedirectResponse
    {
        $validated = $request->validate([
            'admin_note' => ['nullable', 'string', 'max:1000'],
        ]);

        $abandonedCheckout->update([
            'admin_note' => $validated['admin_note'] ?? '',
        ]);

        return back()->with('success', 'Note saved.');
    }

    public function createOrder(
        AbandonedCheckout $abandonedCheckout,
        SettingService $settingService,
        OrderCooldownService $cooldownService
    ): RedirectResponse {
        if ($abandonedCheckout->status === AbandonedCheckout::STATUS_RECOVERED && $abandonedCheckout->recovered_order_id) {
            return back()->with('error', 'Order has already been created for this checkout.');
        }

        $items = is_array($abandonedCheckout->cart_items) ? $abandonedCheckout->cart_items : [];
        if (empty($items)) {
            return back()->with('error', 'Cannot create order: no cart items recorded.');
        }

        $order = DB::transaction(function () use ($abandonedCheckout, $items, $settingService, $cooldownService) {
            $prefix = (string) $settingService->get('order_prefix', 'ORD-');
            $orderNumber = $prefix . strtoupper(Str::random(8));
            while (Order::where('order_number', $orderNumber)->exists()) {
                $orderNumber = $prefix . strtoupper(Str::random(8));
            }

            $normalizedPhone = $cooldownService->normalizePhone((string) ($abandonedCheckout->customer_phone ?? ''));

            $order = Order::create([
                'order_number' => $orderNumber,
                'user_id' => null,
                'customer_name' => $abandonedCheckout->customer_name ?: 'Walk-in / Phone Customer',
                'customer_phone' => $abandonedCheckout->customer_phone ?: 'N/A',
                'customer_email' => null,
                'delivery_zone' => $abandonedCheckout->delivery_zone ?: 'inside_dhaka',
                'shipping_address' => $abandonedCheckout->shipping_address ?: 'Confirmed via Phone/WhatsApp',
                'city' => $abandonedCheckout->delivery_zone === 'outside_dhaka' ? 'Outside Dhaka' : 'Dhaka',
                'payment_method' => 'cod',
                'payment_status' => 'pending',
                'order_status' => Order::STATUS_PENDING,
                'subtotal' => (float) $abandonedCheckout->subtotal,
                'shipping_charge' => (float) $abandonedCheckout->shipping_charge,
                'discount_amount' => 0.00,
                'total_amount' => (float) $abandonedCheckout->total_amount,
                'currency' => (string) $settingService->get('default_currency_code', 'BDT'),
                'customer_notes' => 'Recovered from Abandoned Checkout #' . $abandonedCheckout->id,
                'ip_address' => $abandonedCheckout->ip_address,
                'normalized_phone' => $normalizedPhone ?: null,
            ]);

            foreach ($items as $item) {
                $qty = max(1, (int) ($item['quantity'] ?? 1));
                $unitPrice = (float) ($item['unit_price'] ?? 0);
                $lineTotal = (float) ($item['line_total'] ?? ($unitPrice * $qty));
                $productId = $item['product_id'] ?? null;
                $variantId = $item['product_variant_id'] ?? null;

                OrderItem::create([
                    'order_id' => $order->id,
                    'product_id' => $productId,
                    'product_variant_id' => $variantId,
                    'product_name' => $item['product_name'] ?? 'Product',
                    'product_sku' => $item['product_sku'] ?? '',
                    'unit_price' => $unitPrice,
                    'quantity' => $qty,
                    'line_total' => $lineTotal,
                    'image_path' => $item['image_path'] ?? null,
                ]);

                if ($variantId && ($variant = ProductVariant::lockForUpdate()->find($variantId))) {
                    $prevStock = (int) $variant->stock_quantity;
                    $newStock = max(0, $prevStock - $qty);
                    $variant->update(['stock_quantity' => $newStock]);

                    InventoryMovement::create([
                        'product_id' => $productId,
                        'product_variant_id' => $variant->id,
                        'type' => InventoryMovement::TYPE_ORDER_OUT,
                        'quantity' => -$qty,
                        'quantity_before' => $prevStock,
                        'quantity_after' => $newStock,
                        'unit_cost' => (float) ($variant->cost_price ?? 0),
                        'total_cost' => round($qty * (float) ($variant->cost_price ?? 0), 2),
                        'reason' => "Recovered Abandoned Checkout ({$order->order_number})",
                        'reference_type' => 'order',
                        'reference_id' => $order->id,
                    ]);
                } elseif ($productId && ($product = Product::lockForUpdate()->find($productId))) {
                    $prevStock = (int) $product->stock_quantity;
                    $newStock = max(0, $prevStock - $qty);
                    $product->update(['stock_quantity' => $newStock]);

                    InventoryMovement::create([
                        'product_id' => $product->id,
                        'product_variant_id' => null,
                        'type' => InventoryMovement::TYPE_ORDER_OUT,
                        'quantity' => -$qty,
                        'quantity_before' => $prevStock,
                        'quantity_after' => $newStock,
                        'unit_cost' => (float) ($product->cost_price ?? 0),
                        'total_cost' => round($qty * (float) ($product->cost_price ?? 0), 2),
                        'reason' => "Recovered Abandoned Checkout ({$order->order_number})",
                        'reference_type' => 'order',
                        'reference_id' => $order->id,
                    ]);
                }
            }

            OrderStatusHistory::create([
                'order_id' => $order->id,
                'from_status' => null,
                'to_status' => Order::STATUS_PENDING,
                'action' => 'order_created',
                'comment' => 'Created by Admin from Abandoned Checkout #' . $abandonedCheckout->id,
            ]);

            $abandonedCheckout->update([
                'status' => AbandonedCheckout::STATUS_RECOVERED,
                'recovered_order_id' => $order->id,
                'recovered_at' => now(),
            ]);

            return $order;
        });

        return back()->with('success', "Order #{$order->order_number} created and marked as Recovered.");
    }

    public function markRecovered(AbandonedCheckout $abandonedCheckout): RedirectResponse
    {
        $abandonedCheckout->update([
            'status' => AbandonedCheckout::STATUS_RECOVERED,
            'recovered_at' => now(),
        ]);

        return back()->with('success', 'Marked as recovered.');
    }

    public function destroy(AbandonedCheckout $abandonedCheckout): RedirectResponse
    {
        $abandonedCheckout->delete();

        return back()->with('success', 'Abandoned checkout record deleted.');
    }

    public function clearRecovered(): RedirectResponse
    {
        AbandonedCheckout::where('status', AbandonedCheckout::STATUS_RECOVERED)->delete();

        return back()->with('success', 'All recovered records cleared.');
    }

    public function clearAll(): RedirectResponse
    {
        AbandonedCheckout::query()->delete();

        return back()->with('success', 'All abandoned checkout data cleared.');
    }
}
