import api from '../../../utils/api';
import { useAuthStore } from '../../../store/useAuthStore';

export const partnershipService = {
  getPartnershipDashboardSummary: async (params) => {
    return api.get('/partner/dashboard-summary', { params, skipGlobalErrorLogging: true });
  },
  
  getParentEngagementSummary: async (params) => {
    return api.get('/partner/parent-engagement-summary', { params, skipGlobalErrorLogging: true });
  },
  
  getWeeklyAccessLogs: async (params) => {
    return api.get('/partner/access-logs', { params });
  },

  getBouncedEmails: async (params) => {
    return api.get('/partner/bounced-emails', { params, skipGlobalErrorLogging: true });
  },

  getPartnershipFeedbacks: async (params) => {
    const url = typeof params === 'string' ? `/partner/feedbacks${params}` : '/partner/feedbacks';
    const config = typeof params === 'object' ? { params } : {};
    return api.get(url, config);
  },

  updateFeedbackReadStatus: async (feedbackId, isRead) => {
    return api.patch(`/partner/feedbacks/${feedbackId}/read-status`, { is_read: isRead });
  },

  getSchools: async (params) => {
    return api.get('/partner/schools', { params, skipGlobalErrorLogging: true }).catch(() => ({ data: [] }));
  },

  createSchool: async (data) => {
    return api.post('/partner/schools', data);
  },

  uploadSchoolLogo: async (schoolId, file) => {
    const formData = new FormData();
    formData.append('logo', file);
    return api.post(`/partner/schools/${schoolId}/logo`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },

  getClassesOverview: async (params) => {
    const currentUser = useAuthStore.getState().user;
    if (currentUser?.role === 'teacher') {
      return api.get('/teacher/partner-classes', { params, skipGlobalErrorLogging: true })
        .catch(() => ({ data: [] }));
    }
    return api.get('/partner/classes', { params, skipGlobalErrorLogging: true })
      .catch(() => ({ data: [] }));
  },
  
  createClass: async (data) => {
    return api.post('/partner/classes', data);
  },

  updateClass: async (classId, data) => {
    return api.put(`/partner/classes/${classId}`, data);
  },

  updateClassStatus: async (classId, { status, is_completed }) => {
    const currentUser = useAuthStore.getState().user;
    const isTeacher = currentUser?.role === 'teacher';
    const payload = {
      status,
      is_completed: is_completed !== undefined ? is_completed : (status === 'completed')
    };

    if (isTeacher) {
      return api.patch(`/partner-classes/${classId}/status`, payload)
        .catch(() => api.patch(`/classes/${classId}/status`, payload));
    }
    return api.patch(`/classes/${classId}/status`, payload)
      .catch(() => api.patch(`/partner-classes/${classId}/status`, payload))
      .catch(() => api.patch(`/partner/classes/${classId}/status`, payload));
  },

  getEnrollments: async (classId) => {
    return api.get(`/partner/classes/${classId}/students`, { skipGlobalErrorLogging: true });
  },
  
  enrollStudents: async (classId, data) => {
    return api.post(`/partner/classes/${classId}/enroll`, data);
  },

  removeEnrollment: async (enrollmentId) => {
    return api.delete(`/partner/enrollments/${enrollmentId}`);
  },

  updateEnrollment: async (enrollmentId, data) => {
    return api.put(`/partner/enrollments/${enrollmentId}`, data);
  },

  getChapters: async (params) => {
    return api.get('/partner/chapters', { params, skipGlobalErrorLogging: true });
  },

  createChapter: async (data) => {
    return api.post('/partner/chapters', data);
  },

  updateChapter: async (chapterId, data) => {
    return api.put(`/partner/chapters/${chapterId}`, data);
  },

  createLesson: async (data) => {
    return api.post('/partner/lessons', data);
  },
  
  getLessons: async (chapterId) => {
    return api.get(`/partner/chapters/${chapterId}/lessons`, { skipGlobalErrorLogging: true });
  },
  
  submitAttendance: async (classId, data) => {
    return api.post(`/partner/classes/${classId}/attendance`, data);
  },

  getAttendanceHistory: async (classId) => {
    return api.get(`/partner/classes/${classId}/attendance-history`, { skipGlobalErrorLogging: true });
  },
  
  getReports: async (classId) => {
    const user = useAuthStore.getState().user || JSON.parse(localStorage.getItem('user_data') || '{}');
    if (user?.role === 'teacher') {
      return api.get(`/teacher/partner-classes/${classId}/reports`, { skipGlobalErrorLogging: true });
    }
    return api.get(`/partner/classes/${classId}/reports`, { skipGlobalErrorLogging: true });
  },
  
  createReport: async (classId, data) => {
    const user = useAuthStore.getState().user || JSON.parse(localStorage.getItem('user_data') || '{}');
    if (user?.role === 'teacher') {
      return api.post(`/teacher/partner-classes/${classId}/reports`, data);
    }
    return api.post(`/partner/classes/${classId}/reports`, data);
  },

  deleteReport: async (classId, reportId) => {
    const user = useAuthStore.getState().user;
    if (user?.role === 'teacher') {
      return api.delete(`/teacher/partner-classes/${classId}/reports/${reportId}`, { skipGlobalErrorLogging: true });
    }
    // Try DELETE first; if server doesn't support DELETE HTTP method, fallback to PATCH soft delete
    return api.delete(`/partner/classes/${classId}/reports/${reportId}`, { skipGlobalErrorLogging: true })
      .catch(err => {
        if (err.response?.status === 405) {
          return api.patch(`/partner/classes/${classId}/reports/${reportId}`, { is_deleted: true }, { skipGlobalErrorLogging: true });
        }
        throw err;
      });
  },

  // ── Teacher Partner Endpoints ──
  getTeacherPartnerClasses: async (params) => {
    return api.get('/teacher/partner-classes', { params, skipGlobalErrorLogging: true });
  },

  getTeacherPartnerClassDetails: async (classId) => {
    return api.get(`/teacher/partner-classes/${classId}`, { skipGlobalErrorLogging: true });
  },

  getTeacherPartnerClassStudents: async (classId, params) => {
    return api.get(`/teacher/partner-classes/${classId}/students`, { params, skipGlobalErrorLogging: true });
  },

  getTeacherPartnerClassParents: async (classId) => {
    return api.get(`/teacher/partner-classes/${classId}/parents`, { skipGlobalErrorLogging: true });
  },

  getTeacherPartnerClassAttendance: async (classId, params) => {
    return api.get(`/teacher/partner-classes/${classId}/attendance`, { params, skipGlobalErrorLogging: true });
  },

  submitTeacherPartnerAttendance: async (data) => {
    return api.post('/teacher/partner-attendance', data);
  },

  getTeacherPartnerClassAttendanceHistory: async (classId) => {
    return api.get(`/teacher/partner-classes/${classId}/attendance-history`, { skipGlobalErrorLogging: true });
  },

  getTeacherPartnerClassReports: async (classId) => {
    return api.get(`/teacher/partner-classes/${classId}/reports`, { skipGlobalErrorLogging: true });
  },

  createTeacherPartnerClassReport: async (classId, data) => {
    return api.post(`/teacher/partner-classes/${classId}/reports`, data);
  },

  updateTeacherPartnerClassReport: async (classId, reportId, data) => {
    return api.put(`/teacher/partner-classes/${classId}/reports/${reportId}`, data);
  },

  patchTeacherPartnerClassReport: async (classId, reportId, data) => {
    return api.patch(`/teacher/partner-classes/${classId}/reports/${reportId}`, data);
  },

  deleteTeacherPartnerClassReport: async (classId, reportId) => {
    return api.delete(`/teacher/partner-classes/${classId}/reports/${reportId}`);
  },

  sendTeacherPartnerClassReportEmail: async (classId, reportId, data) => {
    return api.post(`/teacher/partner-classes/${classId}/reports/${reportId}/send-email`, data);
  },

  getTeacherPartnerFeedbacks: async (params) => {
    const url = typeof params === 'string' ? `/teacher/partner-feedbacks${params}` : '/teacher/partner-feedbacks';
    const config = typeof params === 'object' ? { params } : {};
    return api.get(url, config, { skipGlobalErrorLogging: true });
  },

  updateTeacherPartnerFeedbackReadStatus: async (feedbackId, isRead) => {
    return api.patch(`/teacher/partner-feedbacks/${feedbackId}/read-status`, { is_read: isRead });
  },

  sendTeacherPartnerClassSummary: async (data) => {
    return api.post('/teacher/partner-class-summary', data);
  }
};
