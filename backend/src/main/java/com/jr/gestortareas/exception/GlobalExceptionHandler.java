package com.jr.gestortareas.exception;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.HashMap;
import java.util.Map;

/*
 * =========================================================================
 * Manejador global de errores
 * -------------------------------------------------------------------------
 * @RestControllerAdvice: esta clase "vigila" a todos los controladores.
 * Cuando un controlador lanza un error, Spring busca aquí un método con
 * @ExceptionHandler para ese tipo de error y devuelve su respuesta.
 *
 * Todas las respuestas de error tienen la misma forma, para que el frontend
 * las lea siempre igual:
 *   {
 *     "message": "Texto general del error",
 *     "errors":  { "name": "El nombre es obligatorio.", ... }   <- opcional
 *   }
 * =========================================================================
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    /** 400: falló @Valid (un campo vacío, demasiado largo, estado inválido...). */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> handleValidation(MethodArgumentNotValidException ex) {
        // Juntamos los errores por campo: { "name": "mensaje", "status": "mensaje" }
        Map<String, String> fieldErrors = new HashMap<>();
        for (FieldError error : ex.getBindingResult().getFieldErrors()) {
            fieldErrors.put(error.getField(), error.getDefaultMessage());
        }

        Map<String, Object> body = new HashMap<>();
        body.put("message", "Hay datos inválidos en el formulario.");
        body.put("errors", fieldErrors);
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(body);
    }

    /** 400: el JSON está mal escrito o una fecha no tiene formato AAAA-MM-DD. */
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, Object>> handleBadJson(HttpMessageNotReadableException ex) {
        Map<String, Object> body = new HashMap<>();
        body.put("message", "El JSON enviado no es válido. Revisa el formato (fechas: AAAA-MM-DD).");
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(body);
    }

    /** 404: se pidió, editó o eliminó una tarea que no existe. */
    @ExceptionHandler(TaskNotFoundException.class)
    public ResponseEntity<Map<String, Object>> handleNotFound(TaskNotFoundException ex) {
        Map<String, Object> body = new HashMap<>();
        body.put("message", ex.getMessage());
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(body);
    }

    /**
     * 401: usuario o contraseña incorrectos en el login.
     * Por seguridad NO decimos cuál de los dos falló: así nadie puede
     * averiguar qué usernames existen.
     */
    @ExceptionHandler(BadCredentialsException.class)
    public ResponseEntity<Map<String, Object>> handleBadCredentials(BadCredentialsException ex) {
        Map<String, Object> body = new HashMap<>();
        body.put("message", "Usuario o contraseña incorrectos.");
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(body);
    }

    /** 409: el username ya está registrado. */
    @ExceptionHandler(UsernameAlreadyExistsException.class)
    public ResponseEntity<Map<String, Object>> handleUsernameExists(UsernameAlreadyExistsException ex) {
        // También lo ponemos en "errors.username" para mostrarlo bajo ese input.
        Map<String, String> fieldErrors = new HashMap<>();
        fieldErrors.put("username", ex.getMessage());

        Map<String, Object> body = new HashMap<>();
        body.put("message", ex.getMessage());
        body.put("errors", fieldErrors);
        return ResponseEntity.status(HttpStatus.CONFLICT).body(body);
    }
}
