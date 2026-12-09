<?php

namespace Tests\Feature;

use App\Models\Payment;
use App\Models\Person;
use App\Models\Property;
use App\Models\PropertyPartner;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PartnerPaymentTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Sanctum::actingAs(User::factory()->create());
    }

    public function test_person_can_be_added_once_as_partner(): void
    {
        $property = Property::factory()->create();
        $person = Person::factory()->create();

        $this->postJson("/api/properties/{$property->id}/partners", [
            'person_id' => $person->id,
            'share_amount' => 500_000,
        ])
            ->assertCreated()
            ->assertJsonPath('data.person.id', $person->id)
            ->assertJsonPath('data.status', 'unpaid')
            ->assertJsonPath('data.remaining_amount', 500_000);

        $this->postJson("/api/properties/{$property->id}/partners", [
            'person_id' => $person->id,
            'share_amount' => 100,
        ])->assertStatus(422)->assertJsonValidationErrors('person_id');
    }

    public function test_payments_change_the_partner_status(): void
    {
        $partner = PropertyPartner::factory()->create(['share_amount' => 300_000]);

        $this->postJson("/api/partners/{$partner->id}/payments", [
            'amount' => 100_000,
            'paid_on' => '2026-05-01',
            'note' => 'Cash',
        ])->assertCreated()->assertJsonPath('data.amount', 100_000);

        $this->getJson("/api/properties/{$partner->property_id}")
            ->assertJsonPath('data.partners.0.status', 'partial')
            ->assertJsonPath('data.partners.0.remaining_amount', 200_000);

        $this->postJson("/api/partners/{$partner->id}/payments", [
            'amount' => 250_000,
            'paid_on' => '2026-06-01',
        ])->assertCreated();

        $this->getJson("/api/properties/{$partner->property_id}")
            ->assertJsonPath('data.partners.0.status', 'paid')
            ->assertJsonPath('data.partners.0.remaining_amount', 0)
            ->assertJsonPath('data.partners.0.extra_amount', 50_000);
    }

    public function test_payment_needs_amount_and_date(): void
    {
        $partner = PropertyPartner::factory()->create();

        $this->postJson("/api/partners/{$partner->id}/payments", ['amount' => 0])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['amount', 'paid_on']);
    }

    public function test_price_can_be_split_equally(): void
    {
        $property = Property::factory()->create(['total_price' => 1_000_000]);
        PropertyPartner::factory()->count(3)->for($property)->create(['share_amount' => 0]);

        $this->postJson("/api/properties/{$property->id}/split-equally")->assertNoContent();

        $this->assertSame(
            [333_334, 333_333, 333_333],
            $property->partners()->orderBy('id')->pluck('share_amount')->all(),
        );
    }

    public function test_split_needs_partners(): void
    {
        $property = Property::factory()->create();

        $this->postJson("/api/properties/{$property->id}/split-equally")
            ->assertStatus(422)
            ->assertJsonValidationErrors('partners');
    }

    public function test_share_can_be_changed(): void
    {
        $partner = PropertyPartner::factory()->create(['share_amount' => 100]);

        $this->putJson("/api/partners/{$partner->id}", ['share_amount' => 750_000])
            ->assertOk()
            ->assertJsonPath('data.share_amount', 750_000);
    }

    public function test_removing_a_partner_deletes_their_payments(): void
    {
        $partner = PropertyPartner::factory()->create();
        Payment::factory()->count(2)->for($partner, 'partner')->create();

        $this->deleteJson("/api/partners/{$partner->id}")->assertNoContent();

        $this->assertDatabaseCount('property_partners', 0);
        $this->assertDatabaseCount('payments', 0);
    }

    public function test_payment_can_be_deleted(): void
    {
        $payment = Payment::factory()->create();

        $this->deleteJson("/api/payments/{$payment->id}")->assertNoContent();

        $this->assertDatabaseCount('payments', 0);
    }

    public function test_dashboard_counts_properties_and_money(): void
    {
        $plot = Property::factory()->create(['type' => 'plot', 'total_price' => 1_000_000]);
        Property::factory()->create(['type' => 'shop', 'total_price' => 500_000]);

        $paid = PropertyPartner::factory()->for($plot)->create(['share_amount' => 400_000]);
        Payment::factory()->for($paid, 'partner')->create(['amount' => 400_000]);
        $partial = PropertyPartner::factory()->for($plot)->create(['share_amount' => 400_000]);
        Payment::factory()->for($partial, 'partner')->create(['amount' => 100_000]);
        PropertyPartner::factory()->for($plot)->create(['share_amount' => 200_000]);

        $this->getJson('/api/dashboard')
            ->assertOk()
            ->assertJsonPath('types.plot.count', 1)
            ->assertJsonPath('types.house.count', 0)
            ->assertJsonPath('types.shop.count', 1)
            ->assertJsonPath('properties_count', 2)
            ->assertJsonPath('people_count', 3)
            ->assertJsonPath('totals.value', 1_500_000)
            ->assertJsonPath('totals.collected', 500_000)
            // Plot: 1,000,000 - 500,000 paid. Shop: 500,000 with no partners yet.
            ->assertJsonPath('totals.pending', 1_000_000)
            ->assertJsonPath('partner_status', ['paid' => 1, 'partial' => 1, 'unpaid' => 1])
            ->assertJsonCount(2, 'pending_partners')
            ->assertJsonPath('pending_partners.0.remaining_amount', 300_000)
            ->assertJsonCount(2, 'recent_payments');
    }
}
