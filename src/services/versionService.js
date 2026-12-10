import api from '../utils/api';

/**
 * Service for System Versioning & Automated Version Check / Reload
 */
export const versionService = {
  /**
   * Fetch all system version records
   * GET /versions
   * @returns {Promise<Array>}
   */
  getVersions: async () => {
    try {
      const response = await api.get('/versions');
      if (Array.isArray(response.data)) {
        return response.data;
      } else if (response.data?.data && Array.isArray(response.data.data)) {
        return response.data.data;
      }
      return [];
    } catch (err) {
      console.warn('[VersionService] Error fetching versions list:', err);
      return [];
    }
  },

  /**
   * Fetch current active system version
   * GET /versions/current or GET /versions
   * @returns {Promise<Object|null>}
   */
  _cachedVersion: null,
  _lastFetchTime: 0,

  getCurrentVersion: async () => {
    const now = Date.now();
    // Reuse cached version if fetched within last 60 seconds
    if (versionService._cachedVersion && (now - versionService._lastFetchTime < 60000)) {
      return versionService._cachedVersion;
    }

    try {
      const response = await api.get('/versions/current');
      if (response?.data) {
        const verData = response.data.data || response.data;
        versionService._cachedVersion = verData;
        versionService._lastFetchTime = now;
        return verData;
      }
      return null;
    } catch (err) {
      console.warn('[VersionService] Error fetching current version:', err);
      return versionService._cachedVersion || null;
    }
  },


  /**
   * Create and deploy a new system version (Admin Token Required)
   * POST /versions
   * @param {Object} payload { version_number, description, is_current }
   * @returns {Promise<Object>}
   */
  createVersion: async (payload) => {
    const data = {
      version_number: payload.version_number,
    };
    if (payload.description !== undefined && payload.description !== null) {
      data.description = payload.description;
    }
    if (payload.is_current !== undefined) {
      data.is_current = Boolean(payload.is_current);
    } else {
      data.is_current = true;
    }

    const response = await api.post('/versions', data);
    return response.data;
  },

  /**
   * Compares the API active version with local storage 'app_version'.
   * If the version differs, updates localStorage and triggers an automatic hard reload.
   */
  checkAndApplyVersion: async () => {
    try {
      const activeVerObj = await versionService.getCurrentVersion();
      if (!activeVerObj) return;

      const serverVersion =
        activeVerObj.version_number ||
        activeVerObj.version ||
        (typeof activeVerObj === 'string' ? activeVerObj : null);

      if (!serverVersion) return;

      const storedVersion = localStorage.getItem('app_version');

      if (!storedVersion) {
        // Save initial version
        localStorage.setItem('app_version', String(serverVersion).trim());
      } else if (String(storedVersion).trim() !== String(serverVersion).trim()) {
        console.log(
          `%c[Version Checker] New version released: ${storedVersion} -> ${serverVersion}. Hot reloading application...`,
          'background:#1865F2;color:#ffffff;font-weight:bold;padding:4px 8px;border-radius:4px;'
        );
        localStorage.setItem('app_version', String(serverVersion).trim());
        // Auto reload website so users immediately run the new release
        window.location.reload(true);
      }
    } catch (err) {
      console.warn('[Version Checker] Failed checking version:', err);
    }
  },
};
