import apiClient from './api.js';
import { authService } from './authService.js';

/**
 * ==============================================================================
 * Exam Service
 * ==============================================================================
 * Connects to Spring Boot Exam Service via API Gateway (:8080):
 * - Exams:
 *   - GET    /api/exams                 -> List exams (optional ?status=)
 *   - GET    /api/exams/{id}            -> Get exam by ID
 *   - POST   /api/exams                 -> Create exam (ExamCreateRequest)
 *   - PUT    /api/exams/{id}            -> Update exam (ExamUpdateRequest)
 *   - DELETE /api/exams/{id}            -> Delete exam
 *   - POST   /api/exams/{id}/publish    -> Publish exam
 *   - POST   /api/exams/{id}/archive    -> Archive exam
 *
 * - Questions:
 *   - GET    /api/questions/exam/{id}   -> List questions for exam
 *   - GET    /api/questions/{id}        -> Get single question
 *   - POST   /api/questions             -> Create question (QuestionCreateRequest)
 *   - PUT    /api/questions/{id}        -> Update question (QuestionUpdateRequest)
 *   - DELETE /api/questions/{id}        -> Delete question
 * ==============================================================================
 */

/**
 * Adapts backend ExamResponse into UI format without inventing unprovided data.
 * Does NOT invent official exam codes (EX-{id}), subjects ("Core Computing"),
 * hardcoded questions count (10), or passing marks (50%).
 */
export const adaptExam = (exam, questionsCount = null) => {
  if (!exam) return null;
  return {
    ...exam,
    id: exam.id,
    title: exam.title || '',
    description: exam.description || '',
    durationMinutes: exam.durationMinutes != null ? Number(exam.durationMinutes) : null,
    totalMarks: exam.totalMarks != null ? Number(exam.totalMarks) : null,
    status: exam.status || 'DRAFT',
    createdByUserId: exam.createdByUserId,
    createdAt: exam.createdAt,
    updatedAt: exam.updatedAt,
    // Real data only: do not invent codes, subjects, or pass marks
    code: exam.code || null,
    subject: exam.subject || 'Not provided',
    totalQuestions: questionsCount != null ? questionsCount : (exam.totalQuestions != null ? Number(exam.totalQuestions) : null),
    passingMarks: exam.passingMarks != null ? Number(exam.passingMarks) : 'Not provided'
  };
};

/**
 * Adapts backend QuestionResponse into UI-compatible format with options array
 */
export const adaptQuestion = (q) => {
  if (!q) return null;
  return {
    id: q.id,
    examId: q.examId,
    questionNumber: q.questionNumber || 1,
    questionText: q.questionText || '',
    options: [
      { id: 'A', text: q.optionA || '' },
      { id: 'B', text: q.optionB || '' },
      { id: 'C', text: q.optionC || '' },
      { id: 'D', text: q.optionD || '' }
    ],
    optionA: q.optionA || '',
    optionB: q.optionB || '',
    optionC: q.optionC || '',
    optionD: q.optionD || '',
    correctOption: q.correctOption || 'A',
    marks: Number(q.marks || 3)
  };
};

