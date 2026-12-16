<?php

namespace App\Http\Resources;

use App\Models\Property;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Property
 */
class PropertyResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'type' => $this->type->value,
            'type_label' => $this->type->label(),
            'title' => $this->title,
            'location' => $this->location,
            'size' => $this->size,
            'total_price' => $this->total_price,
            'purchase_date' => $this->purchase_date?->toDateString(),
            'notes' => $this->notes,
            // Totals need the partners, so they are only sent when partners were loaded.
            'totals' => $this->when($this->relationLoaded('partners'), fn () => $this->resource->totals()),
            'partners' => PropertyPartnerResource::collection($this->whenLoaded('partners')),
            // null while the property is not sold.
            'sale' => $this->whenLoaded('sale', fn () => [
                'id' => $this->sale->id,
                'sold_on' => $this->sale->sold_on->toDateString(),
                'sale_price' => $this->sale->sale_price,
                'buyer_name' => $this->sale->buyer_name,
            ]),
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}
