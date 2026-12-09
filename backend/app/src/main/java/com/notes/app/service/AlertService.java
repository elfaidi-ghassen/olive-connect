package com.notes.app.service;

import com.notes.app.model.Alert;
import com.notes.app.model.Notification;
import com.notes.app.model.User;
import com.notes.app.repository.AlertRepository;
import com.notes.app.repository.NotificationRepository;
import com.notes.app.repository.UserRepository;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import java.time.LocalDateTime;

@Service
public class AlertService {
    private final AlertRepository alertRepo;
    private final NotificationRepository notifRepo;
    private final UserRepository userRepository;

    public AlertService(AlertRepository alertRepo, 
                        NotificationRepository notifRepo,
                        UserRepository userRepository) {
        this.alertRepo = alertRepo;
        this.notifRepo = notifRepo;
        this.userRepository = userRepository;
    }

    public Alert createAlert(Alert alert, String farmerUsername) {
        alert.setStatus("OPEN");
        alert.setCreatedAt(LocalDateTime.now());
        alert.setCreatedBy(farmerUsername);
        return alertRepo.save(alert);
    }

    public Alert resolveAlert(String alertId, String response, Authentication auth) {
        Alert alert = alertRepo.findById(alertId).orElseThrow();
        alert.setStatus("RESOLVED");
        alert.setResolvedAt(LocalDateTime.now());
        alert.setResolvedBy(auth.getName());
        alert.setAgentResponse(response);
        
        // Resolve farmer username to MongoDB ID for notification
        User farmer = userRepository.findByUsername(alert.getCreatedBy())
            .orElseThrow(() -> new RuntimeException("Farmer not found: " + alert.getCreatedBy()));
        
        Notification notif = new Notification();
        notif.setUserId(farmer.getId());
        notif.setMessage("Your alert for " + alert.getForestName() + " has been resolved.");
        notif.setRelatedId(alertId);
        notif.setCreatedAt(LocalDateTime.now());
        notifRepo.save(notif);
        
        return alertRepo.save(alert);
    }
}