import api from "@shared/services/api";

/**
 * Marketing Campaign API Service
 * Endpoint mappings for /marketing/campaigns
 */
export const marketingService = {
  downloadPreviewImage: async (html) => {
    const response = await api.post("/marketing/preview/download-image", { html }, {
      responseType: "blob",
    });
    return response.data;
  },

  /**
   * Upload image file for marketing builder block
   * @param {File} file
   * @returns {Promise<{url: string, filename: string}>}
   */
  uploadImage: async (file) => {
    const formData = new FormData();
    formData.append("image", file);
    const response = await api.post("/marketing/upload-image", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },

  /**
   * Get all already-uploaded marketing and media images
   * @param {Object} [params]
   * @returns {Promise<Array<{url: string, filename: string, size_kb: number, category: string, modified_at: number}>>}
   */
  getUploadedImages: async (params = {}) => {
    const response = await api.get("/marketing/uploaded-images", {
      params: { _t: Date.now(), ...params },
    });
    return response.data;
  },

  /**
   * Delete an uploaded marketing / email template image
   * @param {string} filename
   * @returns {Promise<{message: string, filename: string}>}
   */
  deleteUploadedImage: async (filename) => {
    const response = await api.delete(`/marketing/uploaded-images/${encodeURIComponent(filename)}`);
    return response.data;
  },

  /**
   * Upload HTML along with multiple asset images and return mapped HTML with public URLs
   * @param {string} rawHtml
   * @param {FileList|File[]} assets
   * @returns {Promise<{mapped_html: string, uploaded_mapping: Object}>}
   */
  uploadAssetsAndMapHtml: async (rawHtml, assets) => {
    const formData = new FormData();
    formData.append("raw_html", rawHtml);
    Array.from(assets).forEach((file) => {
      formData.append("assets", file);
    });
    const response = await api.post("/marketing/upload-assets-and-map-html", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },

  /**
   * Upload / import single image from remote URL to this server
   * @param {string} imageUrl
   * @returns {Promise<{url: string, filename: string, relative_path: string, original_url: string}>}
   */
  uploadImageFromUrl: async (imageUrl) => {
    const response = await api.post("/marketing/upload-image-from-url", {
      image_url: imageUrl,
    });
    return response.data;
  },

  /**
   * Convert remote image URLs inside HTML to this server's uploads and return remapped HTML
   * @param {string} rawHtml
   * @param {string[]} [targetUrls]
   * @returns {Promise<{mapped_html: string, converted_count: number, uploaded_mapping: Object, failed_urls: Array}>}
   */
  convertRemoteImagesAndMapHtml: async (rawHtml, targetUrls = null) => {
    const response = await api.post("/marketing/convert-remote-images-and-map-html", {
      raw_html: rawHtml,
      target_urls: targetUrls,
    });
    return response.data;
  },

  /**
   * Create and send a new marketing broadcast campaign
   * @param {FormData} formData - multipart form data containing subject, poster_file, body_text, blocks_json, campus_id, cta_url
   * @returns {Promise<Object>}
   */
  createCampaign: async (formData) => {
    const response = await api.post("/marketing/campaigns", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },

  /**
   * Get all past marketing campaigns
   * @returns {Promise<Array>}
   */
  getCampaigns: async () => {
    const response = await api.get("/marketing/campaigns");
    return response.data;
  },

  /**
   * Get live background dispatch progress for a campaign
   * @param {string} campaignId
   * @returns {Promise<Object>}
   */
  getCampaignProgress: async (campaignId) => {
    const response = await api.get(`/marketing/campaigns/${campaignId}/progress`, {
      params: { _t: Date.now() },
    });
    return response.data;
  },

  /**
   * Get stats and click audit trail for a specific campaign
   * @param {string} campaignId
   * @returns {Promise<Object>}
   */
  getCampaignStats: async (campaignId) => {
    const response = await api.get(`/marketing/campaigns/${campaignId}/stats`);
    return response.data;
  },

  /**
   * Get rendered preview HTML for a specific campaign
   * @param {string} campaignId
   * @returns {Promise<string>}
   */
  getCampaignPreview: async (campaignId) => {
    const response = await api.get(`/marketing/campaigns/${campaignId}/preview`, {
      responseType: "text",
    });
    return response.data;
  },

  /**
   * Soft delete a campaign by ID
   * @param {string} campaignId
   * @returns {Promise<Object>}
   */
  deleteCampaign: async (campaignId) => {
    const response = await api.delete(`/marketing/campaigns/${campaignId}`);
    return response.data;
  },

  /**
   * Bulk soft delete campaigns by array of IDs
   * @param {string[]} campaignIds
   * @returns {Promise<Object>}
   */
  bulkDeleteCampaigns: async (campaignIds) => {
    const response = await api.post("/marketing/campaigns/bulk-delete", {
      campaign_ids: campaignIds,
    });
    return response.data;
  },

  /**
   * Retry sending failed emails for a campaign
   * @param {string} campaignId
   * @returns {Promise<Object>}
   */
  retryCampaign: async (campaignId, failedOnly = true) => {
    const response = await api.post(`/marketing/campaigns/${campaignId}/retry`, null, {
      params: { failed_only: failedOnly },
    });
    return response.data;
  },

  /**
   * Delete a specific campaign dispatch log entry
   * @param {string} logId
   * @returns {Promise<Object>}
   */
  deleteLog: async (logId) => {
    const response = await api.delete(`/marketing/logs/${logId}`);
    return response.data;
  },

  /**
   * Bulk delete multiple campaign dispatch log entries
   * @param {string[]} logIds
   * @returns {Promise<Object>}
   */
  bulkDeleteLogs: async (logIds) => {
    const response = await api.post('/marketing/logs/bulk-delete', {
      log_ids: logIds,
    });
    return response.data;
  },

  /**
   * Update a failed recipient log's email address and immediately resend campaign email to it
   * @param {string} logId
   * @param {string} newEmail
   * @returns {Promise<Object>}
   */
  updateLogEmailAndResend: async (logId, newEmail) => {
    const response = await api.put(`/marketing/logs/${logId}/update-email-and-resend`, {
      new_email: newEmail,
    });
    return response.data;
  },

  /**
   * Get list of parent recipients with active filtering options
   * @param {string|Object} [campusIdOrOptions] - campus ID or full options object
   * @param {string} [audienceType] - 'all' | 'camp_only' | 'belt_only' | 'partnership_only' | 'camp_all' | 'belt_all' | 'partnership_all'
   * @param {string} [targetBelt] - belt ID or color name
   * @param {string} [targetCamp] - camp name or ID
   * @param {string} [targetPartner] - partner school name or ID
   * @param {string} [search] - search string
   * @returns {Promise<Array>}
   */
  getRecipients: async (
    campusIdOrOptions = null,
    audienceType = "all",
    targetBelt = null,
    targetCamp = null,
    targetPartner = null,
    search = null
  ) => {
    let params = {};
    if (campusIdOrOptions && typeof campusIdOrOptions === "object" && !Array.isArray(campusIdOrOptions)) {
      params = { ...campusIdOrOptions };
    } else {
      if (campusIdOrOptions) params.campus_id = campusIdOrOptions;
      if (audienceType && audienceType !== "all") params.audience_type = audienceType;
      if (targetBelt) params.target_belt = targetBelt;
      if (targetCamp) params.target_camp = targetCamp;
      if (targetPartner) params.target_partner = targetPartner;
      if (search) params.search = search;
    }
    const response = await api.get("/marketing/recipients", { params });
    return response.data;
  },

  /**
   * Get available audience filter options (camps, belts, partner schools with enrollment counts)
   * @param {string} [campusId]
   * @returns {Promise<{audience_types: Array, camps: Array, belts: Array, partner_schools: Array}>}
   */
  getRecipientFilterOptions: async (campusId = null) => {
    const params = {};
    if (campusId) params.campus_id = campusId;
    const response = await api.get("/marketing/recipients/filter-options", { params });
    return response.data;
  },

  /**
   * Get deduplicated email list and formatted copy strings for the active filter
   * @param {string|Object} [paramsOrCampusId]
   * @returns {Promise<{total_parents: number, total_emails: number, emails: Array<string>, comma_separated: string, newline_separated: string, semicolon_separated: string}>}
   */
  copyRecipientEmails: async (paramsOrCampusId = null, audienceType = "all", targetBelt = null, targetCamp = null, targetPartner = null) => {
    let params = {};
    if (paramsOrCampusId && typeof paramsOrCampusId === "object" && !Array.isArray(paramsOrCampusId)) {
      params = { ...paramsOrCampusId };
    } else {
      if (paramsOrCampusId) params.campus_id = paramsOrCampusId;
      if (audienceType && audienceType !== "all") params.audience_type = audienceType;
      if (targetBelt) params.target_belt = targetBelt;
      if (targetCamp) params.target_camp = targetCamp;
      if (targetPartner) params.target_partner = targetPartner;
    }
    const response = await api.get("/marketing/recipients/copy-emails", { params });
    return response.data;
  },

  /**
   * Get all dynamic templates from backend (campus scoped or global)
   * @param {Object} [params]
   * @returns {Promise<Array>}
   */
  getTemplates: async (params = {}) => {
    const response = await api.get("/marketing/templates", {
      params: { _t: Date.now(), ...params },
    });
    return response.data;
  },

  /**
   * Get a single dynamic template by ID
   * @param {string} templateId
   * @param {Object} [params]
   * @returns {Promise<Object>}
   */
  getTemplate: async (templateId, params = {}) => {
    const response = await api.get(`/marketing/templates/${templateId}`, {
      params: { _t: Date.now(), ...params },
    });
    return response.data;
  },

  /**
   * Create and save a new dynamic template to backend
   * @param {Object} templateData
   * @returns {Promise<Object>}
   */
  createTemplate: async (templateData) => {
    const response = await api.post("/marketing/templates", templateData);
    return response.data;
  },

  /**
   * Update an existing marketing template
   * @param {string} templateId
   * @param {Object} updateData
   * @returns {Promise<Object>}
   */
  updateTemplate: async (templateId, updateData) => {
    const response = await api.put(`/marketing/templates/${templateId}`, updateData);
    return response.data;
  },

  /**
   * Delete a marketing template
   * @param {string} templateId
   * @returns {Promise<Object>}
   */
  deleteTemplate: async (templateId) => {
    const response = await api.delete(`/marketing/templates/${templateId}`);
    return response.data;
  },

  /**
   * Preview a marketing template
   * @param {Object} previewData
   * @returns {Promise<{html: string, subject: string, cta_url: string}>}
   */
  previewTemplate: async (previewData) => {
    const response = await api.post("/marketing/templates/preview", previewData);
    return response.data;
  },
};
