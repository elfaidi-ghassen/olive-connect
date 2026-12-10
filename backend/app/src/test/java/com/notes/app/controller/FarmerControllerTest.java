package com.notes.app.controller;

import com.notes.app.model.Alert;
import com.notes.app.model.Forest;
import com.notes.app.model.User;
import com.notes.app.repository.AlertRepository;
import com.notes.app.repository.NotificationRepository;
import com.notes.app.repository.UserRepository;
import com.notes.app.service.AlertService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class FarmerControllerTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private AlertService alertService;

    @Mock
    private AlertRepository alertRepository;

    @Mock
    private NotificationRepository notificationRepository;

    private FarmerController controller;

    @BeforeEach
    void setUp() {
        controller = new FarmerController(
            userRepository,
            alertService,
            alertRepository,
            notificationRepository
        );
    }

    @Test
    void loadsAlertsForTheFarmersForestsInNewestFirstOrder() {
        Authentication authentication = mock(Authentication.class);
        when(authentication.getName()).thenReturn("farmer");

        Forest forest = new Forest();
        forest.setId("forest-1");
        User farmer = new User();
        farmer.setForests(List.of(forest));
        when(userRepository.findByUsername("farmer")).thenReturn(Optional.of(farmer));

        List<Alert> alerts = List.of(new Alert());
        when(alertRepository.findByForestIdInOrderByCreatedAtDesc(List.of("forest-1")))
            .thenReturn(alerts);

        ResponseEntity<List<Alert>> response = controller.getMyForestAlerts(authentication);

        assertEquals(alerts, response.getBody());
        verify(alertRepository).findByForestIdInOrderByCreatedAtDesc(List.of("forest-1"));
        verify(alertRepository, never()).findAll();
    }
}
