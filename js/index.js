'use strict';

/* =========================================================================
 * Gestor de tareas JR — Lógica de la interfaz (página del tablero)
 * -------------------------------------------------------------------------
 * Ahora las tareas vienen del backend. Por eso:
 * - Las funciones que guardan o cargan datos son "async" y usan "await".
 * - Cada llamada al servidor va dentro de try/catch: si el servidor
 *   rechaza algo (400, 404...) o está apagado, mostramos el error al
 *   usuario en vez de que la página se rompa.
 * ========================================================================= */

/* ---------- 0. Proteger la página: sin sesión, al login ---------- */
if (!isLoggedIn()) {
  window.location.href = 'login.html';
}

/* ---------- Referencias al DOM ---------- */
const form = document.getElementById('taskForm');
const formTitle = document.getElementById('formTitle');
const editingBadge = document.getElementById('editingBadge');
const saveBtn = document.getElementById('saveBtn');
const cancelBtn = document.getElementById('cancelBtn');
const board = document.getElementById('taskBoard');
const userName = document.getElementById('userName');
const logoutBtn = document.getElementById('logoutBtn');

// Campo del modelo -> <input> del formulario
const fields = {
  name: document.getElementById('taskName'),
  description: document.getElementById('taskDescription'),
  assignedTo: document.getElementById('taskAssignedTo'),
  dueDate: document.getElementById('taskDueDate'),
  status: document.getElementById('taskStatus'),
};

/* ---------- Estado de la app ---------- */
const taskManager = new TaskManager(api); // "api" viene de api.js
let editingId = null; // null = creando, número = editando esa tarea

// Si el servidor gratuito estaba dormido, api.js lo despierta y nos avisa.
// (Un toast no borra el tablero ni el formulario que estés llenando.)
api.alDespertar = () => {
  showToast('Despertando el servidor gratuito... puede tardar hasta 2 minutos.');
};

/* ---------- Al cargar la página ---------- */
// DOMContentLoaded = el HTML ya está listo. Entonces pedimos las tareas.
document.addEventListener('DOMContentLoaded', () => {
  const usuario = getUsuario();
  if (usuario) {
    userName.textContent = usuario.nombre;
  }
  loadBoard();
});

/** Pide las tareas al backend y pinta el tablero. */
async function loadBoard() {
  showBoardMessage('Cargando tus tareas... Si el servidor estaba dormido, puede tardar hasta 2 minutos.');
  try {
    await taskManager.load();
    renderBoard();
  } catch (error) {
    showBoardMessage(error.message, true);
  }
}

/* ---------- Eventos ---------- */

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  // 1) Validación en el navegador (rápida, sin ir al servidor).
  const values = readForm();
  const original = editingId !== null ? taskManager.getTaskById(editingId) : null;
  const errors = validateTaskForm(values, { originalDueDate: original ? original.dueDate : undefined });

  showErrors(errors);
  if (Object.keys(errors).length > 0) {
    focusFirstError(errors);
    return;
  }

  // 2) Enviamos al backend. Mientras tanto, desactivamos el botón para
  //    que no se envíe dos veces.
  setSaving(true);
  try {
    if (editingId !== null) {
      await taskManager.updateTask(editingId, values);
      showToast(`Tarea "${values.name}" actualizada.`);
    } else {
      await taskManager.addTask(values.name, values.description, values.assignedTo, values.dueDate, values.status);
      showToast(`Tarea "${values.name}" creada.`);
    }
    // 3) Solo si el servidor respondió bien, limpiamos y repintamos.
    resetForm();
    renderBoard();
  } catch (error) {
    // El servidor también valida (sección "validaciones en ambas capas").
    // Sus errores por campo usan los mismos nombres que nuestros inputs.
    showErrors(error.errors);
    focusFirstError(error.errors);
    showToast(error.message, true);
  } finally {
    setSaving(false);
  }
});

cancelBtn.addEventListener('click', () => {
  resetForm();
  renderBoard();
});

logoutBtn.addEventListener('click', () => {
  clearSession();
  window.location.href = 'login.html';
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
board.addEventListener('click', async (event) => {
  // Botón "Reintentar" del mensaje de error del tablero.
  if (event.target.closest('#retryBtn')) {
    loadBoard();
    return;
  }

  const card = event.target.closest('.task-card');
  if (!card) return;
  const id = Number(card.dataset.taskId);

  if (event.target.closest('.btn-delete')) {
    await deleteTask(id);
  } else if (event.target.closest('.btn-done')) {
    await markTaskAsDone(id);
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

/** Muestra un mensaje en lugar del tablero (cargando o error). */
function showBoardMessage(message, isError = false) {
  let extra = '';
  if (isError) {
    extra = '<div><button type="button" id="retryBtn" class="btn btn-sm btn-light mt-2">Reintentar</button></div>';
  }
  const spinner = isError ? '' : '<span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>';

  board.innerHTML = `
    <div class="col-12">
      <div class="board-message ${isError ? 'is-error' : ''}" role="status">
        ${spinner}<span>${escapeHtml(message)}</span>
        ${extra}
      </div>
    </div>`;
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

/** Desactiva el botón mientras se guarda, para evitar dobles envíos. */
function setSaving(isSaving) {
  saveBtn.disabled = isSaving;
  if (isSaving) {
    saveBtn.textContent = 'Guardando...';
  } else {
    saveBtn.textContent = editingId !== null ? 'Actualizar' : 'Guardar';
  }
}

async function markTaskAsDone(id) {
  try {
    const task = await taskManager.markAsDone(id);
    if (editingId === id) resetForm();
    renderBoard();
    showToast(`Tarea "${task.name}" marcada como hecha.`);
  } catch (error) {
    showToast(error.message, true);
  }
}

async function deleteTask(id) {
  const task = taskManager.getTaskById(id);
  if (!task) return;
  if (!window.confirm(`¿Eliminar la tarea "${task.name}"?`)) return;

  try {
    await taskManager.deleteTask(id);
    if (editingId === id) resetForm();
    renderBoard();
    showToast(`Tarea "${task.name}" eliminada.`);
  } catch (error) {
    showToast(error.message, true);
  }
}

function showErrors(errors) {
  Object.keys(fields).forEach((key) => setFieldError(key, errors[key]));
}

function focusFirstError(errors) {
  const firstInvalid = Object.keys(fields).find((key) => errors[key]);
  if (firstInvalid) fields[firstInvalid].focus();
}

function setFieldError(key, message) {
  const input = fields[key];
  const feedback = document.getElementById(`${input.id}Error`);
  input.classList.toggle('is-invalid', Boolean(message));
  feedback.textContent = message || '';
}

/** Aviso flotante. isError = true lo pinta en rojo. */
function showToast(message, isError = false) {
  const toast = document.getElementById('appToast');
  document.getElementById('appToastBody').textContent = message;
  toast.classList.toggle('is-error', isError);
  if (window.bootstrap) {
    bootstrap.Toast.getOrCreateInstance(toast, { delay: isError ? 5000 : 2500 }).show();
  }
}
