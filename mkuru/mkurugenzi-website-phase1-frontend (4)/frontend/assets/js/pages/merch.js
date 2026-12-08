/* =============================================================
   MERCH STORE PAGE SCRIPT (merch.html)
   Depends on: utils.js, storage.js, api.js, theme.js, nav.js, cart.js
   ---------------------------------------------------------------
   Fix vs. the original: "Add to Cart" now actually calls
   CartUI.addToCart() (API.cart.addItem), so items reach the same
   'mkurugenzi_cart' key the cart page and the header badge read.
   Previously stock was decremented but nothing was ever added to
   the cart the customer could check out.
   ============================================================= */
(function () {
    'use strict';

    let products = [];
    let currentCategory = 'all';
    let currentSort = 'featured';

    function getStockStatusHTML(product) {
        if (!product.inStock) return '<span class="stock-out">❌ Out of Stock</span>';
        if (product.stockCount <= 5) return `<span class="stock-low">⚠️ Only ${product.stockCount} left!</span>`;
        return '<span class="stock-in">✅ In Stock</span>';
    }

    function generateStars(rating) {
        let stars = '';
        for (let i = 0; i < Math.floor(rating); i++) stars += '<i class="fi fi-sr-star"></i>';
        for (let i = 0; i < 5 - Math.floor(rating); i++) stars += '<i class="fi fi-rr-star"></i>';
        return stars;
    }

    function renderProducts() {
        let filtered = products.filter(p => currentCategory === 'all' ? true : p.category === currentCategory);
        if (currentSort === 'price-low') filtered.sort((a, b) => a.price - b.price);
        else if (currentSort === 'price-high') filtered.sort((a, b) => b.price - a.price);

        const grid = document.getElementById('products-grid');
        if (filtered.length === 0) {
            grid.innerHTML = '<div style="text-align: center; padding: 4rem; color: var(--text-muted);">No products found in this category.</div>';
            return;
        }

        grid.innerHTML = filtered.map(product => `
<div class="product-card">
    <div class="product-badges">
        ${product.featured ? '<span class="badge-featured">🔥 Featured</span>' : ''}
        ${product.isNew ? '<span class="badge-new">✨ New</span>' : ''}
        ${!product.inStock ? '<span class="badge-soldout">❌ Sold Out</span>' : ''}
        ${product.inStock && product.stockCount <= 5 ? '<span class="badge-lowstock">⚠️ Only ' + product.stockCount + ' left</span>' : ''}
    </div>
    <img src="${product.image}" alt="${Utils.escapeHtml(product.name)}" class="product-image">
    <div class="product-info">
        <div class="product-title">${Utils.escapeHtml(product.name)}</div>
        <div class="product-rating-section"><div class="stars">${generateStars(product.rating)}</div><span>(${product.reviews})</span></div>
        <div class="product-price">${Utils.formatCurrency(product.price)}</div>
        <div class="product-description">${Utils.escapeHtml(product.description)}</div>
        <div class="size-selector-container">
            <label>Size:</label>
            <div class="size-selector" data-id="${product.id}">
                ${product.sizes.map(s => `<div class="size-option ${!s.inStock ? 'disabled' : ''}" data-size="${s.name}" data-stock="${s.stock}">${s.name}</div>`).join('')}
            </div>
        </div>
        <div class="stock-status">${getStockStatusHTML(product)}</div>
        <button class="btn-add" data-id="${product.id}" ${!product.inStock ? 'disabled' : ''}>
            ${product.inStock ? '<i class="fi fi-rr-shopping-cart-add"></i> Add to Cart' : 'Out of Stock'}
        </button>
    </div>
</div>`).join('');

        grid.querySelectorAll('.size-option:not(.disabled)').forEach(opt => {
            opt.addEventListener('click', function () {
                const container = this.closest('.size-selector');
                container.querySelectorAll('.size-option').forEach(s => s.classList.remove('selected'));
                this.classList.add('selected');
            });
        });

        grid.querySelectorAll('.btn-add:not([disabled])').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = parseInt(btn.dataset.id, 10);
                const product = products.find(p => p.id === id);
                const selected = document.querySelector(`.size-selector[data-id="${id}"] .size-option.selected`);
                if (product.sizes.length > 1 && !selected) { Utils.showToast('Please select a size first!'); return; }
                const sizeName = selected ? selected.dataset.size : product.sizes[0].name;
                addToCartFlow(product, sizeName, 1);
            });
        });
    }

    function addToCartFlow(product, sizeName, quantity) {
        API.products.decrementStock(product.id, sizeName, quantity).then(result => {
            if (!result.ok) {
                Utils.showToast(result.reason === 'insufficient-stock'
                    ? `Only ${result.available} left in size ${sizeName}!`
                    : 'Sorry, this item is unavailable.');
                return;
            }
            CartUI.addToCart({
                productId: product.id,
                name: product.name,
                image: product.image,
                price: product.price,
                size: sizeName,
                quantity
            });
            API.products.getAll().then(list => { products = list; renderProducts(); });
            Utils.showToast(`✓ Added ${quantity}x ${product.name} (${sizeName}) to cart!`);
        });
    }

    /* ---------------------------------------------------------------
       Watch While You Shop: a floating mini-player so fans can queue
       up an episode of their choosing without leaving the store.
       --------------------------------------------------------------- */
    function initWatchWhileShop() {
        const btn = document.getElementById('watchShopBtn');
        const panel = document.getElementById('watchShopPanel');
        const select = document.getElementById('watchShopSelect');
        const player = document.getElementById('watchShopPlayer');
        if (!btn || !panel || !select || !player) return;

        function renderPlaceholder() {
            player.innerHTML = `<div class="watch-shop-placeholder"><i class="fi fi-rr-play-circle"></i><span>Pick an episode above to start playing</span></div>`;
        }

        function playEpisode(videoId, title) {
            if (!videoId) { renderPlaceholder(); return; }
            player.innerHTML = `<iframe src="https://www.youtube.com/embed/${encodeURIComponent(videoId)}?autoplay=1" title="${Utils.escapeHtml(title || 'Episode')}" allow="autoplay; encrypted-media" allowfullscreen></iframe>`;
        }

        API.episodes.getAll().then(episodes => {
            select.innerHTML = '<option value="">Choose an episode&hellip;</option>' +
                episodes.map(e => `<option value="${Utils.escapeHtml(e.videoId)}" data-title="${Utils.escapeHtml(e.title)}">${Utils.escapeHtml(e.title)} (S${e.season} E${e.episode})</option>`).join('');
        });

        select.addEventListener('change', () => {
            const opt = select.options[select.selectedIndex];
            playEpisode(select.value, opt ? opt.dataset.title : '');
        });

        btn.addEventListener('click', () => panel.classList.toggle('open'));
        document.getElementById('watchShopClose')?.addEventListener('click', () => panel.classList.remove('open'));
    }

    document.addEventListener('DOMContentLoaded', initWatchWhileShop);

    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentCategory = btn.dataset.category;
            renderProducts();
        });
    });

    document.getElementById('sort-select')?.addEventListener('change', e => { currentSort = e.target.value; renderProducts(); });

    document.getElementById('newsletter-form')?.addEventListener('submit', e => {
        e.preventDefault();
        Utils.showToast('Thanks for subscribing!');
        e.target.reset();
    });

    API.products.getAll().then(list => { products = list; renderProducts(); });
})();
