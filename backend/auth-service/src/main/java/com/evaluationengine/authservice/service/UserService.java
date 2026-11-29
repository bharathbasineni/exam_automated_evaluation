package com.evaluationengine.authservice.service;

import com.evaluationengine.authservice.dto.UserCreateRequest;
import com.evaluationengine.authservice.dto.UserResponse;
import com.evaluationengine.authservice.dto.UserStatusUpdateRequest;
import com.evaluationengine.authservice.dto.UserUpdateRequest;
import com.evaluationengine.authservice.entity.Role;
import com.evaluationengine.authservice.entity.User;
import com.evaluationengine.authservice.exception.BadRequestException;
import com.evaluationengine.authservice.exception.DuplicateEmailException;
import com.evaluationengine.authservice.exception.DuplicateStudentIdException;
import com.evaluationengine.authservice.exception.ForbiddenException;
import com.evaluationengine.authservice.exception.ResourceNotFoundException;
import com.evaluationengine.authservice.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
public class UserService {

    private static final Pattern GMAIL_PATTERN = Pattern.compile("^[a-zA-Z0-9._%+-]+@gmail\\.com$");

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public List<UserResponse> getAllUsers(String currentUserEmail, String roleFilter, String statusFilter, String search) {
        User currentUser = getAuthenticatedUser(currentUserEmail);

        List<User> users;
        if (currentUser.getRole() == Role.ADMIN) {
            users = userRepository.findAll();
        } else if (currentUser.getRole() == Role.FACULTY) {
            users = userRepository.findFacultyScopedStudents(Role.STUDENT, currentUser.getDepartment(), currentUser.getId());
        } else {
            throw new ForbiddenException("Students are not authorized to view the user directory");
        }

        return users.stream()
                .filter(u -> filterByRole(u, roleFilter, currentUser))
                .filter(u -> filterByStatus(u, statusFilter))
                .filter(u -> filterBySearch(u, search))
                .sorted(Comparator.comparing(User::getId).reversed())
                .map(UserResponse::fromUser)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public UserResponse getUserById(String currentUserEmail, Long targetUserId) {
        User currentUser = getAuthenticatedUser(currentUserEmail);
        User targetUser = userRepository.findById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + targetUserId));

        if (currentUser.getRole() == Role.ADMIN) {
            return UserResponse.fromUser(targetUser);
        }

        if (currentUser.getRole() == Role.FACULTY) {
            if (targetUser.getRole() == Role.STUDENT && isStudentInFacultyScope(targetUser, currentUser)) {
                return UserResponse.fromUser(targetUser);
            }
            throw new ForbiddenException("You do not have permission to view this user");
        }

        if (currentUser.getRole() == Role.STUDENT) {
            if (currentUser.getId().equals(targetUserId)) {
                return UserResponse.fromUser(targetUser);
            }
            throw new ForbiddenException("Access denied");
        }

