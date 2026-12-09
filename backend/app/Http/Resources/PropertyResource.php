<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin \App\Models\Property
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
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}
