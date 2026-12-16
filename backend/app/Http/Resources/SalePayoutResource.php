<?php

namespace App\Http\Resources;

use App\Models\SalePayout;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin SalePayout
 */
class SalePayoutResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'sale_id' => $this->sale_id,
            'property_partner_id' => $this->property_partner_id,
            'amount' => $this->amount,
            'paid_on' => $this->paid_on->toDateString(),
            'note' => $this->note,
        ];
    }
}
