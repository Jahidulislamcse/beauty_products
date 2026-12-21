<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\Courier\CourierManagerService;
use App\Services\Courier\PathaoCourierService;
use App\Services\Courier\SteadfastCourierService;
use App\Services\Settings\SettingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CourierController extends Controller
{
    public function index(CourierManagerService $courierManager): Response
    {
        return Inertia::render('Admin/Courier/Index', [
            'courier' => $courierManager->getConfig(),
        ]);
    }

    public function update(Request $request, SettingService $settingService): RedirectResponse
    {
        $validated = $request->validate([
            'courier_default_provider' => ['required', 'string', 'in:steadfast,pathao'],
            'courier_auto_dispatch_on_confirm' => ['nullable', 'boolean'],
            'steadfast_enabled' => ['nullable', 'boolean'],
            'steadfast_api_key' => ['nullable', 'string', 'max:255'],
            'steadfast_secret_key' => ['nullable', 'string', 'max:255'],
            'pathao_enabled' => ['nullable', 'boolean'],
            'pathao_sandbox' => ['nullable', 'boolean'],
            'pathao_client_id' => ['nullable', 'string', 'max:255'],
            'pathao_client_secret' => ['nullable', 'string', 'max:255'],
            'pathao_username' => ['nullable', 'string', 'max:255'],
            'pathao_password' => ['nullable', 'string', 'max:255'],
            'pathao_store_id' => ['nullable', 'string', 'max:50'],
            'pathao_default_city_id' => ['nullable', 'string', 'max:20'],
            'pathao_default_zone_id' => ['nullable', 'string', 'max:20'],
        ]);

        $payload = [
            'courier_default_provider' => $validated['courier_default_provider'],
            'courier_auto_dispatch_on_confirm' => $request->boolean('courier_auto_dispatch_on_confirm'),
            'steadfast_enabled' => $request->boolean('steadfast_enabled'),
            'steadfast_api_key' => trim((string) ($validated['steadfast_api_key'] ?? '')),
            'steadfast_secret_key' => trim((string) ($validated['steadfast_secret_key'] ?? '')),
            'pathao_enabled' => $request->boolean('pathao_enabled'),
            'pathao_sandbox' => $request->boolean('pathao_sandbox'),
            'pathao_client_id' => trim((string) ($validated['pathao_client_id'] ?? '')),
            'pathao_client_secret' => trim((string) ($validated['pathao_client_secret'] ?? '')),
            'pathao_username' => trim((string) ($validated['pathao_username'] ?? '')),
            'pathao_password' => trim((string) ($validated['pathao_password'] ?? '')),
            'pathao_store_id' => trim((string) ($validated['pathao_store_id'] ?? '')),
            'pathao_default_city_id' => trim((string) ($validated['pathao_default_city_id'] ?? '1')) ?: '1',
            'pathao_default_zone_id' => trim((string) ($validated['pathao_default_zone_id'] ?? '1')) ?: '1',
        ];

        $settingService->setMany($payload);

        return redirect()->back()->with('success', 'Courier API settings saved successfully.');
    }

    public function testSteadfast(Request $request, SteadfastCourierService $steadfast): JsonResponse
    {
        $request->validate([
            'steadfast_api_key' => ['required', 'string'],
            'steadfast_secret_key' => ['required', 'string'],
        ]);

        $result = $steadfast->testConnection(
            (string) $request->input('steadfast_api_key'),
            (string) $request->input('steadfast_secret_key')
        );

        return response()->json($result, $result['ok'] ? 200 : 422);
    }

    public function testPathao(Request $request, PathaoCourierService $pathao): JsonResponse
    {
        $request->validate([
            'pathao_client_id' => ['required', 'string'],
            'pathao_client_secret' => ['required', 'string'],
            'pathao_username' => ['required', 'string'],
            'pathao_password' => ['required', 'string'],
            'pathao_sandbox' => ['nullable', 'boolean'],
        ]);

        $result = $pathao->testConnection(
            (string) $request->input('pathao_client_id'),
            (string) $request->input('pathao_client_secret'),
            (string) $request->input('pathao_username'),
            (string) $request->input('pathao_password'),
            $request->boolean('pathao_sandbox')
        );

        return response()->json($result, $result['ok'] ? 200 : 422);
    }
}
