package com.notes.app.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.CompoundIndexes;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Document(collection = "harvests")
@CompoundIndexes({
    @CompoundIndex(
        name = "staff_status_lookup_idx",
        def = "{ 'staffIds': 1, 'status': 1 }"
    )
})
public class Harvest {

    @Id
    private String id;

    @Indexed(name = "farmer_lookup_idx")
    private String farmerId;
    private String forestId;
    private String forestName;
    private List<String> staffIds = new ArrayList<>();

    private String urgency; // NORMAL, URGENT

    // Production Metrics
    private Double totalOliveWeightKg;
    private Double totalOilLiters;

    // Lifecycle Status
    private String status; // PLANNED, GATHERING, GATHERED, IN_TRANSIT, PRESSING, PRESSED, DELIVERED, COMPLETED

    // Date Tracking
    private LocalDateTime plannedStartDate;   // When farmer wants to start
    private LocalDateTime plannedEndDate;     // When farmer wants to finish
    private LocalDateTime effectiveStartDate; // When gathering actually began
    private LocalDateTime effectiveEndDate;   // When harvest was fully completed

    // Audit Trail
    private List<HarvestLog> historyLog;

    public Harvest() {
        this.id = UUID.randomUUID().toString();
        this.status = "PLANNED";
        this.historyLog = new ArrayList<>();
    }

    // --- Getters & Setters ---

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getFarmerId() { return farmerId; }
    public void setFarmerId(String farmerId) { this.farmerId = farmerId; }

    public String getForestId() { return forestId; }
    public void setForestId(String forestId) { this.forestId = forestId; }

    public String getForestName() { return forestName; }
    public void setForestName(String forestName) { this.forestName = forestName; }

    public List<String> getStaffIds() { return staffIds == null ? List.of() : staffIds; }
    public void setStaffIds(List<String> staffIds) {
        this.staffIds = staffIds == null ? new ArrayList<>() : new ArrayList<>(staffIds);
    }

    public String getUrgency() { return urgency; }
    public void setUrgency(String urgency) { this.urgency = urgency; }

    public Double getTotalOliveWeightKg() { return totalOliveWeightKg; }
    public void setTotalOliveWeightKg(Double totalOliveWeightKg) { this.totalOliveWeightKg = totalOliveWeightKg; }

    public Double getTotalOilLiters() { return totalOilLiters; }
    public void setTotalOilLiters(Double totalOilLiters) { this.totalOilLiters = totalOilLiters; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public LocalDateTime getPlannedStartDate() { return plannedStartDate; }
    public void setPlannedStartDate(LocalDateTime plannedStartDate) { this.plannedStartDate = plannedStartDate; }

    public LocalDateTime getPlannedEndDate() { return plannedEndDate; }
    public void setPlannedEndDate(LocalDateTime plannedEndDate) { this.plannedEndDate = plannedEndDate; }

    public LocalDateTime getEffectiveStartDate() { return effectiveStartDate; }
    public void setEffectiveStartDate(LocalDateTime effectiveStartDate) { this.effectiveStartDate = effectiveStartDate; }

    public LocalDateTime getEffectiveEndDate() { return effectiveEndDate; }
    public void setEffectiveEndDate(LocalDateTime effectiveEndDate) { this.effectiveEndDate = effectiveEndDate; }

    public List<HarvestLog> getHistoryLog() { return historyLog; }
    public void setHistoryLog(List<HarvestLog> historyLog) { this.historyLog = historyLog; }
}