'use strict';

/* =========================================================================
 * Gestor de tareas JR — Modelo de datos (clase TaskManager)
 * -------------------------------------------------------------------------
 * - Las tareas se guardan en MySQL a través del backend (Spring Boot).
 * - this.tasks es solo una COPIA en memoria para poder pintar el tablero
 *   rápido, sin pedir todo al servidor cada vez.
 * - Cada operación que modifica datos llama primero al backend y SOLO si el
 *   servidor responde bien actualiza la copia en memoria.
 * - La "api" se inyecta por el constructor: en la app es el objeto api de
 *   api.js y en las pruebas es una API falsa en memoria.
 * - Los métodos que hablan con el servidor son async: devuelven una Promesa
 *   y se usan con await (ej: await taskManager.addTask(...)).
 * ========================================================================= */

const STATUSES = ['PENDIENTE', 'EN PROGRESO', 'REVISIÓN', 'HECHO'];

const STATUS_BADGES = {
  'PENDIENTE': 'badge-pendiente',
  'EN PROGRESO': 'badge-en-progreso',
  'REVISIÓN': 'badge-revision',
  'HECHO': 'badge-hecho',
};

/** Evita que un texto del usuario se interprete como HTML (XSS). */
function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Fecha de hoy en formato AAAA-MM-DD (hora local, igual que <input type="date">). */
function todayIso() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/** "2026-11-23" -> "23/11/2026" */
function formatDate(isoDate) {
  const [year, month, day] = isoDate.split('-');
  return `${day}/${month}/${year}`;
}

/** Devuelve el HTML de una tarjeta de tarea. */
function createTaskHtml(task) {
  const isOverdue = task.status !== 'HECHO' && task.dueDate < todayIso();
  const doneButton = task.status !== 'HECHO'
    ? '<button type="button" class="btn btn-sm btn-outline-navy btn-done" title="Marcar como hecha">Hecho</button>'
    : '';

  return `
    <li class="list-group-item task-card" data-task-id="${task.id}" data-status="${escapeHtml(task.status)}"
        tabindex="0" role="button" aria-label="Editar tarea ${escapeHtml(task.name)}">
      <div class="d-flex justify-content-between align-items-start gap-2 mb-1">
        <h4 class="h6 mb-0 task-name">${escapeHtml(task.name)}</h4>
        <span class="badge ${STATUS_BADGES[task.status] || 'text-bg-light'} task-status">${escapeHtml(task.status)}</span>
      </div>
      <p class="small text-body-secondary mb-2 task-description">${escapeHtml(task.description)}</p>
      <ul class="list-unstyled small mb-2">
        <li><strong>Asignado a:</strong> <span class="task-assigned">${escapeHtml(task.assignedTo)}</span></li>
        <li class="${isOverdue ? 'text-danger fw-semibold' : ''}">
          <strong>Fecha de entrega:</strong> <span class="task-due">${formatDate(task.dueDate)}</span>${isOverdue ? ' · vencida' : ''}
        </li>
      </ul>
      <div class="d-flex gap-2 justify-content-end">
        ${doneButton}
        <button type="button" class="btn btn-sm btn-outline-gray-danger btn-delete" title="Eliminar tarea">Eliminar</button>
      </div>
    </li>`;
}

class TaskManager {
  /**
   * @param {object} api  objeto con getTasks, createTask, updateTask y deleteTask
   *                      (el de api.js, o uno falso en las pruebas).
   */
  constructor(api) {
    this.api = api;
    this.tasks = [];
  }

  /* ---------------- Cargar desde el servidor ---------------- */

  /** Pide al backend las tareas del usuario (GET /api/tasks). */
  async load() {
    this.tasks = await this.api.getTasks();
    return this.tasks;
  }

  /* ---------------- Operaciones CRUD ---------------- */

  /** Crea la tarea en el backend (POST) y la agrega a la copia local. */
  async addTask(name, description, assignedTo, dueDate, status = 'PENDIENTE') {
    // El id NO lo inventamos aquí: lo genera MySQL y viene en la respuesta.
    const created = await this.api.createTask({ name, description, assignedTo, dueDate, status });
    this.tasks.push(created);
    return created;
  }

  getTaskById(id) {
    return this.tasks.find((task) => task.id === Number(id)) || null;
  }

  /**
   * Actualiza una tarea (PUT). Solo cambia los campos permitidos; el id
   * nunca cambia. Devuelve null si la tarea no existe.
   */
  async updateTask(id, changes) {
    const task = this.getTaskById(id);
    if (!task) return null;

    // El backend pide la tarea COMPLETA en el PUT: partimos de la actual
    // y le aplicamos solo los cambios permitidos.
    const data = {
      name: task.name,
      description: task.description,
      assignedTo: task.assignedTo,
      dueDate: task.dueDate,
      status: task.status,
    };
    ['name', 'description', 'assignedTo', 'dueDate', 'status'].forEach((field) => {
      if (changes[field] !== undefined) data[field] = changes[field];
    });

    const updated = await this.api.updateTask(task.id, data);

    // Reemplazamos la tarea vieja por la que devolvió el servidor.
    const index = this.tasks.indexOf(task);
    this.tasks[index] = updated;
    return updated;
  }

  /** Elimina la tarea (DELETE). Devuelve false si no existe. */
  async deleteTask(id) {
    const task = this.getTaskById(id);
    if (!task) return false;

    await this.api.deleteTask(task.id);
    this.tasks = this.tasks.filter((t) => t.id !== task.id);
    return true;
  }

  assignTo(id, person) {
    return this.updateTask(id, { assignedTo: person });
  }

  markAsDone(id) {
    return this.updateTask(id, { status: 'HECHO' });
  }

  getTasksByStatus(status) {
    return this.tasks
      .filter((task) => task.status === status)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }

  /* ---------------- Render ---------------- */

  /** Pinta una columna (list-group) por cada estado dentro de `container`. */
  render(container) {
    container.innerHTML = STATUSES.map((status) => {
      const tasks = this.getTasksByStatus(status);
      const cards = tasks.length
        ? tasks.map(createTaskHtml).join('')
        : '<li class="list-group-item text-center text-body-secondary small empty-state">Sin tareas</li>';

      return `
        <div class="col-12 col-md-6 col-xl-3">
          <div class="board-column h-100">
            <h3 class="fw-bold text-uppercase d-flex justify-content-between align-items-center mb-3">
              ${status}
              <span class="badge rounded-pill ${STATUS_BADGES[status]}">${tasks.length}</span>
            </h3>
            <ul class="list-group task-list" data-status="${status}">${cards}</ul>
          </div>
        </div>`;
    }).join('');
  }
}
