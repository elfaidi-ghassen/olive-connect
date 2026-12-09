package com.notes.app.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Document(collection = "harvests")
public class Harvest {
    @Id
    private String id;
    private String farmerId;
    private String forestId;
    private String forestName;
    
    private String urgency; // URGENT, NORMAL
    private Double totalOliveWeightKg; // Null until gathered
    private Double totalOilLiters;     // Null until pressed
    
    private String status; // PLANNED, GATHERING, GATHERED, IN_TRANSIT, PRESSING, PRESSED, DELIVERED, COMPLETED
    
    private LocalDateTime plannedDate;
    private LocalDateTime startDate;
    private LocalDateTime endDate;
    
    private List<HarvestLog> historyLog;

    public Harvest() {
        this.id = UUID.randomUUID().toString();
        this.status = "PLANNED";
        this.historyLog = new ArrayList<>();
        this.plannedDate = LocalDateTime.now();
    }

    // Getters and Setters
    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getFarmerId() { return farmerId; }
    public void setFarmerId(String farmerId) { this.farmerId = farmerId; }
    public String getForestId() { return forestId; }
    public void setForestId(String forestId) { this.forestId = forestId; }
    public String getForestName() { return forestName; }
    public void setForestName(String forestName) { this.forestName = forestName; }
    public String getUrgency() { return urgency; }
    public void setUrgency(String urgency) { this.urgency = urgency; }
    public Double getTotalOliveWeightKg() { return totalOliveWeightKg; }
    public void setTotalOliveWeightKg(Double totalOliveWeightKg) { this.totalOliveWeightKg = totalOliveWeightKg; }
    public Double getTotalOilLiters() { return totalOilLiters; }
    public void setTotalOilLiters(Double totalOilLiters) { this.totalOilLiters = totalOilLiters; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public LocalDateTime getPlannedDate() { return plannedDate; }
    public void setPlannedDate(LocalDateTime plannedDate) { this.plannedDate = plannedDate; }
    public LocalDateTime getStartDate() { return startDate; }
    public void setStartDate(LocalDateTime startDate) { this.startDate = startDate; }
    public LocalDateTime getEndDate() { return endDate; }
    public void setEndDate(LocalDateTime endDate) { this.endDate = endDate; }
    public List<HarvestLog> getHistoryLog() { return historyLog; }
    public void setHistoryLog(List<HarvestLog> historyLog) { this.historyLog = historyLog; }
}