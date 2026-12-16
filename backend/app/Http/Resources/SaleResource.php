<?php

namespace App\Http\Resources;

use App\Models\Sale;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * A sale with its money worked out. Load it with Sale::withBreakdown().
 *
 * @mixin Sale
 */
class SaleResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $breakdown = $this->resource->breakdown();
        $property = $this->property;

        return [
            'id' => $this->id,
            'kind' => $property ? 'own' : 'other', // our property, or someone else's
            // The same shape for both kinds; someone else's property has no id or purchase.
            'property' => $property ? [
                'id' => $property->id,
                'type' => $property->type->value,
                'type_label' => $property->type->label(),
                'title' => $property->title,
                'location' => $property->location,
                'size' => $property->size,
                'purchase_price' => $property->total_price,
                'purchase_date' => $property->purchase_date?->toDateString(),
            ] : [
                'id' => null,
                'type' => $this->property_type?->value,
                'type_label' => $this->property_type?->label(),
                'title' => $this->property_title,
                'location' => $this->property_location,
                'size' => $this->property_size,
                'purchase_price' => null,
                'purchase_date' => null,
            ],
            'owner' => $property ? null : [
                'name' => $this->owner_name,
                'phone' => $this->owner_phone,
                'cnic' => $this->owner_cnic,
            ],
            'buyer' => [
                'name' => $this->buyer_name,
                'phone' => $this->buyer_phone,
                'cnic' => $this->buyer_cnic,
            ],
            'sold_on' => $this->sold_on->toDateString(),
            'sale_price' => $this->sale_price,
            'seller_commission' => $this->seller_commission,
            'buyer_commission' => $this->buyer_commission,
            'costs' => $this->costs,
            'notes' => $this->notes,
            'summary' => $breakdown['summary'],
            'partners' => array_map(
                fn (array $line) => ['person' => new PersonResource($line['person'])] + $line,
                $breakdown['partners'],
            ),
            'own_part' => $breakdown['own_part'],
            // The lists of money in and out are only sent on the sale's own page, which
            // loads the receipts.
            'receipts' => SaleReceiptResource::collection($this->whenLoaded('receipts')),
            'payouts' => $this->when($this->relationLoaded('receipts'), fn () => SalePayoutResource::collection($this->payouts)),
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}
