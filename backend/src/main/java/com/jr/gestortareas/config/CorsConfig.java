package com.jr.gestortareas.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/*
 * =========================================================================
 * Configuración de CORS
 * -------------------------------------------------------------------------
 * CORS = "Cross-Origin Resource Sharing".
 * El navegador BLOQUEA por seguridad un fetch() de una página a un servidor
 * de otro "origen" (otro dominio o puerto). Ejemplo:
 *   frontend: http://127.0.0.1:5500   (Live Server)
 *   backend:  http://localhost:8080   (Spring Boot)
 * Son orígenes distintos, así que el backend debe decir: "a ese origen
 * sí le permito hacerme peticiones".
 *
 * La lista de orígenes viene de application.properties (app.cors.allowed-origins),
 * para poder agregar la URL de SnapDeploy sin cambiar el código.
 * =========================================================================
 */
@Configuration
public class CorsConfig implements WebMvcConfigurer {

    // @Value lee la propiedad. Ejemplo: "http://localhost:5500,http://127.0.0.1:5500"
    @Value("${app.cors.allowed-origins}")
    private String allowedOrigins;

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        // split(",") convierte el texto en un arreglo: ["http://localhost:5500", "http://127.0.0.1:5500"]
        String[] origins = allowedOrigins.split(",");

        registry.addMapping("/api/**")
                .allowedOrigins(origins)
                .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
                .allowedHeaders("*");
    }
}
