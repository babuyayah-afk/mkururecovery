/* =============================================================
   MKURUGENZI -- GLOBAL THEME ENGINE
   Included on every page (after components.css / theme.css).
   Only two themes exist: Dark and Light. This injects a single
   floating sun/moon toggle button, applies the saved theme
   instantly on load (before first paint, via the inline snippet
   documented at the bottom of this file), and keeps every open
   tab in sync via the storage event.
   ============================================================= */
(function () {
    'use strict';

    const STORAGE_KEY = 'mkurugenzi_theme';
    const DEFAULT_THEME = 'dark';

    const THEMES = {
        dark: { name: 'Dark Mode', icon: '<i class="fi fi-rr-moon"></i>', metaColor: '#0a0a0a' },
        light: { name: 'Light Mode', icon: '<i class="fi fi-rr-sun"></i>', metaColor: '#f4f2ee' }
    };

    function otherTheme(name) {
        return name === 'dark' ? 'light' : 'dark';
    }

    function getSavedTheme() {
        const saved = localStorage.getItem(STORAGE_KEY);
        return THEMES[saved] ? saved : DEFAULT_THEME;
    }

    function applyTheme(name, { announce = true, persist = true } = {}) {
        if (!THEMES[name]) name = DEFAULT_THEME;
        document.documentElement.setAttribute('data-theme', name);
        updateMetaThemeColor(name);
        if (persist) localStorage.setItem(STORAGE_KEY, name);
        updateToggleButton(name);
        if (announce) showThemeToast(name);
        window.dispatchEvent(new CustomEvent('themechange', { detail: { theme: name } }));
    }

    function updateMetaThemeColor(name) {
        let tag = document.querySelector('meta[name="theme-color"]');
        if (!tag) {
            tag = document.createElement('meta');
            tag.setAttribute('name', 'theme-color');
            document.head.appendChild(tag);
        }
        tag.setAttribute('content', THEMES[name].metaColor);
    }

    function buildToggle() {
        if (document.getElementById('themeToggleBtn')) return; // already built

        const toggleBtn = document.createElement('button');
        toggleBtn.id = 'themeToggleBtn';
        toggleBtn.className = 'theme-toggle-btn';
        toggleBtn.type = 'button';
        toggleBtn.setAttribute('aria-label', 'Switch between light and dark theme');
        document.body.appendChild(toggleBtn);

        toggleBtn.addEventListener('click', () => {
            applyTheme(otherTheme(getSavedTheme()));
        });
    }

    function updateToggleButton(name) {
        const btn = document.getElementById('themeToggleBtn');
        if (!btn) return;
        // Icon shows the theme a click will SWITCH TO, so the button
        // always previews the destination state.
        const next = otherTheme(name);
        btn.innerHTML = THEMES[next].icon;
        btn.setAttribute('title', `Switch to ${THEMES[next].name}`);
    }

    let toastTimer = null;
    function showThemeToast(name) {
        let toast = document.getElementById('themeToast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'themeToast';
            toast.className = 'theme-toast';
            document.body.appendChild(toast);
        }
        toast.innerHTML = `${THEMES[name].icon} ${THEMES[name].name} enabled`;
        toast.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.remove('show'), 2000);
    }

    function init() {
        // Theme was already applied pre-paint by the inline snippet
        // (see below); here we just build the UI and sync state.
        buildToggle();
        updateToggleButton(getSavedTheme());

        window.addEventListener('storage', e => {
            if (e.key === STORAGE_KEY && THEMES[e.newValue]) applyTheme(e.newValue, { announce: false, persist: false });
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    window.themeManager = {
        applyTheme,
        getCurrentTheme: getSavedTheme,
        themes: THEMES
    };
})();

/* -----------------------------------------------------------------------
   To avoid a flash of the wrong theme, add this tiny inline snippet in
   <head>, BEFORE any stylesheet, on every page:

     <script>
       (function () {
         var t = localStorage.getItem('mkurugenzi_theme');
         document.documentElement.setAttribute('data-theme', t || 'dark');
       })();
     </script>

   This file (theme.js) still owns all interactive behavior; the
   snippet only sets the attribute early so base.css/theme.css paint
   the correct colors on the very first frame.
   ----------------------------------------------------------------------- */
