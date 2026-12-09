package com.notes.app.service;

import com.notes.app.model.Forest;
import com.notes.app.model.User;
import com.notes.app.repository.UserRepository;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class UserService {

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public List<Forest> getForestsByUsername(String username) {
        User user = userRepository.findByUsername(username)
            .orElseThrow(() -> new UsernameNotFoundException("User not found"));
        return user.getForests();
    }

    public User addForest(String username, Forest newForest) {
        User user = userRepository.findByUsername(username)
            .orElseThrow(() -> new UsernameNotFoundException("User not found"));
        
        // The Forest constructor in the model already generates the trees!
        user.getForests().add(newForest);
        return userRepository.save(user);
    }

    public User removeForest(String username, String forestId) {
        User user = userRepository.findByUsername(username)
            .orElseThrow(() -> new UsernameNotFoundException("User not found"));
        
        user.getForests().removeIf(forest -> forest.getId().equals(forestId));
        return userRepository.save(user);
    }
}