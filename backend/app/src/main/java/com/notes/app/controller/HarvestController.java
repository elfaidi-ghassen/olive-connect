package com.notes.app.controller;

import com.notes.app.model.Harvest;
import com.notes.app.model.User;
import com.notes.app.repository.HarvestRepository;
import com.notes.app.repository.UserRepository;
import com.notes.app.service.HarvestService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/harvest")
public class HarvestController {

    private final HarvestService harvestService;
    private final HarvestRepository harvestRepository;
    private final UserRepository userRepository;

    public HarvestController(HarvestService harvestService, 
                             HarvestRepository harvestRepository,
                             UserRepository userRepository) {
        this.harvestService = harvestService;
        this.harvestRepository = harvestRepository;
        this.userRepository = userRepository;
    }

    @PostMapping
    public ResponseEntity<Harvest> create(@RequestBody Harvest harvest, Authentication auth) {
        return ResponseEntity.ok(harvestService.createHarvest(harvest, auth.getName()));
    }

    // FIXED: Actually queries the database
    @GetMapping("/my-harvests")
public ResponseEntity<List<Harvest>> getMyHarvests(Authentication auth) {
    String username = auth.getName(); // Extracted from JWT
    
    User user = userRepository.findByUsername(username)
        .orElseThrow(() -> new RuntimeException("User not found: " + username));
    
    // Query using the REAL MongoDB _id
    List<Harvest> harvests = harvestRepository.findByFarmerId(user.getId());
    return ResponseEntity.ok(harvests); 
}

    @PatchMapping("/{id}/status")
    public ResponseEntity<Harvest> updateStatus(
            @PathVariable String id,
            @RequestParam String newStatus,
            @RequestParam(required = false) Double weightKg,
            @RequestParam(required = false) Double oilLiters,
            Authentication auth) {
        
        return ResponseEntity.ok(
            harvestService.updateStatus(id, newStatus, weightKg, oilLiters, auth)
        );
    }
}