package com.notes.app;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

@Service
public class JwtService {

    private final SecretKey key = Keys.hmacShaKeyFor(
        "a-very-long-secret-key-that-is-at-least-32-bytes!!".getBytes(StandardCharsets.UTF_8)
    );

    // Updated: accepts both username and role
    public String generateToken(String username, String role) {
        return Jwts.builder()
            .subject(username)
            .claim("role", role)  // NEW: include role in JWT
            .issuedAt(new Date())
            .expiration(new Date(System.currentTimeMillis() + 86_400_000))
            .signWith(key, Jwts.SIG.HS256)
            .compact();
    }
    
    // Keep old method for backward compatibility (optional)
    public String generateToken(String username) {
        return generateToken(username, "USER");
    }
}