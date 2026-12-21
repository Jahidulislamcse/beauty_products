<?php

namespace App\Models;

use App\Support\UrlSanitizer;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LandingPage extends Model
{
    use HasFactory;

    protected $fillable = [
        'product_id',
        'title',
        'slug',
        'template',
        'accent_color',
        'hero_image_path',
        'package_heading',
        'packages',
        'why_heading',
        'why_points',
        'how_to_use_heading',
        'how_to_use_steps',
        'reviews',
        'form_title',
        'form_subtitle',
        'cta_text',
        'is_active',
    ];

    protected $appends = [
        'hero_image_url',
    ];

    protected function casts(): array
    {
        return [
            'packages' => 'array',
            'why_points' => 'array',
            'how_to_use_steps' => 'array',
            'reviews' => 'array',
            'is_active' => 'boolean',
        ];
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class, 'product_id');
    }

    public function getHeroImageUrlAttribute(): ?string
    {
        if (empty($this->hero_image_path)) {
            return null;
        }

        return UrlSanitizer::sanitize($this->hero_image_path);
    }
}
