<?php

namespace App\Http\Controllers\Api;

use App\Enums\PropertyType;
use App\Http\Controllers\Controller;
use App\Http\Resources\PropertyResource;
use App\Models\Property;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;

class PropertyController extends Controller
{
    /**
     * All properties, newest first, with their partners and money totals.
     */
    public function index(): AnonymousResourceCollection
    {
        $properties = Property::query()
            ->with([
                'partners' => fn ($query) => $query->withSum('payments as paid_total', 'amount')->orderBy('id'),
                'partners.person',
                'sale',
            ])
            ->latest()
            ->latest('id')
            ->get();

        return PropertyResource::collection($properties);
    }

    public function store(Request $request): PropertyResource
    {
        $property = Property::create($request->validate($this->rules()));

        return new PropertyResource($property->load('partners'));
    }

    /**
     * One property with every partner and all their payments.
     */
    public function show(Property $property): PropertyResource
    {
        $property->load([
            'partners' => fn ($query) => $query->orderBy('id'),
            'partners.person',
            'partners.payments' => fn ($query) => $query->orderByDesc('paid_on')->orderByDesc('id'),
            'sale',
        ]);

        return new PropertyResource($property);
    }

    public function update(Request $request, Property $property): PropertyResource
    {
        $property->update($request->validate($this->rules()));

        return $this->show($property);
    }

    /**
     * Deletes the property together with its partners, their payments, and its sale.
     */
    public function destroy(Property $property): Response
    {
        $property->delete();

        return response()->noContent();
    }

    /**
     * @return array<string, mixed>
     */
    private function rules(): array
    {
        return [
            'type' => ['required', Rule::enum(PropertyType::class)],
            'title' => ['required', 'string', 'max:255'],
            'location' => ['nullable', 'string', 'max:255'],
            'size' => ['nullable', 'string', 'max:100'],
            'total_price' => ['required', 'integer', 'min:1', 'max:999999999999'],
            'purchase_date' => ['nullable', 'date'],
            'notes' => ['nullable', 'string', 'max:5000'],
        ];
    }
}
