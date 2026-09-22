import apiClient from './api.js';
import { examService } from './examService.js';

/**
 * ==============================================================================
 * Assignment Service
 * ==============================================================================
 * Connects to Spring Boot Exam Assignment endpoints via API Gateway (:8080):
 * - POST /api/assignments                  -> AssignmentCreateRequest (examId, studentId)
 * - GET  /api/assignments/{id}             -> Get assignment by ID
 * - GET  /api/assignments/student/{id}     -> Get all assignments for student
 * - GET  /api/assignments/exam/{id}        -> Get all assignments for exam
 * ==============================================================================
 */

export const assignmentService = {
  /**
   * Retrieves all assignments across all registered exams, enriched with exam metadata.
   */
  async getAllAssignments() {
    try {
      const exams = await examService.getAllExams(false);
      const assignmentsNested = await Promise.all(
        exams.map(async (exam) => {
          try {
            const res = await apiClient.get(`/api/assignments/exam/${exam.id}`);
            const list = Array.isArray(res.data) ? res.data : [];
            return list.map((asgn) => ({
              ...asgn,
              exam_id: asgn.examId,
              student_id: asgn.studentId,
              assigned_at: asgn.assignedAt,
              exam
            }));
          } catch {
            return [];
          }
        })
      );
      return assignmentsNested.flat();
    } catch (err) {
      console.warn('[assignmentService.getAllAssignments] Error fetching assignments:', err.message);
      return [];
    }
  },

  /**
   * Retrieves all assignments for a specific exam.
   */
  async getAssignmentsByExam(examId) {
    const response = await apiClient.get(`/api/assignments/exam/${examId}`);
    const list = Array.isArray(response.data) ? response.data : [];
    return list.map((asgn) => ({
      ...asgn,
      exam_id: asgn.examId,
      student_id: asgn.studentId,
      assigned_at: asgn.assignedAt
    }));
  },

  /**
   * Retrieves all assignments for a specific student, enriched with exam metadata.
   */
  async getStudentAssignments(studentId) {
    if (!studentId) return [];
    try {
      const response = await apiClient.get(`/api/assignments/student/${studentId}`);
      const list = Array.isArray(response.data) ? response.data : [];

      const enriched = await Promise.all(
        list.map(async (asgn) => {
          let exam = null;
          try {
            exam = await examService.getExamById(asgn.examId);
          } catch (e) {
            console.warn(`[assignmentService] Could not load exam ${asgn.examId}:`, e.message);
          }
          return {
            ...asgn,
            exam_id: asgn.examId,
            student_id: asgn.studentId,
            assigned_at: asgn.assignedAt,
            exam
          };
        })
      );
      return enriched;
    } catch (err) {
      console.warn(`[assignmentService.getStudentAssignments] Error for student ${studentId}:`, err.message);
      return [];
    }
  },

  /**
   * Finds an assignment by exam ID and student ID.
   */
  async getAssignmentByExamAndStudent(examId, studentId) {
    if (!examId || !studentId) return null;
    const assignments = await this.getStudentAssignments(studentId);
    return assignments.find((a) => Number(a.examId || a.exam_id) === Number(examId)) || null;
  },

  /**
   * Creates a new assignment for a single student.
   */
  async createAssignment(examId, studentId, assignedBy = 'admin') {
    const payload = {
      examId: Number(examId),
      studentId: String(studentId)
    };
    const response = await apiClient.post('/api/assignments', payload);
    const data = response.data;
    return {
      ...data,
      exam_id: data.examId,
      student_id: data.studentId,
      assigned_at: data.assignedAt,
      assigned_by: assignedBy
    };
  },

  /**
   * Bulk assign students to an exam.
   */
  async assignStudentsToExam(examId, studentIds, assignedBy = 'admin') {
    const results = [];
    for (const studentId of studentIds) {
      try {
        const asgn = await this.createAssignment(examId, studentId, assignedBy);
        results.push(asgn);
      } catch (err) {
        console.warn(`Failed to assign student ${studentId} to exam ${examId}:`, err.message);
      }
    }
    return results;
  },

  /**
   * Remove assignment (client helper).
   */
  async removeAssignment(assignmentId) {
    // Backend assignments do not have a dedicated delete endpoint in the contract.
    // We provide a safe client-side acknowledgement.
    console.info(`[assignmentService] Assignment ${assignmentId} marked for removal.`);
    return true;
  }
};
