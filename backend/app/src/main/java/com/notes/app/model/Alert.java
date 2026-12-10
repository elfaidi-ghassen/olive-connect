package com.notes.app.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Document(collection = "alerts")
@CompoundIndex(name = "forest_created_at_lookup_idx", def = "{ 'forestId': 1, 'createdAt': -1 }")
public class Alert {
    @Id
    private String id;
    
    private String forestId;
    private String forestName;
    private String message;
    private String urgency;      // NORMAL, URGENT
    private String category;     // NEW: TRANSPORT, PRESSING, EQUIPMENT, LABOR, OTHER
    
    private LocalDate targetServiceDate; // When the farmer needs the service
    private String status;       // OPEN, RESOLVED
    
    private String createdBy;
    private LocalDateTime createdAt;
    
    private String resolvedBy;
    private LocalDateTime resolvedAt;
    private String agentResponse;

    public Alert() {
        this.id = UUID.randomUUID().toString();
        this.status = "OPEN";
        this.createdAt = LocalDateTime.now(); // ✅ Automatic creation timestamp
    }

    // Getters & Setters for all fields including new ones
    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getForestId() { return forestId; }
    public void setForestId(String forestId) { this.forestId = forestId; }
    public String getForestName() { return forestName; }
    public void setForestName(String forestName) { this.forestName = forestName; }
    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
    public String getUrgency() { return urgency; }
    public void setUrgency(String urgency) { this.urgency = urgency; }
    
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    
    public LocalDate getTargetServiceDate() { return targetServiceDate; }
    public void setTargetServiceDate(LocalDate targetServiceDate) { this.targetServiceDate = targetServiceDate; }
    
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getCreatedBy() { return createdBy; }
    public void setCreatedBy(String createdBy) { this.createdBy = createdBy; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public String getResolvedBy() { return resolvedBy; }
    public void setResolvedBy(String resolvedBy) { this.resolvedBy = resolvedBy; }
    public LocalDateTime getResolvedAt() { return resolvedAt; }
    public void setResolvedAt(LocalDateTime resolvedAt) { this.resolvedAt = resolvedAt; }
    public String getAgentResponse() { return agentResponse; }
    public void setAgentResponse(String agentResponse) { this.agentResponse = agentResponse; }
}