import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { aiService } from '../aiService.js';
import apiClient from '../api.js';

describe('aiService - API Gateway integration', () => {
  it('1. Successfully generates questions with mocked 200 OK response', async () => {
    const mockBackendResponse = {
      subject: 'Data Structures',
      topic: 'Trees',
      difficulty: 'MEDIUM',
      totalQuestions: 2,
      marksPerQuestion: 2,
      questions: [
        {
          questionNumber: 1,
          questionText: 'What is the maximum nodes at level L?',
          options: { A: '2^L', B: '2^(L-1)', C: '2^(L+1)', D: 'L^2' },
          optionA: '2^L',
          optionB: '2^(L-1)',
          optionC: '2^(L+1)',
          optionD: 'L^2',
          correctOption: 'A',
          explanation: 'Standard formula for binary trees.',
          difficulty: 'MEDIUM',
          subtopic: 'Binary Trees',
          marks: 2
        },
        {
          questionNumber: 2,
          questionText: 'What is balance factor in AVL tree?',
          options: { A: 'HL - HR', B: 'HL + HR', C: 'HL * HR', D: 'HR / HL' },
          optionA: 'HL - HR',
          optionB: 'HL + HR',
          optionC: 'HL * HR',
          optionD: 'HR / HL',
          correctOption: 'A',
          explanation: 'Height of left minus right.',
          difficulty: 'MEDIUM',
          subtopic: 'AVL Trees',
          marks: 2
        }
      ]
    };

    // Mock apiClient.post
    const originalPost = apiClient.post;
    apiClient.post = async (url, payload, config) => {
      assert.equal(url, '/api/ai/questions/generate');
      assert.equal(payload.subject, 'Data Structures');
      assert.equal(payload.topic, 'Trees');
      assert.equal(payload.numberOfQuestions, 2);
      assert.equal(payload.marksPerQuestion, 2);
      assert.equal(config.timeout, 60000);
      return { data: mockBackendResponse };
    };

    try {
      const result = await aiService.generateQuestions({
        subject: 'Data Structures',
        topic: 'Trees',
        subtopics: ['Binary Trees', 'AVL Trees'],
        difficulty: 'MEDIUM',
        numberOfQuestions: 2,
        marksPerQuestion: 2,
        language: 'English'
      });

      assert.ok(result);
      assert.equal(result.totalQuestions, 2);
      assert.equal(result.questions.length, 2);
      assert.equal(result.questions[0].correctOption, 'A');
      assert.equal(result.questions[0].options.A, '2^L');
    } finally {
      apiClient.post = originalPost;
    }
  });

  it('2. Maps 400 Bad Request to user-friendly invalid input error', async () => {
    const originalPost = apiClient.post;
    apiClient.post = async () => {
      const err = new Error('Subject must not be blank');
      err.response = { status: 400, data: { message: 'Subject must not be blank' } };
      err.serverMessage = 'Subject must not be blank';
      throw err;
    };

    try {
      await assert.rejects(
        async () => {
          await aiService.generateQuestions({ subject: '', topic: 'Trees', numberOfQuestions: 5, marksPerQuestion: 2 });
        },
        (err) => {
          assert.equal(err.status, 400);
          assert.match(err.userFriendlyMessage, /Invalid request.*Subject must not be blank/);
          return true;
        }
      );
    } finally {
      apiClient.post = originalPost;
    }
  });

  it('3. Maps 401 Unauthorized to session expired error', async () => {
    const originalPost = apiClient.post;
    apiClient.post = async () => {
      const err = new Error('Unauthorized');
      err.response = { status: 401, data: { message: 'Full authentication is required to access this resource' } };
      throw err;
    };

    try {
      await assert.rejects(
        async () => {
          await aiService.generateQuestions({ subject: 'Algorithms', topic: 'Sorting', numberOfQuestions: 2, marksPerQuestion: 1 });
        },
        (err) => {
          assert.equal(err.status, 401);
          assert.match(err.userFriendlyMessage, /Authentication session expired or missing/);
          return true;
        }
      );
    } finally {
      apiClient.post = originalPost;
    }
  });

  it('4. Maps 403 Forbidden to insufficient permissions error', async () => {
    const originalPost = apiClient.post;
    apiClient.post = async () => {
      const err = new Error('Forbidden');
      err.response = { status: 403, data: { message: 'Access Denied' } };
      throw err;
    };

    try {
      await assert.rejects(
        async () => {
          await aiService.generateQuestions({ subject: 'Algorithms', topic: 'Sorting', numberOfQuestions: 2, marksPerQuestion: 1 });
        },
        (err) => {
          assert.equal(err.status, 403);
          assert.match(err.userFriendlyMessage, /Access denied: Only faculty and administrators/);
          return true;
        }
      );
    } finally {
      apiClient.post = originalPost;
    }
  });

  it('5. Maps 503 Service Unavailable to provider-not-configured error', async () => {
    const originalPost = apiClient.post;
    apiClient.post = async () => {
      const err = new Error('Service Unavailable');
      err.response = {
        status: 503,
        data: { message: 'No AI provider is configured. Please configure an AI provider in the server environment.' }
      };
      err.serverMessage = 'No AI provider is configured. Please configure an AI provider in the server environment.';
      throw err;
    };

    try {
      await assert.rejects(
        async () => {
          await aiService.generateQuestions({ subject: 'Math', topic: 'Calculus', numberOfQuestions: 3, marksPerQuestion: 2 });
        },
        (err) => {
          assert.equal(err.status, 503);
          assert.equal(err.isProviderUnconfigured, true);
          assert.match(err.userFriendlyMessage, /AI Provider Not Configured.*No AI provider is configured/);
          return true;
        }
      );
    } finally {
      apiClient.post = originalPost;
    }
  });

  it('6. Maps 502 Bad Gateway to provider generation error', async () => {
    const originalPost = apiClient.post;
    apiClient.post = async () => {
      const err = new Error('Bad Gateway');
      err.response = {
        status: 502,
        data: { message: 'AI model response validation failed: Question 1 has duplicate option texts.' }
      };
      err.serverMessage = 'AI model response validation failed: Question 1 has duplicate option texts.';
      throw err;
    };

    try {
      await assert.rejects(
        async () => {
          await aiService.generateQuestions({ subject: 'Math', topic: 'Calculus', numberOfQuestions: 3, marksPerQuestion: 2 });
        },
        (err) => {
          assert.equal(err.status, 502);
          assert.match(err.userFriendlyMessage, /AI Provider Error.*duplicate option texts/);
          return true;
        }
      );
    } finally {
      apiClient.post = originalPost;
    }
  });

  it('7. Maps 504 Gateway Timeout or ECONNABORTED to timeout error', async () => {
    const originalPost = apiClient.post;
    apiClient.post = async () => {
      const err = new Error('timeout of 60000ms exceeded');
      err.code = 'ECONNABORTED';
      throw err;
    };

    try {
      await assert.rejects(
        async () => {
          await aiService.generateQuestions({ subject: 'Physics', topic: 'Quantum', numberOfQuestions: 10, marksPerQuestion: 2 });
        },
        (err) => {
          assert.match(err.userFriendlyMessage, /AI Provider Timeout.*60 seconds/);
          return true;
        }
      );
    } finally {
      apiClient.post = originalPost;
    }
  });

  it('8. Maps network disconnection to clear network error', async () => {
    const originalPost = apiClient.post;
    apiClient.post = async () => {
      const err = new Error('Network Error');
      err.response = undefined;
      throw err;
    };

    try {
      await assert.rejects(
        async () => {
          await aiService.generateQuestions({ subject: 'Physics', topic: 'Quantum', numberOfQuestions: 1, marksPerQuestion: 1 });
        },
        (err) => {
          assert.match(err.userFriendlyMessage, /Network Error.*Unable to reach the AI Service through API Gateway/);
          return true;
        }
      );
    } finally {
      apiClient.post = originalPost;
    }
  });
});
