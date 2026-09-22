package com.evaluationengine.authservice;

import com.evaluationengine.authservice.entity.Role;
import com.evaluationengine.authservice.entity.User;
import com.evaluationengine.authservice.repository.UserRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@Transactional
class UserRepositoryTest {

    @Autowired
    private UserRepository userRepository;

    @Test
    @DisplayName("Should save and find user by email and student ID in PostgreSQL")
    void testSaveAndFindUser() {
        User user = new User();
        user.setName("Test Student");
        user.setEmail("STUDENT@Example.Com");
        user.setPasswordHash("$2a$10$hashedPasswordHere");
        user.setRole(Role.STUDENT);
        user.setStudentId("STU12345");
        user.setDepartment("Computer Science");

        User saved = userRepository.save(user);

        assertThat(saved.getId()).isNotNull();
        assertThat(saved.getCreatedAt()).isNotNull();
        assertThat(saved.getEmail()).isEqualTo("student@example.com");

        Optional<User> foundByEmail = userRepository.findByEmail("student@example.com");
        assertThat(foundByEmail).isPresent();
        assertThat(foundByEmail.get().getName()).isEqualTo("Test Student");

        boolean existsEmail = userRepository.existsByEmail("student@example.com");
        assertThat(existsEmail).isTrue();

        Optional<User> foundByStudentId = userRepository.findByStudentId("STU12345");
        assertThat(foundByStudentId).isPresent();
        assertThat(foundByStudentId.get().getDepartment()).isEqualTo("Computer Science");

        boolean existsStudentId = userRepository.existsByStudentId("STU12345");
        assertThat(existsStudentId).isTrue();
    }
}
