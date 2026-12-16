<?php

namespace App\Http\Controllers\Api;

use App\Enums\PropertyType;
use App\Http\Controllers\Controller;
use App\Http\Resources\SaleResource;
use App\Models\Property;
use App\Models\Sale;
use App\Support\Cnic;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class SaleController extends Controller
{
    private const MAX_AMOUNT = 999_999_999_999;

    /** Field names in error messages, in the words the screens use. */
    private const ATTRIBUTES = [
        'property_id' => 'property',
        'property_type' => 'type',
        'property_title' => 'property name',
        'property_location' => 'location',
        'property_size' => 'size',
        'owner_name' => "owner's name",
        'owner_phone' => "owner's phone",
        'owner_cnic' => "owner's CNIC",
        'sold_on' => 'date of sale',
        'sale_price' => 'sale price',
        'buyer_name' => "buyer's name",
        'buyer_phone' => "buyer's phone",
        'buyer_cnic' => "buyer's CNIC",
        'seller_commission' => 'commission from the seller',
        'buyer_commission' => 'commission from the buyer',
        'costs' => 'other costs',
    ];

    /**
     * Every sale, newest first, with its money worked out.
     */
    public function index(): AnonymousResourceCollection
    {
        $sales = Sale::query()
            ->withBreakdown()
            ->orderByDesc('sold_on')
            ->orderByDesc('id')
            ->get();

        return SaleResource::collection($sales);
    }

    /**
     * Record a sale. kind "own": one of our properties (property_id). kind "other":
     * someone else's property that we only sold for them (property_* and owner_* fields).
     */
    public function store(Request $request): SaleResource
    {
        $sale = Sale::create($this->validated($request));

        return $this->show($sale);
    }

    /**
     * One sale, with the money the buyer paid and the money given back to the partners.
     */
    public function show(Sale $sale): SaleResource
    {
        $sale->load([
            'property.partners' => fn ($partners) => $partners->withSum('payments as paid_total', 'amount')->orderBy('id'),
            'property.partners.person',
            'payouts' => fn ($payouts) => $payouts->orderByDesc('paid_on')->orderByDesc('id'),
            'receipts' => fn ($receipts) => $receipts->orderByDesc('received_on')->orderByDesc('id'),
        ]);

        return new SaleResource($sale);
    }

    /**
     * Change the details of a sale. Which property was sold cannot be changed: delete the
     * sale and record it again for that.
     */
    public function update(Request $request, Sale $sale): SaleResource
    {
        $sale->update($this->validated($request, $sale));

        return $this->show($sale->fresh());
    }

    /**
     * Deletes the sale with the money received and given back. The property stays.
     */
    public function destroy(Sale $sale): Response
    {
        $sale->delete();

        return response()->noContent();
    }

    /**
     * @return array<string, mixed> the fields to save on the sale
     */
    private function validated(Request $request, ?Sale $sale = null): array
    {
        $request->merge([
            'buyer_cnic' => Cnic::normalize($request->input('buyer_cnic')),
            'owner_cnic' => Cnic::normalize($request->input('owner_cnic')),
        ]);

        $own = $sale ? $sale->isOwnProperty() : $request->input('kind') === 'own';
        $property = $sale?->property ?? ($own ? Property::find((int) $request->input('property_id')) : null);

        $money = ['nullable', 'integer', 'min:0', 'max:'.self::MAX_AMOUNT];
        $phone = ['nullable', 'string', 'max:30', 'regex:/^[0-9+\-\s()]+$/'];
        $cnic = ['nullable', 'string', 'regex:'.Cnic::PATTERN];

        $soldOn = ['required', 'date'];
        if ($property?->purchase_date) {
            $soldOn[] = 'after_or_equal:'.$property->purchase_date->toDateString();
        }

        $rules = [
            'sold_on' => $soldOn,
            'sale_price' => ['required', 'integer', 'min:1', 'max:'.self::MAX_AMOUNT],
            'buyer_name' => ['required', 'string', 'max:255'],
            'buyer_phone' => $phone,
            'buyer_cnic' => $cnic,
            'seller_commission' => $money,
            'buyer_commission' => $money,
            'costs' => $money,
            'notes' => ['nullable', 'string', 'max:5000'],
        ];

        if (! $sale) {
            $rules['kind'] = ['required', Rule::in(['own', 'other'])];
        }

        if ($own && ! $sale) {
            $rules['property_id'] = ['required', 'integer', 'exists:properties,id', Rule::unique('sales', 'property_id')];
        }

        if (! $own) {
            $rules += [
                'property_type' => ['required', Rule::enum(PropertyType::class)],
                'property_title' => ['required', 'string', 'max:255'],
                'property_location' => ['nullable', 'string', 'max:255'],
                'property_size' => ['nullable', 'string', 'max:100'],
                'owner_name' => ['required', 'string', 'max:255'],
                'owner_phone' => $phone,
                'owner_cnic' => $cnic,
            ];
        }

        $data = $request->validate($rules, [
            'kind.required' => 'Choose whose property was sold.',
            'property_id.required' => 'Choose the property that was sold.',
            'property_id.unique' => 'This property has already been sold. Open its sale to change it.',
            'sold_on.after_or_equal' => 'The date of sale cannot be before the property was bought ('
                .$property?->purchase_date?->format('j M Y').').',
            'buyer_phone.regex' => 'The phone number can only have digits, spaces, +, - and brackets.',
            'owner_phone.regex' => 'The phone number can only have digits, spaces, +, - and brackets.',
            'buyer_cnic.regex' => Cnic::MESSAGE,
            'owner_cnic.regex' => Cnic::MESSAGE,
        ], self::ATTRIBUTES);

        foreach (['seller_commission', 'buyer_commission', 'costs'] as $field) {
            $data[$field] = (int) ($data[$field] ?? 0);
        }

        // What comes out of the sale price cannot be more than the price.
        if ($own && $data['sale_price'] < $data['seller_commission'] + $data['costs']) {
            throw ValidationException::withMessages([
                $data['costs'] > 0 ? 'costs' : 'seller_commission' => 'The commission from the seller and the other costs together cannot be more than the sale price.',
            ]);
        }

        if (! $own && $data['seller_commission'] > $data['sale_price']) {
            throw ValidationException::withMessages([
                'seller_commission' => 'The commission from the seller cannot be more than the sale price.',
            ]);
        }

        unset($data['kind']);

        if ($own) {
            // Our property: what it is and who owns it come from the property itself.
            return array_merge($data, array_fill_keys([
                'property_type', 'property_title', 'property_location', 'property_size', 'owner_name', 'owner_phone', 'owner_cnic',
            ], null));
        }

        return [...$data, 'property_id' => null];
    }
}
