import { Controller } from "@hotwired/stimulus";

/**
 * @author Ing. Dominik Mach <xXIamCzechXx@gmail.com>
 */
const controller_date = class extends Controller {

    static targets = ['input'];

    connect() {
        super.connect();
    }

    clear(e) {
        e.preventDefault();

        if (!this.hasInputTarget) {
            return;
        }

        this.inputTarget.value = '';
        this.inputTarget.removeAttribute('value');

        this.inputTarget.dispatchEvent(new Event('input', { bubbles: true }));
        this.inputTarget.dispatchEvent(new Event('change', { bubbles: true }));
    }

    /**
     * Called by modifier buttons via:
     *   data-action="date#modify"
     *   data-date-modifiers-param="[{"unit":"day","value":14}]"
     *
     * Stacks all modifiers onto today's date and writes the result into the input.
     */
    modify(e) {
        e.preventDefault();

        if (!this.hasInputTarget) {
            return;
        }

        let date = new Date();
        let v = parseInt(e.params.modifiers.value, 10);

        switch (e.params.modifiers.unit) {
            case 'day':
                date.setDate(date.getDate() + v);
                break;
            case 'month':
                date.setMonth(date.getMonth() + v);
                break;
            case 'year':
                date.setFullYear(date.getFullYear() + v);
                break;
            default:
                console.warn('[date-controller] Unknown modifier unit:', unit);
        }

        let formatted = [
            date.getFullYear(),
            String(date.getMonth() + 1).padStart(2, '0'),
            String(date.getDate()).padStart(2, '0'),
        ].join('-');

        this.inputTarget.value = formatted;
        this.inputTarget.dispatchEvent(new Event('input', { bubbles: true }));
        this.inputTarget.dispatchEvent(new Event('change', { bubbles: true }));
    }

    disconnect() {
        super.disconnect();
    }
}

export {
    controller_date as default
};
