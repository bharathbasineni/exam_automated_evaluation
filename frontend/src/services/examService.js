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
    examType: exam.examType || 'MCQ',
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

/**
 * Extracts normalized text for an option key ('A', 'B', 'C', 'D') across
 * multiple frontend question representations.
 */
export const extractOptionText = (question, key) => {
  if (!question) return '';
  const upperKey = String(key).toUpperCase();
  if (question.options) {
    if (typeof question.options === 'object' && !Array.isArray(question.options)) {
      if (question.options[upperKey] !== undefined) return String(question.options[upperKey]).trim();
    } else if (Array.isArray(question.options)) {
      const found = question.options.find(
        (o) => String(o.id || o.key || o.label).toUpperCase() === upperKey
      );
      if (found) return String(found.text || found.value || '').trim();
    }
  }
  const prop = question[`option${upperKey}`] || question[`opt${upperKey}`];
  return prop !== undefined ? String(prop).trim() : '';
};

/**
 * Validates question payload against Exam Service constraints before sending network requests:
 * - Question text: non-blank, max 5000 characters
 * - Options A-D: non-blank, max 1000 characters each, all 4 distinct
 * - Correct option: A, B, C, or D
 * - Marks: positive integer >= 1
 */
export const validateQuestionForPersistence = (question) => {
  if (!question) {
    return { isValid: false, error: 'Question data is required.' };
  }

  const text = (question.questionText || '').trim();
  if (!text) {
    return { isValid: false, error: 'Question text is required.' };
  }
  if (text.length > 5000) {
    return { isValid: false, error: 'Question text must not exceed 5000 characters.' };
  }

  const optionA = extractOptionText(question, 'A');
  const optionB = extractOptionText(question, 'B');
  const optionC = extractOptionText(question, 'C');
  const optionD = extractOptionText(question, 'D');

  if (!optionA || !optionB || !optionC || !optionD) {
    return { isValid: false, error: 'All four options (A, B, C, D) are required.' };
  }

  if (
    optionA.length > 1000 ||
    optionB.length > 1000 ||
    optionC.length > 1000 ||
    optionD.length > 1000
  ) {
    return { isValid: false, error: 'Option text must not exceed 1000 characters.' };
  }

  const distinctOptions = new Set([
    optionA.toLowerCase(),
    optionB.toLowerCase(),
    optionC.toLowerCase(),
    optionD.toLowerCase()
  ]);
  if (distinctOptions.size < 4) {
    return { isValid: false, error: 'All four options must be distinct. Duplicate options are not allowed.' };
  }

  const correctOption = (question.correctOption || '').trim().toUpperCase();
  if (!['A', 'B', 'C', 'D'].includes(correctOption)) {
    return { isValid: false, error: 'Correct option must be A, B, C, or D.' };
  }

  const marks = Number(question.marks);
  if (isNaN(marks) || marks < 1) {
    return { isValid: false, error: 'Marks must be a positive integer (minimum 1).' };
  }

  return { isValid: true };
};

/**
 * Calculates the next sequential question number based on existing questions on an exam.
 * Returns max(questionNumber) + 1, or 1 if the exam has no existing questions.
 */
export const calculateNextQuestionNumber = (existingQuestions = []) => {
  if (!Array.isArray(existingQuestions) || existingQuestions.length === 0) {
    return 1;
  }
  const maxNumber = existingQuestions.reduce((max, q) => {
    const num = Number(q.questionNumber);
    return !isNaN(num) && num > max ? num : max;
  }, 0);
  return maxNumber + 1;
};

/**
 * Maps Exam Service error responses (HTTP status codes & backend JSON error bodies)
 * to actionable, user-friendly messages for faculty.
 */
