<?php

namespace Database\Seeders;

use App\Enums\PropertyType;
use App\Models\Person;
use App\Models\Property;
use Illuminate\Database\Seeder;

/**
 * Sample people, properties and payments to try the portal with.
 * Not run by default: php artisan db:seed --class=DemoSeeder
 */
class DemoSeeder extends Seeder
{
    public function run(): void
    {
        $people = collect([
            ['Ahmed Raza', '0300-0000001'],
            ['Bilal Khan', '0301-0000002'],
            ['Usman Tariq', null],
            ['Hamza Ali', '0333-0000004'],
            ['Saad Iqbal', '0345-0000005'],
            ['Fahad Malik', null],
            ['Imran Shah', '0321-0000007'],
            ['Zain Abbas', '0312-0000008'],
        ])->map(fn (array $row) => Person::create(['name' => $row[0], 'phone' => $row[1]]));

        // A plot bought by 5 people with equal shares.
        $this->addProperty(
            [
                'type' => PropertyType::Plot,
                'title' => 'Plot 12, Block C',
                'location' => 'Gulshan-e-Iqbal, Karachi',
                'size' => '240 sq yd',
                'total_price' => 5_000_000,
                'purchase_date' => now()->subMonths(5)->toDateString(),
                'notes' => 'Possession expected next year.',
            ],
            $people->take(5),
            [1_000_000, 1_000_000, 1_000_000, 1_000_000, 1_000_000],
            [[600_000, 400_000], [1_000_000], [600_000], [250_000], []],
        );

        // A house bought by all 8 people.
        $this->addProperty(
            [
                'type' => PropertyType::House,
                'title' => 'House 45, Street 7',
                'location' => 'DHA Phase 6, Karachi',
                'size' => '500 sq yd',
                'total_price' => 24_000_000,
                'purchase_date' => now()->subMonths(2)->toDateString(),
            ],
            $people,
            array_fill(0, 8, 3_000_000),
            [[3_000_000], [1_500_000, 1_500_000], [2_000_000], [3_000_000], [], [1_000_000], [3_000_000], [500_000]],
        );

        // A shop where part of the price is not assigned to anyone yet.
        $this->addProperty(
            [
                'type' => PropertyType::Shop,
                'title' => 'Shop 3, Main Market',
                'location' => 'Saddar, Karachi',
                'size' => '250 sq ft',
                'total_price' => 3_500_000,
                'purchase_date' => now()->subWeeks(3)->toDateString(),
            ],
            $people->slice(2, 3),
            [1_500_000, 1_000_000, 500_000],
            [[1_500_000], [400_000], []],
        );
    }

    /**
     * @param  iterable<Person>  $partners
     * @param  list<int>  $shares
     * @param  list<list<int>>  $payments
     */
    private function addProperty(array $attributes, iterable $partners, array $shares, array $payments): void
    {
        $property = Property::create($attributes);

        foreach (array_values(collect($partners)->all()) as $index => $person) {
            $partner = $property->partners()->create([
                'person_id' => $person->id,
                'share_amount' => $shares[$index],
            ]);

            foreach ($payments[$index] as $number => $amount) {
                $partner->payments()->create([
                    'amount' => $amount,
                    'paid_on' => now()->subDays(40 - $number * 20 - $index)->toDateString(),
                    'note' => $number === 0 ? 'Cash' : 'Bank transfer',
                ]);
            }
        }
    }
}
