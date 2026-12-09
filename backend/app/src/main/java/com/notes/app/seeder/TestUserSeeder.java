package com.notes.app.seeder;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.io.ClassPathResource;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.notes.app.model.User;
import com.notes.app.repository.UserRepository;

import java.io.InputStream;
import java.util.List;
import java.util.Map;

@Component
@Profile("dev")
public class TestUserSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JsonMapper jsonMapper;

    public TestUserSeeder(UserRepository userRepository,
                          PasswordEncoder passwordEncoder,
                          JsonMapper jsonMapper) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jsonMapper = jsonMapper;
    }

    @Override
    public void run(String... args) throws Exception {
        ClassPathResource resource = new ClassPathResource("test-users.json");
        try (InputStream in = resource.getInputStream()) {
            List<Map<String, String>> users = jsonMapper.readValue(
                in,
                new TypeReference<List<Map<String, String>>>() {}
            );

            for (Map<String, String> u : users) {
                String username = u.get("username");
                if (userRepository.findByUsername(username).isEmpty()) {
                    User user = new User();
                    user.setUsername(username);
                    user.setPassword(passwordEncoder.encode(u.get("password")));
                    user.setRole(u.getOrDefault("role", "farmer")); // NEW: set role
                    userRepository.save(user);
                    System.out.println("Seeded test user: " + username + " with role: " + user.getRole());
                }
            }
        }
    }
}