export const parseExamServiceError = (err) => {
  if (err.name === 'CanceledError' || err.name === 'AbortError') {
    return 'Save was cancelled by user.';
  }
  if (!err.response) {
    if (err.code === 'ECONNABORTED' || (err.message && err.message.toLowerCase().includes('timeout'))) {
      return 'Request timed out while connecting to Exam Service via API Gateway.';
    }
    return err.message || 'Network error: could not connect to Exam Service via API Gateway.';
  }
  const status = err.response.status;
  const data = err.response.data;
  const message = data?.message || data?.error || '';

  if (status === 400) {
    return message || 'Invalid question data: check character limits, options, or marks.';
  }
  if (status === 401) {
    return 'Your session has expired. Please log in again.';
  }
  if (status === 403) {
    return 'You do not have permission to modify questions for this exam.';
  }
  if (status === 404) {
    return 'The target draft exam was not found.';
  }
  if (status === 409) {
    if (message.toLowerCase().includes('draft')) {
      return `Cannot add questions: ${message}`;
    }
    if (message.toLowerCase().includes('already exists')) {
      return `Question number already exists: ${message}`;
    }
    return `Conflict: ${message || 'Exam status or question conflict.'}`;
  }
  if (status >= 500) {
    return `Server error (${status}): ${message || 'Exam Service encountered an internal issue.'}`;
  }
  return message || `Request failed with HTTP ${status}.`;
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
   * Publish exam via POST /api/exams/{id}/publish.
   */
  async publishExam(id) {
    const response = await apiClient.post(`/api/exams/${id}/publish`);
    return adaptExam(response.data);
  },

  /**
   * Archive exam via POST /api/exams/{id}/archive.
   */
  async archiveExam(id) {
    const response = await apiClient.post(`/api/exams/${id}/archive`);
    return adaptExam(response.data);
  },

  /**
   * Toggle publish status (PUBLISHED <-> ARCHIVE or DRAFT -> PUBLISHED).
   */
  async togglePublishStatus(id) {
    const current = await this.getExamById(id);
    if (current.status === 'PUBLISHED') {
      return await this.archiveExam(id);
    } else {
      return await this.publishExam(id);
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
  },

  // ----------------------------------------------------
  // Phase 2C: AI MCQ Persistence Operations
  // ----------------------------------------------------

  /**
   * Fetch eligible DRAFT exams for persisting approved questions.
   * Leverages backend query parameter filtering (createdByUserId)
   * with client-side authorization defense.
   */
  async getDraftExams(userId = null, isAdmin = false) {
    const params = { status: 'DRAFT' };
    if (!isAdmin && userId) {
      params.createdByUserId = userId;
    }
    const response = await apiClient.get('/api/exams', { params });
    const data = Array.isArray(response.data) ? response.data : [];
    const adapted = data.map((e) => adaptExam(e));

    // Dual-layer authorization and lifecycle validation
    return adapted.filter((exam) => {
      const isDraft = exam.status === 'DRAFT';
      if (!isDraft) return false;
      if (isAdmin) return true;
      if (!userId) return true;
      return Number(exam.createdByUserId) === Number(userId);
    });
  },

  /**
   * Calculates the next sequential question number based on existing questions.
   */
  calculateNextQuestionNumber(existingQuestions = []) {
    return calculateNextQuestionNumber(existingQuestions);
  },

  /**
   * Checks the server state to verify if a question was actually persisted
   * after an ambiguous network timeout or drop.
   */
  async verifyQuestionPersistence(examId, expectedQuestionNumber, questionText) {
    try {
      const existing = await this.getExamQuestions(examId);
      const match = existing.find(
        (q) =>
          Number(q.questionNumber) === Number(expectedQuestionNumber) &&
          (q.questionText || '').trim() === (questionText || '').trim()
      );
      return match || null;
    } catch {
      return null;
    }
  },

  /**
   * Persists approved questions sequentially to an existing DRAFT exam.
   *
   * Invariants:
   * 1. Never saves concurrently to avoid question-number race conditions.
   * 2. Recalculates question numbers starting from the server's current max(questionNumber).
   * 3. Validates client constraints before emitting network calls.
   * 4. Reports real-time status (SAVING, SAVED, FAILED) per question.
   * 5. If network drops or times out, inspects server state to avoid creating duplicates.
   * 6. Preserves succeeded items upon partial failure so faculty can retry failed items only.
   */
  async saveQuestionsSequentially(examId, questions, onProgress = null, abortSignal = null) {
    if (!examId) {
      throw new Error('Target Exam ID is required to persist questions.');
    }
    if (!Array.isArray(questions) || questions.length === 0) {
      return { successful: [], failed: [], allSaved: true };
    }

    // Verify target exam exists and is in DRAFT status
    const exam = await this.getExamById(examId);
    if (!exam) {
      throw new Error(`Target exam #${examId} could not be found.`);
    }
    if (exam.status !== 'DRAFT') {
      throw new Error(
        `Questions can only be added to DRAFT exams. Current exam status is: ${exam.status}`
      );
    }

    // Query current existing questions to determine starting sequence number
    const existing = await this.getExamQuestions(examId);
    let nextQuestionNumber = calculateNextQuestionNumber(existing);

    const successful = [];
    const failed = [];

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];

      // If item was already saved in a previous attempt, skip re-saving
      if (q.isPersisted && q.persistedId) {
        successful.push(q);
        onProgress?.(i, 'SAVED', {
          questionNumber: q.persistedQuestionNumber || q.questionNumber,
          persistedId: q.persistedId
        });
        continue;
      }

      // Check if user clicked cancel
      if (abortSignal?.aborted) {
        const errorMsg = 'Save was cancelled by user.';
        onProgress?.(i, 'FAILED', { error: errorMsg, questionNumber: nextQuestionNumber });
        failed.push({ question: q, error: errorMsg });
        continue;
      }

      // Client-side pre-validation
      const validation = validateQuestionForPersistence(q);
      if (!validation.isValid) {
        onProgress?.(i, 'FAILED', { error: validation.error, questionNumber: nextQuestionNumber });
        failed.push({ question: q, error: validation.error });
        continue;
      }

      const assignedNumber = nextQuestionNumber;
      onProgress?.(i, 'SAVING', { questionNumber: assignedNumber });

      const payload = {
        examId: Number(examId),
        questionNumber: assignedNumber,
        questionText: (q.questionText || '').trim(),
        optionA: extractOptionText(q, 'A'),
        optionB: extractOptionText(q, 'B'),
        optionC: extractOptionText(q, 'C'),
        optionD: extractOptionText(q, 'D'),
        correctOption: (q.correctOption || 'A').trim().toUpperCase(),
        marks: Number(q.marks || 1)
      };

      try {
        const response = await apiClient.post('/api/questions', payload, {
          signal: abortSignal
        });
        const savedData = adaptQuestion(response.data);

        const persistedQuestion = {
          ...q,
          isPersisted: true,
          persistedId: savedData.id,
          persistedExamId: Number(examId),
          persistedQuestionNumber: assignedNumber,
          saveError: null
        };

        successful.push(persistedQuestion);
        nextQuestionNumber++; // Contiguous increment only upon actual success
        onProgress?.(i, 'SAVED', {
          questionNumber: assignedNumber,
          persistedId: savedData.id,
          savedQuestion: savedData
        });
      } catch (err) {
        // If aborted during request
        if (abortSignal?.aborted || err.name === 'CanceledError' || err.name === 'AbortError') {
          const errorMsg = 'Save was cancelled by user.';
          onProgress?.(i, 'FAILED', { error: errorMsg, questionNumber: assignedNumber });
          failed.push({ question: q, error: errorMsg });
          continue;
        }

        // Handle ambiguous network timeout or disconnection
        if (err.code === 'ECONNABORTED' || !err.response) {
          const verified = await this.verifyQuestionPersistence(
            examId,
            assignedNumber,
            payload.questionText
          );
          if (verified) {
            const persistedQuestion = {
              ...q,
              isPersisted: true,
              persistedId: verified.id,
              persistedExamId: Number(examId),
              persistedQuestionNumber: assignedNumber,
              saveError: null
            };
            successful.push(persistedQuestion);
            nextQuestionNumber++;
            onProgress?.(i, 'SAVED', {
              questionNumber: assignedNumber,
              persistedId: verified.id,
              savedQuestion: verified
            });
            continue;
          }
        }

        const userFriendlyError = parseExamServiceError(err);
        onProgress?.(i, 'FAILED', { error: userFriendlyError, questionNumber: assignedNumber });
        failed.push({
          question: { ...q, saveError: userFriendlyError },
          error: userFriendlyError
        });
      }
    }

    return {
      successful,
      failed,
      allSaved: failed.length === 0
    };
  },

  /**
   * ==============================================================================
   * Descriptive Questions & Rubric Criteria Methods
   * ==============================================================================
   */
  async getDescriptiveQuestions(examId, studentView = false) {
    const response = await apiClient.get(`/api/exams/${examId}/descriptive-questions`, {
      params: { studentView }
    });
    return response.data;
  },

  async getDescriptiveQuestion(examId, questionId, studentView = false) {
    const response = await apiClient.get(`/api/exams/${examId}/descriptive-questions/${questionId}`, {
      params: { studentView }
    });
    return response.data;
  },

  async createDescriptiveQuestion(examId, data) {
    const response = await apiClient.post(`/api/exams/${examId}/descriptive-questions`, data);
    return response.data;
  },

  async updateDescriptiveQuestion(examId, questionId, data) {
    const response = await apiClient.put(`/api/exams/${examId}/descriptive-questions/${questionId}`, data);
    return response.data;
  },

  async deleteDescriptiveQuestion(examId, questionId) {
    const response = await apiClient.delete(`/api/exams/${examId}/descriptive-questions/${questionId}`);
    return response.data;
  }
};
