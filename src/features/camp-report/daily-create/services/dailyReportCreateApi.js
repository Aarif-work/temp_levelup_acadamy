import api from "@utils/api";

const _reportInitCache = new Map();

export const dailyCampReportCreateService = {
  getReportInit: async (campId, date, type = 'daily') => {
    const key = `${campId}_${date}_${type}`;
    if (_reportInitCache.has(key)) {
      return _reportInitCache.get(key);
    }
    const promise = api
      .get(`/teacher/camps/${campId}/report-init`, {
        params: { date, type },
      })
      .then((res) => {
        setTimeout(() => _reportInitCache.delete(key), 3000);
        return res.data;
      })
      .catch((err) => {
        _reportInitCache.delete(key);
        throw err;
      });
    _reportInitCache.set(key, promise);
    return promise;
  },

  upsertDailyReport: async (payload) => {
    const response = await api.post('/teacher/reports', payload);
    return response.data;
  },

  updateDailyReport: async (reportId, payload) => {
    const response = await api.put(`/teacher/reports/${reportId}`, payload);
    return response.data;
  },

  checkReportExists: async (campId, date) => {
    try {
      const response = await api.get('/teacher/reports/check', {
        params: { camp_id: campId, date, type: 'daily' }
      });
      return response.data;
    } catch (err) {
      if (err.response?.status === 401) {
        return { exists: false };
      }
      throw err;
    }
  },

  getDailyReport: async (campId, date) => {
    if (campId) {
      try {
        const pRes = await api.get(`/parent-portal/camps/${campId}/reports/${date}`);
        if (pRes?.data && (pRes.data.subject || pRes.data.what_we_learned || pRes.data.report_id)) {
          return pRes.data;
        }
      } catch {
        // Fallback to teacher endpoints
      }
      try {
        const response = await api.get(`/teacher/camps/${campId}/reports`);
        const reports = Array.isArray(response.data) ? response.data : response.data?.reports || response.data?.data || [];
        const matched = reports.find(
          (r) => r.report_date === date || (r.report_date && String(r.report_date).startsWith(date))
        );
        if (matched) return matched;
      } catch (err) {
        if (err.response?.status === 401 || err.response?.status === 403) {
          // Fallback
        }
      }
    }
    try {
      const response = await api.get('/teacher/reports/check', {
        params: { camp_id: campId, date, type: 'daily' }
      });
      return response.data?.report || response.data?.data || response.data;
    } catch (err) {
      if (err.response?.status === 401 || err.response?.status === 403) return null;
      throw err;
    }
  },

  getDailyReportById: async (reportId, campId, date) => {
    return dailyCampReportCreateService.getDailyReport(campId, date);
  },

  getDraft: async (campId, date) => {
    const response = await api.get('/teacher/reports/draft', {
      params: { camp_id: campId, date, type: 'daily' }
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

  uploadFile: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/teacher/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },
};

