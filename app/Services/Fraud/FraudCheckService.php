<?php

namespace App\Services\Fraud;

use App\Models\Order;
use App\Services\Settings\SettingService;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

class FraudCheckService
{
    public function __construct(
        protected SettingService $settingService
    ) {}

    public function normalizePhone(string $phone): string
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

    public function check(string $rawPhone, ?string $ipAddress = null): array
    {
        $phone = $this->normalizePhone($rawPhone);
        $last10 = strlen($phone) >= 10 ? substr($phone, -10) : $phone;

        // 1. Internal Store History
        $storeOrders = Order::query()
            ->when($last10 !== '', function ($q) use ($phone, $last10) {
                $q->where('normalized_phone', $phone)
                  ->orWhere('customer_phone', 'like', '%' . $last10);
            })
            ->get(['id', 'order_status', 'ip_address', 'created_at']);

        $storeTotal = $storeOrders->count();
        $storeDelivered = $storeOrders->where('order_status', Order::STATUS_DELIVERED)->count();
        $storeCancelled = $storeOrders->whereIn('order_status', [Order::STATUS_CANCELLED, Order::STATUS_RETURNED])->count();
        $storePending = $storeOrders->whereIn('order_status', [
            Order::STATUS_PENDING,
            Order::STATUS_CONFIRMED,
            Order::STATUS_PROCESSING,
            Order::STATUS_SHIPPED,
        ])->count();

        $sameIpPhones = 0;
        if ($ipAddress) {
            $sameIpPhones = (int) Order::query()
                ->where('ip_address', $ipAddress)
                ->where('created_at', '>=', now()->subDays(7))
                ->whereNotNull('normalized_phone')
                ->distinct('normalized_phone')
                ->count('normalized_phone');
        }

        // 2. External BD Courier Fraud API (if configured)
        $provider = (string) $this->settingService->get('fraud_checker_provider', 'internal');
        $apiUrl = trim((string) $this->settingService->get('fraud_checker_api_url', 'https://bdcourier.com/api/courier-check'));
        $apiKey = trim((string) $this->settingService->get('fraud_checker_api_key', ''));

        $externalStatus = 'not_configured';
        $externalError = null;
        $couriers = [];
        $extTotal = 0;
        $extDelivered = 0;
        $extCancelled = 0;

        if ($provider !== 'internal' && $apiKey !== '' && $apiUrl !== '' && strlen($phone) === 11) {
            $cacheKey = 'fraud_check_' . md5($provider . '|' . $apiUrl . '|' . $phone);
            $cached = Cache::get($cacheKey);

            if (is_array($cached)) {
                $externalStatus = $cached['status'];
                $externalError = $cached['error'];
                $couriers = $cached['couriers'];
                $extTotal = $cached['total'];
                $extDelivered = $cached['delivered'];
                $extCancelled = $cached['cancelled'];
            } else {
                try {
                    $response = Http::timeout(10)
                        ->withHeaders([
                            'Authorization' => 'Bearer ' . $apiKey,
                            'Accept' => 'application/json',
                        ])
                        ->get($apiUrl, ['phone' => $phone]);

                    if ($response->successful()) {
                        $json = $response->json() ?? [];
                        $parsed = $this->parseExternalResponse($json);
                        $externalStatus = 'ok';
                        $couriers = $parsed['couriers'];
                        $extTotal = $parsed['total'];
                        $extDelivered = $parsed['delivered'];
                        $extCancelled = $parsed['cancelled'];

                        Cache::put($cacheKey, [
                            'status' => 'ok',
                            'error' => null,
                            'couriers' => $couriers,
                            'total' => $extTotal,
                            'delivered' => $extDelivered,
                            'cancelled' => $extCancelled,
                        ], now()->addMinutes(15));
                    } else {
                        $externalStatus = 'error';
                        $externalError = 'API returned HTTP ' . $response->status();
                    }
                } catch (\Throwable $e) {
                    $externalStatus = 'error';
                    $externalError = $e->getMessage();
                }
            }
        }

        // Add store history row to breakdown
        array_unshift($couriers, [
            'name' => 'Your Store History',
            'total' => $storeTotal,
            'delivered' => $storeDelivered,
            'cancelled' => $storeCancelled,
        ]);

        $totalParcels = $extTotal + $storeTotal;
        $deliveredParcels = $extDelivered + $storeDelivered;
        $cancelledParcels = $extCancelled + $storeCancelled;
        $completedParcels = $deliveredParcels + $cancelledParcels;

        $successRate = $completedParcels > 0
            ? round(($deliveredParcels / $completedParcels) * 100, 1)
            : ($totalParcels > 0 ? 100.0 : null);

        $flags = [];
        if ($totalParcels === 0) {
            $riskLevel = 'new';
            $flags[] = 'No prior order or courier history found (New Customer).';
        } else {
            if ($cancelledParcels > 0 && $successRate !== null && $successRate < 65) {
                $riskLevel = 'high';
                $flags[] = "High cancellation/return rate ({$cancelledParcels} cancelled out of {$completedParcels} completed).";
            } elseif (($cancelledParcels > 0 && $successRate !== null && $successRate < 85) || $sameIpPhones >= 3) {
                $riskLevel = 'medium';
            } else {
                $riskLevel = 'low';
                $flags[] = 'Clean delivery history with strong completion rate.';
            }
        }

        if ($sameIpPhones >= 3) {
            $flags[] = "{$sameIpPhones} different phone numbers ordered from this IP in the last 7 days.";
        }
        if ($storeCancelled > 0) {
            $flags[] = "{$storeCancelled} cancelled/returned order(s) in your own store.";
        }
        if ($storeDelivered > 0) {
            $flags[] = "{$storeDelivered} successfully delivered order(s) in your own store.";
        }

        return [
            'phone' => $phone,
            'risk_level' => $riskLevel,
            'success_rate' => $successRate,
            'total_parcels' => $totalParcels,
            'delivered_parcels' => $deliveredParcels,
            'cancelled_parcels' => $cancelledParcels,
            'couriers' => $couriers,
            'store_stats' => [
                'total_orders' => $storeTotal,
                'delivered' => $storeDelivered,
                'cancelled' => $storeCancelled,
                'pending' => $storePending,
                'same_ip_phones' => $sameIpPhones,
            ],
            'external_status' => $externalStatus,
            'external_error' => $externalError,
            'provider' => $provider,
            'flags' => $flags,
        ];
    }

