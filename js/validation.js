'use strict';

/* =========================================================================
 * Validación del Formulario de Tareas
 * -------------------------------------------------------------------------
 * Función pura: recibe los valores y devuelve un objeto con los errores
 * ({ campo: 'mensaje' }). Si el objeto está vacío, el formulario es válido.
 * Al no tocar el DOM se puede probar fácilmente.
 * ========================================================================= */

const NAME_PATTERN = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s.'-]+$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * @param {{name, description, assignedTo, dueDate, status}} values
 * @param {{originalDueDate?: string}} options  al editar, se permite conservar
 *        la fecha original aunque ya haya pasado.
 */
function validateTaskForm(values, options = {}) {
  const errors = {};
  const name = (values.name || '').trim();
  const description = (values.description || '').trim();
  const assignedTo = (values.assignedTo || '').trim();
  const dueDate = values.dueDate || '';
  const status = values.status || '';

  // Nombre
  if (!name) {
    errors.name = 'El nombre de la tarea es obligatorio.';
  } else if (name.length < 3) {
    errors.name = 'El nombre debe tener al menos 3 caracteres.';
  } else if (name.length > 50) {
    errors.name = 'El nombre no puede superar los 50 caracteres.';
  }

  // Descripción
  if (!description) {
    errors.description = 'La descripción es obligatoria.';
  } else if (description.length < 5) {
    errors.description = 'La descripción debe tener al menos 5 caracteres.';
  } else if (description.length > 300) {
    errors.description = 'La descripción no puede superar los 300 caracteres.';
  }

  // Asignado a
  if (!assignedTo) {
    errors.assignedTo = 'Indica a quién está asignada la tarea.';
  } else if (assignedTo.length < 3) {
    errors.assignedTo = 'El nombre de la persona debe tener al menos 3 caracteres.';
  } else if (!NAME_PATTERN.test(assignedTo)) {
    errors.assignedTo = 'El nombre de la persona solo puede contener letras y espacios.';
  }

  // Fecha de entrega
  if (!dueDate) {
    errors.dueDate = 'Selecciona una fecha de entrega.';
  } else if (!DATE_PATTERN.test(dueDate) || Number.isNaN(Date.parse(dueDate))) {
    errors.dueDate = 'La fecha de entrega no es válida.';
  } else if (dueDate < todayIso() && dueDate !== options.originalDueDate) {
    errors.dueDate = 'La fecha de entrega no puede ser anterior a hoy.';
  }

  // Estado
  if (!STATUSES.includes(status)) {
    errors.status = 'Selecciona un estado: PENDIENTE, EN PROGRESO, REVISIÓN o HECHO.';
  }

  return errors;
}
