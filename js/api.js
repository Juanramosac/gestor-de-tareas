'use strict';

/* =========================================================================
 * Gestor de tareas JR — Servicio de API (todas las llamadas fetch)
 * -------------------------------------------------------------------------
 * Este archivo es el ÚNICO que habla con el backend de Spring Boot.
 * El resto del código usa el objeto "api" (api.login, api.getTasks...)
 * y no necesita saber URLs, headers ni tokens.
 *
 * Guía de estudio: sección 4.8 (el frontend con fetch) y 5.7 (flujo JWT).
 * ========================================================================= */

/* ---------- 1. ¿A qué servidor llamamos? ---------- */

// En tu PC (Live Server) el backend está en el puerto 8080.
const LOCAL_API_URL = 'http://localhost:8080';

// URL pública del backend en SnapDeploy (contenedor "gestor-tareas-api").
const PRODUCTION_API_URL = 'https://gestor-tareas-api-a123d.containers.snapdeploy.app';

// Si la página se abre desde localhost/127.0.0.1 usamos el backend local;
// si se abre desde internet (SnapDeploy), el de producción.
const IS_LOCAL = ['localhost', '127.0.0.1', ''].includes(window.location.hostname);
const API_URL = IS_LOCAL ? LOCAL_API_URL : PRODUCTION_API_URL;

/* ---------- 2. Sesión: el token se guarda en el navegador ---------- */
// Las TAREAS ya no se guardan en localStorage (viven en MySQL).
// Lo único que guardamos es la sesión: el token y los datos del usuario.

const TOKEN_KEY = 'gestorTareasJR_token';
const USER_KEY = 'gestorTareasJR_usuario';

function saveSession(authResponse) {
  localStorage.setItem(TOKEN_KEY, authResponse.token);
  localStorage.setItem(USER_KEY, JSON.stringify(authResponse.usuario));
}

function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function getUsuario() {
  const raw = localStorage.getItem(USER_KEY);
  return raw ? JSON.parse(raw) : null;
}

function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

function isLoggedIn() {
  return getToken() !== null;
}

/* ---------- 3. Error propio con el código HTTP y los errores por campo ---------- */

class ApiError extends Error {
  /**
   * @param {string} message  mensaje para mostrar al usuario
   * @param {number} status   código HTTP (0 = no hubo conexión)
   * @param {object} errors   errores por campo, ej: { name: 'Obligatorio' }
   */
  constructor(message, status, errors) {
    super(message);
    this.status = status;
    this.errors = errors || {};
  }
}

/* ---------- 4. La función que hace TODAS las peticiones ---------- */

/**
 * Hace un fetch al backend y devuelve el JSON de la respuesta.
 * - Agrega el header Authorization con el token (si hay sesión).
 * - Si el servidor responde con error (400, 401, 404...), lanza un ApiError.
 *
 * @param {string} path    ruta, ej: '/api/tasks'
 * @param {string} method  'GET', 'POST', 'PUT' o 'DELETE'
 * @param {object} body    datos a enviar como JSON (opcional)
 */
async function apiRequest(path, method = 'GET', body = null) {
  const headers = { 'Content-Type': 'application/json' };

  const token = getToken();
  if (token) {
    headers['Authorization'] = 'Bearer ' + token;
  }

  const options = { method: method, headers: headers };
  if (body !== null) {
    options.body = JSON.stringify(body); // objeto JS -> texto JSON
  }

  // a) Hacemos la petición. Si el servidor está apagado, fetch lanza un error.
  let response;
  try {
    response = await fetch(API_URL + path, options);
  } catch (error) {
    // En local: el backend está apagado. En SnapDeploy (plan gratis): el
    // servidor se duerme tras 15 min sin visitas y tarda ~1 min en despertar.
    const mensaje = IS_LOCAL
      ? 'No se pudo conectar con el servidor. Revisa que el backend esté encendido.'
      : 'El servidor está despertando (tarda hasta un minuto). Espera un momento y vuelve a intentarlo.';
    throw new ApiError(mensaje, 0, {});
  }

  // b) 204 No Content: no hay JSON que leer (por ejemplo, al eliminar).
  if (response.status === 204) {
    return null;
  }

  // c) Leemos el JSON de la respuesta (si no es JSON, queda en null).
  let data = null;
  try {
    data = await response.json();
  } catch (error) {
    data = null;
  }

  // d) response.ok es true solo para códigos 200-299.
  if (!response.ok) {
    // 401 con sesión iniciada = el token venció o es inválido: volvemos al login.
    if (response.status === 401 && token) {
      clearSession();
      window.location.href = 'login.html?expired=1';
    }

    const message = data && data.message ? data.message : 'Error ' + response.status + ' del servidor.';
    const errors = data && data.errors ? data.errors : {};
    throw new ApiError(message, response.status, errors);
  }

  return data;
}

/* ---------- 5. Los endpoints del backend, uno por función ---------- */

const api = {
  // ----- Autenticación (públicas) -----
  register(nombre, username, password) {
    return apiRequest('/api/auth/register', 'POST', { nombre, username, password });
  },

  login(username, password) {
    return apiRequest('/api/auth/login', 'POST', { username, password });
  },

  // ----- Usuario actual (necesita token) -----
  getMe() {
    return apiRequest('/api/auth/me');
  },

  // ----- Tareas (necesitan token) -----
  getTasks() {
    return apiRequest('/api/tasks');
  },

  createTask(task) {
    return apiRequest('/api/tasks', 'POST', task);
  },

  updateTask(id, task) {
    return apiRequest('/api/tasks/' + id, 'PUT', task);
  },

  deleteTask(id) {
    return apiRequest('/api/tasks/' + id, 'DELETE');
  },
};
