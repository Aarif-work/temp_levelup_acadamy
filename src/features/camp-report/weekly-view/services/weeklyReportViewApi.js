import api from "@utils/api";

const weeklyReportCache = new Map();
const weeklyReportPromises = new Map();

export const weeklyCampReportViewService = {
  fetchWeeklyReport: async (campId) => {
    const key = `/weekly-reports/camp/${campId}`;
    const now = Date.now();

    if (weeklyReportPromises.has(key)) {
      return weeklyReportPromises.get(key);
    }

    const cached = weeklyReportCache.get(key);
    if (cached && (now - cached.timestamp < 2000)) {
      return cached.data;
    }

    const promise = api.get(key, { skipGlobalErrorLogging: true })
      .then((res) => {
        weeklyReportCache.set(key, { data: res.data, timestamp: Date.now() });
        weeklyReportPromises.delete(key);
        return res.data;
      })
      .catch((err) => {
        weeklyReportPromises.delete(key);
        if (err.response?.status === 404) {
          weeklyReportCache.set(key, { data: null, timestamp: Date.now() });
          return null;
        }
        throw err;
      });

    weeklyReportPromises.set(key, promise);
    return promise;
  },

  fetchTeacherReports: async (campId) => {
    const key = `/teacher/camps/${campId}/reports`;
    const now = Date.now();

    if (weeklyReportPromises.has(key)) {
      return weeklyReportPromises.get(key);
    }

    const cached = weeklyReportCache.get(key);
    if (cached && (now - cached.timestamp < 2000)) {
      return cached.data;
    }

    const promise = api.get(key)
      .then((res) => {
        weeklyReportCache.set(key, { data: res.data, timestamp: Date.now() });
        weeklyReportPromises.delete(key);
        return res.data;
      })
      .catch((err) => {
        weeklyReportPromises.delete(key);
        throw err;
      });

    weeklyReportPromises.set(key, promise);
    return promise;
  },
};