export const examService = {
  // ----------------------------------------------------
  // Exams Operations
  // ----------------------------------------------------

  /**
   * Fetch all exams via API Gateway.
   * If onlyPublished is true, requests ?status=PUBLISHED.
   */
  async getAllExams(onlyPublished = false) {
    const params = {};
    if (onlyPublished) {
      params.status = 'PUBLISHED';
    }
    const response = await apiClient.get('/api/exams', { params });
    const data = Array.isArray(response.data) ? response.data : [];
    return data.map((e) => adaptExam(e));
  },

  /**
   * Fetch single exam by ID.
   * Derives totalQuestions from actual returned question count from /api/questions/exam/{id}.
   */
  async getExamById(id) {
    const response = await apiClient.get(`/api/exams/${id}`);
    let questionsCount = null;
    try {
      const qRes = await apiClient.get(`/api/questions/exam/${id}`);
      if (Array.isArray(qRes.data)) {
        questionsCount = qRes.data.length;
      }
    } catch {
      // Questions lookup best-effort to derive question count from actual backend data
    }
    return adaptExam(response.data, questionsCount);
  },

  /**
   * Create a new exam via ExamCreateRequest.
   */
  async createExam(examData) {
    const currentUser = authService.getCurrentUser();
    const createdByUserId = Number(currentUser?.id || 1);

    const payload = {
      title: (examData.title || '').trim(),
      description: (examData.description || '').trim(),
      durationMinutes: Number(examData.durationMinutes || 30),
      totalMarks: Number(examData.totalMarks || 30),
      createdByUserId
    };

    const response = await apiClient.post('/api/exams', payload);
    return adaptExam(response.data);
  },

  /**
   * Update exam details via ExamUpdateRequest.
   */
  async updateExam(id, updatedFields) {
    const payload = {
      title: (updatedFields.title || '').trim(),
      description: (updatedFields.description || '').trim(),
      durationMinutes: Number(updatedFields.durationMinutes || 30),
      totalMarks: Number(updatedFields.totalMarks || 30)
    };

    const response = await apiClient.put(`/api/exams/${id}`, payload);
    return adaptExam(response.data);
  },

  /**
   * Delete an exam by ID.
   */
  async deleteExam(id) {
    await apiClient.delete(`/api/exams/${id}`);
    return { success: true, id };
  },

  /**
   * Toggle publish status (PUBLISHED <-> ARCHIVE or DRAFT -> PUBLISHED).
   */
  async togglePublishStatus(id) {
    const current = await this.getExamById(id);
    if (current.status === 'PUBLISHED') {
      const response = await apiClient.post(`/api/exams/${id}/archive`);
      return adaptExam(response.data);
    } else {
      const response = await apiClient.post(`/api/exams/${id}/publish`);
      return adaptExam(response.data);
    }
  },

  // ----------------------------------------------------
  // Questions Operations
  // ----------------------------------------------------

  /**
   * Fetch all questions belonging to a specific exam.
   */
  async getExamQuestions(examId) {
    const response = await apiClient.get(`/api/questions/exam/${examId}`);
    const data = Array.isArray(response.data) ? response.data : [];
    return data.map(adaptQuestion);
  },

  /**
   * Fetch single question by ID.
   */
  async getQuestionById(id) {
    const response = await apiClient.get(`/api/questions/${id}`);
    return adaptQuestion(response.data);
  },

  /**
   * Aggregate questions across all exams for Question Bank view.
   */
  async getAllQuestions() {
    const exams = await this.getAllExams(false);
    const questionsNested = await Promise.all(
      exams.map(async (exam) => {
        try {
          return await this.getExamQuestions(exam.id);
        } catch {
          return [];
        }
      })
    );
    return questionsNested.flat();
  },

  /**
   * Create question for an exam matching QuestionCreateRequest.
   */
  async createQuestion(questionData) {
    const payload = {
      examId: Number(questionData.examId),
      questionNumber: Number(questionData.questionNumber || 1),
      questionText: (questionData.questionText || '').trim(),
      optionA: (questionData.optionA || questionData.optA || questionData.options?.[0]?.text || '').trim(),
      optionB: (questionData.optionB || questionData.optB || questionData.options?.[1]?.text || '').trim(),
      optionC: (questionData.optionC || questionData.optC || questionData.options?.[2]?.text || '').trim(),
      optionD: (questionData.optionD || questionData.optD || questionData.options?.[3]?.text || '').trim(),
      correctOption: questionData.correctOption || 'A',
      marks: Number(questionData.marks || 3)
    };

    const response = await apiClient.post('/api/questions', payload);
    return adaptQuestion(response.data);
  },

  /**
   * Update question matching QuestionUpdateRequest.
   */
  async updateQuestion(id, updatedFields) {
    const payload = {
      questionNumber: Number(updatedFields.questionNumber || 1),
      questionText: (updatedFields.questionText || '').trim(),
      optionA: (updatedFields.optionA || updatedFields.optA || updatedFields.options?.[0]?.text || '').trim(),
      optionB: (updatedFields.optionB || updatedFields.optB || updatedFields.options?.[1]?.text || '').trim(),
      optionC: (updatedFields.optionC || updatedFields.optC || updatedFields.options?.[2]?.text || '').trim(),
      optionD: (updatedFields.optionD || updatedFields.optD || updatedFields.options?.[3]?.text || '').trim(),
      correctOption: updatedFields.correctOption || 'A',
      marks: Number(updatedFields.marks || 3)
    };

    const response = await apiClient.put(`/api/questions/${id}`, payload);
    return adaptQuestion(response.data);
  },

  /**
   * Delete question by ID.
   */
  async deleteQuestion(id) {
    await apiClient.delete(`/api/questions/${id}`);
    return { success: true, id };
  }
};
