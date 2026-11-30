package com.jr.gestortareas.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/*
 * =========================================================================
 * Entidad Usuario
 * -------------------------------------------------------------------------
 * Se guarda en la tabla "usuarios".
 * IMPORTANTE: la contraseña NUNCA se guarda en texto plano. Antes de
 * guardarla, AuthService la convierte en un "hash" con BCrypt
 * (ver sección 5.2 de la guía de estudio).
 *
 * Esta entidad no se devuelve directamente como JSON (llevaría el hash de
 * la contraseña). Para responder usamos el DTO UsuarioResponse.
 * =========================================================================
 */
@Entity
@Table(name = "usuarios")
public class Usuario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Nombre para mostrar en la pantalla, ej: "Juan Ramos"
    @Column(nullable = false, length = 60)
    private String nombre;

    // unique = true: MySQL no permite dos usuarios con el mismo username.
    @Column(nullable = false, unique = true, length = 40)
    private String username;

    // Aquí se guarda el HASH de BCrypt (unos 60 caracteres), no la contraseña.
    @Column(nullable = false, length = 100)
    private String password;

    // EnumType.STRING guarda el texto "USER" en vez de un número (0).
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Rol rol;

    public Usuario() {
    }

    // ---------------- Getters y setters ----------------

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getNombre() {
        return nombre;
    }

    public void setNombre(String nombre) {
        this.nombre = nombre;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public Rol getRol() {
        return rol;
    }

    public void setRol(Rol rol) {
        this.rol = rol;
    }
}
