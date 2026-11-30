package com.jr.gestortareas.dto;

/*
 * DTO de salida del registro y del login: el token y los datos del usuario
 * tal como están guardados en la base de datos.
 *
 * JSON que devuelve:
 * {
 *   "token":   "eyJhbGciOiJIUzI1NiJ9....",
 *   "usuario": { "id": 1, "nombre": "Juan Ramos", "username": "juanr", "rol": "USER" }
 * }
 */
public record AuthResponse(String token, UsuarioResponse usuario) {
}
