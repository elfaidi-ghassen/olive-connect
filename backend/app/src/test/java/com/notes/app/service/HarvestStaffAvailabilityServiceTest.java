package com.notes.app.service;

import com.notes.app.repository.HarvestRepository;
import com.notes.app.repository.HarvestStaffRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class HarvestStaffAvailabilityServiceTest {

    @Mock
    private HarvestRepository harvestRepository;

    @Mock
    private HarvestStaffRepository staffRepository;

    private HarvestStaffAvailabilityService service;

    @BeforeEach
    void setUp() {
        service = new HarvestStaffAvailabilityService(harvestRepository, staffRepository);
    }

    @Test
    void checksForAnActiveAssignmentInTheDatabase() {
        when(harvestRepository.existsByStaffIdsContainingAndStatusIn(
            "staff-1",
            Set.of("PLANNED", "GATHERING", "GATHERED", "IN_TRANSIT")
        )).thenReturn(true);

        assertTrue(service.isAssignedToActiveHarvest("staff-1"));

        verify(harvestRepository).existsByStaffIdsContainingAndStatusIn(
            "staff-1",
            Set.of("PLANNED", "GATHERING", "GATHERED", "IN_TRANSIT")
        );
    }
}
