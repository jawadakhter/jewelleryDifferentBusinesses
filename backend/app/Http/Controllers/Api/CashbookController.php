<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use App\Models\SalePayout;
use App\Models\SaleReceipt;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Collection;

/**
 * Every rupee that came in or went out, newest first: partners paying for a property,
 * buyers paying for a sold property, and money given back to partners after a sale.
 */
class CashbookController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $payments = Payment::query()
            ->with(['partner.person:id,name,phone', 'partner.property:id,title'])
            ->get()
            ->map(fn (Payment $payment) => $this->entry(
                key: "payment-{$payment->id}",
                kind: 'payment',
                direction: 'in',
                amount: $payment->amount,
                date: $payment->paid_on->toDateString(),
                note: $payment->note,
                name: $payment->partner->person->name,
                personId: $payment->partner->person_id,
                propertyId: $payment->partner->property_id,
                propertyTitle: $payment->partner->property->title,
                saleId: null,
                createdAt: $payment->created_at?->toISOString(),
            ));

        $receipts = SaleReceipt::query()
            ->with('sale.property:id,title')
            ->get()
            ->map(fn (SaleReceipt $receipt) => $this->entry(
                key: "receipt-{$receipt->id}",
                kind: 'receipt',
                direction: 'in',
                amount: $receipt->amount,
                date: $receipt->received_on->toDateString(),
                note: $receipt->note,
                name: $receipt->sale->buyer_name,
                personId: null,
                propertyId: $receipt->sale->property_id,
                propertyTitle: $receipt->sale->propertyTitle(),
                saleId: $receipt->sale_id,
                createdAt: $receipt->created_at?->toISOString(),
            ));

        $payouts = SalePayout::query()
            ->with(['partner.person:id,name,phone', 'sale.property:id,title'])
            ->get()
            ->map(fn (SalePayout $payout) => $this->entry(
                key: "payout-{$payout->id}",
                kind: 'payout',
                direction: 'out',
                amount: $payout->amount,
                date: $payout->paid_on->toDateString(),
                note: $payout->note,
                name: $payout->partner->person->name,
                personId: $payout->partner->person_id,
                propertyId: $payout->sale->property_id,
                propertyTitle: $payout->sale->propertyTitle(),
                saleId: $payout->sale_id,
                createdAt: $payout->created_at?->toISOString(),
            ));

        /** @var Collection<int, array<string, mixed>> $entries */
        $entries = $payments->concat($receipts)->concat($payouts)
            ->sortBy([['date', 'desc'], ['created_at', 'desc']])
            ->values();

        return response()->json(['data' => $entries]);
    }

    /**
     * @return array<string, mixed>
     */
    private function entry(
        string $key,
        string $kind,
        string $direction,
        int $amount,
        string $date,
        ?string $note,
        string $name,
        ?int $personId,
        ?int $propertyId,
        string $propertyTitle,
        ?int $saleId,
        ?string $createdAt,
    ): array {
        return [
            'key' => $key,
            'kind' => $kind, // payment (partner paid), receipt (buyer paid), payout (given back)
            'direction' => $direction, // in or out
            'amount' => $amount,
            'date' => $date,
            'note' => $note,
            'name' => $name,
            'person_id' => $personId,
            'property_id' => $propertyId,
            'property_title' => $propertyTitle,
            'sale_id' => $saleId,
            'created_at' => $createdAt,
        ];
    }
}
