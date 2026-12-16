<?php

namespace App\Support;

/**
 * Pakistani CNIC numbers, written the same way everywhere: 42101-1234567-1.
 */
class Cnic
{
    /** Validation rule for a CNIC after normalize(). */
    public const PATTERN = '/^\d{5}-\d{7}-\d$/';

    /** Error message when a CNIC does not match PATTERN. */
    public const MESSAGE = 'The CNIC must have 13 digits, like 42101-1234567-1.';

    /**
     * Turn "4210112345671" or "42101 1234567 1" into "42101-1234567-1". Anything else is
     * returned as it is, so validation can report it; an empty value becomes null.
     */
    public static function normalize(mixed $cnic): mixed
    {
        if (! is_string($cnic)) {
            return $cnic;
        }

        $digits = preg_replace('/\D/', '', $cnic);

        if (strlen($digits) !== 13) {
            return trim($cnic) === '' ? null : $cnic;
        }

        return substr($digits, 0, 5).'-'.substr($digits, 5, 7).'-'.substr($digits, 12, 1);
    }
}
