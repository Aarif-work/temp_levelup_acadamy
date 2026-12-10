import api from '../../../utils/api';

/**
 * Student API Service
 */
export const studentService = {
  // ============================================
  // READ / FETCH METHODS
  // ============================================

  /**
   * Fetches students by campuses based on filters
   * USED BY STUDENTS SCREEN (PRIMARY CALL)
   * @param {Object} filterParams
   * @returns {Promise<Array>}
   */
  getStudentsByCampuses: async (filterParams = {}) => {
    const params = new URLSearchParams();
    
    if (filterParams.campus_ids) {
      params.append('campus_ids', filterParams.campus_ids);
    }
    if (filterParams.statuses) {
      params.append('statuses', filterParams.statuses);
    }
    if (filterParams.admin_id) {
      params.append('admin_id', filterParams.admin_id);
    }
    if (filterParams.page) {
      params.append('page', filterParams.page);
    }
    if (filterParams.limit) {
      params.append('limit', filterParams.limit);
    }
    if (filterParams.search) {
      params.append('search', filterParams.search);
    }
    if (filterParams.class_id) {
      params.append('class_id', filterParams.class_id);
    }
    if (filterParams.program_type) {
      params.append('program_type', filterParams.program_type);
    }

    const queryStr = params.toString() ? `?${params.toString()}` : '';
    const response = await api.get(`/students/by-campuses${queryStr}`);
    return response.data;
  },

  // ============================================
  // WRITE / CREATE / UPDATE / DELETE METHODS
  // ============================================

  /**
   * Creates a new student record
   * @param {Object} payload
   * @returns {Promise<Object>}
   */
  createStudent: async (payload) => {
    const response = await api.post('/students', payload);
    return response.data;
  },

  /**
   * Updates an existing student record
   * @param {string} studentId
   * @param {Object} payload
   * @returns {Promise<Object>}
   */
  updateStudent: async (studentId, payload) => {
    const response = await api.put(`/students/${studentId}`, payload);
    return response.data;
  },

  /**
   * Deletes a student record
   * @param {string} studentId
   * @returns {Promise<Object>}
   */
  deleteStudent: async (studentId) => {
    const response = await api.delete(`/students/${studentId}`);
    return response.data;
  }
};
export const studentsApi = studentService;
