package com.notes.app.controller;

import com.notes.app.model.Alert;
import com.notes.app.model.Forest;
import com.notes.app.model.Notification;
import com.notes.app.model.User;
import com.notes.app.repository.AlertRepository;
import com.notes.app.repository.NotificationRepository;
import com.notes.app.repository.UserRepository;
import com.notes.app.service.AlertService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/farmer")
public class FarmerController {

    private final UserRepository userRepository;
    private final AlertService alertService;
    private final AlertRepository alertRepository;
    private final NotificationRepository notificationRepository;

    public FarmerController(UserRepository userRepository,
                            AlertService alertService,
                            AlertRepository alertRepository,
                            NotificationRepository notificationRepository) {
        this.userRepository = userRepository;
        this.alertService = alertService;
        this.alertRepository = alertRepository;
        this.notificationRepository = notificationRepository;
    }

    private String getUsername(Authentication auth) {
        return auth.getName();
    }

    // ==================== EXISTING FOREST ENDPOINTS (PRESERVED) ====================

    @GetMapping("/forests")
    public ResponseEntity<List<Forest>> getForests(Authentication auth) {
        User user = userRepository.findByUsername(getUsername(auth)).orElseThrow();
        return ResponseEntity.ok(user.getForests());
    }

    @PostMapping("/forests")
    public ResponseEntity<?> addForest(@RequestBody Forest forest, Authentication auth) {
        if (!hasValidCoordinates(forest.getLatitude(), forest.getLongitude())) {
            return ResponseEntity.badRequest().body("A valid map location is required.");
        }

        User user = userRepository.findByUsername(getUsername(auth)).orElseThrow();
        user.getForests().add(forest);
        userRepository.save(user);
        return ResponseEntity.ok(user.getForests());
    }

    @PatchMapping("/forests/{forestId}/location")
    public ResponseEntity<?> updateForestLocation(@PathVariable String forestId,
                                                 @RequestBody Map<String, Double> coordinates,
                                                 Authentication auth) {
        Double latitude = coordinates.get("latitude");
        Double longitude = coordinates.get("longitude");
        if (!hasValidCoordinates(latitude, longitude)) {
            return ResponseEntity.badRequest().body("A valid map location is required.");
        }

        User user = userRepository.findByUsername(getUsername(auth)).orElseThrow();
        Forest forest = user.getForests().stream()
            .filter(candidate -> forestId.equals(candidate.getId()))
            .findFirst()
            .orElse(null);
        if (forest == null) {
            return ResponseEntity.notFound().build();
        }

        forest.setLatitude(latitude);
        forest.setLongitude(longitude);
        userRepository.save(user);
        return ResponseEntity.ok(forest);
    }

    private static boolean hasValidCoordinates(Double latitude, Double longitude) {
        return latitude != null && longitude != null
            && Double.isFinite(latitude) && Double.isFinite(longitude)
            && latitude >= -90 && latitude <= 90
            && longitude >= -180 && longitude <= 180;
    }

    @PatchMapping(value = "/forests/{forestId}/status", consumes = "text/plain")
    public ResponseEntity<?> updateForestStatus(@PathVariable String forestId, 
                                                @RequestBody String newStatus, 
                                                Authentication auth) {
        User user = userRepository.findByUsername(getUsername(auth)).orElseThrow();
        
        for (Forest f : user.getForests()) {
            if (f.getId().equals(forestId)) {
                String current = f.getStatus();
                
                boolean isValid = false;
                if ("growing".equals(current) && "ready_to_be_harvested".equals(newStatus)) {
                    isValid = true;
                } else if ("harvested".equals(current) && "growing".equals(newStatus)) {
                    isValid = true;
                }
                
                if (!isValid) {
                    return ResponseEntity.badRequest().body("Invalid transition for Farmer role");
                }

                f.setStatus(newStatus);
                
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

    // ==================== NEW ALERTS & NOTIFICATIONS ENDPOINTS ====================

    @PostMapping("/alerts")
    public ResponseEntity<Alert> createAlert(@RequestBody Alert alert, Authentication auth) {
        return ResponseEntity.ok(alertService.createAlert(alert, auth.getName()));
    }

    @GetMapping("/alerts/my-forests")
    public ResponseEntity<List<Alert>> getMyForestAlerts(Authentication auth) {
        User user = userRepository.findByUsername(getUsername(auth)).orElseThrow();
        List<String> forestIds = user.getForests().stream()
            .map(Forest::getId)
            .toList();

        List<Alert> allAlerts = alertRepository.findAll();
        List<Alert> filtered = allAlerts.stream()
            .filter(a -> forestIds.contains(a.getForestId()))
            .sorted((a, b) -> b.getCreatedAt().compareTo(a.getCreatedAt()))
            .toList();

        return ResponseEntity.ok(filtered);
    }

    @GetMapping("/notifications/unread")
    public ResponseEntity<List<Notification>> getUnreadNotifications(Authentication auth) {
        User user = userRepository.findByUsername(getUsername(auth)).orElseThrow();
        return ResponseEntity.ok(notificationRepository.findByUserIdAndReadFalse(user.getId()));
    }

    @PatchMapping("/notifications/{id}/read")
    public ResponseEntity<Void> markNotificationRead(@PathVariable String id) {
        Notification n = notificationRepository.findById(id).orElseThrow();
        n.setRead(true);
        notificationRepository.save(n);
        return ResponseEntity.ok().build();
    }
}