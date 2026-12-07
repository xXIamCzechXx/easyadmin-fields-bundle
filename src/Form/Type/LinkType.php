<?php

namespace Iamczech\EasyAdminFieldsBundle\Form\Type;

use Iamczech\EasyAdminFieldsBundle\Field\LinkField;
use Symfony\Component\Form\AbstractType;
use Symfony\Component\Form\Extension\Core\Type\TextType;
use Symfony\Component\Form\FormInterface;
use Symfony\Component\Form\FormView;
use Symfony\Component\OptionsResolver\OptionsResolver;

/**
 * @author Ing. Dominik Mach <xXIamCzechXx@gmail.com>
 */
final class LinkType extends AbstractType
{
    public function getBlockPrefix(): string
    {
        return 'link';
    }

    public function configureOptions(OptionsResolver $resolver): void
    {
        $resolver
            ->setDefaults([
                LinkField::OPTION_URL => '',
                LinkField::OPTION_ROUTE => '',
                LinkField::OPTION_TARGET => '_blank',
                LinkField::OPTION_COPY => false,
            ])
            ->setAllowedTypes(LinkField::OPTION_URL, 'string')
            ->setAllowedTypes(LinkField::OPTION_ROUTE, 'string')
            ->setAllowedTypes(LinkField::OPTION_TARGET, 'string')
            ->setAllowedTypes(LinkField::OPTION_COPY, 'bool');
    }

    public function buildView(FormView $view, FormInterface $form, array $options): void
    {
        $view->vars['value'] = $options[LinkField::OPTION_URL];
        $view->vars[LinkField::OPTION_URL] = $options[LinkField::OPTION_URL];
        $view->vars[LinkField::OPTION_TARGET] = $options[LinkField::OPTION_TARGET];
        $view->vars[LinkField::OPTION_COPY] = $options[LinkField::OPTION_COPY];
    }

    public function getParent(): string
    {
        return TextType::class;
    }
}
