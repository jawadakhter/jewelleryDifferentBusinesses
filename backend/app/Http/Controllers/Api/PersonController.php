<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\PersonResource;
use App\Models\Person;
use App\Support\WebpImage;
use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use RuntimeException;

class PersonController extends Controller
{
    /**
     * Everyone, A to Z, with how many properties they are in and how much they paid.
     */
    public function index(): AnonymousResourceCollection
    {
        $people = Person::query()
            ->withCount('partnerships as properties_count')
            ->withSum('partnerships as share_total', 'share_amount')
            ->withSum('payments as paid_total', 'amount')
            ->orderBy('name')
            ->get();

        return PersonResource::collection($people);
    }

    /**
     * Only the name is required. Phone, CNIC and all photos can be added later.
     * Send this as multipart/form-data when it has photos.
     */
    public function store(Request $request): PersonResource
    {
        $data = $this->validatePerson($request);

        $person = new Person($data);
        $this->applyImages($request, $person);
        $person->save();

        return new PersonResource($person);
    }

    /**
     * One person with every property they are a partner in.
     */
    public function show(Person $person): PersonResource
    {
        $person->load([
            'partnerships' => fn ($query) => $query->withSum('payments as paid_total', 'amount')->latest(),
            'partnerships.property',
        ]);

        return new PersonResource($person);
    }

    /**
     * Multipart forms cannot use PUT, so send POST with _method=PUT.
     * To delete a photo send remove_photo=1 (or remove_cnic_front / remove_cnic_back).
     */
    public function update(Request $request, Person $person): PersonResource
    {
        $person->fill($this->validatePerson($request, $person));
        $oldFiles = $this->applyImages($request, $person);
        $person->save();

        Storage::disk('local')->delete($oldFiles);

        return new PersonResource($person);
    }

    public function destroy(Person $person): Response|JsonResponse
    {
        if ($person->partnerships()->exists()) {
            return response()->json([
                'message' => 'This person is a partner in a property. Remove them from the property first.',
            ], 422);
        }

        $person->delete(); // the model also deletes their photos

        return response()->noContent();
    }

    /**
     * @return array<string, mixed> the fields to save on the person
     */
    private function validatePerson(Request $request, ?Person $person = null): array
    {
        $request->merge(['cnic' => $this->normalizeCnic($request->input('cnic'))]);

        $notTooManyPixels = function (string $attribute, mixed $value, Closure $fail) {
            if ($value instanceof UploadedFile && WebpImage::pixels($value->getRealPath()) > WebpImage::MAX_PIXELS) {
                $fail('The :attribute is too large. Please use a picture under 40 megapixels.');
            }
        };

        $image = ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120', $notTooManyPixels];

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:30', 'regex:/^[0-9+\-\s()]+$/'],
            'cnic' => ['nullable', 'string', 'regex:/^\d{5}-\d{7}-\d$/', Rule::unique('people', 'cnic')->ignore($person)],
            'photo' => $image,
            'cnic_front' => $image,
            'cnic_back' => $image,
            'remove_photo' => ['nullable', 'boolean'],
            'remove_cnic_front' => ['nullable', 'boolean'],
            'remove_cnic_back' => ['nullable', 'boolean'],
        ], [
            'phone.regex' => 'The phone number can only have digits, spaces, +, - and brackets.',
            'cnic.regex' => 'The CNIC must have 13 digits, like 35202-1234567-1.',
            'cnic.unique' => 'Another person already has this CNIC number.',
            'photo.max' => 'The photo must not be bigger than 5 MB.',
            'cnic_front.max' => 'The CNIC front photo must not be bigger than 5 MB.',
            'cnic_back.max' => 'The CNIC back photo must not be bigger than 5 MB.',
        ], [
            'cnic' => 'CNIC',
            'cnic_front' => 'CNIC front photo',
            'cnic_back' => 'CNIC back photo',
        ]);

        return [
            'name' => $data['name'],
            'phone' => $data['phone'] ?? null,
            'cnic' => $data['cnic'] ?? null,
        ];
    }

    /**
     * Store new uploads as small WebP files and clear removed images on the model (not
     * saved yet). If one picture cannot be read, nothing is kept and that field gets an error.
     *
     * @return list<string> old files to delete once the model is saved
     */
    private function applyImages(Request $request, Person $person): array
    {
        $oldFiles = [];
        $newFiles = [];

        foreach (Person::IMAGES as $field => $column) {
            $replace = $request->hasFile($field);

            if (! $replace && ! $request->boolean("remove_{$field}")) {
                continue;
            }

            if ($person->{$column}) {
                $oldFiles[] = $person->{$column};
            }

            if (! $replace) {
                $person->{$column} = null;

                continue;
            }

            try {
                $person->{$column} = $newFiles[] = WebpImage::store($request->file($field), 'people', Person::IMAGE_MAX_SIDE[$field]);
            } catch (RuntimeException) {
                Storage::disk('local')->delete($newFiles);

                throw ValidationException::withMessages([
                    $field => 'This picture could not be read. Please choose a JPG, PNG or WebP photo.',
                ]);
            }
        }

        return $oldFiles;
    }

    /**
     * Turn "3520212345671" or "35202 1234567 1" into "35202-1234567-1".
     */
    private function normalizeCnic(mixed $cnic): mixed
    {
        if (! is_string($cnic)) {
            return $cnic;
        }

        $digits = preg_replace('/\D/', '', $cnic);

        if (strlen($digits) !== 13) {
            return trim($cnic) === '' ? null : $cnic; // let validation report it
        }

        return substr($digits, 0, 5).'-'.substr($digits, 5, 7).'-'.substr($digits, 12, 1);
    }
}
