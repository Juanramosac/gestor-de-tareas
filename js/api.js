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

/* ---------- 1b. Despertar el backend (plan gratis de SnapDeploy) ---------- */
// En el plan gratis el backend se DUERME tras ~15 min sin visitas. Dormido,
// no responde nuestra API sino una página "Waking up..." sin permiso CORS,
// así que fetch falla. Un fetch NO lo despierta: hay que avisar a SnapDeploy
// con esta URL pública (la misma que usa su página de espera).
const WAKE_URL = 'https://snapdeploy.dev/api/public/wake/gestor-tareas-api-a123d';
const WAKE_MAX_WAIT_MS = 150000; // esperamos como máximo 2,5 minutos
const WAKE_RETRY_MS = 5000;      // y reintentamos cada 5 segundos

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

  // a) Hacemos la petición. Si el servidor está apagado o dormido, fetch
  //    lanza un error; fetchDespertando() se encarga de ese caso.
  const response = await fetchDespertando(API_URL + path, options);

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

/**
 * Igual que fetch(), pero si el servidor no contesta:
 * - En tu PC: lanza el error enseguida (el backend está apagado).
 * - En SnapDeploy: avisa a la página, despierta el servidor y REINTENTA
 *   cada 5 segundos hasta que conteste (o hasta 2,5 minutos).
 *
 * Reintentar es seguro: si fetch falló, la petición nunca llegó a Spring
 * Boot, así que no se crea nada dos veces.
 */
async function fetchDespertando(url, options) {
  // 1) Primer intento normal.
  try {
    return await fetch(url, options);
  } catch (error) {
    if (IS_LOCAL) {
      throw new ApiError('No se pudo conectar con el servidor. Revisa que el backend esté encendido.', 0, {});
    }
  }

  // 2) Estamos en internet: el servidor está dormido. Avisamos a la página
  //    (si quiere mostrar un mensaje) y le pedimos a SnapDeploy que lo despierte.
  if (api.alDespertar) {
    api.alDespertar();
  }
  try {
    await fetch(WAKE_URL, { method: 'POST' });
  } catch (error) {
    // Si el aviso falla no pasa nada: igual seguimos reintentando.
  }

  // 3) Reintentamos hasta que conteste o se acabe el tiempo.
  const inicio = Date.now();
  while (Date.now() - inicio < WAKE_MAX_WAIT_MS) {
    await esperar(WAKE_RETRY_MS);
    try {
      return await fetch(url, options); // ¡despertó!
    } catch (error) {
      // Sigue arrancando: damos otra vuelta al bucle.
    }
  }

  throw new ApiError('El servidor no respondió. Recarga la página en un minuto.', 0, {});
}

/** Devuelve una Promesa que se cumple después de "ms" milisegundos. */
function esperar(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/* ---------- 5. Los endpoints del backend, uno por función ---------- */

const api = {
  // Función opcional que cada página puede asignar para mostrar
  // "Despertando el servidor..." mientras esperamos (ver login.js).
  alDespertar: null,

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
