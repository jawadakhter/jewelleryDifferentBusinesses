<?php

namespace App\Http\Resources;

use App\Models\PropertyPartner;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin \App\Models\Person
 */
class PersonResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'phone' => $this->phone,
            'cnic' => $this->cnic,
            'photo_url' => $this->imageUrl($this->photo_path),
            'cnic_front_url' => $this->imageUrl($this->cnic_front_path),
            'cnic_back_url' => $this->imageUrl($this->cnic_back_path),

            // Added by the people list query.
            'properties_count' => $this->whenHas('properties_count', fn ($value) => (int) $value),
            'share_total' => $this->whenHas('share_total', fn ($value) => (int) $value),
            'paid_total' => $this->whenHas('paid_total', fn ($value) => (int) $value),

            // Added on the person's own page.
            'partnerships' => PropertyPartnerResource::collection($this->whenLoaded('partnerships')),
            'summary' => $this->when($this->relationLoaded('partnerships'), fn () => [
                'properties_count' => $this->partnerships->count(),
                'share_total' => (int) $this->partnerships->sum('share_amount'),
                'paid_total' => (int) $this->partnerships->sum(fn (PropertyPartner $p) => $p->paidAmount()),
                'pending_total' => (int) $this->partnerships->sum(fn (PropertyPartner $p) => $p->remainingAmount()),
            ]),

            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}
