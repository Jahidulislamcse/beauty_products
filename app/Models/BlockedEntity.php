<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class BlockedEntity extends Model
{
    use HasFactory;

    public const TYPE_PHONE = 'phone';
    public const TYPE_IP = 'ip';
    public const TYPE_DEVICE = 'device';

    protected $fillable = [
        'type',
        'value',
        'reason',
        'blocked_by',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
        ];
    }
}
