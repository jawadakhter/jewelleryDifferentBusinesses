<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\PaymentResource;
use App\Models\Payment;
use App\Models\PropertyPartner;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class PaymentController extends Controller
{
    /**
     * Record money a partner paid towards their share.
     */
    public function store(Request $request, PropertyPartner $partner): PaymentResource
    {
        $payment = $partner->payments()->create($request->validate([
            'amount' => ['required', 'integer', 'min:1', 'max:999999999999'],
            'paid_on' => ['required', 'date'],
            'note' => ['nullable', 'string', 'max:255'],
        ]));

        return new PaymentResource($payment);
    }

    public function destroy(Payment $payment): Response
    {
        $payment->delete();

        return response()->noContent();
    }
}
