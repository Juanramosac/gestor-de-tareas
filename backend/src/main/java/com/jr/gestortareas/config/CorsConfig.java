package com.jr.gestortareas.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

/*
 * =========================================================================
 * Configuración de CORS (sección 4.7 de la guía)
 * -------------------------------------------------------------------------
 * CORS = "Cross-Origin Resource Sharing".
 * El navegador BLOQUEA por seguridad un fetch() de una página a un servidor
 * de otro "origen" (otro dominio o puerto). Ejemplo:
 *   frontend: http://127.0.0.1:5500   (Live Server)
 *   backend:  http://localhost:8080   (Spring Boot)
 * Son orígenes distintos, así que el backend debe decir: "a ese origen
 * sí le permito hacerme peticiones".
 *
 * Como usamos Spring Security, CORS se registra como un @Bean de tipo
 * CorsConfigurationSource, y SecurityConfig lo activa con .cors(...).
 *
 * La lista de orígenes viene de application.properties (app.cors.allowed-origins),
 * para poder agregar la URL de SnapDeploy sin cambiar el código.
 * =========================================================================
 */
@Configuration
public class CorsConfig {

    // @Value lee la propiedad. Ejemplo: "http://localhost:5500,http://127.0.0.1:5500"
    @Value("${app.cors.allowed-origins}")
    private String allowedOrigins;

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();

        // split(",") convierte el texto en una lista de orígenes permitidos.
        config.setAllowedOrigins(Arrays.asList(allowedOrigins.split(",")));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        // "Authorization" debe estar permitido para poder enviar el token JWT.
        config.setAllowedHeaders(List.of("Authorization", "Content-Type"));

        // Aplicamos esta configuración a todas las rutas que empiezan por /api/
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", config);
        return source;
    }
}
