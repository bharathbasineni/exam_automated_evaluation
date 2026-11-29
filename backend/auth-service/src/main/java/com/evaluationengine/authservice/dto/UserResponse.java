package com.evaluationengine.authservice.dto;

import com.evaluationengine.authservice.entity.Role;
import com.evaluationengine.authservice.entity.User;

import java.time.LocalDateTime;

public class UserResponse {

    private Long id;
    private String studentId;
    private String name;
    private String email;
    private Role role;
    private String department;
    private LocalDateTime createdAt;
    private String status;
    private Long createdByUserId;

    public UserResponse() {
    }

    public UserResponse(Long id, String studentId, String name, String email, Role role, String department, LocalDateTime createdAt) {
        this(id, studentId, name, email, role, department, createdAt, "ACTIVE", null);
    }

    public UserResponse(Long id, String studentId, String name, String email, Role role, String department, LocalDateTime createdAt, String status, Long createdByUserId) {
        this.id = id;
        this.studentId = studentId;
        this.name = name;
        this.email = email;
        this.role = role;
        this.department = department;
        this.createdAt = createdAt;
        this.status = status;
        this.createdByUserId = createdByUserId;
    }

    public static UserResponse fromUser(User user) {
        if (user == null) {
            return null;
        }
        return new UserResponse(
                user.getId(),
                user.getStudentId(),
                user.getName(),
                user.getEmail(),
                user.getRole(),
                user.getDepartment(),
                user.getCreatedAt(),
                user.getStatus() != null ? user.getStatus() : "ACTIVE",
                user.getCreatedByUserId()
        );
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getStudentId() {
        return studentId;
    }

    public void setStudentId(String studentId) {
        this.studentId = studentId;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public Role getRole() {
        return role;
    }

    public void setRole(Role role) {
        this.role = role;
    }

    public String getDepartment() {
        return department;
    }

    public void setDepartment(String department) {
        this.department = department;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public Long getCreatedByUserId() {
        return createdByUserId;
    }

    public void setCreatedByUserId(Long createdByUserId) {
        this.createdByUserId = createdByUserId;
    }
}
