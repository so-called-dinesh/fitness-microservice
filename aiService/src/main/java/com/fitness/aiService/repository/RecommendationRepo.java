package com.fitness.aiService.repository;

import com.fitness.aiService.model.Recommendations;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface RecommendationRepo extends MongoRepository<Recommendations, String> {

    Page<Recommendations> findByUserId(String userId, Pageable pageable);

    Optional<Recommendations> findByActivityId(String activityId);
}
