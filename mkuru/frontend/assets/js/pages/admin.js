/* =============================================================
   ADMIN DASHBOARD SCRIPT (admin/index.html)
   Depends on: utils.js, storage.js, api.js, theme.js, admin-auth.js
   ---------------------------------------------------------------
   All reads/writes go through API.episodes / API.products /
   API.settings (api.js) instead of touching localStorage directly,
   so swapping api.js's internals for real HTTP calls in Phase 2
   is the only change needed to make this dashboard backend-driven.
   ============================================================= */
(function () {
    'use strict';

    let episodes = [];
    let products = [];
    let editEpisodeId = null;
    let editProductId = null;
    let deleteId = null;
    let deleteType = null;
    let seriesChart, topChart;

    function getSeriesName(s) {
        return ({ diastories: 'Mkurugenzi Diastories', 'young-stupid': 'Young & Stupid', headline: 'Headline Hitters' })[s] || s;
    }

    /* ---------------------------- Analytics ---------------------------- */
    function updateAnalytics() {
        document.getElementById('analytics-total-episodes').textContent = episodes.length;
        const totalViews = episodes.reduce((s, e) => s + (e.views || 0), 0);
        document.getElementById('analytics-total-views').textContent = Utils.formatViews(totalViews);
        const avgViews = episodes.length ? Math.floor(totalViews / episodes.length) : 0;
        document.getElementById('analytics-avg-views').textContent = Utils.formatViews(avgViews);

        const topEpisode = [...episodes].sort((a, b) => (b.views || 0) - (a.views || 0))[0];
        document.getElementById('analytics-top-episode').textContent = topEpisode ? topEpisode.title.substring(0, 30) : '-';

        const diastoriesViews = episodes.filter(e => e.series === 'diastories').reduce((s, e) => s + (e.views || 0), 0);
        const youngViews = episodes.filter(e => e.series === 'young-stupid').reduce((s, e) => s + (e.views || 0), 0);
        const headlineViews = episodes.filter(e => e.series === 'headline').reduce((s, e) => s + (e.views || 0), 0);
        document.getElementById('analytics-diastories-views').textContent = Utils.formatViews(diastoriesViews);
        document.getElementById('analytics-young-views').textContent = Utils.formatViews(youngViews);
        document.getElementById('analytics-headline-views').textContent = Utils.formatViews(headlineViews);

        document.getElementById('analytics-total-products').textContent = products.length;
        const totalValue = products.reduce((s, p) => s + (p.price || 0), 0);
        document.getElementById('analytics-inventory-value').textContent = Utils.formatCurrency(totalValue);
        const topProduct = [...products].sort((a, b) => (b.reviews || 0) - (a.reviews || 0))[0];
        document.getElementById('analytics-top-product').textContent = topProduct ? topProduct.name.substring(0, 30) : '-';
        const lowStock = products.filter(p => (p.sizes || []).reduce((s, sz) => s + (sz.stock || 0), 0) < 10 && p.inStock === true).length;
        document.getElementById('analytics-low-stock').textContent = lowStock;

        const avgRating = products.length ? (products.reduce((s, p) => s + (p.rating || 0), 0) / products.length).toFixed(1) : 0;
        document.getElementById('analytics-avg-rating').textContent = avgRating;
        document.getElementById('analytics-total-reviews').textContent = products.reduce((s, p) => s + (p.reviews || 0), 0);

        const uniqueSeasons = [...new Set(episodes.map(e => `${e.series}-${e.season}`))].length;
        document.getElementById('analytics-total-seasons').textContent = uniqueSeasons;
        const totalMinutes = episodes.reduce((s, e) => {
            if (!e.duration) return s;
            const parts = e.duration.split(':');
            return s + (parseInt(parts[0], 10) || 0) + (parseInt(parts[1], 10) || 0) / 60;
        }, 0);
        document.getElementById('analytics-content-hours').textContent = Math.floor(totalMinutes / 60);

        document.getElementById('dash-episodes').textContent = episodes.length;
        document.getElementById('dash-products').textContent = products.length;
        document.getElementById('dash-views').textContent = Utils.formatViews(totalViews);
        document.getElementById('dash-value').textContent = Utils.formatCurrency(totalValue);

        updateSeriesChart([diastoriesViews, youngViews, headlineViews]);
        updateTopEpisodesChart();
        updateTopEpisodesList();
    }

    function updateSeriesChart(data) {
        const canvas = document.getElementById('seriesViewsChart');
        if (!canvas || typeof Chart === 'undefined') return;
        if (seriesChart) seriesChart.destroy();
        seriesChart = new Chart(canvas.getContext('2d'), {
            type: 'doughnut',
            data: { labels: ['Mkurugenzi Diastories', 'Young & Stupid', 'Headline Hitters'], datasets: [{ data, backgroundColor: ['#f5b042', '#e09d2e', '#ffcd7e'], borderWidth: 0 }] },
            options: { responsive: true, plugins: { legend: { position: 'bottom', labels: { color: '#fff' } } } }
        });
    }

    function updateTopEpisodesChart() {
        const canvas = document.getElementById('topEpisodesChart');
        if (!canvas || typeof Chart === 'undefined') return;
        const top5 = [...episodes].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 5);
        if (topChart) topChart.destroy();
        topChart = new Chart(canvas.getContext('2d'), {
            type: 'bar',
            data: { labels: top5.map(e => e.title.substring(0, 20)), datasets: [{ label: 'Views', data: top5.map(e => e.views || 0), backgroundColor: '#f5b042', borderRadius: 8 }] },
            options: { responsive: true, plugins: { legend: { labels: { color: '#fff' } } }, scales: { y: { ticks: { color: '#fff' } }, x: { ticks: { color: '#fff' } } } }
        });
    }

    function updateTopEpisodesList() {
        const top5 = [...episodes].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 5);
        const container = document.getElementById('top-episodes-list');
        container.innerHTML = top5.length
            ? top5.map((e, i) => `<div class="performer-item"><span class="rank">${i + 1}</span><span class="performer-name">${Utils.escapeHtml(e.title)}</span><span class="performer-value">${Utils.formatViews(e.views)} views</span></div>`).join('')
            : '<p style="color: var(--text-muted);">No episodes yet</p>';
    }

    /* ---------------------------- Tables ---------------------------- */
    function renderEpisodesTable() {
        const tbody = document.getElementById('episodes-tbody');
        const search = (document.getElementById('search-episodes')?.value || '').toLowerCase();
        const filtered = episodes.filter(e => e.title.toLowerCase().includes(search));
        tbody.innerHTML = filtered.map(e => `
            <tr><td><img src="${e.thumbnail || 'https://placehold.co/50x50/1a1a1a/f5b042'}" class="episode-thumb"></td>
            <td><strong>${Utils.escapeHtml(e.title)}</strong><br><small>ID: ${e.id}</small></td>
            <td>${getSeriesName(e.series)}</td><td>S${e.season} E${e.episode}</td>
            <td>${Utils.formatViews(e.views)}</td>
            <td><button class="action-btn edit-btn" data-edit-episode="${e.id}"><i class="fi fi-rr-edit"></i></button><button class="action-btn delete-btn" data-delete-episode="${e.id}" data-name="${Utils.escapeHtml(e.title)}"><i class="fi fi-rr-trash"></i></button></td>
            </tr>`).join('') || '<tr><td colspan="6" style="text-align:center;">No episodes</td></tr>';

        tbody.querySelectorAll('[data-edit-episode]').forEach(btn => btn.addEventListener('click', () => editEpisode(parseInt(btn.dataset.editEpisode, 10))));
        tbody.querySelectorAll('[data-delete-episode]').forEach(btn => btn.addEventListener('click', () => confirmDelete('episode', parseInt(btn.dataset.deleteEpisode, 10), btn.dataset.name)));
    }

    function renderProductsTable() {
        const tbody = document.getElementById('products-tbody');
        const search = (document.getElementById('search-products')?.value || '').toLowerCase();
        const filtered = products.filter(p => p.name.toLowerCase().includes(search));
        tbody.innerHTML = filtered.map(p => `
            <tr>
                <td><img src="${p.image || 'https://placehold.co/50x50/1a1a1a/f5b042'}" class="product-img"></td>
                <td><strong>${Utils.escapeHtml(p.name)}</strong><br><small>ID: ${p.id}</small></td>
                <td>${Utils.formatCurrency(p.price)}</td><td>${p.category}</td>
                <td>${(p.sizes || []).map(s => s.name).join(', ') || 'M, L'}</td>
                <td><span class="${p.inStock === true ? 'stock-in' : 'stock-out'}">${p.inStock === true ? 'In Stock' : 'Out'}</span></td>
                <td><button class="action-btn edit-btn" data-edit-product="${p.id}"><i class="fi fi-rr-edit"></i></button><button class="action-btn delete-btn" data-delete-product="${p.id}" data-name="${Utils.escapeHtml(p.name)}"><i class="fi fi-rr-trash"></i></button></td>
            </tr>`).join('') || '<tr><td colspan="7" style="text-align:center;">No products</td></tr>';

        tbody.querySelectorAll('[data-edit-product]').forEach(btn => btn.addEventListener('click', () => editProduct(parseInt(btn.dataset.editProduct, 10))));
        tbody.querySelectorAll('[data-delete-product]').forEach(btn => btn.addEventListener('click', () => confirmDelete('product', parseInt(btn.dataset.deleteProduct, 10), btn.dataset.name)));
    }

    /* ---------------------------- Episode CRUD ---------------------------- */
    function editEpisode(id) {
        const ep = episodes.find(e => e.id === id);
        if (!ep) return;
        document.getElementById('ep-video-id').value = ep.videoId;
        document.getElementById('ep-title').value = ep.title;
        document.getElementById('ep-description').value = ep.description || '';
        document.getElementById('ep-series').value = ep.series;
        document.getElementById('ep-season').value = ep.season;
        document.getElementById('ep-num').value = ep.episode;
        document.getElementById('ep-duration').value = ep.duration || '';
        document.getElementById('ep-views').value = ep.views || 0;
        if (ep.publishedAt) document.getElementById('ep-date').value = new Date(ep.publishedAt).toISOString().split('T')[0];
        editEpisodeId = id;
        document.querySelector('#episode-form button[type="submit"]').textContent = 'Update Episode';
        Utils.showToast(`Editing: ${ep.title}`);
    }

    function editProduct(id) {
        const p = products.find(p => p.id === id);
        if (!p) return;
        document.getElementById('prod-name').value = p.name;
        document.getElementById('prod-price').value = p.price;
        document.getElementById('prod-category').value = p.category;
        document.getElementById('prod-image').value = p.image || '';
        document.getElementById('prod-description').value = p.description || '';
        document.getElementById('prod-rating').value = p.rating || 4.5;
        document.getElementById('prod-reviews').value = p.reviews || 0;
        document.getElementById('prod-stock').value = p.inStock === true ? 'true' : 'false';
        document.getElementById('prod-featured').value = p.featured === true ? 'true' : 'false';
        const sizes = p.sizes || [];
        document.querySelectorAll('.size-checkbox input').forEach(cb => { cb.checked = sizes.some(s => s.name === cb.value); });
        editProductId = id;
        document.querySelector('#product-form button[type="submit"]').textContent = 'Update Product';
        Utils.showToast(`Editing: ${p.name}`);
    }

    document.getElementById('episode-form').addEventListener('submit', e => {
        e.preventDefault();
        const data = {
            videoId: document.getElementById('ep-video-id').value,
            title: document.getElementById('ep-title').value,
            description: document.getElementById('ep-description').value,
            series: document.getElementById('ep-series').value,
            season: parseInt(document.getElementById('ep-season').value, 10),
            episode: parseInt(document.getElementById('ep-num').value, 10),
            duration: document.getElementById('ep-duration').value,
            views: parseInt(document.getElementById('ep-views').value, 10) || 0,
            publishedAt: document.getElementById('ep-date').value ? new Date(document.getElementById('ep-date').value).toISOString() : new Date().toISOString()
        };
        const action = editEpisodeId
            ? API.episodes.update(editEpisodeId, data).then(() => { editEpisodeId = null; document.querySelector('#episode-form button[type="submit"]').textContent = 'Add Episode'; Utils.showToast('Episode updated!'); })
            : API.episodes.create(data).then(() => Utils.showToast('Episode added!'));
        action.then(() => API.episodes.getAll()).then(list => { episodes = list; renderEpisodesTable(); updateAnalytics(); });
        e.target.reset();
    });

    document.getElementById('product-form').addEventListener('submit', e => {
        e.preventDefault();
        const sizes = [];
        document.querySelectorAll('.size-checkbox input:checked').forEach(cb => sizes.push({ name: cb.value, stock: 10, inStock: true }));
        if (sizes.length === 0) sizes.push({ name: 'M', stock: 10, inStock: true });
        const data = {
            name: document.getElementById('prod-name').value,
            price: parseInt(document.getElementById('prod-price').value, 10),
            category: document.getElementById('prod-category').value,
            image: document.getElementById('prod-image').value || 'https://placehold.co/400x400/1a1a1a/f5b042?text=Product',
            description: document.getElementById('prod-description').value,
            rating: parseFloat(document.getElementById('prod-rating').value),
            reviews: parseInt(document.getElementById('prod-reviews').value, 10),
            sizes,
            stockCount: sizes.reduce((s, sz) => s + sz.stock, 0),
            inStock: document.getElementById('prod-stock').value === 'true',
            featured: document.getElementById('prod-featured').value === 'true'
        };
        const action = editProductId
            ? API.products.update(editProductId, data).then(() => { editProductId = null; document.querySelector('#product-form button[type="submit"]').textContent = 'Add Product'; Utils.showToast('Product updated!'); })
            : API.products.create(data).then(() => Utils.showToast('Product added!'));
        action.then(() => API.products.getAll()).then(list => { products = list; renderProductsTable(); updateAnalytics(); });
        e.target.reset();
    });

    document.getElementById('search-episodes')?.addEventListener('input', renderEpisodesTable);
    document.getElementById('search-products')?.addEventListener('input', renderProductsTable);

    document.querySelectorAll('.tab-btn').forEach(btn => btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(`${btn.dataset.tab}-tab`).classList.add('active');
    }));

    function confirmDelete(type, id, name) {
        deleteType = type; deleteId = id;
        document.getElementById('delete-message').textContent = `Delete "${name}"?`;
        document.getElementById('delete-modal').classList.add('active');
    }
    document.getElementById('cancel-delete')?.addEventListener('click', () => document.getElementById('delete-modal').classList.remove('active'));
    document.getElementById('confirm-delete')?.addEventListener('click', () => {
        const action = deleteType === 'episode' ? API.episodes.remove(deleteId) : API.products.remove(deleteId);
        action.then(() => Promise.all([API.episodes.getAll(), API.products.getAll()])).then(([e, p]) => {
            episodes = e; products = p;
            renderEpisodesTable(); renderProductsTable(); updateAnalytics();
            Utils.showToast(`${deleteType === 'episode' ? 'Episode' : 'Product'} deleted!`);
        });
        document.getElementById('delete-modal').classList.remove('active');
    });

    /* ---------------------------- Data management ---------------------------- */
    window.exportAllData = function () {
        const all = { episodes, products, exportedAt: new Date().toISOString() };
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([JSON.stringify(all, null, 2)], { type: 'application/json' }));
        a.download = `mkurugenzi_backup_${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        Utils.showToast('Data exported!');
    };

    window.importData = function () {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'application/json';
        input.onchange = e => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = ev => {
                try {
                    const data = JSON.parse(ev.target.result);
                    const writes = [];
                    if (data.episodes) writes.push(Storage_.set(Storage_.KEYS.EPISODES, data.episodes));
                    if (data.products) writes.push(Storage_.set(Storage_.KEYS.PRODUCTS, data.products));
                    Promise.all([API.episodes.getAll(), API.products.getAll()]).then(([e, p]) => {
                        episodes = e; products = p;
                        renderEpisodesTable(); renderProductsTable(); updateAnalytics();
                        Utils.showToast('Imported!');
                    });
                } catch (err) {
                    Utils.showToast('Import failed — invalid JSON file.');
                }
            };
            reader.readAsText(file);
        };
        input.click();
    };

    window.confirmResetAll = function () {
        if (!confirm('⚠️ Reset all data to defaults? This cannot be undone!')) return;
        Storage_.remove(Storage_.KEYS.EPISODES);
        Storage_.remove(Storage_.KEYS.PRODUCTS);
        Promise.all([API.episodes.getAll(), API.products.getAll()]).then(([e, p]) => {
            episodes = e; products = p;
            renderEpisodesTable(); renderProductsTable(); updateAnalytics();
            Utils.showToast('Reset complete!');
        });
    };

    /* ---------------------------- Media library (Phase 1: URL-based) ---------------------------- */
    function renderMediaLibrary() {
        const grid = document.getElementById('media-grid');
        if (!grid) return;
        const images = [];
        episodes.forEach(e => e.thumbnail && images.push({ url: e.thumbnail, label: e.title }));
        products.forEach(p => p.image && images.push({ url: p.image, label: p.name }));
        grid.innerHTML = images.length
            ? images.map(img => `
                <div class="media-item">
                    <img src="${img.url}" alt="${Utils.escapeHtml(img.label)}" loading="lazy">
                    <div class="media-item-info">
                        <span>${Utils.escapeHtml(img.label.slice(0, 18))}</span>
                        <button class="media-copy-btn" data-copy-url="${img.url}" title="Copy URL"><i class="fi fi-rr-copy"></i></button>
                    </div>
                </div>`).join('')
            : '<p style="color: var(--text-muted);">No images yet — add an episode or product to see its image here.</p>';

        grid.querySelectorAll('[data-copy-url]').forEach(btn => {
            btn.addEventListener('click', () => {
                navigator.clipboard?.writeText(btn.dataset.copyUrl).then(() => Utils.showToast('Image URL copied!'));
            });
        });
    }

    document.getElementById('add-media-url-btn')?.addEventListener('click', () => {
        const input = document.getElementById('add-media-url-input');
        const url = input.value.trim();
        if (!url) return;
        navigator.clipboard?.writeText(url);
        Utils.showToast('URL noted — paste it into an Episode or Product image field.');
        input.value = '';
    });

    /* ---------------------------- Settings (site + global theme) ---------------------------- */
    function renderSettingsTab() {
        API.settings.get().then(settings => {
            document.getElementById('set-site-name').value = settings.siteName || '';
            document.getElementById('set-tagline').value = settings.tagline || '';
            document.getElementById('set-contact-email').value = settings.contactEmail || '';
            document.getElementById('set-contact-phone').value = settings.contactPhone || '';
            renderThemeSwatches(settings.defaultTheme || 'dark');
        });
    }

    function renderThemeSwatches(activeTheme) {
        const row = document.getElementById('theme-swatch-row');
        if (!row || !window.themeManager) return;
        const themes = window.themeManager.themes;
        row.innerHTML = Object.keys(themes).map(key => `<div class="theme-swatch preview-${key} ${key === activeTheme ? 'active' : ''}" data-theme-swatch="${key}" title="${themes[key].name}"></div>`).join('');
        row.querySelectorAll('[data-theme-swatch]').forEach(sw => {
            sw.addEventListener('click', () => {
                row.querySelectorAll('.theme-swatch').forEach(s => s.classList.remove('active'));
                sw.classList.add('active');
                window.themeManager.applyTheme(sw.dataset.themeSwatch);
            });
        });
    }

    document.getElementById('site-settings-form')?.addEventListener('submit', e => {
        e.preventDefault();
        const activeSwatch = document.querySelector('.theme-swatch.active');
        API.settings.update({
            siteName: document.getElementById('set-site-name').value,
            tagline: document.getElementById('set-tagline').value,
            contactEmail: document.getElementById('set-contact-email').value,
            contactPhone: document.getElementById('set-contact-phone').value,
            defaultTheme: activeSwatch ? activeSwatch.dataset.themeSwatch : 'dark'
        }).then(() => Utils.showToast('Settings saved!'));
    });

    document.getElementById('admin-logout-btn')?.addEventListener('click', () => window.AdminAuth?.logout());

    /* ---------------------------- Init ---------------------------- */
    Promise.all([API.episodes.getAll(), API.products.getAll()]).then(([e, p]) => {
        episodes = e; products = p;
        renderEpisodesTable();
        renderProductsTable();
        updateAnalytics();
        renderMediaLibrary();
        renderSettingsTab();
    });
})();
