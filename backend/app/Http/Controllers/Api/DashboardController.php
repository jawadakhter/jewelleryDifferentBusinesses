<?php

namespace App\Http\Controllers\Api;

use App\Enums\PropertyType;
use App\Http\Controllers\Controller;
use App\Http\Resources\PaymentResource;
use App\Http\Resources\PropertyPartnerResource;
use App\Models\Payment;
use App\Models\Person;
use App\Models\Property;
use App\Models\PropertyPartner;
use App\Models\Sale;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    /**
     * Counts per property type, money totals, who still has to pay, the latest payments,
     * and the sales totals.
     */
    public function __invoke(): JsonResponse
    {
        $properties = Property::query()
            ->select(['id', 'type', 'total_price'])
            ->withSum('payments as paid_total', 'amount')
            ->get();

        $types = collect(PropertyType::cases())->mapWithKeys(function (PropertyType $type) use ($properties) {
            $ofType = $properties->where('type', $type);

            return [$type->value => [
                'count' => $ofType->count(),
                'value' => (int) $ofType->sum('total_price'),
            ]];
        });

        $partners = PropertyPartner::query()
            ->withSum('payments as paid_total', 'amount')
            ->with(['person', 'property'])
            ->get();

        $pendingPartners = $partners
            ->filter(fn (PropertyPartner $p) => $p->remainingAmount() > 0)
            ->sortByDesc(fn (PropertyPartner $p) => $p->remainingAmount())
            ->take(5)
            ->values();

        $recentPayments = Payment::query()
            ->with([
                'partner' => fn ($query) => $query->withSum('payments as paid_total', 'amount'),
                'partner.person',
                'partner.property',
            ])
            ->orderByDesc('paid_on')
            ->orderByDesc('id')
            ->take(5)
            ->get();

        $statusCounts = $partners->countBy(fn (PropertyPartner $p) => $p->paymentStatus());

        $sales = Sale::query()->withBreakdown()->get()->map(fn (Sale $sale) => $sale->breakdown()['summary'] + [
            'sale_price' => $sale->sale_price,
        ]);

        return response()->json([
            'types' => $types,
            'properties_count' => $properties->count(),
            'people_count' => Person::count(),
            'totals' => [
                'value' => (int) $properties->sum('total_price'),
                'collected' => (int) Payment::sum('amount'),
                // Same meaning as a property's pending_total: the unpaid part of each price.
                'pending' => (int) $properties->sum(fn (Property $p) => max($p->total_price - (int) $p->paid_total, 0)),
            ],
            'partner_status' => [
                PropertyPartner::STATUS_PAID => $statusCounts[PropertyPartner::STATUS_PAID] ?? 0,
                PropertyPartner::STATUS_PARTIAL => $statusCounts[PropertyPartner::STATUS_PARTIAL] ?? 0,
                PropertyPartner::STATUS_UNPAID => $statusCounts[PropertyPartner::STATUS_UNPAID] ?? 0,
            ],
            'pending_partners' => PropertyPartnerResource::collection($pendingPartners),
            'recent_payments' => PaymentResource::collection($recentPayments),
            'sales' => [
                'count' => $sales->count(),
                'sold_total' => (int) $sales->sum('sale_price'),
                // Profit or loss of our own properties that were sold (all owners together).
                'profit' => (int) $sales->sum('profit'),
                'commission' => (int) $sales->sum('commission_total'),
                'your_earning' => (int) $sales->sum('your_earning'),
                'to_receive' => (int) $sales->sum('to_receive'),
                'left_to_give' => (int) $sales->sum('left_to_give'),
            ],
        ]);
    }
}
