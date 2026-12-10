import api from '../../../utils/api';

// In-flight request deduplication map to prevent redundant concurrent network calls
const inFlightRequests = new Map();

function dedupeRequest(key, fetcher) {
  if (inFlightRequests.has(key)) {
    return inFlightRequests.get(key);
  }
  const promise = fetcher().finally(() => {
    inFlightRequests.delete(key);
  });
  inFlightRequests.set(key, promise);
  return promise;
}

/**
 * Teacher API Service
 */
export const teacherService = {
  // ============================================
  // READ / FETCH METHODS
  // ============================================

  /**
   * Fetches teachers (admin-users with teacher role) based on filters
   * USED BY TEACHERS SCREEN (PRIMARY CALL)
   * @param {Object} filterParams
   * @returns {Promise<Array>}
   */
  getTeachers: async (filterParams = {}) => {
    const params = new URLSearchParams();
    if (filterParams.role && filterParams.role !== 'all') {
      params.append('role', filterParams.role);
    }
    if (filterParams.campus_ids) {
      params.append('campus_ids', filterParams.campus_ids);
    }
    if (filterParams.page) {
      params.append('page', filterParams.page);
    }
    if (filterParams.limit) {
      params.append('limit', filterParams.limit);
    }
    if (filterParams.skip) {
      params.append('skip', filterParams.skip);
    }
    if (filterParams.search) {
      params.append('search', filterParams.search);
    }
    const queryStr = params.toString() ? `?${params.toString()}` : '';
    return dedupeRequest(`teachers:${queryStr}`, async () => {
      const response = await api.get(`/admin-users${queryStr}`);
      return response.data;
    });
  },

  /**
   * Unified endpoint: Fetches teachers, campuses, camps, and belt classes in 1 single call
   * @param {Object} filterParams
   * @returns {Promise<Object>}
   */
  getTeachersOverview: async (filterParams = {}) => {
    const params = new URLSearchParams();
    if (filterParams.campus_ids) {
      params.append('campus_ids', filterParams.campus_ids);
    }
    if (filterParams.campus_id) {
      params.append('campus_id', filterParams.campus_id);
    }
    const queryStr = params.toString() ? `?${params.toString()}` : '';
    const response = await api.get(`/teacher/overview${queryStr}`);
    return response.data;
  },

  /**
   * Fetches admin users by role and assignment status
   * @param {Object} filterParams
   * @returns {Promise<Array>}
   */
  getRoleAssignmentStatus: async (filterParams = {}) => {
    const params = new URLSearchParams();
    if (filterParams.role) {
      params.append('role', filterParams.role);
    }
    if (filterParams.camp_id) {
      params.append('camp_id', filterParams.camp_id);
    }
    if (filterParams.assignment_status) {
      params.append('assignment_status', filterParams.assignment_status);
    }
    if (filterParams.campus_id) {
      params.append('campus_id', filterParams.campus_id);
    }
    if (filterParams.campus_ids) {
      params.append('campus_ids', filterParams.campus_ids);
    }
    const queryStr = params.toString() ? `?${params.toString()}` : '';
    const response = await api.get(`/admin-users/role-assignment-status${queryStr}`);
    return response.data;
  },

  // ============================================
  // WRITE / CREATE / UPDATE / DELETE METHODS
  // ============================================

  /**
   * Creates a new teacher/admin user record
   * @param {Object} payload
   * @returns {Promise<Object>}
   */
  createTeacher: async (payload) => {
    const response = await api.post('/admin-users', payload);
    return response.data;
  },

  /**
   * Updates an existing teacher/admin user record
   * @param {string} teacherId
   * @param {Object} payload
   * @returns {Promise<Object>}
   */
  updateTeacher: async (teacherId, payload) => {
    const response = await api.put(`/admin-users/${teacherId}`, payload);
    return response.data;
  },

  /**
   * Fetches unified schedule assignments across Camps, Belts, and Partnerships
   * @param {Object} filterParams
   * @returns {Promise<Object>}
   */
  getScheduleAssignments: async (filterParams = {}) => {
    const params = new URLSearchParams();
    if (filterParams.campus_ids) {
      params.append('campus_ids', filterParams.campus_ids);
    }
    if (filterParams.campus_id) {
      params.append('campus_id', filterParams.campus_id);
    }
    if (filterParams.program_type) {
      params.append('program_type', filterParams.program_type);
    }
    if (filterParams.role) {
      params.append('role', filterParams.role);
    }
    if (filterParams.status) {
      params.append('status', filterParams.status);
    }
    if (filterParams.active_only !== undefined) {
      params.append('active_only', filterParams.active_only);
    }
    if (filterParams.start_date) {
      params.append('start_date', filterParams.start_date);
    }
    if (filterParams.end_date) {
      params.append('end_date', filterParams.end_date);
    }
    if (filterParams.week_start) {
      params.append('week_start', filterParams.week_start);
    }
    if (filterParams.week_end) {
      params.append('week_end', filterParams.week_end);
    }
    const queryStr = params.toString() ? `?${params.toString()}` : '';
    const response = await api.get(`/teacher/schedule-assignments${queryStr}`);
    return response.data;
  },

  /**
   * Assigns or updates teacher assignment for a class and triggers notification email
   * @param {Object} payload
   * @returns {Promise<Object>}
   */
  assignSchedule: async (payload) => {
    const response = await api.post('/teacher/assign-schedule', payload);
    return response.data;
  },

  /**
   * Deletes a teacher/admin user record
   * @param {string} teacherId
   * @returns {Promise<Object>}
   */
  deleteTeacher: async (teacherId) => {
    const response = await api.delete(`/admin-users/${teacherId}`);
    return response.data;
  },

  /**
   * Fetches persisted schedule grid settings (custom slots, hidden days, extra days, include_sunday)
   * @param {Object} filterParams
   * @returns {Promise<Object>}
   */
  getScheduleSettings: async (filterParams = {}) => {
    const params = new URLSearchParams();
    if (filterParams.campus_id && filterParams.campus_id !== 'all') {
      params.append('campus_id', filterParams.campus_id);
    }
    const queryStr = params.toString() ? `?${params.toString()}` : '';
    return dedupeRequest(`schedule-settings:${queryStr}`, async () => {
      const response = await api.get(`/teacher/schedule-settings${queryStr}`);
      return response.data;
    });
  },

  /**
   * Persists schedule grid settings to the backend
   * @param {Object} payload
   * @returns {Promise<Object>}
   */
  saveScheduleSettings: async (payload) => {
    const response = await api.post('/teacher/schedule-settings', payload);
    return response.data;
  },

  /**
   * Resets schedule grid settings back to defaults
   * @param {Object} filterParams
   * @returns {Promise<Object>}
   */
  resetScheduleSettings: async (filterParams = {}) => {
    const params = new URLSearchParams();
    if (filterParams.campus_id && filterParams.campus_id !== 'all') {
      params.append('campus_id', filterParams.campus_id);
    }
    const queryStr = params.toString() ? `?${params.toString()}` : '';
    const response = await api.delete(`/teacher/schedule-settings${queryStr}`);
    return response.data;
  },

  /**
   * Retrieves the live published schedule for a campus from the database
   * @param {Object} filterParams
   * @returns {Promise<Object>}
   */
  getPublishedSchedule: async (filterParams = {}) => {
    const params = new URLSearchParams();
    if (filterParams.campus_id && filterParams.campus_id !== 'all') {
      params.append('campus_id', filterParams.campus_id);
    }
    const queryStr = params.toString() ? `?${params.toString()}` : '';
    return dedupeRequest(`published-schedule:${queryStr}`, async () => {
      const response = await api.get(`/teacher/published-schedule${queryStr}`);
      return response.data;
    });
  },

  /**
   * Publishes schedule assignments to database storage so anyone accessing this campus sees it
   * @param {Object} payload
   * @returns {Promise<Object>}
   */
  publishSchedule: async (payload) => {
    const response = await api.post('/teacher/publish-schedule', payload);
    return response.data;
  },

  /**
   * Clears the published schedule for a campus
   * @param {Object} filterParams
   * @returns {Promise<Object>}
   */
  unpublishSchedule: async (filterParams = {}) => {
    const params = new URLSearchParams();
    if (filterParams.campus_id && filterParams.campus_id !== 'all') {
      params.append('campus_id', filterParams.campus_id);
    }
    const queryStr = params.toString() ? `?${params.toString()}` : '';
    const response = await api.delete(`/teacher/published-schedule${queryStr}`);
    return response.data;
  },

  /**
   * Retrieves the saved working draft schedule for a campus and week from the central database
   * @param {Object} filterParams { campus_id, week_start }
   * @returns {Promise<Object>}
   */
  getDraftSchedule: async (filterParams = {}) => {
    const params = new URLSearchParams();
    if (filterParams.campus_id && filterParams.campus_id !== 'all') {
      params.append('campus_id', filterParams.campus_id);
    }
    if (filterParams.week_start) {
      params.append('week_start', filterParams.week_start);
    }
    const queryStr = params.toString() ? `?${params.toString()}` : '';
    return dedupeRequest(`draft-schedule:${queryStr}`, async () => {
      const response = await api.get(`/teacher/draft-schedule${queryStr}`);
      return response.data;
    });
  },

  /**
   * Saves the working draft schedule for a specific week and campus to the database
   * @param {Object} payload { campus_id, week_start, schedules, removed_keys, is_cleaned }
   * @returns {Promise<Object>}
   */
  saveDraftSchedule: async (payload) => {
    const response = await api.post('/teacher/draft-schedule', payload);
    return response.data;
  },

  /**
   * Deletes the draft schedule for a specific week or all weeks
   * @param {Object} filterParams { campus_id, week_start }
   * @returns {Promise<Object>}
   */
  deleteDraftSchedule: async (filterParams = {}) => {
    const params = new URLSearchParams();
    if (filterParams.campus_id && filterParams.campus_id !== 'all') {
      params.append('campus_id', filterParams.campus_id);
    }
    if (filterParams.week_start) {
      params.append('week_start', filterParams.week_start);
    }
    const queryStr = params.toString() ? `?${params.toString()}` : '';
    const response = await api.delete(`/teacher/draft-schedule${queryStr}`);
    return response.data;
  }
};
export const teachersApi = teacherService;
