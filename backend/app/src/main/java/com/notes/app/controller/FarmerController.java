package com.notes.app.controller;

import com.notes.app.model.Forest;
import com.notes.app.model.User;
import com.notes.app.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/farmer")
public class FarmerController {

    private final UserService userService;

    public FarmerController(UserService userService) {
        this.userService = userService;
    }

    private String getUsername(Authentication auth) {
        return auth.getName();
    }

    @GetMapping("/forests")
    public ResponseEntity<List<Forest>> getForests(Authentication auth) {
        String username = getUsername(auth);
        List<Forest> forests = userService.getForestsByUsername(username);
        return ResponseEntity.ok(forests);
    }

    @PostMapping("/forests")
    public ResponseEntity<List<Forest>> addForest(@RequestBody Forest forest, Authentication auth) {
        String username = getUsername(auth);
        User updatedUser = userService.addForest(username, forest);
        return ResponseEntity.ok(updatedUser.getForests());
    }

    @DeleteMapping("/forests/{forestId}")
    public ResponseEntity<List<Forest>> removeForest(@PathVariable String forestId, Authentication auth) {
        String username = getUsername(auth);
        User updatedUser = userService.removeForest(username, forestId);
        return ResponseEntity.ok(updatedUser.getForests());
    }
}