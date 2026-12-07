<?php

namespace Iamczech\EasyAdminFieldsBundle\Form\Transformer;

use Iamczech\EasyAdminFieldsBundle\Twig\DurationExtension;
use Symfony\Component\Form\DataTransformerInterface;
use Symfony\Component\Form\Exception\TransformationFailedException;

class DurationTransformer implements DataTransformerInterface
{
    public function transform(mixed $value): string
    {
        if (null === $value || '' === $value) {
            return '00:00:00';
        }

        if (!is_int($value)) {
            throw new TransformationFailedException(sprintf('Expected duration value to be int or null, "%s" given.', get_debug_type($value)));
        }

        return DurationExtension::long($value);
    }

    public function reverseTransform(mixed $value): int
    {
        if (null === $value || '' === $value) {
            return 0;
        }

        if (!is_string($value)) {
            throw new TransformationFailedException(sprintf('Expected duration value to be string, "%s" given.', get_debug_type($value)));
        }

        if (1 !== preg_match('/^(?<hours>[0-9]{1,}):(?<minutes>[0-5][0-9]):(?<seconds>[0-5][0-9])$/', $value, $matches)) {
            throw new TransformationFailedException('Expected duration in HH:MM:SS format.');
        }

        return ((int)$matches['hours'] * 3600) + ((int)$matches['minutes'] * 60) + (int)$matches['seconds'];
    }
}
