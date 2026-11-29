import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { submissionService } from '../submissionService.js';
import { evaluationService } from '../evaluationService.js';
import apiClient from '../api.js';

describe('Phase 3D/3E - Descriptive Evaluation & Ingestion Frontend Tests', () => {

  test('1. uploadAnswerSheet submits multipart FormData with examId, studentId, and optional submissionId', async () => {
    let capturedUrl = '';
    let capturedData = null;
    let capturedConfig = null;

    const originalPost = apiClient.post;
    apiClient.post = async (url, data, config) => {
      capturedUrl = url;
      capturedData = data;
      capturedConfig = config;
      return {
        data: {
          id: 55,
          examId: 10,
          studentId: 'STU-100',
          originalFilename: 'booklet.pdf',
          pageCount: 3,
          pages: [
            { id: 1, pageNumber: 1, imageUrl: '/page/1' },
            { id: 2, pageNumber: 2, imageUrl: '/page/2' },
            { id: 3, pageNumber: 3, imageUrl: '/page/3' }
          ]
        }
      };
    };

    try {
      const mockFile = new Blob(['sample pdf content'], { type: 'application/pdf' });
      mockFile.name = 'booklet.pdf';

      const result = await submissionService.uploadAnswerSheet(10, 'STU-100', mockFile, 301);
      assert.equal(capturedUrl, '/api/submissions/descriptive/upload');
      assert.ok(capturedData instanceof FormData, 'Data must be FormData');
      assert.equal(capturedData.get('examId'), '10');
      assert.equal(capturedData.get('studentId'), 'STU-100');
      assert.equal(capturedData.get('submissionId'), '301');
      assert.ok(capturedConfig.headers['Content-Type'].includes('multipart/form-data'));
      assert.equal(result.id, 55);
      assert.equal(result.pageCount, 3);
    } finally {
      apiClient.post = originalPost;
    }
  });

  test('2. getAnswerSheetDocument queries student booklet metadata', async () => {
    let capturedUrl = '';

    const originalGet = apiClient.get;
    apiClient.get = async (url) => {
      capturedUrl = url;
      return {
        data: {
          id: 55,
          examId: 10,
          studentId: 'STU-100',
          originalFilename: 'booklet.pdf',
          pageCount: 3
        }
      };
    };

    try {
      const result = await submissionService.getAnswerSheetDocument(10, 'STU-100');
      assert.equal(capturedUrl, '/api/submissions/descriptive/exam/10/student/STU-100');
      assert.equal(result.id, 55);
    } finally {
      apiClient.get = originalGet;
    }
  });

  test('3. getPageImageUrl constructs valid rasterized page image URL', () => {
    const url = submissionService.getPageImageUrl(55, 2);
    assert.equal(url, '/api/submissions/descriptive/55/pages/2/image');
  });

  test('4. triggerDescriptiveEvaluation posts payload to evaluation service', async () => {
    let capturedUrl = '';
    let capturedData = null;

    const originalPost = apiClient.post;
    apiClient.post = async (url, data) => {
      capturedUrl = url;
      capturedData = data;
      return {
        data: {
          id: 88,
          examId: 10,
          studentId: 'STU-100',
          evaluationStatus: 'DRAFT_AI',
          totalScore: 18.0,
          maxTotalMarks: 20.0
        }
      };
    };

    try {
      const result = await evaluationService.triggerDescriptiveEvaluation(10, 'STU-100');
      assert.equal(capturedUrl, '/api/evaluations/descriptive/evaluate');
      assert.deepEqual(capturedData, { examId: 10, studentId: 'STU-100' });
      assert.equal(result.id, 88);
      assert.equal(result.evaluationStatus, 'DRAFT_AI');
    } finally {
      apiClient.post = originalPost;
    }
  });

  test('5. getDescriptiveEvaluation respects studentView parameter', async () => {
    let capturedUrl = '';

    const originalGet = apiClient.get;
    apiClient.get = async (url) => {
      capturedUrl = url;
      return {
        data: {
          id: 88,
          publishedToStudent: false,
          totalScore: null
        }
      };
    };

    try {
      await evaluationService.getDescriptiveEvaluation(10, 'STU-100', true);
      assert.equal(capturedUrl, '/api/evaluations/descriptive/exam/10/student/STU-100?studentView=true');

      await evaluationService.getDescriptiveEvaluation(10, 'STU-100', false);
      assert.equal(capturedUrl, '/api/evaluations/descriptive/exam/10/student/STU-100?studentView=false');
    } finally {
      apiClient.get = originalGet;
    }
  });

  test('6. reviewDescriptiveEvaluation submits overrides and keeps evaluation in review state', async () => {
    let capturedUrl = '';
    let capturedData = null;

    const originalPut = apiClient.put;
    apiClient.put = async (url, data) => {
      capturedUrl = url;
      capturedData = data;
      return {
        data: {
          id: 88,
          evaluationStatus: 'FACULTY_REVIEWED',
          publishedToStudent: false,
          totalScore: 19.5
        }
      };
    };

    try {
      const payload = {
        overallFeedback: 'Thorough answers',
        approve: false,
        questionOverrides: [
          { questionNumber: 1, facultyOverrideMarks: 9.5 }
        ]
      };

      const result = await evaluationService.reviewDescriptiveEvaluation(88, payload);
      assert.equal(capturedUrl, '/api/evaluations/descriptive/88/review');
      assert.equal(capturedData.approve, false);
      assert.equal(result.evaluationStatus, 'FACULTY_REVIEWED');
      assert.equal(result.publishedToStudent, false);
    } finally {
      apiClient.put = originalPut;
    }
  });

  test('7. approveDescriptiveEvaluation posts to explicit approve endpoint', async () => {
    let capturedUrl = '';

    const originalPost = apiClient.post;
    apiClient.post = async (url) => {
      capturedUrl = url;
      return {
        data: {
          id: 88,
          evaluationStatus: 'APPROVED',
          publishedToStudent: true
        }
      };
    };

    try {
      const result = await evaluationService.approveDescriptiveEvaluation(88);
      assert.equal(capturedUrl, '/api/evaluations/descriptive/88/approve');
      assert.equal(result.evaluationStatus, 'APPROVED');
      assert.equal(result.publishedToStudent, true);
    } finally {
      apiClient.post = originalPost;
    }
  });

  test('8. getHybridEvaluation passes studentView to redact provisional scores', async () => {
    let capturedUrl = '';

    const originalGet = apiClient.get;
    apiClient.get = async (url) => {
      capturedUrl = url;
      return {
        data: {
          examId: 10,
          studentId: 'STU-100',
          mcqComplete: true,
          descriptiveApproved: false,
          finalResultAvailable: false,
          combinedScore: null
        }
      };
    };

    try {
      const result = await evaluationService.getHybridEvaluation(10, 'STU-100', true);
      assert.equal(capturedUrl, '/api/evaluations/hybrid/10/STU-100?studentView=true');
      assert.equal(result.finalResultAvailable, false);
      assert.equal(result.combinedScore, null);
    } finally {
      apiClient.get = originalGet;
    }
  });
});
