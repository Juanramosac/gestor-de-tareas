package com.jr.gestortareas.config;

import com.jr.gestortareas.security.JwtAuthFilter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

/*
 * =========================================================================
 * SecurityConfig (sección 5.6 de la guía)
 * -------------------------------------------------------------------------
 * Aquí decimos QUÉ rutas son públicas, cuáles necesitan token y DÓNDE se
 * mete nuestro filtro JWT dentro de la cadena de filtros de Spring Security.
 * =========================================================================
 */
@Configuration
public class SecurityConfig {

    private final JwtAuthFilter jwtAuthFilter;

    public SecurityConfig(JwtAuthFilter jwtAuthFilter) {
        this.jwtAuthFilter = jwtAuthFilter;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            // CORS: usa la configuración de CorsConfig (permite a Live Server / SnapDeploy).
            .cors(Customizer.withDefaults())

            // CSRF protege a las apps que usan cookies de sesión. Nuestra API usa
            // un token en el header (el navegador no lo envía solo), así que lo
            // desactivamos SOLO para /api/** (sección 5.5 de la guía).
            .csrf(csrf -> csrf.ignoringRequestMatchers("/api/**"))

            // STATELESS: el servidor no guarda sesiones; cada petición trae su token.
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))

            // Reglas de acceso. El orden importa: gana la primera que coincide.
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/auth/register", "/api/auth/login").permitAll() // públicas
                .anyRequest().authenticated())                                       // todo lo demás pide token

            // Sin token (o con token inválido) respondemos 401 Unauthorized.
            .exceptionHandling(e -> e.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))

            // Nuestro filtro JWT va ANTES del filtro de usuario/contraseña de Spring,
            // para que la petición ya esté autenticada cuando Spring revise los permisos.
            .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();   // sin build() la configuración no se aplica
    }

    /** BCrypt: convierte contraseñas en un hash con "sal" (sección 5.2 de la guía). */
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    /**
     * El AuthenticationManager es quien comprueba usuario + contraseña en el login.
     * Por dentro usa CustomUserDetailsService (carga el usuario) y el
     * PasswordEncoder (compara la contraseña con el hash).
     */
    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }
}
