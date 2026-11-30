package com.jr.gestortareas.repository;

import com.jr.gestortareas.model.Task;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

/*
 * =========================================================================
 * Repositorio de tareas
 * -------------------------------------------------------------------------
 * Al extender JpaRepository, Spring crea por nosotros los métodos comunes:
 *   findAll(), findById(id), save(task), delete(task), deleteById(id)...
 *
 * <Task, Long> significa: "guarda objetos Task y su id es de tipo Long".
 *
 * Además declaramos "métodos derivados" (sección 3.5 de la guía): Spring
 * lee el NOMBRE del método y arma el SQL. "Owner_Username" significa
 * "entra al dueño (owner) y mira su username".
 * =========================================================================
 */
public interface TaskRepository extends JpaRepository<Task, Long> {

    // SELECT t.* FROM tasks t JOIN usuarios u ON t.usuario_id = u.id
    // WHERE u.username = ? ORDER BY t.due_date ASC
    List<Task> findByOwner_UsernameOrderByDueDateAsc(String username);

    // Igual, pero buscando UNA tarea por id que además sea de ese usuario.
    // Si la tarea existe pero es de otra persona, devuelve vacío (-> 404).
    Optional<Task> findByIdAndOwner_Username(Long id, String username);
}
