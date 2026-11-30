package com.jr.gestortareas.service;

import com.jr.gestortareas.dto.AuthResponse;
import com.jr.gestortareas.dto.LoginRequest;
import com.jr.gestortareas.dto.RegisterRequest;
import com.jr.gestortareas.dto.UsuarioResponse;
import com.jr.gestortareas.exception.UsernameAlreadyExistsException;
import com.jr.gestortareas.model.Rol;
import com.jr.gestortareas.model.Usuario;
import com.jr.gestortareas.repository.UsuarioRepository;
import com.jr.gestortareas.security.JwtUtil;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

/*
 * =========================================================================
 * AuthService: registro, inicio de sesión y "quién soy"
 * -------------------------------------------------------------------------
 * Igual que TaskService: el controlador recibe la petición y este servicio
 * hace el trabajo. Flujo del login en la sección 5.7 (A) de la guía.
 * =========================================================================
 */
@Service
public class AuthService {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtUtil jwtUtil;

    public AuthService(UsuarioRepository usuarioRepository,
                       PasswordEncoder passwordEncoder,
                       AuthenticationManager authenticationManager,
                       JwtUtil jwtUtil) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtUtil = jwtUtil;
    }

    /** Crea un usuario nuevo y devuelve su token (queda con la sesión iniciada). */
    public AuthResponse register(RegisterRequest request) {
        // 1) El username no se puede repetir -> 409 Conflict.
        if (usuarioRepository.existsByUsername(request.username())) {
            throw new UsernameAlreadyExistsException(request.username());
        }

        // 2) Creamos el usuario. La contraseña se guarda como HASH, nunca en texto plano.
        Usuario usuario = new Usuario();
        usuario.setNombre(request.nombre().trim());
        usuario.setUsername(request.username());
        usuario.setPassword(passwordEncoder.encode(request.password()));
        usuario.setRol(Rol.USER);   // el rol lo decide el SERVIDOR, nunca el cliente

        // 3) Lo guardamos en MySQL (aquí recibe su id).
        Usuario guardado = usuarioRepository.save(usuario);

        // 4) Creamos su token y devolvemos los datos guardados.
        String token = jwtUtil.generateToken(guardado.getUsername());
        return new AuthResponse(token, UsuarioResponse.fromEntity(guardado));
    }

    /** Comprueba usuario + contraseña. Si son correctos, devuelve un token. */
    public AuthResponse login(LoginRequest request) {
        // 1) Spring Security valida las credenciales: carga el usuario con
        //    CustomUserDetailsService y compara la contraseña con el hash BCrypt.
        //    Si no coinciden, lanza BadCredentialsException -> 401.
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.username(), request.password()));

        // 2) Credenciales correctas: leemos los datos del usuario DESDE LA BD.
        Usuario usuario = findUsuario(request.username());

        // 3) Token + datos del usuario.
        String token = jwtUtil.generateToken(usuario.getUsername());
        return new AuthResponse(token, UsuarioResponse.fromEntity(usuario));
    }

    /** Datos del usuario dueño del token (GET /api/auth/me). */
    public UsuarioResponse me(String username) {
        return UsuarioResponse.fromEntity(findUsuario(username));
    }

    /** Busca un usuario por username o lanza error si no existe. */
    public Usuario findUsuario(String username) {
        Usuario usuario = usuarioRepository.findByUsername(username).orElse(null);
        if (usuario == null) {
            throw new UsernameNotFoundException("No existe el usuario " + username);
        }
        return usuario;
    }
}