    protected function parseExternalResponse(array $json): array
    {
        $couriers = [];
        $total = 0;
        $delivered = 0;
        $cancelled = 0;

        $courierData = $json['courierData'] ?? $json['data']['courierData'] ?? $json['couriers'] ?? null;

        if (is_array($courierData)) {
            foreach ($courierData as $name => $stats) {
                if (!is_array($stats) || strtolower((string) $name) === 'summary') {
                    continue;
                }
                $t = (int) ($stats['total_parcel'] ?? $stats['total'] ?? 0);
                $d = (int) ($stats['success_parcel'] ?? $stats['delivered'] ?? 0);
                $c = (int) ($stats['cancel_parcel'] ?? $stats['cancelled'] ?? 0);

                if ($t > 0 || $d > 0 || $c > 0) {
                    $couriers[] = [
                        'name' => ucfirst((string) $name),
                        'total' => $t ?: ($d + $c),
                        'delivered' => $d,
                        'cancelled' => $c,
                    ];
                    $total += ($t ?: ($d + $c));
                    $delivered += $d;
                    $cancelled += $c;
                }
            }
        }

        $summary = $json['courierData']['summary'] ?? $json['summary'] ?? $json['data'] ?? $json;
        if ($total === 0 && is_array($summary)) {
            $total = (int) ($summary['total_parcel'] ?? $summary['total'] ?? 0);
            $delivered = (int) ($summary['success_parcel'] ?? $summary['delivered'] ?? 0);
            $cancelled = (int) ($summary['cancel_parcel'] ?? $summary['cancelled'] ?? 0);
        }

        return [
            'couriers' => $couriers,
            'total' => $total,
            'delivered' => $delivered,
            'cancelled' => $cancelled,
        ];
    }
}
