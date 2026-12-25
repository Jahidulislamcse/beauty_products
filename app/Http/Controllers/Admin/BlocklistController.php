<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\BlockedEntity;
use App\Services\Storefront\OrderCooldownService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class BlocklistController extends Controller
{
    public function index(Request $request): Response
    {
        $type = $request->get('type', 'all');
        if (!in_array($type, ['all', 'phone', 'ip', 'device'], true)) {
            $type = 'all';
        }
        $search = trim((string) $request->get('search', ''));

        $query = BlockedEntity::query()
            ->when($type !== 'all', fn ($q) => $q->where('type', $type))
            ->when($search !== '', fn ($q) => $q->where(function ($sub) use ($search) {
                $sub->where('value', 'like', "%{$search}%")
                    ->orWhere('reason', 'like', "%{$search}%");
            }))
            ->orderByDesc('id');

        return Inertia::render('Admin/Blocklist/Index', [
            'entries' => $query->paginate(25)->withQueryString(),
            'filters' => [
                'type' => $type,
                'search' => $search,
            ],
            'stats' => [
                'all' => BlockedEntity::count(),
                'phone' => BlockedEntity::where('type', BlockedEntity::TYPE_PHONE)->count(),
                'ip' => BlockedEntity::where('type', BlockedEntity::TYPE_IP)->count(),
                'device' => BlockedEntity::where('type', BlockedEntity::TYPE_DEVICE)->count(),
            ],
        ]);
    }

    public function store(Request $request, OrderCooldownService $cooldownService): RedirectResponse
    {
        $validated = $request->validate([
            'type' => ['required', 'string', 'in:phone,ip,device'],
            'value' => ['required', 'string', 'max:191'],
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        $value = trim($validated['value']);
        if ($validated['type'] === BlockedEntity::TYPE_PHONE) {
            $value = $cooldownService->normalizePhone($value);
        }

        if ($value === '') {
            return back()->with('error', 'Please enter a valid value to block.');
        }

        BlockedEntity::updateOrCreate(
            ['type' => $validated['type'], 'value' => $value],
            [
                'reason' => $validated['reason'] ?: 'Blocked by Admin',
                'blocked_by' => $request->user('admin')?->id,
                'is_active' => true,
            ]
        );

        return back()->with('success', strtoupper($validated['type']) . " ({$value}) has been blocked.");
    }

    public function quickBlock(Request $request, OrderCooldownService $cooldownService): RedirectResponse
    {
        $validated = $request->validate([
            'phone' => ['nullable', 'string', 'max:40'],
            'ip_address' => ['nullable', 'string', 'max:45'],
            'device_token' => ['nullable', 'string', 'max:100'],
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        $reason = trim((string) ($validated['reason'] ?? '')) ?: 'Blocked from Admin';
        $adminId = $request->user('admin')?->id;
        $blocked = [];

        if (!empty($validated['phone'])) {
            $phone = $cooldownService->normalizePhone($validated['phone']);
            if ($phone !== '') {
                BlockedEntity::updateOrCreate(
                    ['type' => BlockedEntity::TYPE_PHONE, 'value' => $phone],
                    ['reason' => $reason, 'blocked_by' => $adminId, 'is_active' => true]
                );
                $blocked[] = "Phone ({$phone})";
            }
        }

        if (!empty($validated['ip_address'])) {
            $ip = trim($validated['ip_address']);
            BlockedEntity::updateOrCreate(
                ['type' => BlockedEntity::TYPE_IP, 'value' => $ip],
                ['reason' => $reason, 'blocked_by' => $adminId, 'is_active' => true]
            );
            $blocked[] = "IP ({$ip})";
        }

        if (!empty($validated['device_token'])) {
            $dev = trim($validated['device_token']);
            BlockedEntity::updateOrCreate(
                ['type' => BlockedEntity::TYPE_DEVICE, 'value' => $dev],
                ['reason' => $reason, 'blocked_by' => $adminId, 'is_active' => true]
            );
            $blocked[] = 'Device';
        }

        if (empty($blocked)) {
            return back()->with('error', 'No phone, IP, or device identifier available to block.');
        }

        return back()->with('success', 'Blocked: ' . implode(', ', $blocked));
    }

    public function toggle(BlockedEntity $blockedEntity): RedirectResponse
    {
        $blockedEntity->update(['is_active' => !$blockedEntity->is_active]);

        return back()->with('success', 'Block status updated.');
    }

    public function destroy(BlockedEntity $blockedEntity): RedirectResponse
    {
        $blockedEntity->delete();

        return back()->with('success', 'Removed from blocklist.');
    }
}
