package com.jr.gestortareas.service;

import com.jr.gestortareas.exception.TaskNotFoundException;
import com.jr.gestortareas.model.Task;
import com.jr.gestortareas.model.Usuario;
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
 *
 * Cada método recibe el "username" del usuario que hizo la petición (viene
 * del token JWT). Así cada persona solo ve y cambia SUS propias tareas.
 * =========================================================================
 */
@Service
public class TaskService {

    private final TaskRepository taskRepository;
    private final AuthService authService;

    // Inyección de dependencias: Spring crea estos objetos y nos los pasa
    // por el constructor. Nosotros nunca escribimos "new TaskRepository()".
    public TaskService(TaskRepository taskRepository, AuthService authService) {
        this.taskRepository = taskRepository;
        this.authService = authService;
    }

    /** Devuelve las tareas del usuario, ordenadas por fecha de entrega. */
    public List<Task> findAll(String username) {
        return taskRepository.findByOwner_UsernameOrderByDueDateAsc(username);
    }

    /**
     * Busca una tarea del usuario por id.
     * Si no existe (o es de otra persona), lanza TaskNotFoundException (404).
     */
    public Task findById(Long id, String username) {
        Task task = taskRepository.findByIdAndOwner_Username(id, username).orElse(null);
        if (task == null) {
            throw new TaskNotFoundException(id);
        }
        return task;
    }

    /** Crea una tarea nueva que pertenece al usuario. */
    public Task create(Task task, String username) {
        // El dueño lo decide el SERVIDOR (por el token), nunca el JSON.
        Usuario owner = authService.findUsuario(username);
        task.setOwner(owner);

        // Ponemos el id en null para que MySQL genere uno nuevo, aunque el
        // cliente haya enviado un id en el JSON.
        task.setId(null);
        return taskRepository.save(task);
    }

    /**
     * Actualiza una tarea existente con los datos de "changes".
     * @param id       id de la tarea que se quiere editar
     * @param changes  datos nuevos que llegaron en el JSON
     * @param username usuario que hace la petición
     */
    public Task update(Long id, Task changes, String username) {
        // 1) Buscamos la tarea guardada (si no existe o no es suya: 404).
        Task existing = findById(id, username);

        // 2) Copiamos los datos nuevos campo por campo.
        //    El id y el dueño NO se copian: la tarea que se edita es la de
        //    la URL (/api/tasks/{id}), aunque el JSON traiga otro id.
        existing.setName(changes.getName());
        existing.setDescription(changes.getDescription());
        existing.setAssignedTo(changes.getAssignedTo());
        existing.setDueDate(changes.getDueDate());
        existing.setStatus(changes.getStatus());

        // 3) Guardamos. Como "existing" ya tiene id, save() hace un UPDATE.
        return taskRepository.save(existing);
    }

    /** Elimina una tarea del usuario. Si no existe, lanza TaskNotFoundException (404). */
    public void delete(Long id, String username) {
        Task existing = findById(id, username);
        taskRepository.delete(existing);
    }
}
