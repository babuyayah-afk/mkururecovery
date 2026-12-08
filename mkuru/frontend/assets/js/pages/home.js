/* =============================================================
   HOME PAGE SCRIPT (index.html)
   Depends on: utils.js, storage.js, api.js, theme.js, nav.js, cart.js
   ============================================================= */
(function () {
    'use strict';

    function renderTestimonials() {
        const slider = document.getElementById('testimonials-slider');
        if (!slider) return;
        API.testimonials.getAll().then(list => {
            if (!list.length) return;
            slider.innerHTML = list.map((t, i) => `
                <div class="testimonial-card" data-aos="fade-up" data-aos-delay="${(i + 1) * 100}">
                    <p class="testimonial-text">"${Utils.escapeHtml(t.quote)}"</p>
                    <div class="testimonial-author">
                        <div class="avatar-placeholder">${Utils.escapeHtml(Utils.initials(t.name))}</div>
                        <div class="author-info">
                            <h4>${Utils.escapeHtml(t.name)}</h4>
                            <p>${Utils.escapeHtml(t.location)}</p>
                        </div>
                    </div>
                </div>
            `).join('');
        });
    }

    function initSubscribeButton() {
        const btn = document.getElementById('subscribeBtn');
        if (btn) btn.addEventListener('click', () => window.open('https://youtube.com', '_blank', 'noopener'));
    }

    function initWelcomeToast() {
        setTimeout(() => Utils.showToast('Welcome to Mkurugenzi Nation!', 'toast'), 500);
    }

    document.addEventListener('DOMContentLoaded', () => {
        renderTestimonials();
        initSubscribeButton();
        initWelcomeToast();
    });
})();
