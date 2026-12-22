<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AbandonedCheckout extends Model
{
    use HasFactory;

    public const STATUS_ABANDONED = 'abandoned';
    public const STATUS_RECOVERED = 'recovered';

    protected $fillable = [
        'session_id',
        'source',
        'landing_page_id',
        'customer_name',
        'customer_phone',
        'shipping_address',
        'delivery_zone',
        'cart_items',
        'subtotal',
        'shipping_charge',
        'total_amount',
        'status',
        'recovered_order_id',
        'admin_note',
        'ip_address',
        'last_active_at',
        'recovered_at',
    ];

    protected function casts(): array
    {
        return [
            'cart_items' => 'array',
            'subtotal' => 'decimal:2',
            'shipping_charge' => 'decimal:2',
            'total_amount' => 'decimal:2',
            'last_active_at' => 'datetime',
            'recovered_at' => 'datetime',
        ];
    }

    public function recoveredOrder(): BelongsTo
    {
        return $this->belongsTo(Order::class, 'recovered_order_id');
    }
}
