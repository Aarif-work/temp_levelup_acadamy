import api from '../../../utils/api';

/**
 * Engagement API Service
 * All parent engagement HTTP endpoints.
 */
export const engagementService = {
  /**
   * Fetches parent engagement summary for camps
   * @param {Object} params
   * @returns {Promise<Array>}
   */
  getParentEngagementSummary: async (params) => {
    const response = await api.get('/camps/parent-engagement-summary', { params, skipGlobalErrorLogging: true });
    return response.data;
  },
};
