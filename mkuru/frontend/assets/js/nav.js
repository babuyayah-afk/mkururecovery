/* =============================================================
   MKURUGENZI — SHARED NAVIGATION BEHAVIOR
   Header scroll state + mobile menu toggle + scroll-reveal
   (data-aos) observer. Included on every public page.
   ============================================================= */
(function () {
    'use strict';

    function initHeaderScroll() {
        const header = document.getElementById('header');
        if (!header) return;
        window.addEventListener('scroll', () => {
            header.classList.toggle('scrolled', window.scrollY > 50);
        });
    }

    function initMobileMenu() {
        const toggle = document.getElementById('mobile-menu');
        const links = document.getElementById('nav-links');
        if (!toggle || !links) return;
        toggle.addEventListener('click', () => links.classList.toggle('active'));
        links.querySelectorAll('a').forEach(a => a.addEventListener('click', () => links.classList.remove('active')));
    }

    function initScrollReveal() {
        if (window._aosObserverRunning) return;
        window._aosObserverRunning = true;
        const elements = document.querySelectorAll('[data-aos]');
        if (!elements.length) return;
        const observer = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                const once = entry.target.getAttribute('data-aos-once');
                if (entry.isIntersecting) {
                    entry.target.classList.add('aos-animate');
                    if (once !== 'false') observer.unobserve(entry.target);
                } else if (once === 'false') {
                    entry.target.classList.remove('aos-animate');
                }
            });
        }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });
        elements.forEach(el => observer.observe(el));
    }

    function init() {
        initHeaderScroll();
        initMobileMenu();
        initScrollReveal();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
