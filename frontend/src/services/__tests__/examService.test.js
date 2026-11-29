import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  examService,
  validateQuestionForPersistence,
  calculateNextQuestionNumber,
  parseExamServiceError,
  extractOptionText
} from '../examService.js';
import apiClient from '../api.js';

describe('Phase 2C - Exam Service Persistence & Validation Tests', () => {

  // =========================================================================
  // 1. Question Numbering Calculation
  // =========================================================================
  describe('calculateNextQuestionNumber', () => {
    it('1. Returns 1 when existing questions list is empty or null', () => {
      assert.equal(calculateNextQuestionNumber([]), 1);
      assert.equal(calculateNextQuestionNumber(null), 1);
    });

    it('2. Calculates max(questionNumber) + 1 for contiguous questions', () => {
      const existing = [
        { questionNumber: 1, questionText: 'Q1' },
        { questionNumber: 2, questionText: 'Q2' },
        { questionNumber: 3, questionText: 'Q3' }
      ];
      assert.equal(calculateNextQuestionNumber(existing), 4);
    });

    it('3. Accurately determines next number even with gaps or non-sequential ordering', () => {
      const existing = [
        { questionNumber: 5, questionText: 'Q5' },
        { questionNumber: 2, questionText: 'Q2' },
        { questionNumber: 8, questionText: 'Q8' }
      ];
      assert.equal(calculateNextQuestionNumber(existing), 9);
    });
  });

  // =========================================================================
  // 2. Pre-Persistence Question Validation
  // =========================================================================
  describe('validateQuestionForPersistence', () => {
    const validQuestion = {
      questionText: 'What is the time complexity of searching in an AVL tree?',
      options: {
        A: 'O(1)',
        B: 'O(log n)',
        C: 'O(n)',
        D: 'O(n log n)'
      },
      correctOption: 'B',
      marks: 2
    };

    it('4. Successfully validates a compliant question', () => {
      const result = validateQuestionForPersistence(validQuestion);
      assert.equal(result.isValid, true);
    });

    it('5. Successfully extracts options from array format as well as object format', () => {
      const arrayFormatQuestion = {
        questionText: 'Which data structure is FIFO?',
        options: [
          { id: 'A', text: 'Stack' },
          { id: 'B', text: 'Queue' },
          { id: 'C', text: 'Tree' },
          { id: 'D', text: 'Graph' }
        ],
        correctOption: 'B',
        marks: 3
      };
      const result = validateQuestionForPersistence(arrayFormatQuestion);
      assert.equal(result.isValid, true);
    });

    it('6. Rejects blank question text', () => {
      const invalid = { ...validQuestion, questionText: '   ' };
      const result = validateQuestionForPersistence(invalid);
      assert.equal(result.isValid, false);
      assert.match(result.error, /Question text is required/i);
    });

    it('7. Rejects question text exceeding 5000 characters', () => {
      const longText = 'A'.repeat(5001);
      const invalid = { ...validQuestion, questionText: longText };
      const result = validateQuestionForPersistence(invalid);
      assert.equal(result.isValid, false);
      assert.match(result.error, /must not exceed 5000 characters/i);
    });

    it('8. Rejects missing option text', () => {
      const invalid = {
        ...validQuestion,
        options: { A: 'O(1)', B: '', C: 'O(n)', D: 'O(n log n)' }
      };
      const result = validateQuestionForPersistence(invalid);
      assert.equal(result.isValid, false);
      assert.match(result.error, /All four options .* are required/i);
    });

    it('9. Rejects duplicate options (case-insensitive check)', () => {
      const invalid = {
        ...validQuestion,
        options: { A: 'O(log n)', B: 'o(log n)', C: 'O(n)', D: 'O(1)' }
      };
      const result = validateQuestionForPersistence(invalid);
      assert.equal(result.isValid, false);
      assert.match(result.error, /Duplicate options are not allowed/i);
    });

    it('10. Rejects invalid correct option label (must be A, B, C, or D)', () => {
      const invalid = { ...validQuestion, correctOption: 'E' };
      const result = validateQuestionForPersistence(invalid);
      assert.equal(result.isValid, false);
      assert.match(result.error, /Correct option must be A, B, C, or D/i);
    });

    it('11. Rejects zero or negative marks', () => {
      const invalid = { ...validQuestion, marks: 0 };
      const result = validateQuestionForPersistence(invalid);
      assert.equal(result.isValid, false);
      assert.match(result.error, /Marks must be a positive integer/i);
    });
  });

  // =========================================================================
  // 3. Error Mapping
  // =========================================================================
  describe('parseExamServiceError', () => {
    it('12. Maps 401 Unauthorized to session expired message', () => {
      const err = { response: { status: 401, data: {} } };
      assert.match(parseExamServiceError(err), /session has expired/i);
    });

    it('13. Maps 403 Forbidden to insufficient permission message', () => {
      const err = { response: { status: 403, data: {} } };
      assert.match(parseExamServiceError(err), /do not have permission/i);
    });

    it('14. Maps 409 Conflict with DRAFT status to clear lifecycle message', () => {
      const err = {
        response: {
          status: 409,
          data: { message: 'Questions can only be added to DRAFT exams. Current status: PUBLISHED' }
        }
      };
      const msg = parseExamServiceError(err);
      assert.match(msg, /Cannot add questions/i);
      assert.match(msg, /DRAFT/i);
    });

    it('15. Maps 409 Conflict with duplicate question number to clear duplicate message', () => {
      const err = {
        response: {
          status: 409,
          data: { message: 'Question number 3 already exists for exam id: 12' }
        }
      };
      const msg = parseExamServiceError(err);
      assert.match(msg, /Question number already exists/i);
    });

    it('16. Maps timeout and network errors properly', () => {
      const timeoutErr = { code: 'ECONNABORTED', message: 'timeout of 15000ms exceeded' };
      assert.match(parseExamServiceError(timeoutErr), /timed out/i);

      const cancelErr = { name: 'AbortError' };
      assert.match(parseExamServiceError(cancelErr), /cancelled by user/i);
    });
  });

  // =========================================================================
  // 4. Draft Exam Fetching & Role-Based Filtering
  // =========================================================================
  describe('getDraftExams', () => {
    it('17. Restricts faculty users to their own draft exams via backend param and client defense', async () => {
      const originalGet = apiClient.get;
      apiClient.get = async (url, config) => {
        assert.equal(url, '/api/exams');
        assert.equal(config.params.status, 'DRAFT');
        assert.equal(config.params.createdByUserId, 10);
        return {
          data: [
            { id: 1, title: 'Faculty Exam 1', status: 'DRAFT', createdByUserId: 10, totalMarks: 30 },
            { id: 2, title: 'Faculty Exam 2', status: 'DRAFT', createdByUserId: 10, totalMarks: 50 },
            // If backend mistakenly returned someone else's exam or published exam, client defense must filter
            { id: 3, title: 'Other Faculty Exam', status: 'DRAFT', createdByUserId: 99, totalMarks: 40 },
            { id: 4, title: 'Published Exam', status: 'PUBLISHED', createdByUserId: 10, totalMarks: 30 }
          ]
        };
      };

      try {
        const exams = await examService.getDraftExams(10, false);
        assert.equal(exams.length, 2);
        assert.equal(exams[0].id, 1);
        assert.equal(exams[1].id, 2);
      } finally {
        apiClient.get = originalGet;
      }
    });

    it('18. Allows admin users to retrieve all draft exams regardless of creator', async () => {
      const originalGet = apiClient.get;
      apiClient.get = async (url, config) => {
        assert.equal(url, '/api/exams');
        assert.equal(config.params.status, 'DRAFT');
        assert.equal(config.params.createdByUserId, undefined);
        return {
          data: [
            { id: 1, title: 'Exam 1', status: 'DRAFT', createdByUserId: 10 },
            { id: 2, title: 'Exam 2', status: 'DRAFT', createdByUserId: 20 },
            { id: 3, title: 'Archived Exam', status: 'ARCHIVED', createdByUserId: 30 }
          ]
        };
      };

      try {
        const exams = await examService.getDraftExams(1, true); // isAdmin = true
        assert.equal(exams.length, 2);
        assert.equal(exams[0].id, 1);
        assert.equal(exams[1].id, 2);
      } finally {
        apiClient.get = originalGet;
      }
    });
  });

  // =========================================================================
  // 5. Sequential Persistence, Numbering, & State Tracking
  // =========================================================================
  describe('saveQuestionsSequentially', () => {
    it('19. Saves questions sequentially with contiguous numbering continuing from existing questions', async () => {
      const originalGet = apiClient.get;
      const originalPost = apiClient.post;

      const postedPayloads = [];

      apiClient.get = async (url) => {
        if (url === '/api/exams/12') {
          return { data: { id: 12, title: 'Midterm', status: 'DRAFT', totalMarks: 20 } };
        }
        if (url === '/api/questions/exam/12') {
          // Existing 2 questions
          return {
            data: [
              { id: 101, examId: 12, questionNumber: 1, questionText: 'Existing Q1', marks: 2 },
              { id: 102, examId: 12, questionNumber: 2, questionText: 'Existing Q2', marks: 2 }
            ]
          };
        }
        throw new Error('Unexpected GET url: ' + url);
      };

      let autoId = 200;
      apiClient.post = async (url, payload) => {
        assert.equal(url, '/api/questions');
        postedPayloads.push(payload);
        return {
          data: {
            id: ++autoId,
            examId: payload.examId,
            questionNumber: payload.questionNumber,
            questionText: payload.questionText,
            optionA: payload.optionA,
            optionB: payload.optionB,
            optionC: payload.optionC,
            optionD: payload.optionD,
            correctOption: payload.correctOption,
            marks: payload.marks
          }
        };
      };

      const questionsToSave = [
        {
          id: 'temp-1',
          questionText: 'New Question 1',
          options: { A: 'Opt A1', B: 'Opt B1', C: 'Opt C1', D: 'Opt D1' },
          correctOption: 'A',
          marks: 2
        },
        {
          id: 'temp-2',
          questionText: 'New Question 2',
          options: { A: 'Opt A2', B: 'Opt B2', C: 'Opt C2', D: 'Opt D2' },
          correctOption: 'C',
          marks: 2
        }
      ];

      const progressEvents = [];

      try {
        const results = await examService.saveQuestionsSequentially(
          12,
          questionsToSave,
          (idx, status, data) => {
            progressEvents.push({ idx, status, data });
          }
        );

        assert.equal(results.allSaved, true);
        assert.equal(results.successful.length, 2);
        assert.equal(results.failed.length, 0);

        // Verify sequential numbering continued from 2 -> 3, 4
        assert.equal(postedPayloads[0].questionNumber, 3);
        assert.equal(postedPayloads[1].questionNumber, 4);

        // Verify per-question progress tracking
        assert.ok(progressEvents.some((e) => e.idx === 0 && e.status === 'SAVING'));
        assert.ok(progressEvents.some((e) => e.idx === 0 && e.status === 'SAVED'));
        assert.ok(progressEvents.some((e) => e.idx === 1 && e.status === 'SAVING'));
        assert.ok(progressEvents.some((e) => e.idx === 1 && e.status === 'SAVED'));

        // Verify assigned IDs
        assert.equal(results.successful[0].persistedId, 201);
        assert.equal(results.successful[1].persistedId, 202);
      } finally {
        apiClient.get = originalGet;
        apiClient.post = originalPost;
      }
    });

    it('20. Preserves succeeded questions and captures exact error on partial failure', async () => {
      const originalGet = apiClient.get;
      const originalPost = apiClient.post;

      apiClient.get = async (url) => {
        if (url === '/api/exams/15') {
          return { data: { id: 15, title: 'Quiz', status: 'DRAFT', totalMarks: 10 } };
        }
        if (url === '/api/questions/exam/15') {
          return { data: [] };
        }
        throw new Error('Unexpected GET ' + url);
      };

      let postCount = 0;
      apiClient.post = async (url, payload) => {
        postCount++;
        if (payload.questionText.includes('Fail')) {
          const err = new Error('Duplicate question');
          err.response = {
            status: 409,
            data: { message: 'Question number 2 already exists for exam id: 15' }
          };
          throw err;
        }
        return {
          data: {
            id: 300 + postCount,
            examId: payload.examId,
            questionNumber: payload.questionNumber,
            questionText: payload.questionText,
            marks: payload.marks
          }
        };
      };

      const questionsToSave = [
        {
          id: 'q-good-1',
          questionText: 'Good Question 1',
          options: { A: 'A', B: 'B', C: 'C', D: 'D' },
          correctOption: 'A',
          marks: 2
        },
        {
          id: 'q-bad-2',
          questionText: 'Fail Question 2',
          options: { A: 'A', B: 'B', C: 'C', D: 'D' },
          correctOption: 'B',
          marks: 2
        },
        {
          id: 'q-good-3',
          questionText: 'Good Question 3',
          options: { A: 'A', B: 'B', C: 'C', D: 'D' },
          correctOption: 'C',
          marks: 2
        }
      ];

      try {
        const results = await examService.saveQuestionsSequentially(15, questionsToSave);

        assert.equal(results.allSaved, false);
        assert.equal(results.successful.length, 2);
        assert.equal(results.failed.length, 1);

        assert.equal(results.successful[0].id, 'q-good-1');
        assert.equal(results.successful[0].persistedId, 301);

        assert.equal(results.failed[0].question.id, 'q-bad-2');
        assert.match(results.failed[0].error, /Question number already exists/i);

        assert.equal(results.successful[1].id, 'q-good-3');
      } finally {
        apiClient.get = originalGet;
        apiClient.post = originalPost;
      }
    });

    it('21. Skips already persisted questions on retry and prevents duplicate submission', async () => {
      const originalGet = apiClient.get;
      const originalPost = apiClient.post;

      apiClient.get = async (url) => {
        if (url === '/api/exams/20') {
          return { data: { id: 20, title: 'Final', status: 'DRAFT', totalMarks: 10 } };
        }
        if (url === '/api/questions/exam/20') {
          return {
            data: [{ id: 501, examId: 20, questionNumber: 1, questionText: 'Q1', marks: 2 }]
          };
        }
        return { data: [] };
      };

      const postedPayloads = [];
      apiClient.post = async (url, payload) => {
        postedPayloads.push(payload);
        return {
          data: {
            id: 502,
            examId: payload.examId,
            questionNumber: payload.questionNumber,
            questionText: payload.questionText,
            marks: payload.marks
          }
        };
      };

      // Q1 is already persisted from previous attempt
      const questions = [
        {
          id: 'q1',
          isPersisted: true,
          persistedId: 501,
          persistedExamId: 20,
          persistedQuestionNumber: 1,
          questionText: 'Q1'
        },
        {
          id: 'q2',
          isPersisted: false,
          questionText: 'Q2',
          options: { A: 'A', B: 'B', C: 'C', D: 'D' },
          correctOption: 'B',
          marks: 2
        }
      ];

      try {
        const results = await examService.saveQuestionsSequentially(20, questions);

        // Only Q2 should have triggered a network POST
        assert.equal(postedPayloads.length, 1);
        assert.equal(postedPayloads[0].questionText, 'Q2');
        assert.equal(postedPayloads[0].questionNumber, 2);

        assert.equal(results.allSaved, true);
        assert.equal(results.successful.length, 2);
      } finally {
        apiClient.get = originalGet;
        apiClient.post = originalPost;
      }
    });

    it('22. Verifies server state after ambiguous network timeout before declaring failure', async () => {
      const originalGet = apiClient.get;
      const originalPost = apiClient.post;

      let postAttempted = false;
      apiClient.get = async (url) => {
        if (url === '/api/exams/30') {
          return { data: { id: 30, title: 'Timeout Exam', status: 'DRAFT', totalMarks: 10 } };
        }
        if (url === '/api/questions/exam/30') {
          if (!postAttempted) {
            // Before POST: exam has no questions
            return { data: [] };
          } else {
            // After POST attempt (e.g. timeout after write): server actually committed it
            return {
              data: [
                {
                  id: 999,
                  examId: 30,
                  questionNumber: 1,
                  questionText: 'Ambiguous Timeout Question',
                  marks: 2
                }
              ]
            };
          }
        }
        return { data: [] };
      };

      apiClient.post = async () => {
        postAttempted = true;
        // Simulates connection drop or timeout after server received it
        const timeoutErr = new Error('Network timeout');
        timeoutErr.code = 'ECONNABORTED';
        throw timeoutErr;
      };

      const questions = [
        {
          id: 'q-timeout',
          questionText: 'Ambiguous Timeout Question',
          options: { A: 'A', B: 'B', C: 'C', D: 'D' },
          correctOption: 'A',
          marks: 2
        }
      ];

      try {
        const results = await examService.saveQuestionsSequentially(30, questions);

        // Server state verification recovered the persisted question!
        assert.equal(results.allSaved, true);
        assert.equal(results.successful.length, 1);
        assert.equal(results.successful[0].persistedId, 999);
      } finally {
        apiClient.get = originalGet;
        apiClient.post = originalPost;
      }
    });

    it('23. Halts subsequent saves cleanly when user aborts/cancels', async () => {
      const originalGet = apiClient.get;
      const originalPost = apiClient.post;

      apiClient.get = async () => ({
        data: { id: 40, status: 'DRAFT', totalMarks: 20 }
      });

      const abortController = new AbortController();

      let postCount = 0;
      apiClient.post = async () => {
        postCount++;
        abortController.abort(); // Cancel during first item
        return { data: { id: 701, questionNumber: 1, marks: 2 } };
      };

      const questions = [
        {
          id: 'q1',
          questionText: 'Q1',
          options: { A: 'A', B: 'B', C: 'C', D: 'D' },
          correctOption: 'A',
          marks: 2
        },
        {
          id: 'q2',
          questionText: 'Q2',
          options: { A: 'A', B: 'B', C: 'C', D: 'D' },
          correctOption: 'B',
          marks: 2
        }
      ];

      try {
        const results = await examService.saveQuestionsSequentially(
          40,
          questions,
          null,
          abortController.signal
        );

        assert.equal(results.allSaved, false);
        assert.equal(results.failed.length, 1);
        assert.match(results.failed[0].error, /cancelled by user/i);
      } finally {
        apiClient.get = originalGet;
        apiClient.post = originalPost;
      }
    });
  });
});
