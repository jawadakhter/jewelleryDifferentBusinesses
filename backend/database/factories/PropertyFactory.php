<?php

namespace Database\Factories;

use App\Enums\PropertyType;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\Property>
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
            'size' => fake()->numberBetween(3, 20).' Marla',
            'total_price' => fake()->numberBetween(10, 300) * 100_000,
            'purchase_date' => fake()->dateTimeBetween('-2 years')->format('Y-m-d'),
        ];
    }
}
