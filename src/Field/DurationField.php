<?php

namespace Iamczech\EasyAdminFieldsBundle\Field;

use EasyCorp\Bundle\EasyAdminBundle\Contracts\Field\FieldInterface;
use EasyCorp\Bundle\EasyAdminBundle\Field\FieldTrait;
use Iamczech\EasyAdminFieldsBundle\Form\Type\DurationType;
use Symfony\Contracts\Translation\TranslatableInterface;

/**
 * @author Ing. Dominik Mach <xXIamCzechXx@gmail.com>
 */
class DurationField implements FieldInterface
{
    use FieldTrait;

    public static function new(string $propertyName, TranslatableInterface|string|bool|null $label = null): self
    {
        return (new self())
            ->setProperty($propertyName)
            ->setLabel($label)
            ->setTemplatePath('@EasyAdminFields/field/duration.html.twig')
            ->setFormType(DurationType::class)
            ->addFormTheme('@EasyAdminFields/theme/duration.html.twig')
            ->addCssClass('field-text')
            ->addCssFiles('@iamczech/easyadmin-fields/styles/duration.css')
            ->setDefaultColumns('col-md-6 col-xxl-5');
    }
}
