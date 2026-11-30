package com.jr.gestortareas.security;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

/*
 * =========================================================================
 * JwtUtil: crear, leer y validar tokens JWT (sección 5.3 y 5.6 de la guía)
 * -------------------------------------------------------------------------
 * Un JWT tiene 3 partes separadas por puntos:  header.payload.firma
 * - payload: los datos ("claims"). Aquí guardamos:
 *     sub (subject) = el username
 *     iat (issued at) = cuándo se creó
 *     exp (expiration) = cuándo vence
 * - firma: se calcula con la CLAVE SECRETA del servidor. Si alguien cambia
 *   el payload, la firma ya no coincide y el token se rechaza.
 *
 * OJO: el payload NO está cifrado, cualquiera puede leerlo en jwt.io.
 * Por eso nunca guardamos la contraseña ni datos sensibles en el token.
 * =========================================================================
 */
@Component
public class JwtUtil {

    // La clave secreta viene de la variable de entorno JWT_SECRET
    // (en tu PC está en backend/.env; en SnapDeploy, en el panel).
    @Value("${jwt.secret}")
    private String secret;

    // Cuánto dura el token, en milisegundos (por defecto 2 horas).
    @Value("${jwt.expiration-ms}")
    private long expirationMs;

    /** Convierte el texto secreto en una clave para firmar con HMAC-SHA256. */
    private SecretKey getSigningKey() {
        // La clave debe tener al menos 32 caracteres (256 bits) para HS256.
        return Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    }

    /** Crea un token firmado para ese usuario. */
    public String generateToken(String username) {
        Date ahora = new Date();
        Date vence = new Date(ahora.getTime() + expirationMs);

        return Jwts.builder()
                .subject(username)          // "sub": de quién es el token
                .issuedAt(ahora)            // "iat"
                .expiration(vence)          // "exp"
                .signWith(getSigningKey())  // firma con la clave secreta
                .compact();                 // lo convierte en el texto "xxx.yyy.zzz"
    }

    /**
     * Lee el username que viene dentro del token.
     * Si la firma no coincide o el token ya venció, jjwt lanza una
     * excepción (JwtException) y el token se considera inválido.
     */
    public String extractUsername(String token) {
        return Jwts.parser()
                .verifyWith(getSigningKey())   // comprueba la firma
                .build()
                .parseSignedClaims(token)      // falla si está alterado o vencido
                .getPayload()
                .getSubject();
    }
}
