import apiClient from './api.js';
import { examService } from './examService.js';

/**
 * ==============================================================================
 * Submission Service
 * ==============================================================================
 * Connects to Spring Boot Submission Service via API Gateway (:8080):
 * - POST /api/submissions/start            -> Start submission attempt (StartSubmissionRequest)
 * - PUT  /api/submissions/{id}/answers     -> Save answers (SaveAnswersRequest)
 * - POST /api/submissions/{id}/submit      -> Submit exam (SubmitExamRequest, triggers evaluation)
 * - GET  /api/submissions/{id}             -> Get submission status
 * - GET  /api/submissions/{id}/details     -> Get submission details with answers
 * - GET  /api/submissions/student/{id}     -> Get submissions for student
 * - GET  /api/submissions/exam/{id}        -> Get submissions for exam
 * ==============================================================================
 */

export const submissionService = {
  /**
   * Start a new submission session for a student attempting an exam.
   */
  async startSubmission(examId, studentId) {
    const payload = {
      examId: Number(examId),
      studentId: String(studentId)
    };
    const response = await apiClient.post('/api/submissions/start', payload);
    return response.data;
  },

  /**
   * Save answers during an active submission session.
   * answersMap can be a dictionary { [questionId]: selectedOption } or a list of answer objects.
   */
  async saveAnswers(submissionId, studentId, answersInput) {
    let answersList = [];

    if (Array.isArray(answersInput)) {
      answersList = answersInput.map((a) => ({
        questionId: Number(a.questionId),
        selectedOption: String(a.selectedOption)
      }));
    } else if (answersInput && typeof answersInput === 'object') {
      answersList = Object.entries(answersInput)
        .filter(([_, opt]) => opt !== undefined && opt !== null && opt !== '')
        .map(([qId, opt]) => ({
          questionId: Number(qId),
          selectedOption: String(opt)
        }));
    }

    const payload = {
      studentId: String(studentId),
      answers: answersList
    };

    const response = await apiClient.put(`/api/submissions/${submissionId}/answers`, payload);
    return response.data;
  },

  /**
   * Final submission of exam responses. Triggers the Evaluation Service on the backend.
   */
  async submitExam(submissionId, studentId) {
    const payload = {
      studentId: String(studentId)
    };
    const response = await apiClient.post(`/api/submissions/${submissionId}/submit`, payload);
    return response.data;
  },

  /**
   * Get single submission by ID with full details.
   */
  async getSubmissionById(id) {
    try {
      const response = await apiClient.get(`/api/submissions/${id}/details`);
      return response.data;
    } catch {
      const response = await apiClient.get(`/api/submissions/${id}`);
      return response.data;
    }
  },

  /**
   * Get all submissions recorded for a given student.
   */
  async getStudentSubmissions(studentId) {
    const response = await apiClient.get(`/api/submissions/student/${studentId}`);
    return Array.isArray(response.data) ? response.data : [];
  },

  /**
   * Aggregate submissions across all exams for Admin Submissions view.
   */
  async getAllSubmissions() {
    try {
      const exams = await examService.getAllExams(false);
      const submissionsNested = await Promise.all(
        exams.map(async (exam) => {
          try {
            const res = await apiClient.get(`/api/submissions/exam/${exam.id}`);
            const list = Array.isArray(res.data) ? res.data : [];
            return list.map((sub) => ({
              ...sub,
              examTitle: exam.title,
              studentName: `Candidate ${sub.studentId}`,
              studentRoll: sub.studentId,
              totalMarks: sub.totalMarks || exam.totalMarks || 30
            }));
          } catch {
            return [];
          }
        })
      );
      return submissionsNested.flat();
    } catch (err) {
      console.warn('[submissionService.getAllSubmissions] Error:', err.message);
      return [];
    }
  },

  /**
   * Upload scanned PDF booklet or image response for descriptive evaluation.
   */
  async uploadAnswerSheet(examId, studentId, file, submissionId = null) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('examId', examId);
    formData.append('studentId', studentId);
    if (submissionId) {
      formData.append('submissionId', submissionId);
    }

    const response = await apiClient.post('/api/submissions/descriptive/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data;
  },

  /**
   * Get uploaded answer sheet document for an exam and student.
   */
  async getAnswerSheetDocument(examId, studentId) {
    const response = await apiClient.get(`/api/submissions/descriptive/exam/${examId}/student/${studentId}`);
    return response.data;
  },

  /**
   * Get uploaded answer sheet document by documentId.
   */
  async getAnswerSheetDocumentById(documentId) {
    const response = await apiClient.get(`/api/submissions/descriptive/${documentId}`);
    return response.data;
  },

  /**
   * Get pages for a document.
   */
  async getAnswerSheetPages(documentId) {
    const response = await apiClient.get(`/api/submissions/descriptive/${documentId}/pages`);
    return Array.isArray(response.data) ? response.data : [];
  },

  /**
   * Helper to construct image URL for a rasterized page.
   */
  getPageImageUrl(documentId, pageNumber) {
    return `/api/submissions/descriptive/${documentId}/pages/${pageNumber}/image`;
  }
};
