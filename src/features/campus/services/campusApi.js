import api from "@utils/api";
import { useAuthStore } from "@store/auth/useAuthStore";

/**
 * Campus API Service
 */
export const campusService = {
  /**
   * Fetches all campuses
   * USED BY CAMPUSES SCREEN:
   * - Used as a fallback if the summary/optimized endpoints fail to load.
   * - Fetches raw campus configurations.
   * @returns {Promise<Array>}
   */
  getCampuses: async () => {
    const response = await api.get('/campuses');
    return response.data;
  },
  getAllCampuses: async () => {
    const response = await api.get('/campuses');
    return response.data;
  },

  /**
   * Fetches campuses with their admins
   * USED BY CAMPUSES SCREEN:
   * - Used as a secondary fallback if getCampusesSummary fails.
   * - Fetches campuses along with their admin-user assignments to display who owns each campus folder.
   * @returns {Promise<Array>}
   */
  getCampusesWithAdmins: async () => {
    const response = await api.get('/campuses/with-admins');
    return response.data;
  },

  /**
   * Fetches campuses summary, optionally filtered by admin ID
   * USED BY CAMPUSES SCREEN (PRIMARY CALL):
   * - Fetches consolidated summary data including campus folders, camp counts, and assigned admins.
   * - Consolidates multiple endpoints into a single payload to render campus folder metadata.
   * @param {string} [adminId]
   * @returns {Promise<Array>}
   */
  getCampusDetails: async (campusId) => {
    const userRole = useAuthStore.getState().user?.role;
    const isTeacher = userRole === "teacher";

    if (isTeacher) {
      const campuses = await campusService.getCampuses();
      const campus = campuses.find((c) => String(c.campus_id || c.id) === String(campusId));
      if (campus) return campus;
    }

    try {
      const response = await api.get(`/campuses/${campusId}`, { skipGlobalErrorLogging: true });
      return response.data;
    } catch {
      const response = await api.get(`/campuses/summary`, { skipGlobalErrorLogging: true });
      const campuses = response.data?.campuses || response.data || [];
      return campuses.find((c) => String(c.campus_id || c.id) === String(campusId));
    }
  },
  addCampus: async (data) => campusService.createCampus(data),
  getCampusesSummary: async (adminId = '') => {
    const url = adminId ? `/campuses/summary?admin_id=${adminId}` : '/campuses/summary';
    const response = await api.get(url, { skipGlobalErrorLogging: true });
    return response.data;
  },

  /**
   * Creates a new campus
   * @param {Object} campusData
   * @returns {Promise<Object>}
   */
  createCampus: async (campusData) => {
    const name = campusData.campusName || campusData.name || campusData.campus_name || '';
    const payload = {
      name,
      campus_name: name,
      campusName: name,
      zip_code: campusData.zipCode || campusData.zip_code || '',
      zipCode: campusData.zipCode || campusData.zip_code || '',
      timezone: campusData.timezone || 'America/Los_Angeles',
      phone_number: campusData.phoneNumber || campusData.phone_number || '',
      phoneNumber: campusData.phoneNumber || campusData.phone_number || '',
      website_url: campusData.websiteUrl || campusData.website_url || '',
      websiteUrl: campusData.websiteUrl || campusData.website_url || '',
      tagline: campusData.tagline !== undefined ? campusData.tagline : 'Computer Science & STEAM Education for K-12',
      google_review_url: campusData.googleReviewUrl || campusData.google_review_url || '',
      googleReviewUrl: campusData.googleReviewUrl || campusData.google_review_url || '',
    };
    const response = await api.post('/campuses', payload);
    return response.data;
  },

  /**
   * Updates an existing campus
   * @param {string} campusId
   * @param {Object} campusData
   * @returns {Promise<Object>}
   */
  updateCampus: async (campusId, campusData) => {
    const name = campusData.campusName || campusData.name || campusData.campus_name || '';
    const payload = {
      name,
      campus_name: name,
      campusName: name,
      zip_code: campusData.zipCode || campusData.zip_code || '',
      zipCode: campusData.zipCode || campusData.zip_code || '',
      timezone: campusData.timezone || 'America/Los_Angeles',
      phone_number: campusData.phoneNumber || campusData.phone_number || '',
      phoneNumber: campusData.phoneNumber || campusData.phone_number || '',
      website_url: campusData.websiteUrl || campusData.website_url || '',
      websiteUrl: campusData.websiteUrl || campusData.website_url || '',
      tagline: campusData.tagline !== undefined ? campusData.tagline : undefined,
      google_review_url: campusData.googleReviewUrl || campusData.google_review_url || '',
      googleReviewUrl: campusData.googleReviewUrl || campusData.google_review_url || '',
    };
    const response = await api.put(`/campuses/${campusId}`, payload);
    return response.data;
  },

  /**
   * Deletes a campus
   * @param {string} campusId
   * @returns {Promise<Object>}
   */
  deleteCampus: async (campusId) => {
    const response = await api.delete(`/campuses/${campusId}`);
    return response.data;
  }
};
export const campusApi = campusService;
