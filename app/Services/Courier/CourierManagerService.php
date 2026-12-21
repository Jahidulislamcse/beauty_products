<?php

namespace App\Services\Courier;

use App\Models\Admin;
use App\Models\Order;
use App\Models\OrderStatusHistory;
use App\Models\User;
use App\Services\Settings\SettingService;
use RuntimeException;

class CourierManagerService
{
    public function __construct(
        protected SettingService $settingService,
        protected SteadfastCourierService $steadfast,
        protected PathaoCourierService $pathao
    ) {}

    public function getConfig(): array
    {
        $settings = $this->settingService->getAllPublicCached();

        return [
            'courier_default_provider' => (string) ($settings['courier_default_provider'] ?? 'steadfast'),
            'courier_auto_dispatch_on_confirm' => filter_var($settings['courier_auto_dispatch_on_confirm'] ?? false, FILTER_VALIDATE_BOOLEAN),
            'steadfast_enabled' => filter_var($settings['steadfast_enabled'] ?? false, FILTER_VALIDATE_BOOLEAN),
            'steadfast_api_key' => (string) ($settings['steadfast_api_key'] ?? ''),
            'steadfast_secret_key' => (string) ($settings['steadfast_secret_key'] ?? ''),
            'pathao_enabled' => filter_var($settings['pathao_enabled'] ?? false, FILTER_VALIDATE_BOOLEAN),
            'pathao_sandbox' => filter_var($settings['pathao_sandbox'] ?? false, FILTER_VALIDATE_BOOLEAN),
            'pathao_client_id' => (string) ($settings['pathao_client_id'] ?? ''),
            'pathao_client_secret' => (string) ($settings['pathao_client_secret'] ?? ''),
            'pathao_username' => (string) ($settings['pathao_username'] ?? ''),
            'pathao_password' => (string) ($settings['pathao_password'] ?? ''),
            'pathao_store_id' => (string) ($settings['pathao_store_id'] ?? ''),
            'pathao_default_city_id' => (string) ($settings['pathao_default_city_id'] ?? '1'),
            'pathao_default_zone_id' => (string) ($settings['pathao_default_zone_id'] ?? '1'),
        ];
    }

    /**
     * Dispatch an order to Steadfast or Pathao and record consignment details.
     */
    public function dispatchOrder(Order $order, ?string $provider = null, User|Admin|null $actor = null): Order
    {
        if (!empty($order->courier_consignment_id)) {
            throw new RuntimeException("Order {$order->order_number} is already dispatched ({$order->courier_provider}: {$order->courier_consignment_id}).");
        }

        $config = $this->getConfig();
        $targetProvider = $provider ?: $config['courier_default_provider'];

        if ($targetProvider === 'steadfast') {
            if (empty($config['steadfast_api_key']) || empty($config['steadfast_secret_key'])) {
                throw new RuntimeException('Steadfast API Key and Secret Key are not configured.');
            }
            $result = $this->steadfast->createOrder(
                $order,
                $config['steadfast_api_key'],
                $config['steadfast_secret_key']
            );
        } elseif ($targetProvider === 'pathao') {
            if (empty($config['pathao_client_id']) || empty($config['pathao_client_secret']) || empty($config['pathao_store_id'])) {
                throw new RuntimeException('Pathao credentials and Store ID are not configured.');
            }
            $result = $this->pathao->createOrder($order, [
                'sandbox' => $config['pathao_sandbox'],
                'client_id' => $config['pathao_client_id'],
                'client_secret' => $config['pathao_client_secret'],
                'username' => $config['pathao_username'],
                'password' => $config['pathao_password'],
                'store_id' => $config['pathao_store_id'],
                'default_city_id' => $config['pathao_default_city_id'],
                'default_zone_id' => $config['pathao_default_zone_id'],
            ]);
        } else {
            throw new RuntimeException("Unsupported courier provider: {$targetProvider}");
        }

        $order->update([
            'courier_provider' => $result['provider'],
            'courier_consignment_id' => $result['consignment_id'],
            'courier_tracking_code' => $result['tracking_code'],
            'courier_status' => $result['status'],
            'courier_response' => $result['raw'],
            'courier_dispatched_at' => now(),
        ]);

        OrderStatusHistory::create([
            'order_id' => $order->id,
            'user_id' => $actor instanceof User ? $actor->id : null,
            'admin_id' => $actor instanceof Admin ? $actor->id : null,
            'from_status' => $order->order_status,
            'to_status' => $order->order_status,
            'action' => 'courier_dispatch',
            'comment' => ucfirst($result['provider']) . " consignment created (ID: {$result['consignment_id']}).",
            'metadata' => [
                'provider' => $result['provider'],
                'consignment_id' => $result['consignment_id'],
                'tracking_code' => $result['tracking_code'],
                'updated_by' => $actor ? $actor->name : 'Auto Dispatch',
            ],
        ]);

        return $order->fresh();
    }

    /**
     * Sync latest delivery status from the assigned courier.
     */
    public function syncOrderStatus(Order $order): Order
    {
        if (empty($order->courier_consignment_id) || empty($order->courier_provider)) {
            throw new RuntimeException('This order has not been dispatched to any courier yet.');
        }

        $config = $this->getConfig();

        if ($order->courier_provider === 'steadfast') {
            $result = $this->steadfast->getStatus(
                $order->courier_consignment_id,
                $config['steadfast_api_key'],
                $config['steadfast_secret_key']
            );
        } elseif ($order->courier_provider === 'pathao') {
            $result = $this->pathao->getStatus($order->courier_consignment_id, [
                'sandbox' => $config['pathao_sandbox'],
                'client_id' => $config['pathao_client_id'],
                'client_secret' => $config['pathao_client_secret'],
                'username' => $config['pathao_username'],
                'password' => $config['pathao_password'],
            ]);
        } else {
            throw new RuntimeException("Unsupported courier provider: {$order->courier_provider}");
        }

        $order->update([
            'courier_status' => $result['status'],
            'courier_response' => $result['raw'],
        ]);

        return $order->fresh();
    }
}
