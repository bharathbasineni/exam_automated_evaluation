package com.evaluationengine.authservice;

import com.evaluationengine.authservice.dto.AuthResponse;
import com.evaluationengine.authservice.dto.LoginRequest;
import com.evaluationengine.authservice.dto.RegisterRequest;
import com.evaluationengine.authservice.dto.UserResponse;
import com.evaluationengine.authservice.entity.Role;
import com.evaluationengine.authservice.entity.User;
import com.evaluationengine.authservice.exception.BadRequestException;
import com.evaluationengine.authservice.exception.DuplicateEmailException;
import com.evaluationengine.authservice.exception.DuplicateStudentIdException;
import com.evaluationengine.authservice.repository.UserRepository;
import com.evaluationengine.authservice.service.AuthService;
import com.evaluationengine.authservice.service.JwtService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@Transactional
class AuthServiceTest {

    @Autowired
    private AuthService authService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    @Test
    @DisplayName("Should successfully register student with BCrypt hashing and entered studentId using Gmail")
    void testRegisterStudentSuccess() {
        RegisterRequest request = new RegisterRequest(
                "Alice Smith",
                "2024-CS-0001",
                "Information Technology",
                "Alice.Smith@gmail.COM",
                "password123",
                "password123"
        );

        UserResponse response = authService.register(request);

        assertThat(response.getId()).isNotNull();
        assertThat(response.getName()).isEqualTo("Alice Smith");
        assertThat(response.getEmail()).isEqualTo("alice.smith@gmail.com");
        assertThat(response.getRole()).isEqualTo(Role.STUDENT);
        assertThat(response.getDepartment()).isEqualTo("Information Technology");
        assertThat(response.getStudentId()).isEqualTo("2024-CS-0001");

        // Verify database persistence and password hashing
        Optional<User> savedUser = userRepository.findByEmail("alice.smith@gmail.com");
        assertThat(savedUser).isPresent();
        User user = savedUser.get();
        assertThat(user.getStudentId()).isEqualTo("2024-CS-0001");
        assertThat(user.getPasswordHash()).isNotEqualTo("password123");
        assertThat(passwordEncoder.matches("password123", user.getPasswordHash())).isTrue();
    }

    @Test
    @DisplayName("Should reject registration when studentId is blank")
    void testRegisterBlankStudentId() {
        RegisterRequest request = new RegisterRequest(
                "Alice Smith",
                "   ",
                "Information Technology",
                "alice.blank@gmail.com",
                "password123",
                "password123"
        );

        assertThatThrownBy(() -> authService.register(request))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Student ID Number is required");
    }

    @Test
    @DisplayName("Should reject registration when department is 'Not provided'")
    void testRegisterDepartmentNotProvided() {
        RegisterRequest request = new RegisterRequest(
                "Alice Smith",
                "2024-CS-0099",
                "Not provided",
                "alice.dept@gmail.com",
                "password123",
                "password123"
        );

        assertThatThrownBy(() -> authService.register(request))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Department is required and cannot be 'Not provided'");
    }

    @Test
    @DisplayName("Should reject duplicate student ID")
    void testRegisterDuplicateStudentId() {
        RegisterRequest first = new RegisterRequest(
                "Student One",
                "UNIQUE-ID-100",
                "CSE",
                "student1@gmail.com",
                "password123",
                "password123"
        );
        authService.register(first);

        RegisterRequest duplicateId = new RegisterRequest(
                "Student Two",
                "UNIQUE-ID-100",
                "ECE",
                "student2@gmail.com",
                "password123",
                "password123"
        );

        assertThatThrownBy(() -> authService.register(duplicateId))
                .isInstanceOf(DuplicateStudentIdException.class)
                .hasMessageContaining("Student ID Number 'UNIQUE-ID-100' is already registered");
    }

    @Test
    @DisplayName("Should reject registration when passwords do not match")
    void testRegisterPasswordMismatch() {
        RegisterRequest request = new RegisterRequest(
                "Bob Jones",
                "2024-ME-0002",
                "Mechanical",
                "bob@gmail.com",
                "password123",
                "differentPassword"
        );

        assertThatThrownBy(() -> authService.register(request))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Passwords do not match");
    }

    @Test
    @DisplayName("Should reject duplicate email regardless of case")
    void testRegisterDuplicateEmail() {
        RegisterRequest first = new RegisterRequest(
                "Charlie Brown",
                "2024-CE-0003",
                "Civil",
                "charlie@gmail.com",
                "password123",
                "password123"
        );
        authService.register(first);

        RegisterRequest duplicate = new RegisterRequest(
                "Charlie Brown",
                "2024-CE-0004",
                "Civil",
                "CHARLIE@GMAIL.COM",
                "password123",
                "password123"
        );

        assertThatThrownBy(() -> authService.register(duplicate))
                .isInstanceOf(DuplicateEmailException.class)
                .hasMessageContaining("already registered");
    }

