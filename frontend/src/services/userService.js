import apiClient from './api.js';

/**
 * ==============================================================================
 * User Service (Role-Based User Management API Client)
 * ==============================================================================
 * Connects directly to the Spring Boot Auth Service microservice via API Gateway
 * at /api/users. Enforces role-based permissions, status updates, account creation,
 * and profile modification.
 * ==============================================================================
 */

export const userService = {
  /**
   * Retrieves users from the backend directory.
   * Admin receives all accounts (optionally filtered).
   * Faculty receives students scoped to their responsibility.
   *
   * @param {Object} [filters] - Query parameters
   * @param {string} [filters.role] - Filter by role (ALL, FACULTY, STUDENT)
   * @param {string} [filters.status] - Filter by status (ALL, ACTIVE, INACTIVE)
   * @param {string} [filters.search] - Search term matching name, studentId, or email
   */
  async getAllUsers(filters = {}) {
    const params = {};
    if (filters.role && filters.role !== 'ALL') params.role = filters.role;
    if (filters.status && filters.status !== 'ALL') params.status = filters.status;
    if (filters.search && filters.search.trim()) params.search = filters.search.trim();

    const response = await apiClient.get('/api/users', { params });
    if (Array.isArray(response.data)) {
      return response.data.map(sanitizeUser);
    }
    return [];
  },

  /**
   * Retrieves single user record by ID.
   *
   * @param {string|number} id
   */
  async getUserById(id) {
    const response = await apiClient.get(`/api/users/${id}`);
    return sanitizeUser(response.data);
  },

  /**
   * Creates a new user account (Faculty or Student by Admin; Student by Faculty).
   *
   * @param {Object} userData - { name, email, password, role, studentId, department, status }
   */
  async createUser(userData) {
    const response = await apiClient.post('/api/users', userData);
    return sanitizeUser(response.data);
  },

  /**
   * Updates permitted user account details.
   *
   * @param {string|number} id
   * @param {Object} userData - { name, department, studentId, email }
   */
  async updateUser(id, userData) {
    const response = await apiClient.put(`/api/users/${id}`, userData);
    return sanitizeUser(response.data);
  },

  /**
   * Updates an account's activation status (ACTIVE or INACTIVE).
   *
   * @param {string|number} id
   * @param {string} status - 'ACTIVE' | 'INACTIVE'
   */
  async updateUserStatus(id, status) {
    const response = await apiClient.patch(`/api/users/${id}/status`, { status });
    return sanitizeUser(response.data);
  }
};

/**
 * Sanitize user object to ensure consistent fields and safe defaults.
 */
function sanitizeUser(u) {
  if (!u) return null;
  return {
    id: u.id,
    studentId: u.studentId || u.identifier || `USER-${u.id}`,
    identifier: u.studentId || u.identifier || `USER-${u.id}`,
    name: u.name || 'User',
    email: u.email || '',
    role: u.role || 'STUDENT',
    department: u.department || 'Not provided',
    status: (u.status || 'ACTIVE').toUpperCase(),
    createdByUserId: u.createdByUserId || null,
    createdAt: u.createdAt || null
  };
}
