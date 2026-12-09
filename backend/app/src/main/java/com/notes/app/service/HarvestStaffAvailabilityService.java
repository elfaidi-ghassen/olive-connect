package com.notes.app.service;

import com.notes.app.model.Harvest;
import com.notes.app.model.HarvestStaff;
import com.notes.app.repository.HarvestRepository;
import com.notes.app.repository.HarvestStaffRepository;
import org.springframework.stereotype.Service;

import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.Set;

@Service
public class HarvestStaffAvailabilityService {

    private static final Set<String> STAFFING_STATUSES = Set.of(
        "PLANNED", "GATHERING", "GATHERED", "IN_TRANSIT"
    );

    private final HarvestRepository harvestRepository;
    private final HarvestStaffRepository staffRepository;

    public HarvestStaffAvailabilityService(
        HarvestRepository harvestRepository,
        HarvestStaffRepository staffRepository
    ) {
        this.harvestRepository = harvestRepository;
        this.staffRepository = staffRepository;
    }

    public boolean isAssignedToActiveHarvest(String staffId) {
        return harvestRepository.findByStaffIdsContaining(staffId).stream()
            .anyMatch(harvest -> STAFFING_STATUSES.contains(harvest.getStatus()));
    }

    public void refreshAvailability(Collection<String> staffIds) {
        for (String staffId : new LinkedHashSet<>(staffIds)) {
            staffRepository.findById(staffId).ifPresent(staff -> {
                staff.setAvailable(!isAssignedToActiveHarvest(staffId));
                staffRepository.save(staff);
            });
        }
    }

    public boolean isStaffingStatus(String status) {
        return STAFFING_STATUSES.contains(status);
    }
}
