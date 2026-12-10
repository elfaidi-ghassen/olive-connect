package com.notes.app.repository;

import com.notes.app.model.Harvest;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface HarvestRepository extends MongoRepository<Harvest, String> {
    List<Harvest> findByFarmerId(String farmerId);
    List<Harvest> findByStatus(String status);
    Optional<Harvest> findByIdAndFarmerId(String id, String farmerId);
    boolean existsByStaffIdsContaining(String staffId);
    boolean existsByStaffIdsContainingAndStatusIn(String staffId, Collection<String> statuses);
}