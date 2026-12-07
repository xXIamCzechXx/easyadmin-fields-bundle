import { Controller } from "@hotwired/stimulus";

/**
 * @author Ing. Dominik Mach <xXIamCzechXx@gmail.com>
 */
const controller_embed = class extends Controller {

    /**
     * Resize iframes when is loaded and also when the height of its content changes
     */
    connect() {
        if (this.element.dataset.baseSrc) {
            const embedContainer = this.element.closest('[data-embed-id]');
            const embedId = embedContainer?.dataset.embedId;

            const url = new URL(this.element.dataset.baseSrc, window.location.origin);

            if (embedId) {
                url.searchParams.set(this.element.dataset.propertyAlias, embedId);
            }

            this.element.src = url.toString();
        }

        this.element.addEventListener('load', this.observeContent);
        if (this.element.contentDocument?.readyState === 'complete') {
            this.observeContent();
        }
    }

    observeContent = () => {
        this.resizeObserver?.disconnect();
        this.colorSchemeListener?.abort();

        try {
            const frameWindow = this.element.contentWindow;
            const location = frameWindow.location;
            if (location.origin === window.location.origin && location.pathname !== '/admin' && !location.pathname.startsWith('/admin/')) {
                window.top.location.replace(location.href);
                return;
            }

            const content = this.element.contentDocument?.querySelector('[data-embed-content]');
            if (!content) {
                return;
            }

            const updateHeight = () => {
                this.element.style.height = `${Math.ceil(content.getBoundingClientRect().height)}px`;
            };

            this.colorSchemeListener = new AbortController();
            frameWindow.addEventListener('storage', this.syncColorScheme, {signal: this.colorSchemeListener.signal});

            updateHeight();
            this.resizeObserver = new frameWindow.ResizeObserver(updateHeight);
            this.resizeObserver.observe(content, {box: 'border-box'});
        } catch (error) {
            console.warn('resize: unable to read content of an iframe (other domain?)', error);
        }
    };

    syncColorScheme = (event) => {
        if (event.key !== 'ea/colorScheme') {
            return;
        }

        const {body} = event.currentTarget.document;
        const preference = event.newValue || body.dataset.eaDefaultColorScheme || 'auto';
        const isDark = body.dataset.eaDarkSchemeIsEnabled !== 'false'
            && (preference === 'dark' || (preference === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches));
        const scheme = isDark ? 'dark' : 'light';

        body.classList.toggle('ea-dark-scheme', isDark);
        body.classList.toggle('ea-light-scheme', !isDark);
        body.dataset.bsTheme = scheme;
        body.style.colorScheme = scheme;
    };

    disconnect() {
        this.element.removeEventListener('load', this.observeContent);
        this.resizeObserver?.disconnect();
        this.colorSchemeListener?.abort();
    }
}

export {
    controller_embed as default
};
