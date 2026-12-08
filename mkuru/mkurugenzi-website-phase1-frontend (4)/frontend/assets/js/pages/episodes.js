/* =============================================================
   EPISODES PAGE SCRIPT (episodes.html)
   Depends on: utils.js, storage.js, api.js, theme.js, nav.js
   ============================================================= */
(function () {
    'use strict';

    const SERIES_NAMES = {
        diastories: 'Mkurugenzi Diastories',
        'young-stupid': 'Young & Stupid',
        headline: 'Headline Hitters'
    };

    let episodes = [];
    let currentSeries = 'all';
    let currentSeason = 'all';
    let searchQuery = '';
    let currentView = 'grid';
    let currentPage = 1;
    const itemsPerPage = 15;

    const episodesGrid = document.getElementById('episodes-grid');
    const seasonFilter = document.getElementById('season-filter');
    const searchInput = document.getElementById('search-input');
    const paginationDiv = document.getElementById('pagination');

    function getSeasons(series) {
        let filtered = episodes;
        if (series !== 'all') filtered = filtered.filter(e => e.series === series);
        return [...new Set(filtered.map(e => e.season))].sort((a, b) => a - b);
    }

    function updateSeasonFilter() {
        const seasons = getSeasons(currentSeries);
        seasonFilter.innerHTML = `<button class="season-btn active" data-season="all">All Seasons</button>` +
            seasons.map(s => `<button class="season-btn" data-season="${s}">Season ${s}</button>`).join('');
        seasonFilter.querySelectorAll('.season-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                seasonFilter.querySelectorAll('.season-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                currentSeason = btn.dataset.season;
                currentPage = 1;
                renderEpisodes();
                renderPagination();
            });
        });
    }

    function getFilteredEpisodes() {
        let filtered = [...episodes];
        if (currentSeries !== 'all') filtered = filtered.filter(e => e.series === currentSeries);
        if (currentSeason !== 'all') filtered = filtered.filter(e => e.season === parseInt(currentSeason, 10));
        if (searchQuery) {
            const q = searchQuery.toLowerCase();
            filtered = filtered.filter(e => e.title.toLowerCase().includes(q) || (e.description || '').toLowerCase().includes(q));
        }
        return filtered;
    }

    function renderEpisodes() {
        const filtered = getFilteredEpisodes();
        const start = (currentPage - 1) * itemsPerPage;
        const paginated = filtered.slice(start, start + itemsPerPage);

        document.getElementById('total-episodes').textContent = filtered.length;
        const totalViews = filtered.reduce((sum, e) => sum + (e.views || 0), 0);
        document.getElementById('total-views').textContent = Utils.formatViews(totalViews);
        document.getElementById('total-hours').textContent = Math.floor((filtered.length * 35) / 60);

        if (paginated.length === 0) {
            episodesGrid.innerHTML = `<div style="text-align: center; padding: 4rem; color: var(--text-muted);">No episodes found. Try adjusting your search.</div>`;
            return;
        }

        episodesGrid.className = `episodes-grid ${currentView === 'list' ? 'list-view' : ''}`;
        episodesGrid.innerHTML = paginated.map(episode => `
            <div class="episode-card" data-video-id="${Utils.escapeHtml(episode.videoId)}">
                <div class="episode-thumbnail">
                    <img src="${episode.thumbnail}" alt="${Utils.escapeHtml(episode.title)}" onerror="this.src='https://placehold.co/600x340/1a1a1a/f5b042?text=Episode'">
                    <span class="duration-badge"><i class="fi fi-rr-clock"></i> ${episode.duration}</span>
                    <div class="play-overlay"><div class="play-icon"><i class="fi fi-rr-play"></i></div></div>
                </div>
                <div class="episode-info">
                    <span class="episode-series">${SERIES_NAMES[episode.series] || episode.series}</span>
                    <div class="episode-title">${Utils.escapeHtml(episode.title)}</div>
                    <div class="episode-meta"><span><i class="fi fi-rr-calendar"></i> ${Utils.formatDate(episode.publishedAt)}</span><span><i class="fi fi-rr-tag"></i> S${episode.season} E${episode.episode}</span></div>
                    <div class="episode-description">${Utils.escapeHtml((episode.description || '').slice(0, 100))}${(episode.description || '').length > 100 ? '...' : ''}</div>
                    <div class="episode-stats"><span><i class="fi fi-rr-eye"></i> ${Utils.formatViews(episode.views)} views</span></div>
                </div>
            </div>
        `).join('');

        episodesGrid.querySelectorAll('.episode-card').forEach(card => {
            card.addEventListener('click', () => openVideoModal(card.dataset.videoId));
        });
    }

    function renderPagination() {
        const filtered = getFilteredEpisodes();
        const totalPages = Math.ceil(filtered.length / itemsPerPage);
        if (totalPages <= 1) { paginationDiv.innerHTML = ''; return; }
        let html = '';
        for (let i = 1; i <= Math.min(totalPages, 8); i++) {
            html += `<div class="page-btn ${i === currentPage ? 'active' : ''}" data-page="${i}">${i}</div>`;
        }
        paginationDiv.innerHTML = html;
        paginationDiv.querySelectorAll('.page-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                currentPage = parseInt(btn.dataset.page, 10);
                renderEpisodes();
                renderPagination();
                window.scrollTo({ top: 500, behavior: 'smooth' });
            });
        });
    }

    function openVideoModal(videoId) {
        const modal = document.getElementById('video-modal');
        const iframe = document.getElementById('modal-iframe');
        iframe.src = `https://www.youtube.com/embed/${videoId}?autoplay=1`;
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function closeVideoModal() {
        const modal = document.getElementById('video-modal');
        const iframe = document.getElementById('modal-iframe');
        iframe.src = '';
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }

    window.scrollToEpisode = function () {
        document.getElementById('episodes-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    document.getElementById('close-modal')?.addEventListener('click', closeVideoModal);
    document.getElementById('video-modal')?.addEventListener('click', e => {
        if (e.target === document.getElementById('video-modal')) closeVideoModal();
    });

    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentSeries = btn.dataset.series;
            currentSeason = 'all';
            currentPage = 1;
            updateSeasonFilter();
            renderEpisodes();
            renderPagination();
        });
    });

    searchInput?.addEventListener('input', Utils.debounce(e => {
        searchQuery = e.target.value;
        currentPage = 1;
        renderEpisodes();
        renderPagination();
    }, 200));

    document.querySelectorAll('.view-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.view-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentView = btn.dataset.view;
            renderEpisodes();
        });
    });

    API.episodes.getAll().then(list => {
        episodes = list;
        updateSeasonFilter();
        renderEpisodes();
        renderPagination();
    });
})();
