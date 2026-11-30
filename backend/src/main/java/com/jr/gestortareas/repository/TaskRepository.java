package com.jr.gestortareas.repository;

import com.jr.gestortareas.model.Task;
import org.springframework.data.jpa.repository.JpaRepository;

/*
 * =========================================================================
 * Repositorio de tareas
 * -------------------------------------------------------------------------
 * Es una INTERFAZ vacía... ¡y aun así funciona! Al extender JpaRepository,
 * Spring crea por nosotros los métodos más comunes:
 *   findAll()       -> SELECT * FROM tasks
 *   findById(id)    -> SELECT * FROM tasks WHERE id = ?
 *   save(task)      -> INSERT (si es nueva) o UPDATE (si ya tiene id)
 *   existsById(id)  -> ¿existe una tarea con ese id?
 *   deleteById(id)  -> DELETE FROM tasks WHERE id = ?
 *
 * <Task, Long> significa: "guarda objetos Task y su id es de tipo Long".
 * =========================================================================
 */
public interface TaskRepository extends JpaRepository<Task, Long> {
}
