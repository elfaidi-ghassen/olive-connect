package com.notes.app.repository;

import com.notes.app.model.User;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends MongoRepository<User, String> {
    Optional<User> findByUsername(String username);
    List<User> findByRole(String role);
    
    // We might need this later to find a user who owns a specific forest
    // Note: This requires a specific index in MongoDB to be efficient
    Optional<User> findByForestsId(String forestId);
}