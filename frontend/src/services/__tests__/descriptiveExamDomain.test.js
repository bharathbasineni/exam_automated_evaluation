import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { adaptExam, examService } from '../examService.js';
import apiClient from '../api.js';

describe('Phase 3A - Descriptive Exam Domain & API Tests', () => {

  test('1. adaptExam preserves examType property and defaults to MCQ', () => {
    const rawExamWithoutType = {
      id: 10,
      title: 'Operating Systems Midterm',
      durationMinutes: 60,
      totalMarks: 50,
      status: 'DRAFT'
    };

    const adaptedDefault = adaptExam(rawExamWithoutType);
    assert.equal(adaptedDefault.examType, 'MCQ', 'Should default to MCQ when examType is missing');

    const rawDescriptiveExam = {
      id: 11,
      title: 'Compiler Design Final',
      durationMinutes: 120,
      totalMarks: 100,
      status: 'DRAFT',
      examType: 'DESCRIPTIVE'
    };

    const adaptedDescriptive = adaptExam(rawDescriptiveExam);
    assert.equal(adaptedDescriptive.examType, 'DESCRIPTIVE', 'Should preserve DESCRIPTIVE examType');
  });

  test('2. getDescriptiveQuestions queries correct endpoint with studentView query param', async () => {
    let capturedUrl = '';
    let capturedConfig = null;

    const originalGet = apiClient.get;
    apiClient.get = async (url, config) => {
      capturedUrl = url;
      capturedConfig = config;
      return {
        data: [
          {
            id: 101,
            examId: 25,
            questionNumber: 1,
            questionText: 'Explain LL(1) parsing.',
            maxMarks: 10.0,
            modelAnswer: 'First and Follow sets derivation...',
            rubricCriteria: []
          }
        ]
      };
    };

    try {
      const result = await examService.getDescriptiveQuestions(25, true);
      assert.equal(capturedUrl, '/api/exams/25/descriptive-questions');
      assert.deepEqual(capturedConfig, { params: { studentView: true } });
      assert.equal(result.length, 1);
      assert.equal(result[0].questionNumber, 1);
    } finally {
      apiClient.get = originalGet;
    }
  });

  test('3. createDescriptiveQuestion posts correct payload to endpoint', async () => {
    let capturedUrl = '';
    let capturedPayload = null;

    const originalPost = apiClient.post;
    apiClient.post = async (url, payload) => {
      capturedUrl = url;
      capturedPayload = payload;
      return {
        data: {
          id: 102,
          examId: 25,
          ...payload
        }
      };
    };

    const newQuestion = {
      questionNumber: 2,
      questionText: 'Construct LR(0) automaton.',
      maxMarks: 15.0,
      modelAnswer: 'Items closure calculation...',
      rubricCriteria: [
        {
          criterionName: 'Closure Calculation',
          allocatedPoints: 7.5,
          description: 'Correct canonical set',
          deductionRules: '-1 per missing transition',
          displayOrder: 1
        },
        {
          criterionName: 'Goto Transitions',
          allocatedPoints: 7.5,
          description: 'Shift and reduce transitions',
          deductionRules: '-2 if conflict misclassified',
          displayOrder: 2
        }
      ]
    };

    try {
      const response = await examService.createDescriptiveQuestion(25, newQuestion);
      assert.equal(capturedUrl, '/api/exams/25/descriptive-questions');
      assert.equal(capturedPayload.questionNumber, 2);
      assert.equal(capturedPayload.rubricCriteria.length, 2);
      assert.equal(response.id, 102);
    } finally {
      apiClient.post = originalPost;
    }
  });

  test('4. updateDescriptiveQuestion puts updated payload to question endpoint', async () => {
    let capturedUrl = '';
    let capturedPayload = null;

    const originalPut = apiClient.put;
    apiClient.put = async (url, payload) => {
      capturedUrl = url;
      capturedPayload = payload;
      return {
        data: {
          id: 102,
          examId: 25,
          ...payload
        }
      };
    };

    const updatedData = {
      questionNumber: 2,
      questionText: 'Updated LR(0) question prompt.',
      maxMarks: 15.0,
      modelAnswer: 'Updated model answer...',
      rubricCriteria: []
    };

    try {
      const response = await examService.updateDescriptiveQuestion(25, 102, updatedData);
      assert.equal(capturedUrl, '/api/exams/25/descriptive-questions/102');
      assert.equal(capturedPayload.questionText, 'Updated LR(0) question prompt.');
      assert.equal(response.questionText, 'Updated LR(0) question prompt.');
    } finally {
      apiClient.put = originalPut;
    }
  });

  test('5. deleteDescriptiveQuestion calls DELETE on question endpoint', async () => {
    let capturedUrl = '';

    const originalDelete = apiClient.delete;
    apiClient.delete = async (url) => {
      capturedUrl = url;
      return { data: null };
    };

    try {
      await examService.deleteDescriptiveQuestion(25, 102);
      assert.equal(capturedUrl, '/api/exams/25/descriptive-questions/102');
    } finally {
      apiClient.delete = originalDelete;
    }
  });

});
