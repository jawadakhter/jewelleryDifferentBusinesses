<?php

namespace Tests\Feature;

use App\Models\Payment;
use App\Models\Person;
use App\Models\PropertyPartner;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PersonTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Sanctum::actingAs(User::factory()->create());
    }

    public function test_only_the_name_is_required(): void
    {
        $this->postJson('/api/people', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors('name');

        $this->postJson('/api/people', ['name' => 'Bilal Khan'])
            ->assertCreated()
            ->assertJsonPath('data.name', 'Bilal Khan')
            ->assertJsonPath('data.phone', null)
            ->assertJsonPath('data.cnic', null)
            ->assertJsonPath('data.photo_url', null)
            ->assertJsonPath('data.cnic_front_url', null)
            ->assertJsonPath('data.cnic_back_url', null);
    }

    public function test_person_can_be_saved_with_photos_and_cnic(): void
    {
        Storage::fake('local');

        $response = $this->post('/api/people', [
            'name' => 'Ahmed Raza',
            'phone' => '0300-1234567',
            'cnic' => '3520212345671',
            'photo' => UploadedFile::fake()->image('me.jpg'),
            'cnic_front' => UploadedFile::fake()->image('front.jpg'),
            'cnic_back' => UploadedFile::fake()->image('back.png'),
        ], ['Accept' => 'application/json']);

        $response->assertCreated()->assertJsonPath('data.cnic', '35202-1234567-1');

        $person = Person::firstOrFail();
        Storage::disk('local')->assertExists([$person->photo_path, $person->cnic_front_path, $person->cnic_back_path]);
        $this->assertStringStartsWith('people/', $person->photo_path);
        $this->assertNotNull($response->json('data.photo_url'));

        foreach ([$person->photo_path, $person->cnic_front_path, $person->cnic_back_path] as $path) {
            $this->assertStringEndsWith('.webp', $path);
            $this->assertSame(IMAGETYPE_WEBP, getimagesize(Storage::disk('local')->path($path))[2]);
        }
    }

    public function test_photos_are_scaled_down_but_never_up(): void
    {
        Storage::fake('local');

        $this->post('/api/people', [
            'name' => 'Ahmed Raza',
            'photo' => UploadedFile::fake()->image('me.jpg', 2000, 1500),
            'cnic_front' => UploadedFile::fake()->image('front.png', 3000, 2000),
            'cnic_back' => UploadedFile::fake()->image('back.webp', 300, 200),
        ], ['Accept' => 'application/json'])->assertCreated();

        $person = Person::firstOrFail();
        $this->assertSame([640, 480], $this->sizeOf($person->photo_path));
        $this->assertSame([1600, 1067], $this->sizeOf($person->cnic_front_path));
        $this->assertSame([300, 200], $this->sizeOf($person->cnic_back_path));
    }

    public function test_a_phone_photo_is_turned_upright(): void
    {
        Storage::fake('local');

        // A 40x20 JPEG whose camera note says "turn a quarter clockwise to view" (EXIF orientation 6).
        $image = imagecreatetruecolor(40, 20);
        ob_start();
        imagejpeg($image);
        $jpeg = ob_get_clean();
        $tiff = "MM\x00\x2A\x00\x00\x00\x08\x00\x01\x01\x12\x00\x03\x00\x00\x00\x01\x00\x06\x00\x00\x00\x00\x00\x00";
        $exif = "Exif\x00\x00".$tiff;
        $jpeg = substr($jpeg, 0, 2)."\xFF\xE1".pack('n', strlen($exif) + 2).$exif.substr($jpeg, 2);

        $this->post('/api/people', [
            'name' => 'Ahmed Raza',
            'photo' => UploadedFile::fake()->createWithContent('phone.jpg', $jpeg),
        ], ['Accept' => 'application/json'])->assertCreated();

        $this->assertSame([20, 40], $this->sizeOf(Person::firstOrFail()->photo_path));
    }

    public function test_a_picture_with_too_many_pixels_is_refused(): void
    {
        Storage::fake('local');

        // Only the start of a PNG, saying it is 8000x8000 (64 megapixels).
        $png = "\x89PNG\r\n\x1A\n".pack('N', 13).'IHDR'.pack('NN', 8000, 8000)."\x08\x02\x00\x00\x00".pack('N', 0);

        $this->post('/api/people', [
            'name' => 'Ahmed Raza',
            'photo' => UploadedFile::fake()->createWithContent('huge.png', $png),
        ], ['Accept' => 'application/json'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['photo' => 'too large']);

        $this->assertSame(0, Person::count());
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    /**
     * @return array{int, int} width and height of a stored image
     */
    private function sizeOf(string $path): array
    {
        $size = getimagesize(Storage::disk('local')->path($path));

        return [$size[0], $size[1]];
    }

    public function test_cnic_must_be_13_digits_and_unique(): void
    {
        Person::factory()->create(['cnic' => '35202-1234567-1']);

        $this->postJson('/api/people', ['name' => 'A', 'cnic' => '12345'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['cnic' => 'The CNIC must have 13 digits, like 42101-1234567-1.']);

        $this->postJson('/api/people', ['name' => 'B', 'cnic' => '35202 1234567 1'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['cnic' => 'Another person already has this CNIC number.']);
    }

    public function test_only_images_can_be_uploaded(): void
    {
        Storage::fake('local');

        $this->post('/api/people', [
            'name' => 'A',
            'photo' => UploadedFile::fake()->create('notes.pdf', 10, 'application/pdf'),
            'cnic_front' => UploadedFile::fake()->image('big.jpg')->size(6000),
        ], ['Accept' => 'application/json'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['photo', 'cnic_front' => 'The CNIC front photo must not be bigger than 5 MB.']);
    }

    public function test_updating_replaces_and_removes_photos(): void
    {
        Storage::fake('local');

        $this->post('/api/people', [
            'name' => 'Ahmed Raza',
            'photo' => UploadedFile::fake()->image('old.jpg'),
            'cnic_front' => UploadedFile::fake()->image('front.jpg'),
        ], ['Accept' => 'application/json'])->assertCreated();

        $person = Person::firstOrFail();
        $oldPhoto = $person->photo_path;
        $oldFront = $person->cnic_front_path;

        // Multipart update: POST with _method=PUT
        $this->post("/api/people/{$person->id}", [
            '_method' => 'PUT',
            'name' => 'Ahmed Raza Khan',
            'photo' => UploadedFile::fake()->image('new.jpg'),
            'remove_cnic_front' => '1',
        ], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('data.name', 'Ahmed Raza Khan')
            ->assertJsonPath('data.cnic_front_url', null);

        $person->refresh();
        $this->assertNotSame($oldPhoto, $person->photo_path);
        $this->assertNull($person->cnic_front_path);
        Storage::disk('local')->assertMissing([$oldPhoto, $oldFront]);
        Storage::disk('local')->assertExists($person->photo_path);
    }

    public function test_partner_cannot_be_deleted_but_others_can(): void
    {
        Storage::fake('local');

        $partner = PropertyPartner::factory()->create();

        $this->deleteJson("/api/people/{$partner->person_id}")
            ->assertStatus(422)
            ->assertJsonPath('message', 'This person is a partner in a property. Remove them from the property first.');

        $this->post('/api/people', [
            'name' => 'Not a partner',
            'photo' => UploadedFile::fake()->image('me.jpg'),
        ], ['Accept' => 'application/json'])->assertCreated();

        $person = Person::where('name', 'Not a partner')->firstOrFail();

        $this->deleteJson("/api/people/{$person->id}")->assertNoContent();

        $this->assertModelMissing($person);
        Storage::disk('local')->assertMissing($person->photo_path);
    }

    public function test_people_list_has_property_counts_and_paid_totals(): void
    {
        $person = Person::factory()->create(['name' => 'Ahmed']);
        $first = PropertyPartner::factory()->for($person)->create(['share_amount' => 500_000]);
        $second = PropertyPartner::factory()->for($person)->create(['share_amount' => 300_000]);
        Payment::factory()->for($first, 'partner')->create(['amount' => 200_000]);
        Payment::factory()->for($second, 'partner')->create(['amount' => 100_000]);

        $this->getJson('/api/people')
            ->assertOk()
            ->assertJsonPath('data.0.name', 'Ahmed')
            ->assertJsonPath('data.0.properties_count', 2)
            ->assertJsonPath('data.0.share_total', 800_000)
            ->assertJsonPath('data.0.paid_total', 300_000);

        $this->getJson("/api/people/{$person->id}")
            ->assertOk()
            ->assertJsonCount(2, 'data.partnerships')
            ->assertJsonPath('data.summary.pending_total', 500_000);
    }

    public function test_photos_are_private_and_only_open_with_a_signed_link(): void
    {
        // Use a real temporary folder so the signed link can be opened.
        $root = storage_path('framework/testing/disks/signed-links');
        config(['filesystems.disks.local.root' => $root]);
        Storage::forgetDisk('local');

        try {
            $url = $this->post('/api/people', [
                'name' => 'Ahmed Raza',
                'photo' => UploadedFile::fake()->image('me.jpg'),
            ], ['Accept' => 'application/json'])->assertCreated()->json('data.photo_url');

            $this->app['auth']->forgetGuards();

            $this->get($url)->assertOk();
            $this->get(Str::before($url, '?'))->assertForbidden();
            $this->get($url.'x')->assertForbidden();
        } finally {
            File::deleteDirectory($root);
        }
    }
}
