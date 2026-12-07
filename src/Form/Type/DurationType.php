<?php

namespace Iamczech\EasyAdminFieldsBundle\Form\Type;

use Iamczech\EasyAdminFieldsBundle\Form\Transformer\DurationTransformer;
use Symfony\Component\Form\AbstractType;
use Symfony\Component\Form\Extension\Core\Type\TextType;
use Symfony\Component\Form\FormBuilderInterface;
use Symfony\Component\Form\FormInterface;
use Symfony\Component\Form\FormView;
use Symfony\Component\OptionsResolver\OptionsResolver;

/**
 * @author Ing. Dominik Mach <xXIamCzechXx@gmail.com>
 */
final class DurationType extends AbstractType
{
    public function __construct(private readonly DurationTransformer $durationTransformer) {}

    public function getBlockPrefix(): string
    {
        return 'duration'; // duration_widget
    }

    public function buildForm(FormBuilderInterface $builder, array $options): void
    {
        $builder->addModelTransformer($this->durationTransformer);
    }

    public function configureOptions(OptionsResolver $resolver): void
    {
        $resolver->setDefaults([
            'duration_step' => 1,
            'attr' => [
                'placeholder' => '00:00:00',
                'autocomplete' => 'off',
                'inputmode' => 'numeric',
            ],
        ])->setAllowedTypes('duration_step', ['int']);
    }

    public function buildView(FormView $view, FormInterface $form, array $options): void
    {
        $view->vars['duration_step'] = $options['duration_step'];
    }

    public function getParent(): string
    {
        return TextType::class;
    }
}
