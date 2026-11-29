package com.evaluationengine.authservice.controller;

import com.evaluationengine.authservice.dto.AuthResponse;
import com.evaluationengine.authservice.dto.LoginRequest;
import com.evaluationengine.authservice.dto.RegisterRequest;
import com.evaluationengine.authservice.dto.RegisterResponse;
import com.evaluationengine.authservice.dto.UserResponse;
import com.evaluationengine.authservice.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<RegisterResponse> register(@Valid @RequestBody RegisterRequest request) {
        UserResponse userResponse = authService.register(request);
        RegisterResponse response = new RegisterResponse("User registered successfully", userResponse);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping({"/register-faculty", "/faculty/register", "/provision-faculty"})
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<RegisterResponse> registerFaculty(@Valid @RequestBody RegisterRequest request) {
        UserResponse userResponse = authService.registerFaculty(request);
        RegisterResponse response = new RegisterResponse("Faculty registered successfully", userResponse);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        AuthResponse response = authService.login(request);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/me")
    public ResponseEntity<UserResponse> getCurrentUser(Authentication authentication) {
        UserResponse userResponse = authService.getCurrentUser(authentication.getName());
        return ResponseEntity.ok(userResponse);
    }
}
