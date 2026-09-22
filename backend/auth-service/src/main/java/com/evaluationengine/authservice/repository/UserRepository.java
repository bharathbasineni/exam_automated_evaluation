package com.evaluationengine.authservice.repository;

import com.evaluationengine.authservice.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    Optional<User> findByStudentId(String studentId);

    boolean existsByStudentId(String studentId);
}
