<?php

namespace App\Models;

use Database\Factories\PersonFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Support\Facades\Storage;

class Person extends Model
{
    /** @use HasFactory<PersonFactory> */
    use HasFactory;

    /**
     * Upload field name => database column. Files live on the private "local" disk.
     */
    public const IMAGES = [
        'photo' => 'photo_path',
        'cnic_front' => 'cnic_front_path',
        'cnic_back' => 'cnic_back_path',
    ];

    /**
     * Longest side of each saved image, in pixels (they are saved as WebP). A face photo
     * is shown small; a CNIC is shown large and its small print must stay readable.
     */
    public const IMAGE_MAX_SIDE = [
        'photo' => 640,
        'cnic_front' => 1600,
        'cnic_back' => 1600,
    ];

    protected $fillable = [
        'name',
        'phone',
        'cnic',
    ];

    protected static function booted(): void
    {
        static::deleted(function (Person $person) {
            Storage::disk('local')->delete(array_filter([
                $person->photo_path,
                $person->cnic_front_path,
                $person->cnic_back_path,
            ]));
        });
    }

    public function partnerships(): HasMany
    {
        return $this->hasMany(PropertyPartner::class);
    }

    public function payments(): HasManyThrough
    {
        return $this->hasManyThrough(Payment::class, PropertyPartner::class);
    }

    /**
     * A signed link to a private image. The link stays the same for the whole
     * hour, so the page does not reload the image every time data is refreshed.
     */
    public function imageUrl(?string $path): ?string
    {
        if (! $path) {
            return null;
        }

        return Storage::disk('local')->temporaryUrl($path, now()->startOfHour()->addHours(2));
    }
}
