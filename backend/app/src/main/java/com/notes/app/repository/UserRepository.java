package com.notes.app.repository;

import org.springframework.data.mongodb.repository.MongoRepository;

import com.notes.app.model.User;

import java.util.Optional;

public interface UserRepository extends MongoRepository<User, String> {
    Optional<User> findByUsername(String username);
}