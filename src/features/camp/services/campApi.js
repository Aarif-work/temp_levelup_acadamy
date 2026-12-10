import api from "@utils/api";

/**
 * Camp API Service
 * All camp-related HTTP endpoints used by the campus screen.
 */
export const campService = {
  /**
   * Fetches all camps (admin view)
   * @returns {Promise<Array>}
   */
  getCamps: async (campusId) => {
    const response = await api.get('/camps', { params: { campus_id: campusId } });
    return response.data;
  },
  getAllCamps: async (params) => {
    const response = await api.get('/camps', { params });
    return response.data;
  },

  /**
   * Fetches camps for a teacher
   * @returns {Promise<Array>}
   */
  getTeacherCamps: async () => {
    const response = await api.get('/teacher/camps');
    return response.data;
  },

  getCampCache: new Map(),
  getCampPromises: new Map(),

  /**
   * Gets a single camp by ID
   * @param {string} campId
   * @returns {Promise<Object>}
   */
  getCamp: async (campId) => {
    const key = String(campId);
    const now = Date.now();

    if (campService.getCampPromises.has(key)) {
      return campService.getCampPromises.get(key);
    }

    const cached = campService.getCampCache.get(key);
    if (cached && (now - cached.timestamp < 2000)) {
      return cached.data;
    }

    const promise = api.get(`/camps/${campId}`)
      .then((response) => {
        campService.getCampCache.set(key, { data: response.data, timestamp: Date.now() });
        campService.getCampPromises.delete(key);
        return response.data;
      })
      .catch(async (err) => {
        try {
          const teacherRes = await api.get('/teacher/camps');
          const campsList = Array.isArray(teacherRes.data) ? teacherRes.data : teacherRes.data?.camps || [];
          const found = campsList.find(c => String(c.id || c.camp_id || c.class_id) === key);
          if (found) {
            campService.getCampCache.set(key, { data: found, timestamp: Date.now() });
            campService.getCampPromises.delete(key);
            return found;
          }
        } catch {
          // Ignore secondary failure and throw original
        }
        campService.getCampPromises.delete(key);
        throw err;
      });

    campService.getCampPromises.set(key, promise);
    return promise;
  },

  invalidateCampCaches: () => {
    campService.groupedCampsCache.clear();
    campService.groupedCampsPromises.clear();
    campService.getCampPromises.clear();
    campService.campReportsCache.clear();
    campService.campReportsPromises.clear();
    campService.campsCache = null;
  },

  /**
   * Creates a new camp
   * @param {Object} payload
   * @returns {Promise<Object>}
   */
  addCamp: async (data) => campService.createCamp(data),
  createCamp: async (payload) => {
    campService.invalidateCampCaches();
    const nameVal = payload.name || payload.camp_name || payload.title || '';
    const descVal = payload.description || payload.camp_description || payload.class_description || '';
    const formattedPayload = {
      ...payload,
      name: nameVal,
      camp_name: nameVal,
      description: descVal,
      camp_description: descVal,
      class_description: descVal,
      campus_id: payload.campusId || payload.campus_id || null,
      campusId: payload.campusId || payload.campus_id || null,
      teacher_ids: payload.teacherIds || payload.teacher_ids || [],
      teacherIds: payload.teacherIds || payload.teacher_ids || [],
      start_date: payload.startDate || payload.start_date || null,
      startDate: payload.startDate || payload.start_date || null,
      end_date: payload.endDate || payload.end_date || null,
      endDate: payload.endDate || payload.end_date || null,
      start_time: payload.startTime || payload.start_time || null,
      startTime: payload.startTime || payload.start_time || null,
      end_time: payload.endTime || payload.end_time || null,
      endTime: payload.endTime || payload.end_time || null,
      week_start_date: payload.weekStartDate || payload.week_start_date || null,
      weekStartDate: payload.weekStartDate || payload.week_start_date || null,
      color: payload.color || '#1865F2'
    };
    const response = await api.post('/camps', formattedPayload);
    campService.invalidateCampCaches();
    return response.data;
  },

  /**
   * Updates an existing camp
   * @param {string} campId
   * @param {Object} payload
   * @returns {Promise<Object>}
   */
  updateCamp: async (campId, payload) => {
    campService.invalidateCampCaches();
    const nameVal = payload.name || payload.camp_name || payload.title || '';
    const descVal = payload.description || payload.camp_description || payload.class_description || '';
    const formattedPayload = {
      ...payload,
      name: nameVal,
      camp_name: nameVal,
      description: descVal,
      camp_description: descVal,
      class_description: descVal,
      campus_id: payload.campusId || payload.campus_id || null,
      campusId: payload.campusId || payload.campus_id || null,
      teacher_ids: payload.teacherIds || payload.teacher_ids || [],
      teacherIds: payload.teacherIds || payload.teacher_ids || [],
      start_date: payload.startDate || payload.start_date || null,
      startDate: payload.startDate || payload.start_date || null,
      end_date: payload.endDate || payload.end_date || null,
      endDate: payload.endDate || payload.end_date || null,
      start_time: payload.startTime || payload.start_time || null,
      startTime: payload.startTime || payload.start_time || null,
      end_time: payload.endTime || payload.end_time || null,
      endTime: payload.endTime || payload.end_time || null,
      week_start_date: payload.weekStartDate || payload.week_start_date || null,
      weekStartDate: payload.weekStartDate || payload.week_start_date || null,
      color: payload.color || '#1865F2'
    };
    const response = await api.put(`/camps/${campId}`, formattedPayload);
    campService.invalidateCampCaches();
    return response.data;
  },

  /**
   * Deletes a camp
   * @param {string} campId
   * @returns {Promise<Object>}
   */
  deleteCamp: async (campId) => {
    campService.invalidateCampCaches();
    const response = await api.delete(`/camps/${campId}`);
    campService.invalidateCampCaches();
    return response.data;
  },

  /**
   * Fetches camp-teacher assignments
   * @returns {Promise<Array>}
   */
  getCampTeachers: async () => {
    const response = await api.get('/camp-teachers');
    return response.data;
  },

  /**
   * Assigns a teacher to a camp
   * @param {Object} data - { camp_id, teacher_id }
   * @returns {Promise<Object>}
   */
  assignTeacher: async (data) => {
    campService.invalidateCampCaches();
    const response = await api.post('/camp-teachers', data);
    campService.invalidateCampCaches();
    return response.data;
  },

  /**
   * Removes a teacher from a camp
   * @param {Object} data - { camp_id, teacher_id }
   * @returns {Promise<Object>}
   */
  removeTeacher: async (data) => {
    campService.invalidateCampCaches();
    const response = await api.delete('/camp-teachers', { data });
    campService.invalidateCampCaches();
    return response.data;
  },

  /**
   * Fetches daily report access logs
   * @param {Object} params
   * @returns {Promise<Array>}
   */
  getReportAccessLogs: async (params) => {
    const response = await api.get('/camps/reports/access-logs', { params });
    return response.data;
  },

  parentEngagementCache: new Map(),
  parentEngagementPromises: new Map(),

  /**
   * Fetches parent engagement summary for camps
   * @param {Object} params
   * @returns {Promise<Array>}
   */
  getParentEngagementSummary: async (params) => {
    const key = JSON.stringify(params || {});
    const now = Date.now();

    if (campService.parentEngagementPromises.has(key)) {
      return campService.parentEngagementPromises.get(key);
    }

    const cached = campService.parentEngagementCache.get(key);
    if (cached && (now - cached.timestamp < 2000)) {
      return cached.data;
    }

    const promise = api.get('/camps/parent-engagement-summary', { params, skipGlobalErrorLogging: true })
      .then((response) => {
        campService.parentEngagementCache.set(key, { data: response.data, timestamp: Date.now() });
        campService.parentEngagementPromises.delete(key);
        return response.data;
      })
      .catch((err) => {
        campService.parentEngagementPromises.delete(key);
        throw err;
      });

    campService.parentEngagementPromises.set(key, promise);
    return promise;
  },

  groupedCampsCache: new Map(),
  groupedCampsPromises: new Map(),

  /**
   * Fetches camps grouped by dates
   * @param {Object} params
   * @returns {Promise<Array>}
   */
  getGroupedCamps: async (params) => {
    const key = JSON.stringify(params || {});
    const now = Date.now();

    if (campService.groupedCampsPromises.has(key)) {
      return campService.groupedCampsPromises.get(key);
    }

    const cached = campService.groupedCampsCache.get(key);
    if (cached && (now - cached.timestamp < 2000)) {
      return cached.data;
    }

    const promise = api.get('/camps/grouped/by-dates', { params })
      .then((response) => {
        campService.groupedCampsCache.set(key, { data: response.data, timestamp: Date.now() });
        campService.groupedCampsPromises.delete(key);
        return response.data;
      })
      .catch((err) => {
        campService.groupedCampsPromises.delete(key);
        throw err;
      });

    campService.groupedCampsPromises.set(key, promise);
    return promise;
  },

  campReportsCache: new Map(),
  campReportsPromises: new Map(),

  /**
   * Fetches report records for a camp
   * @param {string} campId
   * @param {boolean} isTeacher
   * @returns {Promise<Array>}
   */
  getCampReports: async (campId, isTeacher = false) => {
    const endpoint = isTeacher 
      ? `/teacher/camps/${campId}/reports`
      : `/camps/${campId}/reports`;
    const key = endpoint;
    const now = Date.now();

    if (campService.campReportsPromises.has(key)) {
      return campService.campReportsPromises.get(key);
    }

    const cached = campService.campReportsCache.get(key);
    if (cached && (now - cached.timestamp < 2000)) {
      return cached.data;
    }

    const promise = api.get(endpoint)
      .then((response) => {
        campService.campReportsCache.set(key, { data: response.data, timestamp: Date.now() });
        campService.campReportsPromises.delete(key);
        return response.data;
      })
      .catch((err) => {
        campService.campReportsPromises.delete(key);
        throw err;
      });

    campService.campReportsPromises.set(key, promise);
    return promise;
  },

  attendanceHistoryCache: new Map(),
  attendanceHistoryPromises: new Map(),

  /**
   * Fetches attendance history for a camp
   * @param {string} campId
   * @param {boolean} force
   * @returns {Promise<Array>}
   */
  getAttendanceHistory: async (campId, force = false) => {
    const key = String(campId);
    const now = Date.now();

    if (campService.attendanceHistoryPromises.has(key)) {
      return campService.attendanceHistoryPromises.get(key);
    }

    const cached = campService.attendanceHistoryCache.get(key);
    if (!force && cached && (now - cached.timestamp < 2000)) {
      return cached.data;
    }

    const promise = api.get(`/teacher/camps/${campId}/attendance-history`)
      .then((response) => {
        campService.attendanceHistoryCache.set(key, { data: response.data, timestamp: Date.now() });
        campService.attendanceHistoryPromises.delete(key);
        return response.data;
      })
      .catch((err) => {
        campService.attendanceHistoryPromises.delete(key);
        throw err;
      });

    campService.attendanceHistoryPromises.set(key, promise);
    return promise;
  },

  /**
   * Fetches parent access credentials for a camp
   * @param {string} campId
   * @returns {Promise<Array>}
   */
  getCampParentCredentials: async (campId) => {
    const response = await api.get(`/teacher/camps/${campId}/parent-credentials`);
    return response.data;
  },

  studentsWorkspaceCache: new Map(),
  studentsWorkspacePromises: new Map(),

  /**
   * Fetches camp enrollment and assignable students workspace lists
   * @param {string} campId
   * @param {boolean} isTeacher
   * @param {string} campusId
   * @returns {Promise<Object>}
   */
  getCampStudentsWorkspace: async (campId, isTeacher = false, campusId = '') => {
    const endpoint = isTeacher
      ? `/teacher/camps/${campId}/students`
      : `/camps/${campId}/students-workspace?campus_id=${campusId}`;
    const key = endpoint;
    const now = Date.now();

    if (campService.studentsWorkspacePromises.has(key)) {
      return campService.studentsWorkspacePromises.get(key);
    }

    const cached = campService.studentsWorkspaceCache.get(key);
    if (cached && (now - cached.timestamp < 2000)) {
      return cached.data;
    }

    const promise = api.get(endpoint)
      .then((response) => {
        campService.studentsWorkspaceCache.set(key, { data: response.data, timestamp: Date.now() });
        campService.studentsWorkspacePromises.delete(key);
        return response.data;
      })
      .catch((err) => {
        campService.studentsWorkspacePromises.delete(key);
        throw err;
      });

    campService.studentsWorkspacePromises.set(key, promise);
    return promise;
  },

  /**
   * Fetches teacher attendance record for a date
   * @param {string} campId
   * @param {string} date
   * @returns {Promise<Object>}
   */
  getTeacherAttendance: async (campId, date) => {
    const response = await api.get(`/teacher/camps/${campId}/attendance?attendance_date=${date}`);
    return response.data;
  },

  /**
   * Fetches teacher attendance history list
   * @param {string} campId
   * @param {string} date
   * @returns {Promise<Array>}
   */
  getTeacherAttendanceHistory: async (campId) => {
    const response = await api.get(`/teacher/camps/${campId}/students`);
    return response.data;
  },
};
export const campApi = campService;
