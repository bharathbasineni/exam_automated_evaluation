package com.evaluationengine.authservice.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public class RegisterRequest {

    @NotBlank(message = "Name is required")
    @Size(min = 2, max = 100, message = "Name must be between 2 and 100 characters")
    @Pattern(regexp = "^[a-zA-Z\\s'-]+$", message = "Name can only contain letters, spaces, hyphens, and apostrophes")
    private String name;

    @NotBlank(message = "ID Number is required")
    @Size(min = 2, max = 50, message = "ID Number must be between 2 and 50 characters")
    @Pattern(regexp = "^[a-zA-Z0-9/_-]+$", message = "ID Number can only contain letters, numbers, hyphens, underscores, and slashes")
    @JsonProperty("studentId")
    @JsonAlias({"facultyId", "idNumber", "identifier"})
    private String studentId;

    @NotBlank(message = "Department is required")
    @Size(min = 2, max = 100, message = "Department must be between 2 and 100 characters")
    private String department;

    @NotBlank(message = "Email is required")
    @Pattern(regexp = "^[a-zA-Z0-9._%+-]+@[gG][mM][aA][iI][lL]\\.[cC][oO][mM]$", message = "Only Gmail addresses ending with @gmail.com are allowed.")
    @Size(max = 150, message = "Email must not exceed 150 characters")
    private String email;

    @NotBlank(message = "Password is required")
    @Size(min = 8, message = "Password must be at least 8 characters")
    private String password;

    @NotBlank(message = "Confirm password is required")
    private String confirmPassword;

    public RegisterRequest() {
    }

    public RegisterRequest(String name, String studentId, String department, String email, String password, String confirmPassword) {
        this.name = name;
        this.studentId = studentId;
        this.department = department;
        this.email = email;
        this.password = password;
        this.confirmPassword = confirmPassword;
    }

    public RegisterRequest(String name, String email, String password, String confirmPassword, String department) {
        this.name = name;
        this.email = email;
        this.password = password;
        this.confirmPassword = confirmPassword;
        this.department = department;
    }

    public String getName() {
        return name != null ? name.trim() : null;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getStudentId() {
        return studentId != null ? studentId.trim() : null;
    }

    public void setStudentId(String studentId) {
        this.studentId = studentId;
    }

    public String getFacultyId() {
        return getStudentId();
    }

    public void setFacultyId(String facultyId) {
        this.studentId = facultyId;
    }

    public String getIdNumber() {
        return getStudentId();
    }

    public void setIdNumber(String idNumber) {
        this.studentId = idNumber;
    }

    public String getDepartment() {
        return department != null ? department.trim() : null;
    }

    public void setDepartment(String department) {
        this.department = department;
    }

    public String getEmail() {
        return email != null ? email.trim() : null;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public String getConfirmPassword() {
        return confirmPassword;
    }

    public void setConfirmPassword(String confirmPassword) {
        this.confirmPassword = confirmPassword;
    }
}
