package com.evaluationengine.authservice;

import com.evaluationengine.authservice.dto.UserCreateRequest;
import com.evaluationengine.authservice.dto.UserStatusUpdateRequest;
import com.evaluationengine.authservice.dto.UserUpdateRequest;
import com.evaluationengine.authservice.entity.Role;
import com.evaluationengine.authservice.entity.User;
import com.evaluationengine.authservice.repository.UserRepository;
import com.evaluationengine.authservice.service.JwtService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class UserControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    private User adminUser;
    private User facultyUser;
    private User studentUser;
    private User otherFacultyUser;
    private User otherStudentUser;

    private String adminToken;
    private String facultyToken;
    private String studentToken;

    @BeforeEach
    void setUp() {
        adminUser = userRepository.findByEmail("admin@gmail.com")
                .orElseGet(() -> userRepository.save(new User("ADM-001", "Admin", "admin@gmail.com", passwordEncoder.encode("password123"), Role.ADMIN, "Administration")));
        adminToken = jwtService.generateToken(adminUser);

        facultyUser = userRepository.findByEmail("faculty@gmail.com")
                .orElseGet(() -> userRepository.save(new User("FAC-001", "Faculty", "faculty@gmail.com", passwordEncoder.encode("password123"), Role.FACULTY, "Computer Science")));
        facultyToken = jwtService.generateToken(facultyUser);

        studentUser = userRepository.findByEmail("student@gmail.com")
                .orElseGet(() -> {
                    User s = new User("STU-001", "Student", "student@gmail.com", passwordEncoder.encode("password123"), Role.STUDENT, "Computer Science");
                    s.setCreatedByUserId(facultyUser.getId());
                    return userRepository.save(s);
                });
        studentToken = jwtService.generateToken(studentUser);

        // Another department faculty and student
        otherFacultyUser = userRepository.findByEmail("other.faculty@gmail.com")
                .orElseGet(() -> userRepository.save(new User("FAC-999", "Other Faculty", "other.faculty@gmail.com", passwordEncoder.encode("password123"), Role.FACULTY, "Mechanical")));

        otherStudentUser = userRepository.findByEmail("other.student@gmail.com")
                .orElseGet(() -> {
                    User s = new User("STU-999", "Other Student", "other.student@gmail.com", passwordEncoder.encode("password123"), Role.STUDENT, "Mechanical");
                    s.setCreatedByUserId(otherFacultyUser.getId());
                    return userRepository.save(s);
                });
    }

    @Test
    @DisplayName("Admin can view all users")
    void testAdminGetAllUsers() throws Exception {
        mockMvc.perform(get("/api/users")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(3))))
                .andExpect(jsonPath("$[*].email", hasItem("admin@gmail.com")))
                .andExpect(jsonPath("$[*].email", hasItem("faculty@gmail.com")))
                .andExpect(jsonPath("$[*].email", hasItem("student@gmail.com")));
    }

    @Test
    @DisplayName("Faculty can only view scoped students, not admin or other faculty")
    void testFacultyGetAllUsersScoped() throws Exception {
        mockMvc.perform(get("/api/users")
                        .header("Authorization", "Bearer " + facultyToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].email", not(hasItem("admin@gmail.com"))))
                .andExpect(jsonPath("$[*].email", not(hasItem("faculty@gmail.com"))))
                .andExpect(jsonPath("$[*].email", not(hasItem("other.faculty@gmail.com"))))
                .andExpect(jsonPath("$[*].email", not(hasItem("other.student@gmail.com"))))
                .andExpect(jsonPath("$[*].email", hasItem("student@gmail.com")));
    }

    @Test
    @DisplayName("Student cannot view user directory (403 Forbidden)")
    void testStudentGetAllUsersForbidden() throws Exception {
        mockMvc.perform(get("/api/users")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Unauthenticated request to /api/users returns 401 Unauthorized")
    void testUnauthenticatedUsersEndpoint() throws Exception {
        mockMvc.perform(get("/api/users"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("Admin can create Faculty account")
    void testAdminCreateFaculty() throws Exception {
        UserCreateRequest req = new UserCreateRequest(
                "Prof Alan", "prof.alan@gmail.com", "alanPass123",
                Role.FACULTY, "FAC-ALAN-1", "Electrical", "ACTIVE"
        );

        mockMvc.perform(post("/api/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email", is("prof.alan@gmail.com")))
                .andExpect(jsonPath("$.role", is("FACULTY")))
                .andExpect(jsonPath("$.department", is("Electrical")));
    }

    @Test
    @DisplayName("Faculty cannot create Faculty or Admin account (403 Forbidden)")
    void testFacultyCannotCreateFaculty() throws Exception {
        UserCreateRequest req = new UserCreateRequest(
                "Prof Alan", "prof.alan2@gmail.com", "alanPass123",
                Role.FACULTY, "FAC-ALAN-2", "Computer Science", "ACTIVE"
        );

        mockMvc.perform(post("/api/users")
                        .header("Authorization", "Bearer " + facultyToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Faculty can create Student account within department")
    void testFacultyCreateStudent() throws Exception {
        UserCreateRequest req = new UserCreateRequest(
                "Bob Student", "bob.student@gmail.com", "bobPass123",
                Role.STUDENT, "STU-BOB-1", "Computer Science", "ACTIVE"
        );

        mockMvc.perform(post("/api/users")
                        .header("Authorization", "Bearer " + facultyToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email", is("bob.student@gmail.com")))
                .andExpect(jsonPath("$.role", is("STUDENT")))
                .andExpect(jsonPath("$.department", is("Computer Science")));
    }

    @Test
    @DisplayName("Admin cannot deactivate their own account (400 Bad Request)")
    void testAdminCannotDeactivateSelf() throws Exception {
        UserStatusUpdateRequest req = new UserStatusUpdateRequest("INACTIVE");

        mockMvc.perform(patch("/api/users/" + adminUser.getId() + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("cannot deactivate their own account")));
    }

    @Test
    @DisplayName("Admin can deactivate another user and deactivated user cannot log in")
    void testDeactivationBlocksLogin() throws Exception {
        User target = new User("STU-DEACT-1", "Deact Student", "deact.student@gmail.com",
                passwordEncoder.encode("password123"), Role.STUDENT, "Computer Science");
        target = userRepository.save(target);

        // Deactivate
        UserStatusUpdateRequest req = new UserStatusUpdateRequest("INACTIVE");
        mockMvc.perform(patch("/api/users/" + target.getId() + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("INACTIVE")));

        // Attempt login
        Map<String, Object> loginBody = Map.of(
                "email", "deact.student@gmail.com",
                "password", "password123"
        );

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginBody)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message", containsString("deactivated")));
    }

    @Test
    @DisplayName("Faculty cannot deactivate student outside their department (403 Forbidden)")
    void testFacultyCannotDeactivateOutOfScopeStudent() throws Exception {
        UserStatusUpdateRequest req = new UserStatusUpdateRequest("INACTIVE");

        mockMvc.perform(patch("/api/users/" + otherStudentUser.getId() + "/status")
                        .header("Authorization", "Bearer " + facultyToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Admin can update permitted user fields")
    void testAdminUpdateUser() throws Exception {
        UserUpdateRequest req = new UserUpdateRequest("Updated Student Name", null, "Data Science", "STU-001-UPD");

        mockMvc.perform(put("/api/users/" + studentUser.getId())
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name", is("Updated Student Name")))
                .andExpect(jsonPath("$.department", is("Data Science")))
                .andExpect(jsonPath("$.studentId", is("STU-001-UPD")));
    }
}
