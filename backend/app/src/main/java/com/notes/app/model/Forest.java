package com.notes.app.model;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

public class Forest {
    private String id;
    private String name;
    private String location;
    private Double latitude;
    private Double longitude;
    private String oliveType;
    private int rows;
    private int columns;
    private String status; // growing, ready_to_be_harvested, harvested
    private List<Tree> trees;

    public Forest() {
        this.trees = new ArrayList<>();
    }

    public Forest(String name, String location, String oliveType, int rows, int columns) {
        this.id = UUID.randomUUID().toString();
        this.name = name;
        this.location = location;
        this.oliveType = oliveType;
        this.rows = rows;
        this.columns = columns;
        this.status = "growing";
        this.trees = new ArrayList<>();
        
        // Generate Trees based on grid
        for (int r = 1; r <= rows; r++) {
            for (int c = 1; c <= columns; c++) {
                this.trees.add(new Tree("T-" + String.format("%02d", r) + "-" + String.format("%02d", c), r, c));
            }
        }
    }

    // Getters and Setters
    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }
    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) { this.latitude = latitude; }
    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) { this.longitude = longitude; }
    public String getOliveType() { return oliveType; }
    public void setOliveType(String oliveType) { this.oliveType = oliveType; }
    public int getRows() { return rows; }
    public void setRows(int rows) { this.rows = rows; }
    public int getColumns() { return columns; }
    public void setColumns(int columns) { this.columns = columns; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public List<Tree> getTrees() { return trees; }
    public void setTrees(List<Tree> trees) { this.trees = trees; }
}