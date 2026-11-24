'use strict';

/* =========================================================================
 * Gestor de tareas JR — Modelo de datos (clase TaskManager)
 * -------------------------------------------------------------------------
 * - Guarda las tareas en memoria (this.tasks).
 * - Cada operación que modifica datos (agregar, actualizar, asignar,
 *   eliminar) llama a save(), así LocalStorage siempre está sincronizado.
 * - El "storage" se inyecta por el constructor: en la app es
 *   window.localStorage y en las pruebas es un storage falso en memoria.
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
   * @param {Storage|null} storage  window.localStorage o un objeto con getItem/setItem.
   * @param {string} storageKey     clave bajo la que se guardan los datos.
   */
  constructor(storage = null, storageKey = 'gestorTareasJR') {
    this.storage = storage;
    this.storageKey = storageKey;
    this.tasks = [];
    this.currentId = 0;
  }

  /* ---------------- Operaciones CRUD ---------------- */

  addTask(name, description, assignedTo, dueDate, status = 'PENDIENTE') {
    this.currentId += 1;
    const task = { id: this.currentId, name, description, assignedTo, dueDate, status };
    this.tasks.push(task);
    this.save();
    return task;
  }

  getTaskById(id) {
    return this.tasks.find((task) => task.id === Number(id)) || null;
  }

  /** Actualiza solo los campos permitidos (el id nunca cambia). */
  updateTask(id, changes) {
    const task = this.getTaskById(id);
    if (!task) return null;

    ['name', 'description', 'assignedTo', 'dueDate', 'status'].forEach((field) => {
      if (changes[field] !== undefined) task[field] = changes[field];
    });
    this.save();
    return task;
  }

  deleteTask(id) {
    const previousLength = this.tasks.length;
    this.tasks = this.tasks.filter((task) => task.id !== Number(id));
    const wasDeleted = this.tasks.length < previousLength;
    if (wasDeleted) this.save();
    return wasDeleted;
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

  /* ---------------- Persistencia (LocalStorage) ---------------- */

  save() {
    if (!this.storage) return;
    const data = { currentId: this.currentId, tasks: this.tasks };
    this.storage.setItem(this.storageKey, JSON.stringify(data));
  }

  /** Carga las tareas guardadas. Devuelve true si había datos. */
  load() {
    if (!this.storage) return false;
    const raw = this.storage.getItem(this.storageKey);
    if (!raw) return false;

    try {
      const data = JSON.parse(raw);
      this.tasks = Array.isArray(data.tasks) ? data.tasks : [];
      const maxId = this.tasks.reduce((max, task) => Math.max(max, task.id), 0);
      this.currentId = Math.max(Number(data.currentId) || 0, maxId);
      return true;
    } catch (error) {
      console.warn('Datos guardados corruptos, se ignoran.', error);
      return false;
    }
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
