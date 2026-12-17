<?php

namespace App\Services\Tracking;

use App\Models\Order;
use App\Services\Settings\SettingService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class MetaConversionsService
{
    public function __construct(private readonly SettingService $settingService)
    {
    }

    /**
     * Send a server-side Purchase event to Meta Conversions API (and GA4 MP if configured).
     */
    public function sendPurchaseEvent(Order $order, ?Request $request = null): void
    {
        $settings = $this->settingService->getAllPublicCached();

        $this->dispatchMetaPurchase($order, $settings, $request);
        $this->dispatchGa4Purchase($order, $settings);
    }

    /**
     * Test Meta Conversions API connectivity with a PageView test event.
     *
     * @return array{ok: bool, status: int, message: string, details: array<string, mixed>}
     */
    public function sendTestEvent(string $pixelId, string $accessToken, ?string $testEventCode = null, ?Request $request = null): array
    {
        $pixelId = preg_replace('/[^0-9]/', '', $pixelId);
        if ($pixelId === '' || trim($accessToken) === '') {
            return [
                'ok' => false,
                'status' => 422,
                'message' => 'Meta Pixel ID and Conversions API Access Token are required to test the connection.',
                'details' => [],
            ];
        }

        $payload = [
            'data' => [
                [
                    'event_name' => 'PageView',
                    'event_time' => time(),
                    'event_id' => 'test_' . uniqid('', true),
                    'action_source' => 'website',
                    'event_source_url' => url('/'),
                    'user_data' => array_filter([
                        'client_ip_address' => $request?->ip(),
                        'client_user_agent' => $request?->userAgent(),
                    ]),
                ],
            ],
            'access_token' => trim($accessToken),
        ];

        if ($testEventCode && trim($testEventCode) !== '') {
            $payload['test_event_code'] = trim($testEventCode);
        }

        try {
            $response = Http::timeout(10)->post("https://graph.facebook.com/v20.0/{$pixelId}/events", $payload);
            $json = $response->json() ?? [];

            if ($response->successful()) {
                $received = $json['events_received'] ?? 1;
                return [
                    'ok' => true,
                    'status' => $response->status(),
                    'message' => "Meta CAPI connection verified! ({$received} event received by Meta Graph API).",
                    'details' => $json,
                ];
            }

            $errorMsg = $json['error']['message'] ?? 'Meta Graph API rejected the request.';
            return [
                'ok' => false,
                'status' => $response->status(),
                'message' => "Meta CAPI Error: {$errorMsg}",
                'details' => $json,
            ];
        } catch (\Throwable $e) {
            return [
                'ok' => false,
                'status' => 500,
                'message' => 'Connection failed: ' . $e->getMessage(),
                'details' => [],
            ];
        }
    }

    private function dispatchMetaPurchase(Order $order, array $settings, ?Request $request): void
    {
        $capiEnabled = filter_var($settings['meta_capi_enabled'] ?? false, FILTER_VALIDATE_BOOLEAN);
        $pixelId = preg_replace('/[^0-9]/', '', (string) ($settings['meta_pixel_id'] ?? ''));
        $token = trim((string) ($settings['meta_capi_token'] ?? ''));

        if (! $capiEnabled || $pixelId === '' || $token === '') {
            return;
        }

        try {
            $order->loadMissing('items');

            $nameParts = preg_split('/\s+/', trim((string) $order->customer_name), 2);
            $firstName = $nameParts[0] ?? '';
            $lastName = $nameParts[1] ?? '';

            $phoneDigits = preg_replace('/[^0-9]/', '', (string) $order->customer_phone);
            if (strlen($phoneDigits) === 11 && str_starts_with($phoneDigits, '01')) {
                $phoneDigits = '88' . $phoneDigits;
            }

            $userData = array_filter([
                'em' => $order->customer_email ? [hash('sha256', strtolower(trim($order->customer_email)))] : null,
                'ph' => $phoneDigits !== '' ? [hash('sha256', $phoneDigits)] : null,
                'fn' => $firstName !== '' ? [hash('sha256', strtolower(trim($firstName)))] : null,
                'ln' => $lastName !== '' ? [hash('sha256', strtolower(trim($lastName)))] : null,
                'client_ip_address' => $request?->ip(),
                'client_user_agent' => $request?->userAgent(),
                'fbp' => $request?->cookie('_fbp'),
                'fbc' => $request?->cookie('_fbc'),
            ]);

            $contentIds = $order->items->pluck('product_id')->map(fn ($id) => (string) $id)->values()->all();
            $numItems = (int) $order->items->sum('quantity');

            $payload = [
                'data' => [
                    [
                        'event_name' => 'Purchase',
                        'event_time' => time(),
                        'event_id' => (string) $order->order_number,
                        'action_source' => 'website',
                        'event_source_url' => route('checkout.success', $order->order_number),
                        'user_data' => $userData,
                        'custom_data' => [
                            'currency' => (string) ($settings['currency_code'] ?? 'BDT'),
                            'value' => (float) ($order->total_amount ?? $order->subtotal ?? 0),
                            'content_ids' => $contentIds,
                            'content_type' => 'product',
                            'num_items' => max(1, $numItems),
                            'order_id' => (string) $order->order_number,
                        ],
                    ],
                ],
                'access_token' => $token,
            ];

            $testCode = trim((string) ($settings['meta_capi_test_code'] ?? ''));
            if ($testCode !== '') {
                $payload['test_event_code'] = $testCode;
            }

            Http::timeout(5)->post("https://graph.facebook.com/v20.0/{$pixelId}/events", $payload);
        } catch (\Throwable $e) {
            Log::warning('Meta CAPI Purchase dispatch failed: ' . $e->getMessage(), [
                'order_number' => $order->order_number,
            ]);
        }
    }

    private function dispatchGa4Purchase(Order $order, array $settings): void
    {
        $measurementId = trim((string) ($settings['google_analytics_id'] ?? ''));
        $apiSecret = trim((string) ($settings['ga4_api_secret'] ?? ''));

        if ($measurementId === '' || $apiSecret === '') {
            return;
        }

        try {
            $order->loadMissing('items');

            $items = $order->items->map(fn ($item) => [
                'item_id' => (string) $item->product_id,
                'item_name' => (string) $item->product_name,
                'price' => (float) $item->unit_price,
                'quantity' => (int) $item->quantity,
            ])->values()->all();

            Http::timeout(5)->post(
                "https://www.google-analytics.com/mp/collect?measurement_id={$measurementId}&api_secret={$apiSecret}",
                [
                    'client_id' => (string) ($order->user_id ?: $order->order_number),
                    'events' => [
                        [
                            'name' => 'purchase',
                            'params' => [
                                'transaction_id' => (string) $order->order_number,
                                'currency' => (string) ($settings['currency_code'] ?? 'BDT'),
                                'value' => (float) ($order->total_amount ?? $order->subtotal ?? 0),
                                'items' => $items,
                            ],
                        ],
                    ],
                ]
            );
        } catch (\Throwable $e) {
            Log::warning('GA4 Measurement Protocol dispatch failed: ' . $e->getMessage(), [
                'order_number' => $order->order_number,
            ]);
        }
    }
}
