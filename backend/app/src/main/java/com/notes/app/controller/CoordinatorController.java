package com.notes.app.controller;

import com.notes.app.model.Alert;
import com.notes.app.model.Forest;
import com.notes.app.model.Harvest;
import com.notes.app.model.Tree;
import com.notes.app.model.User;
import com.notes.app.repository.AlertRepository;
import com.notes.app.repository.HarvestRepository;
import com.notes.app.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/coordinators")
public class CoordinatorController {

    private static final List<String> HARVEST_STATUSES = List.of(
        "PLANNED", "GATHERING", "GATHERED", "IN_TRANSIT",
        "PRESSING", "PRESSED", "DELIVERED", "COMPLETED"
    );
    private static final List<String> FOREST_STATUSES = List.of(
        "growing", "ready_to_be_harvested", "harvested"
    );
    private static final List<String> TREE_STATUSES = List.of(
        "growing", "fruiting", "harvesting", "harvested"
    );

    private final UserRepository userRepository;
    private final HarvestRepository harvestRepository;
    private final AlertRepository alertRepository;

    public CoordinatorController(
        UserRepository userRepository,
        HarvestRepository harvestRepository,
        AlertRepository alertRepository
    ) {
        this.userRepository = userRepository;
        this.harvestRepository = harvestRepository;
        this.alertRepository = alertRepository;
    }

    @GetMapping("/overview")
    public ResponseEntity<Map<String, Object>> getOverview() {
        List<User> farmers = userRepository.findAll().stream()
            .filter(user -> "farmer".equals(user.getRole()))
            .toList();
        List<Harvest> harvests = harvestRepository.findAll();
        List<Alert> alerts = alertRepository.findAll();

        Map<String, String> farmerNames = farmers.stream()
            .collect(Collectors.toMap(User::getId, User::getUsername, (first, second) -> first));
        Map<String, Integer> forestStatuses = emptyCounts(FOREST_STATUSES);
        Map<String, Integer> treeStatuses = emptyCounts(TREE_STATUSES);

        int forestCount = 0;
        int totalTrees = 0;
        for (User farmer : farmers) {
            if (farmer.getForests() == null) {
                continue;
            }
            for (Forest forest : farmer.getForests()) {
                forestCount++;
                incrementIfPresent(forestStatuses, forest.getStatus());
                if (forest.getTrees() == null) {
                    continue;
                }
                totalTrees += forest.getTrees().size();
                for (Tree tree : forest.getTrees()) {
                    incrementIfPresent(treeStatuses, tree.getLifecycleStatus());
                }
            }
        }

        Map<String, Integer> harvestStatuses = emptyCounts(HARVEST_STATUSES);
        for (Harvest harvest : harvests) {
            incrementIfPresent(harvestStatuses, harvest.getStatus());
        }

        List<Map<String, Object>> activeHarvests = harvests.stream()
            .filter(harvest -> !"COMPLETED".equals(harvest.getStatus()))
            .sorted(Comparator
                .comparing((Harvest harvest) -> !"URGENT".equals(harvest.getUrgency()))
                .thenComparing(Harvest::getPlannedStartDate, Comparator.nullsLast(Comparator.naturalOrder())))
            .limit(6)
            .map(harvest -> harvestSummary(harvest, farmerNames))
            .toList();

        long openRequests = alerts.stream()
            .filter(alert -> "OPEN".equals(alert.getStatus()))
            .count();
        long urgentRequests = alerts.stream()
            .filter(alert -> "OPEN".equals(alert.getStatus()) && "URGENT".equals(alert.getUrgency()))
            .count();

        Map<String, Object> overview = new LinkedHashMap<>();
        overview.put("farmerCount", farmers.size());
        overview.put("forestCount", forestCount);
        overview.put("totalTrees", totalTrees);
        overview.put("activeHarvestCount", harvests.stream()
            .filter(harvest -> !"COMPLETED".equals(harvest.getStatus()))
            .count());
        overview.put("completedHarvestCount", harvestStatuses.get("COMPLETED"));
        overview.put("harvestStatusBreakdown", harvestStatuses);
        overview.put("forestStatusBreakdown", forestStatuses);
        overview.put("treeLifecycleBreakdown", treeStatuses);
        overview.put("openRequestCount", openRequests);
        overview.put("urgentRequestCount", urgentRequests);
        overview.put("activeHarvests", activeHarvests);
        return ResponseEntity.ok(overview);
    }

    @GetMapping("/general/forests")
    public List<CoordinatorForestMapEntry> getFarmerForests() {
        return userRepository.findByRole("farmer").stream()
            .sorted(Comparator.comparing(
                User::getUsername,
                Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER)
            ))
            .filter(farmer -> farmer.getForests() != null)
            .flatMap(farmer -> farmer.getForests().stream()
                .filter(forest -> forest != null)
                .map(forest -> new CoordinatorForestMapEntry(
                    forest.getId(),
                    forest.getName(),
                    forest.getLocation(),
                    forest.getLatitude(),
                    forest.getLongitude(),
                    farmer.getId(),
                    farmer.getUsername(),
                    forest.getTrees() == null
                        ? List.of()
                        : forest.getTrees().stream()
                            .filter(tree -> tree != null)
                            .map(Tree::getLifecycleStatus)
                            .toList()
                )))
            .toList();
    }

    @GetMapping("/harvest-plans")
    public List<HarvestPlanProgress> getHarvestPlans() {
        Map<String, Forest> grovesById = new HashMap<>();
        for (User farmer : userRepository.findByRole("farmer")) {
            if (farmer.getForests() == null) {
                continue;
            }
            for (Forest forest : farmer.getForests()) {
                if (forest != null && forest.getId() != null) {
                    grovesById.putIfAbsent(forest.getId(), forest);
                }
            }
        }

        return harvestRepository.findAll().stream()
            .sorted(Comparator.comparing(
                Harvest::getPlannedStartDate,
                Comparator.nullsLast(Comparator.naturalOrder())
            ))
            .map(harvest -> {
                Forest forest = grovesById.get(harvest.getForestId());
                List<Tree> trees = forest == null || forest.getTrees() == null
                    ? List.of()
                    : forest.getTrees();
                long harvestedTreeCount = trees.stream()
                    .filter(tree -> tree != null && "harvested".equals(tree.getLifecycleStatus()))
                    .count();
                return new HarvestPlanProgress(harvest, trees.size(), harvestedTreeCount);
            })
            .toList();
    }

    private static Map<String, Integer> emptyCounts(List<String> keys) {
        Map<String, Integer> counts = new LinkedHashMap<>();
        keys.forEach(key -> counts.put(key, 0));
        return counts;
    }

    private static void incrementIfPresent(Map<String, Integer> counts, String key) {
        if (counts.containsKey(key)) {
            counts.put(key, counts.get(key) + 1);
        }
    }

    private static Map<String, Object> harvestSummary(Harvest harvest, Map<String, String> farmerNames) {
        Map<String, Object> summary = new HashMap<>();
        summary.put("id", harvest.getId());
        summary.put("forestName", harvest.getForestName());
        summary.put("farmerName", farmerNames.get(harvest.getFarmerId()));
        summary.put("status", harvest.getStatus());
        summary.put("urgency", harvest.getUrgency());
        summary.put("plannedStartDate", harvest.getPlannedStartDate());
        return summary;
    }

    public record HarvestPlanProgress(Harvest harvest, int treeCount, long harvestedTreeCount) {}

    public record CoordinatorForestMapEntry(
        String id,
        String name,
        String location,
        Double latitude,
        Double longitude,
        String farmerId,
        String farmerName,
        List<String> treeStatuses
    ) {}
}
