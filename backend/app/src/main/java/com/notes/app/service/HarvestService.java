package com.notes.app.service;

import com.notes.app.model.Harvest;
import com.notes.app.model.HarvestLog;
import com.notes.app.repository.HarvestRepository;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;

@Service
public class HarvestService {

    private final HarvestRepository harvestRepository;
    private final HarvestStaffAvailabilityService staffAvailabilityService;

    public HarvestService(
        HarvestRepository harvestRepository,
        HarvestStaffAvailabilityService staffAvailabilityService
    ) {
        this.harvestRepository = harvestRepository;
        this.staffAvailabilityService = staffAvailabilityService;
    }

    // Define valid transitions: Current Status -> [Allowed Next Statuses]
    private static final Map<String, List<String>> VALID_TRANSITIONS = new HashMap<>();
    static {
        VALID_TRANSITIONS.put("PLANNED", Arrays.asList("GATHERING"));
        VALID_TRANSITIONS.put("GATHERING", Arrays.asList("GATHERED"));
        VALID_TRANSITIONS.put("GATHERED", Arrays.asList("IN_TRANSIT"));
        VALID_TRANSITIONS.put("IN_TRANSIT", Arrays.asList("PRESSING"));
        VALID_TRANSITIONS.put("PRESSING", Arrays.asList("PRESSED"));
        VALID_TRANSITIONS.put("PRESSED", Arrays.asList("DELIVERED"));
        VALID_TRANSITIONS.put("DELIVERED", Arrays.asList("COMPLETED"));
    }

    public Harvest createHarvest(Harvest harvest, String actorRole) {
        // ✅ FIX: Use plannedStartDate instead of non-existent setStartDate()
        if (harvest.getPlannedStartDate() == null) {
            harvest.setPlannedStartDate(LocalDateTime.now());
        }
        harvest.setStaffIds(List.of());
        
        addLog(harvest, actorRole, "CREATED", Map.of("urgency", harvest.getUrgency()));
        return harvestRepository.save(harvest);
    }

    public Harvest updateStatus(String harvestId, String newStatus, 
                                Double weightKg, Double oilLiters, 
                                Authentication auth) {
        Harvest harvest = harvestRepository.findById(harvestId)
            .orElseThrow(() -> new RuntimeException("Harvest not found"));

        String currentStatus = harvest.getStatus();
        List<String> allowedNext = VALID_TRANSITIONS.getOrDefault(currentStatus, Collections.emptyList());

        if (!allowedNext.contains(newStatus)) {
            throw new RuntimeException("Invalid transition from " + currentStatus + " to " + newStatus);
        }

        // Update production metrics if provided by coordinator
        if (weightKg != null) harvest.setTotalOliveWeightKg(weightKg);
        if (oilLiters != null) harvest.setTotalOilLiters(oilLiters);
        
        harvest.setStatus(newStatus);

        // ✅ AUTOMATIC EFFECTIVE DATE TRACKING
        if ("GATHERING".equals(newStatus)) {
            harvest.setEffectiveStartDate(LocalDateTime.now());
        }
        if ("COMPLETED".equals(newStatus)) {
            harvest.setEffectiveEndDate(LocalDateTime.now());
        }

        // Create detailed audit log entry
        Map<String, Object> details = new HashMap<>();
        if (weightKg != null) details.put("weightKg", weightKg);
        if (oilLiters != null) details.put("oilLiters", oilLiters);
        
        addLog(harvest, auth.getName(), "STATUS_CHANGED", 
               Map.of("from", currentStatus, "to", newStatus, "details", details));

        Harvest savedHarvest = harvestRepository.save(harvest);
        if ("PRESSING".equals(newStatus)) {
            staffAvailabilityService.refreshAvailability(harvest.getStaffIds());
        }
        return savedHarvest;
    }

    private void addLog(Harvest harvest, String actor, String action, Map<String, Object> details) {
        HarvestLog log = new HarvestLog();
        log.setTimestamp(LocalDateTime.now());
        log.setActorRole(actor);
        log.setAction(action);
        log.setDetails(details);
        harvest.getHistoryLog().add(log);
    }
}