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
    private LocalDateTime expectedDate;
    private LocalDateTime startDate;
    private LocalDateTime endDate;
    private String status; // PLANNED, GATHERING, GATHERED, TRANSPORT, PRESSING, PRESSED, DELIVERED, DONE
    
    private double totalOliveWeightKg;
    private double totalOilLiters;
    private double yieldPercentage;
    
    private List<HarvestLog> historyLog;

    public Harvest() {
        this.id = UUID.randomUUID().toString();
        this.status = "PLANNED";
        this.historyLog = new ArrayList<>();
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
    public LocalDateTime getExpectedDate() { return expectedDate; }
    public void setExpectedDate(LocalDateTime expectedDate) { this.expectedDate = expectedDate; }
    public LocalDateTime getStartDate() { return startDate; }
    public void setStartDate(LocalDateTime startDate) { this.startDate = startDate; }
    public LocalDateTime getEndDate() { return endDate; }
    public void setEndDate(LocalDateTime endDate) { this.endDate = endDate; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public double getTotalOliveWeightKg() { return totalOliveWeightKg; }
    public void setTotalOliveWeightKg(double totalOliveWeightKg) { this.totalOliveWeightKg = totalOliveWeightKg; }
    public double getTotalOilLiters() { return totalOilLiters; }
    public void setTotalOilLiters(double totalOilLiters) { this.totalOilLiters = totalOilLiters; }
    public double getYieldPercentage() { return yieldPercentage; }
    public void setYieldPercentage(double yieldPercentage) { this.yieldPercentage = yieldPercentage; }
    public List<HarvestLog> getHistoryLog() { return historyLog; }
    public void setHistoryLog(List<HarvestLog> historyLog) { this.historyLog = historyLog; }
}