<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Money the buyer paid for one of our properties.
 */
class SaleReceipt extends Model
{
    protected $fillable = [
        'amount',
        'received_on',
        'note',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'integer',
            'received_on' => 'date',
        ];
    }

    public function sale(): BelongsTo
    {
        return $this->belongsTo(Sale::class);
    }
}
