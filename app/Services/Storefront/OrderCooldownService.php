<?php

namespace App\Services\Storefront;

use App\Models\BlockedEntity;
use App\Models\Order;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cookie;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class OrderCooldownService
{
    public const COOLDOWN_DAYS = 3;
    public const DEVICE_COOKIE_NAME = 'orio_device_id';

    /**
     * Normalize phone number to canonical 11-digit BD format (01XXXXXXXXX) or digits-only.
     */
    public function normalizePhone(?string $phone): string
    {
        $digits = preg_replace('/[^0-9]/', '', (string) $phone);
        if (str_starts_with($digits, '880') && strlen($digits) === 13) {
            return '0' . substr($digits, 3);
        }
        if (strlen($digits) === 10 && str_starts_with($digits, '1')) {
            return '0' . $digits;
        }
        return $digits;
    }

    /**
     * Normalize exact delivery location (address + city + zone) into a deterministic SHA-256 hash.
     */
    public function normalizeAddressHash(string $address, ?string $city = '', ?string $zone = ''): string
    {
        $clean = function (?string $str): string {
            $s = mb_strtolower(trim((string) $str));
            $s = preg_replace('/[^\p{L}\p{N}]+/u', '', $s);
            return (string) $s;
        };

        $canonical = $clean($address) . '|' . $clean($city) . '|' . $clean($zone);
        return hash('sha256', $canonical);
    }

    /**
     * Resolve the real client IP address (respecting Cloudflare / reverse proxies).
     */
    public function resolveIp(Request $request): string
    {
        $cfIp = $request->header('CF-Connecting-IP');
        if (!empty($cfIp) && filter_var($cfIp, FILTER_VALIDATE_IP)) {
            return $cfIp;
        }

        $forwarded = $request->header('X-Forwarded-For');
        if (!empty($forwarded)) {
            $first = trim(explode(',', $forwarded)[0]);
            if (filter_var($first, FILTER_VALIDATE_IP)) {
                return $first;
            }
        }

        return (string) ($request->ip() ?? '');
    }

    /**
     * Retrieve or generate a persistent browser/device token cookie.
     */
    public function getOrCreateDeviceToken(Request $request): string
    {
        $existing = (string) $request->cookie(self::DEVICE_COOKIE_NAME, '');
        if ($existing !== '' && strlen($existing) >= 16) {
            return substr($existing, 0, 64);
        }

        $token = Str::random(40);
        Cookie::queue(Cookie::make(
            self::DEVICE_COOKIE_NAME,
            $token,
            60 * 24 * 365, // 1 year
            '/',
            null,
            $request->isSecure(),
            true,
            false,
            'lax'
        ));

        return $token;
    }

    /**
     * Build the tracking metadata array to store on the Order record.
     */
    public function buildOrderTrackingPayload(Request $request, array $validated): array
    {
        $deliveryZone = $validated['delivery_zone'] ?? 'inside_dhaka';
        $city = $validated['city'] ?? ($deliveryZone === 'inside_dhaka' ? 'Dhaka' : '');
        $zone = $validated['zone'] ?? ($deliveryZone === 'inside_dhaka' ? 'Dhaka City' : 'Outside Dhaka');

        return [
            'ip_address' => $this->resolveIp($request),
            'normalized_phone' => $this->normalizePhone($validated['customer_phone'] ?? ''),
            'address_hash' => $this->normalizeAddressHash(
                (string) ($validated['shipping_address'] ?? ''),
                $city,
                $zone
            ),
            'device_token' => $this->getOrCreateDeviceToken($request),
            'user_agent' => substr((string) $request->userAgent(), 0, 255),
        ];
    }

    /**
     * Enforce that no customer/device/IP/location can place more than 1 order within 3 days.
     *
     * @throws ValidationException
     */
    public function ensureEligible(Request $request, array $validated, ?User $user = null): void
    {
        $cutoff = now()->subDays(self::COOLDOWN_DAYS);

        $phone = $this->normalizePhone($validated['customer_phone'] ?? '');
        $rawPhone = trim((string) ($validated['customer_phone'] ?? ''));
        $ip = $this->resolveIp($request);
        $deviceToken = (string) $request->cookie(self::DEVICE_COOKIE_NAME, '');

        // Enforce Admin Blocklist (Phone, IP, Device)
        try {
            $isBlocked = BlockedEntity::query()
                ->where('is_active', true)
                ->where(function ($q) use ($phone, $rawPhone, $ip, $deviceToken) {
                    $hasCondition = false;
                    if ($phone !== '') {
                        $q->where(fn ($sub) => $sub->where('type', BlockedEntity::TYPE_PHONE)->where('value', $phone));
                        $hasCondition = true;
                    } elseif ($rawPhone !== '') {
                        $q->where(fn ($sub) => $sub->where('type', BlockedEntity::TYPE_PHONE)->where('value', $rawPhone));
                        $hasCondition = true;
                    }
                    if ($ip !== '') {
                        $method = $hasCondition ? 'orWhere' : 'where';
                        $q->{$method}(fn ($sub) => $sub->where('type', BlockedEntity::TYPE_IP)->where('value', $ip));
                        $hasCondition = true;
                    }
                    if ($deviceToken !== '') {
                        $method = $hasCondition ? 'orWhere' : 'where';
                        $q->{$method}(fn ($sub) => $sub->where('type', BlockedEntity::TYPE_DEVICE)->where('value', $deviceToken));
                    }
                })
                ->exists();

            if ($isBlocked) {
                throw ValidationException::withMessages([
                    'order_limit' => 'Unable to place order. Your contact number, IP, or device has been restricted. Please contact support.',
                ]);
            }
        } catch (ValidationException $e) {
            throw $e;
        } catch (\Throwable $e) {
            // Do not crash checkout if migration hasn't run yet
        }
        $email = !empty($validated['customer_email']) ? mb_strtolower(trim((string) $validated['customer_email'])) : '';

        $deliveryZone = $validated['delivery_zone'] ?? 'inside_dhaka';
        $city = $validated['city'] ?? ($deliveryZone === 'inside_dhaka' ? 'Dhaka' : '');
        $zone = $validated['zone'] ?? ($deliveryZone === 'inside_dhaka' ? 'Dhaka City' : 'Outside Dhaka');
        $addressHash = $this->normalizeAddressHash(
            (string) ($validated['shipping_address'] ?? ''),
            $city,
            $zone
        );

        $recentOrder = Order::query()
            ->where('created_at', '>=', $cutoff)
            ->where('order_status', '!=', Order::STATUS_CANCELLED)
            ->where(function ($q) use ($phone, $rawPhone, $ip, $addressHash, $deviceToken, $email, $user) {
                $hasCondition = false;

                if ($phone !== '') {
                    $q->orWhere('normalized_phone', $phone);
                    $hasCondition = true;
                }
                if ($rawPhone !== '') {
                    $q->orWhere('customer_phone', $rawPhone);
                    $hasCondition = true;
                }
                if ($ip !== '') {
                    $q->orWhere('ip_address', $ip);
                    $hasCondition = true;
                }
                if ($addressHash !== '') {
                    $q->orWhere('address_hash', $addressHash);
                    $hasCondition = true;
                }
                if ($deviceToken !== '') {
                    $q->orWhere('device_token', $deviceToken);
                    $hasCondition = true;
                }
                if ($email !== '') {
                    $q->orWhereRaw('LOWER(customer_email) = ?', [$email]);
                    $hasCondition = true;
                }
                if ($user) {
                    $q->orWhere('user_id', $user->id);
                    $hasCondition = true;
                }

                if (!$hasCondition) {
                    $q->whereRaw('0 = 1');
                }
            })
            ->latest('created_at')
            ->first();

        if ($recentOrder) {
            $unlockAt = $recentOrder->created_at->copy()->addDays(self::COOLDOWN_DAYS);
            $diffHours = max(1, (int) now()->diffInHours($unlockAt, false));
            $days = intdiv($diffHours, 24);
            $hours = $diffHours % 24;

            $waitParts = [];
            if ($days > 0) {
                $waitParts[] = $days . ' ' . ($days === 1 ? 'day' : 'days');
            }
            if ($hours > 0) {
                $waitParts[] = $hours . ' ' . ($hours === 1 ? 'hour' : 'hours');
            }
            $waitStr = implode(' and ', $waitParts) ?: 'a short while';

            throw ValidationException::withMessages([
                'order_limit' => [
                    "You can only place 1 order every 3 days (Order #{$recentOrder->order_number} was placed on {$recentOrder->created_at->format('d M, Y h:i A')}). Please try again in {$waitStr}.",
                ],
            ]);
        }
    }
}
