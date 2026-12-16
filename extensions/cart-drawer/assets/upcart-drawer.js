/**
 * UpCart Drawer — Theme App Extension
 * Custom element with cart AJAX, focus trap, add-to-cart interception.
 */
(function () {
  'use strict';

  if (window.__UPCART_DRAWER_LOADED__) return;
  window.__UPCART_DRAWER_LOADED__ = true;

  const FOCUSABLE =
    'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

  const DEFAULTS = {
    routes: {
      cartJs: '/cart.js',
      cartAdd: '/cart/add.js',
      cartChange: '/cart/change.js',
      checkout: '/checkout',
    },
    ui: {
      title: 'Your cart',
      position: 'right',
      emptyMessage: 'Your cart is empty',
      checkoutText: 'Checkout',
      cartIconSelector:
        'a[href="/cart"], a[href$="/cart"], [data-cart-icon], #cart-icon-bubble, .cart-icon-bubble',
      closeLabel: 'Close cart',
      removeLabel: 'Remove',
      decreaseLabel: 'Decrease quantity',
      increaseLabel: 'Increase quantity',
      subtotalLabel: 'Subtotal',
      loadingLabel: 'Updating cart…',
      errorGeneric: 'Something went wrong. Please try again.',
      errorAdd: 'Could not add item to cart.',
      addLabel: 'Add',
      addingLabel: 'Adding…',
      addedLabel: 'Added',
      continueShopping: 'Continue shopping',
      itemCountOne: '{{ count }} item',
      itemCountOther: '{{ count }} items',
    },
    freeShipping: {
      enabled: true,
      threshold: 5000,
      progressMessage: 'Spend {{ remaining }} more for free shipping',
      successMessage: 'You have unlocked free shipping',
    },
    configUrl: '/apps/upcart/config',
  };

  function getConfig() {
    return deepMerge(DEFAULTS, window.UpCartConfig || {});
  }

  function deepMerge(target, source) {
    const out = Object.assign({}, target);
    Object.keys(source || {}).forEach((key) => {
      const val = source[key];
      if (val && typeof val === 'object' && !Array.isArray(val)) {
        out[key] = deepMerge(target[key] || {}, val);
      } else if (val !== undefined) {
        out[key] = val;
      }
    });
    return out;
  }

  function formatMoney(cents, format) {
    const amount = (Number(cents) || 0) / 100;
    const fmt = format || window.UpCartConfig?.moneyFormat || '${{amount}}';

    if (typeof Shopify !== 'undefined' && typeof Shopify.formatMoney === 'function') {
      try {
        return Shopify.formatMoney(cents, fmt);
      } catch (_) {
        /* fall through */
      }
    }

    const value = amount.toFixed(2);
    const withSeparators = value.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

    return String(fmt)
      .replace(/\{\{\s*amount_with_comma_separator\s*\}\}/g, withSeparators.replace('.', ',').replace(/,(?=\d{3})/g, '.'))
      .replace(/\{\{\s*amount_no_decimals\s*\}\}/g, Math.round(amount).toString())
      .replace(/\{\{\s*amount\s*\}\}/g, withSeparators)
      .replace(/\{\{\s*amount_with_space_separator\s*\}\}/g, withSeparators.replace(/,/g, ' '))
      .replace(/&nbsp;/g, '\u00a0');
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Keep icon paths in sync with src/lib/cart/sticky-icons.ts
  function stickyIconSvg(id) {
    const alias = { cart: 'option-1', bag: 'option-2', basket: 'option-3' };
    const key = alias[id] || id;
    const bodies = {
      'option-1':
        '<circle cx="9" cy="20" r="1.25" fill="currentColor" stroke="none"/><circle cx="17.2" cy="20" r="1.25" fill="currentColor" stroke="none"/><path d="M3.5 4.5h2.2l1.9 10.4h10.4l1.7-6.8H7.1"/>',
      'option-2':
        '<path d="M6.4 8h11.2l-1 11.2H7.4L6.4 8z"/><path d="M9 8V6.8a3 3 0 0 1 6 0V8"/>',
      'option-3':
        '<path d="M3.8 9.2h16.4l-1.4 10.2H5.2L3.8 9.2z"/><path d="M3.8 13h16.4"/><path d="M8.6 9.2 10 4.8M15.4 9.2 14 4.8"/>',
      gift: '<rect x="4" y="10" width="16" height="9.2" rx="1.2"/><path d="M4 14.2h16M12 10v9.2"/><path d="M12 10c-1.6 0-3.2-1-3.2-2.5S10 5.2 12 7.6C14 5.2 15.6 5.6 15.6 7.5S13.6 10 12 10z"/>',
      tag: '<path d="M3.6 12.2 11.2 4.6h8.2v8.2l-7.6 7.6-8.2-8.2z"/><circle cx="15.6" cy="8.4" r="1" fill="currentColor" stroke="none"/>',
      heart:
        '<path d="M12 19.2s-6.4-4-6.4-8.1A3.35 3.35 0 0 1 12 8.3a3.35 3.35 0 0 1 6.4 2.8c0 4.1-6.4 8.1-6.4 8.1z"/>',
      star: '<path d="m12 3.8 1.9 4.4 4.8.4-3.6 3.1 1.1 4.7L12 14.2 7.8 16.4l1.1-4.7L5.3 8.6l4.8-.4L12 3.8z"/>',
      percent:
        '<circle cx="8" cy="8" r="2.3"/><circle cx="16" cy="16" r="2.3"/><path d="m16.8 6.2-9.6 11.6"/>',
      truck:
        '<path d="M3 7.2h10.2V16H3z"/><path d="M13.2 10.2H17l3.2 3.1V16h-7"/><circle cx="7" cy="17.4" r="1.35" fill="currentColor" stroke="none"/><circle cx="17.2" cy="17.4" r="1.35" fill="currentColor" stroke="none"/>',
      bell: '<path d="M6.2 16V11a5.8 5.8 0 0 1 11.6 0v5"/><path d="M4.8 16h14.4"/><path d="M10 18.4a2 2 0 0 0 4 0"/>',
      spark:
        '<path d="M12 3.2 13.3 9 19 12l-5.7 3L12 20.8 10.7 15 5 12l5.7-3L12 3.2z"/>',
    };
    const body = bodies[key] || bodies['option-1'];
    return `<svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }

  function imageUrl(url, width) {
    if (!url) return '';
    try {
      if (url.includes('{width}')) return url.replace('{width}', String(width));
      return url.replace(/(\.\w+)(\?.*)?$/, `_${width}x$1$2`);
    } catch (_) {
      return url;
    }
  }

  class UpCartDrawer extends HTMLElement {
    constructor() {
      super();
      this.config = getConfig();
      this.cart = this.config.initialCart || { items: [], item_count: 0, total_price: 0 };
      this.isOpen = false;
      this.isBusy = false;
      this.activeTrigger = null;
      this.previouslyFocused = null;
      this.countdownTimer = null;
      this.bannerTimer = null;
      this._onKeyDown = this._onKeyDown.bind(this);
      this._onDocumentClick = this._onDocumentClick.bind(this);
      this._boundFetch = null;
    }

    connectedCallback() {
      if (this._initialized) return;
      this._initialized = true;

      this.config = getConfig();
      this.panel = this.querySelector('[data-upcart-panel]');
      this.overlay = this.querySelector('[data-upcart-overlay]');
      this.itemsEl = this.querySelector('[data-upcart-items]');
      this.emptyEl = this.querySelector('[data-upcart-empty]');
      this.footerEl = this.querySelector('[data-upcart-footer]');
      this.countEl = this.querySelector('[data-upcart-count]');
      this.subtotalEl = this.querySelector('[data-upcart-subtotal-amount]');
      this.statusEl = this.querySelector('[data-upcart-status]');
      this.errorEl = this.querySelector('[data-upcart-error]');
      this.shippingEl = this.querySelector('[data-upcart-shipping]');
      this.checkoutEl = this.querySelector('[data-upcart-checkout]');

      this.overlay?.addEventListener('click', () => this.close());
      this.querySelectorAll('[data-upcart-close]').forEach((btn) => {
        btn.addEventListener('click', () => this.close());
      });

      this.itemsEl?.addEventListener('click', (event) => this._onItemsClick(event));
      this.itemsEl?.addEventListener('change', (event) => this._onItemsChange(event));

      this.addEventListener('click', (event) => {
        const upsellButton = event.target.closest('[data-upcart-upsell-add]');
        if (upsellButton && this.contains(upsellButton)) {
          event.preventDefault();
          this._onUpsellAdd(upsellButton);
          return;
        }
        const checkout = event.target.closest(
          '[data-upcart-checkout], .upcart-express__btn'
        );
        if (checkout && this.contains(checkout)) this._trackCheckout();
      });

      this._bindCartIcons();
      this._interceptAddToCart();
      this._startCountdown();
      this.render(this.cart);
      this._maybeFetchRemoteConfig();

      document.addEventListener('click', this._onDocumentClick, true);

      window.UpCart = window.UpCart || {};
      window.UpCart.open = () => this.open();
      window.UpCart.close = () => this.close();
      window.UpCart.refresh = () => this.refresh();
      window.UpCart.getDrawer = () => this;
    }

    disconnectedCallback() {
      document.removeEventListener('keydown', this._onKeyDown);
      document.removeEventListener('click', this._onDocumentClick, true);
      if (this.countdownTimer) clearInterval(this.countdownTimer);
      if (this.bannerTimer) clearInterval(this.bannerTimer);
      this._restoreFetch();
    }

    /* ---------- Open / close ---------- */

    open(trigger) {
      if (this.isOpen) return;
      this.isOpen = true;
      this.activeTrigger = trigger || document.activeElement;
      this.previouslyFocused = document.activeElement;

      this.hidden = false;
      this.setAttribute('aria-hidden', 'false');
      this.classList.add('is-open');
      document.body.classList.add('upcart-drawer-open');
      document.documentElement.classList.add('upcart-drawer-open');

      document.addEventListener('keydown', this._onKeyDown);

      requestAnimationFrame(() => {
        this.classList.add('is-visible');
        const focusTarget =
          this.querySelector('[data-upcart-close]') ||
          this.panel?.querySelector(FOCUSABLE);
        focusTarget?.focus({ preventScroll: true });
      });

      this._checkoutTracked = false;
      this._seenImpressions = new Set();
      this._track('cart_open', { itemCount: this.cart?.item_count || 0 });
      this.refresh().catch(() => {});
      this.dispatchEvent(new CustomEvent('upcart:open', { bubbles: true }));
    }

    close() {
      if (!this.isOpen) return;
      this.isOpen = false;
      this.classList.remove('is-visible');
      this.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('upcart-drawer-open');
      document.documentElement.classList.remove('upcart-drawer-open');
      document.removeEventListener('keydown', this._onKeyDown);

      const onEnd = () => {
        this.classList.remove('is-open');
        this.hidden = true;
        this.panel?.removeEventListener('transitionend', onEnd);
      };
      this.panel?.addEventListener('transitionend', onEnd);
      setTimeout(onEnd, 400);

      const restore = this.activeTrigger || this.previouslyFocused;
      if (restore && typeof restore.focus === 'function') {
        try {
          restore.focus({ preventScroll: true });
        } catch (_) {
          /* ignore */
        }
      }

      this.dispatchEvent(new CustomEvent('upcart:close', { bubbles: true }));
    }

    toggle(trigger) {
      if (this.isOpen) this.close();
      else this.open(trigger);
    }

    _onKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        this.close();
        return;
      }
      if (event.key === 'Tab') this._trapFocus(event);
    }

    _trapFocus(event) {
      const focusables = Array.from(this.querySelectorAll(FOCUSABLE)).filter(
        (el) => !el.hasAttribute('disabled') && el.offsetParent !== null
      );
      if (!focusables.length) {
        event.preventDefault();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    /* ---------- Cart API ---------- */

    async refresh() {
      try {
        const cart = await this._fetchJson(this.config.routes.cartJs || '/cart.js');
        this.cart = cart;
        this.render(cart);
        this._syncHeaderCount(cart);
        return cart;
      } catch (error) {
        this._showError(this.config.ui.errorGeneric);
        throw error;
      }
    }

    async changeLine(key, quantity) {
      if (this.isBusy) return;
      this._setBusy(true);
      this._clearError();
      try {
        const cart = await this._fetchJson(this.config.routes.cartChange || '/cart/change.js', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ id: key, quantity: Math.max(0, Number(quantity) || 0) }),
        });
        this.cart = cart;
        this.render(cart);
        this._syncHeaderCount(cart);
        this.dispatchEvent(new CustomEvent('upcart:change', { detail: { cart }, bubbles: true }));
        return cart;
      } catch (error) {
        this._showError(error?.message || this.config.ui.errorGeneric);
        await this.refresh().catch(() => {});
        throw error;
      } finally {
        this._setBusy(false);
      }
    }

    async addItems(items, options = {}) {
      if (this.isBusy && !options.force) return;
      this._setBusy(true);
      this._clearError();
      try {
        const payload = Array.isArray(items) ? { items } : items;
        const response = await this._fetchJson(this.config.routes.cartAdd || '/cart/add.js', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload),
        });
        const cart = await this.refresh();
        if (options.open !== false) this.open(options.trigger);
        this.dispatchEvent(
          new CustomEvent('upcart:add', { detail: { response, cart }, bubbles: true })
        );
        return { response, cart };
      } catch (error) {
        this._showError(error?.message || this.config.ui.errorAdd);
        if (options.open !== false) this.open(options.trigger);
        throw error;
      } finally {
        this._setBusy(false);
      }
    }

    async _fetchJson(url, options = {}) {
      const response = await fetch(url, {
        credentials: 'same-origin',
        ...options,
      });

      let data = null;
      const text = await response.text();
      try {
        data = text ? JSON.parse(text) : null;
      } catch (_) {
        data = null;
      }

      if (!response.ok) {
        const message =
          (data && (data.description || data.message || data.status)) ||
          `Request failed (${response.status})`;
        const error = new Error(message);
        error.status = response.status;
        error.data = data;
        throw error;
      }
      return data;
    }

    /* ---------- Rendering ---------- */

    render(cart) {
      if (!cart) return;
      this.cart = cart;
      const items = cart.items || [];
      const isEmpty = items.length === 0;

      if (this.emptyEl) this.emptyEl.hidden = !isEmpty;
      if (this.itemsEl) this.itemsEl.hidden = isEmpty;
      if (this.footerEl) this.footerEl.hidden = isEmpty;
      this.classList.toggle('is-empty', isEmpty);

      if (this.countEl) {
        const display = this.config.display || {};
        const count = cart.item_count || 0;
        const template =
          count === 1
            ? display.itemCountOne || this.config.ui.itemCountOne
            : display.itemCountOther || this.config.ui.itemCountOther;
        this.countEl.hidden = display.showItemCount === false;
        this.countEl.textContent = String(template || '').replace('{{ count }}', String(count));
      }

      this._applyDisplayChrome();

      this._applySubtotal(cart);

      if (this.itemsEl && !isEmpty) {
        this.itemsEl.innerHTML = items.map((item) => this._itemTemplate(item)).join('');
      } else if (this.itemsEl) {
        this.itemsEl.innerHTML = '';
      }

      this._renderShipping(cart);
      this._mountCampaignUpsells(cart);
      this._filterUpsells(cart);
      this._updateStickyBadge(cart);
      this._syncCommerce(cart);
      this._applyModuleVisibility();
      this._applyUpsellChrome();
      this._trackVisibleUpsells();
      this._applySubtotal(cart);
      if (!this._syncingGifts) {
        this._syncingGifts = true;
        Promise.resolve(this._syncFreeGifts(cart)).finally(() => {
          this._syncingGifts = false;
        });
      }
    }

    _displayOn(key) {
      const display = this.config.display || {};
      return display[key] !== false;
    }

    _applyDisplayChrome() {
      const display = this.config.display || {};
      const ui = this.config.ui || {};
      const titleEl = this.querySelector('.upcart-drawer__title');
      if (titleEl && ui.title) titleEl.textContent = ui.title;
      const emptyText = this.querySelector('.upcart-drawer__empty-text');
      if (emptyText && ui.emptyMessage) emptyText.textContent = ui.emptyMessage;
      const continueBtn = this.querySelector('.upcart-drawer__continue');
      if (continueBtn && ui.continueShopping) continueBtn.textContent = ui.continueShopping;
      const continueBar = this.querySelector('[data-upcart-continue]');
      const checkoutSettings = this.config.settings?.checkout || this.config.checkout || {};
      if (continueBar) {
        continueBar.hidden = checkoutSettings.showContinueShopping !== true;
        if (ui.continueShopping) continueBar.textContent = ui.continueShopping;
      }
      if (this.checkoutEl && ui.checkoutText) this.checkoutEl.textContent = ui.checkoutText;
      const subtotalLabel = this.querySelector('[data-upcart-subtotal-label]');
      if (subtotalLabel) {
        subtotalLabel.textContent = display.subtotalLabel || ui.subtotalLabel || 'Subtotal';
      }
      const header = this.querySelector('.upcart-drawer__header');
      const align =
        (this.config.settings && this.config.settings.titleAlign) ||
        this.config.titleAlign ||
        'left';
      if (header) header.setAttribute('data-align', align);
      const position = this.config.ui?.position || this.config.settings?.position;
      if (position === 'left' || position === 'right') {
        this.dataset.position = position;
        this.classList.toggle('upcart-drawer--left', position === 'left');
        this.classList.toggle('upcart-drawer--right', position === 'right');
      }
      const closeBtn = this.querySelector('.upcart-drawer__close');
      if (closeBtn) {
        closeBtn.hidden = display.showCloseButton === false;
        closeBtn.classList.toggle('is-plain', display.closeStyle === 'plain');
      }
      if (ui.title) this.setAttribute('aria-label', ui.title);
    }

    _applySubtotal(cart) {
      const row = this.querySelector('[data-upcart-totals]');
      const checkout = this.config.checkout || this.config.settings?.checkout || {};
      const display = this.config.display || {};
      const show = checkout.showSubtotal !== false && this._moduleEnabled('subtotal');
      if (row) row.hidden = !show;

      const total = Number(cart?.total_price) || 0;
      const originalRaw =
        cart?.original_total_price != null
          ? cart.original_total_price
          : cart?.items_subtotal_price;
      const original = Number(originalRaw);
      const source = display.subtotalSource || 'total';
      let amount = total;
      let compare = null;
      if (source === 'original' && Number.isFinite(original)) {
        amount = original;
      } else if (source === 'compare' && Number.isFinite(original) && original > total) {
        compare = original;
      }

      const amountEl =
        this.subtotalEl || this.querySelector('[data-upcart-subtotal-amount]');
      if (amountEl) {
        amountEl.textContent = formatMoney(amount, this.config.moneyFormat);
      }
      if (this.checkoutEl) {
        const base =
          (this.config.ui && this.config.ui.checkoutText) || 'Checkout';
        this.checkoutEl.textContent = show
          ? `${base} · ${formatMoney(amount, this.config.moneyFormat)}`
          : base;
      }
      const compareEl = this.querySelector('[data-upcart-subtotal-compare]');
      if (compareEl) {
        compareEl.hidden = compare == null;
        if (compare != null) {
          compareEl.textContent = formatMoney(compare, this.config.moneyFormat);
        }
      }
    }

    _itemTemplate(item) {
      const display = this.config.display || {};
      const showImage = this._displayOn('showProductImage');
      const image = showImage && item.image ? imageUrl(item.image, 160) : '';
      const optionFormat = display.optionFormat || 'name_value';
      const options = this._displayOn('showOptions')
        ? (item.options_with_values || [])
            .filter((opt) => opt.value && opt.value !== 'Default Title')
            .map((opt) => {
              const text =
                optionFormat === 'value_only'
                  ? String(opt.value)
                  : `${opt.name}: ${opt.value}`;
              return `<span class="upcart-line__option">${escapeHtml(text)}</span>`;
            })
            .join('')
        : '';

      const props = this._displayOn('showProperties')
        ? Object.keys(item.properties || {})
            .filter((key) => key && !String(key).startsWith('_'))
            .map(
              (key) =>
                `<span class="upcart-line__option">${escapeHtml(key)}: ${escapeHtml(item.properties[key])}</span>`
            )
            .join('')
        : '';

      const sellingPlan =
        this._displayOn('showSellingPlan') &&
        item.selling_plan_allocation &&
        item.selling_plan_allocation.selling_plan
          ? `<span class="upcart-line__option">${escapeHtml(
              item.selling_plan_allocation.selling_plan.name
            )}</span>`
          : '';

      const finalLine = item.final_line_price != null ? item.final_line_price : item.line_price;
      const saved =
        Number(item.original_line_price) > Number(finalLine)
          ? Number(item.original_line_price) - Number(finalLine)
          : 0;
      const compare =
        this._displayOn('showComparePrice') && saved > 0
          ? `<s class="upcart-line__compare">${formatMoney(
              item.original_line_price,
              this.config.moneyFormat
            )}</s><span class="upcart-line__save">Save ${formatMoney(
              saved,
              this.config.moneyFormat
            )}</span>`
          : '';
      const meta = `${options}${props}${sellingPlan}`;
      const title = item.product_title || item.title || '';

      return `
        <li class="upcart-line${showImage ? '' : ' upcart-line--no-media'}" data-key="${escapeHtml(item.key)}" data-variant-id="${item.variant_id}">
          ${
            showImage
              ? `<div class="upcart-line__media">
            ${
              image
                ? `<img class="upcart-line__image" src="${escapeHtml(image)}" alt="${escapeHtml(
                    title
                  )}" width="72" height="72" loading="lazy">`
                : `<span class="upcart-line__image upcart-line__image--placeholder"></span>`
            }
          </div>`
              : ''
          }
          <div class="upcart-line__content">
            <div class="upcart-line__top">
              ${
                this._displayOn('showProductTitle')
                  ? `<a class="upcart-line__title" href="${escapeHtml(item.url || '#')}">${escapeHtml(
                      title
                    )}</a>`
                  : '<span></span>'
              }
              ${
                this._displayOn('showRemove')
                  ? `<button
                type="button"
                class="upcart-line__remove"
                data-upcart-remove
                data-key="${escapeHtml(item.key)}"
                aria-label="${escapeHtml(this.config.ui.removeLabel)} ${escapeHtml(title)}"
              >
                <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" focusable="false">
                  <path d="M3 3l8 8M11 3L3 11" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                </svg>
              </button>`
                  : ''
              }
            </div>
            ${
              this._displayOn('showVariantTitle') &&
              item.variant_title &&
              item.variant_title !== 'Default Title'
                ? `<p class="upcart-line__variant">${escapeHtml(item.variant_title)}</p>`
                : ''
            }
            ${meta ? `<div class="upcart-line__meta">${meta}</div>` : ''}
            <div class="upcart-line__bottom">
              ${
                this._displayOn('showQuantity')
                  ? `<div class="upcart-qty" data-upcart-qty>
                <button
                  type="button"
                  class="upcart-qty__btn"
                  data-upcart-qty-decrease
                  data-key="${escapeHtml(item.key)}"
                  data-qty="${item.quantity}"
                  aria-label="${escapeHtml(this.config.ui.decreaseLabel)}"
                >−</button>
                <input
                  class="upcart-qty__input"
                  type="number"
                  min="0"
                  inputmode="numeric"
                  value="${item.quantity}"
                  data-upcart-qty-input
                  data-key="${escapeHtml(item.key)}"
                  aria-label="Quantity"
                >
                <button
                  type="button"
                  class="upcart-qty__btn"
                  data-upcart-qty-increase
                  data-key="${escapeHtml(item.key)}"
                  data-qty="${item.quantity}"
                  aria-label="${escapeHtml(this.config.ui.increaseLabel)}"
                >+</button>
              </div>`
                  : '<span></span>'
              }
              ${
                this._displayOn('showLinePrice')
                  ? `<div class="upcart-line__price">
                ${compare}
                <span>${formatMoney(finalLine, this.config.moneyFormat)}</span>
              </div>`
                  : ''
              }
            </div>
          </div>
        </li>
      `;
    }

    _fillRewardMessage(template, name, remainingMoney) {
      return String(template || '')
        .replace(/\{\{\s*name\s*\}\}/gi, name || '')
        .replace(/\{\{\s*remaining\s*\}\}/gi, remainingMoney || '');
    }

    _renderShipping(cart) {
      const tiers = Array.isArray(this.config.rewardTiers) ? this.config.rewardTiers : [];
      const shippingOn = Boolean(this.config.freeShipping?.enabled) || tiers.length > 0;
      if (!this.shippingEl || !shippingOn) {
        if (this.shippingEl) this.shippingEl.hidden = true;
        return;
      }

      const total = Number(cart.total_price) || 0;
      let threshold = Number(this.config.freeShipping?.threshold) || 0;
      let progressTemplate = this.config.freeShipping?.progressMessage || '';
      let successTemplate = this.config.freeShipping?.successMessage || '';
      let tierName = '';

      if (tiers.length) {
        const next = tiers.find((tier) => total < Number(tier.thresholdCents || 0));
        const active = next || tiers[tiers.length - 1];
        const tierConfig = active.config || {};
        threshold = Number(active.thresholdCents || 0);
        tierName = active.name || '';
        if (next) {
          progressTemplate =
            tierConfig.progressMessage || tierConfig.message || progressTemplate;
        } else {
          successTemplate =
            tierConfig.unlockedMessage || tierConfig.message || successTemplate;
        }
      }

      if (threshold <= 0) {
        this.shippingEl.hidden = true;
        return;
      }

      this.shippingEl.hidden = false;
      const remaining = Math.max(threshold - total, 0);
      const progress = Math.min(100, Math.round((total / threshold) * 100));
      const messageEl = this.shippingEl.querySelector('[data-upcart-shipping-message]');
      const fillEl = this.shippingEl.querySelector('[data-upcart-shipping-fill]');
      const trackEl = this.shippingEl.querySelector('[data-upcart-shipping-track]');
      const remainingMoney = formatMoney(remaining, this.config.moneyFormat);
      const message =
        remaining === 0
          ? this._fillRewardMessage(successTemplate, tierName, remainingMoney)
          : this._fillRewardMessage(progressTemplate, tierName, remainingMoney);

      if (messageEl) messageEl.textContent = message;
      this.shippingEl.classList.toggle('is-complete', remaining === 0);

      if (fillEl) fillEl.style.width = `${progress}%`;
      if (trackEl) {
        trackEl.setAttribute('aria-valuenow', String(progress));
        trackEl.setAttribute('aria-valuetext', message || `${progress}%`);
      }

      if (this.isOpen && tiers.length) {
        this._unlockedRewards = this._unlockedRewards || new Set();
        tiers.forEach((tier) => {
          const threshold = Number(tier.thresholdCents || 0);
          if (threshold <= 0 || total < threshold) return;
          const id = String(tier.id || threshold);
          if (this._unlockedRewards.has(id)) return;
          this._unlockedRewards.add(id);
          this._track('reward_unlock', {
            rewardId: tier.id || null,
            name: tier.name || '',
          });
        });
      }
    }

    _mountCampaignUpsells(cart) {
      const campaigns = Array.isArray(this.config.upsells) ? this.config.upsells : [];
      const items = cart?.items || [];
      const total = Number(cart?.total_price) || 0;
      const inCart = new Set(items.map((item) => String(item.product_id)));
      const offers = [];

      campaigns.forEach((campaign) => {
        const cfg = campaign.config || {};
        const triggers = (cfg.triggerProductIds || [])
          .map((id) => String(id).split('/').pop())
          .filter(Boolean);
        if (
          triggers.length &&
          ![...inCart].some((id) => triggers.includes(id))
        ) {
          return;
        }
        const minimum = Number(cfg.minCartValueCents) || 0;
        if (minimum > 0 && total < minimum) return;
        const max = Math.min(8, Math.max(1, Number(cfg.maxProducts) || 3));
        const products = Array.isArray(campaign.products) ? campaign.products : [];
        let added = 0;
        products.forEach((product) => {
          if (added >= max) return;
          if (!product || !product.variantId) return;
          if (inCart.has(String(product.id))) return;
          if (offers.some((offer) => offer.variantId === String(product.variantId))) return;
          offers.push({
            campaignId: campaign.id || '',
            id: String(product.id || ''),
            variantId: String(product.variantId),
            title: product.title || '',
            handle: product.handle || '',
            imageUrl: product.imageUrl || '',
            priceCents: Number(product.priceCents) || 0,
            available: product.available !== false,
            buttonText: cfg.buttonText || 'Add',
            heading: cfg.displayTitle || cfg.headline || 'You may also like',
          });
          added += 1;
        });
      });

      const signature = offers.map((offer) => offer.variantId).join(',');
      if (signature === this._upsellSignature) return;
      this._upsellSignature = signature;
      if (!offers.length) {
        const existing = this.querySelector('[data-upcart-upsell]');
        if (existing?.querySelector('[data-campaign-id]')) {
          existing.innerHTML = '';
          existing.hidden = true;
        }
        return;
      }

      let upsell = this.querySelector('[data-upcart-upsell]');
      if (!upsell) {
        upsell = document.createElement('div');
        upsell.className = 'upcart-upsell';
        upsell.setAttribute('data-upcart-upsell', '');
        const anchor = this.itemsEl || this.footerEl;
        if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(upsell, anchor.nextSibling);
        else this.appendChild(upsell);
      }

      const heading = offers[0].heading;
      upsell.innerHTML = `
        <h3 class="upcart-upsell__heading">${escapeHtml(heading)}</h3>
        <div class="upcart-upsell__list" data-upcart-upsell-list>
          ${offers
            .map((offer) => {
              const href = offer.handle ? `/products/${encodeURIComponent(offer.handle)}` : '#';
              return `
                <article
                  class="upcart-upsell__card"
                  data-upcart-upsell-card
                  data-product-id="${escapeHtml(offer.id)}"
                  data-variant-id="${escapeHtml(offer.variantId)}"
                  data-campaign-id="${escapeHtml(offer.campaignId)}"
                  data-price-cents="${offer.priceCents}"
                >
                  <a class="upcart-upsell__media" href="${escapeHtml(href)}" tabindex="-1" aria-hidden="true">
                    ${
                      offer.imageUrl
                        ? `<img class="upcart-upsell__image" src="${escapeHtml(offer.imageUrl)}" alt="" width="80" height="80" loading="lazy">`
                        : '<span class="upcart-upsell__image upcart-upsell__image--placeholder"></span>'
                    }
                  </a>
                  <div class="upcart-upsell__body">
                    <a class="upcart-upsell__title" href="${escapeHtml(href)}">${escapeHtml(offer.title)}</a>
                    <p class="upcart-upsell__price">${formatMoney(offer.priceCents, this.config.moneyFormat)}</p>
                    <button
                      type="button"
                      class="upcart-upsell__add"
                      data-upcart-upsell-add
                      data-variant-id="${escapeHtml(offer.variantId)}"
                      data-product-id="${escapeHtml(offer.id)}"
                      data-campaign-id="${escapeHtml(offer.campaignId)}"
                      data-price-cents="${offer.priceCents}"
                      ${offer.available ? '' : 'disabled'}
                    >${escapeHtml(offer.available ? offer.buttonText : 'Sold out')}</button>
                  </div>
                </article>`;
            })
            .join('')}
        </div>`;
    }

    _trackVisibleUpsells() {
      if (!this.isOpen) return;
      const upsell = this.querySelector('[data-upcart-upsell]');
      if (!upsell || upsell.hidden) return;
      this._seenImpressions = this._seenImpressions || new Set();
      upsell.querySelectorAll('[data-upcart-upsell-card]:not([hidden])').forEach((card) => {
        const key =
          card.getAttribute('data-campaign-id') ||
          card.getAttribute('data-variant-id') ||
          '';
        if (!key || this._seenImpressions.has(key)) return;
        this._seenImpressions.add(key);
        this._track('upsell_impression', {
          campaignId: card.getAttribute('data-campaign-id') || undefined,
          variantId: card.getAttribute('data-variant-id') || undefined,
          productId: card.getAttribute('data-product-id') || undefined,
        });
      });
    }

    _trackCheckout() {
      if (this._checkoutTracked) return;
      const cents = Number(this.cart?.total_price) || 0;
      if (cents <= 0) return;
      this._checkoutTracked = true;
      this._track(
        'checkout',
        { itemCount: this.cart?.item_count || 0 },
        cents / 100
      );
    }

    _filterUpsells(cart) {
      const inCart = new Set((cart.items || []).map((item) => String(item.product_id)));
      this.querySelectorAll('[data-upcart-upsell-card]').forEach((card) => {
        const productId = String(card.getAttribute('data-product-id') || '');
        card.hidden = inCart.has(productId);
      });
      const upsell = this.querySelector('[data-upcart-upsell]');
      if (!upsell) return;
      const visible = upsell.querySelectorAll('[data-upcart-upsell-card]:not([hidden])');
      upsell.hidden = visible.length === 0 || (cart.items || []).length === 0;
    }

    _applyUpsellChrome() {
      const upsell = this.querySelector('[data-upcart-upsell]');
      if (!upsell) return;
      const cfg = this.config.upsell || this.config.settings?.upsell || {};
      const enabled = cfg.enabled !== false && this._moduleEnabled('upsells');
      const visible = upsell.querySelectorAll('[data-upcart-upsell-card]:not([hidden])');
      const hasItems = (this.cart?.items || []).length > 0;
      upsell.hidden = !enabled || visible.length === 0 || !hasItems;

      const heading = upsell.querySelector('.upcart-upsell__heading');
      if (heading && cfg.title) heading.textContent = cfg.title;

      const textOnly = cfg.showImage === false;
      upsell.querySelectorAll('.upcart-upsell__card').forEach((card) => {
        card.classList.toggle('is-text-only', textOnly);
      });
      upsell.querySelectorAll('.upcart-upsell__media').forEach((el) => {
        el.hidden = textOnly;
      });
      upsell.querySelectorAll('.upcart-upsell__price').forEach((el) => {
        el.hidden = cfg.showPrice === false;
      });
      upsell.querySelectorAll('.upcart-upsell__price-compare').forEach((el) => {
        el.hidden = cfg.showComparePrice === false;
      });
      upsell.querySelectorAll('[data-upcart-upsell-add]').forEach((btn) => {
        if (btn.disabled) {
          if (cfg.soldOutText) btn.textContent = cfg.soldOutText;
        } else if (cfg.buttonText) {
          btn.textContent = cfg.buttonText;
        }
      });

      const placement = cfg.placement || 'below_items';
      const footer = this.footerEl || this.querySelector('[data-upcart-footer]');
      const checkout = this.checkoutEl || this.querySelector('[data-upcart-checkout]');
      if (placement === 'footer' && footer) {
        if (checkout && checkout.parentNode === footer) footer.insertBefore(upsell, checkout);
        else footer.prepend(upsell);
        return;
      }
      if (placement === 'above_checkout' && footer && footer.parentNode) {
        footer.parentNode.insertBefore(upsell, footer);
        return;
      }
      if (this.itemsEl && this.itemsEl.parentNode) {
        this.itemsEl.parentNode.insertBefore(upsell, this.itemsEl.nextSibling);
      }
    }

    /* ---------- Events ---------- */

    _onItemsClick(event) {
      const removeBtn = event.target.closest('[data-upcart-remove]');
      if (removeBtn) {
        event.preventDefault();
        this.changeLine(removeBtn.getAttribute('data-key'), 0);
        return;
      }

      const decrease = event.target.closest('[data-upcart-qty-decrease]');
      if (decrease) {
        event.preventDefault();
        const qty = Number(decrease.getAttribute('data-qty')) - 1;
        this.changeLine(decrease.getAttribute('data-key'), qty);
        return;
      }

      const increase = event.target.closest('[data-upcart-qty-increase]');
      if (increase) {
        event.preventDefault();
        const qty = Number(increase.getAttribute('data-qty')) + 1;
        this.changeLine(increase.getAttribute('data-key'), qty);
      }
    }

    _onItemsChange(event) {
      const input = event.target.closest('[data-upcart-qty-input]');
      if (!input) return;
      const qty = Math.max(0, parseInt(input.value, 10) || 0);
      this.changeLine(input.getAttribute('data-key'), qty);
    }

    async _onUpsellAdd(button) {
      const variantId = Number(button.getAttribute('data-variant-id'));
      if (!variantId || button.disabled) return;
      const card = button.closest('[data-upcart-upsell-card]');
      const payload = {
        campaignId:
          button.getAttribute('data-campaign-id') ||
          card?.getAttribute('data-campaign-id') ||
          undefined,
        variantId: String(variantId),
        productId:
          button.getAttribute('data-product-id') ||
          card?.getAttribute('data-product-id') ||
          undefined,
      };
      this._track('upsell_click', payload);

      const original = button.textContent;
      button.disabled = true;
      button.textContent = this.config.ui.addingLabel;

      try {
        const result = await this.addItems([{ id: variantId, quantity: 1 }], {
          open: true,
          force: true,
        });
        const line = (result?.cart?.items || []).find(
          (item) => String(item.variant_id) === String(variantId)
        );
        const cents =
          Number(line?.final_line_price ?? line?.price) ||
          Number(button.getAttribute('data-price-cents')) ||
          Number(card?.getAttribute('data-price-cents')) ||
          0;
        this._track('upsell_add', payload, cents / 100);
        button.textContent = this.config.ui.addedLabel;
        setTimeout(() => {
          button.textContent = original;
          button.disabled = false;
        }, 1200);
      } catch (_) {
        button.textContent = original;
        button.disabled = false;
      }
    }

    _onDocumentClick(event) {
      const selector = this.config.ui.cartIconSelector;
      if (!selector) return;
      const trigger = event.target.closest(selector);
      if (!trigger) return;

      // Allow modifier/new-tab clicks through.
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (trigger.hasAttribute('data-upcart-ignore')) return;

      event.preventDefault();
      event.stopPropagation();
      this.open(trigger);
    }

    _bindCartIcons() {
      const selector = this.config.ui.cartIconSelector;
      if (!selector) return;
      document.querySelectorAll(selector).forEach((el) => {
        el.setAttribute('aria-haspopup', 'dialog');
        el.setAttribute('aria-controls', this.id || 'UpCartDrawer');
      });
    }

    _interceptAddToCart() {
      // Form submits (product forms)
      document.addEventListener(
        'submit',
        async (event) => {
          const form = event.target;
          if (!(form instanceof HTMLFormElement)) return;
          if (!this._isAddToCartForm(form)) return;
          if (form.hasAttribute('data-upcart-ignore')) return;

          event.preventDefault();
          event.stopPropagation();

          try {
            const formData = new FormData(form);
            const response = await fetch(this.config.routes.cartAdd || '/cart/add.js', {
              method: 'POST',
              headers: { Accept: 'application/json' },
              body: formData,
              credentials: 'same-origin',
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
              throw new Error(data.description || data.message || this.config.ui.errorAdd);
            }
            await this.refresh();
            this.open(form.querySelector('[type="submit"]') || form);
            this.dispatchEvent(
              new CustomEvent('upcart:add', { detail: { response: data, cart: this.cart }, bubbles: true })
            );
          } catch (error) {
            this._showError(error?.message || this.config.ui.errorAdd);
            this.open();
          }
        },
        true
      );

      // fetch(/cart/add) interception for themes/AJAX buttons
      if (this._boundFetch) return;
      const drawer = this;
      const originalFetch = window.fetch.bind(window);
      this._originalFetch = originalFetch;

      window.fetch = async function upcartFetch(input, init) {
        const response = await originalFetch(input, init);
        try {
          const url = typeof input === 'string' ? input : input?.url || '';
          if (drawer._isCartAddUrl(url) && response.ok) {
            const clone = response.clone();
            clone
              .json()
              .then(() => {
                drawer.refresh().then(() => {
                  if (!drawer.isOpen) drawer.open();
                });
              })
              .catch(() => {});
          }
        } catch (_) {
          /* ignore interception errors */
        }
        return response;
      };
      this._boundFetch = true;

      // Theme events some themes dispatch
      document.addEventListener('cart:updated', () => this.refresh().catch(() => {}));
      document.addEventListener('ajaxProduct:added', () => {
        this.refresh().then(() => this.open());
      });
    }

    _restoreFetch() {
      if (this._originalFetch) {
        window.fetch = this._originalFetch;
        this._boundFetch = false;
      }
    }

    _isAddToCartForm(form) {
      const action = (form.getAttribute('action') || '').toLowerCase();
      if (action.includes('/cart/add')) return true;
      if (form.querySelector('[name="id"]') && form.querySelector('[type="submit"]')) {
        const actionAttr = form.getAttribute('action') || '';
        if (!actionAttr || actionAttr === '/' || actionAttr.includes('/cart')) return true;
      }
      return false;
    }

    _isCartAddUrl(url) {
      if (!url) return false;
      try {
        const parsed = new URL(url, window.location.origin);
        return /\/cart\/add(\.js)?$/i.test(parsed.pathname);
      } catch (_) {
        return /\/cart\/add/i.test(String(url));
      }
    }

    /* ---------- Countdown ---------- */

    _startCountdown() {
      const root = this.querySelector('[data-upcart-countdown]');
      if (!root) return;
      const endRaw = root.getAttribute('data-end') || this.config.countdown?.end;
      if (!endRaw) return;

      const end = new Date(endRaw).getTime();
      if (Number.isNaN(end)) return;

      const daysEl = root.querySelector('[data-upcart-countdown-days]');
      const hoursEl = root.querySelector('[data-upcart-countdown-hours]');
      const minutesEl = root.querySelector('[data-upcart-countdown-minutes]');
      const secondsEl = root.querySelector('[data-upcart-countdown-seconds]');
      const expiredEl = root.querySelector('[data-upcart-countdown-expired]');
      const blocksEl = root.querySelector('.upcart-countdown__blocks');

      const tick = () => {
        const distance = end - Date.now();
        if (distance <= 0) {
          if (blocksEl) blocksEl.hidden = true;
          if (expiredEl) expiredEl.hidden = false;
          root.classList.add('is-expired');
          clearInterval(this.countdownTimer);
          return;
        }
        const days = Math.floor(distance / (1000 * 60 * 60 * 24));
        const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((distance % (1000 * 60)) / 1000);
        if (daysEl) daysEl.textContent = String(days).padStart(2, '0');
        if (hoursEl) hoursEl.textContent = String(hours).padStart(2, '0');
        if (minutesEl) minutesEl.textContent = String(minutes).padStart(2, '0');
        if (secondsEl) secondsEl.textContent = String(seconds).padStart(2, '0');
      };

      tick();
      this.countdownTimer = setInterval(tick, 1000);
    }

    /* ---------- Helpers ---------- */

    _setBusy(busy) {
      this.isBusy = busy;
      this.classList.toggle('is-loading', busy);
      if (this.statusEl) {
        if (busy) {
          this.statusEl.hidden = false;
          this.statusEl.textContent = this.config.ui.loadingLabel;
        } else {
          this.statusEl.hidden = true;
          this.statusEl.textContent = '';
        }
      }
      this.querySelectorAll('[data-upcart-qty-btn], [data-upcart-remove], [data-upcart-upsell-add], [data-upcart-qty-input], [data-upcart-qty-decrease], [data-upcart-qty-increase]').forEach(
        (el) => {
          if (el.matches('[data-upcart-upsell-add]')) return;
          el.disabled = busy;
        }
      );
    }

    _showError(message) {
      if (!this.errorEl) return;
      this.errorEl.hidden = false;
      this.errorEl.textContent = message || this.config.ui.errorGeneric;
    }

    _clearError() {
      if (!this.errorEl) return;
      this.errorEl.hidden = true;
      this.errorEl.textContent = '';
    }

    _syncHeaderCount(cart) {
      const count = cart?.item_count || 0;
      document.querySelectorAll('[data-cart-count], .cart-count, .cart-count-bubble span').forEach((el) => {
        el.textContent = String(count);
      });
      document.documentElement.style.setProperty('--upcart-cart-count', String(count));
      document.dispatchEvent(
        new CustomEvent('upcart:cart', { detail: { cart }, bubbles: true })
      );
    }

    async _maybeFetchRemoteConfig() {
      const shop =
        this.getAttribute('data-shop') ||
        this.config.shop ||
        (window.Shopify && window.Shopify.shop) ||
        '';
      const base = this.getAttribute('data-config-url') || this.config.configUrl;
      if (!base || !shop) return;
      const url = configUrlForShop(base, shop);
      try {
        const response = await fetch(url, {
          headers: { Accept: 'application/json' },
          credentials: 'same-origin',
          cache: 'no-store',
        });
        if (!response.ok) return;
        const remote = await response.json();
        if (!remote || typeof remote !== 'object') return;
        if (
          remote.shop &&
          String(remote.shop).toLowerCase() !== String(shop).toLowerCase()
        ) {
          return;
        }

        const normalized = normalizeAdminRemoteConfig(remote);
        this.config = deepMerge(this.config, normalized);
        window.UpCartConfig = deepMerge(window.UpCartConfig || {}, normalized);

        if (normalized.enabled === false) {
          this.setAttribute('hidden', '');
          this._removeStickyCart();
          return;
        }

        this._applyDesignTokens(normalized);
        this._ensureStickyCart();
        this._ensureAddonMount();
        this._ensureGiftMount();
        this._ensureAnnouncementMount();
        this._applyModuleVisibility();
        this.render(this.cart);
        this._syncFreeGifts(this.cart);
      } catch (_) {
        // App proxy may be unavailable during theme preview — ignore.
      }
    }

    _applyDesignTokens(cfg) {
      const colors = cfg.colors || {};
      const design = cfg.design || {};
      const typography = cfg.typography || cfg.settings?.typography || {};
      const root = this;
      if (colors.background) root.style.setProperty('--upcart-bg', colors.background);
      if (colors.text) root.style.setProperty('--upcart-text', colors.text);
      if (colors.background || colors.text) {
        root.style.setProperty(
          '--upcart-surface',
          'color-mix(in srgb, var(--upcart-text) 12%, var(--upcart-bg))'
        );
      }
      if (colors.accent) root.style.setProperty('--upcart-accent', colors.accent);
      if (colors.muted) root.style.setProperty('--upcart-muted', colors.muted);
      if (colors.buttonBackground) {
        root.style.setProperty('--upcart-btn-bg', colors.buttonBackground);
        root.style.setProperty('--upcart-button', colors.buttonBackground);
      }
      if (colors.buttonText) {
        root.style.setProperty('--upcart-btn-text', colors.buttonText);
        root.style.setProperty('--upcart-button-text', colors.buttonText);
      }
      if (colors.buttonHover) {
        root.style.setProperty('--upcart-button-hover', colors.buttonHover);
      }
      if (colors.savings) {
        root.style.setProperty('--upcart-savings', colors.savings);
      }
      if (colors.border || design.borderColor) {
        root.style.setProperty('--upcart-border', design.borderColor || colors.border);
      }
      if (design.borderRadius != null) {
        root.style.setProperty('--upcart-radius', `${design.borderRadius}px`);
      }
      if (design.buttonBorderRadius != null) {
        root.style.setProperty('--upcart-btn-radius', `${design.buttonBorderRadius}px`);
      }
      if (design.buttonHeight != null) {
        root.style.setProperty('--upcart-btn-height', `${design.buttonHeight}px`);
      }
      if (design.padding != null) {
        root.style.setProperty('--upcart-pad', `${design.padding}px`);
      }
      if (design.spacing != null) {
        root.style.setProperty('--upcart-spacing', `${design.spacing}px`);
      }
      if (design.productImageSize != null) {
        root.style.setProperty('--upcart-img', `${design.productImageSize}px`);
      }
      const desktopWidth = design.desktopWidth || 'default';
      let widthPx = cfg.width || cfg.settings?.width || 420;
      if (desktopWidth === 'default') widthPx = 420;
      else if (desktopWidth === 'wide') widthPx = 520;
      root.style.setProperty('--upcart-width', `${widthPx}px`);
      root.classList.toggle(
        'upcart-width-mobile-full',
        (design.mobileWidth || 'full') !== 'match'
      );
      if (typography.inheritTheme) {
        root.style.setProperty('--upcart-font', 'inherit');
      } else if (typography.fontFamily) {
        root.style.setProperty('--upcart-font', typography.fontFamily);
      }
      if (typography.headingSize != null) {
        root.style.setProperty('--upcart-heading', `${typography.headingSize}px`);
      }
      if (typography.bodySize != null) {
        root.style.setProperty('--upcart-body', `${typography.bodySize}px`);
        root.style.setProperty('font-size', `${typography.bodySize}px`);
      }
      if (typography.productTitleSize != null) {
        root.style.setProperty('--upcart-product-title', `${typography.productTitleSize}px`);
      }
      if (typography.priceSize != null) {
        root.style.setProperty('--upcart-price', `${typography.priceSize}px`);
      }
      if (typography.buttonSize != null) {
        root.style.setProperty('--upcart-btn-size', `${typography.buttonSize}px`);
      }
      if (typography.announcementSize != null) {
        root.style.setProperty('--upcart-announce-size', `${typography.announcementSize}px`);
      }
      if (typography.lineHeight != null) {
        root.style.setProperty('--upcart-line-height', String(typography.lineHeight / 100));
      }
      const shipping = cfg.freeShipping || cfg.settings?.freeShipping || {};
      if (shipping.barColor) {
        root.style.setProperty('--upcart-bar', shipping.barColor);
      }
      const display = cfg.display || cfg.settings?.display || {};
      if (display.useCustomCloseColors && display.closeBackground) {
        root.style.setProperty('--upcart-close-bg', display.closeBackground);
      } else {
        root.style.removeProperty('--upcart-close-bg');
      }
      if (display.useCustomCloseColors && display.closeIconColor) {
        root.style.setProperty('--upcart-close-color', display.closeIconColor);
      } else {
        root.style.removeProperty('--upcart-close-color');
      }
      if (display.subtotalLabelSize != null) {
        root.style.setProperty('--upcart-subtotal-label-size', `${display.subtotalLabelSize}px`);
      }
      if (display.subtotalAmountSize != null) {
        root.style.setProperty('--upcart-subtotal-size', `${display.subtotalAmountSize}px`);
      }
      if (display.subtotalLabelWeight != null) {
        root.style.setProperty('--upcart-subtotal-label-weight', String(display.subtotalLabelWeight));
      }
      if (display.subtotalAmountWeight != null) {
        root.style.setProperty('--upcart-subtotal-weight', String(display.subtotalAmountWeight));
      }
      if (display.useCustomSubtotalColors && display.subtotalLabelColor) {
        root.style.setProperty('--upcart-subtotal-label-color', display.subtotalLabelColor);
      } else {
        root.style.removeProperty('--upcart-subtotal-label-color');
      }
      if (display.useCustomSubtotalColors && display.subtotalAmountColor) {
        root.style.setProperty('--upcart-subtotal-color', display.subtotalAmountColor);
      } else {
        root.style.removeProperty('--upcart-subtotal-color');
      }
      if (display.compareSize != null) {
        root.style.setProperty('--upcart-compare-size', `${display.compareSize}px`);
      }
      if (display.strikeThickness != null) {
        root.style.setProperty('--upcart-strike-thickness', `${display.strikeThickness}px`);
      }
      if (display.useCustomStrikeColors && display.compareColor) {
        root.style.setProperty('--upcart-compare-color', display.compareColor);
      } else {
        root.style.removeProperty('--upcart-compare-color');
      }
      if (display.useCustomStrikeColors && display.strikeColor) {
        root.style.setProperty('--upcart-strike-color', display.strikeColor);
      } else {
        root.style.removeProperty('--upcart-strike-color');
      }
      if (cfg.customCss) {
        let styleEl = document.getElementById('upcart-custom-css');
        if (!styleEl) {
          styleEl = document.createElement('style');
          styleEl.id = 'upcart-custom-css';
          document.head.appendChild(styleEl);
        }
        styleEl.textContent = String(cfg.customCss).slice(0, 20000);
      }
    }

    _moduleEnabled(id) {
      const modules = this.config.modules;
      if (!Array.isArray(modules) || !modules.length) return true;
      const found = modules.find((m) => m.id === id);
      return found ? Boolean(found.enabled) : true;
    }

    _applyModuleVisibility() {
      const map = {
        announcements: '[data-upcart-announcement]',
        rewards: '[data-upcart-shipping]',
        upsells: '[data-upcart-upsell]',
        subtotal: '[data-upcart-totals]',
        checkout: '[data-upcart-checkout], .upcart-checkout',
        discount_code: '[data-upcart-discount]',
        payment_icons: '[data-upcart-payment-icons]',
        trust_badges: '[data-upcart-trust]',
        free_gifts: '[data-upcart-gifts]',
        addons: '[data-upcart-addons]',
        discounts: '[data-upcart-discounts]',
        recommendations: '[data-upcart-recommendations]',
        notes: '[data-upcart-note]',
        express: '[data-upcart-express]',
        subscriptions: '[data-upcart-subscribe]',
      };
      const soft = {
        discounts: true,
        recommendations: true,
        notes: true,
        express: true,
        subscriptions: true,
      };
      Object.keys(map).forEach((id) => {
        this.querySelectorAll(map[id]).forEach((el) => {
          if (soft[id]) {
            if (!this._moduleEnabled(id)) el.hidden = true;
          } else {
            el.hidden = !this._moduleEnabled(id);
          }
        });
      });
    }

    _ensureStickyCart() {
      const sticky = this.config.stickyCart;
      this._removeStickyCart();
      if (!sticky || !sticky.enabled) {
        this._applyStickyCss('');
        return;
      }

      const devices =
        sticky.devices ||
        (sticky.showDesktop === false && sticky.showMobile !== false
          ? 'mobile'
          : sticky.showMobile === false
            ? 'desktop'
            : 'all');
      const deviceClass =
        devices === 'desktop'
          ? ' upcart-sticky--desktop-only'
          : devices === 'mobile'
            ? ' upcart-sticky--mobile-only'
            : '';
      const labelText = sticky.buttonText || '';
      const showLabel = Boolean(labelText) || Boolean(sticky.showSubtotal);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'upcart-sticky-cart';
      btn.className = `upcart-sticky upcart-sticky--${sticky.position || 'bottom-right'}${deviceClass}${
        showLabel ? ' upcart-sticky--labeled' : ''
      }`;
      btn.setAttribute('aria-label', labelText || 'Open cart');
      btn.style.setProperty('--upcart-sticky-bg', sticky.backgroundColor || '#f22424');
      btn.style.setProperty('--upcart-sticky-icon', sticky.iconColor || sticky.textColor || '#ffffff');
      btn.style.setProperty('--upcart-sticky-qty-bg', sticky.quantityBackgroundColor || '#e42626');
      btn.style.setProperty('--upcart-sticky-qty-text', sticky.quantityTextColor || '#ffffff');
      btn.style.setProperty('--upcart-sticky-radius', `${sticky.borderRadius ?? 28}px`);

      const labelHtml = showLabel
        ? `<span class="upcart-sticky__label">${escapeHtml(labelText || 'Cart')}</span>`
        : '';
      btn.innerHTML = `<span class="upcart-sticky__icon">${stickyIconSvg(
        sticky.icon || 'option-1',
      )}</span>${labelHtml}<span class="upcart-sticky__badge" data-upcart-sticky-badge hidden>0</span>`;
      btn.addEventListener('click', () => {
        if (typeof this.open === 'function') this.open();
      });
      document.body.appendChild(btn);
      this._stickyEl = btn;
      this._applyStickyCss(sticky.customCss);
      this._updateStickyBadge(this.cart);
    }

    _applyStickyCss(css) {
      const existing = document.getElementById('upcart-sticky-css');
      const text = String(css || '').slice(0, 8000);
      if (!text) {
        if (existing) existing.remove();
        return;
      }
      const styleEl = existing || document.createElement('style');
      styleEl.id = 'upcart-sticky-css';
      styleEl.textContent = text;
      if (!existing) document.head.appendChild(styleEl);
    }

    _removeStickyCart() {
      const existing = document.getElementById('upcart-sticky-cart');
      if (existing) existing.remove();
      this._stickyEl = null;
    }

    _updateStickyBadge(cart) {
      const badge = document.querySelector('[data-upcart-sticky-badge]');
      if (!badge || !this.config.stickyCart) return;
      const count = cart?.item_count || 0;
      badge.hidden = !this.config.stickyCart.showQuantityBadge || count < 1;
      badge.textContent = String(count);
      if (this.config.stickyCart.showSubtotal && this._stickyEl) {
        const label = this._stickyEl.querySelector('.upcart-sticky__label');
        if (label) {
          label.textContent = `${this.config.stickyCart.buttonText || 'Cart'} · ${formatMoney(
            cart?.total_price || 0,
            this.config.moneyFormat
          )}`;
        }
      }
    }

    _resolveAnnouncement() {
      const list = Array.isArray(this.config.announcements)
        ? this.config.announcements
        : [];
      if (list.length) {
        const a = list[0];
        const countdown = this.config.countdown || {};
        const settingsEnd = countdown.end || countdown.endAt || null;
        const campaignEnd = a.countdownEndAt || a.countdownEnd || null;
        const campaignCountdown = Boolean(a.countdownEnabled && campaignEnd);
        const settingsCountdown = Boolean(countdown.enabled && settingsEnd);
        return {
          enabled: true,
          text: a.message || a.title || '',
          background: a.backgroundColor || a.background || '',
          textColor: a.textColor || '',
          fontSize: a.fontSize,
          icon: a.icon || '',
          position: a.position || 'top',
          countdownEnabled: campaignCountdown || settingsCountdown,
          countdownEnd: campaignCountdown ? campaignEnd : settingsEnd,
          countdownLabel: campaignCountdown
            ? a.countdownLabel || 'Offer ends in'
            : countdown.label || 'Offer ends in',
        };
      }

      const ann = this.config.announcement;
      const countdown = this.config.countdown || {};
      const countdownEnd = countdown.end || countdown.endAt || null;

      if (ann && typeof ann === 'object') {
        const bannerOn = Boolean(ann.enabled && ann.text);
        const countdownOn = Boolean(countdown.enabled && countdownEnd);
        if (!bannerOn && !countdownOn) {
          return { enabled: false };
        }
        return {
          enabled: bannerOn,
          text: bannerOn ? ann.text : '',
          background: ann.background || '',
          textColor: ann.textColor || '',
          fontSize: ann.fontSize,
          icon: ann.icon || '',
          position: 'top',
          countdownEnabled: countdownOn,
          countdownEnd,
          countdownLabel: countdown.label || 'Offer ends in',
        };
      }

      if (typeof ann === 'string' && ann.trim()) {
        return {
          enabled: true,
          text: ann.trim(),
          background: '',
          textColor: '',
          icon: '',
          position: 'top',
          countdownEnabled: Boolean(countdown.enabled),
          countdownEnd,
          countdownLabel: countdown.label || 'Offer ends in',
        };
      }

      if (countdown.enabled && countdownEnd) {
        return {
          enabled: false,
          text: '',
          position: 'top',
          countdownEnabled: true,
          countdownEnd,
          countdownLabel: countdown.label || 'Offer ends in',
        };
      }

      return { enabled: false };
    }

    _placeAnnouncementEl(el, position) {
      const header = this.querySelector('.upcart-drawer__header');
      const footer = this.footerEl || this.querySelector('[data-upcart-footer]');
      const inner = this.querySelector('.upcart-drawer__inner');
      if (!inner) return;

      if (el.parentNode) el.parentNode.removeChild(el);

      if (position === 'footer' && footer && footer.parentNode) {
        footer.parentNode.insertBefore(el, footer);
        return;
      }
      // Same order as the cart editor preview: title, then banner, then countdown.
      if (header && header.parentNode) {
        header.parentNode.insertBefore(el, header.nextSibling);
        return;
      }
      inner.insertBefore(el, inner.firstChild);
    }

    _clearBannerTimer() {
      if (this.bannerTimer) {
        clearInterval(this.bannerTimer);
        this.bannerTimer = null;
      }
    }

    _bannerSlides(resolved) {
      const ann =
        this.config.announcement && typeof this.config.announcement === 'object'
          ? this.config.announcement
          : {};
      const icon = String(resolved.icon || ann.icon || '').trim();
      const prefix = icon ? `${icon} ` : '';
      const extras = Array.isArray(ann.messages) ? ann.messages : [];
      const texts = [resolved.text, ...extras]
        .map((line) => String(line || '').trim())
        .filter(Boolean);
      const unique = [];
      texts.forEach((line) => {
        if (!unique.includes(line)) unique.push(line);
      });
      return (unique.length ? unique : ['']).map((line) => `${prefix}${line}`);
    }

    _renderBanner(el, resolved) {
      const ann =
        this.config.announcement && typeof this.config.announcement === 'object'
          ? this.config.announcement
          : {};
      const mode = ann.mode || 'static';
      const slides = this._bannerSlides(resolved);
      this._clearBannerTimer();
      el.classList.remove('is-marquee', 'is-carousel');
      if (mode === 'marquee' && slides.length) {
        el.classList.add('is-marquee');
        const line = slides.join('   •   ');
        const duration = Number(ann.marqueeSeconds) || 18;
        el.innerHTML = `<div class="upcart-announcement__marquee" style="animation-duration:${duration}s"><span>${escapeHtml(
          line
        )}</span><span>${escapeHtml(line)}</span></div>`;
        return;
      }
      if (mode === 'carousel' && slides.length > 1) {
        el.classList.add('is-carousel');
        let index = 0;
        const paint = () => {
          el.innerHTML = `<p class="upcart-announcement__text is-fade">${escapeHtml(
            slides[index]
          )}</p>`;
        };
        paint();
        const seconds = Math.max(2, Number(ann.carouselSeconds) || 4);
        this.bannerTimer = setInterval(() => {
          index = (index + 1) % slides.length;
          paint();
        }, seconds * 1000);
        return;
      }
      el.innerHTML = `<p class="upcart-announcement__text">${escapeHtml(
        slides[0] || ''
      )}</p>`;
    }

    _applyCountdownStyle(el) {
      if (!el) return;
      const countdown = this.config.countdown || {};
      const px = (value, fallback) => `${Number(value) || fallback}px`;
      el.style.setProperty('--upcart-countdown-bg', countdown.background || '#ffffff');
      el.style.setProperty('--upcart-countdown-label', countdown.labelColor || '#6b7280');
      el.style.setProperty('--upcart-countdown-value', countdown.valueColor || '#111111');
      el.style.setProperty('--upcart-countdown-unit', countdown.unitColor || '#6b7280');
      el.style.setProperty('--upcart-countdown-sep', countdown.separatorColor || '#9ca3af');
      el.style.setProperty('--upcart-countdown-label-size', px(countdown.labelSize, 11));
      el.style.setProperty('--upcart-countdown-value-size', px(countdown.valueSize, 18));
      el.style.setProperty('--upcart-countdown-unit-size', px(countdown.unitSize, 10));
    }

    _buildCountdownMarkup(label) {
      return `
        ${
          label
            ? `<p class="upcart-countdown__label">${escapeHtml(label)}</p>`
            : ''
        }
        <div class="upcart-countdown__blocks" aria-live="polite">
          <div class="upcart-countdown__block">
            <span class="upcart-countdown__value" data-upcart-countdown-days>00</span>
            <span class="upcart-countdown__unit">Days</span>
          </div>
          <span class="upcart-countdown__sep" aria-hidden="true">:</span>
          <div class="upcart-countdown__block">
            <span class="upcart-countdown__value" data-upcart-countdown-hours>00</span>
            <span class="upcart-countdown__unit">Hrs</span>
          </div>
          <span class="upcart-countdown__sep" aria-hidden="true">:</span>
          <div class="upcart-countdown__block">
            <span class="upcart-countdown__value" data-upcart-countdown-minutes>00</span>
            <span class="upcart-countdown__unit">Min</span>
          </div>
          <span class="upcart-countdown__sep" aria-hidden="true">:</span>
          <div class="upcart-countdown__block">
            <span class="upcart-countdown__value" data-upcart-countdown-seconds>00</span>
            <span class="upcart-countdown__unit">Sec</span>
          </div>
        </div>
        <p class="upcart-countdown__expired" data-upcart-countdown-expired hidden>Offer expired</p>
      `;
    }

    _ensureAnnouncementMount() {
      const list = Array.isArray(this.config.announcements)
        ? this.config.announcements
        : null;
      const ann = this.config.announcement;
      const hasCampaigns = Array.isArray(list) && list.length > 0;
      const hasEnabledSettings =
        ann && typeof ann === 'object' && ann.enabled && Boolean(ann.text);
      const hasLiquidString = typeof ann === 'string' && Boolean(ann.trim());
      const remoteChecked = Array.isArray(list);
      const announcementOff =
        ann && typeof ann === 'object' && ann.enabled === false;
      const countdownCfg = this.config.countdown || {};
      const countdownEnd = countdownCfg.end || countdownCfg.endAt || null;
      const wantsSettingsCountdown = Boolean(countdownCfg.enabled && countdownEnd);

      const hideAnnouncement = () => {
        const existingAnnouncement = this.querySelector(
          '[data-upcart-announcement]'
        );
        const existingCountdown = this.querySelector('[data-upcart-countdown]');
        if (existingAnnouncement) {
          existingAnnouncement.hidden = true;
          existingAnnouncement.innerHTML = '';
        }
        if (existingCountdown) {
          existingCountdown.hidden = true;
          existingCountdown.removeAttribute('data-end');
        }
        if (this.countdownTimer) {
          clearInterval(this.countdownTimer);
          this.countdownTimer = null;
        }
        this._clearBannerTimer();
        this._adminAnnouncementApplied = false;
      };

      if (
        remoteChecked &&
        (announcementOff || (!hasCampaigns && !hasEnabledSettings && !hasLiquidString)) &&
        !wantsSettingsCountdown
      ) {
        hideAnnouncement();
        return;
      }

      if (!hasCampaigns && !hasEnabledSettings && !hasLiquidString && !wantsSettingsCountdown) {
        return;
      }

      const resolved = this._resolveAnnouncement();
      const moduleOn = this._moduleEnabled('announcements');
      const showBanner = Boolean(moduleOn && resolved.enabled && resolved.text);
      const showCountdown = Boolean(
        moduleOn && resolved.countdownEnabled && resolved.countdownEnd
      );

      let announcementEl = this.querySelector('[data-upcart-announcement]');
      let countdownEl = this.querySelector('[data-upcart-countdown]');

      if (this.countdownTimer) {
        clearInterval(this.countdownTimer);
        this.countdownTimer = null;
      }

      this._adminAnnouncementApplied = hasCampaigns || hasEnabledSettings;

      if (!showBanner) {
        if (announcementEl) {
          announcementEl.hidden = true;
          announcementEl.innerHTML = '';
        }
      } else {
        if (!announcementEl) {
          announcementEl = document.createElement('div');
          announcementEl.className = 'upcart-announcement';
          announcementEl.setAttribute('data-upcart-announcement', '');
          announcementEl.setAttribute('role', 'status');
        }
        announcementEl.hidden = false;
        announcementEl.style.background = resolved.background || '';
        announcementEl.style.color = resolved.textColor || '';
        if (resolved.fontSize) {
          announcementEl.style.fontSize = `${resolved.fontSize}px`;
          this.style.setProperty('--upcart-announce-size', `${resolved.fontSize}px`);
        }
        this._renderBanner(announcementEl, resolved);
        this._placeAnnouncementEl(announcementEl, resolved.position || 'top');
        if (!this._announcementTracked) {
          this._announcementTracked = true;
          this._track('announcement_view', {
            message: resolved.text,
            position: resolved.position || 'top',
          });
        }
      }

      if (!showCountdown) {
        if (countdownEl) {
          countdownEl.hidden = true;
          countdownEl.removeAttribute('data-end');
        }
        return;
      }

      if (!countdownEl) {
        countdownEl = document.createElement('div');
        countdownEl.className = 'upcart-countdown';
        countdownEl.setAttribute('data-upcart-countdown', '');
      }
      countdownEl.hidden = false;
      countdownEl.classList.remove('is-expired');
      countdownEl.setAttribute('data-end', resolved.countdownEnd);
      countdownEl.innerHTML = this._buildCountdownMarkup(resolved.countdownLabel);
      this._applyCountdownStyle(countdownEl);

      if (showBanner && announcementEl) {
        announcementEl.insertAdjacentElement('afterend', countdownEl);
      } else {
        this._placeAnnouncementEl(countdownEl, resolved.position || 'top');
      }

      this._startCountdown();
    }

    _ensureAddonMount() {
      let mount = this.querySelector('[data-upcart-addons]');
      if (!mount) {
        mount = document.createElement('div');
        mount.setAttribute('data-upcart-addons', '');
        mount.className = 'upcart-addons';
        const footer = this.footerEl || this.querySelector('[data-upcart-footer]');
        if (footer) footer.parentNode.insertBefore(mount, footer);
        else this.appendChild(mount);
      }
      const addons = Array.isArray(this.config.addons) ? this.config.addons : [];
      if (!addons.length || !this._moduleEnabled('addons')) {
        mount.hidden = true;
        mount.innerHTML = '';
        return;
      }
      mount.hidden = false;
      const addonTitle =
        (this.config.settings &&
          this.config.settings.addonBar &&
          this.config.settings.addonBar.title) ||
        'Add-ons';
      mount.innerHTML =
        `<p class="upcart-addons__title">${escapeHtml(addonTitle)}</p>` +
        addons
        .map(
          (addon) => `
        <label class="upcart-addon">
          <input type="checkbox" data-upcart-addon-variant="${escapeHtml(addon.variantId)}" />
          <span class="upcart-addon__body">
            <strong>${escapeHtml(addon.title || addon.name)}</strong>
            <span>${escapeHtml(addon.description || '')}</span>
          </span>
        </label>`
        )
        .join('');

      mount.querySelectorAll('[data-upcart-addon-variant]').forEach((input) => {
        input.addEventListener('change', async () => {
          const variantId = input.getAttribute('data-upcart-addon-variant');
          if (!variantId) return;
          if (input.checked) {
            await this.addToCart(variantId, 1);
            this._track('addon_add', { variantId });
          }
        });
      });
    }

    _ensureGiftMount() {
      let mount = this.querySelector('[data-upcart-gifts]');
      if (!mount) {
        mount = document.createElement('div');
        mount.setAttribute('data-upcart-gifts', '');
        mount.className = 'upcart-gifts';
        const footer = this.footerEl || this.querySelector('[data-upcart-footer]');
        if (footer) footer.parentNode.insertBefore(mount, footer);
        else this.appendChild(mount);
      }
      this._giftMount = mount;
    }

    async _syncFreeGifts(cart) {
      if (!cart) return;
      const gifts = Array.isArray(this.config.freeGifts) ? this.config.freeGifts : [];
      if (!gifts.length || !this._moduleEnabled('free_gifts')) {
        if (this._giftMount) {
          this._giftMount.hidden = true;
          this._giftMount.innerHTML = '';
        }
        return;
      }

      const subtotal = Number(cart.total_price) || 0;
      const productIds = new Set((cart.items || []).map((i) => String(i.product_id)));
      const eligible = gifts.filter((gift) => {
        if (subtotal < Number(gift.minCartAmountCents || 0)) return false;
        const required = gift.requiredProductIds || [];
        if (Array.isArray(required) && required.length) {
          const ok = required.some((id) => productIds.has(String(id).split('/').pop()));
          if (!ok) return false;
        }
        return true;
      });

      if (this._giftMount) {
        this._giftMount.hidden = eligible.length === 0;
        this._giftMount.innerHTML = eligible
          .map(
            (gift) =>
              `<div class="upcart-gift"><strong>${escapeHtml(gift.name)}</strong><span>Free gift unlocked</span></div>`
          )
          .join('');
      }

      for (const gift of gifts) {
        const variantId = String(gift.giftVariantId || '').split('/').pop();
        if (!variantId) continue;
        const inCart = (cart.items || []).find(
          (item) => String(item.variant_id) === String(variantId)
        );
        const isEligible = eligible.includes(gift);

        if (isEligible && gift.autoAdd && !inCart) {
          try {
            await this.addToCart(variantId, gift.maxGiftQuantity || 1);
            this._track('gift_add', { variantId });
          } catch (_) {
            /* ignore */
          }
        }
        if (!isEligible && gift.autoRemove && inCart) {
          try {
            await this.changeLine(inCart.key, 0);
          } catch (_) {
            /* ignore */
          }
        }
      }
    }

    _setting(key) {
      const settings = this.config.settings || {};
      return settings[key] || {};
    }

    _syncCommerce(cart) {
      this._renderDiscountSummary(cart);
      this._renderNotes(cart);
      this._renderDiscountForm(cart);
      this._renderExpress(cart);
      this._renderTrust();
      this._renderRecommendations(cart);
      this._renderSubscriptionOffers(cart);
    }

    _discountRewardText(reward) {
      const type = reward && reward.type;
      if (type === 'free_gift') return 'Free gift';
      if (type === 'free_shipping') return 'Free shipping';
      const value = Number(reward && reward.value) || 0;
      if (reward && reward.valueType === 'fixed') return `$${value.toFixed(2)} off`;
      return `${value}% off`;
    }

    _renderDiscountSummary(cart) {
      const cfg = this._setting('discounts');
      const mount = this.querySelector('[data-upcart-discounts]');
      if (!mount) return;
      const on = Boolean(cfg.enabled) && this._moduleEnabled('discounts');
      const amount = Number(cart?.total_discount) || 0;
      const applied = Array.isArray(cart?.cart_level_discount_applications)
        ? cart.cart_level_discount_applications
        : [];
      const rules = Array.isArray(this.config.discountRules) ? this.config.discountRules : [];
      const hasItems = Array.isArray(cart?.items) && cart.items.length > 0;
      if (!on || !hasItems || (!rules.length && !applied.length && amount <= 0)) {
        mount.hidden = true;
        mount.innerHTML = '';
        return;
      }
      const offers = rules
        .map((rule) => {
          const title = rule.title || rule.code || 'Offer';
          const description = String(rule.description || '').trim();
          const reward = this._discountRewardText(rule.reward);
          return `
            <article class="upcart-offer">
              <div class="upcart-offer__copy">
                <strong>${escapeHtml(title)}</strong>
                ${description ? `<p>${escapeHtml(description)}</p>` : ''}
              </div>
              <span class="upcart-offer__reward">${escapeHtml(reward)}</span>
            </article>`;
        })
        .join('');
      const rows = applied.length
        ? applied.map((entry) => ({
            title: entry.title || cfg.label || 'Discounts',
            amount: Number(entry.total_allocated_amount) || 0,
          }))
        : amount > 0
          ? [{ title: cfg.label || 'Discounts', amount }]
          : [];
      const appliedHtml = rows
        .map(
          (row) => `
          <div class="upcart-discounts__row">
            <span>${escapeHtml(row.title)}</span>
            <strong>−${formatMoney(row.amount, this.config.moneyFormat)}</strong>
          </div>`
        )
        .join('');
      mount.hidden = false;
      mount.innerHTML = `
        <p class="upcart-discounts__label">${escapeHtml(cfg.label || 'Discounts')}</p>
        ${offers}
        ${appliedHtml}
      `;
    }

    _renderNotes(cart) {
      const cfg = this._setting('notes');
      const mount = this.querySelector('[data-upcart-note]');
      if (!mount) return;
      const on =
        Boolean(cfg.enabled) &&
        this._moduleEnabled('notes') &&
        (cart?.items || []).length > 0;
      mount.hidden = !on;
      if (!on) return;
      let field = mount.querySelector('[data-upcart-note-input]');
      if (!field) {
        mount.innerHTML = `
          <label class="upcart-note__label">
            <span data-upcart-note-label></span>
            <textarea data-upcart-note-input rows="2"></textarea>
          </label>`;
        field = mount.querySelector('[data-upcart-note-input]');
        field.addEventListener('change', () => {
          this._saveCart({ note: field.value });
        });
      }
      const label = mount.querySelector('[data-upcart-note-label]');
      if (label) label.textContent = cfg.label || 'Order note';
      field.placeholder = cfg.placeholder || 'Add a note to your order';
      if (document.activeElement !== field) field.value = cart.note || '';
    }

    _renderDiscountForm(cart) {
      const checkout = (this.config.settings && this.config.settings.checkout) || {};
      const form = this.querySelector('[data-upcart-discount]');
      if (!form) return;
      const on =
        checkout.showDiscountCode !== false && this._moduleEnabled('discount_code');
      form.hidden = !on;
      if (!form.querySelector('[data-upcart-discount-error]')) {
        const errorEl = document.createElement('p');
        errorEl.className = 'upcart-discount-form__error';
        errorEl.setAttribute('data-upcart-discount-error', '');
        errorEl.hidden = true;
        form.appendChild(errorEl);
      }
      if (!form.dataset.bound) {
        form.dataset.bound = '1';
        form.addEventListener('submit', (event) => {
          event.preventDefault();
          const input = form.querySelector('[data-upcart-discount-input]');
          const code = input && input.value ? input.value.trim() : '';
          if (!code) return;
          this._applyDiscountCode(code);
        });
        form.addEventListener('click', (event) => {
          const button = event.target.closest('[data-upcart-discount-remove]');
          if (!button || !form.contains(button)) return;
          const code = button.getAttribute('data-upcart-discount-remove');
          if (code) this._removeDiscountCode(code);
        });
        const input = form.querySelector('[data-upcart-discount-input]');
        if (input) {
          input.addEventListener('input', () => this._setDiscountMessage(''));
        }
      }
      const applied = this._discountEntries(cart).filter((entry) => entry.applicable);
      const appliedEl = form.querySelector('[data-upcart-discount-applied]');
      if (appliedEl) {
        appliedEl.replaceChildren();
        appliedEl.hidden = applied.length === 0;
        applied.forEach((entry) => {
          const chip = document.createElement('span');
          chip.className = 'upcart-discount-form__code';
          chip.append(document.createTextNode(entry.code));
          const remove = document.createElement('button');
          remove.type = 'button';
          remove.setAttribute('data-upcart-discount-remove', entry.code);
          remove.setAttribute('aria-label', `Remove ${entry.code}`);
          remove.textContent = '×';
          chip.appendChild(remove);
          appliedEl.appendChild(chip);
        });
      }
    }

    _discountEntries(cart) {
      return (Array.isArray(cart?.discount_codes) ? cart.discount_codes : []).filter(
        (entry) => entry && entry.code
      );
    }

    _sameCode(a, b) {
      return String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
    }

    _setDiscountMessage(message, isError) {
      const form = this.querySelector('[data-upcart-discount]');
      const el = form && form.querySelector('[data-upcart-discount-error]');
      if (!el) return;
      const text = message || '';
      el.hidden = !text;
      el.textContent = text;
      el.classList.toggle('is-error', Boolean(isError && text));
    }

    async _updateDiscountCodes(codes) {
      return this._fetchJson(
        (this.config.routes && this.config.routes.cartUpdate) || '/cart/update.js',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ discount: codes.filter(Boolean).join(',') }),
        }
      );
    }

    async _applyDiscountCode(code) {
      const normalized = String(code || '').trim();
      if (!normalized || this.isBusy) return;
      const form = this.querySelector('[data-upcart-discount]');
      const input = form && form.querySelector('[data-upcart-discount-input]');
      this._setDiscountMessage('');
      this._setBusy(true);
      this._clearError();
      try {
        const current = this._discountEntries(this.cart).map((entry) => entry.code);
        const without = current.filter((entry) => !this._sameCode(entry, normalized));
        let cart = await this._updateDiscountCodes(without.concat(normalized));
        const hit = this._discountEntries(cart).find((entry) =>
          this._sameCode(entry.code, normalized)
        );
        if (!hit || !hit.applicable) {
          const keep = this._discountEntries(cart)
            .filter((entry) => entry.applicable && !this._sameCode(entry.code, normalized))
            .map((entry) => entry.code);
          cart = await this._updateDiscountCodes(keep);
          this.cart = cart;
          this.render(cart);
          this._syncHeaderCount(cart);
          this._setDiscountMessage(
            `"${normalized}" can't be applied to this cart.`,
            true
          );
          return;
        }
        if (input) input.value = '';
        this.cart = cart;
        this.render(cart);
        this._syncHeaderCount(cart);
        const stale = this._discountEntries(cart).some((entry) => !entry.applicable);
        if (stale) {
          try {
            const cleaned = await this._updateDiscountCodes(
              this._discountEntries(cart)
                .filter((entry) => entry.applicable)
                .map((entry) => entry.code)
            );
            this.cart = cleaned;
            this.render(cleaned);
            this._syncHeaderCount(cleaned);
          } catch (_) {
            /* the valid code is already on the cart */
          }
        }
      } catch (error) {
        this._showError(error?.message || this.config.ui.errorGeneric);
      } finally {
        this._setBusy(false);
      }
    }

    async _removeDiscountCode(code) {
      if (this.isBusy) return;
      this._setDiscountMessage('');
      this._setBusy(true);
      this._clearError();
      try {
        const keep = this._discountEntries(this.cart)
          .filter((entry) => entry.applicable && !this._sameCode(entry.code, code))
          .map((entry) => entry.code);
        const cart = await this._updateDiscountCodes(keep);
        this.cart = cart;
        this.render(cart);
        this._syncHeaderCount(cart);
      } catch (error) {
        this._showError(error?.message || this.config.ui.errorGeneric);
      } finally {
        this._setBusy(false);
      }
    }

    _renderExpress(cart) {
      const cfg = this._setting('express');
      const mount = this.querySelector('[data-upcart-express]');
      if (!mount) return;
      const on =
        Boolean(cfg.enabled) &&
        this._moduleEnabled('express') &&
        (cart?.items || []).length > 0;
      mount.hidden = !on;
      if (!on || mount.childElementCount) return;
      const accelerated = document.querySelector(
        'shopify-accelerated-checkout-cart, shopify-accelerated-checkout, .additional-checkout-buttons'
      );
      if (accelerated && !this.contains(accelerated)) {
        mount.appendChild(accelerated);
        return;
      }
      const labels = {
        shopify_pay: 'Shop Pay',
        shop_pay: 'Shop Pay',
        paypal: 'PayPal',
        apple_pay: 'Apple Pay',
        google_pay: 'Google Pay',
        amazon_pay: 'Amazon Pay',
      };
      const types = String(mount.getAttribute('data-payment-types') || '')
        .split(',')
        .map((type) => type.trim())
        .filter((type) => labels[type]);
      if (!types.length) {
        mount.hidden = true;
        return;
      }
      const checkoutUrl =
        (this.config.routes && this.config.routes.checkout) || '/checkout';
      mount.innerHTML = types
        .map(
          (type) =>
            `<a class="upcart-express__btn upcart-express__btn--${escapeHtml(type)}" href="${escapeHtml(
              checkoutUrl
            )}">${escapeHtml(labels[type])}</a>`
        )
        .join('');
    }

    _renderTrust() {
      const checkout = (this.config.settings && this.config.settings.checkout) || {};
      const mount = this.querySelector('[data-upcart-trust]');
      if (!mount) return;
      const on =
        Boolean(checkout.showTrustBadges) && this._moduleEnabled('trust_badges');
      mount.hidden = !on;
      mount.textContent = checkout.trustBadgeText || 'Secure checkout';
    }

    _renderRecommendations(cart) {
      const cfg = this._setting('recommendations');
      const mount = this.querySelector('[data-upcart-recommendations]');
      if (!mount) return;
      const items = cart?.items || [];
      const on =
        Boolean(cfg.enabled) &&
        this._moduleEnabled('recommendations') &&
        items.length > 0;
      mount.hidden = !on;
      if (!on) {
        mount.innerHTML = '';
        this._recoFor = null;
        return;
      }
      const productId = items[0].product_id;
      if (this._recoFor === productId && mount.childElementCount) return;
      this._recoFor = productId;
      const limit = Math.min(8, Math.max(1, Number(cfg.limit) || 3));
      const token = (this._recoToken = (this._recoToken || 0) + 1);
      fetch(
        `/recommendations/products.json?product_id=${encodeURIComponent(
          productId
        )}&limit=${limit}&intent=related`,
        { credentials: 'same-origin', headers: { Accept: 'application/json' } }
      )
        .then((response) => (response.ok ? response.json() : null))
        .then((data) => {
          if (token !== this._recoToken || !data) return;
          const products = Array.isArray(data.products) ? data.products : [];
          if (!products.length) {
            mount.hidden = true;
            mount.innerHTML = '';
            return;
          }
          mount.hidden = false;
          mount.innerHTML = `
            <p class="upcart-recos__title">${escapeHtml(cfg.title || 'Recommended for you')}</p>
            <div class="upcart-recos__list">
              ${products
                .map((product) => {
                  const variant = (product.variants || [])[0] || {};
                  const price = Number(variant.price) || Number(product.price) || 0;
                  return `
                    <article class="upcart-reco">
                      <strong>${escapeHtml(product.title || '')}</strong>
                      <span>${formatMoney(price, this.config.moneyFormat)}</span>
                      <button type="button" data-upcart-reco-add="${escapeHtml(
                        String(variant.id || '')
                      )}">Add</button>
                    </article>`;
                })
                .join('')}
            </div>`;
          mount.querySelectorAll('[data-upcart-reco-add]').forEach((button) => {
            button.addEventListener('click', () => {
              const id = button.getAttribute('data-upcart-reco-add');
              if (!id) return;
              this.addItems([{ id: Number(id), quantity: 1 }], { open: false });
            });
          });
        })
        .catch(() => {});
    }

    _renderSubscriptionOffers(cart) {
      const cfg = this._setting('subscriptions');
      const on =
        Boolean(cfg.enabled) && this._moduleEnabled('subscriptions');
      this.querySelectorAll('[data-upcart-subscribe]').forEach((el) => el.remove());
      const items = cart?.items || [];
      if (!on || !items.length) return;
      const token = (this._subToken = (this._subToken || 0) + 1);
      items.forEach(async (item) => {
        if (item.selling_plan_allocation || !item.handle) return;
        this._productCache = this._productCache || new Map();
        let product = this._productCache.get(item.handle);
        if (!product) {
          try {
            product = await this._fetchJson(`/products/${encodeURIComponent(item.handle)}.js`);
            this._productCache.set(item.handle, product);
          } catch (_) {
            return;
          }
        }
        if (token !== this._subToken) return;
        const plan =
          product.selling_plan_groups &&
          product.selling_plan_groups[0] &&
          product.selling_plan_groups[0].selling_plans &&
          product.selling_plan_groups[0].selling_plans[0];
        if (!plan) return;
        const line = this.querySelector(
          `[data-key="${CSS.escape(String(item.key))}"] .upcart-line__content`
        );
        if (!line || line.querySelector('[data-upcart-subscribe]')) return;
        const wrap = document.createElement('div');
        wrap.className = 'upcart-subscribe';
        wrap.setAttribute('data-upcart-subscribe', '');
        wrap.innerHTML = `<p>${escapeHtml(cfg.title || 'Subscribe and save')}</p>`;
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = `${cfg.buttonText || 'Upgrade'} · ${plan.name}`;
        button.addEventListener('click', () => {
          this._applySellingPlan(item.key, item.quantity, plan.id);
        });
        wrap.appendChild(button);
        line.appendChild(wrap);
      });
    }

    async _saveCart(payload) {
      if (this.isBusy) return;
      this._setBusy(true);
      this._clearError();
      try {
        const cart = await this._fetchJson(
          (this.config.routes && this.config.routes.cartUpdate) || '/cart/update.js',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(payload),
          }
        );
        this.cart = cart;
        this.render(cart);
        this._syncHeaderCount(cart);
      } catch (error) {
        this._showError(error?.message || this.config.ui.errorGeneric);
      } finally {
        this._setBusy(false);
      }
    }

    async _applySellingPlan(key, quantity, sellingPlan) {
      if (this.isBusy) return;
      this._setBusy(true);
      this._clearError();
      try {
        const cart = await this._fetchJson(this.config.routes.cartChange || '/cart/change.js', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            id: key,
            quantity: Math.max(1, Number(quantity) || 1),
            selling_plan: sellingPlan,
          }),
        });
        this.cart = cart;
        this.render(cart);
        this._syncHeaderCount(cart);
      } catch (error) {
        this._showError(error?.message || this.config.ui.errorGeneric);
      } finally {
        this._setBusy(false);
      }
    }

    _track(type, payload, revenue) {
      const shop =
        this.getAttribute('data-shop') || this.config.shop || window.Shopify?.shop;
      if (!shop) return;
      const body = { type, payload };
      if (typeof revenue === 'number' && Number.isFinite(revenue)) body.revenue = revenue;
      fetch(`/apps/upcart/analytics?shop=${encodeURIComponent(shop)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        credentials: 'same-origin',
        cache: 'no-store',
        keepalive: true,
        body: JSON.stringify(body),
      }).catch(() => {});
    }
  }

  function configUrlForShop(base, shop) {
    try {
      const parsed = new URL(base, window.location.origin);
      const current = parsed.searchParams.get('shop');
      if (!current) parsed.searchParams.set('shop', shop);
      if (/^https?:/i.test(base)) return parsed.toString();
      return `${parsed.pathname}${parsed.search}${parsed.hash}`;
    } catch (_) {
      if (base.indexOf('shop=') !== -1) return base;
      const join = base.indexOf('?') === -1 ? '?' : '&';
      return `${base}${join}shop=${encodeURIComponent(shop)}`;
    }
  }

  function normalizeAdminRemoteConfig(remote) {
    const settings = remote.settings || {};
    const legacy = Object.assign({}, remote.legacy || {});
    // Avoid wiping theme liquid announcement strings with a disabled settings object.
    delete legacy.announcement;

    const merged = deepMerge(legacy, {
      enabled: remote.enabled,
      width: settings.width,
      titleAlign: settings.titleAlign,
      modules: remote.modules || settings.modules,
      stickyCart: remote.stickyCart || settings.stickyCart,
      upsells: remote.upsells,
      rewards: remote.rewards,
      freeGifts: remote.freeGifts,
      addons: remote.addons,
      announcements: Array.isArray(remote.announcements) ? remote.announcements : [],
      discountRules: Array.isArray(remote.discountRules) ? remote.discountRules : [],
      countdown: settings.countdown || legacy.countdown,
      colors: settings.colors || legacy.colors,
      design: settings.design || legacy.design,
      typography: settings.typography || legacy.typography,
      display: settings.display,
      settings,
      customCss: remote.customCss || settings.customCss,
      customHtml: remote.customHtml || settings.customHtml,
      shop: remote.shop || window.Shopify?.shop,
    });

    const hasCampaigns =
      Array.isArray(remote.announcements) && remote.announcements.length > 0;
    if (hasCampaigns && settings.announcement?.enabled !== false) {
      merged.announcement = settings.announcement || {
        enabled: true,
        text: '',
        background: '#111111',
        textColor: '#ffffff',
      };
    } else if (settings.announcement) {
      merged.announcement = {
        enabled: Boolean(settings.announcement.enabled),
        text: settings.announcement.enabled ? settings.announcement.text || '' : '',
        background: settings.announcement.background || '#111111',
        textColor: settings.announcement.textColor || '#ffffff',
        icon: settings.announcement.icon || '',
        mode: settings.announcement.mode || 'static',
        messages: Array.isArray(settings.announcement.messages)
          ? settings.announcement.messages
          : [],
        carouselSeconds: Number(settings.announcement.carouselSeconds) || 4,
        marqueeSeconds: Number(settings.announcement.marqueeSeconds) || 18,
      };
    }

    if (settings.countdown || legacy.countdown) {
      const countdown = settings.countdown || legacy.countdown || {};
      merged.countdown = {
        enabled: Boolean(countdown.enabled),
        end: countdown.endAt || countdown.end || null,
        endAt: countdown.endAt || countdown.end || null,
        label: countdown.label || '',
        labelSize: Number(countdown.labelSize) || 11,
        valueSize: Number(countdown.valueSize) || 18,
        unitSize: Number(countdown.unitSize) || 10,
        background: countdown.background || '#ffffff',
        labelColor: countdown.labelColor || '#6b7280',
        valueColor: countdown.valueColor || '#111111',
        unitColor: countdown.unitColor || '#6b7280',
        separatorColor: countdown.separatorColor || '#9ca3af',
      };
    }

    if (settings.freeShipping) {
      merged.freeShipping = deepMerge(merged.freeShipping || {}, {
        enabled: settings.freeShipping.enabled,
        threshold: settings.freeShipping.thresholdCents,
        progressMessage: String(settings.freeShipping.progressMessage || '').replace(
          /\{\{remaining\}\}/g,
          '{{ remaining }}'
        ),
        successMessage: settings.freeShipping.successMessage,
        barColor: settings.freeShipping.barColor,
      });
    }

    if (settings.title || settings.checkout || settings.emptyState) {
      merged.ui = deepMerge(merged.ui || {}, {
        title: settings.title,
        position: settings.position,
        emptyMessage: settings.emptyState?.message,
        checkoutText: settings.checkout?.buttonText,
        continueShopping: settings.emptyState?.ctaText,
        itemCountOne: settings.display?.itemCountOne,
        itemCountOther: settings.display?.itemCountOther,
        subtotalLabel: settings.display?.subtotalLabel,
      });
    }

    // Multi-tier rewards: use lowest unfinished threshold for shipping bar if present
    if (Array.isArray(remote.rewards) && remote.rewards.length) {
      const sorted = remote.rewards
        .slice()
        .sort((a, b) => (a.thresholdCents || 0) - (b.thresholdCents || 0));
      const first = sorted[0];
      if (first) {
        merged.freeShipping = deepMerge(merged.freeShipping || {}, {
          enabled: true,
          threshold: first.thresholdCents || merged.freeShipping?.threshold,
          progressMessage:
            first.config?.progressMessage ||
            merged.freeShipping?.progressMessage ||
            'Spend {{ remaining }} more to unlock your reward',
          successMessage:
            first.config?.unlockedMessage ||
            merged.freeShipping?.successMessage ||
            'Reward unlocked!',
        });
        merged.rewardTiers = sorted;
      }
    }

    return merged;
  }

  if (!customElements.get('upcart-drawer')) {
    customElements.define('upcart-drawer', UpCartDrawer);
  }

  function boot() {
    const el = document.querySelector('upcart-drawer');
    if (el && typeof el.refresh === 'function') {
      // already upgraded
      return;
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
