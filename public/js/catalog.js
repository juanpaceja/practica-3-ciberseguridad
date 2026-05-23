/* =============================================
   Cinema Pro — Catalog Page
   ============================================= */

(function () {
  'use strict';

  // ---- State ----
  let allMovies    = [];
  let currentGenre = 'Todos';
  let searchQuery  = '';
  let debounceTimer;

  // ---- DOM refs ----
  const moviesGrid      = document.getElementById('moviesGrid');
  const movieCount      = document.getElementById('movieCount');
  const searchInput     = document.getElementById('searchInput');
  const genreFilters    = document.getElementById('genreFilters');
  const logoutBtn       = document.getElementById('logoutBtn');
  const sidebarUsername = document.getElementById('sidebarUsername');
  const sidebarRole     = document.getElementById('sidebarRole');
  const sidebarAvatar   = document.getElementById('sidebarAvatarLetter');
  const toastContainer  = document.getElementById('toastContainer');

  // ---- Init ----
  init();

  async function init() {
    const user = await checkAuth();
    if (!user) return;

    updateUserUI(user);
    await loadMovies();
  }

  // ---- Auth ----
  async function checkAuth() {
    try {
      const res = await fetch('/api/auth/verify', { credentials: 'include' });
      if (!res.ok) throw new Error('Not authenticated');
      const data = await res.json();
      if (!data.authenticated) throw new Error('Not authenticated');
      return data.user;
    } catch (_) {
      window.location.href = '/login.html';
      return null;
    }
  }

  function updateUserUI(user) {
    sidebarUsername.textContent = user.username;
    sidebarRole.textContent     = user.role;
    sidebarAvatar.textContent   = user.username.charAt(0).toUpperCase();
  }

  // ---- Logout ----
  logoutBtn.addEventListener('click', async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    } catch (_) {}
    window.location.href = '/login.html';
  });

  // ---- Load Movies ----
  async function loadMovies() {
    showLoading();
    try {
      const res = await fetch('/api/movies', { credentials: 'include' });
      if (res.status === 401) { window.location.href = '/login.html'; return; }
      if (!res.ok) throw new Error('Failed to load movies');
      const data = await res.json();
      allMovies = data.movies || [];
      renderMovies();
    } catch (err) {
      showToast('Error al cargar las películas.', 'error');
      showError('No se pudieron cargar las películas. Por favor recarga la página.');
    }
  }

  // ---- Filtering ----
  function getFilteredMovies() {
    return allMovies.filter(movie => {
      const matchesGenre  = currentGenre === 'Todos' || movie.genre === currentGenre;
      const query         = searchQuery.toLowerCase();
      const matchesSearch = !query ||
        movie.title.toLowerCase().includes(query) ||
        movie.director.toLowerCase().includes(query);
      return matchesGenre && matchesSearch;
    });
  }

  // ---- Render ----
  function renderMovies() {
    const filtered = getFilteredMovies();
    movieCount.textContent = `${filtered.length} película${filtered.length !== 1 ? 's' : ''}`;

    if (filtered.length === 0) {
      moviesGrid.innerHTML = `
        <div class="empty-state">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <h3>Sin resultados</h3>
          <p>No se encontraron películas con los filtros seleccionados.</p>
        </div>`;
      return;
    }

    moviesGrid.innerHTML = filtered.map(movie => createMovieCard(movie)).join('');
    attachImageErrorHandlers(moviesGrid);
  }

  function createMovieCard(movie) {
    const safeTitle    = escapeHtml(movie.title);
    const safeGenre    = escapeHtml(movie.genre);
    const safeDirector = escapeHtml(movie.director);
    // escapeHtml prevents javascript: URLs and attribute injection (XSS)
    const safePosterUrl = escapeHtml(movie.poster_url || '');

    return `
      <article class="movie-card" data-id="${movie.id}" tabindex="0" role="button" aria-label="Ver detalles de ${safeTitle}">
        <div class="movie-poster">
          ${safePosterUrl
            ? `<img
                src="${safePosterUrl}"
                alt="Poster de ${safeTitle}"
                loading="lazy"
               />
               <div class="movie-poster-fallback" style="display:none;">
                 <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                   <rect x="2" y="7" width="20" height="15" rx="2" ry="2"/>
                   <polyline points="17 2 12 7 7 2"/>
                 </svg>
                 <span>${safeTitle}</span>
               </div>`
            : `<div class="movie-poster-fallback" style="display:flex;">
                 <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                   <rect x="2" y="7" width="20" height="15" rx="2" ry="2"/>
                   <polyline points="17 2 12 7 7 2"/>
                 </svg>
                 <span>${safeTitle}</span>
               </div>`
          }
          <div class="movie-overlay">
            <p class="movie-overlay-title">${safeTitle}</p>
            <p class="movie-overlay-meta">${safeGenre} · ${movie.year}</p>
            <span class="movie-overlay-btn">Ver detalles</span>
          </div>
        </div>
        <div class="movie-info">
          <p class="movie-title" title="${safeTitle}">${safeTitle}</p>
          <div class="movie-meta">
            <span class="movie-genre">${safeGenre}</span>
            <span class="movie-year">${movie.year}</span>
          </div>
        </div>
      </article>`;
  }

  // Replaces inline onerror handlers — required for strict CSP (no 'unsafe-inline' in scriptSrc)
  function attachImageErrorHandlers(container) {
    container.querySelectorAll('img').forEach((img) => {
      img.addEventListener('error', function () {
        this.style.display = 'none';
        const fallback = this.nextElementSibling;
        if (fallback) fallback.style.display = 'flex';
      });
    });
  }

  function showLoading() {
    moviesGrid.innerHTML = `
      <div class="loading-overlay" style="grid-column:1/-1;">
        <div class="spinner"></div>
        <p>Cargando películas...</p>
      </div>`;
    movieCount.textContent = 'Cargando...';
  }

  function showError(message) {
    moviesGrid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1;">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>
        </svg>
        <h3>Error</h3>
        <p>${message}</p>
      </div>`;
  }

  // ---- Event Listeners ----

  // Genre pills
  genreFilters.addEventListener('click', (e) => {
    const pill = e.target.closest('.genre-pill');
    if (!pill) return;

    document.querySelectorAll('.genre-pill').forEach(p => p.classList.remove('active'));
    pill.classList.add('active');
    currentGenre = pill.dataset.genre;
    renderMovies();
  });

  // Search input — debounced
  searchInput.addEventListener('input', (e) => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      searchQuery = e.target.value.trim();
      renderMovies();
    }, 280);
  });

  // Keyboard navigation for cards
  moviesGrid.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      const card = e.target.closest('.movie-card');
      if (card) {
        e.preventDefault();
        card.click();
      }
    }
  });

  // ---- Toast ----
  function showToast(message, type = 'info') {
    const icons = {
      success: `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
      error:   `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`,
      info:    `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
    };

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `${icons[type] || icons.info}<span class="toast-message">${escapeHtml(message)}</span>`;
    toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('hiding');
      toast.addEventListener('animationend', () => toast.remove());
    }, 3500);
  }

  // ---- Utility ----
  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;');
  }
})();
