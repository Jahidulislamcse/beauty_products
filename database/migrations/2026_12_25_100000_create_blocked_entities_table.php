<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('blocked_entities', function (Blueprint $table) {
            $table->id();
            $table->string('type', 20)->index(); // phone | ip | device
            $table->string('value', 191);
            $table->string('reason', 255)->nullable();
            $table->unsignedBigInteger('blocked_by')->nullable();
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();

            $table->unique(['type', 'value']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('blocked_entities');
    }
};
