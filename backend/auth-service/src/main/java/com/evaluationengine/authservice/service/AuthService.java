package com.evaluationengine.authservice.service;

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
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.regex.Pattern;

@Service
public class AuthService {

    private static final Pattern GMAIL_PATTERN = Pattern.compile("^[a-zA-Z0-9._%+-]+@gmail\\.com$");

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public UserResponse register(RegisterRequest request) {
        return registerWithRole(request, Role.STUDENT);
    }

    @Transactional
    public UserResponse registerFaculty(RegisterRequest request) {
        return registerWithRole(request, Role.FACULTY);
    }

    private UserResponse registerWithRole(RegisterRequest request, Role role) {
        if (request.getPassword() == null || !request.getPassword().equals(request.getConfirmPassword())) {
            throw new BadRequestException("Passwords do not match");
        }

        String idLabel = (role == Role.FACULTY) ? "Faculty ID" : "Student ID";

        String enteredId = request.getStudentId() != null ? request.getStudentId().trim() : "";
        if (enteredId.isBlank()) {
            throw new BadRequestException(idLabel + " Number is required");
        }

        if (userRepository.existsByStudentId(enteredId)) {
            throw new DuplicateStudentIdException(idLabel + " Number '" + enteredId + "' is already registered");
        }

        String rawEmail = request.getEmail() != null ? request.getEmail().trim() : "";
        if (rawEmail.isBlank()) {
            throw new BadRequestException("Email is required");
        }
        String normalizedEmail = rawEmail.toLowerCase();
        if (!isValidGmailAddress(normalizedEmail)) {
            throw new BadRequestException("Only Gmail addresses ending with @gmail.com are allowed.");
        }

        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new DuplicateEmailException("Email is already registered: " + normalizedEmail);
        }

        String trimmedDepartment = request.getDepartment() != null ? request.getDepartment().trim() : "";
        if (trimmedDepartment.isBlank() || "Not provided".equalsIgnoreCase(trimmedDepartment)) {
            throw new BadRequestException("Department is required and cannot be 'Not provided'");
        }

        String trimmedName = request.getName().trim();

        User user = new User();
        user.setStudentId(enteredId);
        user.setName(trimmedName);
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setRole(role);
        user.setDepartment(trimmedDepartment);

        user = userRepository.save(user);

        return UserResponse.fromUser(user);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();

        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new BadCredentialsException("Invalid email or password"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new BadCredentialsException("Invalid email or password");
        }

        if (!user.isActive()) {
            throw new org.springframework.security.authentication.DisabledException("Your account has been deactivated. Please contact an administrator.");
        }

        String token = jwtService.generateToken(user);
        return new AuthResponse(token, "Bearer", UserResponse.fromUser(user));
    }

    @Transactional(readOnly = true)
    public UserResponse getCurrentUser(String email) {
        String normalizedEmail = email.trim().toLowerCase();
        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new BadCredentialsException("User not found"));
        return UserResponse.fromUser(user);
    }

    private boolean isValidGmailAddress(String email) {
        return email != null && GMAIL_PATTERN.matcher(email).matches();
    }
}
