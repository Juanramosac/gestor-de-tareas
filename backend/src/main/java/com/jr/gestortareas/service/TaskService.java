package com.jr.gestortareas.service;

import com.jr.gestortareas.exception.TaskNotFoundException;
import com.jr.gestortareas.model.Task;
import com.jr.gestortareas.repository.TaskRepository;
import org.springframework.stereotype.Service;

import java.util.List;

/*
 * =========================================================================
 * Servicio de tareas (la "lógica de negocio")
 * -------------------------------------------------------------------------
 * El controlador recibe la petición HTTP y le pide al servicio que haga el
 * trabajo. El servicio usa el repositorio para hablar con la base de datos.
 *
 *   Navegador --> TaskController --> TaskService --> TaskRepository --> MySQL
 *
 * Separar en capas hace que cada clase tenga UNA sola responsabilidad.
 * =========================================================================
 */
@Service
public class TaskService {

    private final TaskRepository taskRepository;

    // Inyección de dependencias: Spring crea el repositorio y nos lo pasa
    // por el constructor. Nosotros nunca escribimos "new TaskRepository()".
    public TaskService(TaskRepository taskRepository) {
        this.taskRepository = taskRepository;
    }

    /** Devuelve todas las tareas. */
    public List<Task> findAll() {
        return taskRepository.findAll();
    }

    /** Busca una tarea por id. Si no existe, lanza TaskNotFoundException (404). */
    public Task findById(Long id) {
        Task task = taskRepository.findById(id).orElse(null);
        if (task == null) {
            throw new TaskNotFoundException(id);
        }
        return task;
    }

    /** Crea una tarea nueva. */
    public Task create(Task task) {
        // Ponemos el id en null para que MySQL genere uno nuevo, aunque el
        // cliente haya enviado un id en el JSON.
        task.setId(null);
        return taskRepository.save(task);
    }

    /**
     * Actualiza una tarea existente con los datos de "changes".
     * @param id      id de la tarea que se quiere editar
     * @param changes datos nuevos que llegaron en el JSON
     */
    public Task update(Long id, Task changes) {
        // 1) Buscamos la tarea guardada (si no existe, findById lanza el 404).
        Task existing = findById(id);

        // 2) Copiamos los datos nuevos campo por campo.
        //    El id NO se copia: la tarea que se edita es la de la URL
        //    (/api/tasks/{id}), aunque el JSON traiga otro id.
        existing.setName(changes.getName());
        existing.setDescription(changes.getDescription());
        existing.setAssignedTo(changes.getAssignedTo());
        existing.setDueDate(changes.getDueDate());
        existing.setStatus(changes.getStatus());

        // 3) Guardamos. Como "existing" ya tiene id, save() hace un UPDATE.
        return taskRepository.save(existing);
    }

    /** Elimina una tarea. Si no existe, lanza TaskNotFoundException (404). */
    public void delete(Long id) {
        if (!taskRepository.existsById(id)) {
            throw new TaskNotFoundException(id);
        }
        taskRepository.deleteById(id);
    }
}
