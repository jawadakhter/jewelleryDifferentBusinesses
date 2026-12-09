<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin \App\Models\PropertyPartner
 */
class PropertyPartnerResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'property_id' => $this->property_id,
            'person_id' => $this->person_id,
            'share_amount' => $this->share_amount,
            'paid_amount' => $this->paidAmount(),
            'remaining_amount' => $this->remainingAmount(),
            'extra_amount' => $this->extraAmount(),
            'status' => $this->paymentStatus(), // paid, partial or unpaid
            'person' => new PersonResource($this->whenLoaded('person')),
            'property' => new PropertyResource($this->whenLoaded('property')),
            'payments' => PaymentResource::collection($this->whenLoaded('payments')),
        ];
    }
}
