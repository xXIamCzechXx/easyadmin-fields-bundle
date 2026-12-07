<?php

namespace Iamczech\EasyAdminFieldsBundle\Field\Configurator;

use EasyCorp\Bundle\EasyAdminBundle\Context\AdminContext;
use EasyCorp\Bundle\EasyAdminBundle\Contracts\Field\FieldConfiguratorInterface;
use EasyCorp\Bundle\EasyAdminBundle\Dto\EntityDto;
use EasyCorp\Bundle\EasyAdminBundle\Dto\FieldDto;
use Iamczech\EasyAdminFieldsBundle\Field\CopyTextField;
use function Symfony\Component\Translation\t;
use Symfony\Contracts\Translation\TranslatableInterface;

/**
 * @author Ing. Dominik Mach <xXIamCzechXx@gmail.com>
 */
final class CopyTextConfigurator implements FieldConfiguratorInterface
{
    public function supports(FieldDto $field, EntityDto $entityDto): bool
    {
        return CopyTextField::class === $field->getFieldFqcn();
    }

    public function configure(FieldDto $field, EntityDto $entityDto, AdminContext $context): void
    {
        $targetFieldNames = (array) $field->getCustomOption(CopyTextField::OPTION_TARGET_FIELD_NAME);
        $copyToClipboard = $field->getCustomOption(CopyTextField::OPTION_COPY_TO_CLIPBOARD);
        if (!$copyToClipboard && [] === $targetFieldNames) {
            throw new \RuntimeException(sprintf('The "%s" field must define source fields using "setTargetFieldName()" or enable "copyToClipboard()".', $field->getProperty()));
        }

        $field->setFormTypeOption('target', implode('|', $targetFieldNames));
        $field->setFormTypeOption('copy_to_clipboard', $copyToClipboard);

        if ($copyToClipboard) {
            $field->setFormTypeOption('mapped', false);
            $field->setFormTypeOptionIfNotSet('data', $field->getValue());
            $field->setFormTypeOptionIfNotSet('attr.readonly', true);
            $field->setFormTypeOption('required', false);
        }

        if (null !== $copyLabel = $field->getCustomOption(CopyTextField::OPTION_COPY_BUTTON_LABEL)) {
            if (!$copyLabel instanceof TranslatableInterface) {
                $copyLabel = t($copyLabel, [], $context->getI18n()->getTranslationDomain());
            }

            $field->setFormTypeOption('attr.data-copy-text', $copyLabel);
        }
    }
}
