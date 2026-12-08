/* =============================================================
   MKURUGENZI — STORAGE WRAPPER
   Thin, defensive wrapper around localStorage. Every read/write
   in the app should go through here (directly, or via api.js)
   rather than calling localStorage.* inline, so that:
     - a corrupted / missing value never throws
     - all storage keys live in one documented place
     - swapping to a real backend later means changing api.js
       only — nothing that calls Storage.* has to change
   ============================================================= */
(function (global) {
    'use strict';

    const KEYS = {
        THEME: 'mkurugenzi_theme',
        EPISODES: 'mkurugenzi_episodes',
        PRODUCTS: 'mkurugenzi_products',
        CART: 'mkurugenzi_cart',
        REVIEWS: 'mkurugenzi_reviews',
        SETTINGS: 'mkurugenzi_settings',
        ADMIN_SESSION: 'mkurugenzi_admin_session'
    };

    function get(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            if (raw === null || raw === undefined || raw === 'undefined') return fallback;
            return JSON.parse(raw);
        } catch (e) {
            console.warn(`[Storage] Failed to read "${key}", using fallback.`, e);
            return fallback;
        }
    }

    function set(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (e) {
            console.warn(`[Storage] Failed to write "${key}".`, e);
            return false;
        }
    }

    function remove(key) {
        try { localStorage.removeItem(key); } catch (e) { /* no-op */ }
    }

    global.Storage_ = { KEYS, get, set, remove };
})(window);
