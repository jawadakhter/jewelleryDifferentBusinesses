<?php

namespace Database\Seeders;

use App\Enums\PropertyType;
use App\Models\Person;
use App\Models\Property;
use App\Models\Sale;
use Illuminate\Database\Seeder;

/**
 * Three sample sales in Karachi to try the Sales module with: a plot of 5 partners sold
 * at a profit, a shop with no partners sold at a loss, and someone else's house sold for
 * them. Uses the people from DemoSeeder when they are there. Running it again adds nothing.
 * Not run by default: php artisan db:seed --class=DemoSalesSeeder
 */
class DemoSalesSeeder extends Seeder
{
    public function run(): void
    {
        if (Property::where('title', 'Plot 45, Block 13-D')->exists()) {
            return;
        }

        $partners = collect([
            ['Ahmed Raza', '0300-0000001'],
            ['Bilal Khan', '0301-0000002'],
            ['Usman Tariq', null],
            ['Hamza Ali', '0333-0000004'],
            ['Saad Iqbal', '0345-0000005'],
        ])->map(fn (array $row) => Person::firstOrCreate(['name' => $row[0]], ['phone' => $row[1]]));

        // 1. A plot bought by 5 partners for Rs 1 crore, sold for 1.25 crore. We took 1%
        //    commission from the sellers and 1% from the buyer.
        $plot = Property::create([
            'type' => PropertyType::Plot,
            'title' => 'Plot 45, Block 13-D',
            'location' => 'Gulshan-e-Iqbal, Karachi',
            'size' => '120 sq yd',
            'total_price' => 10_000_000,
            'purchase_date' => now()->subMonths(14)->toDateString(),
        ]);
        $paid = [2_000_000, 2_000_000, 2_000_000, 2_000_000, 1_500_000];
        $plotPartners = $partners->values()->map(function (Person $person, int $i) use ($plot, $paid) {
            $partner = $plot->partners()->create(['person_id' => $person->id, 'share_amount' => 2_000_000]);
            $partner->payments()->create([
                'amount' => $paid[$i],
                'paid_on' => now()->subMonths(14)->addDays($i)->toDateString(),
                'note' => 'Cash',
            ]);

            return $partner;
        });

        $plotSale = Sale::create([
            'property_id' => $plot->id,
            'sold_on' => now()->subDays(20)->toDateString(),
            'sale_price' => 12_500_000,
            'buyer_name' => 'Kamran Ahmed',
            'buyer_phone' => '0321-5550101',
            'buyer_cnic' => '42201-1234567-1',
            'seller_commission' => 125_000,
            'buyer_commission' => 125_000,
            'costs' => 75_000,
            'notes' => 'Transfer fee Rs 75,000 paid from the sale money.',
        ]);
        $plotSale->receipts()->create(['amount' => 1_000_000, 'received_on' => now()->subDays(20)->toDateString(), 'note' => 'Token money (bayana)']);
        $plotSale->receipts()->create(['amount' => 11_625_000, 'received_on' => now()->subDays(10)->toDateString(), 'note' => 'The rest, by pay order']);
        $plotSale->payouts()->create([
            'property_partner_id' => $plotPartners[0]->id,
            'amount' => 2_460_000,
            'paid_on' => now()->subDays(8)->toDateString(),
            'note' => 'Cheque',
        ]);
        $plotSale->payouts()->create([
            'property_partner_id' => $plotPartners[1]->id,
            'amount' => 1_000_000,
            'paid_on' => now()->subDays(8)->toDateString(),
            'note' => 'Cash',
        ]);

        // 2. A shop with no partners (all ours), bought for 40 lakh and sold for 36 lakh.
        //    Commission was taken from the buyer only.
        $shop = Property::create([
            'type' => PropertyType::Shop,
            'title' => 'Shop 9, Rabi Centre',
            'location' => 'Tariq Road, Karachi',
            'size' => '180 sq ft',
            'total_price' => 4_000_000,
            'purchase_date' => now()->subMonths(20)->toDateString(),
        ]);
        $shopSale = Sale::create([
            'property_id' => $shop->id,
            'sold_on' => now()->subDays(5)->toDateString(),
            'sale_price' => 3_600_000,
            'buyer_name' => 'Nadeem Siddiqui',
            'buyer_phone' => '0333-7778889',
            'buyer_commission' => 36_000,
        ]);
        $shopSale->receipts()->create(['amount' => 3_636_000, 'received_on' => now()->subDays(5)->toDateString(), 'note' => 'Bank transfer']);

        // 3. Someone else's house: we only arranged the sale and took 1% from both sides.
        Sale::create([
            'property_type' => PropertyType::House,
            'property_title' => 'House B-112, Block 7',
            'property_location' => 'North Nazimabad, Karachi',
            'property_size' => '240 sq yd',
            'owner_name' => 'Rashid Hussain',
            'owner_phone' => '0300-2223334',
            'sold_on' => now()->subDays(45)->toDateString(),
            'sale_price' => 28_000_000,
            'buyer_name' => 'Faisal Qureshi',
            'buyer_phone' => '0333-4445556',
            'seller_commission' => 280_000,
            'buyer_commission' => 280_000,
        ]);
    }
}
