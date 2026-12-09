<?php

namespace Database\Factories;

use App\Models\PropertyPartner;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\Payment>
 */
class PaymentFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'property_partner_id' => PropertyPartner::factory(),
            'amount' => fake()->numberBetween(1, 20) * 50_000,
            'paid_on' => fake()->dateTimeBetween('-1 year')->format('Y-m-d'),
            'note' => fake()->optional()->randomElement(['Cash', 'Bank transfer', 'Cheque']),
        ];
    }
}
