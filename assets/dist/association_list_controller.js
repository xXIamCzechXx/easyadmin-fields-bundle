import { Controller } from '@hotwired/stimulus';

/**
 * @author Ing. Dominik Mach <xXIamCzechXx@gmail.com>
 */
const controller_association_list = class extends Controller {

    static targets = [
        'button',
        'field',
        'modal',
        'modalTitle',
        'modalSearch',
        'modalBody',
        'modalFooter',
    ];

    static values = {
        url: String,
        filters: Object,
        columns: Object,
        listColumns: Array,
        showFilter: Boolean,
        showSearch: Boolean,
        cancelLabel: String,
        validateLabel: String,
        selectionClass: { type: String, default: 'table-primary' },
    };

    connect() {
        this.selection = [];
        this.selectionLabels = new Map();
        this.currentFiltersForm = null;

        // Keep references when the modal leaves this controller's Stimulus scope.
        this.modalElements = Object.fromEntries(
            ['modal', 'modalTitle', 'modalSearch', 'modalBody', 'modalFooter'].map((name) => [name, this.targets.find(name)]),
        );
        this.modalWindow = window;
        try {
            if (window.top.bootstrap?.Modal) this.modalWindow = window.top;
        } catch (_) { /* A cross-origin parent cannot host the modal. */ }

        if (this.modalElements.modal && this.modalWindow !== window) {
            this.boundModalClick = (event) => {
                const action = event.target.closest(`[data-action*="click->${this.identifier}#"]`)
                    ?.dataset.action.split(/\s+/).find((action) => action.startsWith(`click->${this.identifier}#`))?.split('#')[1];
                if (['cancel', 'confirm', 'cancelFilters', 'submitFilters'].includes(action)) {
                    this[action](event);
                } else {
                    this.modalClick(event);
                }
            };
            this.boundModalSubmit = (event) => this.modalSubmit(event);
            this.modalElements.modal.addEventListener('click', this.boundModalClick);
            this.modalElements.modal.addEventListener('submit', this.boundModalSubmit);
            this.modalWindow.document.body.appendChild(this.modalElements.modal);
        }

        this.modalInstance = this.modalElements.modal
            ? new this.modalWindow.bootstrap.Modal(this.modalElements.modal)
            : null;

        // Prevent selector inputs from participating in the entity form submission.
        this.outerForm = this.element.closest('form');

        if (this.outerForm) {
            this.boundOuterSubmit = (e) => this.#handleOuterFormSubmit(e);
            this.boundOuterFormData = (e) => this.#handleOuterFormData(e);

            // Capture phase so we run before EasyAdmin/Turbo handlers.
            this.outerForm.addEventListener('submit', this.boundOuterSubmit, true);
            this.outerForm.addEventListener('formdata', this.boundOuterFormData, true);
        }
    }

    disconnect() {
        if (this.modalInstance) {
            const modal = this.modalElements.modal;
            const instance = this.modalInstance;
            if (this.modalWindow !== window) {
                modal.removeEventListener('click', this.boundModalClick);
                modal.removeEventListener('submit', this.boundModalSubmit);
                const hide = () => instance.hide();
                const restore = () => {
                    modal.removeEventListener('shown.bs.modal', hide);
                    instance.dispose();
                    this.element.appendChild(modal);
                };
                if (modal.style.display === 'block') {
                    modal.addEventListener('hidden.bs.modal', restore, { once: true });
                    modal.addEventListener('shown.bs.modal', hide, { once: true });
                    hide();
                } else {
                    restore();
                }
            } else {
                instance.dispose();
            }
            this.modalInstance = null;
        }

        if (this.outerForm) {
            if (this.boundOuterSubmit) {
                this.outerForm.removeEventListener('submit', this.boundOuterSubmit, true);
            }
            if (this.boundOuterFormData) {
                this.outerForm.removeEventListener('formdata', this.boundOuterFormData, true);
            }
            this.outerForm = null;
        }
    }

    open(e) {
        e.preventDefault();

        this.#syncInitialSelection();
        this.#setLoadingState(true);

        this.#loadContent(this.#resolveIndexUrl()).finally(() => {
            this.#setLoadingState(false);
        });
    }

    cancel(e) {
        e.preventDefault();
        this.selection = [];
        this.selectionLabels.clear();
        this.currentFiltersForm = null;
        this.modalInstance?.hide();
    }

    confirm(e) {
        e.preventDefault();

        this.#applySelectionToField();

        this.modalInstance?.hide();
    }

    rowClick(e) {
        const row = e.target.closest('tr[data-id]');

        if (null === row) {
            return;
        }

        e.preventDefault();
        this.#toggleRow(row);
    }

    async modalClick(e) {
        if (e.target.closest('.association-list-filters')) {
            return;
        }

        const searchClearLink = e.target.closest('.content-search-reset');

        if (null !== searchClearLink && this.modalElements.modalSearch.contains(searchClearLink)) {
            e.preventDefault();

            await this.#clearSearch();

            return;
        }

        const row = e.target.closest('tr[data-id]');

        if (null !== row && this.modalElements.modalBody.contains(row)) {
            e.preventDefault();
            this.#toggleRow(row);

            return;
        }

        const link = e.target.closest('a');

        if (null === link || false === this.modalElements.modalBody.contains(link)) {
            return;
        }

        if (link.dataset.modal) {
            return;
        }

        e.preventDefault();
        await this.#loadBodyOnly(link.href);
    }

    async modalSubmit(e) {
        const form = e.target;

        if (form?.tagName !== 'FORM') {
            return;
        }

        if (!this.modalElements.modal.contains(form)) {
            return;
        }

        // Skip filter forms — they are handled by submitFilters via button click
        if (form.closest('.association-list-filters')) {
            e.preventDefault();
            return;
        }

        e.preventDefault();

        // If this is the search form, merge active filter params into the URL
        const isSearchForm = form.querySelector('input[name="query"][type="search"]') !== null;
        if (isSearchForm) {
            await this.#submitSearchForm(form);
        } else {
            await this.#submitForm(form);
        }
    }

    async submitFilters(e) {
        e.preventDefault();

        if (this.currentFiltersForm?.tagName !== 'FORM') {
            return;
        }

        await this.#submitFiltersForm(this.currentFiltersForm);
    }

    async cancelFilters(e) {
        e.preventDefault();

        this.currentFiltersForm = null;

        await this.#loadContent(this.#resolveIndexUrl());
    }

    async #clearSearch() {
        const searchInput = this.modalElements.modalSearch.querySelector('input[name="query"][type="search"]');
        const searchForm = searchInput?.closest('form') ?? null;

        if (searchForm?.tagName !== 'FORM') {
            await this.#loadContent(this.#resolveIndexUrl());

            return;
        }

        searchInput.value = '';
        searchInput.dispatchEvent(new Event('input', { bubbles: true }));

        await this.#submitSearchForm(searchForm);
    }

    #toggleRow(row) {
        const id = String(row.dataset.id);

        if (!this.selection.includes(id)) {
            if (this.fieldTarget.hasAttribute('multiple')) {
                this.selection.push(id);
            } else {
                this.selection = [id];
                this.selectionLabels.clear();
            }

            this.selectionLabels.set(id, this.#getRowName(row));
        } else {
            this.selection = this.selection.filter((selectedId) => selectedId !== id);
            this.selectionLabels.delete(id);
        }

        this.#refreshSelectionDisplay();
    }

    #syncInitialSelection() {
        const value = this.#getFieldValue();

        this.selection = [];
        this.selectionLabels.clear();
        if (Array.isArray(value)) {
            this.selection = value.filter((item) => '' !== String(item)).map((item) => String(item));
        } else if (null !== value && '' !== String(value)) {
            this.selection = [String(value)];
        }

        this.selection.forEach((id) => this.selectionLabels.set(id, this.#getFieldLabel(id)));
    }

    #getFieldValue() {
        if (this.fieldTarget.tomselect) {
            const value = this.fieldTarget.tomselect.getValue();

            return Array.isArray(value) ? value : this.fieldTarget.multiple ? value.split(',') : value;
        }

        if (this.fieldTarget.multiple) {
            return Array.from(this.fieldTarget.selectedOptions).map((option) => option.value);
        }

        return this.fieldTarget.value;
    }

    #applySelectionToField() {
        const selection = this.fieldTarget.hasAttribute('multiple') ? this.selection : this.selection.slice(0, 1);

        if (this.fieldTarget.tomselect) {
            const instance = this.fieldTarget.tomselect;

            instance.clear(true);
            selection.forEach((id) => {
                if (!instance.options[id]) {
                    instance.addOption({
                        [instance.settings.valueField]: id,
                        [instance.settings.labelField]: this.#getSelectionLabel(id),
                    });
                }

                instance.addItem(id, true);
            });
            instance.refreshItems();
            this.dispatchNativeChange(this.fieldTarget);

            return;
        }

        if (this.fieldTarget instanceof HTMLSelectElement) {
            selection.forEach((id) => {
                if (!this.fieldTarget.querySelector(`option[value="${CSS.escape(id)}"]`)) {
                    this.fieldTarget.appendChild(new Option(this.#getSelectionLabel(id), id));
                }
            });

            Array.from(this.fieldTarget.options).forEach((option) => {
                option.selected = selection.includes(String(option.value));
            });

            this.dispatchNativeChange(this.fieldTarget);

            return;
        }

        this.fieldTarget.value = this.fieldTarget.hasAttribute('multiple') ? selection.join(',') : selection[0] ?? '';

        this.dispatchNativeChange(this.fieldTarget);
    }

    async #loadContent(url) {
        const response = await fetch(url, {
            headers: {
                'X-Requested-With': 'XMLHttpRequest',
            },
        });

        const html = await response.text();
        const documentFragment = this.parseHtml(html);

        const title = documentFragment.querySelector('.content-header-title .title')?.innerHTML ?? '';
        const content = documentFragment.querySelector('.content-body');

        this.currentFiltersForm = null;
        this.modalElements.modalTitle.innerHTML = title;
        this.modalElements.modalFooter.innerHTML = this.#buildFooter();

        await this.#populateModalControls(documentFragment);

        if (null !== content) {
            this.#populateModalBody(content);
        }

        this.modalInstance?.show();
    }

    async #loadBodyOnly(url) {
        const response = await fetch(url, {
            headers: {
                'X-Requested-With': 'XMLHttpRequest',
            },
        });

        const html = await response.text();

        await this.#populateFromResponse(html);
    }

    /**
     * Submit a generic (non-search, non-filter) form inside the modal.
     */
    async #submitForm(form) {
        const method = form.getAttribute('method') || 'get';
        const query = new URLSearchParams(new FormData(form)).toString();
        const action = form.getAttribute('action') || this.urlValue || this.fieldTarget.dataset.eaAjaxIndexUrl;
        const separator = action.includes('?') ? '&' : '?';
        const url = `${action}${separator}${query}`;

        const response = await fetch(url, {
            method: method.toUpperCase(),
            headers: {
                'X-Requested-With': 'XMLHttpRequest',
            },
        });

        const html = await response.text();

        await this.#populateFromResponse(html);
    }

    /**
     * Submit the search form, merging any currently-active filter params so
     * search + filters work simultaneously.
     */
    async #submitSearchForm(searchForm) {
        // Do NOT use new FormData(searchForm) — the modal lives inside the outer
        // <form>, so nested form tags are invalid HTML; the browser flattens them
        // and inputs may be temporarily disabled by #handleOuterFormSubmit, making
        // FormData return empty. Read the value directly from the DOM instead.
        const searchInput = this.modalElements.modalSearch.querySelector('input[name="query"][type="search"]');
        const baseUrl = new URL(this.#resolveIndexUrl(searchForm), window.location.origin);
        if (searchInput && '' !== searchInput.value) {
            baseUrl.searchParams.set('query', searchInput.value);
        }

        // Merge active filter values so search doesn't wipe out current filters
        if (this.currentFiltersForm?.tagName === 'FORM') {
            const filterParams = this.#serializeForm(this.currentFiltersForm, true);
            filterParams.forEach((value, key) => {
                baseUrl.searchParams.append(key, value);
            });
        }

        const response = await fetch(baseUrl, {
            headers: {
                'X-Requested-With': 'XMLHttpRequest',
            },
        });

        const html = await response.text();
        await this.#populateFromResponse(html, { preserveFilters: true });
    }

    /**
     * Submit the filter form, merging any current search query so filters +
     * search work simultaneously.
     */
    async #submitFiltersForm(filterForm) {
        const filterParams = this.#serializeForm(filterForm, true);
        const baseUrl = new URL(this.#resolveIndexUrl(filterForm), window.location.origin);

        // Merge active search query so filters don't wipe out current search
        const searchInput = this.modalElements.modalSearch.querySelector('input[name="query"][type="search"]');
        if (searchInput && searchInput.value.trim() !== '') {
            filterParams.set('query', searchInput.value.trim());
        }

        filterParams.forEach((value, key) => baseUrl.searchParams.append(key, value));

        const response = await fetch(baseUrl, {
            headers: {
                'X-Requested-With': 'XMLHttpRequest',
            },
        });

        const html = await response.text();
        await this.#populateFromResponse(html, { preserveFilters: false });
    }

    /**
     * Resolve the correct index URL to use as a base for form submissions.
     */
    #resolveIndexUrl(form = null) {
        // Prefer urlValue — it's always the clean canonical index URL.
        // Fall back to form action but strip volatile params (query, page)
        // so we never submit against a stale URL.
        const raw = this.urlValue
            || form?.getAttribute('action')
            || this.fieldTarget.dataset.eaAjaxIndexUrl
            || window.location.href;

        try {
            const u = new URL(raw, window.location.origin);
            u.searchParams.delete('query');
            u.searchParams.delete('page');

            Array.from(u.searchParams.keys())
                .filter((key) => 'filters' === key || key.startsWith('filters['))
                .forEach((key) => u.searchParams.delete(key));

            if (this.hasFiltersValue && this.filtersValue) {
                new URLSearchParams(this.serialize({ filters: this.filtersValue })).forEach((value, key) => {
                    u.searchParams.append(key, value);
                });
            }

            return u.toString();
        } catch {
            return raw;
        }
    }

    async #populateFromResponse(html, { preserveFilters = false } = {}) {
        const documentFragment = this.parseHtml(html);
        const title = documentFragment.querySelector('.content-header-title .title')?.innerHTML ?? '';
        const content = documentFragment.querySelector('.content-body');

        const previousFiltersForm = this.currentFiltersForm;

        this.currentFiltersForm = null;

        if ('' !== title) {
            this.modalElements.modalTitle.innerHTML = title;
        }

        this.modalElements.modalFooter.innerHTML = this.#buildFooter();

        await this.#populateModalControls(documentFragment);

        if (preserveFilters && previousFiltersForm?.tagName === 'FORM' && this.currentFiltersForm?.tagName !== 'FORM') {
            this.currentFiltersForm = previousFiltersForm;
        }

        if (null !== content) {
            this.#populateModalBody(content);
        }
    }

    async #populateModalControls(documentFragment) {
        this.modalElements.modalSearch.innerHTML = '';

        if (this.showSearchValue) {
            const searchInput = documentFragment.querySelector('input[name="query"][type="search"]');
            const searchForm = searchInput?.closest('form') ?? null;

            if (null !== searchForm) {
                const clonedSearchForm = searchForm.cloneNode(true);

                clonedSearchForm.removeAttribute('data-turbo');
                clonedSearchForm.classList.remove('pb-3', 'pb-4', 'mb-3', 'mb-4');
                clonedSearchForm.style.removeProperty('padding-bottom');

                const searchFormGroup = clonedSearchForm.querySelector('.form-group');

                if (null !== searchFormGroup) {
                    searchFormGroup.classList.remove('pb-3', 'pb-4', 'mb-3', 'mb-4');
                    searchFormGroup.style.removeProperty('padding-bottom');
                }

                clonedSearchForm.removeAttribute('data-turbo-frame');
                clonedSearchForm.removeAttribute('data-turbo-action');

                const resolvedAction = this.#resolveIndexUrl(searchForm);
                clonedSearchForm.setAttribute('action', resolvedAction);

                this.#sanitizeForOuterForm(clonedSearchForm);

                this.modalElements.modalSearch.appendChild(clonedSearchForm);

                // The modal lives inside the outer <form>, so nested <form> tags
                // are invalid HTML — the browser ignores inner forms and the search
                // input's Enter key submits the OUTER form instead of triggering
                // modalSubmit. We intercept keydown directly on the cloned input.
                const clonedInput = clonedSearchForm.querySelector('input[name="query"][type="search"]');
                if (clonedInput) {
                    clonedInput.addEventListener('keydown', (e) => {
                        if (e.key === 'Enter') {
                            e.preventDefault();
                            e.stopImmediatePropagation();
                            this.#submitSearchForm(clonedSearchForm);
                        }
                    });

                    // Also wire the submit button if present
                    const submitBtn = clonedSearchForm.querySelector('button[type="submit"], input[type="submit"]');
                    if (submitBtn) {
                        submitBtn.addEventListener('click', (e) => {
                            e.preventDefault();
                            e.stopImmediatePropagation();
                            this.#submitSearchForm(clonedSearchForm);
                        });
                    }

                    const resetLink = clonedSearchForm.querySelector('.content-search-reset');
                    if (resetLink?.tagName === 'A') {
                        resetLink.href = resolvedAction;
                    }
                }
            }
        }

        if (this.showFilterValue) {
            const filtersButton = documentFragment.querySelector(
                '.action-filters-button[data-href], [data-bs-target="#modal-filters"]',
            );

            if (null !== filtersButton && filtersButton.dataset.href) {
                await this.#loadFiltersContent(filtersButton.dataset.href);
            }
        }
    }

    async #loadFiltersContent(url) {
        const response = await fetch(url, {
            headers: {
                'X-Requested-With': 'XMLHttpRequest',
            },
        });

        const html = await response.text();
        const documentFragment = this.parseHtml(html);
        const wrapper = document.createElement('div');

        wrapper.classList.add('association-list-filters');
        wrapper.innerHTML = documentFragment.body.innerHTML;

        const filterForm = wrapper.querySelector('form');
        if (filterForm?.tagName === 'FORM') {
            const resolvedAction = this.#resolveIndexUrl(filterForm);
            filterForm.setAttribute('action', resolvedAction);

            this.#sanitizeForOuterForm(filterForm);
            this.#initializeFilters(filterForm);
        }

        this.modalElements.modalSearch.appendChild(wrapper);
        this.#initializeInsertedEasyAdminContent(wrapper);
        this.#appendFilterActions(wrapper);
    }

    /**
     * Remove HTML5 validation attributes from controls inside the given
     * subtree so they cannot block submission when the modal is inside
     * the outer entity form.
     */
    #sanitizeForOuterForm(root) {
        if (!root) {
            return;
        }

        if (root?.tagName === 'FORM') {
            root.setAttribute('novalidate', 'novalidate');
        }

        const attrs = ['required', 'pattern', 'min', 'max', 'minlength', 'maxlength', 'step'];

        root.querySelectorAll('input, select, textarea').forEach((el) => {
            attrs.forEach((attr) => el.removeAttribute(attr));
            // Drop any explicit `form="…"` references that could re-associate
            // these inputs with another form by id.
            el.removeAttribute('form');
            // Mark them so the outer-form submit handler can disable them
            // temporarily and exclude them from outer-form submissions.
            el.setAttribute('data-association-list-input', '');
        });
    }

    /**
     * On outer form submit, temporarily disable every input that lives
     * inside our modal so they aren't submitted with the outer entity
     * form and don't trigger HTML5 validation.
     */
    #handleOuterFormSubmit() {
        if (!this.modalElements.modal) {
            return;
        }

        const inputs = this.modalElements.modal.querySelectorAll('input, select, textarea, button');
        this.disabledForOuterSubmit = [];

        inputs.forEach((el) => {
            if (!el.disabled) {
                el.disabled = true;
                this.disabledForOuterSubmit.push(el);
            }
        });

        // Re-enable after the submit cycle (covers both sync and async submits).
        const restore = () => {
            if (!Array.isArray(this.disabledForOuterSubmit)) {
                return;
            }
            this.disabledForOuterSubmit.forEach((el) => { el.disabled = false; });
            this.disabledForOuterSubmit = null;
        };

        // Microtask + small timeout to be safe across Turbo and native submits.
        Promise.resolve().then(restore);
        setTimeout(restore, 0);
    }

    /**
     * Belt-and-suspenders: even if some controls aren't disabled in time,
     * scrub any entries that came from inside the modal out of the FormData
     * that's about to be sent.
     */
    #handleOuterFormData(e) {
        if (!this.modalElements.modal || !e.formData) {
            return;
        }

        const modalInputNames = new Set();
        this.modalElements.modal.querySelectorAll('input[name], select[name], textarea[name]').forEach((el) => {
            modalInputNames.add(el.name);
        });

        modalInputNames.forEach((name) => {
            // Remove every entry with this name that originated from the modal.
            // We can't tell per-entry origin, but since these names don't exist
            // on the outer entity form (different namespaces like `filters[…]`
            // or `query`), this is safe.
            e.formData.delete(name);
        });
    }

    #serializeForm(form, activeFiltersOnly = false) {
        const params = new URLSearchParams();
        form.querySelectorAll('input, select, textarea').forEach((el) => {
            if (!el.name || el.disabled) return;
            if ((el.type === 'checkbox' || el.type === 'radio') && !el.checked) return;
            if (activeFiltersOnly) {
                const filterField = el.closest('.filter-field');
                if (!filterField || !filterField.querySelector('.filter-checkbox')?.checked) return;
            }

            if (el.tagName === 'SELECT') {
                Array.from(el.selectedOptions).forEach(opt => params.append(el.name, opt.value));
            } else {
                params.append(el.name, el.value);
            }
        });
        return params;
    }

    #appendFilterActions(filtersContainer) {
        const form = filtersContainer.querySelector('form');

        this.currentFiltersForm = form?.tagName === 'FORM' ? form : null;

        const actions = document.createElement('div');

        actions.className = 'association-list-filters__actions d-flex justify-content-end gap-2';
        actions.innerHTML = `
                <button class="btn btn-secondary btn-sm" type="button" formnovalidate formtarget="_self"
                data-action="click->iamczech--easyadmin-fields-bundle--association-list#cancelFilters">
                <span class="icon btn-icon">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 512" fill="currentColor"><path d="M342.6 150.6c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L192 210.7 86.6 105.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3L146.7 256 41.4 361.4c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0L192 301.3 297.4 406.6c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3L237.3 256 342.6 150.6z"></path></svg>
                </span>
                <span class="btn-label">Zrušit</span>
            </button>
            <button class="btn btn-primary btn-sm" type="button" formnovalidate formtarget="_self"
                data-action="click->iamczech--easyadmin-fields-bundle--association-list#submitFilters">
                <span class="icon btn-icon">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512" fill="currentColor"><path d="M438.6 105.4c12.5 12.5 12.5 32.8 0 45.3l-256 256c-12.5 12.5-32.8 12.5-45.3 0l-128-128c-12.5-12.5-12.5-32.8 0-45.3s32.8-12.5 45.3 0L160 338.7 393.4 105.4c12.5-12.5 32.8-12.5 45.3 0z"></path></svg>
                </span>
                <span class="btn-label">Aplikovat</span>
            </button>
        `;

        filtersContainer.appendChild(actions);
    }

    #initializeInsertedEasyAdminContent(container) {
        this.modalWindow.document.dispatchEvent(new this.modalWindow.CustomEvent('ea.collection.item-added', {
            detail: {
                newElement: container,
            },
        }));

        container.querySelectorAll('[data-bs-toggle="tooltip"]').forEach((element) => {
            this.modalWindow.bootstrap.Tooltip.getOrCreateInstance(element);
        });
    }

    #initializeFilters(filterForm) {
        filterForm.querySelectorAll('.filter-checkbox').forEach((checkbox) => {
            checkbox.addEventListener('change', () => {
                const toggle = checkbox.nextElementSibling;
                if (toggle?.nodeType !== 1) {
                    return;
                }

                const expanded = 'true' === toggle.getAttribute('aria-expanded');
                if (checkbox.checked !== expanded) {
                    toggle.click();
                }
            });
        });

        filterForm.addEventListener('change', (event) => {
            const target = event.target;
            if (target?.nodeType !== 1 || target.classList.contains('filter-checkbox')) {
                return;
            }

            const checkbox = target.closest('.filter-field')?.querySelector('.filter-checkbox');
            if (checkbox?.tagName === 'INPUT') {
                checkbox.checked = true;
            }
        });
    }

    #populateModalBody(content) {
        const html = content.cloneNode(true);

        html.querySelector('.datagrid-filters')?.remove();
        html.querySelector('.datagrid-search')?.remove();
        html.querySelector('.form-batch-checkbox-all')?.closest('th')?.remove();
        html.querySelectorAll('.form-batch-checkbox').forEach((checkbox) => {
            checkbox.closest('td')?.remove();
        });
        html.querySelectorAll('.batch-actions-selector').forEach((element) => {
            element.remove();
        });
        const firstHeaderCell = html.querySelector('thead tr th:first-child');
        if (null !== firstHeaderCell && !firstHeaderCell.hasAttribute('data-column')) {
            firstHeaderCell.remove();
        }

        html.querySelectorAll('.global-actions a').forEach((element) => {
            element.remove();
        });
        this.#applyListColumns(html);
        this.#addSelectors(html);
        this.modalElements.modalBody.innerHTML = '';
        this.modalElements.modalBody.appendChild(html);
        this.#refreshSelectionDisplay();
    }

    #applyListColumns(container) {
        if (this.listColumnsValue.length === 0) {
            return;
        }

        const visibleColumns = new Set(this.listColumnsValue);
        container.querySelectorAll('.datagrid thead tr, .datagrid tbody tr[data-id]').forEach((row) => {
            const cells = Array.from(row.children).filter((cell) => cell.hasAttribute('data-column'));
            const actionsCell = row.lastElementChild;

            cells.forEach((cell) => {
                if (!visibleColumns.has(cell.dataset.column)) {
                    cell.classList.add('d-none');
                }
            });

            this.listColumnsValue.forEach((column) => {
                const cell = cells.find((item) => item.dataset.column === column);
                if (cell) {
                    row.insertBefore(cell, actionsCell?.hasAttribute('data-column') ? null : actionsCell);
                }
            });
        });
    }

    #addSelectors(container) {
        const rows = container.querySelectorAll('tbody tr[data-id]');

        rows.forEach((row) => {
            const actionsCell = row.querySelector('.actions');

            if (null === actionsCell) {
                return;
            }

            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.className = 'list-checkbox';
            checkbox.style.pointerEvents = 'none';

            actionsCell.innerHTML = '';
            actionsCell.appendChild(checkbox);
            row.style.cursor = 'pointer';
        });
    }

    #refreshSelectionDisplay() {
        const rows = this.modalElements.modalBody.querySelectorAll('tr[data-id]');

        rows.forEach((row) => {
            row.classList.remove(this.selectionClassValue);

            const checkbox = row.querySelector('input.list-checkbox');
            if (null !== checkbox) {
                checkbox.checked = false;
            }
        });

        this.selection.forEach((id) => {
            const row = this.modalElements.modalBody.querySelector(`[data-id="${CSS.escape(String(id))}"]`);

            if (null === row) {
                return;
            }

            row.classList.add(this.selectionClassValue);

            const checkbox = row.querySelector('input.list-checkbox');
            if (null !== checkbox) {
                checkbox.checked = true;
            }
        });
    }

    #getRowName(row) {
        if (null === row || undefined === row) {
            return '';
        }

        const label = row.dataset.label?.trim();
        if (label) {
            return label;
        }

        const columns = this.columnsValue?.columns;
        if (Array.isArray(columns)) {
            const values = [];
            const separator = this.columnsValue?.separator ?? ' - ';

            columns.forEach((column) => {
                const cell = typeof column === 'string'
                    ? row.querySelector(`td[data-column="${CSS.escape(column)}"]`)
                    : row.querySelector(`td:nth-child(${column})`);
                const value = cell?.textContent?.trim();

                if (value) {
                    values.push(value);
                }
            });

            return values.join(separator);
        }

        return row.querySelector('td[data-column]')?.textContent?.trim() ?? '';
    }

    #getFieldLabel(id) {
        if (this.fieldTarget.tomselect) {
            const instance = this.fieldTarget.tomselect;

            return instance.options[id]?.[instance.settings.labelField] ?? `#${id}`;
        }

        return this.fieldTarget.querySelector(`option[value="${CSS.escape(id)}"]`)?.textContent?.trim() ?? `#${id}`;
    }

    #getSelectionLabel(id) {
        const row = this.modalElements.modalBody.querySelector(`[data-id="${CSS.escape(id)}"]`);

        return this.#getRowName(row) || this.selectionLabels.get(id) || this.#getFieldLabel(id);
    }

    dispatchNativeChange(element) {
        element.dispatchEvent(new Event('change', { bubbles: true }));
    }

    #setLoadingState(isLoading) {
        if (!this.hasButtonTarget) {
            return;
        }

        this.buttonTarget.disabled = isLoading;

        const icon = this.buttonTarget.querySelector('.fa');
        if (null === icon) {
            return;
        }

        if (isLoading) {
            icon.dataset.originalClass = icon.className;
            icon.className = 'fa fa-spinner fa-spin';
            return;
        }

        if (icon.dataset.originalClass) {
            icon.className = icon.dataset.originalClass;
        }
    }

    #buildFooter() {
        return `
            <button type="button"
                class="btn btn-secondary"
                data-action="click->iamczech--easyadmin-fields-bundle--association-list#cancel"
            >
                <span class="btn-label">${this.cancelLabelValue}</span>
            </button>
            <button type="button"
                class="btn btn-primary"
                data-action="click->iamczech--easyadmin-fields-bundle--association-list#confirm"
            >
                <span class="btn-label">${this.validateLabelValue}</span>
            </button>
        `;
    }

    parseHtml(html) {
        return new DOMParser().parseFromString(html, 'text/html');
    }

    serialize(obj, prefix = null) {
        const pairs = [];

        Object.keys(obj).forEach((key) => {
            const value = obj[key];
            const prefixedKey = prefix ? `${prefix}[${key}]` : key;

            if (null !== value && 'object' === typeof value && false === Array.isArray(value)) {
                pairs.push(this.serialize(value, prefixedKey));

                return;
            }

            if (Array.isArray(value)) {
                value.forEach((arrayValue, index) => {
                    pairs.push(this.serialize({ [index]: arrayValue }, prefixedKey));
                });

                return;
            }

            pairs.push(`${encodeURIComponent(prefixedKey)}=${encodeURIComponent(value)}`);
        });

        return pairs.join('&');
    }
};

export {
    controller_association_list as default
};
