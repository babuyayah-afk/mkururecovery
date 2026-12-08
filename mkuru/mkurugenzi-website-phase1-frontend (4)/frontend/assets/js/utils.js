/* =============================================================
   MKURUGENZI — SHARED UTILITIES
   Small, dependency-free helpers used by every page script.
   ============================================================= */
(function (global) {
    'use strict';

    function escapeHtml(text) {
        if (text === null || text === undefined) return '';
        const div = document.createElement('div');
        div.textContent = String(text);
        return div.innerHTML;
    }

    function formatViews(v) {
        v = Number(v) || 0;
        if (v >= 1000000) return (v / 1000000).toFixed(1) + 'M';
        if (v >= 1000) return (v / 1000).toFixed(1) + 'K';
        return String(v);
    }

    function formatCurrency(amount, currency) {
        currency = currency || 'Kes';
        return `${currency} ${(Number(amount) || 0).toLocaleString()}`;
    }

    function formatDate(dateInput) {
        const d = dateInput ? new Date(dateInput) : new Date();
        if (isNaN(d.getTime())) return String(dateInput || '');
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }

    // Returns "AB" style initials from a display name, used for
    // generated avatar placeholders instead of hot-linking photos
    // of real people who haven't licensed their image to this site.
    function initials(name) {
        if (!name) return '?';
        return name
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(p => p.charAt(0).toUpperCase())
            .join('');
    }

    let toastTimer = null;
    function showToast(message, elementId) {
        const toast = document.getElementById(elementId || 'toast');
        if (!toast) return;
        toast.textContent = message;
        toast.style.display = 'block';
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => { toast.style.display = 'none'; }, 2500);
    }

    function debounce(fn, wait) {
        let t;
        return function (...args) {
            clearTimeout(t);
            t = setTimeout(() => fn.apply(this, args), wait || 200);
        };
    }

    global.Utils = { escapeHtml, formatViews, formatCurrency, formatDate, initials, showToast, debounce };
})(window);
