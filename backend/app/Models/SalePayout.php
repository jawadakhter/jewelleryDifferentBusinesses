<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Money handed back to a partner from the sale of their property.
 */
class SalePayout extends Model
{
    protected $fillable = [
        'property_partner_id',
        'amount',
        'paid_on',
        'note',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'integer',
            'paid_on' => 'date',
        ];
    }

    public function sale(): BelongsTo
    {
        return $this->belongsTo(Sale::class);
    }

    public function partner(): BelongsTo
    {
        return $this->belongsTo(PropertyPartner::class, 'property_partner_id');
    }
}
