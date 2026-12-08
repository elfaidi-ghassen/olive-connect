package com.notes.app.controller;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;
import org.springframework.context.annotation.Profile;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.InputStream;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/dev")
@Profile("dev")
public class DevController {

    private final JsonMapper jsonMapper;

    public DevController(JsonMapper jsonMapper) {
        this.jsonMapper = jsonMapper;
    }

    @GetMapping("/test-users")
    public ResponseEntity<?> testUsers() throws Exception {
        ClassPathResource resource = new ClassPathResource("test-users.json");
        try (InputStream in = resource.getInputStream()) {
            List<Map<String, String>> users = jsonMapper.readValue(
                in,
                new TypeReference<List<Map<String, String>>>() {}
            );
            return ResponseEntity.ok(users);
        }
    }
}