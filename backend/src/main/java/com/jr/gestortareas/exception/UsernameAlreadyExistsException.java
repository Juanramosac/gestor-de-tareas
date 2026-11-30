package com.jr.gestortareas.exception;

/*
 * Error propio: alguien intenta registrarse con un username que ya existe.
 * GlobalExceptionHandler lo convierte en 409 Conflict.
 */
public class UsernameAlreadyExistsException extends RuntimeException {

    public UsernameAlreadyExistsException(String username) {
        super("El usuario \"" + username + "\" ya existe. Elige otro.");
    }
}
