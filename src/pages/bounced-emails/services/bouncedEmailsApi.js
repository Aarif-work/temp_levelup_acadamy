import api from '../../../utils/api';

/**
 * Bounced Emails API Service
 * All bounced emails and email logs HTTP endpoints.
 */
export const bouncedEmailsService = {
  /**
   * Fetches bounced emails
   * @param {Object} params
   * @returns {Promise<Object>}
   */
  getBouncedEmails: async (params) => {
    const response = await api.get('/admin/reports/bounced-emails', { params });
    return response;
  },

  /**
   * Updates status of access log email
   * @param {string} logId
   * @param {string} emailStatus
   * @returns {Promise<Object>}
   */
  updateEmailStatus: async (logId, emailStatus) => {
    const response = await api.patch(`/admin/reports/access-logs/${logId}/status`, {
      email_status: emailStatus,
    });
    return response.data;
  },
};
