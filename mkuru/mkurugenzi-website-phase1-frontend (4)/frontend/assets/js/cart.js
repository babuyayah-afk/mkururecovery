/* =============================================================
   MKURUGENZI — SHARED CART ENGINE
   ---------------------------------------------------------------
   Single source of truth for the cart, used by merch.html (adding
   items), cart.html (managing items) and the header badge on
   every page. Previously the store page wrote nothing to storage
   while the cart page read from a *different* key than the store
   page's counter checked — items added on the store never actually
   reached the cart. This file fixes that by giving every page the
   same API, backed by API.cart (see api.js).
   ============================================================= */
(function (global) {
    'use strict';

    function refreshCartBadge() {
        API.cart.count().then(count => {
            document.querySelectorAll('[data-cart-count]').forEach(el => {
                el.textContent = count;
                el.style.display = count > 0 ? 'flex' : 'none';
            });
        });
    }

    function addToCart({ productId, name, image, price, size, quantity }) {
        quantity = quantity || 1;
        return API.cart.addItem({ productId, name, image, price, size, quantity }).then(items => {
            refreshCartBadge();
            return items;
        });
    }

    // Run on every page load so the badge is correct immediately.
    document.addEventListener('DOMContentLoaded', refreshCartBadge);
    window.addEventListener('storage', e => {
        if (e.key === 'mkurugenzi_cart') refreshCartBadge();
    });

    global.CartUI = { addToCart, refreshCartBadge };
})(window);
