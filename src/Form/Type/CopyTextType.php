<?php

namespace Iamczech\EasyAdminFieldsBundle\Form\Type;

use Symfony\Component\Form\AbstractType;
use Symfony\Component\Form\Extension\Core\Type\TextType;
use Symfony\Component\Form\FormInterface;
use Symfony\Component\Form\FormView;
use Symfony\Component\OptionsResolver\OptionsResolver;

/**
 * @author Ing. Dominik Mach <xXIamCzechXx@gmail.com>
 */
final class CopyTextType extends AbstractType
{
    public function getBlockPrefix(): string
    {
        return 'copy_text'; // copy_text_widget
    }

    public function configureOptions(OptionsResolver $resolver): void
    {
        $resolver
            ->setRequired(['target'])
            ->setDefaults(['copy_to_clipboard' => false])
            ->setAllowedTypes('target', ['string'])
            ->setAllowedTypes('copy_to_clipboard', 'bool');
    }

    public function buildView(FormView $view, FormInterface $form, array $options): void
    {
        $view->vars['target'] = $options['target'];
        $view->vars['copy_to_clipboard'] = $options['copy_to_clipboard'];
    }

    public function getParent(): string
    {
        return TextType::class;
    }
}
