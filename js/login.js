'use strict';

/* =========================================================================
 * Gestor de tareas JR — Página de inicio de sesión
 * -------------------------------------------------------------------------
 * 1. El usuario escribe usuario y contraseña.
 * 2. Revisamos que no estén vacíos (validación rápida en el navegador).
 * 3. Llamamos a api.login(...) -> POST /api/auth/login.
 * 4. El BACKEND comprueba las credenciales contra la base de datos.
 *    Si son correctas devuelve { token, usuario }.
 * 5. Guardamos la sesión y vamos al tablero.
 * ========================================================================= */

// Si ya hay sesión, no tiene sentido mostrar el login.
if (isLoggedIn()) {
  window.location.href = 'index.html';
}

const loginForm = document.getElementById('loginForm');
const submitBtn = document.getElementById('submitBtn');
const formAlert = document.getElementById('formAlert');

const loginFields = {
  username: document.getElementById('username'),
  password: document.getElementById('password'),
};

// Si el servidor gratuito estaba dormido, api.js lo despierta y nos avisa
// con esta función para que el usuario sepa por qué tarda.
api.alDespertar = () => {
  showAlert('Despertando el servidor gratuito... puede tardar hasta 2 minutos. No cierres la página: entrarás solo.', 'warning');
  submitBtn.textContent = 'Despertando servidor...';
};

// Si api.js nos mandó aquí porque el token venció, lo avisamos.
// URLSearchParams lee lo que va después del "?" en la URL.
const params = new URLSearchParams(window.location.search);
if (params.get('expired') === '1') {
  showAlert('Tu sesión expiró. Vuelve a iniciar sesión.', 'warning');
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  hideAlert();

  const username = loginFields.username.value.trim();
  const password = loginFields.password.value;

  // Validación rápida en el navegador.
  const errors = {};
  if (!username) errors.username = 'Escribe tu usuario.';
  if (!password) errors.password = 'Escribe tu contraseña.';
  showFieldErrors(errors);
  if (Object.keys(errors).length > 0) return;

  submitBtn.disabled = true;
  submitBtn.textContent = 'Entrando...';

  try {
    const response = await api.login(username, password);
    saveSession(response);                 // guardamos token + usuario
    window.location.href = 'index.html';   // al tablero
  } catch (error) {
    // 401 = credenciales incorrectas; 0 = servidor apagado; 400 = campos vacíos
    showFieldErrors(error.errors);
    showAlert(error.message, 'danger');
    submitBtn.disabled = false;
    submitBtn.textContent = 'Entrar';
  }
});

/* ---------- Funciones de apoyo ---------- */

function showFieldErrors(errors) {
  Object.keys(loginFields).forEach((key) => {
    const input = loginFields[key];
    const message = errors[key];
    input.classList.toggle('is-invalid', Boolean(message));
    document.getElementById(key + 'Error').textContent = message || '';
  });
}

/** type: 'danger' (rojo), 'warning' (amarillo) o 'success' (verde). */
function showAlert(message, type) {
  formAlert.className = 'alert alert-' + type;
  formAlert.textContent = message;
}

function hideAlert() {
  formAlert.className = 'alert d-none';
}
