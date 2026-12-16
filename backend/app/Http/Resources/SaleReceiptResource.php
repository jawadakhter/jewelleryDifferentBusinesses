<?php

namespace App\Http\Resources;

use App\Models\SaleReceipt;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin SaleReceipt
 */
class SaleReceiptResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'sale_id' => $this->sale_id,
            'amount' => $this->amount,
            'received_on' => $this->received_on->toDateString(),
            'note' => $this->note,
        ];
    }
}
