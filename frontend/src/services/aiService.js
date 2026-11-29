import apiClient from './api.js';

/**
 * ==============================================================================
 * AI Service Client
 * ==============================================================================
 * Connects to the Spring Boot AI Service via API Gateway (:8080):
 * - POST /api/ai/questions/generate
 *
 * Automatically includes the active JWT token via apiClient request interceptor.
 * Never hardcodes credentials or API keys.
 * Never returns mock or fabricated questions on failure.
 * ==============================================================================
 */
export const aiService = {
  /**
   * Request MCQ generation from the backend AI service.
   *
   * @param {Object} params
   * @param {string} params.subject - Academic subject (required)
   * @param {string} params.topic - Core topic (required)
   * @param {string[]} [params.subtopics] - Optional specific subtopics
   * @param {string} [params.referenceMaterial] - Optional untrusted source text
   * @param {'EASY'|'MEDIUM'|'HARD'} params.difficulty - Difficulty level
   * @param {number} params.numberOfQuestions - 1 to 20
   * @param {number} params.marksPerQuestion - Positive marks
   * @param {string} [params.language] - Output language, defaults to English
   * @param {AbortSignal} [signal] - Optional abort signal for cancellation
   * @returns {Promise<Object>} McqGenerationResponse from backend
   */
  generateQuestions: async (params, signal) => {
    try {
      const payload = {
        subject: params.subject?.trim(),
        topic: params.topic?.trim(),
        subtopics: Array.isArray(params.subtopics)
          ? params.subtopics.map((s) => s.trim()).filter(Boolean)
          : [],
        referenceMaterial: params.referenceMaterial?.trim() || '',
        difficulty: params.difficulty || 'MEDIUM',
        numberOfQuestions: Number(params.numberOfQuestions),
        marksPerQuestion: Number(params.marksPerQuestion),
        language: params.language?.trim() || 'English'
      };

      // Generation requests may take 10-30 seconds depending on LLM latency
      const response = await apiClient.post('/api/ai/questions/generate', payload, {
        timeout: 60000,
        signal
      });

      return response.data;
    } catch (error) {
      if (error.name === 'CanceledError' || error.code === 'ERR_CANCELED') {
        const cancelErr = new Error('Generation request was cancelled by the user.');
        cancelErr.isCanceled = true;
        throw cancelErr;
      }

      const status = error.response?.status;
      const serverMessage =
        error.serverMessage ||
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message;

      const formattedError = new Error(serverMessage || 'Failed to generate questions');
      formattedError.status = status;
      formattedError.serverMessage = serverMessage;

      if (status === 400) {
        formattedError.userFriendlyMessage = `Invalid request: ${serverMessage || 'Please review your input values.'}`;
      } else if (status === 401) {
        formattedError.userFriendlyMessage = 'Authentication session expired or missing. Please log in again.';
      } else if (status === 403) {
        formattedError.userFriendlyMessage = 'Access denied: Only faculty and administrators are permitted to generate questions.';
      } else if (status === 502) {
        formattedError.userFriendlyMessage = `AI Provider Error: ${serverMessage || 'The AI provider returned an invalid or malformed response.'}`;
      } else if (status === 503) {
        formattedError.isProviderUnconfigured = true;
        formattedError.userFriendlyMessage = `AI Provider Not Configured: ${serverMessage || 'No AI provider is configured on the backend. Please configure AI_PROVIDER_CLOUD_TYPE and AI_PROVIDER_CLOUD_API_KEY in the server environment.'}`;
      } else if (status === 504 || error.code === 'ECONNABORTED') {
        formattedError.userFriendlyMessage = 'AI Provider Timeout: The request took longer than 60 seconds to complete. Please try generating fewer questions.';
      } else if (!error.response) {
        formattedError.userFriendlyMessage = 'Network Error: Unable to reach the AI Service through API Gateway. Please verify backend services are running.';
      } else {
        formattedError.userFriendlyMessage = serverMessage || 'An unexpected error occurred while generating questions.';
      }

      throw formattedError;
    }
  }
};
