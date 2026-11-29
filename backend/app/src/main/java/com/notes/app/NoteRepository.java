package com.notes.app;

import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface NoteRepository extends MongoRepository<Note, String> {
    List<Note> findByOwnerId(String ownerId);
    Optional<Note> findByIdAndOwnerId(String id, String ownerId);
}