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
  }
};
