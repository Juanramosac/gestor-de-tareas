package com.jr.gestortareas.exception;

/*
 * Error propio: "no existe una tarea con ese id".
 * Lo lanzamos en TaskService y lo atrapa GlobalExceptionHandler,
 * que lo convierte en una respuesta 404 Not Found.
 *
 * Extiende RuntimeException para no tener que escribir "throws" en
 * cada método que lo use.
 */
public class TaskNotFoundException extends RuntimeException {

    public TaskNotFoundException(Long id) {
        super("No existe una tarea con id " + id + ".");
    }
}
