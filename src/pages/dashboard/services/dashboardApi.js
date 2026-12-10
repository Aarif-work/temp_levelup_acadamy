import api from '../../../utils/api';

/**
 * Dashboard API Service
 * All dashboard-related HTTP endpoints.
 */
export const dashboardService = {
  /**
   * Fetches daily dashboard summary
   * @param {Object} params
   * @returns {Promise<Object>}
   */
  getDashboardSummary: async (params) => {
    const response = await api.get('/dashboard/summary', { params });
    return response.data;
  },

  /**
   * Fetches weekly dashboard summary
   * @param {Object} params
   * @returns {Promise<Object>}
   */
  getDashboardWeeklySummary: async (params) => {
    const response = await api.get('/dashboard/weekly-summary', { params });
    return response.data;
  },

  /**
   * Fetches combined camp dashboard summary (daily and weekly)
   * @param {Object} params
   * @returns {Promise<Object>}
   */
  getDashboardCampSummary: async (params) => {
    const [dailyRes, weeklyRes] = await Promise.allSettled([
      api.get('/dashboard/summary', { params }),
      api.get('/dashboard/weekly-summary', { params })
    ]);

    const daily = dailyRes.status === 'fulfilled' ? dailyRes.value.data : {};
    const weekly = weeklyRes.status === 'fulfilled' ? weeklyRes.value.data : {};

    const unsent_reports = [
      ...(Array.isArray(daily.unsent_reports) ? daily.unsent_reports.map(r => ({ ...r, program_category: 'daily' })) : []),
      ...(Array.isArray(weekly.unsent_reports) ? weekly.unsent_reports.map(r => ({ ...r, program_category: 'weekly' })) : []),
    ];

    const missing_reports = [
      ...(Array.isArray(daily.missing_reports) ? daily.missing_reports.map(r => ({ ...r, program_category: 'daily' })) : []),
      ...(Array.isArray(weekly.missing_reports) ? weekly.missing_reports.map(r => ({ ...r, program_category: 'weekly' })) : []),
    ];

    const bounced_emails = [
      ...(Array.isArray(daily.bounced_emails) ? daily.bounced_emails.map(r => ({ ...r, program_category: 'daily' })) : []),
      ...(Array.isArray(weekly.bounced_emails) ? weekly.bounced_emails.map(r => ({ ...r, program_category: 'weekly' })) : []),
    ];

    const students_missing_emails = [
      ...(Array.isArray(daily.students_missing_emails) ? daily.students_missing_emails.map(r => ({ ...r, program_category: 'daily' })) : []),
      ...(Array.isArray(weekly.students_missing_emails) ? weekly.students_missing_emails.map(r => ({ ...r, program_category: 'weekly' })) : []),
    ];

    const parent_access_logs = [
      ...(Array.isArray(daily.parent_access_logs) ? daily.parent_access_logs.map(r => ({ ...r, program_category: 'daily' })) : []),
      ...(Array.isArray(weekly.parent_access_logs) ? weekly.parent_access_logs.map(r => ({ ...r, program_category: 'weekly' })) : []),
    ];

    const login_logs = [
      ...(Array.isArray(daily.login_logs) ? daily.login_logs.map(r => ({ ...r, program_category: 'daily' })) : []),
      ...(Array.isArray(weekly.login_logs) ? weekly.login_logs.map(r => ({ ...r, program_category: 'weekly' })) : []),
    ];

    return {
      daily,
      weekly,
      unsent_reports,
      missing_reports,
      bounced_emails,
      students_missing_emails,
      parent_access_logs,
      login_logs,
      stats: {
        total_campuses: daily.stats?.total_campuses || weekly.stats?.total_campuses || 0,
        total_active_classes: daily.stats?.total_active_classes || 0,
        total_students: daily.stats?.total_students || 0,
        total_parents: daily.stats?.total_parents || 0,
      }
    };
  },

  /**
   * Fetches belt dashboard summary
   * @param {Object} params
   * @returns {Promise<Object>}
   */
  /**
   * Fetches belt dashboard summary
   * @param {Object} params
   * @returns {Promise<Object>}
   */
  getDashboardBeltSummary: async (params) => {
    const response = await api.get('/dashboard/belt-summary', { params });
    return response.data;
  },

  /**
   * Fetches partner dashboard summary
   * @param {Object} params
   * @returns {Promise<Object>}
   */
  getDashboardPartnerSummary: async (params) => {
    const response = await api.get('/dashboard/partner-summary', { params });
    return response.data;
  },

  /**
   * Fetches combined dashboard summary across daily, weekly, belt, and partner programs from single unified API endpoint
   * @param {Object} params
   * @returns {Promise<Object>}
   */
  getAllDashboardSummary: async (params) => {
    const response = await api.get('/dashboard/all-summary', { params });
    return response.data;
  },

  /**
   * Updates parent email for a student
   * @param {string} studentId
   * @param {string} email
   * @returns {Promise<Object>}
   */
  updateParentEmail: async (studentId, email) => {
    const response = await api.patch(`/students/${studentId}/parent-email`, {
      parent_email: email
    });
    return response.data;
  },

  /**
   * Fetches missing reports for partner classes
   * @param {Object} params
   * @returns {Promise<Object>}
   */
  getPartnerMissingReports: async (params) => {
    const response = await api.get('/dashboard/partner/missing-reports', { params, skipGlobalErrorLogging: true });
    return response.data;
  },
};
