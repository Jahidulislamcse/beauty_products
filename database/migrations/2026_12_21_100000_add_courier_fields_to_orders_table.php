<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->string('courier_provider', 50)->nullable()->index()->after('admin_notes');
            $table->string('courier_consignment_id', 100)->nullable()->index()->after('courier_provider');
            $table->string('courier_tracking_code', 100)->nullable()->after('courier_consignment_id');
            $table->string('courier_status', 100)->nullable()->after('courier_tracking_code');
            $table->json('courier_response')->nullable()->after('courier_status');
            $table->timestamp('courier_dispatched_at')->nullable()->after('courier_response');
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn([
                'courier_provider',
                'courier_consignment_id',
                'courier_tracking_code',
                'courier_status',
                'courier_response',
                'courier_dispatched_at',
            ]);
        });
    }
};
