import api from '../../../utils/api';

/**
 * Feedback API Service
 * All feedback-related HTTP endpoints.
 */
export const feedbackService = {
  /**
   * Fetches feedback by campus and read status
   * @param {string} queryStr
   * @returns {Promise<Object>}
   */
  getFeedbacksByCampus: async (queryStr) => {
    const response = await api.get(`/teacher/feedbacks/by-campuses${queryStr}`);
    return response;
  },

  /**
   * Updates read status of a specific feedback item
   * @param {string} feedbackId
   * @param {boolean} isRead
   * @returns {Promise<Object>}
   */
  updateReadStatus: async (feedbackId, isRead) => {
    const response = await api.patch(`/teacher/feedbacks/${feedbackId}/read-status`, { is_read: isRead });
    return response.data;
  },

  /**
   * Fetches single report feedback for parent portal
   * @param {string} reportId
   * @param {string} parentId
   * @returns {Promise<Object>}
   */
  getReportFeedback: async (reportId, parentId) => {
    const response = await api.get(`/parent-portal/reports/${reportId}/feedback?parent_id=${parentId}`);
    return response.data;
  },
};
export const feedbackApi = feedbackService;
