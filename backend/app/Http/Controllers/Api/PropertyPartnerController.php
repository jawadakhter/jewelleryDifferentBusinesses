<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\PropertyPartnerResource;
use App\Models\Property;
use App\Models\PropertyPartner;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class PropertyPartnerController extends Controller
{
    /** Field names in error messages, in the words the screens use. */
    private const ATTRIBUTES = ['share_amount' => 'amount to pay', 'person_id' => 'person'];

    /**
     * Add a person to a property with the amount they agreed to pay.
     */
    public function store(Request $request, Property $property): PropertyPartnerResource
    {
        $data = $request->validate([
            'person_id' => [
                'required',
                'integer',
                'exists:people,id',
                Rule::unique('property_partners')->where('property_id', $property->id),
            ],
            'share_amount' => ['required', 'integer', 'min:0', 'max:999999999999'],
        ], [
            'person_id.unique' => 'This person is already a partner in this property.',
        ], self::ATTRIBUTES);

        $partner = $property->partners()->create($data);

        return new PropertyPartnerResource($partner->load('person', 'payments'));
    }

    /**
     * Change the amount a partner agreed to pay.
     */
    public function update(Request $request, PropertyPartner $partner): PropertyPartnerResource
    {
        $partner->update($request->validate([
            'share_amount' => ['required', 'integer', 'min:0', 'max:999999999999'],
        ], [], self::ATTRIBUTES));

        return new PropertyPartnerResource($partner->load('person', 'payments'));
    }

    /**
     * Remove a partner from the property. Their payments are deleted too.
     */
    public function destroy(PropertyPartner $partner): Response
    {
        $partner->delete();

        return response()->noContent();
    }

    /**
     * Divide the price equally between all partners.
     * Leftover rupees (when it does not divide exactly) go to the first partners.
     */
    public function splitEqually(Property $property): Response
    {
        $partners = $property->partners()->orderBy('id')->get();

        if ($partners->isEmpty()) {
            throw ValidationException::withMessages([
                'partners' => 'Add partners before dividing the price.',
            ]);
        }

        $base = intdiv($property->total_price, $partners->count());
        $leftover = $property->total_price % $partners->count();

        DB::transaction(function () use ($partners, $base, $leftover) {
            foreach ($partners->values() as $index => $partner) {
                $partner->update(['share_amount' => $base + ($index < $leftover ? 1 : 0)]);
            }
        });

        return response()->noContent();
    }
}
