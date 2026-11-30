package com.jr.gestortareas.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/*
 * =========================================================================
 * DTO = "Data Transfer Object" (ver sección 4.5 de la guía de estudio).
 * Es una clase que solo sirve para TRANSPORTAR datos entre el frontend y
 * el backend. Así no exponemos la entidad Usuario (que tiene el hash de la
 * contraseña) ni dejamos que el cliente mande campos como "rol".
 *
 * Usamos un "record" (Java 16+): una clase corta e inmutable. Java crea
 * solo el constructor y los métodos nombre(), username(), password().
 *
 * JSON que recibe:  { "nombre": "Juan Ramos", "username": "juanr", "password": "secreto123" }
 * =========================================================================
 */
public record RegisterRequest(

        @NotBlank(message = "Escribe tu nombre.")
        @Size(min = 3, max = 60, message = "El nombre debe tener entre 3 y 60 caracteres.")
        String nombre,

        // Solo letras, números, punto, guion y guion bajo (sin espacios).
        @NotBlank(message = "Escribe un nombre de usuario.")
        @Size(min = 3, max = 40, message = "El usuario debe tener entre 3 y 40 caracteres.")
        @Pattern(regexp = "^[A-Za-z0-9._-]+$", message = "El usuario solo puede tener letras, números, punto, guion o guion bajo (sin espacios).")
        String username,

        @NotBlank(message = "Escribe una contraseña.")
        @Size(min = 6, max = 72, message = "La contraseña debe tener entre 6 y 72 caracteres.")
        String password
) {
}
