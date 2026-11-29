package com.notes.app;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/notes")
public class NoteController {

    private final NoteRepository repository;

    public NoteController(NoteRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public List<Note> getAll(Authentication auth) {
        return repository.findByOwnerId(auth.getName());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Note> getById(@PathVariable String id, Authentication auth) {
        return repository.findByIdAndOwnerId(id, auth.getName())
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public Note create(@RequestBody Note note, Authentication auth) {
        note.setId(null);
        note.setOwnerId(auth.getName());   // ignore whatever the client sent
        return repository.save(note);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Note> update(@PathVariable String id,
                                       @RequestBody Note updated,
                                       Authentication auth) {
        return repository.findByIdAndOwnerId(id, auth.getName())
                .map(existing -> {
                    existing.setTitle(updated.getTitle());
                    existing.setContent(updated.getContent());
                    return ResponseEntity.ok(repository.save(existing));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable String id, Authentication auth) {
        return repository.findByIdAndOwnerId(id, auth.getName())
                .map(existing -> {
                    repository.delete(existing);
                    return ResponseEntity.noContent().<Void>build();
                })
                .orElse(ResponseEntity.notFound().build());
    }
}