    @Test
    @DisplayName("Should login successfully and return valid JWT")
    void testLoginSuccess() {
        RegisterRequest registerRequest = new RegisterRequest(
                "David Miller",
                "2024-CS-0005",
                "CSE",
                "david@gmail.com",
                "securePassword123",
                "securePassword123"
        );
        authService.register(registerRequest);

        LoginRequest loginRequest = new LoginRequest("DAVID@GMAIL.COM", "securePassword123");
        AuthResponse authResponse = authService.login(loginRequest);

        assertThat(authResponse.getToken()).isNotNull().isNotEmpty();
        assertThat(authResponse.getTokenType()).isEqualTo("Bearer");
        assertThat(authResponse.getUser().getEmail()).isEqualTo("david@gmail.com");
        assertThat(authResponse.getUser().getStudentId()).isEqualTo("2024-CS-0005");
        assertThat(jwtService.validateToken(authResponse.getToken())).isTrue();
        assertThat(jwtService.extractEmail(authResponse.getToken())).isEqualTo("david@gmail.com");
        assertThat(jwtService.extractStudentId(authResponse.getToken())).isEqualTo("2024-CS-0005");
    }

    @Test
    @DisplayName("Should reject login with wrong password")
    void testLoginWrongPassword() {
        RegisterRequest registerRequest = new RegisterRequest(
                "Emma Watson",
                "2024-EC-0006",
                "ECE",
                "emma@gmail.com",
                "correctPassword",
                "correctPassword"
        );
        authService.register(registerRequest);

        LoginRequest loginRequest = new LoginRequest("emma@gmail.com", "wrongPassword");

        assertThatThrownBy(() -> authService.login(loginRequest))
                .isInstanceOf(BadCredentialsException.class)
                .hasMessage("Invalid email or password");
    }

    @Test
    @DisplayName("Should reject login with unknown email")
    void testLoginUnknownEmail() {
        LoginRequest loginRequest = new LoginRequest("nonexistent@gmail.com", "anyPassword");

        assertThatThrownBy(() -> authService.login(loginRequest))
                .isInstanceOf(BadCredentialsException.class)
                .hasMessage("Invalid email or password");
    }

    @Test
    @DisplayName("Should register faculty with entered facultyId using Gmail")
    void testRegisterFacultySuccess() {
        RegisterRequest request = new RegisterRequest(
                "Prof Davis",
                "FAC-2024-001",
                "Computer Science",
                "prof.davis@gmail.com",
                "facPassword123",
                "facPassword123"
        );

        UserResponse response = authService.registerFaculty(request);

        assertThat(response.getId()).isNotNull();
        assertThat(response.getName()).isEqualTo("Prof Davis");
        assertThat(response.getEmail()).isEqualTo("prof.davis@gmail.com");
        assertThat(response.getRole()).isEqualTo(Role.FACULTY);
        assertThat(response.getDepartment()).isEqualTo("Computer Science");
        assertThat(response.getStudentId()).isEqualTo("FAC-2024-001");
    }

    @Test
    @DisplayName("Should accept valid Gmail addresses: student@gmail.com, faculty@gmail.com, bharath123@gmail.com")
    void testRegisterValidGmailAddresses() {
        userRepository.findByEmail("student@gmail.com").ifPresent(userRepository::delete);
        userRepository.findByEmail("faculty@gmail.com").ifPresent(userRepository::delete);

        RegisterRequest req1 = new RegisterRequest(
                "Student One", "STU-GM-1", "CSE", "student@gmail.com", "password123", "password123"
        );
        UserResponse res1 = authService.register(req1);
        assertThat(res1.getEmail()).isEqualTo("student@gmail.com");

        RegisterRequest req2 = new RegisterRequest(
                "Faculty One", "FAC-GM-1", "ECE", "faculty@gmail.com", "password123", "password123"
        );
        UserResponse res2 = authService.registerFaculty(req2);
        assertThat(res2.getEmail()).isEqualTo("faculty@gmail.com");

        RegisterRequest req3 = new RegisterRequest(
                "Bharath User", "STU-GM-2", "IT", "bharath123@gmail.com", "password123", "password123"
        );
        UserResponse res3 = authService.register(req3);
        assertThat(res3.getEmail()).isEqualTo("bharath123@gmail.com");
    }

