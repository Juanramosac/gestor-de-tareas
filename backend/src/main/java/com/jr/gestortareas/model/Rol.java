package com.jr.gestortareas.model;

/*
 * Rol del usuario. Un "enum" es un tipo con un conjunto FIJO de valores
 * (ver sección 1.14 de la guía de estudio). Así nadie puede guardar un rol
 * mal escrito como "admn".
 *
 * Por ahora todos los usuarios que se registran son USER. ADMIN queda
 * listo por si más adelante se agregan permisos especiales.
 */
public enum Rol {
    USER,
    ADMIN
}
