package com.jr.gestortareas.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

/*
 * =========================================================================
 * Entidad Task (Tarea)
 * -------------------------------------------------------------------------
 * Una "entidad" es una clase de Java que se guarda en la base de datos.
 * - @Entity le dice a JPA/Hibernate: "esta clase es una tabla".
 * - Cada atributo se convierte en una columna.
 * - Con ddl-auto=update, Hibernate crea la tabla "tasks" automáticamente.
 *
 * Los nombres de los atributos (name, description, assignedTo, dueDate,
 * status) son LOS MISMOS que usa el frontend en taskManager.js. Así el JSON
 * que envía JavaScript se convierte en un objeto Task sin configurar nada.
 * =========================================================================
 */
@Entity
@Table(name = "tasks")
public class Task {

    // @Id = llave primaria. IDENTITY = MySQL genera el número (1, 2, 3...).
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // @NotBlank: no puede ser null, ni "" ni solo espacios.
    // @Size: mismos límites que en validation.js del frontend.
    @NotBlank(message = "El nombre de la tarea es obligatorio.")
    @Size(min = 3, max = 50, message = "El nombre debe tener entre 3 y 50 caracteres.")
    @Column(nullable = false, length = 50)
    private String name;

    @NotBlank(message = "La descripción es obligatoria.")
    @Size(min = 5, max = 300, message = "La descripción debe tener entre 5 y 300 caracteres.")
    @Column(nullable = false, length = 300)
    private String description;

    @NotBlank(message = "Indica a quién está asignada la tarea.")
    @Size(min = 3, max = 40, message = "El nombre de la persona debe tener entre 3 y 40 caracteres.")
    @Column(name = "assigned_to", nullable = false, length = 40)
    private String assignedTo;

    // LocalDate = solo fecha (sin hora). En JSON viaja como "2026-11-30",
    // el mismo formato que usa <input type="date"> en el HTML.
    @NotNull(message = "Selecciona una fecha de entrega.")
    @Column(name = "due_date", nullable = false)
    private LocalDate dueDate;

    // @Pattern: el estado solo puede ser uno de estos 4 textos.
    @NotBlank(message = "Selecciona un estado.")
    @Pattern(regexp = "PENDIENTE|EN PROGRESO|REVISIÓN|HECHO",
             message = "El estado debe ser PENDIENTE, EN PROGRESO, REVISIÓN o HECHO.")
    @Column(nullable = false, length = 20)
    private String status;

    // Dueño de la tarea (sección 3.4 de la guía: relaciones).
    // @ManyToOne: MUCHAS tareas pertenecen a UN usuario.
    // @JoinColumn: en la tabla "tasks" se crea la columna "usuario_id"
    //              (llave foránea hacia "usuarios").
    // LAZY: el usuario solo se carga de la BD si de verdad se usa.
    // @JsonIgnore: el dueño NO se envía en el JSON (el frontend no lo necesita
    //              y así no se filtran datos del usuario).
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "usuario_id", nullable = false)
    @JsonIgnore
    private Usuario owner;

    // JPA necesita un constructor vacío para poder crear objetos al leer de la BD.
    public Task() {
    }

    // ---------------- Getters y setters ----------------
    // Spring los usa para convertir el objeto a JSON y de JSON a objeto.

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getAssignedTo() {
        return assignedTo;
    }

    public void setAssignedTo(String assignedTo) {
        this.assignedTo = assignedTo;
    }

    public LocalDate getDueDate() {
        return dueDate;
    }

    public void setDueDate(LocalDate dueDate) {
        this.dueDate = dueDate;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public Usuario getOwner() {
        return owner;
    }

    public void setOwner(Usuario owner) {
        this.owner = owner;
    }
}
