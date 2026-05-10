/* ============================================================
   FORMLAB — cart.js
   Fully working cart: add, remove, qty, promo, totals
   Uses event delegation so dynamically rendered HTML works.
   ============================================================ */

'use strict';

/* ── Public API exposed on window.Cart ─────────────────────── */
window.Cart = (() => {

  /* ---- Internal state ---- */
  let _items = [];          // [{ product, qty }]
  let _discount = 0;        // fraction e.g. 0.10 = 10%
  let _promoApplied = '';   // promo code string
  let _region = null;       // set by main app
  const FREE_SHIP_USD = 75; // threshold in USD

  /* ---- DOM refs (resolved once on mount) ---- */
  let dom = {};

  /* ---- Products reference (set by main app) ---- */
  let _products = [];

  /* ========================================================
     INIT — call once after DOM ready
     ======================================================== */
  function mount(products, region) {
    _products = products;
    _region   = region;

    dom = {
      overlay:    document.getElementById('cartOverlay'),
      sidebar:    document.getElementById('cartSidebar'),
      itemsWrap:  document.getElementById('cartItems'),
      footer:     document.getElementById('cartFooter'),
      badge:      document.getElementById('cartCount'),
      cartBtn:    document.getElementById('cartBtn'),
      total:      document.getElementById('cartLineTotal'),
      subtotal:   document.getElementById('cartLineSubtotal'),
      shipping:   document.getElementById('cartLineShipping'),
      savings:    document.getElementById('cartSavings'),
      noteEl:     document.getElementById('cartNote'),
      promoInput: document.getElementById('promoInput'),
      promoBtn:   document.getElementById('promoBtn'),
      checkoutBtn:document.getElementById('checkoutBtn'),
      titleCount: document.getElementById('cartTitleCount'),
    };

    /* Open / close */
    dom.overlay?.addEventListener('click', close);
    document.getElementById('cartCloseBtn')?.addEventListener('click', close);
    dom.cartBtn?.addEventListener('click', open);

    /* Promo */
    dom.promoBtn?.addEventListener('click', applyPromo);
    dom.promoInput?.addEventListener('keydown', e => { if (e.key === 'Enter') applyPromo(); });

    /* Checkout */
    dom.checkoutBtn?.addEventListener('click', () => {
      if (_items.length === 0) return;
      showToast('Redirecting to checkout…');
    });

    /* ---------- EVENT DELEGATION for cart items ----------
       All qty / remove clicks bubble up to the items wrapper.
       This means we never need to re-attach listeners after
       refreshCart() re-renders the list.                    */
    dom.itemsWrap?.addEventListener('click', e => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;
      const id     = Number(btn.dataset.id);
      if (action === 'qty-up')   changeQty(id, +1);
      if (action === 'qty-down') changeQty(id, -1);
      if (action === 'remove')   removeItem(id);
    });

    render();
  }

  /* ========================================================
     SET REGION — call when user switches currency
     ======================================================== */
  function setRegion(region) {
    _region = region;
    render();
  }

  /* ========================================================
     ADD TO CART
     ======================================================== */
  function add(productId) {
    const product = _products.find(p => p.id === productId);
    if (!product) { console.warn('[Cart] Unknown product id:', productId); return; }

    const existing = _items.find(i => i.product.id === productId);
    if (existing) {
      existing.qty += 1;
    } else {
      _items.push({ product, qty: 1 });
    }

    render();
    pulseCartBtn();
  }

  /* ========================================================
     REMOVE ITEM
     ======================================================== */
  function removeItem(productId) {
    _items = _items.filter(i => i.product.id !== productId);
    render();
  }

  /* ========================================================
     CHANGE QTY
     ======================================================== */
  function changeQty(productId, delta) {
    const item = _items.find(i => i.product.id === productId);
    if (!item) return;
    item.qty = Math.max(0, item.qty + delta);
    if (item.qty === 0) _items = _items.filter(i => i.product.id !== productId);
    render();
  }

  /* ========================================================
     PROMO CODE
     ======================================================== */
  const PROMOS = {
    'PRINT10':  0.10,
    'FORMLAB20':0.20,
    'MAKER15':  0.15,
    'FREE':     0.05,
  };

  function applyPromo() {
    const code = (dom.promoInput?.value || '').trim().toUpperCase();
    if (!code) return;
    if (_promoApplied === code) { showToast('Promo already applied'); return; }
    if (PROMOS[code]) {
      _discount      = PROMOS[code];
      _promoApplied  = code;
      dom.promoBtn?.classList.add('applied');
      if (dom.promoBtn) dom.promoBtn.textContent = 'APPLIED';
      showToast(`✓ ${Math.round(_discount*100)}% off applied!`);
      render();
    } else {
      showToast('Invalid promo code');
      dom.promoInput?.classList.add('shake');
      setTimeout(() => dom.promoInput?.classList.remove('shake'), 500);
    }
  }

  /* ========================================================
     OPEN / CLOSE
     ======================================================== */
  function open()  {
    dom.sidebar?.classList.add('open');
    dom.overlay?.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function close() {
    dom.sidebar?.classList.remove('open');
    dom.overlay?.classList.remove('open');
    document.body.style.overflow = '';
  }

  /* ========================================================
     PRICE HELPERS
     ======================================================== */
  function linePrice(item) {
    const base  = salePrice(item.product);
    return base * item.qty;
  }
  function salePrice(product) {
    return product.badge === 'sale' ? product.basePrice * 0.82 : product.basePrice;
  }
  function fmt(usd) {
    if (!_region) return '$' + usd.toFixed(2);
    const v   = usd * _region.rate;
    const sym = _region.currency;
    return _region.rate >= 100
      ? sym + Math.round(v).toLocaleString()
      : sym + v.toFixed(2);
  }

  /* ========================================================
     RENDER — idempotent, call after every state change
     ======================================================== */
  function render() {
    if (!dom.itemsWrap) return;

    const totalItems = _items.reduce((s, i) => s + i.qty, 0);
    const subtotalUSD = _items.reduce((s, i) => s + linePrice(i), 0);
    const discountUSD = subtotalUSD * _discount;
    const afterDiscount = subtotalUSD - discountUSD;
    const shippingUSD  = afterDiscount >= FREE_SHIP_USD ? 0 : 9.99;
    const totalUSD     = afterDiscount + shippingUSD;

    /* Badge */
    if (dom.badge) {
      dom.badge.textContent = totalItems;
      dom.badge.classList.toggle('show', totalItems > 0);
    }

    /* Title count */
    if (dom.titleCount) {
      dom.titleCount.textContent = totalItems > 0 ? `(${totalItems})` : '';
    }

    /* --- EMPTY STATE --- */
    if (_items.length === 0) {
      dom.itemsWrap.innerHTML = `
        <div class="cart-empty">
          <div class="cart-empty-icon">🧵</div>
          <h3 id="cartEmptyText">YOUR CART IS EMPTY</h3>
          <p id="cartEmptySub">Add some premium filament</p>
        </div>`;
      if (dom.footer) dom.footer.style.display = 'none';
      return;
    }

    /* --- ITEM LIST --- */
    const rows = _items.map(item => {
      const p     = item.product;
      const price = salePrice(p);
      const line  = price * item.qty;
      const oldPriceHTML = p.badge === 'sale'
        ? `<span style="text-decoration:line-through;color:var(--muted);font-size:10px;margin-right:4px;">${fmt(p.basePrice * item.qty)}</span>`
        : '';
      return `
        <div class="cart-item" data-id="${p.id}">
          <div class="cart-item-thumb">
            <div class="cart-thumb-spool" style="color:${p.color};"></div>
          </div>
          <div class="cart-item-body">
            <div class="cart-item-name">${p.name}</div>
            <div class="cart-item-meta">${p.cat} · ${p.dia}${p.badge ? ' · <span style="color:var(--neon2);text-transform:uppercase;">' + p.badge + '</span>' : ''}</div>
            <div class="cart-item-controls">
              <button class="qty-btn" data-action="qty-down" data-id="${p.id}" title="Decrease">−</button>
              <span class="qty-display">${item.qty}</span>
              <button class="qty-btn" data-action="qty-up" data-id="${p.id}" title="Increase">+</button>
              <span class="cart-item-price">${oldPriceHTML}${fmt(line)}</span>
              <button class="cart-item-remove" data-action="remove" data-id="${p.id}" title="Remove">×</button>
            </div>
          </div>
        </div>`;
    }).join('');

    dom.itemsWrap.innerHTML = rows;

    /* --- FOOTER --- */
    if (dom.footer) dom.footer.style.display = 'block';

    /* Subtotal */
    if (dom.subtotal) dom.subtotal.textContent = fmt(subtotalUSD);

    /* Savings */
    if (dom.savings) {
      if (_discount > 0) {
        dom.savings.textContent = `PROMO (${_promoApplied}): −${fmt(discountUSD)}`;
        dom.savings.classList.add('show');
      } else {
        dom.savings.classList.remove('show');
      }
    }

    /* Shipping */
    if (dom.shipping) {
      dom.shipping.textContent = shippingUSD === 0 ? 'FREE' : fmt(shippingUSD);
    }

    /* Total */
    if (dom.total) dom.total.textContent = fmt(totalUSD);

    /* Shipping note */
    if (dom.noteEl) {
      if (shippingUSD === 0) {
        dom.noteEl.textContent  = '✓ You qualify for free shipping!';
        dom.noteEl.className    = 'cart-note free-ship';
      } else {
        const remaining = FREE_SHIP_USD - afterDiscount;
        dom.noteEl.textContent = `Add ${fmt(remaining > 0 ? remaining : 0)} more for free shipping`;
        dom.noteEl.className   = 'cart-note';
      }
    }
  }

  /* ========================================================
     HELPERS
     ======================================================== */
  function pulseCartBtn() {
    if (!dom.cartBtn) return;
    dom.cartBtn.classList.remove('pulse');
    void dom.cartBtn.offsetWidth; // reflow to restart animation
    dom.cartBtn.classList.add('pulse');
    dom.cartBtn.addEventListener('animationend', () => dom.cartBtn.classList.remove('pulse'), { once: true });
  }

  function showToast(msg) {
    const el  = document.getElementById('toast');
    const txt = document.getElementById('toastMsg');
    if (!el || !txt) return;
    txt.textContent = msg;
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.classList.remove('show'), 2800);
  }

  /* ---- Public surface ---- */
  return { mount, add, removeItem, changeQty, open, close, setRegion, showToast };
})();