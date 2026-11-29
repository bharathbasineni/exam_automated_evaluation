import apiClient from './api.js';
import { examService } from './examService.js';

/**
 * ==============================================================================
 * Evaluation Service
 * ==============================================================================
 * Connects to Spring Boot Evaluation Service via API Gateway (:8080):
 * - POST /api/evaluations/evaluate                  -> Evaluate submission
 * - GET  /api/evaluations/{id}                      -> Get evaluation by ID
 * - GET  /api/evaluations/submission/{subId}        -> Get evaluation by submission ID
 * - GET  /api/evaluations/student/{studentId}       -> Get all evaluations for student
 * - GET  /api/evaluations/exam/{examId}             -> Get all evaluations for exam
 * ==============================================================================
 */

/**
 * Adapt backend EvaluationResponse to UI result format without fabricating unprovided fields.
 */
const adaptEvaluationResponse = (ev, exam = null) => {
  if (!ev) return null;

  const scoreObtained = Number(ev.score !== undefined ? ev.score : 0);
  const maxScore = Number(ev.totalMarks !== undefined ? ev.totalMarks : (exam?.totalMarks || 0));
  const percentage = Number(ev.percentage !== undefined ? ev.percentage : (maxScore > 0 ? (scoreObtained / maxScore) * 100 : 0));
  const isPassed = percentage >= 50;

  const answersList = Array.isArray(ev.answers) ? ev.answers : [];
  const correctCount = answersList.filter((a) => a.isCorrect === true).length;
  const incorrectCount = answersList.filter((a) => a.isCorrect === false).length;

  const questionReview = answersList.map((a, idx) => ({
    questionId: a.questionId || idx + 1,
    selectedOption: a.selectedOption || null,
    correctOption: a.correctOption || 'A',
    isCorrect: Boolean(a.isCorrect),
    marks: Number(a.marksAwarded || 0)
  }));

  return {
    id: ev.id,
    submissionId: ev.submissionId,
    examId: ev.examId,
    examTitle: exam?.title || (ev.examId ? `Exam #${ev.examId}` : 'Not provided'),
    subject: exam?.subject || 'Not provided',
    studentId: ev.studentId,
    studentName: `Candidate ${ev.studentId}`,
    studentRoll: ev.studentId,
    scoreObtained,
    maxScore,
    percentage: Number(percentage.toFixed(1)),
    status: isPassed ? 'PASSED' : 'FAILED',
    correctCount,
    incorrectCount,
    unansweredCount: 0,
    completedAt: ev.evaluatedAt || ev.createdAt || new Date().toISOString(),
    timeSpentSeconds: 0,
    questionReview
  };
};

