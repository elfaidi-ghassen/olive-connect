package com.notes.app.repository;

import com.notes.app.model.Harvest;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;

public interface HarvestRepository extends MongoRepository<Harvest, String> {
    
    // Find all harvests for a specific farmer
    List<Harvest> findByFarmerId(String farmerId);
    
    // Find harvests by status (useful for Coordinators to see what's "GATHERED" or "PRESSING")
    List<Harvest> findByStatus(String status);
    
    // Find a specific harvest for a specific forest
    List<Harvest> findByForestIdAndFarmerId(String forestId, String farmerId);
}