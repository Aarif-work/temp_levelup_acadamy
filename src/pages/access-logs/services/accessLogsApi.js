import api from '../../../utils/api';

/**
 * Access Logs API Service
 * All access logs HTTP endpoints.
 */
export const accessLogsService = {
  /**
   * Fetches daily reports access logs
   * @param {Object} params
   * @returns {Promise<Array>}
   */
  getDailyAccessLogs: async (params) => {
    const response = await api.get('/admin/reports/access-logs', { params: { ...params, report_type: 'daily' } });
    return response.data;
  },

  /**
   * Fetches weekly reports access logs
   * @param {Object} params
   * @returns {Promise<Array>}
   */
  getWeeklyAccessLogs: async (params) => {
    const response = await api.get('/admin/reports/access-logs', { params: { ...params, report_type: 'weekly' } });
    return response.data;
  },
};
