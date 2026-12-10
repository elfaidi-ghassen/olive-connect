package com.notes.app.service;

import com.notes.app.model.Harvest;
import com.notes.app.model.HarvestLog;
import com.notes.app.model.Forest;
import com.notes.app.model.Notification;
import com.notes.app.model.User;
import com.notes.app.repository.HarvestRepository;
import com.notes.app.repository.NotificationRepository;
import com.notes.app.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.*;

@Service
public class HarvestService {

    private final HarvestRepository harvestRepository;
    private final NotificationRepository notificationRepository;
    private final HarvestStaffAvailabilityService staffAvailabilityService;
    private final UserRepository userRepository;

    public HarvestService(
        HarvestRepository harvestRepository,
        NotificationRepository notificationRepository,
        HarvestStaffAvailabilityService staffAvailabilityService,
        UserRepository userRepository
    ) {
        this.harvestRepository = harvestRepository;
        this.notificationRepository = notificationRepository;
        this.staffAvailabilityService = staffAvailabilityService;
        this.userRepository = userRepository;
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

    public Harvest createHarvest(Harvest harvest, String actorUsername) {
        User farmer = userRepository.findByUsername(actorUsername)
            .filter(user -> "farmer".equals(user.getRole()))
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Only farmers can create harvest plans."
            ));

        if (harvest.getForestId() == null || harvest.getForestId().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A grove is required.");
        }
        List<Forest> forests = farmer.getForests();
        Forest forest = forests == null ? null : forests.stream()
            .filter(candidate -> candidate != null && harvest.getForestId().equals(candidate.getId()))
            .findFirst()
            .orElse(null);
        if (forest == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Grove not found for this farmer.");
        }
        if (forest.getTrees() == null || forest.getTrees().isEmpty()
            || forest.getTrees().stream()
                .anyMatch(tree -> tree == null || !"fruiting".equals(tree.getLifecycleStatus()))) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Every tree in the grove must be fruiting before creating a harvest plan."
            );
        }

        harvest.setFarmerId(farmer.getId());
        harvest.setForestName(forest.getName());
        harvest.setStatus("PLANNED");
        harvest.setEffectiveStartDate(null);
        harvest.setEffectiveEndDate(null);
        if (harvest.getPlannedStartDate() == null) {
            harvest.setPlannedStartDate(LocalDateTime.now());
        }
        harvest.setStaffIds(List.of());
        
        addLog(harvest, actorUsername, "CREATED", Map.of("urgency", harvest.getUrgency()));
        return harvestRepository.save(harvest);
    }

    public Harvest updateStatus(String harvestId, String newStatus, 
                                Double weightKg, Double oilLiters, 
                                Authentication auth) {
        Harvest harvest = harvestRepository.findById(harvestId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Harvest not found."));

        String currentStatus = harvest.getStatus();
        List<String> allowedNext = VALID_TRANSITIONS.getOrDefault(currentStatus, Collections.emptyList());

        if (!allowedNext.contains(newStatus)) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid transition from " + currentStatus + " to " + newStatus + "."
            );
        }
        requireTransitionRole(currentStatus, newStatus, auth);

        if ("PRESSING".equals(newStatus) && !isPositiveFinite(weightKg)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A positive olive weight in kg is required.");
        }
        if ("PRESSED".equals(newStatus) && !isPositiveFinite(oilLiters)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A positive oil volume in liters is required.");
        }
        if ("GATHERED".equals(newStatus)) {
            requireAllTreesHarvested(harvest);
        }
        boolean notifyFarmer = shouldNotifyFarmer(currentStatus, newStatus);
        if (notifyFarmer && (harvest.getFarmerId() == null || harvest.getFarmerId().isBlank())) {
            throw new ResponseStatusException(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "Harvest plan has no farmer associated for status notification."
            );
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

        List<String> assignedStaffIds = List.of();
        if ("COMPLETED".equals(newStatus)) {
            assignedStaffIds = new ArrayList<>(harvest.getStaffIds());
            harvest.setStaffIds(List.of());
        }

        Harvest savedHarvest = harvestRepository.save(harvest);
        if ("PRESSING".equals(newStatus)) {
            staffAvailabilityService.refreshAvailability(harvest.getStaffIds());
        } else if ("COMPLETED".equals(newStatus)) {
            staffAvailabilityService.refreshAvailability(assignedStaffIds);
        }
        if (notifyFarmer) {
            notifyFarmerOfStatusChange(savedHarvest, newStatus);
        }
        return savedHarvest;
    }

    private static boolean shouldNotifyFarmer(String currentStatus, String newStatus) {
        return ("PLANNED".equals(currentStatus) && "GATHERING".equals(newStatus))
            || ("DELIVERED".equals(currentStatus) && "COMPLETED".equals(newStatus));
    }

    private void notifyFarmerOfStatusChange(Harvest harvest, String newStatus) {
        String groveName = harvest.getForestName() == null || harvest.getForestName().isBlank()
            ? "your grove"
            : harvest.getForestName();
        String message = "GATHERING".equals(newStatus)
            ? "Harvest plan for " + groveName + " has started gathering."
            : "Harvest plan for " + groveName + " has been completed.";

        Notification notification = new Notification();
        notification.setUserId(harvest.getFarmerId());
        notification.setMessage(message);
        notification.setRelatedId(harvest.getId());
        notificationRepository.save(notification);
    }

    private void requireTransitionRole(String currentStatus, String newStatus, Authentication auth) {
        String requiredRole;
        if (("PLANNED".equals(currentStatus) && "GATHERING".equals(newStatus))
            || ("GATHERING".equals(currentStatus) && "GATHERED".equals(newStatus))
            || ("GATHERED".equals(currentStatus) && "IN_TRANSIT".equals(newStatus))
            || ("DELIVERED".equals(currentStatus) && "COMPLETED".equals(newStatus))) {
            requiredRole = "ROLE_COORDINATOR_GENERAL";
        } else if (("IN_TRANSIT".equals(currentStatus) && "PRESSING".equals(newStatus))
            || ("PRESSED".equals(currentStatus) && "DELIVERED".equals(newStatus))) {
            requiredRole = "ROLE_COORDINATOR_LOGISTIQUE";
        } else if ("PRESSING".equals(currentStatus) && "PRESSED".equals(newStatus)) {
            requiredRole = "ROLE_COORDINATOR_PRESSOIR";
        } else {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This role cannot perform the requested transition.");
        }

        boolean authorized = auth != null && auth.getAuthorities().stream()
            .anyMatch(authority -> requiredRole.equals(authority.getAuthority()));
        if (!authorized) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Your coordinator role cannot perform this transition.");
        }
    }

    private void requireAllTreesHarvested(Harvest harvest) {
        if (harvest.getForestId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Harvest plan has no grove assigned.");
        }
        User farmer = userRepository.findById(harvest.getFarmerId())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Harvest owner not found."));
        List<Forest> forests = farmer.getForests();
        Forest forest = forests == null ? null : forests.stream()
            .filter(candidate -> candidate != null && harvest.getForestId().equals(candidate.getId()))
            .findFirst()
            .orElse(null);
        if (forest == null || forest.getTrees() == null || forest.getTrees().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The harvest grove has no tree data.");
        }
        boolean allHarvested = forest.getTrees().stream()
            .allMatch(tree -> tree != null && "harvested".equals(tree.getLifecycleStatus()));
        if (!allHarvested) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Every tree in the grove must be marked harvested before this plan can move to gathered."
            );
        }
    }

    private static boolean isPositiveFinite(Double value) {
        return value != null && Double.isFinite(value) && value > 0;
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