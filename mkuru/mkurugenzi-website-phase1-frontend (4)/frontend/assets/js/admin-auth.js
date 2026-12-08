/* =============================================================
   ADMIN AUTH GATE — PHASE 1 PLACEHOLDER
   ---------------------------------------------------------------
   IMPORTANT: This is NOT real security. It only hides the admin
   UI from casual visitors using sessionStorage, which anyone can
   bypass via devtools. It exists purely so the admin routes are
   already wired to a login screen and a logout action, so that
   Phase 2 can swap this file for real authentication (e.g. a
   JWT/session cookie issued by POST /api/auth/login) without
   restructuring any page. See /docs/BACKEND_INTEGRATION.md.

   Include this file at the very top of <head> on admin/index.html
   (before any admin content is visible) and on admin/login.html.
   ============================================================= */
(function () {
    'use strict';
    const SESSION_KEY = 'mkurugenzi_admin_session';

    function isAuthed() {
        return sessionStorage.getItem(SESSION_KEY) === 'true';
    }

    function requireAuth() {
        if (!isAuthed() && !location.pathname.endsWith('login.html')) {
            window.location.replace('login.html');
        }
    }

    function login(username, password) {
        // Placeholder credential check only — replace with a real
        // POST /api/auth/login call once the backend exists.
        if (username === 'admin' && password === 'mkurugenzi2026') {
            sessionStorage.setItem(SESSION_KEY, 'true');
            return true;
        }
        return false;
    }

    function logout() {
        sessionStorage.removeItem(SESSION_KEY);
        window.location.href = 'login.html';
    }

    requireAuth();
    window.AdminAuth = { isAuthed, login, logout };
})();
