package com.evaluationengine.authservice;

import com.evaluationengine.authservice.entity.Role;
import com.evaluationengine.authservice.entity.User;
import com.evaluationengine.authservice.repository.UserRepository;
import com.evaluationengine.authservice.service.JwtService;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.Date;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class AuthControllerIntegrationTest {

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

    @Value("${jwt.secret}")
    private String jwtSecret;

    @Test
    @DisplayName("POST /api/auth/register should create student with Gmail and return 201 without token or passwordHash")
    void testRegisterSuccess() throws Exception {
        Map<String, Object> body = Map.of(
                "name", "Bharath Kumar",
                "studentId", "2024-CS-0001",
                "department", "CSE",
                "email", "bharath.student@gmail.com",
                "password", "password123",
                "confirmPassword", "password123"
        );

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.message", is("User registered successfully")))
                .andExpect(jsonPath("$.user.name", is("Bharath Kumar")))
                .andExpect(jsonPath("$.user.email", is("bharath.student@gmail.com")))
                .andExpect(jsonPath("$.user.role", is("STUDENT")))
                .andExpect(jsonPath("$.user.studentId", is("2024-CS-0001")))
                .andExpect(jsonPath("$.user.department", is("CSE")))
                .andExpect(jsonPath("$.token").doesNotExist())
                .andExpect(jsonPath("$.user.password").doesNotExist())
                .andExpect(jsonPath("$.user.passwordHash").doesNotExist());
    }

    @Test
    @DisplayName("Registration cannot specify ADMIN/FACULTY and always forces STUDENT")
    void testRegisterForcedStudentRole() throws Exception {
        Map<String, Object> body = Map.of(
                "name", "Attacker",
                "studentId", "2024-ATTACKER-01",
                "department", "CSE",
                "email", "attacker@gmail.com",
                "password", "password123",
                "confirmPassword", "password123",
                "role", "ADMIN" // malicious role injection attempt
        );

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.role", is("STUDENT")))
                .andExpect(jsonPath("$.user.studentId", is("2024-ATTACKER-01")));

        User user = userRepository.findByEmail("attacker@gmail.com").orElseThrow();
        assertThat(user.getRole()).isEqualTo(Role.STUDENT);
        assertThat(user.getStudentId()).isEqualTo("2024-ATTACKER-01");
    }

    @Test
    @DisplayName("Registration with missing student ID should return 400 Bad Request")
    void testRegisterMissingStudentId() throws Exception {
        Map<String, Object> body = Map.of(
                "name", "Valid Name",
                "department", "CSE",
                "email", "missing.id@gmail.com",
                "password", "password123",
                "confirmPassword", "password123"
        );

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)))
                .andExpect(jsonPath("$.message", containsString("ID Number is required")));
    }

    @Test
    @DisplayName("Registration with department as 'Not provided' should return 400 Bad Request")
    void testRegisterDepartmentNotProvided() throws Exception {
        Map<String, Object> body = Map.of(
                "name", "Valid Name",
                "studentId", "2024-CS-0088",
                "department", "Not provided",
                "email", "dept.test@gmail.com",
                "password", "password123",
                "confirmPassword", "password123"
        );

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)))
                .andExpect(jsonPath("$.message", containsString("Department is required and cannot be 'Not provided'")));
    }

    @Test
    @DisplayName("Registration with duplicate student ID should return 409 Conflict")
    void testRegisterDuplicateStudentId() throws Exception {
        User user = new User("DUPLICATE-ID-01", "Existing Student", "first.student@gmail.com",
                passwordEncoder.encode("password123"), Role.STUDENT, "IT");
        userRepository.save(user);

        Map<String, Object> body = Map.of(
                "name", "Second Student",
                "studentId", "DUPLICATE-ID-01",
                "department", "CSE",
                "email", "second.student@gmail.com",
                "password", "password123",
                "confirmPassword", "password123"
        );

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status", is(409)))
                .andExpect(jsonPath("$.message", containsString("already registered")));
    }

    @Test
    @DisplayName("Registration with invalid email format should return 400 Bad Request")
    void testRegisterInvalidEmail() throws Exception {
        Map<String, Object> body = Map.of(
                "name", "Valid Name",
                "studentId", "2024-CS-0002",
                "department", "CSE",
                "email", "invalid-email-format",
                "password", "password123",
                "confirmPassword", "password123"
        );

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)))
                .andExpect(jsonPath("$.message", containsString("Only Gmail addresses ending with @gmail.com are allowed.")));
    }

    @Test
    @DisplayName("Registration with password shorter than 8 chars should return 400")
    void testRegisterShortPassword() throws Exception {
        Map<String, Object> body = Map.of(
                "name", "Valid Name",
                "studentId", "2024-CS-0003",
                "department", "CSE",
                "email", "valid@gmail.com",
                "password", "short",
                "confirmPassword", "short"
        );

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)))
                .andExpect(jsonPath("$.message", containsString("Password must be at least 8 characters")));
    }

    @Test
    @DisplayName("Registration with password mismatch should return 400")
    void testRegisterPasswordMismatch() throws Exception {
        Map<String, Object> body = Map.of(
                "name", "Valid Name",
                "studentId", "2024-CS-0004",
                "department", "CSE",
                "email", "valid@gmail.com",
                "password", "password123",
                "confirmPassword", "password456"
        );

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)))
                .andExpect(jsonPath("$.message", is("Passwords do not match")));
    }

    @Test
    @DisplayName("Registration with duplicate email should return 409 Conflict")
    void testRegisterDuplicateEmail() throws Exception {
        User user = new User("EXISTING-ID-01", "Existing User", "existing@gmail.com",
                passwordEncoder.encode("password123"), Role.STUDENT, "IT");
        userRepository.save(user);

        Map<String, Object> body = Map.of(
                "name", "Duplicate User",
                "studentId", "NEW-ID-99",
                "department", "IT",
                "email", "EXISTING@GMAIL.COM",
                "password", "password123",
                "confirmPassword", "password123"
        );

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status", is(409)))
                .andExpect(jsonPath("$.message", containsString("already registered")));
    }

    @Test
    @DisplayName("POST /api/auth/register with valid Gmail addresses should return 201 Created")
    void testRegisterValidGmailExamples() throws Exception {
        userRepository.findByEmail("student@gmail.com").ifPresent(userRepository::delete);
        // student@gmail.com
        Map<String, Object> stuBody = Map.of(
                "name", "Student User",
                "studentId", "STU-EX-101",
                "department", "CSE",
                "email", "student@gmail.com",
                "password", "password123",
                "confirmPassword", "password123"
        );
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(stuBody)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.email", is("student@gmail.com")));

        // bharath123@gmail.com
        Map<String, Object> bharathBody = Map.of(
                "name", "Bharath User",
                "studentId", "STU-EX-102",
                "department", "IT",
                "email", "bharath123@gmail.com",
                "password", "password123",
                "confirmPassword", "password123"
        );
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(bharathBody)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.email", is("bharath123@gmail.com")));
    }

    @Test
    @DisplayName("POST /api/auth/register with non-Gmail addresses should return 400 Bad Request")
    void testRegisterNonGmailAddresses() throws Exception {
        String[] invalidEmails = {
                "student@yahoo.com",
                "student@outlook.com",
                "student@hotmail.com",
                "student@gmail.co"
        };

        for (String invalidEmail : invalidEmails) {
            Map<String, Object> body = Map.of(
                    "name", "Invalid Domain",
                    "studentId", "STU-INV-" + invalidEmail.hashCode(),
                    "department", "CSE",
                    "email", invalidEmail,
                    "password", "password123",
                    "confirmPassword", "password123"
            );

            mockMvc.perform(post("/api/auth/register")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(body)))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.status", is(400)))
                    .andExpect(jsonPath("$.message", containsString("Only Gmail addresses ending with @gmail.com are allowed.")));
        }
    }

    @Test
    @DisplayName("POST /api/auth/register with gmail.com.kdk should return 400 Bad Request")
    void testRegisterGmailComKdk() throws Exception {
        Map<String, Object> body = Map.of(
                "name", "Invalid KDK",
                "studentId", "STU-KDK-99",
                "department", "CSE",
                "email", "student@gmail.com.kdk",
                "password", "password123",
                "confirmPassword", "password123"
        );

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)))
                .andExpect(jsonPath("$.message", containsString("Only Gmail addresses ending with @gmail.com are allowed.")));
    }

    @Test
    @DisplayName("POST /api/auth/register with gmail.com.example.com should return 400 Bad Request")
    void testRegisterGmailComExampleCom() throws Exception {
        Map<String, Object> body = Map.of(
                "name", "Invalid ExampleCom",
                "studentId", "STU-EXCOM-99",
                "department", "CSE",
                "email", "student@gmail.com.example.com",
                "password", "password123",
                "confirmPassword", "password123"
        );

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)))
                .andExpect(jsonPath("$.message", containsString("Only Gmail addresses ending with @gmail.com are allowed.")));
    }

    @Test
    @DisplayName("POST /api/auth/register with missing domain should return 400 Bad Request")
    void testRegisterMissingDomain() throws Exception {
        String[] invalidEmails = {"student@gmail", "student.com", "student@"};

        for (String invalidEmail : invalidEmails) {
            Map<String, Object> body = Map.of(
                    "name", "Invalid Format",
                    "studentId", "STU-FMT-" + invalidEmail.hashCode(),
                    "department", "CSE",
                    "email", invalidEmail,
                    "password", "password123",
                    "confirmPassword", "password123"
            );

            mockMvc.perform(post("/api/auth/register")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(body)))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.status", is(400)))
                    .andExpect(jsonPath("$.message", containsString("Only Gmail addresses ending with @gmail.com are allowed.")));
        }
    }

    @Test
    @DisplayName("POST /api/auth/register with uppercase Gmail address should normalize and succeed")
    void testRegisterUppercaseGmailAddress() throws Exception {
        Map<String, Object> body = Map.of(
                "name", "Uppercase User",
                "studentId", "STU-UP-99",
                "department", "CSE",
                "email", "Student.Upper@GMAIL.COM",
                "password", "password123",
                "confirmPassword", "password123"
        );

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.email", is("student.upper@gmail.com")));

        // Login works with both lower and upper case
        Map<String, Object> loginBody = Map.of(
                "email", "student.upper@gmail.com",
                "password", "password123"
        );
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginBody)))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("POST /api/auth/login should authenticate and return JWT with user details")
    void testLoginSuccess() throws Exception {
        User user = new User("EE-STU-000002", "Login User", "login@gmail.com",
                passwordEncoder.encode("mySecretPass"), Role.STUDENT, "ECE");
        userRepository.save(user);

        Map<String, Object> loginBody = Map.of(
                "email", "LOGIN@GMAIL.COM",
                "password", "mySecretPass"
        );

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginBody)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token", notNullValue()))
                .andExpect(jsonPath("$.tokenType", is("Bearer")))
                .andExpect(jsonPath("$.user.email", is("login@gmail.com")))
                .andExpect(jsonPath("$.user.name", is("Login User")))
                .andExpect(jsonPath("$.user.studentId", is("EE-STU-000002")))
                .andExpect(jsonPath("$.user.passwordHash").doesNotExist());
    }

    @Test
    @DisplayName("POST /api/auth/login with wrong password should return 401 Unauthorized")
    void testLoginWrongPassword() throws Exception {
        User user = new User("EE-STU-000003", "Test User", "testwrong@gmail.com",
                passwordEncoder.encode("correctPass"), Role.STUDENT, "EEE");
        userRepository.save(user);

        Map<String, Object> loginBody = Map.of(
                "email", "testwrong@gmail.com",
                "password", "wrongPass"
        );

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginBody)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status", is(401)))
                .andExpect(jsonPath("$.message", is("Invalid email or password")));
    }

    @Test
    @DisplayName("POST /api/auth/login with unknown email should return 401 Unauthorized")
    void testLoginUnknownEmail() throws Exception {
        Map<String, Object> loginBody = Map.of(
                "email", "unknown@gmail.com",
                "password", "anyPassword"
        );

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginBody)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status", is(401)))
                .andExpect(jsonPath("$.message", is("Invalid email or password")));
    }

    @Test
    @DisplayName("GET /api/auth/me with valid Bearer token should return user profile without passwordHash")
    void testGetMeSuccess() throws Exception {
        User user = new User("EE-STU-000004", "Me User", "me@gmail.com",
                passwordEncoder.encode("password123"), Role.STUDENT, "CSE");
        userRepository.save(user);

        // First login to get real token
        Map<String, Object> loginBody = Map.of(
                "email", "me@gmail.com",
                "password", "password123"
        );

        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginBody)))
                .andExpect(status().isOk())
                .andReturn();

        String token = objectMapper.readTree(loginResult.getResponse().getContentAsString()).get("token").asText();

        // Call /me with Bearer token
        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name", is("Me User")))
                .andExpect(jsonPath("$.email", is("me@gmail.com")))
                .andExpect(jsonPath("$.studentId", is("EE-STU-000004")))
                .andExpect(jsonPath("$.role", is("STUDENT")))
                .andExpect(jsonPath("$.passwordHash").doesNotExist())
                .andExpect(jsonPath("$.password").doesNotExist());
    }

    @Test
    @DisplayName("GET /api/auth/me without token should return 401 Unauthorized")
    void testGetMeWithoutToken() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status", is(401)));
    }

    @Test
    @DisplayName("GET /api/auth/me with invalid token should return 401 Unauthorized")
    void testGetMeInvalidToken() throws Exception {
        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer this-is-an-invalid-token"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status", is(401)));
    }

    @Test
    @DisplayName("GET /api/auth/me with expired token should return 401 Unauthorized")
    void testGetMeExpiredToken() throws Exception {
        SecretKey key = Keys.hmacShaKeyFor(jwtSecret.getBytes(StandardCharsets.UTF_8));
        String expiredToken = Jwts.builder()
                .subject("expired@gmail.com")
                .issuedAt(new Date(System.currentTimeMillis() - 7200000))
                .expiration(new Date(System.currentTimeMillis() - 3600000))
                .signWith(key, Jwts.SIG.HS256)
                .compact();

        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + expiredToken))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status", is(401)));
    }

    private String getAdminToken() {
        User admin = userRepository.findByEmail("admin@gmail.com")
                .orElseGet(() -> userRepository.save(new User("ADM-001", "Admin", "admin@gmail.com", passwordEncoder.encode("adminPass123"), Role.ADMIN, "Administration")));
        return jwtService.generateToken(admin);
    }

    @Test
    @DisplayName("POST /api/auth/register-faculty without admin token should be rejected")
    void testRegisterFacultyWithoutTokenRejected() throws Exception {
        Map<String, Object> body = Map.of(
                "name", "Dr Sharma",
                "facultyId", "FAC-2024-001",
                "department", "Computer Science",
                "email", "faculty.sharma@gmail.com",
                "password", "facultyPass123",
                "confirmPassword", "facultyPass123"
        );

        mockMvc.perform(post("/api/auth/register-faculty")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("POST /api/auth/register-faculty should create faculty with FACULTY role and Gmail when called by ADMIN")
    void testRegisterFacultySuccess() throws Exception {
        Map<String, Object> body = Map.of(
                "name", "Dr Sharma",
                "facultyId", "FAC-2024-001",
                "department", "Computer Science",
                "email", "faculty.sharma@gmail.com",
                "password", "facultyPass123",
                "confirmPassword", "facultyPass123"
        );

        mockMvc.perform(post("/api/auth/register-faculty")
                        .header("Authorization", "Bearer " + getAdminToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.message", containsString("Faculty")))
                .andExpect(jsonPath("$.user.name", is("Dr Sharma")))
                .andExpect(jsonPath("$.user.email", is("faculty.sharma@gmail.com")))
                .andExpect(jsonPath("$.user.role", is("FACULTY")))
                .andExpect(jsonPath("$.user.studentId", is("FAC-2024-001")))
                .andExpect(jsonPath("$.user.department", is("Computer Science")))
                .andExpect(jsonPath("$.token").doesNotExist())
                .andExpect(jsonPath("$.user.password").doesNotExist())
                .andExpect(jsonPath("$.user.passwordHash").doesNotExist());

        // Verify faculty can log in with BCrypt password and receive JWT with FACULTY role
        Map<String, Object> loginBody = Map.of(
                "email", "faculty.sharma@gmail.com",
                "password", "facultyPass123"
        );

        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginBody)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token", notNullValue()))
                .andExpect(jsonPath("$.user.role", is("FACULTY")))
                .andExpect(jsonPath("$.user.studentId", is("FAC-2024-001")))
                .andReturn();

        String token = objectMapper.readTree(loginResult.getResponse().getContentAsString()).get("token").asText();
        String roleClaim = jwtService.extractRole(token);
        assertThat(roleClaim).isEqualTo("FACULTY");
    }

    @Test
    @DisplayName("POST /api/auth/register-faculty with non-Gmail address should return 400 Bad Request")
    void testRegisterFacultyNonGmailRejected() throws Exception {
        Map<String, Object> body = Map.of(
                "name", "Dr NonGmail",
                "facultyId", "FAC-NG-01",
                "department", "Computer Science",
                "email", "dr.nongmail@yahoo.com",
                "password", "facultyPass123",
                "confirmPassword", "facultyPass123"
        );

        mockMvc.perform(post("/api/auth/register-faculty")
                        .header("Authorization", "Bearer " + getAdminToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)))
                .andExpect(jsonPath("$.message", containsString("Only Gmail addresses ending with @gmail.com are allowed.")));
    }

    @Test
    @DisplayName("Faculty registration with duplicate faculty ID should return 409 Conflict")
    void testRegisterFacultyDuplicateFacultyId() throws Exception {
        User user = new User("FAC-DUP-01", "Existing Faculty", "first.fac@gmail.com",
                passwordEncoder.encode("password123"), Role.FACULTY, "CSE");
        userRepository.save(user);

        Map<String, Object> body = Map.of(
                "name", "Second Faculty",
                "facultyId", "FAC-DUP-01",
                "department", "IT",
                "email", "second.fac@gmail.com",
                "password", "password123",
                "confirmPassword", "password123"
        );

        mockMvc.perform(post("/api/auth/register-faculty")
                        .header("Authorization", "Bearer " + getAdminToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status", is(409)))
                .andExpect(jsonPath("$.message", containsString("already registered")));
    }
}
