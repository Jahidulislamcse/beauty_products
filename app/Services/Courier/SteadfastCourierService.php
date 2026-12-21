<?php

namespace App\Services\Courier;

use App\Models\Order;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class SteadfastCourierService
{
    protected string $baseUrl = 'https://portal.packzy.com/api/v1';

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
     * Create a parcel consignment in Steadfast Courier.
     */
    public function createOrder(Order $order, string $apiKey, string $secretKey): array
    {
        $addressParts = array_filter([
            $order->shipping_address,
            $order->zone,
            $order->city,
        ]);

        $codAmount = $order->payment_status === Order::PAYMENT_PAID
            ? 0
            : (int) round((float) $order->total_amount);

        $response = Http::timeout(20)
            ->withHeaders([
                'Api-Key' => $apiKey,
                'Secret-Key' => $secretKey,
                'Accept' => 'application/json',
            ])
            ->post("{$this->baseUrl}/create_order", [
                'invoice' => $order->order_number,
                'recipient_name' => $order->customer_name,
                'recipient_phone' => $this->normalizePhone((string) $order->customer_phone),
                'recipient_address' => implode(', ', $addressParts),
                'cod_amount' => $codAmount,
                'note' => $order->customer_notes ?: "Order #{$order->order_number}",
            ]);

        $data = $response->json();

        if (!$response->successful() || empty($data['consignment']['consignment_id'])) {
            $message = $data['message'] ?? ($data['errors'] ? json_encode($data['errors']) : 'Steadfast API request failed.');
            throw new RuntimeException($message);
        }

        $consignment = $data['consignment'];

        return [
            'provider' => 'steadfast',
            'consignment_id' => (string) $consignment['consignment_id'],
            'tracking_code' => (string) ($consignment['tracking_code'] ?? $consignment['invoice'] ?? $order->order_number),
            'status' => (string) ($consignment['status'] ?? 'in_review'),
            'raw' => $data,
        ];
    }

    /**
     * Check delivery status by Steadfast consignment ID.
     */
    public function getStatus(string $consignmentId, string $apiKey, string $secretKey): array
    {
        $response = Http::timeout(15)
            ->withHeaders([
                'Api-Key' => $apiKey,
                'Secret-Key' => $secretKey,
                'Accept' => 'application/json',
            ])
            ->get("{$this->baseUrl}/status_by_cid/{$consignmentId}");

        $data = $response->json();

        if (!$response->successful() || empty($data['delivery_status'])) {
            throw new RuntimeException($data['message'] ?? 'Unable to fetch Steadfast delivery status.');
        }

        return [
            'status' => (string) $data['delivery_status'],
            'raw' => $data,
        ];
    }

    /**
     * Verify Steadfast API credentials by checking current balance.
     */
    public function testConnection(string $apiKey, string $secretKey): array
    {
        $response = Http::timeout(15)
            ->withHeaders([
                'Api-Key' => $apiKey,
                'Secret-Key' => $secretKey,
                'Accept' => 'application/json',
            ])
            ->get("{$this->baseUrl}/get_balance");

        $data = $response->json();

        if (!$response->successful() || !isset($data['current_balance'])) {
            return [
                'ok' => false,
                'message' => $data['message'] ?? 'Invalid Steadfast API Key or Secret Key.',
            ];
        }

        return [
            'ok' => true,
            'message' => 'Steadfast connected! Current Balance: ৳' . number_format((float) $data['current_balance'], 2),
        ];
    }
}
