<?php

namespace App\Services\Courier;

use App\Models\Order;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class PathaoCourierService
{
    protected function baseUrl(bool $sandbox = false): string
    {
        return $sandbox
            ? 'https://courier-api-sandbox.pathao.com'
            : 'https://api-hermes.pathao.com';
    }

    /**
     * Normalize Bangladesh phone number to 11 digits (01XXXXXXXXX).
     */
    protected function normalizePhone(string $phone): string
    {
        $digits = preg_replace('/[^0-9]/', '', $phone);
        if (str_starts_with($digits, '880') && strlen($digits) === 13) {
            return '0' . substr($digits, 3);
        }
        if (strlen($digits) === 10 && str_starts_with($digits, '1')) {
            return '0' . $digits;
        }
        return $digits;
    }

    /**
     * Issue or retrieve cached Pathao Bearer token.
     */
    public function getAccessToken(
        string $clientId,
        string $clientSecret,
        string $username,
        string $password,
        bool $sandbox = false,
        bool $forceRefresh = false
    ): string {
        $cacheKey = 'pathao_token_' . md5($clientId . '|' . $username . '|' . ($sandbox ? 'sb' : 'prod'));

        if (!$forceRefresh && Cache::has($cacheKey)) {
            return (string) Cache::get($cacheKey);
        }

        $response = Http::timeout(20)
            ->acceptJson()
            ->post($this->baseUrl($sandbox) . '/aladdin/api/v1/issue-token', [
                'client_id' => $clientId,
                'client_secret' => $clientSecret,
                'grant_type' => 'password',
                'username' => $username,
                'password' => $password,
            ]);

        $data = $response->json();

        if (!$response->successful() || empty($data['access_token'])) {
            throw new RuntimeException($data['message'] ?? 'Failed to authenticate with Pathao Courier API.');
        }

        $ttl = max(300, ((int) ($data['expires_in'] ?? 432000)) - 300);
        Cache::put($cacheKey, $data['access_token'], $ttl);

        return (string) $data['access_token'];
    }

    /**
     * Create a parcel order in Pathao Courier.
     */
    public function createOrder(Order $order, array $config): array
    {
        $sandbox = (bool) ($config['sandbox'] ?? false);
        $token = $this->getAccessToken(
            (string) ($config['client_id'] ?? ''),
            (string) ($config['client_secret'] ?? ''),
            (string) ($config['username'] ?? ''),
            (string) ($config['password'] ?? ''),
            $sandbox
        );

        $addressParts = array_filter([
            $order->shipping_address,
            $order->zone,
            $order->city,
        ]);

        $itemQty = max(1, (int) $order->items()->sum('quantity'));
        $codAmount = $order->payment_status === Order::PAYMENT_PAID
            ? 0
            : (int) round((float) $order->total_amount);

        $response = Http::timeout(20)
            ->withToken($token)
            ->acceptJson()
            ->post($this->baseUrl($sandbox) . '/aladdin/api/v1/orders', [
                'store_id' => (int) ($config['store_id'] ?? 0),
                'merchant_order_id' => $order->order_number,
                'recipient_name' => $order->customer_name,
                'recipient_phone' => $this->normalizePhone((string) $order->customer_phone),
                'recipient_address' => implode(', ', $addressParts),
                'recipient_city' => max(1, (int) ($config['default_city_id'] ?? 1)),
                'recipient_zone' => max(1, (int) ($config['default_zone_id'] ?? 1)),
                'delivery_type' => 48,
                'item_type' => 2,
                'special_instruction' => $order->customer_notes ?: '',
                'item_quantity' => $itemQty,
                'item_weight' => 0.5,
                'amount_to_collect' => $codAmount,
                'item_description' => "Order #{$order->order_number}",
            ]);

        $data = $response->json();

        if (!$response->successful() || empty($data['data']['consignment_id'])) {
            $message = $data['message'] ?? ($data['errors'] ? json_encode($data['errors']) : 'Pathao API order creation failed.');
            throw new RuntimeException($message);
        }

        $payload = $data['data'];

        return [
            'provider' => 'pathao',
            'consignment_id' => (string) $payload['consignment_id'],
            'tracking_code' => (string) ($payload['merchant_order_id'] ?? $order->order_number),
            'status' => (string) ($payload['order_status'] ?? 'Pending'),
            'raw' => $data,
        ];
    }

    /**
     * Fetch Pathao order status by consignment ID.
     */
    public function getStatus(string $consignmentId, array $config): array
    {
        $sandbox = (bool) ($config['sandbox'] ?? false);
        $token = $this->getAccessToken(
            (string) ($config['client_id'] ?? ''),
            (string) ($config['client_secret'] ?? ''),
            (string) ($config['username'] ?? ''),
            (string) ($config['password'] ?? ''),
            $sandbox
        );

        $response = Http::timeout(15)
            ->withToken($token)
            ->acceptJson()
            ->get($this->baseUrl($sandbox) . "/aladdin/api/v1/orders/{$consignmentId}/info");

        $data = $response->json();

        if (!$response->successful() || empty($data['data']['order_status'])) {
            throw new RuntimeException($data['message'] ?? 'Unable to fetch Pathao delivery status.');
        }

        return [
            'status' => (string) $data['data']['order_status'],
            'raw' => $data,
        ];
    }

    /**
     * Test Pathao credentials and fetch available stores.
     */
    public function testConnection(
        string $clientId,
        string $clientSecret,
        string $username,
        string $password,
        bool $sandbox = false
    ): array {
        try {
            $token = $this->getAccessToken($clientId, $clientSecret, $username, $password, $sandbox, true);

            $storesRes = Http::timeout(15)
                ->withToken($token)
                ->acceptJson()
                ->get($this->baseUrl($sandbox) . '/aladdin/api/v1/stores');

            $storesData = $storesRes->json();
            $stores = $storesData['data']['data'] ?? [];
            $storeCount = is_array($stores) ? count($stores) : 0;

            return [
                'ok' => true,
                'message' => "Pathao connected! Found {$storeCount} store(s).",
                'stores' => $stores,
            ];
        } catch (\Throwable $e) {
            return [
                'ok' => false,
                'message' => $e->getMessage(),
            ];
        }
    }
}
