import api from '../../../utils/api';
import { useAuthStore } from '../../../store/useAuthStore';

export const documentsApi = {
  /**
   * Browse / Explore folder contents and breadcrumb trail
   * GET /documents/explore?folder_id=...&campus_id=...
   */
  explore: async (folderId = null, campusId = null) => {
    const params = {};
    if (folderId) params.folder_id = folderId;
    if (campusId && campusId !== 'all') params.campus_id = campusId;
    try {
      const res = await api.get('/documents/explore', { params });
      return res.data;
    } catch (err) {
      // If passing campus_id resulted in server error, fallback to relying on backend active-campus assignment
      if (params.campus_id && (err?.response?.status === 500 || err?.response?.status === 400)) {
        delete params.campus_id;
        const retryRes = await api.get('/documents/explore', { params });
        return retryRes.data;
      }
      throw err;
    }
  },

  /**
   * Create new folder
   * POST /documents/folders
   * Body: { folder_name, parent_folder_id, campus_id }
   */
  createFolder: async (folderName, parentFolderId = null, campusId = null) => {
    const payload = {
      folder_name: folderName,
      parent_folder_id: parentFolderId,
    };
    if (campusId && campusId !== 'all') payload.campus_id = campusId;
    try {
      const res = await api.post('/documents/folders', payload);
      return res.data;
    } catch (err) {
      if (payload.campus_id && (err?.response?.status === 500 || err?.response?.status === 400)) {
        delete payload.campus_id;
        const retryRes = await api.post('/documents/folders', payload);
        return retryRes.data;
      }
      throw err;
    }
  },

  /**
   * Rename folder
   * PUT /documents/folders/{folder_id}
   * Body: { folder_name }
   */
  renameFolder: async (folderId, folderName) => {
    const res = await api.put(`/documents/folders/${folderId}`, {
      folder_name: folderName,
      name: folderName,
    });
    return res.data;
  },

  /**
   * Delete folder (soft delete folder & subcontents)
   * DELETE /documents/folders/{folder_id}
   */
  deleteFolder: async (folderId) => {
    const res = await api.delete(`/documents/folders/${folderId}`);
    return res.data;
  },

  /**
   * Upload file
   * POST /documents/upload
   * FormData: file, folder_id, campus_id
   */
  uploadFile: async (file, folderId = null, campusId = null, onUploadProgress = null) => {
    const formData = new FormData();
    formData.append('file', file);
    if (folderId) formData.append('folder_id', folderId);
    if (campusId && campusId !== 'all') formData.append('campus_id', campusId);

    try {
      const res = await api.post('/documents/upload', formData, {
        onUploadProgress: (progressEvent) => {
          if (onUploadProgress && progressEvent.total) {
            const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            onUploadProgress(percentCompleted);
          }
        },
      });
      return res.data;
    } catch (err) {
      if (campusId && campusId !== 'all' && (err?.response?.status === 500 || err?.response?.status === 400)) {
        const retryFormData = new FormData();
        retryFormData.append('file', file);
        if (folderId) retryFormData.append('folder_id', folderId);
        const retryRes = await api.post('/documents/upload', retryFormData, {
          onUploadProgress: (progressEvent) => {
            if (onUploadProgress && progressEvent.total) {
              const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
              onUploadProgress(percentCompleted);
            }
          },
        });
        return retryRes.data;
      }
      throw err;
    }
  },

  /**
   * Get preview / view URL for inline viewing
   * GET /documents/{document_id}/view
   */
  getViewUrl: (documentId) => {
    const baseURL = (api.defaults.baseURL || '').replace(/\/+$/, '');
    const token = useAuthStore.getState?.()?.accessToken;
    const url = `${baseURL}/documents/${documentId}/view`;
    return token ? `${url}?token=${encodeURIComponent(token)}` : url;
  },

  /**
   * Get direct download URL with token
   * GET /documents/{document_id}/download
   */
  getDownloadUrl: (documentId) => {
    const baseURL = (api.defaults.baseURL || '').replace(/\/+$/, '');
    const token = useAuthStore.getState?.()?.accessToken;
    const url = `${baseURL}/documents/${documentId}/download`;
    return token ? `${url}?token=${encodeURIComponent(token)}` : url;
  },

  /**
   * Download file with original name
   * GET /documents/{document_id}/download
   */
  downloadFile: async (documentId, documentName = 'download') => {
    const res = await api.get(`/documents/${documentId}/download`, {
      responseType: 'blob',
    });
    const blobUrl = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement('a');
    link.href = blobUrl;
    link.setAttribute('download', documentName);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(blobUrl);
  },

  /**
   * CSV Preview
   * GET /documents/{document_id}/csv-preview?limit=50
   */
  getCsvPreview: async (documentId, limit = 50) => {
    const res = await api.get(`/documents/${documentId}/csv-preview`, {
      params: { limit },
    });
    return res.data;
  },

  /**
   * Rename file
   * PUT /documents/{document_id}/rename
   * Body: { document_name }
   */
  renameFile: async (documentId, documentName) => {
    const res = await api.put(`/documents/${documentId}/rename`, {
      document_name: documentName,
      name: documentName,
    });
    return res.data;
  },

  /**
   * Move file
   * PUT /documents/{document_id}/move
   * Body: { folder_id }
   */
  moveFile: async (documentId, targetFolderId = null) => {
    const res = await api.put(`/documents/${documentId}/move`, {
      folder_id: targetFolderId,
    });
    return res.data;
  },

  /**
   * Move folder to new parent
   * PUT /documents/folders/{folder_id}/move
   * Body: { parent_folder_id: targetParentFolderId | null }
   */
  moveFolder: async (folderId, targetParentFolderId = null) => {
    const res = await api.put(`/documents/folders/${folderId}/move`, {
      parent_folder_id: targetParentFolderId,
      folder_id: targetParentFolderId,
    });
    return res.data;
  },

  /**
   * Copy / Duplicate file
   * POST /documents/{document_id}/copy
   * Body: { folder_id, new_name }
   */
  copyFile: async (documentId, targetFolderId = null, newName = null) => {
    const payload = {};
    if (targetFolderId !== undefined && targetFolderId !== null) payload.folder_id = targetFolderId;
    if (newName) payload.new_name = newName;
    const res = await api.post(`/documents/${documentId}/copy`, payload);
    return res.data;
  },

  /**
   * Bulk Move files & folders
   * POST /documents/bulk-move
   * Body: { document_ids, folder_ids, target_folder_id }
   */
  bulkMove: async (documentIds = [], folderIds = [], targetFolderId = null) => {
    const res = await api.post('/documents/bulk-move', {
      document_ids: documentIds,
      folder_ids: folderIds,
      target_folder_id: targetFolderId,
    });
    return res.data;
  },

  /**
   * Bulk Delete files & folders
   * POST /documents/bulk-delete
   * Body: { document_ids, folder_ids }
   */
  bulkDelete: async (documentIds = [], folderIds = []) => {
    const res = await api.post('/documents/bulk-delete', {
      document_ids: documentIds,
      folder_ids: folderIds,
    });
    return res.data;
  },

  /**
   * Bulk Download bundled into .zip
   * POST /documents/bulk-download
   * Body: { document_ids }
   */
  bulkDownload: async (documentIds = [], zipName = 'documents_bundle.zip') => {
    const res = await api.post(
      '/documents/bulk-download',
      { document_ids: documentIds },
      { responseType: 'blob' }
    );
    const blobUrl = window.URL.createObjectURL(new Blob([res.data], { type: 'application/zip' }));
    const link = document.createElement('a');
    link.href = blobUrl;
    link.setAttribute('download', zipName);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(blobUrl);
  },

  /**
   * Global Search across Drive
   * GET /documents/search?query=...&campus_id=...
   */
  search: async (query, campusId = null) => {
    const params = { query };
    if (campusId && campusId !== 'all') params.campus_id = campusId;
    try {
      const res = await api.get('/documents/search', { params });
      return res.data;
    } catch (err) {
      if (params.campus_id && (err?.response?.status === 500 || err?.response?.status === 400)) {
        delete params.campus_id;
        const retryRes = await api.get('/documents/search', { params });
        return retryRes.data;
      }
      throw err;
    }
  },

  /**
   * Delete file (soft-delete document)
   * DELETE /documents/{document_id}
   */
  deleteFile: async (documentId) => {
    const res = await api.delete(`/documents/${documentId}`);
    return res.data;
  },

  /**
   * Single Folder Count & Stats
   * GET /documents/folders/{folder_id}/files-count (Alias: /documents/folders/{folder_id}/count)
   */
  getFolderCount: async (folderId) => {
    const res = await api.get(`/documents/folders/${folderId}/files-count`);
    return res.data;
  },

  /**
   * Query / List Counts across folders
   * GET /documents/folders/files-count?parent_folder_id=...&campus_id=...&folder_id=...
   */
  getFoldersCounts: async ({ parentFolderId = null, campusId = null, folderId = null } = {}) => {
    const params = {};
    if (parentFolderId !== undefined && parentFolderId !== null) params.parent_folder_id = parentFolderId;
    if (campusId && campusId !== 'all') params.campus_id = campusId;
    if (folderId) params.folder_id = folderId;
    try {
      const res = await api.get('/documents/folders/files-count', { params });
      return res.data;
    } catch (err) {
      if (params.campus_id && (err?.response?.status === 500 || err?.response?.status === 400)) {
        delete params.campus_id;
        const retryRes = await api.get('/documents/folders/files-count', { params });
        return retryRes.data;
      }
      throw err;
    }
  },

  /**
   * Folder Details
   * GET /documents/folders/{folder_id}
   */
  getFolderDetails: async (folderId) => {
    const res = await api.get(`/documents/folders/${folderId}`);
    return res.data;
  },

  // Aliases for seamless compatibility
  getFolderStats: (folderId) => documentsApi.getFolderCount(folderId),
  listFolderCounts: (params) => documentsApi.getFoldersCounts(params),
  moveDocument: (documentId, targetFolderId) => documentsApi.moveFile(documentId, targetFolderId),
  renameDocument: (documentId, documentName) => documentsApi.renameFile(documentId, documentName),
  copyDocument: (documentId, targetFolderId = null, newName = null) => documentsApi.copyFile(documentId, targetFolderId, newName),
  bulkDownloadZip: (documentIds = [], zipName = 'documents_bundle.zip') => documentsApi.bulkDownload(documentIds, zipName),
};
