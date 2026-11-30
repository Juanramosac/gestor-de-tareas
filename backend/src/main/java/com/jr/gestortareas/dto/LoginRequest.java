package com.jr.gestortareas.dto;

import jakarta.validation.constraints.NotBlank;

/*
 * DTO de entrada para iniciar sesión.
 * JSON que recibe:  { "username": "juanr", "password": "secreto123" }
 *
 * Aquí solo revisamos que no vengan vacíos. Si la contraseña es correcta
 * o no, lo decide Spring Security en AuthService.login().
 */
public record LoginRequest(

        @NotBlank(message = "Escribe tu usuario.")
        String username,

        @NotBlank(message = "Escribe tu contraseña.")
        String password
) {
}
