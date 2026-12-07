import { Controller } from "@hotwired/stimulus";
import Inputmask from 'inputmask';

/**
 * @author Ing. Dominik Mach <xXIamCzechXx@gmail.com>
 */
const controller_duration = class extends Controller {

    static targets = ['input'];

    static values = {
        step: { type: Number, default: 1 },
        mask: { type: String, default: '99:99:99' },
        showMaskOnHover: { type: Boolean, default: false },
        showMaskOnFocus: { type: Boolean, default: true },
        clearIncomplete: { type: Boolean, default: false },
    };

    connect() {
        this.createMask();
        this.normalize();
    }

    inputTargetConnected(input) {
        input.addEventListener('keydown', this.handleKeydown);
        input.addEventListener('blur', this.handleBlur);
        input.addEventListener('wheel', this.handleWheel, { passive: false });
    }

    inputTargetDisconnected(input) {
        input.removeEventListener('keydown', this.handleKeydown);
        input.removeEventListener('blur', this.handleBlur);
        input.removeEventListener('wheel', this.handleWheel);
    }

    increment() {
        this.setSeconds(this.getSeconds() + this.stepValue);
    }

    decrement() {
        this.setSeconds(Math.max(0, this.getSeconds() - this.stepValue));
    }

    normalize() {
        this.setSeconds(this.getSeconds(), false);
    }

    createMask() {
        if (!this.hasInputTarget) {
            return;
        }

        (Inputmask.default ?? Inputmask)({
            mask: this.maskValue,
            showMaskOnHover: this.showMaskOnHoverValue,
            showMaskOnFocus: this.showMaskOnFocusValue,
            clearIncomplete: this.clearIncompleteValue,
            placeholder: this.inputTarget.placeholder || '0',
        }).mask(this.inputTarget);
    }

    destroyMask() {
        if (!this.hasInputTarget || !this.inputTarget.inputmask) {
            return;
        }
        this.inputTarget.inputmask.remove();
    }

    handleKeydown = (event) => {
        if ('ArrowUp' === event.key) {
            event.preventDefault();
            this.increment();
            return;
        }
        if ('ArrowDown' === event.key) {
            event.preventDefault();
            this.decrement();
        }
    };

    handleBlur = () => {
        this.normalize();
    };

    handleWheel = (event) => {
        if (document.activeElement !== this.inputTarget) {
            return;
        }
        event.preventDefault();

        if (0 > event.deltaY) {
            this.increment();
            return;
        }
        this.decrement();
    };

    getSeconds() {
        const value = this.inputTarget.inputmask ? this.inputTarget.inputmask.unmaskedvalue() : this.inputTarget.value.replace(/\D/g, '');

        const normalizedValue = value.padStart(6, '0').slice(-6);
        const hours = Number(normalizedValue.slice(0, 2));
        const minutes = Number(normalizedValue.slice(2, 4));
        const seconds = Number(normalizedValue.slice(4, 6));
        return (hours * 3600) + (minutes * 60) + seconds;
    }

    setSeconds(seconds, dispatchChange = true) {
        const value = this.formatSeconds(seconds);
        this.inputTarget.value = value;

        if (this.inputTarget.inputmask) {
            this.inputTarget.inputmask.setValue(value);
        }
        this.dispatchNativeEvents(dispatchChange);
    }

    formatSeconds(seconds) {
        const normalizedSeconds = Math.max(0, Number(seconds) || 0);
        const hours = Math.floor(normalizedSeconds / 3600);
        const minutes = Math.floor((normalizedSeconds % 3600) / 60);
        const remainingSeconds = normalizedSeconds % 60;

        return [
            String(hours).padStart(2, '0'),
            String(minutes).padStart(2, '0'),
            String(remainingSeconds).padStart(2, '0'),
        ].join(':');
    }

    dispatchNativeEvents(dispatchChange) {
        this.inputTarget.dispatchEvent(new Event('input', { bubbles: true }));
        if (true !== dispatchChange) {
            return;
        }

        this.inputTarget.dispatchEvent(new Event('change', { bubbles: true }));
    }

    disconnect() {
        this.destroyMask();
    }
}

export {
    controller_duration as default
};