    @Test
    @DisplayName("Should reject non-Gmail addresses: yahoo.com, outlook.com, hotmail.com, gmail.co")
    void testRegisterNonGmailAddresses() {
        RegisterRequest yahooReq = new RegisterRequest(
                "User Yahoo", "STU-YH-1", "CSE", "student@yahoo.com", "password123", "password123"
        );
        assertThatThrownBy(() -> authService.register(yahooReq))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("Only Gmail addresses ending with @gmail.com are allowed.");

        RegisterRequest outlookReq = new RegisterRequest(
                "User Outlook", "STU-OL-1", "CSE", "student@outlook.com", "password123", "password123"
        );
        assertThatThrownBy(() -> authService.register(outlookReq))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("Only Gmail addresses ending with @gmail.com are allowed.");

        RegisterRequest hotmailReq = new RegisterRequest(
                "User Hotmail", "STU-HM-1", "CSE", "student@hotmail.com", "password123", "password123"
        );
        assertThatThrownBy(() -> authService.register(hotmailReq))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("Only Gmail addresses ending with @gmail.com are allowed.");

        RegisterRequest gmailCoReq = new RegisterRequest(
                "User GmailCo", "STU-GC-1", "CSE", "student@gmail.co", "password123", "password123"
        );
        assertThatThrownBy(() -> authService.register(gmailCoReq))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("Only Gmail addresses ending with @gmail.com are allowed.");
    }

    @Test
    @DisplayName("Should reject gmail.com.kdk")
    void testRegisterGmailComKdk() {
        RegisterRequest req = new RegisterRequest(
                "User KDK", "STU-KDK-1", "CSE", "student@gmail.com.kdk", "password123", "password123"
        );
        assertThatThrownBy(() -> authService.register(req))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("Only Gmail addresses ending with @gmail.com are allowed.");
    }

    @Test
    @DisplayName("Should reject gmail.com.example.com")
    void testRegisterGmailComExampleCom() {
        RegisterRequest req = new RegisterRequest(
                "User Example", "STU-EX-1", "CSE", "student@gmail.com.example.com", "password123", "password123"
        );
        assertThatThrownBy(() -> authService.register(req))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("Only Gmail addresses ending with @gmail.com are allowed.");
    }

    @Test
    @DisplayName("Should reject missing domain or invalid format: student@gmail, student.com, student@")
    void testRegisterMissingDomain() {
        RegisterRequest noDotCom = new RegisterRequest(
                "User NoDotCom", "STU-ND-1", "CSE", "student@gmail", "password123", "password123"
        );
        assertThatThrownBy(() -> authService.register(noDotCom))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("Only Gmail addresses ending with @gmail.com are allowed.");

        RegisterRequest noAt = new RegisterRequest(
                "User NoAt", "STU-NA-1", "CSE", "student.com", "password123", "password123"
        );
        assertThatThrownBy(() -> authService.register(noAt))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("Only Gmail addresses ending with @gmail.com are allowed.");

        RegisterRequest trailingAt = new RegisterRequest(
                "User TrailingAt", "STU-TA-1", "CSE", "student@", "password123", "password123"
        );
        assertThatThrownBy(() -> authService.register(trailingAt))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("Only Gmail addresses ending with @gmail.com are allowed.");
    }

    @Test
    @DisplayName("Should reject duplicate Gmail address with 409 DuplicateEmailException")
    void testRegisterDuplicateGmailAddress() {
        RegisterRequest first = new RegisterRequest(
                "User One", "STU-DUP-1", "CSE", "bharat.dup@gmail.com", "password123", "password123"
        );
        authService.register(first);

        RegisterRequest second = new RegisterRequest(
                "User Two", "STU-DUP-2", "ECE", "bharat.dup@gmail.com", "password123", "password123"
        );
        assertThatThrownBy(() -> authService.register(second))
                .isInstanceOf(DuplicateEmailException.class)
                .hasMessageContaining("Email is already registered: bharat.dup@gmail.com");
    }

    @Test
    @DisplayName("Should accept uppercase Gmail address, normalize to lowercase, and prevent case-insensitive duplicate")
    void testRegisterUppercaseGmailAddressNormalized() {
        RegisterRequest upperReq = new RegisterRequest(
                "User Upper", "STU-UP-1", "CSE", "Bharat@GMAIL.COM", "password123", "password123"
        );
        UserResponse response = authService.register(upperReq);
        assertThat(response.getEmail()).isEqualTo("bharat@gmail.com");

        // Stored in database in lowercase
        Optional<User> userOpt = userRepository.findByEmail("bharat@gmail.com");
        assertThat(userOpt).isPresent();
        assertThat(userOpt.get().getEmail()).isEqualTo("bharat@gmail.com");

        // Attempting to register lowercase version should be recognized as duplicate
        RegisterRequest lowerReq = new RegisterRequest(
                "User Lower", "STU-UP-2", "ECE", "bharat@gmail.com", "password123", "password123"
        );
        assertThatThrownBy(() -> authService.register(lowerReq))
                .isInstanceOf(DuplicateEmailException.class)
                .hasMessageContaining("Email is already registered: bharat@gmail.com");
    }

    @Test
    @DisplayName("Should reject non-Gmail address for Faculty registration as well")
    void testRegisterFacultyRejectNonGmail() {
        RegisterRequest facultyReq = new RegisterRequest(
                "Prof Smith", "FAC-NG-1", "Physics", "prof.smith@university.edu", "password123", "password123"
        );
        assertThatThrownBy(() -> authService.registerFaculty(facultyReq))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("Only Gmail addresses ending with @gmail.com are allowed.");
    }
}
