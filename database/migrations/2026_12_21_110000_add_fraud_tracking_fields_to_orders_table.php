<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->string('ip_address', 45)->nullable()->index()->after('admin_notes');
            $table->string('normalized_phone', 20)->nullable()->index()->after('ip_address');
            $table->string('address_hash', 64)->nullable()->index()->after('normalized_phone');
            $table->string('device_token', 64)->nullable()->index()->after('address_hash');
            $table->string('user_agent', 255)->nullable()->after('device_token');
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn([
                'ip_address',
                'normalized_phone',
                'address_hash',
                'device_token',
                'user_agent',
            ]);
        });
    }
};
