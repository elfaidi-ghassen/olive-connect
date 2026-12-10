package com.notes.app.controller;

import com.notes.app.model.Harvest;
import com.notes.app.model.HarvestStaff;
import com.notes.app.model.Forest;
import com.notes.app.model.Tree;
import com.notes.app.model.User;
import com.notes.app.repository.HarvestRepository;
import com.notes.app.repository.HarvestStaffRepository;
import com.notes.app.repository.UserRepository;
import com.notes.app.service.HarvestStaffAvailabilityService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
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
    private final UserRepository userRepository;

    public CoordinatorManagementController(
        HarvestStaffRepository staffRepository,
        HarvestRepository harvestRepository,
        HarvestStaffAvailabilityService staffAvailabilityService,
        UserRepository userRepository
    ) {
        this.staffRepository = staffRepository;
        this.harvestRepository = harvestRepository;
        this.staffAvailabilityService = staffAvailabilityService;
        this.userRepository = userRepository;
    }

    @GetMapping("/farmers")
    public List<FarmerDirectoryEntry> getFarmers() {
        return userRepository.findByRole("farmer").stream()
            .sorted(Comparator.comparing(
                User::getUsername,
                Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER)
            ))
            .map(user -> {
                List<Forest> forests = user.getForests() == null ? List.of() : user.getForests();
                long treeCount = forests.stream()
                    .filter(forest -> forest != null && forest.getTrees() != null)
                    .mapToLong(forest -> forest.getTrees().size())
                    .sum();
                return new FarmerDirectoryEntry(user.getId(), user.getUsername(), forests.size(), treeCount);
            })
            .toList();
    }

    @GetMapping("/farmers/{id}")
    public ResponseEntity<?> getFarmerDetails(@PathVariable String id) {
        User farmer = userRepository.findById(id)
            .filter(user -> "farmer".equals(user.getRole()))
            .orElse(null);
        if (farmer == null) {
            return ResponseEntity.notFound().build();
        }

        List<Forest> forests = farmer.getForests() == null ? List.of() : farmer.getForests();
        List<GroveSummary> groves = forests.stream()
            .filter(forest -> forest != null)
            .map(forest -> new GroveSummary(
                forest.getId(),
                forest.getName(),
                forest.getLocation(),
                forest.getOliveType(),
                forest.getRows(),
                forest.getColumns(),
                forest.getStatus(),
                forest.getTrees() == null ? 0 : forest.getTrees().size()
            ))
            .toList();
        List<HarvestPlanSummary> harvestPlans = harvestRepository.findByFarmerId(id).stream()
            .sorted(Comparator.comparing(
                Harvest::getPlannedStartDate,
                Comparator.nullsLast(Comparator.naturalOrder())
            ))
            .map(harvest -> new HarvestPlanSummary(
                harvest.getId(),
                harvest.getForestName(),
                harvest.getStatus(),
                harvest.getUrgency(),
                harvest.getPlannedStartDate(),
                harvest.getPlannedEndDate(),
                harvest.getEffectiveStartDate(),
                harvest.getEffectiveEndDate(),
                harvest.getTotalOliveWeightKg(),
                harvest.getTotalOilLiters()
            ))
            .toList();

        return ResponseEntity.ok(new FarmerDirectoryDetails(farmer.getUsername(), groves, harvestPlans));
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

    @GetMapping("/harvest-plans/{id}/grove-grid")
    public ResponseEntity<GroveGrid> getHarvestGroveGrid(@PathVariable String id) {
        HarvestGrove harvestGrove = findHarvestGrove(id);
        return ResponseEntity.ok(toGroveGrid(harvestGrove.forest()));
    }

    @PatchMapping(value = "/harvest-plans/{id}/grove-grid/trees/{treeId}", consumes = "text/plain")
    public ResponseEntity<?> advanceGroveTree(
        @PathVariable String id,
        @PathVariable String treeId,
        @RequestBody String newStatus
    ) {
        HarvestGrove harvestGrove = findHarvestGrove(id);
        Forest forest = harvestGrove.forest();
        Tree tree = forest.getTrees().stream()
            .filter(candidate -> candidate != null && treeId.equals(candidate.getId()))
            .findFirst()
            .orElse(null);
        if (tree == null) {
            return ResponseEntity.notFound().build();
        }

        String expectedNextStatus = nextTreeStatus(tree.getLifecycleStatus());
        if (expectedNextStatus == null || !expectedNextStatus.equals(newStatus)) {
            return ResponseEntity.badRequest().body("Trees must advance one lifecycle status at a time.");
        }
        tree.setLifecycleStatus(newStatus);
        boolean allHarvested = !forest.getTrees().isEmpty()
            && forest.getTrees().stream()
                .allMatch(candidate -> candidate != null && "harvested".equals(candidate.getLifecycleStatus()));
        if (allHarvested) {
            forest.setStatus("harvested");
        }

        userRepository.save(harvestGrove.farmer());
        return ResponseEntity.ok(toGroveGrid(forest));
    }

    @PatchMapping(value = "/harvest-plans/{id}/grove-grid/batch-trees", consumes = "application/json")
    public ResponseEntity<?> advanceGroveTrees(
        @PathVariable String id,
        @RequestBody TreeStatusBatchRequest request
    ) {
        if (request == null || request.treeIds() == null || request.treeIds().isEmpty()
            || request.newStatus() == null || request.newStatus().isBlank()
            || request.treeIds().stream().anyMatch(treeId -> treeId == null || treeId.isBlank())) {
            return ResponseEntity.badRequest().body("Tree IDs and a target status must be provided.");
        }
        if (new HashSet<>(request.treeIds()).size() != request.treeIds().size()) {
            return ResponseEntity.badRequest().body("Tree IDs must be unique.");
        }

        HarvestGrove harvestGrove = findHarvestGrove(id);
        Forest forest = harvestGrove.forest();
        Map<String, Tree> treesById = new HashMap<>();
        for (Tree tree : forest.getTrees()) {
            if (tree != null && tree.getId() != null) {
                treesById.putIfAbsent(tree.getId(), tree);
            }
        }

        List<Tree> selectedTrees = new ArrayList<>();
        for (String treeId : request.treeIds()) {
            Tree tree = treesById.get(treeId);
            if (tree == null) {
                return ResponseEntity.badRequest().body("Unknown tree ID: " + treeId);
            }
            String expectedNextStatus = nextTreeStatus(tree.getLifecycleStatus());
            if (!request.newStatus().equals(expectedNextStatus)) {
                return ResponseEntity.badRequest().body(
                    "All selected trees must advance one lifecycle status at a time."
                );
            }
            selectedTrees.add(tree);
        }

        selectedTrees.forEach(tree -> tree.setLifecycleStatus(request.newStatus()));
        boolean allHarvested = !forest.getTrees().isEmpty()
            && forest.getTrees().stream()
                .allMatch(tree -> tree != null && "harvested".equals(tree.getLifecycleStatus()));
        if (allHarvested) {
            forest.setStatus("harvested");
        }

        userRepository.save(harvestGrove.farmer());
        return ResponseEntity.ok(toGroveGrid(forest));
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

    private HarvestGrove findHarvestGrove(String harvestId) {
        Harvest harvest = harvestRepository.findById(harvestId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Harvest plan not found."));
        if (!"GATHERING".equals(harvest.getStatus())) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Grove trees can only be updated while the harvest is gathering."
            );
        }

        User farmer = userRepository.findById(harvest.getFarmerId())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Harvest owner not found."));
        List<Forest> forests = farmer.getForests();
        Forest forest = forests == null ? null : forests.stream()
            .filter(candidate -> candidate != null && harvest.getForestId() != null
                && harvest.getForestId().equals(candidate.getId()))
            .findFirst()
            .orElse(null);
        if (forest == null || forest.getTrees() == null) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Grove grid not found."
            );
        }
        return new HarvestGrove(farmer, forest);
    }

    private static GroveGrid toGroveGrid(Forest forest) {
        List<GroveTree> trees = forest.getTrees().stream()
            .filter(tree -> tree != null)
            .map(tree -> new GroveTree(
                tree.getId(),
                tree.getRow(),
                tree.getCol(),
                tree.getLifecycleStatus()
            ))
            .toList();
        return new GroveGrid(
            forest.getName(),
            forest.getLocation(),
            forest.getRows(),
            forest.getColumns(),
            forest.getStatus(),
            trees
        );
    }

    private static String nextTreeStatus(String currentStatus) {
        return switch (currentStatus) {
            case "growing" -> "fruiting";
            case "fruiting" -> "harvesting";
            case "harvesting" -> "harvested";
            default -> null;
        };
    }

    private record HarvestGrove(User farmer, Forest forest) {}

    public record StaffRequest(String name, String category, Boolean available) {}

    public record StaffAssignmentRequest(List<String> staffIds) {}

    public record TreeStatusBatchRequest(List<String> treeIds, String newStatus) {}

    public record FarmerDirectoryEntry(String id, String username, int forestCount, long treeCount) {}

    public record FarmerDirectoryDetails(
        String username,
        List<GroveSummary> groves,
        List<HarvestPlanSummary> harvestPlans
    ) {}

    public record GroveSummary(
        String id,
        String name,
        String location,
        String oliveType,
        int rows,
        int columns,
        String status,
        int treeCount
    ) {}

    public record HarvestPlanSummary(
        String id,
        String forestName,
        String status,
        String urgency,
        LocalDateTime plannedStartDate,
        LocalDateTime plannedEndDate,
        LocalDateTime effectiveStartDate,
        LocalDateTime effectiveEndDate,
        Double totalOliveWeightKg,
        Double totalOilLiters
    ) {}

    public record GroveGrid(
        String name,
        String location,
        int rows,
        int columns,
        String status,
        List<GroveTree> trees
    ) {}

    public record GroveTree(String id, int row, int col, String lifecycleStatus) {}
}
