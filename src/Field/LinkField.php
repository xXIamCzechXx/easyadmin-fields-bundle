<?php

namespace Iamczech\EasyAdminFieldsBundle\Field;

use EasyCorp\Bundle\EasyAdminBundle\Contracts\Field\FieldInterface;
use EasyCorp\Bundle\EasyAdminBundle\Field\AssociationField;
use EasyCorp\Bundle\EasyAdminBundle\Field\FieldTrait;
use EasyCorp\Bundle\EasyAdminBundle\Router\AdminUrlGeneratorInterface;
use Iamczech\EasyAdminFieldsBundle\Form\Type\LinkType;
use Symfony\Component\OptionsResolver\OptionsResolver;
use Symfony\Contracts\Translation\TranslatableInterface;

/**
 * @author Ing. Dominik Mach <xXIamCzechXx@gmail.com>
 */
final class LinkField implements FieldInterface
{
    use FieldTrait;

    public const URL = 'url';
    public const TARGET = 'target';
    public const OPTION_PROPERTY = 'iamczech_link_property';
    public const OPTION_URL = 'iamczech_link_url';
    public const OPTION_ROUTE = 'iamczech_link_route';
    public const OPTION_TARGET = 'iamczech_link_target';
    public const OPTION_COPY = 'iamczech_link_copy';

    public static function new(string $propertyName, TranslatableInterface|string|bool|null $label = null): self
    {
        return (new self())
            ->setProperty(sprintf('link_%s', $propertyName))
            ->setLinkProperty($propertyName)
            ->setLabel($label)
            ->setTemplatePath('@EasyAdminFields/field/link.html.twig')
            ->setFormType(LinkType::class)
            ->addFormTheme('@EasyAdminFields/theme/link.html.twig')
            ->addCssFiles('@iamczech/easyadmin-fields/styles/link.css')
            ->setFormTypeOption('mapped', false)
            ->addCssClass('field-text')
            ->setDisabled()
            ->setDefaultColumns('col-md-6 col-xxl-5')
            ->setCustomOption(self::OPTION_URL, '')
            ->setCustomOption(self::OPTION_ROUTE, '')
            ->setCustomOption(self::OPTION_TARGET, '_blank')
            ->setCustomOption(self::OPTION_COPY, false);
    }

    public function setLinkProperty(?string $property): self
    {
        $this->setCustomOption(self::OPTION_PROPERTY, $property);

        return $this;
    }

    public function setLinkUrl(?string $url): self
    {
        $this->setCustomOption(self::OPTION_URL, $url ?? '');

        return $this;
    }

    public function setLinkRoute(?string $route): self
    {
        $this->setCustomOption(self::OPTION_ROUTE, $route ?? '');

        return $this;
    }

    public function setTarget(?string $target): self
    {
        $this->setCustomOption(self::OPTION_TARGET, $target ?? '_blank');

        return $this;
    }

    public function copyToClipboard(bool $copy = true): self
    {
        $this->setCustomOption(self::OPTION_COPY, $copy);

        return $this;
    }

    /**
     * @throws \InvalidArgumentException
     */
    public static function link(FieldInterface $field, array $options = []): FieldInterface
    {
        $resolver = new OptionsResolver();
        self::configureOptions($resolver);

        $options = $resolver->resolve($options);

        if (!$field instanceof AssociationField) {
            throw new \InvalidArgumentException(sprintf(
                "Associated field to a LinkField should be an instance of AssociationField, instance of %s given",
                get_class($field)
            ));
        }

        // Keep this field's URL independent of later changes to the shared generator.
        return $field
            ->setCustomOption(self::OPTION_URL, clone $options[self::URL])
            ->setCustomOption(self::OPTION_TARGET, $options[self::TARGET]);
    }

    private static function configureOptions(OptionsResolver $resolver): void
    {
        $resolver->setDefaults([
            self::TARGET => '_blank',
        ]);

        $resolver
            ->setRequired(self::URL)
            ->setAllowedTypes(self::URL, AdminUrlGeneratorInterface::class);
    }
}
