import api from "@utils/api";

export const weeklyCampReportCreateService = {
  fetchWeeklyReport: async (campId) => {
    try {
      const response = await api.get(`/weekly-reports/camp/${campId}`, { skipGlobalErrorLogging: true });
      return response.data || null;
    } catch (err) {
      if (err.response?.status === 404) return null;
      throw err;
    }
  },

  prepareWeeklyReport: async (campId) => {
    const response = await api.get(`/weekly-reports/camp/${campId}/prepare`);
    return response.data;
  },

  createWeeklyReport: async (payload) => {
    const response = await api.post("/weekly-reports", payload);
    return response.data;
  },

  updateWeeklyReport: async (weeklyReportId, payload) => {
    const response = await api.put(`/weekly-reports/${weeklyReportId}`, payload);
    return response.data;
  },

  checkReportExists: async (campId, date) => {
    const response = await api.get('/teacher/reports/check', {
      params: { camp_id: campId, date, type: 'weekly' }
    });
    return response.data;
  },

  getDraft: async (campId, date) => {
    const response = await api.get('/teacher/reports/draft', {
      params: { camp_id: campId, date, type: 'weekly' }
    });
    return response.data;
  },

  createDraft: async (payload) => {
    const response = await api.post('/teacher/reports/draft', payload);
    return response.data;
  },

  updateDraft: async (draftId, payload) => {
    const response = await api.put(`/teacher/reports/draft/${draftId}`, payload);
    return response.data;
  },

  deleteDraft: async (draftId) => {
    const response = await api.delete(`/teacher/reports/draft/${draftId}`);
    return response.data;
  },

  fetchWeeklyReportComments: async (weeklyReportId) => {
    const response = await api.get(`/weekly-reports/${weeklyReportId}/comments`);
    return response.data;
  },

  saveWeeklyReportComments: async (weeklyReportId, comments) => {
    const response = await api.put(`/weekly-reports/${weeklyReportId}/comments`, { comments });
    return response.data;
  },
};

