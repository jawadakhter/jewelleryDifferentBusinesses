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

class PropertyTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Sanctum::actingAs(User::factory()->create());
    }

    public function test_guests_cannot_see_properties(): void
    {
        $this->app['auth']->forgetGuards();

        $this->withHeader('Authorization', '')->getJson('/api/properties')->assertUnauthorized();
    }

    public function test_property_needs_type_title_and_price(): void
    {
        $this->postJson('/api/properties', ['type' => 'castle'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['type', 'title', 'total_price']);
    }

    public function test_property_can_be_created(): void
    {
        $this->postJson('/api/properties', [
            'type' => 'plot',
            'title' => 'Plot 12, Block C',
            'location' => 'Model Town',
            'size' => '10 Marla',
            'total_price' => 5000000,
            'purchase_date' => '2026-03-15',
        ])
            ->assertCreated()
            ->assertJsonPath('data.type', 'plot')
            ->assertJsonPath('data.type_label', 'Plot')
            ->assertJsonPath('data.total_price', 5000000)
            ->assertJsonPath('data.purchase_date', '2026-03-15')
            ->assertJsonPath('data.totals.unassigned_amount', 5000000);

        $this->assertDatabaseHas('properties', ['title' => 'Plot 12, Block C', 'type' => 'plot']);
    }

    public function test_list_shows_money_totals_for_each_property(): void
    {
        $property = Property::factory()->create(['total_price' => 1_000_000]);

        $first = PropertyPartner::factory()->for($property)->create(['share_amount' => 600_000]);
        Payment::factory()->for($first, 'partner')->create(['amount' => 200_000]);

        $second = PropertyPartner::factory()->for($property)->create(['share_amount' => 300_000]);
        Payment::factory()->for($second, 'partner')->create(['amount' => 300_000]);

        $this->getJson('/api/properties')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.totals', [
                'partners_count' => 2,
                'shares_total' => 900_000,
                'paid_total' => 500_000,
                // 400,000 still owed by partners + 100,000 not given to anyone yet.
                'pending_total' => 500_000,
                'unassigned_amount' => 100_000,
                'over_assigned_amount' => 0,
            ])
            ->assertJsonPath('data.0.partners.0.status', 'partial')
            ->assertJsonPath('data.0.partners.1.status', 'paid');
    }

    public function test_still_due_is_the_unpaid_part_of_the_price(): void
    {
        $property = Property::factory()->create(['total_price' => 1_000_000]);

        // Paid 100,000 more than the share, as happens when shares change after payments.
        $over = PropertyPartner::factory()->for($property)->create(['share_amount' => 500_000]);
        Payment::factory()->for($over, 'partner')->create(['amount' => 600_000]);
        PropertyPartner::factory()->for($property)->create(['share_amount' => 500_000]);

        $this->getJson("/api/properties/{$property->id}")
            ->assertOk()
            ->assertJsonPath('data.totals.paid_total', 600_000)
            ->assertJsonPath('data.totals.pending_total', 400_000)
            ->assertJsonPath('data.partners.0.extra_amount', 100_000)
            ->assertJsonPath('data.partners.1.remaining_amount', 500_000);
    }

    public function test_show_has_partners_with_people_and_payments(): void
    {
        $property = Property::factory()->create(['total_price' => 900_000]);
        $person = Person::factory()->create(['name' => 'Ahmed Raza']);
        $partner = PropertyPartner::factory()->for($property)->for($person)->create(['share_amount' => 300_000]);
        Payment::factory()->for($partner, 'partner')->create(['amount' => 100_000, 'paid_on' => '2026-01-01']);
        Payment::factory()->for($partner, 'partner')->create(['amount' => 50_000, 'paid_on' => '2026-02-01']);
        PropertyPartner::factory()->for($property)->create(['share_amount' => 600_000]);

        $this->getJson("/api/properties/{$property->id}")
            ->assertOk()
            ->assertJsonPath('data.partners.0.person.name', 'Ahmed Raza')
            ->assertJsonPath('data.partners.0.paid_amount', 150_000)
            ->assertJsonPath('data.partners.0.remaining_amount', 150_000)
            ->assertJsonPath('data.partners.0.payments.0.paid_on', '2026-02-01') // newest first
            ->assertJsonPath('data.partners.1.status', 'unpaid')
            ->assertJsonPath('data.totals.pending_total', 750_000);
    }

    public function test_property_can_be_updated(): void
    {
        $property = Property::factory()->create(['type' => 'plot']);

        $this->putJson("/api/properties/{$property->id}", [
            'type' => 'shop',
            'title' => 'Shop 3, Main Market',
            'total_price' => 3_500_000,
        ])
            ->assertOk()
            ->assertJsonPath('data.type', 'shop')
            ->assertJsonPath('data.title', 'Shop 3, Main Market');
    }

    public function test_deleting_a_property_removes_its_partners_and_payments(): void
    {
        $partner = PropertyPartner::factory()->create();
        Payment::factory()->for($partner, 'partner')->create();

        $this->deleteJson("/api/properties/{$partner->property_id}")->assertNoContent();

        $this->assertDatabaseCount('properties', 0);
        $this->assertDatabaseCount('property_partners', 0);
        $this->assertDatabaseCount('payments', 0);
        $this->assertDatabaseCount('people', 1); // the person stays
    }
}
