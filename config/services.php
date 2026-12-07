<?php

namespace Symfony\Component\DependencyInjection\Loader\Configurator;

use EasyCorp\Bundle\EasyAdminBundle\Asset\AssetPackage;
use Iamczech\EasyAdminFieldsBundle\Field\Configurator\AssociationConfigurator;
use Iamczech\EasyAdminFieldsBundle\Field\Configurator\CollectionExtendFieldConfigurator;
use Iamczech\EasyAdminFieldsBundle\Field\Configurator\CopyTextConfigurator;
use Iamczech\EasyAdminFieldsBundle\Field\Configurator\DateTimeConfigurator;
use Iamczech\EasyAdminFieldsBundle\Field\Configurator\EmbedConfigurator;
use Iamczech\EasyAdminFieldsBundle\Field\Configurator\LockedTextConfigurator;
use Iamczech\EasyAdminFieldsBundle\Field\Configurator\LinkConfigurator;
use Iamczech\EasyAdminFieldsBundle\Field\Configurator\QrConfigurator;
use Iamczech\EasyAdminFieldsBundle\Form\EventListener\DependentAutocompleteSubscriber;
use Iamczech\EasyAdminFieldsBundle\Form\Extension\EntityTypeExtension;
use Iamczech\EasyAdminFieldsBundle\Form\Transformer\DurationTransformer;
use Iamczech\EasyAdminFieldsBundle\Form\Type\DurationType;
use Iamczech\EasyAdminFieldsBundle\Service\TreeConfigurator;
use Iamczech\EasyAdminFieldsBundle\Twig\DurationExtension;

/**
 * @author Ing. Dominik Mach <xXIamCzechXx@gmail.com>
 */
return static function (ContainerConfigurator $container)
{
    $container->services()->defaults()->public()

    ->set(AssetPackage::class)
        ->arg(0, service('request_stack'))
        ->tag('assets.package', ['package' => AssetPackage::PACKAGE_NAME])

    ->set(\Iamczech\EasyAdminFieldsBundle\Service\EmbedConfigurator::class)
        ->autowire()
        ->autoconfigure()

    ->set(TreeConfigurator::class)
        ->autowire()
        ->autoconfigure()

    ->set(CopyTextConfigurator::class)
        ->autowire()
        ->autoconfigure()

    ->set(LockedTextConfigurator::class)
        ->autowire()
        ->autoconfigure()

    ->set(LinkConfigurator::class)
        ->autowire()
        ->autoconfigure()

    ->set(QrConfigurator::class)
        ->autowire()
        ->autoconfigure()

    ->set(EmbedConfigurator::class)
        ->autowire()
        ->autoconfigure()

    ->set(CollectionExtendFieldConfigurator::class)
        ->autowire()
        ->autoconfigure()

    ->set(AssociationConfigurator::class)
        ->autowire()
        ->autoconfigure()

    ->set(DateTimeConfigurator::class)
        ->autowire()
        ->autoconfigure()

    ->set(DependentAutocompleteSubscriber::class)
        ->autowire()
        ->autoconfigure()

    ->set(EntityTypeExtension::class)
        ->autowire()
        ->autoconfigure()

    ->set(DurationTransformer::class)
        ->autowire()
        ->autoconfigure()

    ->set(DurationType::class)
        ->autowire()
        ->autoconfigure()

    ->set(DurationExtension::class)
        ->tag('twig.extension');
};
