package com.notes.app.repository;

import com.notes.app.model.HarvestStaff;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface HarvestStaffRepository extends MongoRepository<HarvestStaff, String> {
}
