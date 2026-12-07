import { Controller } from "@hotwired/stimulus";

/**
 * @author Ing. Dominik Mach <xXIamCzechXx@gmail.com>
 *
 * Compatible with EasyAdmin 5.0.2 + Bootstrap 5.
 */
const controller_configurable = class extends Controller {

    static values = {
        url: String,
        title: { type: String, default: 'Správa verzí' },
    };

    #modalHiddenHandler = null;
    #iframeLoadHandler  = null;

    connect() {
        this.addCreateButton();
    }

    addCreateButton() {
        const button = document.createElement('button');
        button.className = 'btn btn-link field-collection-add-button btn-secondary mb-2 position-absolute end-0';
        button.style = 'top: -15px;';
        button.innerHTML = '<i class="fa-solid fa-code-branch"></i>' + this.titleValue;

        button.addEventListener('click', async (event) => {
            event.preventDefault();
            event.stopPropagation();
            this.openModal();
        });

        const wrapper = this.element.closest('.field-collection') ?? this.element.closest('.form-widget') ?? this.element.parentElement;
        if (!wrapper) {
            return;
        }

        wrapper.prepend(button);
    }

    /**
     * Ensures embed=1 is present without disturbing other params.
     */
    embedUrl(rawUrl) {
        try {
            const url = new URL(rawUrl, window.location.href);
            url.searchParams.set('embed', '1');
            return url.toString();
        } catch {
            const sep = rawUrl.includes('?') ? '&' : '?';
            return `${rawUrl}${sep}embed=1`;
        }
    }

    // -------------------------------------------------------------------------
    // Modal
    // -------------------------------------------------------------------------
    openModal() {
        const modalElement = this.getOrCreateModal();
        const bsModal = window.bootstrap.Modal.getOrCreateInstance(modalElement);

        // On dismiss: reload host page so parent form reflects any changes,
        // and reset the iframe so it doesn't flash old content next open.
        if (!this.#modalHiddenHandler) {
            this.#modalHiddenHandler = () => {
                window.location.reload();
            };
            modalElement.addEventListener('hidden.bs.modal', this.#modalHiddenHandler);
        }

        // Point the iframe at the initial URL and show the modal.
        const iframe = modalElement.querySelector('.ea-configurable-iframe');
        iframe.src = this.embedUrl(this.urlValue);

        bsModal.show();
    }

    // -------------------------------------------------------------------------
    // Iframe load handler
    //
    // Every time the iframe finishes loading a page we:
    //   1. Sync the modal title from the page's <h1>.
    //   2. Intercept any further navigations inside the iframe to ensure
    //      embed=1 stays on every URL (EA links don't carry it forward).
    // -------------------------------------------------------------------------
    attachIframeHandlers(iframe) {
        if (this.#iframeLoadHandler) {
            iframe.removeEventListener('load', this.#iframeLoadHandler);
        }

        this.#iframeLoadHandler = () => {
            try {
                const iframeDoc  = iframe.contentDocument || iframe.contentWindow.document;
                const iframeWin  = iframe.contentWindow;
                const modalElement = this.getOrCreateModal();
                const modalTitle   = modalElement.querySelector('.modal-title');

                // 2. Intercept <a> clicks so embed=1 is preserved on navigation.
                //    Forms already submit to their action URLs; we rewrite those too.
                this.injectEmbedIntoIframe(iframeDoc, iframeWin);

            } catch (e) {
                // Cross-origin access will throw — nothing we can do in that case.
                console.warn('[configurable_controller] Could not access iframe document:', e.message);
            }
        };

        iframe.addEventListener('load', this.#iframeLoadHandler);
    }

    /**
     * Rewrites all links and form actions inside the iframe document to include
     * embed=1, so EA never renders the full layout mid-navigation.
     */
    injectEmbedIntoIframe(doc, win) {
        // Links
        doc.querySelectorAll('a[href]').forEach((link) => {
            if (link.dataset.embedInjected) return;
            link.dataset.embedInjected = '1';

            const href = link.getAttribute('href');
            if (!href || href.startsWith('#') || href.startsWith('javascript')) return;

            try {
                const url = new URL(href, win.location.href);
                // Only rewrite same-origin links.
                if (url.origin !== window.location.origin) return;
                url.searchParams.set('embed', '1');
                link.setAttribute('href', url.toString());
            } catch { /* ignore malformed hrefs */ }
        });

        // Form actions
        doc.querySelectorAll('form[action]').forEach((form) => {
            if (form.dataset.embedInjected) return;
            form.dataset.embedInjected = '1';

            const action = form.getAttribute('action');
            if (!action) return;

            try {
                const url = new URL(action, win.location.href);
                if (url.origin !== window.location.origin) return;
                url.searchParams.set('embed', '1');
                form.setAttribute('action', url.toString());
            } catch { /* ignore */ }
        });
    }

    getOrCreateModal() {
        const existing = document.getElementById('ea-configurable-modal');
        if (existing) return existing;

        const modal = document.createElement('div');
        modal.id = 'ea-configurable-modal';
        modal.className = 'modal fade';
        modal.tabIndex = -1;
        modal.setAttribute('aria-hidden', 'true');
        modal.setAttribute('data-bs-keyboard', 'false');

        // Use a tall fixed-height body so the iframe has room to render EA pages.
        modal.innerHTML = `
            <div class="modal-dialog modal-xl modal-dialog-scrollable">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">${this.titleValue}</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                    </div>
                    <div class="modal-body p-0" style="overflow:hidden; height:80vh;">
                        <iframe
                            class="ea-configurable-iframe"
                            style="width:100%;height:100%;border:none;"
                            src="about:blank"
                        ></iframe>
                    </div>
                </div>
            </div>
        `;

        document.body.append(modal);

        // Attach iframe load handler once the element exists.
        const iframe = modal.querySelector('.ea-configurable-iframe');
        this.attachIframeHandlers(iframe);

        return modal;
    }

    disconnect() {
        const modalElement = document.getElementById('ea-configurable-modal');
        if (modalElement && this.#modalHiddenHandler) {
            modalElement.removeEventListener('hidden.bs.modal', this.#modalHiddenHandler);
        }
        super.disconnect();
    }
};

export {
    controller_configurable as default
};
