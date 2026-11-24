'use strict';

/* =========================================================================
 * Gestor de tareas JR — Lógica de la interfaz
 * ========================================================================= */

/* ---------- Referencias al DOM ---------- */
const form = document.getElementById('taskForm');
const formTitle = document.getElementById('formTitle');
const editingBadge = document.getElementById('editingBadge');
const saveBtn = document.getElementById('saveBtn');
const cancelBtn = document.getElementById('cancelBtn');
const board = document.getElementById('taskBoard');

// Campo del modelo -> <input> del formulario
const fields = {
  name: document.getElementById('taskName'),
  description: document.getElementById('taskDescription'),
  assignedTo: document.getElementById('taskAssignedTo'),
  dueDate: document.getElementById('taskDueDate'),
  status: document.getElementById('taskStatus'),
};

/* ---------- Estado de la app ---------- */
const taskManager = new TaskManager(getStorage());
let editingId = null; // null = creando, número = editando esa tarea

// Primera carga: si hay tareas en LocalStorage se usan; si no, se crean 5 de ejemplo.
if (!taskManager.load()) {
  seedSampleTasks(taskManager);
}
renderBoard();

/* ---------- Eventos ---------- */

form.addEventListener('submit', (event) => {
  event.preventDefault();

  const values = readForm();
  const original = editingId !== null ? taskManager.getTaskById(editingId) : null;
  const errors = validateTaskForm(values, { originalDueDate: original ? original.dueDate : undefined });

  showErrors(errors);
  if (Object.keys(errors).length > 0) {
    const firstInvalid = Object.keys(fields).find((key) => errors[key]);
    fields[firstInvalid].focus();
    return;
  }

  if (editingId !== null) {
    taskManager.updateTask(editingId, values);
    showToast(`Tarea "${values.name}" actualizada.`);
  } else {
    taskManager.addTask(values.name, values.description, values.assignedTo, values.dueDate, values.status);
    showToast(`Tarea "${values.name}" creada.`);
  }

  resetForm();
  renderBoard();
});

cancelBtn.addEventListener('click', () => {
  resetForm();
  renderBoard();
});

// Al corregir un campo con error, se vuelve a validar solo ese campo.
Object.entries(fields).forEach(([key, input]) => {
  const eventName = input.tagName === 'SELECT' || input.type === 'date' ? 'change' : 'input';
  input.addEventListener(eventName, () => {
    if (!input.classList.contains('is-invalid')) return;
    const original = editingId !== null ? taskManager.getTaskById(editingId) : null;
    const errors = validateTaskForm(readForm(), { originalDueDate: original ? original.dueDate : undefined });
    setFieldError(key, errors[key]);
  });
});

// Delegación de eventos: un solo listener para todas las tarjetas.
board.addEventListener('click', (event) => {
  const card = event.target.closest('.task-card');
  if (!card) return;
  const id = Number(card.dataset.taskId);

  if (event.target.closest('.btn-delete')) {
    deleteTask(id);
  } else if (event.target.closest('.btn-done')) {
    const task = taskManager.markAsDone(id);
    if (editingId === id) resetForm();
    renderBoard();
    showToast(`Tarea "${task.name}" marcada como hecha.`);
  } else {
    startEditing(id);
  }
});

board.addEventListener('keydown', (event) => {
  const card = event.target.closest('.task-card');
  if (card && event.target === card && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault();
    startEditing(Number(card.dataset.taskId));
  }
});

/* ---------- Funciones de la UI ---------- */

function renderBoard() {
  taskManager.render(board);
  if (editingId !== null) {
    const card = board.querySelector(`[data-task-id="${editingId}"]`);
    if (card) card.classList.add('is-editing');
  }
}

function readForm() {
  return {
    name: fields.name.value.trim(),
    description: fields.description.value.trim(),
    assignedTo: fields.assignedTo.value.trim(),
    dueDate: fields.dueDate.value,
    status: fields.status.value,
  };
}

/** Carga la tarea en el formulario y cambia el botón a "Actualizar". */
function startEditing(id) {
  const task = taskManager.getTaskById(id);
  if (!task) return;

  editingId = id;
  Object.keys(fields).forEach((key) => {
    fields[key].value = task[key];
  });
  showErrors({});

  formTitle.textContent = 'Editar tarea';
  saveBtn.textContent = 'Actualizar';
  saveBtn.classList.replace('btn-primary', 'btn-update');
  cancelBtn.classList.remove('d-none');
  editingBadge.classList.remove('d-none');

  renderBoard();
  form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  fields.name.focus({ preventScroll: true });
}

/** Vacía el formulario y vuelve el botón a "Guardar". */
function resetForm() {
  editingId = null;
  form.reset();
  showErrors({});

  formTitle.textContent = 'Nueva tarea';
  saveBtn.textContent = 'Guardar';
  saveBtn.classList.replace('btn-update', 'btn-primary');
  cancelBtn.classList.add('d-none');
  editingBadge.classList.add('d-none');
}

function deleteTask(id) {
  const task = taskManager.getTaskById(id);
  if (!task) return;
  if (!window.confirm(`¿Eliminar la tarea "${task.name}"?`)) return;

  taskManager.deleteTask(id);
  if (editingId === id) resetForm();
  renderBoard();
  showToast(`Tarea "${task.name}" eliminada.`);
}

function showErrors(errors) {
  Object.keys(fields).forEach((key) => setFieldError(key, errors[key]));
}

function setFieldError(key, message) {
  const input = fields[key];
  const feedback = document.getElementById(`${input.id}Error`);
  input.classList.toggle('is-invalid', Boolean(message));
  feedback.textContent = message || '';
}

function showToast(message) {
  document.getElementById('appToastBody').textContent = message;
  if (window.bootstrap) {
    bootstrap.Toast.getOrCreateInstance(document.getElementById('appToast'), { delay: 2500 }).show();
  }
}

/** localStorage puede no estar disponible (modo privado estricto, etc.). */
function getStorage() {
  try {
    const testKey = '__gestorTareasJR_test__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    return window.localStorage;
  } catch (error) {
    console.warn('LocalStorage no disponible: las tareas no se guardarán.', error);
    return null;
  }
}

/** Tareas de ejemplo: solo se crean la primera vez (cuando LocalStorage está vacío). */
function seedSampleTasks(manager) {
  const inDays = (days) => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
  };

  manager.addTask('Diseñar wireframes', 'Bocetar la pantalla principal con el formulario y el tablero de tareas.', 'Laura Gómez', inDays(1), 'HECHO');
  manager.addTask('Maquetar con Bootstrap', 'Pasar los wireframes a HTML usando el grid y los componentes de Bootstrap.', 'Carlos Pérez', inDays(2), 'REVISIÓN');
  manager.addTask('Crear clase TaskManager', 'Implementar agregar, actualizar, eliminar y asignar tareas.', 'María López', inDays(3), 'EN PROGRESO');
  manager.addTask('Persistir en LocalStorage', 'Guardar y cargar las tareas para que no se pierdan al cerrar el navegador.', 'Andrés Díaz', inDays(5), 'PENDIENTE');
  manager.addTask('Escribir pruebas unitarias', 'Pruebas con Mocha y Chai para TaskManager y la interfaz.', 'Sofía Martín', inDays(7), 'PENDIENTE');
}
