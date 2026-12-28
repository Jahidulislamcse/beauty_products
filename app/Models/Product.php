<?php

namespace App\Models;

use App\Support\UrlSanitizer;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Product extends Model
{
    use HasFactory;

    protected $table = 'products';

    protected $fillable = [
        'category_id',
        'brand_id',
        'name',
        'slug',
        'sku',
        'short_description',
        'description',
        'how_to_use',
        'base_price',
        'sale_price',
        'cost_price',
        'quantity_tiers',
        'stock_quantity',
        'low_stock_threshold',
        'is_active',
        'is_featured',
        'is_new_arrival',
        'meta_title',
        'meta_description',
    ];

    protected $appends = [
        'effective_price',
        'is_on_sale',
        'primary_image_url',
    ];

    protected function casts(): array
    {
        return [
            'base_price' => 'float',
            'sale_price' => 'float',
            'cost_price' => 'float',
            'quantity_tiers' => 'array',
            'stock_quantity' => 'integer',
            'low_stock_threshold' => 'integer',
            'is_active' => 'boolean',
            'is_featured' => 'boolean',
            'is_new_arrival' => 'boolean',
        ];
    }

    public function getTierPriceForQuantity(int $quantity): ?float
    {
        $tiers = $this->quantity_tiers;
        if (!is_array($tiers) || empty($tiers) || $quantity <= 1) {
            return null;
        }

        foreach ($tiers as $tier) {
            if ((int) ($tier['quantity'] ?? 0) === $quantity && isset($tier['price'])) {
                return max(0.0, (float) $tier['price']);
            }
        }

        return null;
    }

    /**
     * Relationship: Category
     */
    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class, 'category_id');
    }

    /**
     * Relationship: Brand
     */
    public function brand(): BelongsTo
    {
        return $this->belongsTo(Brand::class, 'brand_id');
    }

    /**
     * Relationship: All product images
     */
    public function images(): HasMany
    {
        return $this->hasMany(ProductImage::class, 'product_id')->orderBy('display_order');
    }

    /**
     * Relationship: Primary product image (prioritizes is_primary = true, falls back to display_order)
     */
    public function primaryImage(): HasOne
    {
        return $this->hasOne(ProductImage::class, 'product_id')->orderByDesc('is_primary')->orderBy('display_order');
    }

    /**
     * Relationship: Product variants
     */
    public function variants(): HasMany
    {
        return $this->hasMany(ProductVariant::class, 'product_id');
    }

    /**
     * Relationship: Inventory movements ledger
     */
    public function inventoryMovements(): HasMany
    {
        return $this->hasMany(InventoryMovement::class, 'product_id')->latest();
    }

    /**
     * Relationship: Damage logs
     */
    public function damageLogs(): HasMany
    {
        return $this->hasMany(DamageLog::class, 'product_id')->latest();
    }

    /**
     * Scope: Only active products
     */
    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    /**
     * Scope: Featured products
     */
    public function scopeFeatured(Builder $query): Builder
    {
        return $query->where('is_featured', true);
    }

    /**
     * Scope: Low stock items
     */
    public function scopeLowStock(Builder $query): Builder
    {
        return $query->whereColumn('stock_quantity', '<=', 'low_stock_threshold');
    }

    /**
     * Accessor: Get primary image URL safely without triggering lazy loading violations.
     */
    public function getPrimaryImageUrlAttribute(): ?string
    {
        if ($this->relationLoaded('primaryImage') && $this->primaryImage) {
            return UrlSanitizer::sanitize($this->primaryImage->image_url ?? $this->primaryImage->image_path);
        }

        if ($this->relationLoaded('images') && $this->images->isNotEmpty()) {
            $img = $this->images->firstWhere('is_primary', true) ?? $this->images->first();
            return UrlSanitizer::sanitize($img->image_url ?? $img->image_path);
        }

        return null;
    }

    /**
     * Accessor: Get final effective price
     */
    public function getEffectivePriceAttribute(): float
    {
        $salePrice = array_key_exists('sale_price', $this->attributes) ? $this->attributes['sale_price'] : null;
        $basePrice = array_key_exists('base_price', $this->attributes) ? (float) $this->attributes['base_price'] : 0.0;

        return ($salePrice !== null && (float) $salePrice > 0 && (float) $salePrice < $basePrice)
            ? (float) $salePrice
            : $basePrice;
    }

    /**
     * Accessor: Get price for storefront display
     */
    public function getPriceAttribute(): float
    {
        return $this->effective_price;
    }

    /**
     * Accessor: Calculate discount percentage if product is on sale.
     */
    public function getDiscountPercentageAttribute(): int
    {
        $base = array_key_exists('base_price', $this->attributes) ? (float) $this->attributes['base_price'] : 0.0;
        $sale = array_key_exists('sale_price', $this->attributes) && $this->attributes['sale_price'] !== null ? (float) $this->attributes['sale_price'] : null;

        if ($sale !== null && $sale > 0 && $sale < $base && $base > 0) {
            return (int) round((($base - $sale) / $base) * 100);
        }

        return 0;
    }

    /**
     * Accessor: Get compare at price for storefront display
     */
    public function getComparePriceAttribute(): ?float
    {
        return $this->is_on_sale
            ? (array_key_exists('base_price', $this->attributes) ? (float) $this->attributes['base_price'] : null)
            : null;
    }

    /**
     * Accessor: Check if on sale
     */
    public function getIsOnSaleAttribute(): bool
    {
        if (!array_key_exists('sale_price', $this->attributes) || !array_key_exists('base_price', $this->attributes)) {
            return false;
        }

        $salePrice = $this->attributes['sale_price'];
        $basePrice = (float) $this->attributes['base_price'];

        return $salePrice !== null && (float) $salePrice > 0 && (float) $salePrice < $basePrice;
    }

    /**
     * Relationship: Active bundles where this product is the main item.
     */
    public function bundles(): HasMany
    {
        return $this->hasMany(ProductBundle::class, 'main_product_id')->where('is_active', true)->orderBy('display_order');
    }

    /**
     * Relationship: Wishlist entries for this product.
     */
    public function wishlists(): HasMany
    {
        return $this->hasMany(Wishlist::class, 'product_id');
    }

    /**
     * Relationship: Back in stock notifications.
     */
    public function stockNotifications(): HasMany
    {
        return $this->hasMany(StockNotification::class, 'product_id');
    }
}
