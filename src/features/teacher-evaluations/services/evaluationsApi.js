import api from '../../../utils/api';

export const evaluationsApi = {
  /**
   * Upload a classroom audio recording and optional lesson plan for AI evaluation.
   * @param {FormData} formData
   */
  uploadEvaluation: async (formData) => {
    const response = await api.post('/teacher-evaluations/upload', formData);
    return response.data;
  },

  /**
   * Fetch full AI evaluation report by ID.
   * @param {string} evaluationId
   */
  getEvaluationById: async (evaluationId) => {
    const response = await api.get(`/teacher-evaluations/${evaluationId}`);
    return response.data;
  },

  /**
   * List teacher evaluations with optional filters.
   * @param {Object} params - { campus_id, teacher_id, class_id, status, skip, limit }
   */
  listEvaluations: async (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
    );
    const response = await api.get('/teacher-evaluations', { params: cleanParams });
    return response.data;
  },

  /**
   * Delete an evaluation (Admin only).
   * @param {string} evaluationId
   */
  deleteEvaluation: async (evaluationId) => {
    await api.delete(`/teacher-evaluations/${evaluationId}`);
  },
};

