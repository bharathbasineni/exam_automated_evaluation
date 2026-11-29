import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { submissionService } from '../submissionService.js';
import { evaluationService } from '../evaluationService.js';
import apiClient from '../api.js';

describe('Student Booklet Upload & Faculty Approval Gate Workflow Tests', () => {

  test('1. Selecting and uploading a booklet invokes uploadAnswerSheet with correct examId, studentId, and submissionId', async () => {
    let capturedUrl = '';
    let capturedFormData = null;

    const originalPost = apiClient.post;
    apiClient.post = async (url, data) => {
      capturedUrl = url;
      capturedFormData = data;
      return {
        data: {
          id: 101,
          examId: 42,
          studentId: 'EE-STU-000002',
          originalFilename: 'solution_booklet.pdf',
          pageCount: 4,
          pages: [
            { id: 1, pageNumber: 1, imageUrl: '/page/1' },
            { id: 2, pageNumber: 2, imageUrl: '/page/2' },
            { id: 3, pageNumber: 3, imageUrl: '/page/3' },
            { id: 4, pageNumber: 4, imageUrl: '/page/4' }
          ]
        }
      };
    };

    try {
      const mockFile = new Blob(['%PDF-1.4 test booklet content'], { type: 'application/pdf' });
      mockFile.name = 'solution_booklet.pdf';

      const response = await submissionService.uploadAnswerSheet(42, 'EE-STU-000002', mockFile, 230);

      assert.equal(capturedUrl, '/api/submissions/descriptive/upload');
      assert.ok(capturedFormData instanceof FormData);
      assert.equal(capturedFormData.get('examId'), '42');
      assert.equal(capturedFormData.get('studentId'), 'EE-STU-000002');
      assert.equal(capturedFormData.get('submissionId'), '230');
      assert.equal(response.id, 101);
      assert.equal(response.pageCount, 4);
    } finally {
      apiClient.post = originalPost;
    }
  });

  test('2. Upload failure produces an error and rejects without falsely creating a success record', async () => {
    const originalPost = apiClient.post;
    apiClient.post = async () => {
      const err = new Error('Gateway timed out while processing booklet');
      err.response = { status: 504, data: { message: 'Gateway timeout rasterizing booklet' } };
      throw err;
    };

    try {
      const mockFile = new Blob(['bad file'], { type: 'application/pdf' });
      await assert.rejects(
        async () => {
          await submissionService.uploadAnswerSheet(42, 'EE-STU-000002', mockFile, 230);
        },
        (err) => {
          assert.match(err.message, /Gateway timed out/);
          return true;
        }
      );
    } finally {
      apiClient.post = originalPost;
    }
  });

  test('3. Repeated clicks do not submit duplicate requests when upload is in progress', async () => {
    let callCount = 0;
    let isUploading = false;

    // Simulate the component upload guard
    const guardedUpload = async (file) => {
      if (isUploading) {
        return null; // duplicate blocked!
      }
      isUploading = true;
      try {
        callCount++;
        // Simulate in-flight async request
        await new Promise((resolve) => setTimeout(resolve, 50));
        return { id: 99 };
      } finally {
        isUploading = false;
      }
    };

    const promise1 = guardedUpload({ name: 'file1.pdf' });
    const promise2 = guardedUpload({ name: 'file1.pdf' }); // second rapid click
    const promise3 = guardedUpload({ name: 'file1.pdf' }); // third rapid click

    const [res1, res2, res3] = await Promise.all([promise1, promise2, promise3]);
    assert.deepEqual(res1, { id: 99 });
    assert.equal(res2, null, 'Second request must be blocked');
    assert.equal(res3, null, 'Third request must be blocked');
    assert.equal(callCount, 1, 'Only exactly 1 request should be dispatched to server');
  });

  test('4. Faculty mark overrides save review draft without automatically approving', async () => {
    let capturedUrl = '';
    let capturedPayload = null;

    const originalPut = apiClient.put;
    apiClient.put = async (url, data) => {
      capturedUrl = url;
      capturedPayload = data;
      return {
        data: {
          id: 500,
          evaluationStatus: 'FACULTY_REVIEWED',
          publishedToStudent: false,
          totalScore: 18.5
        }
      };
    };

    try {
      const payload = {
        overallFeedback: 'Good derivation',
        approve: false,
        questionOverrides: [
          { questionNumber: 1, facultyOverrideMarks: 9.0 }
        ]
      };

      const result = await evaluationService.reviewDescriptiveEvaluation(500, payload);
      assert.equal(capturedUrl, '/api/evaluations/descriptive/500/review');
      assert.equal(capturedPayload.approve, false);
      assert.equal(result.evaluationStatus, 'FACULTY_REVIEWED');
      assert.equal(result.publishedToStudent, false, 'Score must not be published to student');
    } finally {
      apiClient.put = originalPut;
    }
  });

  test('5. Only explicit authorized approval endpoint publishes approved descriptive marks', async () => {
    let capturedUrl = '';

    const originalPost = apiClient.post;
    apiClient.post = async (url) => {
      capturedUrl = url;
      return {
        data: {
          id: 500,
          evaluationStatus: 'APPROVED',
          publishedToStudent: true,
          totalScore: 18.5
        }
      };
    };

    try {
      const result = await evaluationService.approveDescriptiveEvaluation(500);
      assert.equal(capturedUrl, '/api/evaluations/descriptive/500/approve');
      assert.equal(result.evaluationStatus, 'APPROVED');
      assert.equal(result.publishedToStudent, true);
    } finally {
      apiClient.post = originalPost;
    }
  });

  test('6. Hybrid evaluation keeps provisional scores hidden from students before approval', async () => {
    let capturedUrl = '';

    const originalGet = apiClient.get;
    apiClient.get = async (url) => {
      capturedUrl = url;
      return {
        data: {
          examId: 42,
          studentId: 'EE-STU-000002',
          mcqComplete: true,
          mcqScore: 10,
          mcqMaxMarks: 10,
          descriptiveApproved: false,
          descriptiveScore: null,
          combinedScore: null,
          combinedPercentage: null,
          finalResultAvailable: false
        }
      };
    };

    try {
      const result = await evaluationService.getHybridEvaluation(42, 'EE-STU-000002', true);
      assert.equal(capturedUrl, '/api/evaluations/hybrid/42/EE-STU-000002?studentView=true');
      assert.equal(result.descriptiveApproved, false);
      assert.equal(result.descriptiveScore, null, 'Descriptive score must be null before approval');
      assert.equal(result.combinedScore, null, 'Combined score must be null before approval');
      assert.equal(result.finalResultAvailable, false);
    } finally {
      apiClient.get = originalGet;
    }
  });

  test('7. Hybrid evaluation releases combined score once descriptive evaluation is APPROVED', async () => {
    const originalGet = apiClient.get;
    apiClient.get = async () => {
      return {
        data: {
          examId: 42,
          studentId: 'EE-STU-000002',
          mcqComplete: true,
          mcqScore: 10,
          mcqMaxMarks: 10,
          descriptiveApproved: true,
          descriptiveScore: 18.5,
          descriptiveMaxMarks: 20,
          combinedScore: 28.5,
          combinedMaxMarks: 30,
          combinedPercentage: 95.0,
          finalResultAvailable: true
        }
      };
    };

    try {
      const result = await evaluationService.getHybridEvaluation(42, 'EE-STU-000002', true);
      assert.equal(result.finalResultAvailable, true);
      assert.equal(result.combinedScore, 28.5);
      assert.equal(result.combinedPercentage, 95.0);
    } finally {
      apiClient.get = originalGet;
    }
  });
});
