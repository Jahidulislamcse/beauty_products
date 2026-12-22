<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('abandoned_checkouts', function (Blueprint $table) {
            $table->id();
            $table->string('session_id', 120)->index();
            $table->string('source', 40)->default('checkout'); // checkout | landing_page
            $table->unsignedBigInteger('landing_page_id')->nullable()->index();
            $table->string('customer_name')->nullable();
            $table->string('customer_phone', 40)->nullable()->index();
            $table->text('shipping_address')->nullable();
            $table->string('delivery_zone', 40)->default('inside_dhaka');
            $table->json('cart_items');
            $table->decimal('subtotal', 12, 2)->default(0);
            $table->decimal('shipping_charge', 12, 2)->default(0);
            $table->decimal('total_amount', 12, 2)->default(0);
            $table->string('status', 30)->default('abandoned')->index(); // abandoned | recovered
            $table->unsignedBigInteger('recovered_order_id')->nullable()->index();
            $table->text('admin_note')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->timestamp('last_active_at')->nullable()->index();
            $table->timestamp('recovered_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('abandoned_checkouts');
    }
};
