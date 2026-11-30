package com.jr.gestortareas.repository;

import com.jr.gestortareas.model.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

/*
 * Repositorio de usuarios.
 * Además de los métodos de JpaRepository, declaramos dos "métodos derivados":
 * Spring lee el NOMBRE del método y arma el SQL solo.
 *   findByUsername("juan")   -> SELECT * FROM usuarios WHERE username = 'juan'
 *   existsByUsername("juan") -> ¿hay algún usuario con ese username?
 *
 * Optional<Usuario> = "puede que haya un usuario o puede que no"
 * (ver sección 1.15 de la guía: Optional).
 */
public interface UsuarioRepository extends JpaRepository<Usuario, Long> {

    Optional<Usuario> findByUsername(String username);

    boolean existsByUsername(String username);
}
