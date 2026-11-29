package com.evaluationengine.authservice.repository;

import com.evaluationengine.authservice.entity.Role;
import com.evaluationengine.authservice.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    Optional<User> findByStudentId(String studentId);

    boolean existsByStudentId(String studentId);

    List<User> findByRole(Role role);

    List<User> findByStatus(String status);

    @Query("SELECT u FROM User u WHERE u.role = :role AND ((:department IS NOT NULL AND LOWER(u.department) = LOWER(:department)) OR (:facultyId IS NOT NULL AND u.createdByUserId = :facultyId))")
    List<User> findFacultyScopedStudents(@Param("role") Role role, @Param("department") String department, @Param("facultyId") Long facultyId);
}
