<?php

namespace Tests\Feature;

use App\Models\Payment;
use App\Models\Person;
use App\Models\Property;
use App\Models\PropertyPartner;
use App\Models\Sale;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SaleTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Sanctum::actingAs(User::factory()->create());
    }

    /**
     * @param  list<int>  $shares
     * @param  list<int>  $paid
     * @return array{0: Property, 1: list<PropertyPartner>}
     */
    private function property(int $price, array $shares = [], array $paid = [], string $bought = '2025-03-01'): array
    {
        $property = Property::factory()->create(['total_price' => $price, 'purchase_date' => $bought]);
        $partners = [];

        foreach ($shares as $i => $share) {
            $partner = $partners[] = PropertyPartner::factory()->create([
                'property_id' => $property->id,
                'person_id' => Person::factory()->create()->id,
                'share_amount' => $share,
            ]);

            if (($paid[$i] ?? 0) > 0) {
                Payment::factory()->create(['property_partner_id' => $partner->id, 'amount' => $paid[$i], 'paid_on' => '2025-04-01']);
            }
        }

        return [$property, $partners];
    }

    /**
     * @param  array<string, mixed>  $fields
     * @return array<string, mixed>
     */
    private function sale(Property $property, array $fields = []): array
    {
        return [
            'kind' => 'own',
            'property_id' => $property->id,
            'sold_on' => '2026-12-01',
            'buyer_name' => 'Kamran Ahmed',
            'buyer_phone' => '0300-1112223',
            'buyer_cnic' => '4210112345671',
            ...$fields,
        ];
    }

    public function test_a_property_with_five_partners_is_sold_with_commission_from_both_sides(): void
    {
        // Rs 1 crore, 5 equal partners. One paid less than his amount, one paid extra, one nothing.
        [$property, $partners] = $this->property(
            10_000_000,
            array_fill(0, 5, 2_000_000),
            [2_000_000, 2_000_000, 1_500_000, 2_500_000, 0],
        );

        $response = $this->postJson('/api/sales', $this->sale($property, [
            'sale_price' => 12_500_000,
            'seller_commission' => 125_000,
            'buyer_commission' => 125_000,
            'costs' => 75_000,
        ]));

        $response->assertCreated()
            ->assertJsonPath('data.kind', 'own')
            ->assertJsonPath('data.property.title', $property->title)
            ->assertJsonPath('data.buyer.cnic', '42101-1234567-1')
            ->assertJsonPath('data.summary.buyer_total', 12_625_000)
            ->assertJsonPath('data.summary.owners_money', 12_300_000)
            ->assertJsonPath('data.summary.profit', 2_300_000)
            ->assertJsonPath('data.summary.commission_total', 250_000)
            ->assertJsonPath('data.summary.your_earning', 250_000)
            ->assertJsonPath('data.summary.partners_paid', 8_000_000)
            ->assertJsonPath('data.summary.to_receive', 12_625_000)
            ->assertJsonPath('data.own_part', null)
            ->assertJsonCount(5, 'data.partners');

        // Each gets a fifth of the owners' money (24.6 lakh), less what they did not pay.
        $lines = collect($response->json('data.partners'))->keyBy('partner_id');
        $this->assertSame(2_460_000, $lines[$partners[0]->id]['sale_share']);
        $this->assertSame(460_000, $lines[$partners[0]->id]['profit']);
        $this->assertSame(2_460_000, $lines[$partners[0]->id]['gets_back']);
        $this->assertSame(1_960_000, $lines[$partners[2]->id]['gets_back']);
        $this->assertSame(2_960_000, $lines[$partners[3]->id]['gets_back']);
        $this->assertSame(460_000, $lines[$partners[4]->id]['gets_back']);
        $this->assertSame(10_300_000, $response->json('data.summary.gets_back'));

        // The property now shows that it was sold.
        $this->getJson("/api/properties/{$property->id}")
            ->assertJsonPath('data.sale.id', $response->json('data.id'))
            ->assertJsonPath('data.sale.sale_price', 12_500_000);
        $this->getJson('/api/properties')->assertJsonPath('data.0.sale.sold_on', '2026-12-01');
    }

    public function test_rupees_left_over_by_rounding_go_to_the_first_partners(): void
    {
        [$property, $partners] = $this->property(300, [100, 100, 100], [100, 100, 100]);

        $response = $this->postJson('/api/sales', $this->sale($property, ['sale_price' => 1_000]))->assertCreated();

        $this->assertSame([334, 333, 333], array_column($response->json('data.partners'), 'sale_share'));
        $this->assertSame(1_000, array_sum(array_column($response->json('data.partners'), 'gets_back')));
    }

    public function test_a_property_without_partners_is_all_ours(): void
    {
        [$property] = $this->property(4_000_000);

        $this->postJson('/api/sales', $this->sale($property, [
            'sale_price' => 3_600_000,
            'buyer_commission' => 36_000,
        ]))
            ->assertCreated()
            ->assertJsonPath('data.summary.profit', -400_000)
            ->assertJsonPath('data.own_part.cost', 4_000_000)
            ->assertJsonPath('data.own_part.sale_share', 3_600_000)
            ->assertJsonPath('data.own_part.profit', -400_000)
            ->assertJsonPath('data.summary.your_earning', -364_000)
            ->assertJsonCount(0, 'data.partners');
    }

    public function test_the_part_no_partner_took_on_is_ours(): void
    {
        [$property] = $this->property(1_000_000, [600_000], [600_000]);

        $this->postJson('/api/sales', $this->sale($property, ['sale_price' => 1_500_000, 'seller_commission' => 15_000]))
            ->assertCreated()
            ->assertJsonPath('data.partners.0.sale_share', 891_000)
            ->assertJsonPath('data.partners.0.gets_back', 891_000)
            ->assertJsonPath('data.own_part.cost', 400_000)
            ->assertJsonPath('data.own_part.sale_share', 594_000)
            ->assertJsonPath('data.own_part.profit', 194_000)
            ->assertJsonPath('data.summary.your_earning', 209_000);
    }

    public function test_someone_elses_property_earns_only_the_commission(): void
    {
        $this->postJson('/api/sales', [
            'kind' => 'other',
            'property_type' => 'house',
            'property_title' => 'House B-112',
            'property_location' => 'North Nazimabad, Karachi',
            'owner_name' => 'Rashid Hussain',
            'owner_cnic' => '42101 7654321 3',
            'sold_on' => '2026-11-20',
            'sale_price' => 28_000_000,
            'buyer_name' => 'Faisal Qureshi',
            'seller_commission' => 280_000,
            'buyer_commission' => 280_000,
            'costs' => 10_000,
        ])
            ->assertCreated()
            ->assertJsonPath('data.kind', 'other')
            ->assertJsonPath('data.property.id', null)
            ->assertJsonPath('data.property.type_label', 'House')
            ->assertJsonPath('data.owner.cnic', '42101-7654321-3')
            ->assertJsonPath('data.summary.owners_money', 27_720_000)
            ->assertJsonPath('data.summary.profit', null)
            ->assertJsonPath('data.summary.your_earning', 550_000);

        $this->postJson('/api/sales', ['kind' => 'other', 'sold_on' => '2026-11-20', 'sale_price' => 1, 'buyer_name' => 'X'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['property_type', 'property_title', 'owner_name']);
    }

    public function test_a_sale_is_checked_before_it_is_saved(): void
    {
        [$property] = $this->property(1_000_000, bought: '2026-06-15');

        $this->postJson('/api/sales', ['kind' => 'own'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['property_id', 'sold_on', 'sale_price', 'buyer_name']);

        $this->postJson('/api/sales', $this->sale($property, ['sale_price' => 900_000, 'sold_on' => '2026-06-14']))
            ->assertStatus(422)
            ->assertJsonValidationErrors(['sold_on' => 'The date of sale cannot be before the property was bought (15 Jun 2026).']);

        $this->postJson('/api/sales', $this->sale($property, ['sale_price' => 900_000, 'seller_commission' => 500_000, 'costs' => 400_001]))
            ->assertStatus(422)
            ->assertJsonValidationErrors('costs');

        $this->postJson('/api/sales', $this->sale($property, ['sale_price' => 900_000]))->assertCreated();

        $this->postJson('/api/sales', $this->sale($property, ['sale_price' => 900_000]))
            ->assertStatus(422)
            ->assertJsonValidationErrors(['property_id' => 'This property has already been sold. Open its sale to change it.']);
    }

    public function test_a_sale_can_be_changed_but_not_moved_to_another_property(): void
    {
        [$property] = $this->property(1_000_000);
        [$other] = $this->property(2_000_000);
        $id = $this->postJson('/api/sales', $this->sale($property, ['sale_price' => 1_100_000]))->json('data.id');

        $this->putJson("/api/sales/{$id}", $this->sale($other, ['sale_price' => 1_250_000, 'buyer_name' => 'Kamran A.']))
            ->assertOk()
            ->assertJsonPath('data.property.id', $property->id)
            ->assertJsonPath('data.buyer.name', 'Kamran A.')
            ->assertJsonPath('data.summary.profit', 250_000);
    }

    public function test_money_from_the_buyer_and_back_to_the_partners(): void
    {
        [$property, $partners] = $this->property(1_000_000, [500_000, 500_000], [500_000, 500_000]);
        [$elsewhere, $strangers] = $this->property(1_000_000, [1_000_000]);
        $id = $this->postJson('/api/sales', $this->sale($property, ['sale_price' => 1_200_000, 'buyer_commission' => 12_000]))->json('data.id');

        $this->postJson("/api/sales/{$id}/receipts", ['amount' => 200_000, 'received_on' => '2026-12-01', 'note' => 'Token money'])
            ->assertCreated();
        $this->postJson("/api/sales/{$id}/receipts", ['amount' => 1_012_001, 'received_on' => '2026-12-10'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['amount' => 'The buyer has only Rs 1,012,000 left to pay.']);

        $this->postJson("/api/sales/{$id}/payouts", ['property_partner_id' => $partners[0]->id, 'amount' => 250_000, 'paid_on' => '2026-12-02'])
            ->assertCreated();
        $this->postJson("/api/sales/{$id}/payouts", ['property_partner_id' => $partners[0]->id, 'amount' => 350_001, 'paid_on' => '2026-12-02'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('amount');
        $this->postJson("/api/sales/{$id}/payouts", ['property_partner_id' => $strangers[0]->id, 'amount' => 1, 'paid_on' => '2026-12-02'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['property_partner_id' => 'Choose a partner of this property.']);

        $sale = $this->getJson("/api/sales/{$id}")
            ->assertOk()
            ->assertJsonPath('data.summary.received', 200_000)
            ->assertJsonPath('data.summary.to_receive', 1_012_000)
            ->assertJsonPath('data.summary.given_back', 250_000)
            ->assertJsonPath('data.summary.left_to_give', 950_000)
            ->assertJsonPath('data.partners.0.left_to_give', 350_000)
            ->assertJsonCount(1, 'data.receipts')
            ->assertJsonCount(1, 'data.payouts');

        // Every rupee in and out, newest first.
        $this->getJson('/api/cashbook')
            ->assertOk()
            ->assertJsonPath('data.0.kind', 'payout')
            ->assertJsonPath('data.0.direction', 'out')
            ->assertJsonPath('data.1.kind', 'receipt')
            ->assertJsonPath('data.1.name', 'Kamran Ahmed')
            ->assertJsonCount(4, 'data');

        $this->deleteJson('/api/sale-payouts/'.$sale->json('data.payouts.0.id'))->assertNoContent();
        $this->deleteJson('/api/sale-receipts/'.$sale->json('data.receipts.0.id'))->assertNoContent();
        $this->getJson("/api/sales/{$id}")->assertJsonPath('data.summary.received', 0)->assertJsonPath('data.summary.given_back', 0);
    }

    public function test_deleting_the_property_deletes_its_sale(): void
    {
        [$property, $partners] = $this->property(1_000_000, [1_000_000], [1_000_000]);
        $id = $this->postJson('/api/sales', $this->sale($property, ['sale_price' => 1_000_000]))->json('data.id');
        $this->postJson("/api/sales/{$id}/payouts", ['property_partner_id' => $partners[0]->id, 'amount' => 1_000, 'paid_on' => '2026-12-02']);

        $this->deleteJson("/api/properties/{$property->id}")->assertNoContent();

        $this->assertDatabaseCount('sales', 0);
        $this->assertDatabaseCount('sale_payouts', 0);
    }

    public function test_deleting_a_sale_keeps_the_property(): void
    {
        [$property] = $this->property(1_000_000);
        $id = $this->postJson('/api/sales', $this->sale($property, ['sale_price' => 1_000_000]))->json('data.id');

        $this->deleteJson("/api/sales/{$id}")->assertNoContent();

        $this->assertModelExists($property);
        $this->getJson("/api/properties/{$property->id}")->assertJsonPath('data.sale', null);
    }

    public function test_the_dashboard_adds_up_the_sales(): void
    {
        [$property] = $this->property(1_000_000, [1_000_000], [1_000_000]);
        $this->postJson('/api/sales', $this->sale($property, ['sale_price' => 1_300_000, 'seller_commission' => 13_000, 'buyer_commission' => 13_000]));

        $this->getJson('/api/dashboard')
            ->assertOk()
            ->assertJsonPath('sales.count', 1)
            ->assertJsonPath('sales.sold_total', 1_300_000)
            ->assertJsonPath('sales.profit', 287_000)
            ->assertJsonPath('sales.commission', 26_000)
            ->assertJsonPath('sales.left_to_give', 1_287_000);

        $this->assertSame(1, Sale::count());
    }
}
