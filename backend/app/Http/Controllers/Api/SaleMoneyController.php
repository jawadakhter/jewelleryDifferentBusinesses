<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\SalePayoutResource;
use App\Http\Resources\SaleReceiptResource;
use App\Models\Sale;
use App\Models\SalePayout;
use App\Models\SaleReceipt;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * Money that moves after a sale of one of our properties: what the buyer pays us, and
 * what we give back to the partners.
 */
class SaleMoneyController extends Controller
{
    /**
     * Record money the buyer paid (token money, or the rest of the price).
     */
    public function storeReceipt(Request $request, Sale $sale): SaleReceiptResource
    {
        $this->ensureOwnProperty($sale);

        $data = $request->validate([
            'amount' => ['required', 'integer', 'min:1', 'max:999999999999'],
            'received_on' => ['required', 'date'],
            'note' => ['nullable', 'string', 'max:255'],
        ], [], ['received_on' => 'date']);

        $summary = Sale::withBreakdown()->findOrFail($sale->id)->breakdown()['summary'];

        if ($data['amount'] > $summary['to_receive']) {
            throw ValidationException::withMessages([
                'amount' => $summary['to_receive'] > 0
                    ? 'The buyer has only '.self::rupees($summary['to_receive']).' left to pay.'
                    : 'The buyer has already paid everything.',
            ]);
        }

        return new SaleReceiptResource($sale->receipts()->create($data));
    }

    public function destroyReceipt(SaleReceipt $receipt): Response
    {
        $receipt->delete();

        return response()->noContent();
    }

    /**
     * Record money given back to a partner from the sale.
     */
    public function storePayout(Request $request, Sale $sale): SalePayoutResource
    {
        $this->ensureOwnProperty($sale);

        $data = $request->validate([
            'property_partner_id' => [
                'required',
                'integer',
                Rule::exists('property_partners', 'id')->where('property_id', $sale->property_id),
            ],
            'amount' => ['required', 'integer', 'min:1', 'max:999999999999'],
            'paid_on' => ['required', 'date'],
            'note' => ['nullable', 'string', 'max:255'],
        ], [
            'property_partner_id.exists' => 'Choose a partner of this property.',
        ], [
            'property_partner_id' => 'partner',
            'paid_on' => 'date',
        ]);

        $line = collect(Sale::withBreakdown()->findOrFail($sale->id)->breakdown()['partners'])
            ->firstWhere('partner_id', $data['property_partner_id']);

        if ($data['amount'] > $line['left_to_give']) {
            throw ValidationException::withMessages([
                'amount' => $line['left_to_give'] > 0
                    ? $line['person']->name.' is to get only '.self::rupees($line['left_to_give']).' more.'
                    : $line['person']->name.' has nothing more to get from this sale.',
            ]);
        }

        return new SalePayoutResource($sale->payouts()->create($data));
    }

    public function destroyPayout(SalePayout $payout): Response
    {
        $payout->delete();

        return response()->noContent();
    }

    private function ensureOwnProperty(Sale $sale): void
    {
        if (! $sale->isOwnProperty()) {
            throw ValidationException::withMessages([
                'amount' => 'This was someone else\'s property. Only the commission is kept for it.',
            ]);
        }
    }

    /** 1500000 -> "Rs 1,500,000" */
    private static function rupees(int $amount): string
    {
        return 'Rs '.number_format($amount);
    }
}
