package com.jr.gestortareas.dto;

import com.jr.gestortareas.model.Usuario;

/*
 * DTO de salida con los datos PÚBLICOS del usuario (sin la contraseña).
 * JSON que devuelve:  { "id": 1, "nombre": "Juan Ramos", "username": "juanr", "rol": "USER" }
 *
 * fromEntity(...) es un "método estático de fábrica": convierte la entidad
 * que viene de la base de datos en este DTO (patrón de la sección 4.5).
 */
public record UsuarioResponse(Long id, String nombre, String username, String rol) {

    public static UsuarioResponse fromEntity(Usuario usuario) {
        return new UsuarioResponse(
                usuario.getId(),
                usuario.getNombre(),
                usuario.getUsername(),
                usuario.getRol().name()   // name() convierte el enum Rol.USER en el texto "USER"
        );
    }
}
