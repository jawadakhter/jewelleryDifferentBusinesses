<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin \App\Models\Payment
 */
class PaymentResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'property_partner_id' => $this->property_partner_id,
            'amount' => $this->amount,
            'paid_on' => $this->paid_on->toDateString(),
            'note' => $this->note,
            'partner' => new PropertyPartnerResource($this->whenLoaded('partner')),
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}
