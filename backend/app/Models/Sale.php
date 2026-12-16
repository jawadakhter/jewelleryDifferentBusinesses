<?php

namespace App\Models;

use App\Enums\PropertyType;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * A sold property: one of ours, whose money is shared out between its partners, or
 * someone else's, that we only sold for them and took commission on.
 *
 * How the money works, for one of our properties:
 * - The buyer pays the sale price, plus the buyer's commission if we took one.
 * - The owners' money is the sale price minus the commission from the seller's side and
 *   the other costs (transfer fee, tax, another dealer).
 * - Profit or loss = the owners' money minus what the property was bought for.
 * - Each partner owns the part of the property they agreed to pay for, so they get that
 *   part of the owners' money. A partner who did not pay all of their amount gets back
 *   that much less; one who paid extra gets the extra back.
 * - Any part of the price that no partner took on is ours ("own part").
 * - Our earning is the commission, plus the profit or loss of our own part.
 */
class Sale extends Model
{
    protected $fillable = [
        'property_id',
        'property_type',
        'property_title',
        'property_location',
        'property_size',
        'owner_name',
        'owner_phone',
        'owner_cnic',
        'sold_on',
        'sale_price',
        'buyer_name',
        'buyer_phone',
        'buyer_cnic',
        'seller_commission',
        'buyer_commission',
        'costs',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'property_type' => PropertyType::class,
            'sold_on' => 'date',
            'sale_price' => 'integer',
            'seller_commission' => 'integer',
            'buyer_commission' => 'integer',
            'costs' => 'integer',
        ];
    }

    public function property(): BelongsTo
    {
        return $this->belongsTo(Property::class);
    }

    /** Money the buyer has paid us (only for our own properties). */
    public function receipts(): HasMany
    {
        return $this->hasMany(SaleReceipt::class);
    }

    /** Money given back to the partners. */
    public function payouts(): HasMany
    {
        return $this->hasMany(SalePayout::class);
    }

    /**
     * Load what breakdown() needs.
     */
    public function scopeWithBreakdown(Builder $query): void
    {
        $query
            ->with([
                'property.partners' => fn ($partners) => $partners->withSum('payments as paid_total', 'amount')->orderBy('id'),
                'property.partners.person',
                'payouts' => fn ($payouts) => $payouts->orderByDesc('paid_on')->orderByDesc('id'),
            ])
            ->withSum('receipts as received_total', 'amount');
    }

    public function isOwnProperty(): bool
    {
        return $this->property_id !== null;
    }

    /** Total the buyer has paid so far. Uses withSum('receipts as received_total') when loaded. */
    public function receivedAmount(): int
    {
        if (array_key_exists('received_total', $this->attributes)) {
            return (int) $this->attributes['received_total'];
        }

        return (int) $this->receipts->sum('amount');
    }

    /**
     * The money of this sale worked out (see the class comment). Needs withBreakdown().
     *
     * @return array{summary: array<string, int|null>, partners: list<array<string, mixed>>, own_part: array<string, int>|null}
     */
    public function breakdown(): array
    {
        $commission = $this->seller_commission + $this->buyer_commission;
        $buyerTotal = $this->sale_price + $this->buyer_commission;

        if (! $this->isOwnProperty()) {
            return [
                'summary' => [
                    'buyer_total' => $buyerTotal,
                    'commission_total' => $commission,
                    // What the owner is left with: the price minus the commission we took from them.
                    'owners_money' => max($this->sale_price - $this->seller_commission, 0),
                    'purchase_price' => null,
                    'profit' => null,
                    'your_earning' => $commission - $this->costs,
                    'received' => null,
                    'to_receive' => null,
                    'partners_paid' => 0,
                    'gets_back' => 0,
                    'given_back' => 0,
                    'left_to_give' => 0,
                ],
                'partners' => [],
                'own_part' => null,
            ];
        }

        $property = $this->property;
        $partners = $property->partners->sortBy('id')->values();
        $price = $property->total_price;
        $sharesTotal = (int) $partners->sum('share_amount');
        $money = max($this->sale_price - $this->seller_commission - $this->costs, 0);
        $base = max($price, $sharesTotal, 1);

        $parts = $partners->map(fn (PropertyPartner $partner) => self::portion($money, $partner->share_amount, $base))->all();
        $ownPart = null;

        if ($partners->isNotEmpty() && $sharesTotal >= $price) {
            // All of the property belongs to the partners: hand out the rupees that the
            // rounding down left over, one each, from the first partner on.
            $left = $money - array_sum($parts);
            $takers = $partners->keys()->filter(fn (int $i) => $partners[$i]->share_amount > 0)->values();
            for ($n = 0; $left > 0 && $takers->isNotEmpty(); $n++, $left--) {
                $parts[$takers[$n % $takers->count()]]++;
            }
        } else {
            $ownMoney = $money - array_sum($parts);
            $ownCost = $price - $sharesTotal;
            $ownPart = ['cost' => $ownCost, 'sale_share' => $ownMoney, 'profit' => $ownMoney - $ownCost];
        }

        $givenBack = $this->payouts->groupBy('property_partner_id')->map(fn ($payouts) => (int) $payouts->sum('amount'));

        $lines = $partners->map(function (PropertyPartner $partner, int $i) use ($parts, $givenBack) {
            $paid = $partner->paidAmount();
            $profit = $parts[$i] - $partner->share_amount;
            $getsBack = $paid + $profit;
            $given = $givenBack[$partner->id] ?? 0;

            return [
                'partner_id' => $partner->id,
                'person_id' => $partner->person_id,
                'person' => $partner->person,
                'share' => $partner->share_amount, // what they agreed to pay
                'paid' => $paid,
                'unpaid' => $partner->remainingAmount(),
                'sale_share' => $parts[$i], // their part of the owners' money
                'profit' => $profit,
                'gets_back' => $getsBack, // below 0: they still owe that much
                'given_back' => $given,
                'left_to_give' => max($getsBack - $given, 0),
                'over_given' => max($given - max($getsBack, 0), 0),
            ];
        })->all();

        $received = $this->receivedAmount();

        return [
            'summary' => [
                'buyer_total' => $buyerTotal,
                'commission_total' => $commission,
                'owners_money' => $money,
                'purchase_price' => $price,
                'profit' => $money - $price,
                'your_earning' => $commission + ($ownPart['profit'] ?? 0),
                'received' => $received,
                'to_receive' => max($buyerTotal - $received, 0),
                'partners_paid' => array_sum(array_column($lines, 'paid')),
                'gets_back' => array_sum(array_map(fn (array $line) => max($line['gets_back'], 0), $lines)),
                'given_back' => array_sum(array_column($lines, 'given_back')),
                'left_to_give' => array_sum(array_column($lines, 'left_to_give')),
            ],
            'partners' => $lines,
            'own_part' => $ownPart,
        ];
    }

    /** The property's name, for ours and for someone else's. */
    public function propertyTitle(): string
    {
        return $this->property?->title ?? (string) $this->property_title;
    }

    /**
     * $money × $share ÷ $base, rounded down. Exact whole-number maths while the numbers
     * fit; only amounts in the trillions fall back to decimals.
     */
    private static function portion(int $money, int $share, int $base): int
    {
        if ($money === 0 || $share === 0) {
            return 0;
        }

        if ($money <= intdiv(PHP_INT_MAX, $share)) {
            return intdiv($money * $share, $base);
        }

        return (int) floor($money / $base * $share);
    }
}
