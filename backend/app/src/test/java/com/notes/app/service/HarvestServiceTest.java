package com.notes.app.service;

import com.notes.app.model.Harvest;
import com.notes.app.model.Notification;
import com.notes.app.repository.HarvestRepository;
import com.notes.app.repository.NotificationRepository;
import com.notes.app.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class HarvestServiceTest {

    @Mock
    private HarvestRepository harvestRepository;

    @Mock
    private NotificationRepository notificationRepository;

    @Mock
    private HarvestStaffAvailabilityService staffAvailabilityService;

    @Mock
    private UserRepository userRepository;

    @Mock
    private Authentication authentication;

    private HarvestService harvestService;

    @BeforeEach
    void setUp() {
        harvestService = new HarvestService(
            harvestRepository,
            notificationRepository,
            staffAvailabilityService,
            userRepository
        );
        when(authentication.getName()).thenReturn("general-coordinator");
        doReturn(List.of(new SimpleGrantedAuthority("ROLE_COORDINATOR_GENERAL")))
            .when(authentication).getAuthorities();
    }

    @Test
    void notifiesFarmerWhenGatheringStarts() {
        givenHarvest("PLANNED");

        harvestService.updateStatus("harvest-1", "GATHERING", null, null, authentication);

        Notification notification = captureNotification();
        assertEquals("farmer-1", notification.getUserId());
        assertEquals("harvest-1", notification.getRelatedId());
        assertEquals("Harvest plan for North Grove has started gathering.", notification.getMessage());
        assertFalse(notification.isRead());
    }

    @Test
    void notifiesFarmerWhenHarvestIsCompleted() {
        Harvest harvest = givenHarvest("DELIVERED");
        harvest.setStaffIds(List.of("staff-1"));

        harvestService.updateStatus("harvest-1", "COMPLETED", null, null, authentication);

        Notification notification = captureNotification();
        assertEquals("farmer-1", notification.getUserId());
        assertEquals("harvest-1", notification.getRelatedId());
        assertEquals("Harvest plan for North Grove has been completed.", notification.getMessage());
        assertFalse(notification.isRead());
        verify(staffAvailabilityService).refreshAvailability(List.of("staff-1"));
    }

    @Test
    void doesNotNotifyFarmerForOtherHarvestTransitions() {
        givenHarvest("GATHERED");

        harvestService.updateStatus("harvest-1", "IN_TRANSIT", null, null, authentication);

        verify(notificationRepository, never()).save(org.mockito.ArgumentMatchers.any(Notification.class));
    }

    private Harvest givenHarvest(String status) {
        Harvest harvest = new Harvest();
        harvest.setId("harvest-1");
        harvest.setFarmerId("farmer-1");
        harvest.setForestName("North Grove");
        harvest.setStatus(status);
        when(harvestRepository.findById("harvest-1")).thenReturn(Optional.of(harvest));
        when(harvestRepository.save(harvest)).thenReturn(harvest);
        return harvest;
    }

    private Notification captureNotification() {
        ArgumentCaptor<Notification> captor = ArgumentCaptor.forClass(Notification.class);
        verify(notificationRepository).save(captor.capture());
        return captor.getValue();
    }
}
