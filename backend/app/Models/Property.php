<?php

namespace App\Models;

use App\Enums\PropertyType;
use Database\Factories\PropertyFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Property extends Model
{
    /** @use HasFactory<PropertyFactory> */
    use HasFactory;

    protected $fillable = [
        'type',
        'title',
        'location',
        'size',
        'total_price',
        'purchase_date',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'type' => PropertyType::class,
            'total_price' => 'integer',
            'purchase_date' => 'date',
        ];
    }

    public function partners(): HasMany
    {
        return $this->hasMany(PropertyPartner::class);
    }

    public function payments(): HasManyThrough
    {
        return $this->hasManyThrough(Payment::class, PropertyPartner::class);
    }

    /** The sale of this property, once it has been sold. */
    public function sale(): HasOne
    {
        return $this->hasOne(Sale::class);
    }

    /**
     * Money totals for this property. Needs the "partners" relation loaded.
     *
     * @return array<string, int>
     */
    public function totals(): array
    {
        $shares = (int) $this->partners->sum('share_amount');
        $paid = (int) $this->partners->sum(fn (PropertyPartner $p) => $p->paidAmount());

        return [
            'partners_count' => $this->partners->count(),
            'shares_total' => $shares,
            'paid_total' => $paid,
            // Part of the price that has not been paid yet. This is not the sum of what
            // each partner still owes: a partner who paid more than their share, or a part
            // of the price that no partner has taken on, makes the two numbers differ.
            'pending_total' => max($this->total_price - $paid, 0),
            // Part of the price that no partner has taken on yet.
            'unassigned_amount' => max($this->total_price - $shares, 0),
            // Shares that add up to more than the price.
            'over_assigned_amount' => max($shares - $this->total_price, 0),
        ];
    }
}
