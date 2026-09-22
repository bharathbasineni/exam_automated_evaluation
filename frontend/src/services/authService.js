import apiClient from './api.js';

export const TOKEN_KEY = 'evaluationengine_token';
export const USER_KEY = 'evaluationengine_user';
export const USERS_KEY = 'evaluationengine_users';
const LEGACY_TOKEN_KEY = 'eduassess_token';
const LEGACY_USER_KEY = 'eduassess_user';
const LEGACY_USERS_KEY = 'eduassess_users';

/**
 * ==============================================================================
 * Auth Service
 * ==============================================================================
 * Connects to Spring Boot Auth Service via API Gateway (:8080):
 * - POST /api/auth/login     -> LoginRequest (email, password) -> AuthResponse
 * - POST /api/auth/register  -> RegisterRequest (name, email, password, confirmPassword, department) -> RegisterResponse
 * - GET  /api/auth/me        -> UserResponse
 * ==============================================================================
 */

export const authService = {
  /**
   * Authenticate user with email and password via API Gateway.
   * On success, stores JWT token and user profile in localStorage.
   */
  async login(email, password) {
    try {
      const response = await apiClient.post('/api/auth/login', {
        email: (email || '').trim(),
        password: password || ''
      });

      const data = response.data;
      const token = data.token;
      const backendUser = data.user || {};

      const user = {
        id: backendUser.id,
        studentId: backendUser.studentId || `STD-${backendUser.id}`,
        identifier: backendUser.studentId || `STD-${backendUser.id}`,
        name: backendUser.name,
        email: backendUser.email,
        role: backendUser.role,
        department: backendUser.department || 'Not provided',
        createdAt: backendUser.createdAt
      };

      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
      // Remove legacy keys to keep storage tidy
      localStorage.removeItem(LEGACY_TOKEN_KEY);
      localStorage.removeItem(LEGACY_USER_KEY);

      return {
        token,
        tokenType: data.tokenType || 'Bearer',
        user
      };
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        'Authentication failed. Please check your credentials.';
      throw new Error(message);
    }
  },

  /**
   * Register new student account via API Gateway.
   * Sends RegisterRequest with confirmPassword and department.
   */
  async register(userData) {
    const name = (userData?.name || '').trim();
    const studentId = (userData?.studentId || userData?.idNumber || '').trim();
    const department = (userData?.department || '').trim();
    const email = (userData?.email || '').trim().toLowerCase();
    const password = userData?.password || '';
    const confirmPassword = userData?.confirmPassword || password;

    try {
      const response = await apiClient.post('/api/auth/register', {
        name,
        studentId,
        department,
        email,
        password,
        confirmPassword
      });

      const data = response.data;
      const backendUser = data.user || {};

      const user = {
        id: backendUser.id,
        studentId: backendUser.studentId || studentId,
        identifier: backendUser.studentId || studentId,
        name: backendUser.name,
        email: backendUser.email,
        role: backendUser.role || 'STUDENT',
        department: backendUser.department || department,
        createdAt: backendUser.createdAt
      };

      // Keep local student directory cache synchronized with real registered student
      try {
        const rawUsers = localStorage.getItem(USERS_KEY) || localStorage.getItem(LEGACY_USERS_KEY);
        const stored = JSON.parse(rawUsers || '[]');
        if (Array.isArray(stored)) {
          const updated = stored.filter(
            (u) => u.email?.toLowerCase() !== user.email?.toLowerCase() && u.studentId !== user.studentId
          );
          updated.push(user);
          localStorage.setItem(USERS_KEY, JSON.stringify(updated));
        }
      } catch (storageErr) {
        console.warn('Could not sync user to local student directory cache:', storageErr);
      }

      return {
        message: data.message || 'Registration successful',
        user
      };
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        'Registration failed. Please try again.';
      throw new Error(message);
    }
  },

  /**
   * Register a new faculty account via API Gateway.
   * Sends RegisterRequest to /api/auth/register-faculty.
   */
  async registerFaculty(userData) {
    const name = (userData?.name || '').trim();
    const studentId = (userData?.facultyId || userData?.studentId || userData?.idNumber || '').trim();
    const department = (userData?.department || '').trim();
    const email = (userData?.email || '').trim().toLowerCase();
    const password = userData?.password || '';
    const confirmPassword = userData?.confirmPassword || password;

    try {
      const response = await apiClient.post('/api/auth/register-faculty', {
        name,
        studentId,
        department,
        email,
        password,
        confirmPassword
      });

      const data = response.data;
      const backendUser = data.user || {};

      const user = {
        id: backendUser.id,
        studentId: backendUser.studentId || studentId,
        identifier: backendUser.studentId || studentId,
        name: backendUser.name,
        email: backendUser.email,
        role: backendUser.role || 'FACULTY',
        department: backendUser.department || department,
        createdAt: backendUser.createdAt
      };

      return {
        message: data.message || 'Faculty registered successfully',
        user
      };
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        'Faculty registration failed. Please try again.';
      throw new Error(message);
    }
  },

  /**
   * Retrieve current authenticated user profile from Auth Service.
   * Falls back to localStorage cache if network is unavailable.
   */
  async getProfile() {
    try {
      const response = await apiClient.get('/api/auth/me');
      const backendUser = response.data;
      if (backendUser) {
        const user = {
          id: backendUser.id,
          studentId: backendUser.studentId || `STD-${backendUser.id}`,
          identifier: backendUser.studentId || `STD-${backendUser.id}`,
          name: backendUser.name,
          email: backendUser.email,
          role: backendUser.role,
          department: backendUser.department || 'Not provided',
          createdAt: backendUser.createdAt
        };
        localStorage.setItem(USER_KEY, JSON.stringify(user));
        return user;
      }
    } catch (error) {
      console.warn('[authService.getProfile] Could not fetch remote profile:', error.message);
    }
    return this.getCurrentUser();
  },

  /**
   * Clears token and user profile from localStorage.
   */
  logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(LEGACY_TOKEN_KEY);
    localStorage.removeItem(LEGACY_USER_KEY);
  },

  /**
   * Read stored user profile from localStorage cache.
   */
  getCurrentUser() {
    const raw = localStorage.getItem(USER_KEY) || localStorage.getItem(LEGACY_USER_KEY);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.id && parsed.role) {
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  },

  /**
   * Read JWT token from localStorage.
   */
  getToken() {
    return localStorage.getItem(TOKEN_KEY) || localStorage.getItem(LEGACY_TOKEN_KEY);
  }
};
