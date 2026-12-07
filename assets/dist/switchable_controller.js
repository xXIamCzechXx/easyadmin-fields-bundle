import { Controller } from "@hotwired/stimulus";

/**
 * @author Ing. Dominik Mach <xXIamCzechXx@gmail.com>
 */
const controller_switchable = class extends Controller {

    static values = {
        show: { type: Number, default: 0 }, // which index to show initially
    };

    connect() {
        this.onCollectionItemAdded = this.onCollectionItemAdded.bind(this);
        this.onCollectionItemRemoved = this.onCollectionItemRemoved.bind(this);

        document.addEventListener('ea.collection.item-added', this.onCollectionItemAdded);
        document.addEventListener('ea.collection.item-removed', this.onCollectionItemRemoved);

        this.refreshSelect();
    }

    onCollectionItemAdded() {
        this.refreshSelect();

        const newIndex = Math.max(0, this.items.length - 1);

        this.showValue = newIndex;
        this.setSelectOption(newIndex);
    }

    onCollectionItemRemoved() {
        this.refreshSelect();

        const savedIndex = this.getSavedIndex();

        if (null !== savedIndex) {
            this.setSelectOption(savedIndex);

            return;
        }

        this.setSelectOption(this.showValue);
    }

    refreshSelect() {
        this.items = Array.from(this.element.querySelectorAll('.field-collection-item'));

        if (this.selectWrapper) {
            this.restoreAddButton();
            this.selectWrapper.remove();
            this.selectWrapper = null;
            this.select = null;
        }

        if (!this.items.length) {
            this.items.forEach((item) => {
                item.style.display = '';
            });

            return;
        }

        this.renderSelect(); // this.select is now set after this call

        const savedIndex = this.getSavedIndex();

        if (null !== savedIndex) {
            this.setSelectOption(savedIndex);

            return;
        }

        this.setSelectOption(Math.max(0, this.items.length - 1));
    }

    renderSelect() {
        const select = document.createElement('select');

        select.className = 'iamczech-switchable-select form-select w-auto';
        select.addEventListener('change', () => {
            this.setSelectOption(parseInt(select.value, 10));
        });

        this.items.forEach((item, index) => {
            const option = document.createElement('option');
            const headerText = item.querySelector('.accordion-button')?.textContent?.trim() || null;

            option.textContent = headerText && headerText.length ? headerText : `Nový záznam #${index + 1}`;
            option.value = String(index);

            // Read color from the hidden input[name*="[color]"] inside this item
            const colorInput = item.querySelector('input[name*="[color]"]');
            if (colorInput?.value) {
                option.dataset.color = colorInput.value;
                option.style.color = colorInput.value;
                option.style.backgroundColor = colorInput.value === 'black' ? 'white' : '';
                option.style.fontWeight = '600';
            }

            select.appendChild(option);
        });

        const existingSelect = this.element.querySelector('.iamczech-switchable-select');

        if (existingSelect) {
            this.selectWrapper = existingSelect.parentNode;
            existingSelect.remove();
        } else {
            this.selectWrapper = document.createElement('div');
            this.selectWrapper.className = 'mb-3 d-flex align-items-center gap-2';
            this.selectWrapper.id = 'switchable-container';

            const legend = this.element.querySelector('legend');

            if (legend) {
                legend.classList.add('w-auto');
                legend.classList.add('p-0');
                this.selectWrapper.appendChild(legend);
            }
        }

        this.selectWrapper.appendChild(select);
        this.moveAddButtonToWrapper(this.selectWrapper);

        const list = this.element.querySelector('.ea-form-collection-items') || this.element;
        list.parentNode.insertBefore(this.selectWrapper, list);

        // this.select must be set before applySelectColor is ever called
        this.select = select;
    }

    moveAddButtonToWrapper(wrapper) {
        const addButton = this.element.querySelector('.field-collection-add-button');

        if (null === addButton) {
            return;
        }

        this.originalAddButtonParent = addButton.parentNode;
        this.originalAddButtonNextSibling = addButton.nextSibling;

        addButton.style.margin = '0';
        addButton.style.height = '30px';
        addButton.classList.add('btn-secondary');

        wrapper.appendChild(addButton);
    }

    restoreAddButton() {
        const addButton = this.selectWrapper?.querySelector('.field-collection-add-button');

        if (null === addButton || null === this.originalAddButtonParent) {
            return;
        }

        this.originalAddButtonParent.insertBefore(
            addButton,
            this.originalAddButtonNextSibling,
        );

        this.originalAddButtonParent = null;
        this.originalAddButtonNextSibling = null;
    }

    setSelectOption(index) {
        if (!Number.isFinite(index) || index < 0 || index >= this.items.length) {
            index = 0;
        }

        this.items.forEach((item, i) => {
            item.style.display = i === index ? '' : 'none';
        });

        if (this.select) {
            this.select.value = String(index); // must be set before applySelectColor reads options[index]
            this.applySelectColor(index);
        }

        this.showValue = index;
        this.saveIndex(index);
    }

    applySelectColor(index) {
        if (!this.select) {
            return;
        }

        const option = this.select.options[index];
        const color = option?.dataset.color;
        this.select.style.backgroundColor = color === 'black' ? 'white' : '';

        if (color) {
            this.select.style.color = color;
            this.select.style.fontWeight = '600';
            this.select.style.borderColor = color;
        } else {
            this.select.style.color = '';
            this.select.style.fontWeight = '';
            this.select.style.borderColor = '';
        }
    }

    getSavedIndex() {
        const value = sessionStorage.getItem(this.getStorageKey());
        if (null === value) {
            return null;
        }

        const index = parseInt(value, 10);
        if (!Number.isFinite(index)) {
            return null;
        }

        if (index < 0 || index >= this.items.length) {
            return null;
        }

        return index;
    }

    saveIndex(index) {
        sessionStorage.setItem(this.getStorageKey(), String(index));
    }

    getStorageKey() {
        const elementKey = this.element.id || this.element.getAttribute('name') || this.element.dataset.propertyName || this.getCollectionNameFromElement() || 'collection';

        return [
            'easyadmin',
            'switchable-collection',
            window.location.pathname,
            window.location.search,
            elementKey,
        ].join(':');
    }

    getCollectionNameFromElement() {
        const input = this.element.querySelector('input, select, textarea');

        if (!input?.name) {
            return null;
        }

        return input.name.split('[')[0];
    }

    disconnect() {
        document.removeEventListener('ea.collection.item-added', this.onCollectionItemAdded);
        document.removeEventListener('ea.collection.item-removed', this.onCollectionItemRemoved);

        if (this.selectWrapper) {
            this.restoreAddButton();
        }

        super.disconnect();
    }
};

export {
    controller_switchable as default
};
