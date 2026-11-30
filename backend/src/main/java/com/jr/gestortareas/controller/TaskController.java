package com.jr.gestortareas.controller;

import com.jr.gestortareas.model.Task;
import com.jr.gestortareas.service.TaskService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/*
 * =========================================================================
 * Controlador REST de tareas
 * -------------------------------------------------------------------------
 * @RestController: cada método responde a una URL y lo que devuelve se
 * convierte automáticamente en JSON.
 * @RequestMapping("/api/tasks"): todas las rutas empiezan por /api/tasks.
 *
 *   GET    /api/tasks       -> lista de tareas            (200 OK)
 *   GET    /api/tasks/{id}  -> una tarea                  (200 OK / 404)
 *   POST   /api/tasks       -> crear tarea                (201 Created / 400)
 *   PUT    /api/tasks/{id}  -> actualizar tarea           (200 OK / 400 / 404)
 *   DELETE /api/tasks/{id}  -> eliminar tarea             (204 No Content / 404)
 * =========================================================================
 */
@RestController
@RequestMapping("/api/tasks")
public class TaskController {

    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    @GetMapping
    public List<Task> getAll() {
        return taskService.findAll();
    }

    // @PathVariable toma el {id} de la URL. Ej: /api/tasks/5 -> id = 5
    @GetMapping("/{id}")
    public Task getById(@PathVariable Long id) {
        return taskService.findById(id);
    }

    // @RequestBody: convierte el JSON del cuerpo de la petición en un Task.
    // @Valid: revisa las anotaciones de Task (@NotBlank, @Size...). Si algo
    //         falla, Spring NO entra al método y GlobalExceptionHandler
    //         responde 400 Bad Request.
    @PostMapping
    public ResponseEntity<Task> create(@Valid @RequestBody Task task) {
        Task created = taskService.create(task);
        // ResponseEntity nos deja elegir el código HTTP: 201 = "creado".
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public Task update(@PathVariable Long id, @Valid @RequestBody Task changes) {
        return taskService.update(id, changes);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        taskService.delete(id);
        // 204 = "hecho, y no hay nada que devolver".
        return ResponseEntity.noContent().build();
    }
}
