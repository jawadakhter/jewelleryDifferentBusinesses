<?php

namespace Database\Factories;

use App\Enums\PropertyType;
use App\Models\Property;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Property>
 */
class PropertyFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'type' => fake()->randomElement(PropertyType::cases()),
            'title' => 'Plot '.fake()->numberBetween(1, 500).', Block '.fake()->randomLetter(),
            'location' => fake()->city(),
            'size' => fake()->randomElement([80, 120, 200, 240, 400, 500]).' sq yd',
            'total_price' => fake()->numberBetween(10, 300) * 100_000,
            'purchase_date' => fake()->dateTimeBetween('-2 years')->format('Y-m-d'),
        ];
    }
}
