'use strict';

/* =========================================================================
 * Gestor de tareas JR — Página de registro
 * -------------------------------------------------------------------------
 * 1. Validamos en el navegador (mismas reglas que el backend).
 * 2. Llamamos a api.register(...) -> POST /api/auth/register.
 * 3. El backend guarda el usuario con la contraseña cifrada (BCrypt) y
 *    devuelve { token, usuario }: la sesión queda iniciada.
 * ========================================================================= */

if (isLoggedIn()) {
  window.location.href = 'index.html';
}

const registerForm = document.getElementById('registerForm');
const submitBtn = document.getElementById('submitBtn');
const formAlert = document.getElementById('formAlert');

const registerFields = {
  nombre: document.getElementById('nombre'),
  username: document.getElementById('username'),
  password: document.getElementById('password'),
  password2: document.getElementById('password2'),
};

// Si el servidor gratuito estaba dormido, api.js lo despierta y nos avisa.
api.alDespertar = () => {
  showAlert('Despertando el servidor gratuito... puede tardar hasta 2 minutos. No cierres la página.', 'warning');
  submitBtn.textContent = 'Despertando servidor...';
};

// Mismo patrón que @Pattern en RegisterRequest.java
const USERNAME_PATTERN = /^[A-Za-z0-9._-]+$/;

registerForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  hideAlert();

  const values = {
    nombre: registerFields.nombre.value.trim(),
    username: registerFields.username.value.trim(),
    password: registerFields.password.value,
    password2: registerFields.password2.value,
  };

  const errors = validateRegisterForm(values);
  showFieldErrors(errors);
  if (Object.keys(errors).length > 0) return;

  submitBtn.disabled = true;
  submitBtn.textContent = 'Creando cuenta...';

  try {
    const response = await api.register(values.nombre, values.username, values.password);
    saveSession(response);
    window.location.href = 'index.html';
  } catch (error) {
    // 409 = usuario repetido (viene en errors.username); 400 = datos inválidos
    showFieldErrors(error.errors);
    showAlert(error.message, 'danger');
    submitBtn.disabled = false;
    submitBtn.textContent = 'Crear cuenta';
  }
});

/** Devuelve { campo: 'mensaje' } con los errores. Vacío = todo bien. */
function validateRegisterForm(values) {
  const errors = {};

  if (values.nombre.length < 3) {
    errors.nombre = 'El nombre debe tener al menos 3 caracteres.';
  }

  if (values.username.length < 3) {
    errors.username = 'El usuario debe tener al menos 3 caracteres.';
  } else if (!USERNAME_PATTERN.test(values.username)) {
    errors.username = 'Solo letras, números, punto, guion o guion bajo (sin espacios).';
  }

  if (values.password.length < 6) {
    errors.password = 'La contraseña debe tener al menos 6 caracteres.';
  }

  if (values.password2 !== values.password) {
    errors.password2 = 'Las contraseñas no coinciden.';
  }

  return errors;
}

/* ---------- Funciones de apoyo ---------- */

function showFieldErrors(errors) {
  Object.keys(registerFields).forEach((key) => {
    const input = registerFields[key];
    const message = errors[key];
    input.classList.toggle('is-invalid', Boolean(message));
    document.getElementById(key + 'Error').textContent = message || '';
  });
}

function showAlert(message, type) {
  formAlert.className = 'alert alert-' + type;
  formAlert.textContent = message;
}

function hideAlert() {
  formAlert.className = 'alert d-none';
}