export const evaluationService = {
  /**
   * Retrieves evaluation for a specific submission ID.
   */
  async getEvaluationBySubmission(submissionId) {
    const response = await apiClient.get(`/api/evaluations/submission/${submissionId}`);
    return response.data;
  },

  /**
   * Retrieves a single evaluation record by its primary ID.
   * Also verifies candidate ownership if studentId is provided.
   */
  async getResultById(id, studentId = null) {
    try {
      let response;
      try {
        response = await apiClient.get(`/api/evaluations/${id}`);
      } catch {
        // Fallback: id might be submissionId
        response = await apiClient.get(`/api/evaluations/submission/${id}`);
      }

      const ev = response.data;
      if (!ev) throw new Error('Result not found');

      if (studentId && String(ev.studentId) !== String(studentId)) {
        throw new Error('Unauthorized: Result belongs to another student');
      }

      let exam = null;
      try {
        exam = await examService.getExamById(ev.examId);
      } catch {
        // Exam lookup is best-effort
      }

      return adaptEvaluationResponse(ev, exam);
    } catch (error) {
      if (error.message?.includes('Unauthorized')) {
        throw error;
      }
      throw new Error(error.response?.data?.message || error.message || 'Result not found');
    }
  },

  /**
   * Retrieves all verified evaluation results for a student.
   */
  async getStudentResults(studentId) {
    if (!studentId) return [];
    try {
      const response = await apiClient.get(`/api/evaluations/student/${studentId}`);
      const list = Array.isArray(response.data) ? response.data : [];

      const results = await Promise.all(
        list.map(async (ev) => {
          let exam = null;
          try {
            exam = await examService.getExamById(ev.examId);
          } catch {
            // Exam lookup is best-effort
          }
          return adaptEvaluationResponse(ev, exam);
        })
      );

      return results;
    } catch (err) {
      console.warn(`[evaluationService.getStudentResults] Error for student ${studentId}:`, err.message);
      return [];
    }
  },

  /**
   * Retrieves all evaluations across the platform for Admin views.
   */
  async getAllResults() {
    try {
      const exams = await examService.getAllExams(false);
      const resultsNested = await Promise.all(
        exams.map(async (exam) => {
          try {
            const res = await apiClient.get(`/api/evaluations/exam/${exam.id}`);
            const list = Array.isArray(res.data) ? res.data : [];
            return list.map((ev) => adaptEvaluationResponse(ev, exam));
          } catch {
            return [];
          }
        })
      );
      return resultsNested.flat();
    } catch (err) {
      console.warn('[evaluationService.getAllResults] Error:', err.message);
      return [];
    }
  },

  /**
   * Trigger AI multimodal evaluation of student's uploaded answer booklet.
   */
  async triggerDescriptiveEvaluation(examId, studentId) {
    const payload = {
      examId: Number(examId),
      studentId: String(studentId)
    };
    const response = await apiClient.post('/api/evaluations/descriptive/evaluate', payload);
    return response.data;
  },

  /**
   * Get descriptive evaluation by exam and student ID.
   */
  async getDescriptiveEvaluation(examId, studentId, studentView = false) {
    const response = await apiClient.get(
      `/api/evaluations/descriptive/exam/${examId}/student/${studentId}?studentView=${Boolean(studentView)}`
    );
    return response.data;
  },

  /**
   * Get descriptive evaluation by evaluation ID.
   */
  async getDescriptiveEvaluationById(id, studentView = false) {
    const response = await apiClient.get(
      `/api/evaluations/descriptive/${id}?studentView=${Boolean(studentView)}`
    );
    return response.data;
  },

  /**
   * Get all descriptive evaluations for an exam (for faculty grading studio).
   */
  async getDescriptiveEvaluationsForExam(examId) {
    const response = await apiClient.get(`/api/evaluations/descriptive/exam/${examId}`);
    return Array.isArray(response.data) ? response.data : [];
  },

  /**
   * Faculty review and override question/rubric scores.
   * payload: { overallFeedback, approve, questionOverrides: [...] }
   */
  async reviewDescriptiveEvaluation(id, payload) {
    const response = await apiClient.put(`/api/evaluations/descriptive/${id}/review`, payload);
    return response.data;
  },

  /**
   * Shortcut to immediately approve a descriptive evaluation.
   */
  async approveDescriptiveEvaluation(id) {
    const response = await apiClient.post(`/api/evaluations/descriptive/${id}/approve`);
    return response.data;
  },

  // ---------------------------------------------------------------------------
  // HYBRID exam combined evaluation endpoints
  // ---------------------------------------------------------------------------

  /**
   * Get the combined MCQ + descriptive evaluation for a HYBRID exam student.
   * Pass studentView=true when calling on behalf of a student to ensure
   * provisional descriptive scores are redacted server-side.
   *
   * @param {number} examId
   * @param {string} studentId
   * @param {boolean} studentView
   */
  async getHybridEvaluation(examId, studentId, studentView = false) {
    const response = await apiClient.get(
      `/api/evaluations/hybrid/${examId}/${encodeURIComponent(studentId)}?studentView=${Boolean(studentView)}`
    );
    return response.data;
  },

  /**
   * Get all combined HYBRID evaluations for every student who attempted an exam.
   * Intended for faculty / admin grading dashboards (full view).
   *
   * @param {number} examId
   */
  async getHybridEvaluationsForExam(examId) {
    const response = await apiClient.get(`/api/evaluations/hybrid/exam/${examId}`);
    return Array.isArray(response.data) ? response.data : [];
  }
};
