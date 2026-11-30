package com.jr.gestortareas.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/*
 * =========================================================================
 * JwtAuthFilter (secciones 5.6 y 5.7 de la guía)
 * -------------------------------------------------------------------------
 * Un "filtro" se ejecuta ANTES de que la petición llegue al controlador.
 * OncePerRequestFilter = se ejecuta una sola vez por petición.
 *
 * Qué hace en cada petición:
 *   1. Lee el header  "Authorization: Bearer eyJhbGciOi..."
 *   2. Si no hay token, deja pasar la petición SIN autenticar
 *      (después Spring Security decide si esa ruta era pública o no).
 *   3. Si hay token, lo valida con JwtUtil (firma y vencimiento).
 *   4. Carga el usuario de la BD y lo registra en el SecurityContextHolder
 *      ("esta petición es de juanr").
 *   5. Llama a filterChain.doFilter(...) para que la petición continúe.
 * =========================================================================
 */
@Component
public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtUtil jwtUtil;
    private final CustomUserDetailsService userDetailsService;

    public JwtAuthFilter(JwtUtil jwtUtil, CustomUserDetailsService userDetailsService) {
        this.jwtUtil = jwtUtil;
        this.userDetailsService = userDetailsService;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {

        // 1) Leemos el header Authorization.
        String authHeader = request.getHeader("Authorization");

        // 2) Sin token (o con otro formato): seguimos sin autenticar.
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        // "Bearer eyJhbG..." -> quitamos los 7 caracteres de "Bearer "
        String token = authHeader.substring(7);

        try {
            // 3) Validamos el token y sacamos el username.
            String username = jwtUtil.extractUsername(token);

            // 4) Cargamos el usuario de la BD (por si lo borraron o cambió su rol).
            UserDetails userDetails = userDetailsService.loadUserByUsername(username);

            // Le decimos a Spring Security: "esta petición es de este usuario".
            UsernamePasswordAuthenticationToken authentication =
                    new UsernamePasswordAuthenticationToken(userDetails, null, userDetails.getAuthorities());
            SecurityContextHolder.getContext().setAuthentication(authentication);

        } catch (Exception e) {
            // Token alterado, vencido o de un usuario que ya no existe:
            // no autenticamos. Si la ruta es protegida, Spring responderá 401.
            SecurityContextHolder.clearContext();
        }

        // 5) La petición continúa su camino (siguiente filtro o el controlador).
        filterChain.doFilter(request, response);
    }
}
