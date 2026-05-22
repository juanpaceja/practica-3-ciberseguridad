/* =============================================
   Cinema Pro — Login Page
   ============================================= */

(function () {
  'use strict';

  const form        = document.getElementById('loginForm');
  const usernameEl  = document.getElementById('username');
  const passwordEl  = document.getElementById('password');
  const formError   = document.getElementById('formError');
  const loginBtn    = document.getElementById('loginBtn');

  // If already authenticated, redirect to catalog
  checkAlreadyAuthenticated();

  async function checkAlreadyAuthenticated() {
    try {
      const res = await fetch('/api/auth/verify', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        if (data.authenticated) {
          window.location.href = '/catalog.html';
        }
      }
    } catch (_) {
      // Not authenticated — stay on login page
    }
  }

  function showError(message) {
    formError.textContent = message;
    formError.classList.add('visible');
  }

  function hideError() {
    formError.textContent = '';
    formError.classList.remove('visible');
  }

  function setLoading(loading) {
    loginBtn.disabled = loading;
    loginBtn.innerHTML = loading
      ? '<div class="spinner" style="width:18px;height:18px;border-width:2px;"></div> Verificando...'
      : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
           <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/>
           <polyline points="10 17 15 12 10 7"/>
           <line x1="15" y1="12" x2="3" y2="12"/>
         </svg>
         Iniciar Sesión`;
  }

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    hideError();

    const username = usernameEl.value.trim();
    const password = passwordEl.value;

    // Basic client-side validation
    if (!username) {
      showError('Por favor ingresa tu nombre de usuario.');
      usernameEl.focus();
      return;
    }

    if (!password) {
      showError('Por favor ingresa tu contraseña.');
      passwordEl.focus();
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (response.ok) {
        // Successful login — redirect to catalog
        window.location.href = '/catalog.html';
      } else {
        showError(data.error || 'Credenciales incorrectas. Intenta nuevamente.');
        passwordEl.value = '';
        passwordEl.focus();
      }
    } catch (err) {
      showError('Error de conexión. Por favor verifica tu conexión e intenta nuevamente.');
    } finally {
      setLoading(false);
    }
  });

  // Clear error on input
  usernameEl.addEventListener('input', hideError);
  passwordEl.addEventListener('input', hideError);
})();
