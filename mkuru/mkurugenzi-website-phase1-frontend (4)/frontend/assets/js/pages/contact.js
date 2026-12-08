/* =============================================================
   CONTACT PAGE SCRIPT (contact.html)
   Depends on: utils.js, storage.js, api.js, theme.js, nav.js, cart.js
   ============================================================= */
(function () {
    'use strict';

    /* ---------- Ticket stubs -> jump to form + preselect category ---------- */
    document.querySelectorAll('.ticket-stub').forEach(stub => {
        stub.addEventListener('click', () => {
            const category = stub.dataset.category || 'general';
            const select = document.getElementById('cf-category');
            if (select) select.value = category;
            document.getElementById('contact-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            document.getElementById('cf-name')?.focus({ preventScroll: true });
        });
    });

    /* ---------- Contact form (demo submit -- no backend yet) ---------- */
    document.getElementById('contactForm')?.addEventListener('submit', e => {
        e.preventDefault();
        Utils.showToast("Message sent! We'll get back to you soon.");
        e.target.reset();
    });

    /* ---------- Star rating picker ---------- */
    const starPicker = document.getElementById('starPicker');
    function renderStars(rating) {
        starPicker.querySelectorAll('i').forEach(star => {
            star.classList.toggle('active', Number(star.dataset.value) <= rating);
        });
    }
    if (starPicker) {
        renderStars(Number(starPicker.dataset.rating) || 5);
        starPicker.querySelectorAll('i').forEach(star => {
            star.addEventListener('click', () => {
                const val = Number(star.dataset.value);
                starPicker.dataset.rating = val;
                renderStars(val);
            });
            star.addEventListener('mouseenter', () => renderStars(Number(star.dataset.value)));
        });
        starPicker.addEventListener('mouseleave', () => renderStars(Number(starPicker.dataset.rating)));
    }

    /* ---------- Reviews: render + submit ---------- */
    function timeAgo(iso) {
        const diffMs = Date.now() - new Date(iso).getTime();
        const mins = Math.floor(diffMs / 60000);
        if (mins < 1) return 'just now';
        if (mins < 60) return `${mins}m ago`;
        const hours = Math.floor(mins / 60);
        if (hours < 24) return `${hours}h ago`;
        const days = Math.floor(hours / 24);
        if (days < 30) return `${days}d ago`;
        return Utils.formatDate(iso);
    }

    function starsHtml(rating) {
        let html = '';
        for (let i = 0; i < 5; i++) html += `<i class="fi ${i < rating ? 'fi-sr-star' : 'fi-rr-star'}"></i>`;
        return html;
    }

    function renderReviews(list) {
        const container = document.getElementById('reviewsList');
        if (!container) return;
        if (!list.length) {
            container.innerHTML = `<div class="reviews-empty"><i class="fi fi-rr-comment-heart" style="font-size:2rem;color:var(--gray-light);"></i><p>No reviews yet -- be the first to leave one!</p></div>`;
            return;
        }
        container.innerHTML = list.map(r => `
            <div class="review-card">
                <div class="review-card-head">
                    <div class="avatar-placeholder">${Utils.escapeHtml(Utils.initials(r.name))}</div>
                    <div>
                        <div class="review-card-name">${Utils.escapeHtml(r.name)}</div>
                        <div class="review-card-date">${timeAgo(r.createdAt)}</div>
                    </div>
                    <div class="review-card-stars">${starsHtml(r.rating)}</div>
                </div>
                <div class="review-card-message">${Utils.escapeHtml(r.message)}</div>
            </div>
        `).join('');
    }

    function loadReviews() {
        API.reviews.getAll().then(renderReviews);
    }

    document.getElementById('reviewForm')?.addEventListener('submit', e => {
        e.preventDefault();
        const name = document.getElementById('rv-name').value.trim();
        const message = document.getElementById('rv-message').value.trim();
        const rating = Number(starPicker?.dataset.rating) || 5;
        if (!name || !message) return;

        API.reviews.create({ name, message, rating }).then(() => {
            Utils.showToast('Thanks for your feedback!');
            e.target.reset();
            starPicker.dataset.rating = 5;
            renderStars(5);
            loadReviews();
        });
    });

    loadReviews();
})();
