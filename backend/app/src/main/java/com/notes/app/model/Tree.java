package com.notes.app.model;

public class Tree {
    private String id; 
    private int row;
    private int col;
    private String lifecycleStatus; // growing, fruiting, harvesting, harvested
    private double lastYieldLiters;

    public Tree() {}

    public Tree(String id, int row, int col) {
        this.id = id;
        this.row = row;
        this.col = col;
        this.lifecycleStatus = "growing"; // Default state
        this.lastYieldLiters = 0.0;
    }

    // Getters and Setters
    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public int getRow() { return row; }
    public void setRow(int row) { this.row = row; }
    public int getCol() { return col; }
    public void setCol(int col) { this.col = col; }
    public String getLifecycleStatus() { return lifecycleStatus; }
    public void setLifecycleStatus(String lifecycleStatus) { this.lifecycleStatus = lifecycleStatus; }
    public double getLastYieldLiters() { return lastYieldLiters; }
    public void setLastYieldLiters(double lastYieldLiters) { this.lastYieldLiters = lastYieldLiters; }
}