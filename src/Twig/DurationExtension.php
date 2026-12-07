<?php

namespace Iamczech\EasyAdminFieldsBundle\Twig;

use Twig\Extension\AbstractExtension;
use Twig\TwigFilter;

/**
 * Twig extension making it possible to work correctly with time within the system
 *
 * @author Ing. Dominik Mach <dominik.mach@akkvb.cz>
 */
class DurationExtension extends AbstractExtension
{
    public function getFilters(): array
    {
        return [
            new TwigFilter('mmss', [self::class, 'short']),
            new TwigFilter('hhmm', [self::class, 'medium']),
            new TwigFilter('hhmmss', [self::class, 'long']),
        ];
    }

    public static function short(?int $total): string
    {
        if ($total === null) {
            return '00:00';
        }

        $minutes = intdiv(abs($total), 60);
        $seconds = abs($total) % 60;

        return sprintf(
            '%s%02d:%02d',
            0 > $total ? '-' : '',
            $minutes,
            $seconds,

        );
    }

    public static function medium(?int $total): string
    {
        if ($total === null) {
            return '0:00';
        }

        $hours = intdiv($total, 60);
        $minutes = abs($total % 60);

        if ($total < 0 && $hours === 0) {
            $hours = "-0";
        }

        return sprintf('%s:%02d',  $hours, $minutes);
    }

    public static function long(?int $total): string
    {
        if ($total === null) {
            return '00:00:00';
        }

        $hours = intdiv($total, 3600);
        $minutes = intdiv($total % 3600, 60);
        $seconds = ($total % 3600) % 60;

        if ($total < 0 && $hours === 0) {
            $hours = "-0";
        }

        return sprintf('%02d:%02d:%02d', $hours, $minutes, $seconds);
    }
}
