/* =============================================
   Cinema Pro — Admin Panel
   ============================================= */

(function () {
  'use strict';

  // ---- State ----
  let movies         = [];
  let editingId      = null;
  let deletingId     = null;

  // ---- DOM refs ----
  const tableBody           = document.getElementById('moviesTableBody');
  const statTotal           = document.getElementById('statTotal');
  const statGenres          = document.getElementById('statGenres');
  const statLatestYear      = document.getElementById('statLatestYear');
  const logoutBtn           = document.getElementById('logoutBtn');
  const sidebarUsername     = document.getElementById('sidebarUsername');
  const sidebarRole         = document.getElementById('sidebarRole');
  const sidebarAvatar       = document.getElementById('sidebarAvatarLetter');
  const toastContainer      = document.getElementById('toastContainer');
  const addMovieBtn         = document.getElementById('addMovieBtn');

  // Movie Modal
  const movieModalBackdrop  = document.getElementById('movieModalBackdrop');
  const movieModalTitle     = document.getElementById('movieModalTitle');
  const movieModalClose     = document.getElementById('movieModalClose');
  const movieModalCancel    = document.getElementById('movieModalCancel');
  const movieFormSubmit     = document.getElementById('movieFormSubmit');
  const movieFormError      = document.getElementById('movieFormError');
  const movieForm           = document.getElementById('movieForm');

  // Form fields
  const movieIdInput        = document.getElementById('movieId');
  const movieTitleInput     = document.getElementById('movieTitle');
  const movieGenreInput     = document.getElementById('movieGenre');
  const movieYearInput      = document.getElementById('movieYear');
  const movieDirectorInput  = document.getElementById('movieDirector');
  const movieSynopsisInput  = document.getElementById('movieSynopsis');
  const moviePosterInput    = document.getElementById('moviePosterUrl');

  // Delete Modal
  const deleteModalBackdrop = document.getElementById('deleteModalBackdrop');
  const deleteMovieTitle    = document.getElementById('deleteMovieTitle');
  const deleteCancelBtn     = document.getElementById('deleteCancelBtn');
  const deleteConfirmBtn    = document.getElementById('deleteConfirmBtn');

  // ---- Init ----
  init();

  async function init() {
    const user = await checkAuth();
    if (!user) return;

    updateUserUI(user);
    await loadMovies();
    bindEvents();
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

  // ---- Load Movies ----
  async function loadMovies() {
    showTableLoading();
    try {
      const res = await fetch('/api/movies', { credentials: 'include' });
      if (res.status === 401) { window.location.href = '/login.html'; return; }
      if (!res.ok) throw new Error('Load failed');
      const data = await res.json();
      movies = data.movies || [];
      updateStats();
      renderTable();
    } catch (err) {
      showTableError('No se pudieron cargar las películas.');
      showToast('Error al cargar películas.', 'error');
    }
  }

  // ---- Stats ----
  function updateStats() {
    statTotal.textContent = movies.length;
    const genres = new Set(movies.map(m => m.genre));
    statGenres.textContent = genres.size;
    const latestYear = movies.reduce((max, m) => Math.max(max, m.year), 0);
    statLatestYear.textContent = latestYear || '—';
  }

  // ---- Table Render ----
  function renderTable() {
    if (movies.length === 0) {
      tableBody.innerHTML = `
        <tr><td colspan="7">
          <div class="empty-state" style="padding:40px 20px;">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
              <rect x="2" y="7" width="20" height="15" rx="2" ry="2"/>
              <polyline points="17 2 12 7 7 2"/>
            </svg>
            <h3>Sin películas</h3>
            <p>Agrega tu primera película usando el botón "Agregar Película".</p>
          </div>
        </td></tr>`;
      return;
    }

    tableBody.innerHTML = movies.map(movie => createTableRow(movie)).join('');
    attachImageErrorHandlers(tableBody);
  }

  // Replaces inline onerror handlers — required for strict CSP (no 'unsafe-inline' in scriptSrc)
  function attachImageErrorHandlers(container) {
    container.querySelectorAll('img').forEach((img) => {
      img.addEventListener('error', function () {
        this.style.display = 'none';
        const placeholder = this.nextElementSibling;
        if (placeholder) placeholder.style.display = 'flex';
      });
    });
  }

  function createTableRow(movie) {
    const safeTitle    = escapeHtml(movie.title);
    const safeDirector = escapeHtml(movie.director);
    const safeGenre    = escapeHtml(movie.genre);
    const safeSku      = escapeHtml(movie.sku);

    const posterHtml = movie.poster_url
      ? `<img
           src="${escapeHtml(movie.poster_url)}"
           alt="Poster"
           class="table-poster"
           loading="lazy"
         />
         <div class="table-poster-placeholder" style="display:none;">
           <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="15" rx="2"/><polyline points="17 2 12 7 7 2"/></svg>
         </div>`
      : `<div class="table-poster-placeholder">
           <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="15" rx="2"/><polyline points="17 2 12 7 7 2"/></svg>
         </div>`;

    return `
      <tr data-id="${movie.id}">
        <td><span class="sku-badge">${safeSku}</span></td>
        <td style="width:60px;">${posterHtml}</td>
        <td><strong style="font-weight:600;">${safeTitle}</strong></td>
        <td><span class="genre-badge">${safeGenre}</span></td>
        <td>${movie.year}</td>
        <td style="color:var(--text-secondary);">${safeDirector}</td>
        <td>
          <div class="actions-cell">
            <button class="btn btn-icon edit-btn" data-id="${movie.id}" title="Editar">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
              </svg>
            </button>
            <button class="btn btn-icon btn-danger delete-btn" data-id="${movie.id}" data-title="${safeTitle}" title="Eliminar">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="3 6 5 6 21 6"/>
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                <path d="M10 11v6"/><path d="M14 11v6"/>
                <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
              </svg>
            </button>
          </div>
        </td>
      </tr>`;
  }

  function showTableLoading() {
    tableBody.innerHTML = `
      <tr><td colspan="7">
        <div class="loading-overlay">
          <div class="spinner"></div>
          <p>Cargando películas...</p>
        </div>
      </td></tr>`;
  }

  function showTableError(msg) {
    tableBody.innerHTML = `
      <tr><td colspan="7" style="text-align:center;padding:32px;color:var(--text-muted);">${escapeHtml(msg)}</td></tr>`;
  }

  // ---- Bind Events ----
  function bindEvents() {
    // Logout
    logoutBtn.addEventListener('click', async () => {
      try { await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }); } catch (_) {}
      window.location.href = '/login.html';
    });

    // Add movie button
    addMovieBtn.addEventListener('click', () => openMovieModal(null));

    // Table action buttons (event delegation)
    tableBody.addEventListener('click', (e) => {
      const editBtn   = e.target.closest('.edit-btn');
      const deleteBtn = e.target.closest('.delete-btn');

      if (editBtn) {
        const id    = parseInt(editBtn.dataset.id, 10);
        const movie = movies.find(m => m.id === id);
        if (movie) openMovieModal(movie);
      }

      if (deleteBtn) {
        const id    = parseInt(deleteBtn.dataset.id, 10);
        const title = deleteBtn.dataset.title;
        openDeleteModal(id, title);
      }
    });

    // Movie Modal — close buttons
    movieModalClose.addEventListener('click',  closeMovieModal);
    movieModalCancel.addEventListener('click', closeMovieModal);
    movieModalBackdrop.addEventListener('click', (e) => {
      if (e.target === movieModalBackdrop) closeMovieModal();
    });

    // Movie form submit
    movieFormSubmit.addEventListener('click', handleMovieSubmit);
    movieForm.addEventListener('submit', (e) => { e.preventDefault(); handleMovieSubmit(); });

    // Delete Modal
    deleteCancelBtn.addEventListener('click',  closeDeleteModal);
    deleteConfirmBtn.addEventListener('click', handleDeleteConfirm);
    deleteModalBackdrop.addEventListener('click', (e) => {
      if (e.target === deleteModalBackdrop) closeDeleteModal();
    });

    // Keyboard: close modal on Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (movieModalBackdrop.classList.contains('visible'))  closeMovieModal();
        if (deleteModalBackdrop.classList.contains('visible')) closeDeleteModal();
      }
    });
  }

  // ---- Movie Modal ----
  function openMovieModal(movie) {
    editingId = movie ? movie.id : null;
    movieModalTitle.textContent = movie ? 'Editar Película' : 'Agregar Película';
    movieFormSubmit.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;">
        <polyline points="20 6 9 17 4 12"/>
      </svg>
      ${movie ? 'Actualizar' : 'Guardar'}`;

    clearFormErrors();
    hideFormError();

    // Populate or clear fields
    movieIdInput.value       = movie ? movie.id        : '';
    movieTitleInput.value    = movie ? movie.title      : '';
    movieGenreInput.value    = movie ? movie.genre      : '';
    movieYearInput.value     = movie ? movie.year       : '';
    movieDirectorInput.value = movie ? movie.director   : '';
    movieSynopsisInput.value = movie ? (movie.synopsis  || '') : '';
    moviePosterInput.value   = movie ? (movie.poster_url || '') : '';

    movieModalBackdrop.classList.add('visible');
    setTimeout(() => movieTitleInput.focus(), 100);
  }

  function closeMovieModal() {
    movieModalBackdrop.classList.remove('visible');
    editingId = null;
  }

  async function handleMovieSubmit() {
    clearFormErrors();
    hideFormError();

    const title      = movieTitleInput.value.trim();
    const genre      = movieGenreInput.value;
    const year       = parseInt(movieYearInput.value, 10);
    const director   = movieDirectorInput.value.trim();
    const synopsis   = movieSynopsisInput.value.trim();
    const poster_url = moviePosterInput.value.trim();

    // Client-side validation
    let hasError = false;

    if (!title) {
      showFieldError('movieTitleError', 'El título es obligatorio.');
      hasError = true;
    }

    if (!genre) {
      showFieldError('movieGenreError', 'Selecciona un género.');
      hasError = true;
    }

    if (!movieYearInput.value || isNaN(year) || year < 1888 || year > new Date().getFullYear() + 5) {
      showFieldError('movieYearError', 'Ingresa un año válido.');
      hasError = true;
    }

    if (!director) {
      showFieldError('movieDirectorError', 'El director es obligatorio.');
      hasError = true;
    }

    if (poster_url && !isValidUrl(poster_url)) {
      showFieldError('moviePosterError', 'La URL del poster no es válida.');
      hasError = true;
    }

    if (hasError) return;

    const payload = { title, genre, year, director, synopsis, poster_url };

    movieFormSubmit.disabled    = true;
    movieFormSubmit.textContent = 'Guardando...';

    try {
      const url    = editingId ? `/api/movies/${editingId}` : '/api/movies';
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.ok) {
        closeMovieModal();
        showToast(
          editingId ? 'Película actualizada exitosamente.' : 'Película agregada exitosamente.',
          'success'
        );
        await loadMovies();
      } else {
        showFormError(data.error || 'Error al guardar la película.');
      }
    } catch (err) {
      showFormError('Error de conexión. Intenta nuevamente.');
    } finally {
      movieFormSubmit.disabled = false;
      movieFormSubmit.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;">
          <polyline points="20 6 9 17 4 12"/>
        </svg>
        ${editingId ? 'Actualizar' : 'Guardar'}`;
    }
  }

  // ---- Delete Modal ----
  function openDeleteModal(id, title) {
    deletingId = id;
    deleteMovieTitle.textContent = `¿Estás seguro de que deseas eliminar "${title}"? Esta acción no se puede deshacer.`;
    deleteModalBackdrop.classList.add('visible');
    setTimeout(() => deleteCancelBtn.focus(), 100);
  }

  function closeDeleteModal() {
    deleteModalBackdrop.classList.remove('visible');
    deletingId = null;
  }

  async function handleDeleteConfirm() {
    if (!deletingId) return;

    deleteConfirmBtn.disabled    = true;
    deleteConfirmBtn.textContent = 'Eliminando...';

    try {
      const res = await fetch(`/api/movies/${deletingId}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      const data = await res.json();

      if (res.ok) {
        closeDeleteModal();
        showToast('Película eliminada exitosamente.', 'success');
        await loadMovies();
      } else {
        closeDeleteModal();
        showToast(data.error || 'Error al eliminar la película.', 'error');
      }
    } catch (err) {
      closeDeleteModal();
      showToast('Error de conexión. Intenta nuevamente.', 'error');
    } finally {
      deleteConfirmBtn.disabled = false;
      deleteConfirmBtn.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px;">
          <polyline points="3 6 5 6 21 6"/>
          <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
        </svg>
        Eliminar`;
    }
  }

  // ---- Form Error Helpers ----
  function showFieldError(fieldId, message) {
    const el = document.getElementById(fieldId);
    if (el) { el.textContent = message; el.classList.add('visible'); }
  }

  function clearFormErrors() {
    document.querySelectorAll('.input-error').forEach(el => {
      el.textContent = '';
      el.classList.remove('visible');
    });
  }

  function showFormError(message) {
    movieFormError.textContent = message;
    movieFormError.classList.add('visible');
  }

  function hideFormError() {
    movieFormError.textContent = '';
    movieFormError.classList.remove('visible');
  }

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

  // ---- Utilities ----
  function isValidUrl(str) {
    try { const u = new URL(str); return u.protocol === 'http:' || u.protocol === 'https:'; }
    catch (_) { return false; }
  }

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
