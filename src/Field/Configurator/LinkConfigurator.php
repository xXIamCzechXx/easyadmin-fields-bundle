<?php

namespace Iamczech\EasyAdminFieldsBundle\Field\Configurator;

use EasyCorp\Bundle\EasyAdminBundle\Config\Asset;
use EasyCorp\Bundle\EasyAdminBundle\Config\Crud;
use EasyCorp\Bundle\EasyAdminBundle\Config\Option\EA;
use EasyCorp\Bundle\EasyAdminBundle\Context\AdminContext;
use EasyCorp\Bundle\EasyAdminBundle\Contracts\Field\FieldConfiguratorInterface;
use EasyCorp\Bundle\EasyAdminBundle\Dto\EntityDto;
use EasyCorp\Bundle\EasyAdminBundle\Dto\FieldDto;
use EasyCorp\Bundle\EasyAdminBundle\Field\AssociationField;
use EasyCorp\Bundle\EasyAdminBundle\Router\AdminUrlGeneratorInterface;
use Iamczech\EasyAdminFieldsBundle\Field\LinkField;
use InvalidArgumentException;
use Symfony\Component\Routing\Generator\UrlGeneratorInterface;

/**
 * @author Ing. Dominik Mach <xXIamCzechXx@gmail.com>
 */
final readonly class LinkConfigurator implements FieldConfiguratorInterface
{
    private const array SUPPORTED_CRUD_ACTIONS = [Crud::PAGE_EDIT, Crud::PAGE_INDEX];

    public function __construct(private UrlGeneratorInterface $urlGenerator) {}

    public function supports(FieldDto $field, EntityDto $entityDto): bool
    {
        return LinkField::class === $field->getFieldFqcn() || (AssociationField::class === $field->getFieldFqcn() && $field->getCustomOption(LinkField::OPTION_URL) instanceof AdminUrlGeneratorInterface);
    }

    public function configure(FieldDto $field, EntityDto $entityDto, AdminContext $context): void
    {
        $url = $field->getCustomOption(LinkField::OPTION_URL);

        if (AssociationField::class === $field->getFieldFqcn()) {
            if (!in_array($context->getCrud()?->getCurrentPage(), self::SUPPORTED_CRUD_ACTIONS, true)) {
                return;
            }

            if (!in_array($url->get(EA::CRUD_ACTION), self::SUPPORTED_CRUD_ACTIONS, true)) {
                throw new InvalidArgumentException(sprintf(
                    'Invalid action for LinkField: %s. Available actions are: %s.',
                    $url->get(EA::CRUD_ACTION), implode(', ', self::SUPPORTED_CRUD_ACTIONS),
                ));
            }

            $field->addFormTheme('@EasyAdminFields/theme/link.html.twig');
            $field->addCssAsset(Asset::new('@iamczech/easyadmin-fields/styles/link.css')->getAsDto());
            $field->setFormTypeOption('attr.'.LinkField::URL, $url);
            $field->setFormTypeOption('attr.'.EA::CRUD_CONTROLLER_FQCN, $url->get(EA::CRUD_CONTROLLER_FQCN));
            $field->setFormTypeOption('attr.'.EA::CRUD_ACTION, $url->get(EA::CRUD_ACTION));
            $field->setFormTypeOption('attr.'.LinkField::TARGET, $field->getCustomOption(LinkField::OPTION_TARGET));

            return;
        }

        $route = $field->getCustomOption(LinkField::OPTION_ROUTE);

        if ('' === $url && '' === $route) {
            throw new \RuntimeException(sprintf('The "%s" field must define a URL or route using "setLinkUrl()" or "setLinkRoute()".', $field->getProperty()));
        }

        if (Crud::PAGE_NEW !== $context->getCrud()->getCurrentPage() && '' !== $route) {
            $property = $field->getCustomOption(LinkField::OPTION_PROPERTY);
            $getter = sprintf('get%s', ucfirst($property));
            $value = $entityDto->getInstance()?->$getter();

            if (!empty($value)) {
                $url = $this->urlGenerator->generate($route, [$property => $value], UrlGeneratorInterface::ABSOLUTE_URL);
            }
        }

        $field->setCustomOption(LinkField::OPTION_URL, $url);
        $field->setFormTypeOptions([
            LinkField::OPTION_URL => $url,
            LinkField::OPTION_TARGET => $field->getCustomOption(LinkField::OPTION_TARGET),
            LinkField::OPTION_COPY => $field->getCustomOption(LinkField::OPTION_COPY),
        ]);
    }
}
