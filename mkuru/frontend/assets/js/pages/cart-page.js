/* =============================================================
   CART PAGE SCRIPT (cart.html)
   Depends on: utils.js, storage.js, api.js, theme.js, nav.js, cart.js
   ---------------------------------------------------------------
   Coupon/shipping math below is demo logic for Phase 1. Once the
   backend exists, checkoutAction() should POST the cart to
   /api/orders and let the server (not the browser) validate
   coupons and compute the authoritative total — see
   /docs/BACKEND_INTEGRATION.md.
   ============================================================= */
(function () {
    'use strict';

    let cart = [];
    let appliedCoupon = null;
    let shippingCost = 0;

    const COUPONS = {
        MKURUGENZI10: { type: 'percentage', value: 10, name: '10% OFF', minSpend: 0 },
        YOUNG20: { type: 'percentage', value: 20, name: '20% OFF', minSpend: 2000 },
        FREESHIP: { type: 'freeshipping', value: 0, name: 'Free Shipping', minSpend: 0 }
    };

    function getSubtotal() {
        return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
    }

    function calculateDiscount(subtotal) {
        if (!appliedCoupon) return 0;
        const { type, value, minSpend } = appliedCoupon;
        if (minSpend && subtotal < minSpend) return 0;
        if (type === 'percentage') return subtotal * (value / 100);
        if (type === 'fixed') return Math.min(value, subtotal);
        return 0;
    }

    function getEffectiveShipping() {
        if (appliedCoupon && appliedCoupon.type === 'freeshipping') return 0;
        return shippingCost;
    }

    function getTotalAmount() {
        const subtotal = getSubtotal();
        return subtotal - calculateDiscount(subtotal) + getEffectiveShipping();
    }

    function updateAllUI() {
        renderCartItemsTable();
        updateOrderSummary();
        updateCalculatorSavingsDisplay();
        CartUI.refreshCartBadge();
    }

    function renderCartItemsTable() {
        const container = document.getElementById('cartItemsContainer');
        if (!container) return;

        if (cart.length === 0) {
            container.innerHTML = `
                <div class="empty-cart">
                    <i class="fi fi-rr-shopping-cart"></i>
                    <h3>Your cart is empty</h3>
                    <p>Looks like you haven't added any merch yet!</p>
                    <a href="merch.html" class="btn-shop"><i class="fi fi-rr-tshirt"></i> Explore Merchandise</a>
                </div>`;
            return;
        }

        let html = `<table class="cart-table"><thead><tr><th>Product</th><th>Price</th><th>Quantity</th><th>Total</th><th></th></tr></thead><tbody>`;
        cart.forEach((item, idx) => {
            const itemTotal = item.price * item.quantity;
            html += `
                <tr data-itemindex="${idx}">
                    <td>
                        <div class="product-cell">
                            <img class="product-img" src="${item.image || 'https://placehold.co/300x300/1a1a1a/f5b042?text=Merch'}" alt="${Utils.escapeHtml(item.name)}">
                            <div>
                                <div class="product-name">${Utils.escapeHtml(item.name)}</div>
                                <div class="product-size">Size: ${Utils.escapeHtml(item.size || 'OS')}</div>
                            </div>
                        </div>
                    </td>
                    <td>${Utils.formatCurrency(item.price)}</td>
                    <td>
                        <div class="quantity-control">
                            <button class="qty-btn" data-idx="${idx}" data-delta="-1">-</button>
                            <input type="number" class="qty-input" min="1" value="${item.quantity}" data-idx="${idx}">
                            <button class="qty-btn" data-idx="${idx}" data-delta="1">+</button>
                        </div>
                    </td>
                    <td>${Utils.formatCurrency(itemTotal)}</td>
                    <td><button class="remove-item" data-idx="${idx}" aria-label="Remove item"><i class="fi fi-rr-trash"></i></button></td>
                </tr>`;
        });
        html += `</tbody></table>`;
        container.innerHTML = html;

        container.querySelectorAll('.qty-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = parseInt(btn.dataset.idx, 10);
                const delta = parseInt(btn.dataset.delta, 10);
                const newQty = cart[idx].quantity + delta;
                if (newQty <= 0) { removeCartItem(idx); return; }
                API.cart.updateQuantity(idx, newQty).then(items => { cart = items; updateAllUI(); });
            });
        });

        container.querySelectorAll('.qty-input').forEach(input => {
            input.addEventListener('change', () => {
                const idx = parseInt(input.dataset.idx, 10);
                const newQty = parseInt(input.value, 10);
                if (!newQty || newQty <= 0) { removeCartItem(idx); return; }
                API.cart.updateQuantity(idx, newQty).then(items => { cart = items; updateAllUI(); });
            });
        });

        container.querySelectorAll('.remove-item').forEach(btn => {
            btn.addEventListener('click', () => removeCartItem(parseInt(btn.dataset.idx, 10)));
        });
    }

    function removeCartItem(index) {
        API.cart.removeItem(index).then(items => {
            cart = items;
            if (cart.length === 0) {
                appliedCoupon = null;
                shippingCost = 0;
                const regionSelect = document.getElementById('shippingRegion');
                if (regionSelect) regionSelect.value = '0';
                const couponInput = document.getElementById('couponCode');
                if (couponInput) couponInput.value = '';
            }
            updateAllUI();
        });
    }

    function updateOrderSummary() {
        const subtotal = getSubtotal();
        const discount = calculateDiscount(subtotal);
        const shipping = getEffectiveShipping();
        const total = subtotal - discount + shipping;

        document.getElementById('summarySubtotal').textContent = Utils.formatCurrency(subtotal);
        document.getElementById('summaryDiscount').textContent = `- ${Utils.formatCurrency(discount)}`;
        document.getElementById('summaryShipping').textContent = Utils.formatCurrency(shipping);
        document.getElementById('summaryTotalAmount').textContent = `Total: ${Utils.formatCurrency(total)}`;

        const checkoutBtn = document.getElementById('proceedCheckoutBtn');
        if (checkoutBtn) checkoutBtn.disabled = cart.length === 0;
    }

    function updateCalculatorSavingsDisplay() {
        document.getElementById('savingsAmount').textContent = Utils.formatCurrency(calculateDiscount(getSubtotal()));
    }

    function applyCouponFromInput() {
        const couponInput = document.getElementById('couponCode');
        const code = couponInput.value.trim().toUpperCase();
        const subtotal = getSubtotal();

        if (code === '') {
            appliedCoupon = null;
        } else if (COUPONS[code]) {
            const coupon = COUPONS[code];
            if (coupon.minSpend && subtotal < coupon.minSpend) {
                Utils.showToast(`Minimum spend of ${Utils.formatCurrency(coupon.minSpend)} required for this coupon.`);
                appliedCoupon = null;
            } else {
                appliedCoupon = { ...coupon, code };
                Utils.showToast(`Coupon "${code}" applied — ${coupon.name}!`);
            }
        } else {
            Utils.showToast('Invalid coupon code. Try MKURUGENZI10, YOUNG20, or FREESHIP.');
            appliedCoupon = null;
        }

        updateOrderSummary();
        updateCalculatorSavingsDisplay();
    }

    function handleShippingChange() {
        const select = document.getElementById('shippingRegion');
        shippingCost = parseInt(select.value, 10) || 0;
        updateOrderSummary();
        updateCalculatorSavingsDisplay();
    }

    function checkoutAction() {
        if (cart.length === 0) {
            Utils.showToast('Your cart is empty! Add some merch first.');
            return;
        }
        // Phase 1 demo only — Phase 2 should POST to /api/orders instead,
        // including the order notes field, and let the server issue the
        // real order number.
        const orderNumber = `MK-${Math.floor(10000 + Math.random() * 89999)}`;
        document.getElementById('checkoutOrderNumber').textContent = `Order #${orderNumber}`;
        document.getElementById('checkoutModalTotal').textContent = `Total Paid: ${Utils.formatCurrency(getTotalAmount())}`;
        document.getElementById('checkoutModal')?.classList.add('active');

        API.cart.clear().then(items => {
            cart = items;
            appliedCoupon = null;
            shippingCost = 0;
            const regionSelect = document.getElementById('shippingRegion');
            if (regionSelect) regionSelect.value = '0';
            const couponInput = document.getElementById('couponCode');
            if (couponInput) couponInput.value = '';
            const notesInput = document.getElementById('orderNotes');
            if (notesInput) notesInput.value = '';
            updateAllUI();
            renderUpsell();
        });
    }

    function clearCart() {
        if (cart.length === 0) return;
        if (!confirm('Remove all items from your cart?')) return;
        API.cart.clear().then(items => {
            cart = items;
            appliedCoupon = null;
            shippingCost = 0;
            const regionSelect = document.getElementById('shippingRegion');
            if (regionSelect) regionSelect.value = '0';
            const couponInput = document.getElementById('couponCode');
            if (couponInput) couponInput.value = '';
            updateAllUI();
            renderUpsell();
            Utils.showToast('Cart cleared.');
        });
    }

    function renderUpsell() {
        const section = document.getElementById('upsellSection');
        const grid = document.getElementById('upsellGrid');
        if (!section || !grid) return;

        API.products.getAll().then(products => {
            const cartIds = new Set(cart.map(item => item.productId ?? item.id));
            const suggestions = products.filter(p => !cartIds.has(p.id)).slice(0, 4);

            if (!suggestions.length) { section.style.display = 'none'; return; }
            section.style.display = 'block';

            grid.innerHTML = suggestions.map(p => `
                <div class="upsell-card">
                    <img src="${p.image || 'https://placehold.co/300x300/1a1a1a/f5b042?text=Merch'}" alt="${Utils.escapeHtml(p.name)}">
                    <div class="upsell-card-body">
                        <h4>${Utils.escapeHtml(p.name)}</h4>
                        <span class="upsell-price">${Utils.formatCurrency(p.price)}</span>
                        <button class="upsell-add-btn" data-id="${p.id}"><i class="fi fi-rr-shopping-cart-add"></i> Add to Cart</button>
                    </div>
                </div>
            `).join('');

            grid.querySelectorAll('.upsell-add-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    const product = suggestions.find(p => String(p.id) === btn.dataset.id);
                    if (!product) return;
                    API.cart.addItem({ productId: product.id, name: product.name, price: product.price, image: product.image, size: 'OS', quantity: 1 }).then(items => {
                        cart = items;
                        updateAllUI();
                        renderUpsell();
                        Utils.showToast(`${product.name} added to cart!`);
                    });
                });
            });
        });
    }

    document.addEventListener('DOMContentLoaded', () => {
        API.cart.getItems().then(items => {
            cart = items;
            document.getElementById('applyCouponBtn')?.addEventListener('click', applyCouponFromInput);
            document.getElementById('shippingRegion')?.addEventListener('change', handleShippingChange);
            document.getElementById('proceedCheckoutBtn')?.addEventListener('click', checkoutAction);
            document.getElementById('clearCartBtn')?.addEventListener('click', clearCart);
            document.getElementById('closeCheckoutModal')?.addEventListener('click', () => {
                document.getElementById('checkoutModal')?.classList.remove('active');
            });
            document.getElementById('checkoutModal')?.addEventListener('click', e => {
                if (e.target.id === 'checkoutModal') e.target.classList.remove('active');
            });
            updateAllUI();
            renderUpsell();
        });
    });
})();
