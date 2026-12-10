import api from '../../../utils/api';

export const beltService = {
  getBeltDashboardSummary: async (params) => {
    return api.get('/dashboard/belt-summary', { params, skipGlobalErrorLogging: true });
  },
  
  getParentEngagementSummary: async (params) => {
    return api.get('/belt-weekly-reports/parent-engagement-summary', { params, skipGlobalErrorLogging: true });
  },
  
  getWeeklyAccessLogs: async (params) => {
    return api.get('/belt-weekly-reports/access-logs', { params });
  },

  getBouncedEmails: async (params) => {
    return api.get('/dashboard/belt/bounced-emails', { params, skipGlobalErrorLogging: true });
  },

  getFeedbacks: async (queryStr) => {
    return api.get(`/teacher/belt-feedbacks${queryStr}`);
  },

  updateFeedbackReadStatus: async (feedbackId, isRead) => {
    return api.patch(`/teacher/belt-feedbacks/${feedbackId}/read-status`, { is_read: isRead });
  },

  getBelts: async () => {
    return api.get('/belts', { skipGlobalErrorLogging: true });
  },

  getClassesOverview: async (params) => {
    return api.get('/belts/classes/overview', { params, skipGlobalErrorLogging: true });
  },

  getEnrollments: async (params) => {
    return api.get('/belt-enrollments', { params, skipGlobalErrorLogging: true });
  },

  getSprints: async (beltId) => {
    return api.get('/belts/sprints/list', { params: { belt_id: beltId }, skipGlobalErrorLogging: true });
  }
};
