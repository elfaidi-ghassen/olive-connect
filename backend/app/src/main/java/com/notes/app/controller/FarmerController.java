package com.notes.app.controller;

import com.notes.app.model.Forest;
import com.notes.app.model.User;
import com.notes.app.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/farmer")
public class FarmerController {

    private final UserRepository userRepository;

    public FarmerController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    private String getUsername(Authentication auth) {
        return auth.getName();
    }

    @GetMapping("/forests")
    public ResponseEntity<List<Forest>> getForests(Authentication auth) {
        User user = userRepository.findByUsername(getUsername(auth)).orElseThrow();
        return ResponseEntity.ok(user.getForests());
    }

    @PostMapping("/forests")
    public ResponseEntity<List<Forest>> addForest(@RequestBody Forest forest, Authentication auth) {
        User user = userRepository.findByUsername(getUsername(auth)).orElseThrow();
        user.getForests().add(forest);
        userRepository.save(user);
        return ResponseEntity.ok(user.getForests());
    }

    @PatchMapping(value = "/forests/{forestId}/status", consumes = "text/plain")
    public ResponseEntity<?> updateForestStatus(@PathVariable String forestId, @RequestBody String newStatus, Authentication auth) {
        User user = userRepository.findByUsername(getUsername(auth)).orElseThrow();
        
        for (Forest f : user.getForests()) {
            if (f.getId().equals(forestId)) {
                String current = f.getStatus();
                
                // STRICT Farmer Transitions
                boolean isValid = false;
                
                // 1. Growing -> Ready (Farmer marks olives as ripe)
                if ("growing".equals(current) && "ready_to_be_harvested".equals(newStatus)) {
                    isValid = true;
                } 
                // 2. Harvested -> Growing (Farmer resets for next season)
                else if ("harvested".equals(current) && "growing".equals(newStatus)) {
                    isValid = true;
                }
                
                if (!isValid) {
                    return ResponseEntity.badRequest().body("Invalid transition for Farmer role");
                }

                f.setStatus(newStatus);
                
                // Update trees to match
                final String treeStatus;
                if ("ready_to_be_harvested".equals(newStatus)) {
                    treeStatus = "fruiting";
                } else {
                    treeStatus = "growing";
                }
                
                if (f.getTrees() != null) {
                    f.getTrees().forEach(t -> t.setLifecycleStatus(treeStatus));
                }
                break;
            }
        }
        
        userRepository.save(user);
        return ResponseEntity.ok("Status updated");
    }
}