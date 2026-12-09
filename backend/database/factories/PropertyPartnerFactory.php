<?php

namespace Database\Factories;

use App\Models\Person;
use App\Models\Property;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\PropertyPartner>
 */
class PropertyPartnerFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'property_id' => Property::factory(),
            'person_id' => Person::factory(),
            'share_amount' => fake()->numberBetween(1, 50) * 100_000,
        ];
    }
}
