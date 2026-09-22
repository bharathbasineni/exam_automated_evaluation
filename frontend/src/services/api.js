import axios from 'axios';

/**
 * ==============================================================================
 * Exam Evaluation Engine - Central API Client Configuration
 * ==============================================================================
 * TARGET ARCHITECTURE:
 * React Frontend -> API Gateway (Port 8080) -> Eureka Discovery -> Microservices
 *
 * Microservices Mapped through Gateway:
 * - /api/auth/**         -> Auth Service via Gateway
 * - /api/exams/**        -> Exam Service via Gateway
 * - /api/questions/**    -> Exam Service via Gateway
 * - /api/assignments/**  -> Exam Service via Gateway
 * - /api/submissions/**  -> Submission Service via Gateway
 * - /api/evaluations/**  -> Evaluation Service via Gateway
 * ==============================================================================
 */

export const API_BASE_URL =
  (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE_URL) ||
  'http://localhost:8080';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  },
  timeout: 15000
});

// Request Interceptor: Attach JWT Bearer Token if present in localStorage
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('evaluationengine_token') || localStorage.getItem('eduassess_token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Handle 401 Unauthorized, Token Expiration, and Gateway Errors
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      console.warn('[API Interceptor] 401 Unauthorized - Session expired or invalid. Clearing credentials.');
      localStorage.removeItem('evaluationengine_token');
      localStorage.removeItem('evaluationengine_user');
      localStorage.removeItem('eduassess_token');
      localStorage.removeItem('eduassess_user');

      // If not already on auth pages, redirect to login
      if (
        typeof window !== 'undefined' &&
        window.location &&
        !window.location.pathname.startsWith('/login') &&
        !window.location.pathname.startsWith('/register')
      ) {
        window.location.href = '/login';
      }
    }

    // Enhance error object with server-provided error message if present
    const serverMessage =
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message;
    if (serverMessage && error.response?.data) {
      error.serverMessage = serverMessage;
    }

    return Promise.reject(error);
  }
);

export default apiClient;
