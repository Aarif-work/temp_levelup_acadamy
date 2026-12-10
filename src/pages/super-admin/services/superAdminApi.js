import api from '../../../utils/api';

/**
 * Super Admin / User API Service
 */
export const superAdminService = {
  // ============================================
  // READ / FETCH METHODS
  // ============================================

  /**
   * Fetches all admin users based on filters
   * @param {Object} filterParams
   * @returns {Promise<Array>}
   */
  getAdminUsers: async (filterParams = {}) => {
    const params = {};
    if (filterParams.role) {
      params.role = filterParams.role;
    }
    const response = await api.get('/admin-users', { params, skipGlobalErrorLogging: true }).catch(() => ({ data: [] }));
    return response.data || [];
  },

  // ============================================
  // WRITE / CREATE / UPDATE / DELETE METHODS
  // ============================================

  /**
   * Registers a new user account
   * @param {Object} payload
   * @returns {Promise<Object>}
   */
  registerUser: async (payload) => {
    const response = await api.post('/admin-users', payload);
    return response.data;
  },

  /**
   * Updates an existing user account
   * @param {string} userId
   * @param {Object} payload
   * @returns {Promise<Object>}
   */
  updateUser: async (userId, payload) => {
    const response = await api.put(`/admin-users/${userId}`, payload);
    return response.data;
  },

  /**
   * Deletes a user account
   * @param {string} userId
   * @returns {Promise<Object>}
   */
  deleteUser: async (userId) => {
    const response = await api.delete(`/admin-users/${userId}`);
    return response.data;
  }
};
