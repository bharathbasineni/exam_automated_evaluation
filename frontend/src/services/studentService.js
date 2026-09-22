import { getStoredUsers } from '../data/mockUsers.js';

/**
 * ==============================================================================
 * Student Service (Development / Mock Architecture Layer)
 * ==============================================================================
 * ARCHITECTURE SPECIFICATION & DOCUMENTED LIMITATION:
 * The current distributed backend architecture does NOT provide a dedicated
 * "/api/students" microservice endpoint in the Auth, Exam, Submission, or
 * Evaluation services.
 *
 * In accordance with project requirements (Requirement 8 & 9):
 * 1. No new "/api/students" endpoint is fabricated or invented.
 * 2. The Student Directory retains development mock data sourced from
 *    localStorage ('evaluationengine_users') or fallback seeds.
 * 3. This layer will seamlessly map to a future User / Student Registry
 *    microservice when such an endpoint is introduced.
 * ==============================================================================
 */

export const studentService = {
  /**
   * Retrieves registered student candidates from local mock storage.
   */
  async getAllStudents() {
    await new Promise((resolve) => setTimeout(resolve, 100));
    const allUsers = getStoredUsers();
    return allUsers.filter((u) => u.role === 'STUDENT');
  },

  /**
   * Retrieves a single student record by their primary ID from local mock storage.
   */
  async getStudentById(id) {
    await new Promise((resolve) => setTimeout(resolve, 50));
    const allUsers = getStoredUsers();
    const student = allUsers.find((u) => u.role === 'STUDENT' && (u.id === id || String(u.id) === String(id)));
    return student || null;
  }
};
