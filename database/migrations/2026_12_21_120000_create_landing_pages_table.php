<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('landing_pages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->string('title');
            $table->string('slug')->unique();
            $table->string('accent_color', 20)->default('#ea580c');
            $table->string('hero_image_path')->nullable();
            $table->string('package_heading')->default('পণ্য বাছুন');
            $table->json('packages')->nullable();
            $table->string('why_heading')->nullable();
            $table->json('why_points')->nullable();
            $table->string('how_to_use_heading')->nullable();
            $table->json('how_to_use_steps')->nullable();
            $table->json('reviews')->nullable();
            $table->string('form_title')->default('নিচের ফর্মটি পূরণ করে অর্ডার করুন');
            $table->string('form_subtitle')->default('পণ্য পেয়ে টাকা দিন - ক্যাশ অন ডেলিভারি');
            $table->string('cta_text')->default('অর্ডার করুন');
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('landing_pages');
    }
};
