<?php

namespace App\Support;

use GdImage;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;

/**
 * Saves an uploaded picture as a small WebP file: turned upright the way the phone
 * held it, scaled down to a longest side, and without the camera's extra data (such
 * as where the photo was taken). Uses PHP's GD extension, built with WebP.
 */
class WebpImage
{
    /** Bigger pictures are refused: GD needs about 5 bytes of memory a pixel to read one. */
    public const MAX_PIXELS = 40_000_000;

    /** WebP quality (0-100). 82 keeps the small print on a CNIC readable at a fraction of the size. */
    public const QUALITY = 82;

    /**
     * @return string the stored path, like "people/AbC….webp"
     *
     * @throws RuntimeException when the file is not a picture GD can read
     */
    public static function store(UploadedFile $file, string $directory, int $maxSide, string $disk = 'local'): string
    {
        $image = self::scaleDown(self::read($file->getRealPath()), $maxSide);

        ob_start();
        $written = imagewebp($image, null, self::QUALITY);
        $bytes = ob_get_clean();

        if (! $written || ! $bytes) {
            throw new RuntimeException('The picture could not be saved as WebP.');
        }

        $path = trim($directory, '/').'/'.Str::random(40).'.webp';

        if (! Storage::disk($disk)->put($path, $bytes)) {
            throw new RuntimeException('The picture could not be stored.');
        }

        return $path;
    }

    /**
     * Width times height of a picture file, or null when it is not one.
     */
    public static function pixels(string $path): ?int
    {
        $size = @getimagesize($path);

        return $size ? $size[0] * $size[1] : null;
    }

    private static function read(string $path): GdImage
    {
        $size = @getimagesize($path);

        if (! $size) {
            throw new RuntimeException('The file is not a picture.');
        }

        [$width, $height, $type] = $size;

        if ($width * $height > self::MAX_PIXELS) {
            throw new RuntimeException('The picture has too many pixels.');
        }

        self::makeRoomFor($width * $height);

        $image = match ($type) {
            IMAGETYPE_JPEG => @imagecreatefromjpeg($path),
            IMAGETYPE_PNG => @imagecreatefrompng($path),
            IMAGETYPE_WEBP => @imagecreatefromwebp($path),
            default => false,
        };

        if (! $image) {
            throw new RuntimeException('The picture could not be read.');
        }

        if (! imageistruecolor($image)) {
            imagepalettetotruecolor($image);
        }

        // Keep the see-through parts of a PNG or WebP.
        imagealphablending($image, false);
        imagesavealpha($image, true);

        return $type === IMAGETYPE_JPEG ? self::turnUpright($image, $path) : $image;
    }

    /**
     * Phones save a photo the way the sensor sees it and note in the file how to turn it.
     * The WebP file has no such note, so the turn is made here.
     */
    private static function turnUpright(GdImage $image, string $path): GdImage
    {
        $orientation = function_exists('exif_read_data') ? (int) (@exif_read_data($path)['Orientation'] ?? 1) : 1;

        // GD turns anticlockwise: 270 is a quarter turn clockwise.
        $angle = match ($orientation) {
            3, 4 => 180,
            5, 6 => 270,
            7, 8 => 90,
            default => 0,
        };

        if ($angle && ($turned = imagerotate($image, $angle, 0))) {
            $image = $turned;
        }

        if (in_array($orientation, [2, 4, 5, 7], true)) {
            imageflip($image, IMG_FLIP_HORIZONTAL);
        }

        return $image;
    }

    private static function scaleDown(GdImage $image, int $maxSide): GdImage
    {
        $width = imagesx($image);
        $height = imagesy($image);
        $scale = $maxSide / max($width, $height);

        if ($scale >= 1) {
            return $image;
        }

        $newWidth = max(1, (int) round($width * $scale));
        $newHeight = max(1, (int) round($height * $scale));

        $small = imagecreatetruecolor($newWidth, $newHeight);
        imagealphablending($small, false);
        imagesavealpha($small, true);
        imagefill($small, 0, 0, imagecolorallocatealpha($small, 0, 0, 0, 127));
        imagecopyresampled($small, $image, 0, 0, 0, 0, $newWidth, $newHeight, $width, $height);

        return $small;
    }

    /**
     * A big photo needs more memory to read than a normal request; raise the limit for
     * this request only, and never lower it.
     */
    private static function makeRoomFor(int $pixels): void
    {
        $needed = $pixels * 5 + 64 * 1024 * 1024;
        $limit = (string) ini_get('memory_limit');

        if ($limit !== '-1' && self::bytes($limit) < $needed) {
            ini_set('memory_limit', (string) $needed);
        }
    }

    private static function bytes(string $value): int
    {
        $number = (int) $value;

        return match (strtolower(substr(trim($value), -1))) {
            'g' => $number * 1024 ** 3,
            'm' => $number * 1024 ** 2,
            'k' => $number * 1024,
            default => $number,
        };
    }
}