        throw new ForbiddenException("Access denied");
    }

    @Transactional
    public UserResponse createUser(String currentUserEmail, UserCreateRequest request) {
        User currentUser = getAuthenticatedUser(currentUserEmail);

        if (currentUser.getRole() == Role.STUDENT) {
            throw new ForbiddenException("Students are not authorized to create accounts");
        }

        Role targetRole = request.getRole();
        if (targetRole == null) {
            targetRole = Role.STUDENT;
        }

        if (currentUser.getRole() == Role.FACULTY) {
            if (targetRole != Role.STUDENT) {
                throw new ForbiddenException("Faculty members are only authorized to create Student accounts");
            }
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

        String enteredId = request.getStudentId() != null ? request.getStudentId().trim() : "";
        String idLabel = (targetRole == Role.FACULTY) ? "Faculty ID" : (targetRole == Role.ADMIN ? "Admin ID" : "Student ID");
        if (enteredId.isBlank()) {
            throw new BadRequestException(idLabel + " Number is required");
        }
        if (userRepository.existsByStudentId(enteredId)) {
            throw new DuplicateStudentIdException(idLabel + " Number '" + enteredId + "' is already registered");
        }

        String department = request.getDepartment() != null ? request.getDepartment().trim() : "";
        if (currentUser.getRole() == Role.FACULTY) {
            // For faculty, student belongs to faculty's department by default
            if (department.isBlank() || "Not provided".equalsIgnoreCase(department)) {
                department = currentUser.getDepartment();
            }
        }
        if (department.isBlank() || "Not provided".equalsIgnoreCase(department)) {
            throw new BadRequestException("Department is required and cannot be 'Not provided'");
        }

        if (request.getPassword() == null || request.getPassword().length() < 6) {
            throw new BadRequestException("Password must be at least 6 characters");
        }

        User user = new User();
        user.setName(request.getName().trim());
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setRole(targetRole);
        user.setStudentId(enteredId);
        user.setDepartment(department);
        user.setStatus(request.getStatus() != null && !request.getStatus().isBlank() ? request.getStatus().trim().toUpperCase() : "ACTIVE");
        user.setCreatedByUserId(currentUser.getId());

        User saved = userRepository.save(user);
        return UserResponse.fromUser(saved);
    }

    @Transactional
    public UserResponse updateUser(String currentUserEmail, Long targetUserId, UserUpdateRequest request) {
        User currentUser = getAuthenticatedUser(currentUserEmail);
        User targetUser = userRepository.findById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + targetUserId));

        if (currentUser.getRole() == Role.ADMIN) {
            // Admin can update permitted fields for any user
        } else if (currentUser.getRole() == Role.FACULTY) {
            if (targetUser.getRole() != Role.STUDENT || !isStudentInFacultyScope(targetUser, currentUser)) {
                throw new ForbiddenException("You do not have permission to update this student");
            }
        } else {
            throw new ForbiddenException("Students are not authorized to update accounts");
        }

        if (request.getName() != null && !request.getName().trim().isBlank()) {
            targetUser.setName(request.getName().trim());
        }

        if (request.getDepartment() != null && !request.getDepartment().trim().isBlank()) {
            targetUser.setDepartment(request.getDepartment().trim());
        }

        if (request.getStudentId() != null && !request.getStudentId().trim().isBlank()) {
            String newId = request.getStudentId().trim();
            if (!newId.equalsIgnoreCase(targetUser.getStudentId())) {
                if (userRepository.existsByStudentId(newId)) {
                    throw new DuplicateStudentIdException("ID Number '" + newId + "' is already in use");
                }
                targetUser.setStudentId(newId);
            }
        }

        if (request.getEmail() != null && !request.getEmail().trim().isBlank()) {
            String newEmail = request.getEmail().trim().toLowerCase();
            if (!newEmail.equalsIgnoreCase(targetUser.getEmail())) {
                if (currentUser.getRole() != Role.ADMIN) {
                    throw new ForbiddenException("Only administrators can update account email addresses");
                }
                if (!isValidGmailAddress(newEmail)) {
                    throw new BadRequestException("Only Gmail addresses ending with @gmail.com are allowed.");
                }
                if (userRepository.existsByEmail(newEmail)) {
                    throw new DuplicateEmailException("Email is already registered: " + newEmail);
                }
                targetUser.setEmail(newEmail);
            }
        }

        User updated = userRepository.save(targetUser);
        return UserResponse.fromUser(updated);
    }

    @Transactional
    public UserResponse updateUserStatus(String currentUserEmail, Long targetUserId, UserStatusUpdateRequest request) {
        User currentUser = getAuthenticatedUser(currentUserEmail);
        User targetUser = userRepository.findById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + targetUserId));

        String newStatus = request.getStatus() != null ? request.getStatus().trim().toUpperCase() : "";
        if (!"ACTIVE".equals(newStatus) && !"INACTIVE".equals(newStatus)) {
            throw new BadRequestException("Status must be either ACTIVE or INACTIVE");
        }

        if (currentUser.getRole() == Role.ADMIN) {
            if (currentUser.getId().equals(targetUserId)) {
                throw new BadRequestException("Administrators cannot deactivate their own account");
            }
        } else if (currentUser.getRole() == Role.FACULTY) {
            if (targetUser.getRole() != Role.STUDENT || !isStudentInFacultyScope(targetUser, currentUser)) {
                throw new ForbiddenException("Faculty can only activate or deactivate students within their department");
            }
        } else {
            throw new ForbiddenException("Students are not authorized to modify account statuses");
        }

        targetUser.setStatus(newStatus);
        User updated = userRepository.save(targetUser);
        return UserResponse.fromUser(updated);
    }

    private User getAuthenticatedUser(String email) {
        if (email == null || email.isBlank()) {
            throw new ForbiddenException("Unauthenticated request");
        }
        return userRepository.findByEmail(email.trim().toLowerCase())
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user record not found"));
    }

    public boolean isStudentInFacultyScope(User student, User faculty) {
        if (student == null || student.getRole() != Role.STUDENT || faculty == null) {
            return false;
        }
        boolean sameDept = faculty.getDepartment() != null &&
                student.getDepartment() != null &&
                faculty.getDepartment().trim().equalsIgnoreCase(student.getDepartment().trim());
        boolean createdByFaculty = faculty.getId() != null &&
                faculty.getId().equals(student.getCreatedByUserId());
        return sameDept || createdByFaculty;
    }

    private boolean filterByRole(User user, String roleFilter, User currentUser) {
        if (currentUser.getRole() == Role.FACULTY) {
            return user.getRole() == Role.STUDENT;
        }
        if (roleFilter == null || roleFilter.isBlank() || "ALL".equalsIgnoreCase(roleFilter)) {
            return true;
        }
        return user.getRole().name().equalsIgnoreCase(roleFilter.trim());
    }

    private boolean filterByStatus(User user, String statusFilter) {
        if (statusFilter == null || statusFilter.isBlank() || "ALL".equalsIgnoreCase(statusFilter)) {
            return true;
        }
        return user.getStatus().equalsIgnoreCase(statusFilter.trim());
    }

    private boolean filterBySearch(User user, String search) {
        if (search == null || search.isBlank()) {
            return true;
        }
        String term = search.trim().toLowerCase();
        boolean matchName = user.getName() != null && user.getName().toLowerCase().contains(term);
        boolean matchEmail = user.getEmail() != null && user.getEmail().toLowerCase().contains(term);
        boolean matchId = user.getStudentId() != null && user.getStudentId().toLowerCase().contains(term);
        boolean matchDept = user.getDepartment() != null && user.getDepartment().toLowerCase().contains(term);
        return matchName || matchEmail || matchId || matchDept;
    }

    private boolean isValidGmailAddress(String email) {
        return email != null && GMAIL_PATTERN.matcher(email).matches();
    }
}
