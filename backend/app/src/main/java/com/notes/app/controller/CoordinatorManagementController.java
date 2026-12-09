package com.notes.app.controller;

import com.notes.app.model.Harvest;
import com.notes.app.model.HarvestStaff;
import com.notes.app.repository.HarvestRepository;
import com.notes.app.repository.HarvestStaffRepository;
import com.notes.app.service.HarvestStaffAvailabilityService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/api/coordinators/general")
public class CoordinatorManagementController {

    private static final Set<String> STAFF_CATEGORIES = Set.of(
        "COLLECTOR", "DRIVER", "SUPERVISOR", "LOADER",
        "EQUIPMENT_OPERATOR", "MECHANIC", "OTHER"
    );

    private final HarvestStaffRepository staffRepository;
    private final HarvestRepository harvestRepository;
    private final HarvestStaffAvailabilityService staffAvailabilityService;

    public CoordinatorManagementController(
        HarvestStaffRepository staffRepository,
        HarvestRepository harvestRepository,
        HarvestStaffAvailabilityService staffAvailabilityService
    ) {
        this.staffRepository = staffRepository;
        this.harvestRepository = harvestRepository;
        this.staffAvailabilityService = staffAvailabilityService;
    }

    @GetMapping("/staff")
    public List<HarvestStaff> getStaff() {
        return staffRepository.findAll().stream()
            .sorted((first, second) -> first.getName().compareToIgnoreCase(second.getName()))
            .toList();
    }

    @PostMapping("/staff")
    public ResponseEntity<?> createStaff(@RequestBody StaffRequest request) {
        String validationError = validateStaff(request);
        if (validationError != null) {
            return ResponseEntity.badRequest().body(validationError);
        }

        HarvestStaff staff = new HarvestStaff();
        applyStaffRequest(staff, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(staffRepository.save(staff));
    }

    @PutMapping("/staff/{id}")
    public ResponseEntity<?> updateStaff(@PathVariable String id, @RequestBody StaffRequest request) {
        String validationError = validateStaff(request);
        if (validationError != null) {
            return ResponseEntity.badRequest().body(validationError);
        }

        return staffRepository.findById(id)
            .<ResponseEntity<?>>map(staff -> {
                if (request.available() && staffAvailabilityService.isAssignedToActiveHarvest(id)) {
                    return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body("Staff assigned to an active harvest cannot be marked available.");
                }
                applyStaffRequest(staff, request);
                return ResponseEntity.ok(staffRepository.save(staff));
            })
            .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @DeleteMapping("/staff/{id}")
    public ResponseEntity<?> deleteStaff(@PathVariable String id) {
        if (!staffRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        if (harvestRepository.existsByStaffIdsContaining(id)) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                .body("Remove this staff member from all harvest plans before deleting.");
        }

        staffRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/harvest-plans")
    public List<Harvest> getHarvestPlans() {
        return harvestRepository.findAll().stream()
            .sorted(Comparator.comparing(
                Harvest::getPlannedStartDate,
                Comparator.nullsLast(Comparator.naturalOrder())
            ))
            .toList();
    }

    @PutMapping("/harvest-plans/{id}/staff")
    public ResponseEntity<?> assignStaff(
        @PathVariable String id,
        @RequestBody StaffAssignmentRequest request
    ) {
        if (request == null || request.staffIds() == null
            || request.staffIds().stream().anyMatch(staffId -> staffId == null || staffId.isBlank())) {
            return ResponseEntity.badRequest().body("Staff IDs must be provided as a list of non-empty IDs.");
        }
        if (request.staffIds().size() != request.staffIds().stream().distinct().count()) {
            return ResponseEntity.badRequest().body("A staff member can only be assigned once to a harvest plan.");
        }

        return harvestRepository.findById(id)
            .<ResponseEntity<?>>map(harvest -> {
                List<String> currentStaffIds = harvest.getStaffIds();
                boolean addingStaff = request.staffIds().stream()
                    .anyMatch(staffId -> !currentStaffIds.contains(staffId));
                if (!staffAvailabilityService.isStaffingStatus(harvest.getStatus()) && addingStaff) {
                    return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body("Staff can only be assigned before the harvest enters pressing.");
                }

                List<String> newlyAssignedIds = request.staffIds().stream()
                    .filter(staffId -> !currentStaffIds.contains(staffId))
                    .toList();
                Map<String, HarvestStaff> selectedStaff = new HashMap<>();
                staffRepository.findAllById(request.staffIds())
                    .forEach(staff -> selectedStaff.put(staff.getId(), staff));
                for (String staffId : request.staffIds()) {
                    HarvestStaff staff = selectedStaff.get(staffId);
                    if (staff == null) {
                        return ResponseEntity.badRequest().body("Unknown staff ID: " + staffId);
                    }
                    if (newlyAssignedIds.contains(staffId) && !staff.isAvailable()) {
                        return ResponseEntity.badRequest().body(
                            staff.getName() + " is unavailable and cannot be newly assigned."
                        );
                    }
                    if (newlyAssignedIds.contains(staffId)
                        && staffAvailabilityService.isAssignedToActiveHarvest(staffId)) {
                        return ResponseEntity.badRequest().body(
                            staff.getName() + " is already assigned to another active harvest."
                        );
                    }
                }

                harvest.setStaffIds(new ArrayList<>(request.staffIds()));
                Harvest updatedHarvest = harvestRepository.save(harvest);
                List<String> staffIdsToRefresh = new ArrayList<>(currentStaffIds);
                staffIdsToRefresh.addAll(request.staffIds());
                staffAvailabilityService.refreshAvailability(staffIdsToRefresh);
                return ResponseEntity.ok(updatedHarvest);
            })
            .orElseGet(() -> ResponseEntity.notFound().build());
    }

    private static String validateStaff(StaffRequest request) {
        if (request == null || request.name() == null || request.name().isBlank()) {
            return "Name is required.";
        }
        if (request.category() == null || !STAFF_CATEGORIES.contains(request.category())) {
            return "Select a valid staff category.";
        }
        if (request.available() == null) {
            return "Availability is required.";
        }
        return null;
    }

    private static void applyStaffRequest(HarvestStaff staff, StaffRequest request) {
        staff.setName(request.name().trim());
        staff.setCategory(request.category());
        staff.setAvailable(request.available());
    }

    public record StaffRequest(String name, String category, Boolean available) {}

    public record StaffAssignmentRequest(List<String> staffIds) {}
}
