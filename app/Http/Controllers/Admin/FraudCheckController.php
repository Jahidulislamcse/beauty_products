<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\Fraud\FraudCheckService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FraudCheckController extends Controller
{
    public function check(Request $request, FraudCheckService $fraudCheckService): JsonResponse
    {
        $validated = $request->validate([
            'phone' => ['required', 'string', 'max:40'],
            'ip_address' => ['nullable', 'string', 'max:45'],
        ]);

        $result = $fraudCheckService->check(
            $validated['phone'],
            $validated['ip_address'] ?? null
        );

        return response()->json($result);
    }
}
