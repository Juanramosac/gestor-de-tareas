package com.jr.gestortareas.security;

import com.jr.gestortareas.model.Usuario;
import com.jr.gestortareas.repository.UsuarioRepository;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

/*
 * =========================================================================
 * CustomUserDetailsService (sección 5.6 de la guía)
 * -------------------------------------------------------------------------
 * Spring Security no sabe que nuestros usuarios están en la tabla
 * "usuarios". Esta clase se lo explica: cuando Spring necesita un usuario
 * (en el login o al validar un token), llama a loadUserByUsername(...).
 *
 * Devolvemos un "UserDetails": el formato de usuario que entiende Spring
 * (username + hash de la contraseña + roles).
 * =========================================================================
 */
@Service
public class CustomUserDetailsService implements UserDetailsService {

    private final UsuarioRepository usuarioRepository;

    public CustomUserDetailsService(UsuarioRepository usuarioRepository) {
        this.usuarioRepository = usuarioRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        // 1) Buscamos el usuario en MySQL.
        Usuario usuario = usuarioRepository.findByUsername(username).orElse(null);
        if (usuario == null) {
            throw new UsernameNotFoundException("No existe el usuario " + username);
        }

        // 2) Lo convertimos al formato de Spring Security.
        //    roles("USER") se guarda internamente como "ROLE_USER".
        return User.withUsername(usuario.getUsername())
                .password(usuario.getPassword())
                .roles(usuario.getRol().name())
                .build();
    }
}
