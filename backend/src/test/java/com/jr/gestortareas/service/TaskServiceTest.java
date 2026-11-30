package com.jr.gestortareas.service;

import com.jr.gestortareas.exception.TaskNotFoundException;
import com.jr.gestortareas.model.Task;
import com.jr.gestortareas.model.Usuario;
import com.jr.gestortareas.repository.TaskRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/*
 * =========================================================================
 * Pruebas UNITARIAS de TaskService (sección 6.4 de la guía de estudio)
 * -------------------------------------------------------------------------
 * - No arrancan Spring ni MySQL: son rápidas y no dependen de nada externo.
 * - @Mock crea objetos FALSOS del repositorio y del AuthService.
 * - @InjectMocks crea un TaskService REAL y le pasa esos objetos falsos.
 * - Patrón AAA: Arrange (preparar), Act (ejecutar), Assert (comprobar).
 * =========================================================================
 */
@ExtendWith(MockitoExtension.class)
class TaskServiceTest {

    @Mock
    private TaskRepository taskRepository;

    @Mock
    private AuthService authService;

    @InjectMocks
    private TaskService taskService;

    private Usuario juan;

    @BeforeEach
    void setUp() {
        juan = new Usuario();
        juan.setId(1L);
        juan.setUsername("juanr");
    }

    /** Crea una tarea de ejemplo. */
    private Task crearTarea(Long id, String name, String status) {
        Task task = new Task();
        task.setId(id);
        task.setName(name);
        task.setDescription("Descripción de prueba");
        task.setAssignedTo("Juan Ramos");
        task.setDueDate(LocalDate.of(2099, 12, 31));
        task.setStatus(status);
        task.setOwner(juan);
        return task;
    }

    @Test
    @DisplayName("create: asigna el dueño del token e ignora el id del JSON")
    void createAsignaDuenoEIgnoraId() {
        // Arrange
        Task nueva = crearTarea(99L, "Nueva", "PENDIENTE");   // el cliente "mandó" id 99
        nueva.setOwner(null);
        when(authService.findUsuario("juanr")).thenReturn(juan);
        // save() devuelve lo mismo que recibe (como si MySQL lo guardara)
        when(taskRepository.save(any(Task.class))).thenAnswer(invocacion -> invocacion.getArgument(0));

        // Act
        Task creada = taskService.create(nueva, "juanr");

        // Assert
        assertNull(creada.getId(), "el id debe quedar en null para que MySQL genere uno");
        assertEquals("juanr", creada.getOwner().getUsername());
    }

    @Test
    @DisplayName("update: copia los campos nuevos y conserva el id")
    void updateCopiaCampos() {
        // Arrange
        Task guardada = crearTarea(5L, "Original", "PENDIENTE");
        Task cambios = crearTarea(777L, "Editada", "HECHO");
        when(taskRepository.findByIdAndOwner_Username(5L, "juanr")).thenReturn(Optional.of(guardada));
        when(taskRepository.save(any(Task.class))).thenAnswer(invocacion -> invocacion.getArgument(0));

        // Act
        Task resultado = taskService.update(5L, cambios, "juanr");

        // Assert
        assertEquals(5L, resultado.getId(), "el id es el de la URL, no el del JSON");
        assertEquals("Editada", resultado.getName());
        assertEquals("HECHO", resultado.getStatus());
    }

    @Test
    @DisplayName("findById: lanza 404 si la tarea no existe o es de otro usuario")
    void findByIdLanza404() {
        when(taskRepository.findByIdAndOwner_Username(42L, "juanr")).thenReturn(Optional.empty());

        assertThrows(TaskNotFoundException.class, () -> taskService.findById(42L, "juanr"));
    }

    @Test
    @DisplayName("delete: si la tarea no existe no borra nada")
    void deleteNoBorraSiNoExiste() {
        when(taskRepository.findByIdAndOwner_Username(42L, "juanr")).thenReturn(Optional.empty());

        assertThrows(TaskNotFoundException.class, () -> taskService.delete(42L, "juanr"));
        verify(taskRepository, never()).delete(any(Task.class));
    }
}
