package com.notes.app;

import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public AuthController(UserRepository userRepository,
                          PasswordEncoder passwordEncoder,
                          AuthenticationManager authenticationManager,
                          JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody Map<String, String> body) {
        String username = body.get("username");
        String password = body.get("password");
        String role = body.getOrDefault("role", "farmer"); // Default role
        
        if (userRepository.findByUsername(username).isPresent()) {
            return ResponseEntity.badRequest().body("Username taken");
        }
        
        User user = new User();
        user.setUsername(username);
        user.setPassword(passwordEncoder.encode(password));
        user.setRole(role);
        userRepository.save(user);
        
        Map<String, String> response = new HashMap<>();
        response.put("message", "Registered");
        response.put("role", role);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> body) {
        authenticationManager.authenticate(
            new UsernamePasswordAuthenticationToken(body.get("username"), body.get("password"))
        );
        
        // Get user to retrieve their role
        User user = userRepository.findByUsername(body.get("username"))
            .orElseThrow(() -> new RuntimeException("User not found"));
        
        // Handle null role - default to "farmer" if not set
        String role = user.getRole() != null ? user.getRole() : "farmer";
        
        // Generate token with role
        String token = jwtService.generateToken(body.get("username"), role);
        
        // Use HashMap instead of Map.of() to avoid NPE with null values
        Map<String, String> response = new HashMap<>();
        response.put("token", token);
        response.put("role", role);
        response.put("username", user.getUsername());
        
        return ResponseEntity.ok(response);
    }
}