package com.notes.app.controller;

import com.notes.app.controller.CoordinatorManagementController.GroveGrid;
import com.notes.app.controller.CoordinatorManagementController.TreeStatusBatchRequest;
import com.notes.app.model.Forest;
import com.notes.app.model.Harvest;
import com.notes.app.model.Tree;
import com.notes.app.model.User;
import com.notes.app.repository.HarvestRepository;
import com.notes.app.repository.HarvestStaffRepository;
import com.notes.app.repository.UserRepository;
import com.notes.app.service.HarvestStaffAvailabilityService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CoordinatorManagementControllerTest {

    @Mock
    private HarvestStaffRepository staffRepository;

    @Mock
    private HarvestRepository harvestRepository;

    @Mock
    private HarvestStaffAvailabilityService staffAvailabilityService;

    @Mock
    private UserRepository userRepository;

    private CoordinatorManagementController controller;

    @BeforeEach
    void setUp() {
        controller = new CoordinatorManagementController(
            staffRepository,
            harvestRepository,
            staffAvailabilityService,
            userRepository
        );
    }

    @Test
    void advancesMultipleTreesAndSavesTheGroveOnce() {
        Tree firstTree = tree("tree-1", "growing");
        Tree secondTree = tree("tree-2", "growing");
        Tree untouchedTree = tree("tree-3", "harvesting");
        User farmer = givenGrove(firstTree, secondTree, untouchedTree);

        ResponseEntity<?> response = controller.advanceGroveTrees(
            "harvest-1",
            new TreeStatusBatchRequest(List.of("tree-1", "tree-2"), "fruiting")
        );

        assertEquals(HttpStatus.OK, response.getStatusCode());
        GroveGrid updatedGrid = assertInstanceOf(GroveGrid.class, response.getBody());
        assertEquals(List.of("fruiting", "fruiting", "harvesting"), updatedGrid.trees().stream()
            .map(CoordinatorManagementController.GroveTree::lifecycleStatus)
            .toList());
        verify(userRepository, times(1)).save(farmer);
    }

    @Test
    void rejectsMixedLifecycleStagesWithoutChangingAnyTree() {
        Tree growingTree = tree("tree-1", "growing");
        Tree fruitingTree = tree("tree-2", "fruiting");
        User farmer = givenGrove(growingTree, fruitingTree);

        ResponseEntity<?> response = controller.advanceGroveTrees(
            "harvest-1",
            new TreeStatusBatchRequest(List.of("tree-1", "tree-2"), "fruiting")
        );

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertEquals("growing", growingTree.getLifecycleStatus());
        assertEquals("fruiting", fruitingTree.getLifecycleStatus());
        verify(userRepository, never()).save(farmer);
    }

    @Test
    void marksGroveHarvestedWhenBulkUpdateHarvestsEveryTree() {
        Tree firstTree = tree("tree-1", "harvesting");
        Tree secondTree = tree("tree-2", "harvesting");
        User farmer = givenGrove(firstTree, secondTree);

        ResponseEntity<?> response = controller.advanceGroveTrees(
            "harvest-1",
            new TreeStatusBatchRequest(List.of("tree-1", "tree-2"), "harvested")
        );

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals("harvested", farmer.getForests().get(0).getStatus());
        verify(userRepository, times(1)).save(farmer);
    }

    private User givenGrove(Tree... trees) {
        Forest forest = new Forest();
        forest.setId("forest-1");
        forest.setName("Test grove");
        forest.setRows(1);
        forest.setColumns(trees.length);
        forest.setTrees(List.of(trees));

        User farmer = new User();
        farmer.setId("farmer-1");
        farmer.setForests(List.of(forest));

        Harvest harvest = new Harvest();
        harvest.setId("harvest-1");
        harvest.setFarmerId(farmer.getId());
        harvest.setForestId(forest.getId());
        harvest.setStatus("GATHERING");

        when(harvestRepository.findById("harvest-1")).thenReturn(Optional.of(harvest));
        when(userRepository.findById("farmer-1")).thenReturn(Optional.of(farmer));
        return farmer;
    }

    private Tree tree(String id, String status) {
        Tree tree = new Tree(id, 1, 1);
        tree.setLifecycleStatus(status);
        return tree;
    }
}
