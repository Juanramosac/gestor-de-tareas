package com.jr.gestortareas.controller;

import com.jr.gestortareas.dto.AuthResponse;
import com.jr.gestortareas.dto.LoginRequest;
import com.jr.gestortareas.dto.RegisterRequest;
import com.jr.gestortareas.dto.UsuarioResponse;
import com.jr.gestortareas.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.security.Principal;

/*
 * =========================================================================
 * AuthController: registro e inicio de sesión
 * -------------------------------------------------------------------------
 *   POST /api/auth/register -> crea usuario y devuelve token   (201 / 400 / 409)  PÚBLICA
 *   POST /api/auth/login    -> valida credenciales, da token   (200 / 400 / 401)  PÚBLICA
 *   GET  /api/auth/me       -> datos del usuario del token     (200 / 401)        PROTEGIDA
 *
 * Las dos primeras son públicas en SecurityConfig: si el login pidiera
 * token, nadie podría conseguir el primero.
 * =========================================================================
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        AuthResponse response = authService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    // Principal = "el usuario autenticado en esta petición". Spring lo llena
    // gracias a JwtAuthFilter. principal.getName() devuelve el username.
    @GetMapping("/me")
    public UsuarioResponse me(Principal principal) {
        return authService.me(principal.getName());
    }
}
