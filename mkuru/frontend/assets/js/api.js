/* =============================================================
   MKURUGENZI — DATA LAYER (API)
   ---------------------------------------------------------------
   Every page talks to data through this file only — never through
   localStorage or fetch() directly. That's the seam Phase 2 uses
   to plug in a real backend:

     Today:  API.episodes.getAll() reads /data/episodes.json once,
             then reads/writes localStorage.
     Later:  API.episodes.getAll() becomes
             fetch('/api/episodes').then(r => r.json())

   Every method already returns a Promise, so callers never change
   when the implementation switches from local storage to HTTP.
   See /docs/BACKEND_INTEGRATION.md for the REST contract this
   file is designed to be swapped onto.
   ============================================================= */
(function (global) {
    'use strict';

    const S = global.Storage_;

    function seedFromJson(key, filename, transform) {
        const existing = S.get(key, null);
        if (existing && Array.isArray(existing) && existing.length) {
            return Promise.resolve(existing);
        }
        return fetch(resolveDataPath(filename))
            .then(r => { if (!r.ok) throw new Error(`Failed to load ${filename}`); return r.json(); })
            .then(json => {
                const list = transform ? transform(json) : json;
                S.set(key, list);
                return list;
            })
            .catch(err => {
                console.warn(`[API] Seed load failed for ${filename}:`, err);
                S.set(key, []);
                return [];
            });
    }

    function resolveDataPath(filename) {
        // Admin pages live one folder deeper (/admin/), so they need
        // a "../data/" prefix. Detected via a body data attribute so
        // this file doesn't need to know which page included it.
        const prefix = document.body && document.body.dataset.dataPrefix
            ? document.body.dataset.dataPrefix
            : 'data/';
        return prefix + filename;
    }

    function nextId(list) {
        return list.length ? Math.max(...list.map(i => Number(i.id) || 0)) + 1 : 1;
    }

    /* ---------------------------- Episodes ---------------------------- */
    const episodes = {
        getAll() {
            return seedFromJson(S.KEYS.EPISODES, 'episodes.json', json => json.episodes || json);
        },
        create(data) {
            return episodes.getAll().then(list => {
                data.id = nextId(list);
                if (data.videoId) data.thumbnail = `https://img.youtube.com/vi/${data.videoId}/maxresdefault.jpg`;
                list.unshift(data);
                S.set(S.KEYS.EPISODES, list);
                return data;
            });
        },
        update(id, data) {
            return episodes.getAll().then(list => {
                const idx = list.findIndex(e => e.id === id);
                if (idx !== -1) { list[idx] = { ...list[idx], ...data }; S.set(S.KEYS.EPISODES, list); }
                return list[idx];
            });
        },
        remove(id) {
            return episodes.getAll().then(list => {
                const next = list.filter(e => e.id !== id);
                S.set(S.KEYS.EPISODES, next);
                return next;
            });
        }
    };

    /* ---------------------------- Products (merch) --------------------- */
    const products = {
        getAll() {
            return seedFromJson(S.KEYS.PRODUCTS, 'merch.json', json => json.products || json);
        },
        create(data) {
            return products.getAll().then(list => {
                data.id = nextId(list);
                list.unshift(data);
                S.set(S.KEYS.PRODUCTS, list);
                return data;
            });
        },
        update(id, data) {
            return products.getAll().then(list => {
                const idx = list.findIndex(p => p.id === id);
                if (idx !== -1) { list[idx] = { ...list[idx], ...data }; S.set(S.KEYS.PRODUCTS, list); }
                return list[idx];
            });
        },
        remove(id) {
            return products.getAll().then(list => {
                const next = list.filter(p => p.id !== id);
                S.set(S.KEYS.PRODUCTS, next);
                return next;
            });
        },
        decrementStock(productId, sizeName, quantity) {
            return products.getAll().then(list => {
                const product = list.find(p => p.id === productId);
                if (!product) return { ok: false, reason: 'not-found' };
                const size = (product.sizes || []).find(s => s.name === sizeName) || product.sizes[0];
                if (!size || size.stock < quantity) return { ok: false, reason: 'insufficient-stock', available: size ? size.stock : 0 };
                size.stock -= quantity;
                product.stockCount = (product.sizes || []).reduce((sum, s) => sum + (s.stock || 0), 0);
                product.inStock = product.stockCount > 0;
                S.set(S.KEYS.PRODUCTS, list);
                return { ok: true, product };
            });
        }
    };

    /* ---------------------------- Testimonials -------------------------- */
    const testimonials = {
        getAll() {
            return fetch(resolveDataPath('testimonials.json'))
                .then(r => r.json())
                .then(json => json.testimonials || json)
                .catch(() => []);
        }
    };

    /* ---------------------------- Cart ----------------------------------- */
    const cart = {
        getItems() {
            return Promise.resolve(S.get(S.KEYS.CART, []));
        },
        addItem(item) {
            // item: { productId, name, image, price, size, quantity }
            return cart.getItems().then(items => {
                const existing = items.find(i => i.productId === item.productId && i.size === item.size);
                if (existing) existing.quantity += item.quantity;
                else items.push(item);
                S.set(S.KEYS.CART, items);
                return items;
            });
        },
        updateQuantity(index, quantity) {
            return cart.getItems().then(items => {
                if (items[index]) items[index].quantity = Math.max(1, quantity);
                S.set(S.KEYS.CART, items);
                return items;
            });
        },
        removeItem(index) {
            return cart.getItems().then(items => {
                items.splice(index, 1);
                S.set(S.KEYS.CART, items);
                return items;
            });
        },
        clear() {
            S.set(S.KEYS.CART, []);
            return Promise.resolve([]);
        },
        count() {
            return cart.getItems().then(items => items.reduce((sum, i) => sum + (i.quantity || 0), 0));
        }
    };

    /* ---------------------------- Reviews / feedback ---------------------- */
    const reviews = {
        getAll() {
            return Promise.resolve(S.get(S.KEYS.REVIEWS, []));
        },
        create(data) {
            return reviews.getAll().then(list => {
                const entry = {
                    id: nextId(list),
                    name: data.name,
                    rating: Math.max(1, Math.min(5, Number(data.rating) || 5)),
                    message: data.message,
                    category: data.category || 'general',
                    createdAt: new Date().toISOString()
                };
                list.unshift(entry);
                S.set(S.KEYS.REVIEWS, list);
                return entry;
            });
        }
    };

    /* ---------------------------- Site settings --------------------------- */
    const DEFAULT_SETTINGS = {
        siteName: 'Mkurugenzi',
        tagline: "Kenya's #1 Digital Storyteller",
        defaultTheme: 'dark',
        contactEmail: 'hello@mkurugenzi.com',
        contactPhone: '+254 700 000 000',
        social: { youtube: '', instagram: '', tiktok: '', twitter: '' }
    };

    const settings = {
        get() {
            return Promise.resolve(S.get(S.KEYS.SETTINGS, DEFAULT_SETTINGS));
        },
        update(partial) {
            return settings.get().then(current => {
                const next = { ...current, ...partial };
                S.set(S.KEYS.SETTINGS, next);
                return next;
            });
        }
    };

    global.API = { episodes, products, testimonials, cart, reviews, settings };
})(window);
