import { Controller } from "@hotwired/stimulus";

/**
 * @author Ing. Dominik Mach <xXIamCzechXx@gmail.com>
 */
const controller_copy = class extends Controller {

    static targets = ['icon'];
    static values = { clipboard: Boolean };

    connect() {
        this.field = this.element.querySelector('input');
        if (!this.clipboardValue) {
            this.setTargetElement();
        }
    }

    async updateValue(event) {
        event.preventDefault();

        if (this.clipboardValue) {
            await navigator.clipboard.writeText(this.field.value);
            this.iconTarget.classList.replace('fa-copy', 'fa-check');
            clearTimeout(this.timeout);
            this.timeout = setTimeout(() => this.iconTarget.classList.replace('fa-check', 'fa-copy'), 1200);

            return;
        }

        if (this.targetElements.length > 0) {
            this.field.value = this.targetElements.map((target) => target.value).join('-');
        }
    }

    setTargetElement() {
        const fieldNames = JSON.parse(this.field.dataset.target);
        this.targetElements = [];

        for (let name of fieldNames) {
            let target = document.getElementById(name);

            if (null === target) {
                console.error(`Wrong target specified for copy widget ("${name}").`);
            }

            this.targetElements.push(target);
        }
    }

    disconnect() {
        clearTimeout(this.timeout);
    }
}

export {
    controller_copy as default
};
