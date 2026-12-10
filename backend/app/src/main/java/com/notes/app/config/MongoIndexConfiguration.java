package com.notes.app.config;

import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.index.Index;

@Configuration
public class MongoIndexConfiguration {

    @Bean
    ApplicationRunner notificationIndexes(MongoTemplate mongoTemplate) {
        return args -> mongoTemplate.indexOps("notifications").createIndex(
            new Index()
                .on("userId", Sort.Direction.ASC)
                .on("read", Sort.Direction.ASC)
                .named("user_unread_lookup_idx")
        );
    }
}
