<?php

namespace App\Enums;

enum PropertyType: string
{
    case Plot = 'plot';
    case House = 'house';
    case Shop = 'shop';

    public function label(): string
    {
        return match ($this) {
            self::Plot => 'Plot',
            self::House => 'House',
            self::Shop => 'Shop',
        };
    }
}
