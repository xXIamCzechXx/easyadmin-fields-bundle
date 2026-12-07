<?php

namespace Iamczech\EasyAdminFieldsBundle\Field;

use EasyCorp\Bundle\EasyAdminBundle\Contracts\Field\FieldInterface;
use EasyCorp\Bundle\EasyAdminBundle\Field\DateTimeField;
use EasyCorp\Bundle\EasyAdminBundle\Field\FieldTrait;
use InvalidArgumentException;
use Symfony\Component\Form\Extension\Core\Type\DateType;
use Symfony\Contracts\Translation\TranslatableInterface;
use function in_array;

/**
 * @author Javier Eguiluz <javier.eguiluz@gmail.com>
 */
final class DateField implements FieldInterface
{
    use FieldTrait;

    public const OPTION_DATE_PATTERN = 'datePattern';
    public const OPTION_WIDGET = 'widget';
    public const OPTION_SHOW_CLEAR_BUTTON = 'showClearButton';
    public const OPTION_CLEAR_BUTTON_LABEL = 'clearButtonLabel';
    public const OPTION_CLEAR_BUTTON_ICON = 'clearButtonIcon';
    public const OPTION_MODIFIER_BUTTONS = 'modifierButtons';

    public const MODIFIER_DAY = 'day';
    public const MODIFIER_MONTH = 'month';
    public const MODIFIER_YEAR = 'year';

    public static function new(string $propertyName, TranslatableInterface|string|bool|null $label = null): self
    {
        return new self()
            ->setProperty($propertyName)
            ->setLabel($label)
            ->setTemplateName('crud/field/date')
            ->setFormType(DateType::class)
            ->addCssClass('field-date')
            ->setDefaultColumns('col-md-6 col-xxl-5')
            // ->addCssFiles('@iamczech/easyadmin-fields/styles/date.css')
            ->addFormTheme('@EasyAdminFields/theme/date.html.twig')
            // the proper default values of these options are set on the Crud class
            ->setCustomOption(self::OPTION_DATE_PATTERN, null)
            ->setCustomOption(DateTimeField::OPTION_TIMEZONE, null)
            ->setCustomOption(self::OPTION_WIDGET, DateTimeField::WIDGET_NATIVE)
            ->setCustomOption(self::OPTION_SHOW_CLEAR_BUTTON, false)
            ->setCustomOption(self::OPTION_CLEAR_BUTTON_LABEL, 'Clear')
            ->setCustomOption(self::OPTION_CLEAR_BUTTON_ICON, 'fa-solid fa-xmark')
            ->setCustomOption(self::OPTION_MODIFIER_BUTTONS, []);
    }

    public function showClearButton(bool $show = true): self
    {
        $this->setCustomOption(self::OPTION_SHOW_CLEAR_BUTTON, $show);

        return $this;
    }

    public function setClearButtonLabel(string $label): self
    {
        $this->setCustomOption(self::OPTION_CLEAR_BUTTON_LABEL, $label);

        return $this;
    }

    public function setClearButtonIcon(string $icon): self
    {
        $this->setCustomOption(self::OPTION_CLEAR_BUTTON_ICON, $icon);

        return $this;
    }

    /**
     * Adds a button that sets the date to now + the given modifiers stacked together.
     *
     * Each modifier is ['unit' => 'day'|'month'|'year', 'value' => int].
     *
     * Examples:
     *   ->addModifierButton('+14 days', 'fa-solid fa-calendar-plus', [
     *       ['unit' => DateField::MODIFIER_DAY, 'value' => 14],
     *   ])
     *   ->addModifierButton('+1 year +1 day', 'fa-solid fa-calendar-plus', [
     *       ['unit' => DateField::MODIFIER_YEAR, 'value' => 1],
     *       ['unit' => DateField::MODIFIER_DAY, 'value' => 1],
     *   ])
     *
     * @param string $label
     * @param string $icon
     * @param string $modifier
     * @param int $value
     * @return DateField
     */
    public function addModifierButton(string $label, string $icon, string $modifier, int $value): self
    {

        if (!in_array($modifier, [self::MODIFIER_DAY, self::MODIFIER_MONTH, self::MODIFIER_YEAR], true)) {
            throw new InvalidArgumentException(sprintf(
                'Invalid modifier unit "%s". Use DateField::MODIFIER_DAY, MODIFIER_MONTH or MODIFIER_YEAR.',
                $modifier
            ));
        }

        $buttons = $this->dto->getCustomOption(self::OPTION_MODIFIER_BUTTONS) ?? [];
        $buttons[] = [
            'label' => $label,
            'icon' => $icon,
            'modifiers' => ['unit' => $modifier, 'value' => $value],
        ];

        $this->setCustomOption(self::OPTION_MODIFIER_BUTTONS, $buttons);

        return $this;
    }

    /**
     * @param string $timezoneId A valid PHP timezone ID
     */
    public function setTimezone(string $timezoneId): self
    {
        if (!in_array($timezoneId, timezone_identifiers_list(), true)) {
            throw new InvalidArgumentException(sprintf('The "%s" timezone is not a valid PHP timezone ID. Use any of the values listed at https://www.php.net/manual/en/timezones.php', $timezoneId));
        }

        $this->setCustomOption(DateTimeField::OPTION_TIMEZONE, $timezoneId);

        return $this;
    }

    /**
     * @param string $dateFormatOrPattern A format name ('short', 'medium', 'long', 'full') or a valid ICU Datetime Pattern (see https://unicode-org.github.io/icu/userguide/format_parse/datetime/)
     */
    public function setFormat(string $dateFormatOrPattern): self
    {
        if (DateTimeField::FORMAT_NONE === $dateFormatOrPattern || '' === trim($dateFormatOrPattern)) {
            $validDateFormatsWithoutNone = array_filter(
                DateTimeField::VALID_DATE_FORMATS,
                static fn (string $format): bool => DateTimeField::FORMAT_NONE !== $format
            );

            throw new InvalidArgumentException(sprintf('The argument of the "%s()" method cannot be "%s" or an empty string. Use either the special date formats (%s) or a datetime Intl pattern.', __METHOD__, DateTimeField::FORMAT_NONE, implode(', ', $validDateFormatsWithoutNone)));
        }

        $this->setCustomOption(self::OPTION_DATE_PATTERN, $dateFormatOrPattern);

        return $this;
    }

    /**
     * Uses native HTML5 widgets when rendering this field in forms.
     */
    public function renderAsNativeWidget(bool $asNative = true): self
    {
        if (false === $asNative) {
            $this->renderAsChoice();
        } else {
            $this->setCustomOption(self::OPTION_WIDGET, DateTimeField::WIDGET_NATIVE);
        }

        return $this;
    }

    /**
     * Uses <select> lists when rendering this field in forms.
     */
    public function renderAsChoice(bool $asChoice = true): self
    {
        if (false === $asChoice) {
            $this->renderAsNativeWidget();
        } else {
            $this->setCustomOption(self::OPTION_WIDGET, DateTimeField::WIDGET_CHOICE);
        }

        return $this;
    }

    /**
     * Uses <input type="text"> elements when rendering this field in forms.
     */
    public function renderAsText(bool $asText = true): self
    {
        if (false === $asText) {
            $this->renderAsNativeWidget();
        } else {
            $this->setCustomOption(self::OPTION_WIDGET, DateTimeField::WIDGET_TEXT);
        }

        return $this;
    }
}
