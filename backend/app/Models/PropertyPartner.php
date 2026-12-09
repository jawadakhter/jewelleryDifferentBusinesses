<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * One person's part in one property: the share they agreed to pay and the payments they made.
 */
class PropertyPartner extends Model
{
    /** @use HasFactory<\Database\Factories\PropertyPartnerFactory> */
    use HasFactory;

    public const STATUS_PAID = 'paid';

    public const STATUS_PARTIAL = 'partial';

    public const STATUS_UNPAID = 'unpaid';

    protected $fillable = [
        'person_id',
        'share_amount',
    ];

    protected function casts(): array
    {
        return [
            'share_amount' => 'integer',
        ];
    }

    public function property(): BelongsTo
    {
        return $this->belongsTo(Property::class);
    }

    public function person(): BelongsTo
    {
        return $this->belongsTo(Person::class);
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }

    /**
     * Total paid so far. Uses withSum('payments as paid_total') when the query added it.
     */
    public function paidAmount(): int
    {
        if (array_key_exists('paid_total', $this->attributes)) {
            return (int) $this->attributes['paid_total'];
        }

        return (int) $this->payments->sum('amount');
    }

    public function remainingAmount(): int
    {
        return max($this->share_amount - $this->paidAmount(), 0);
    }

    public function extraAmount(): int
    {
        return max($this->paidAmount() - $this->share_amount, 0);
    }

    public function paymentStatus(): string
    {
        $paid = $this->paidAmount();

        if ($paid <= 0) {
            return self::STATUS_UNPAID;
        }

        return $paid >= $this->share_amount ? self::STATUS_PAID : self::STATUS_PARTIAL;
    }
}
