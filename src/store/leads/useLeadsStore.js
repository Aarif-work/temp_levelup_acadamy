import { create } from 'zustand';
import api from '../../utils/api';

// Purge any legacy mock leads from previous localStorage cache
if (typeof window !== 'undefined' && window.localStorage) {
  try {
    window.localStorage.removeItem('leads-storage');
  } catch {
    // Ignore localStorage access issues
  }
}

export const useLeadsStore = create((set) => ({
  leads: [],
  activeCount: 0,
  archivedCount: 0,
  totalCount: 0,
  totalPages: 1,
  currentPage: 1,
  isLoading: false,
  error: null,

  fetchLeads: async (campusId, filters = {}) => {
    set({ isLoading: true, error: null });
    try {
      const params = {};
      if (campusId && campusId !== 'all') {
        params.campus_id = campusId;
      }
      if (filters.status && filters.status !== 'All') {
        params.status = filters.status;
      }
      if (filters.search) {
        params.search = filters.search;
      }
      if (filters.archived !== undefined) {
        params.archived = filters.archived;
      }
      if (filters.page) {
        params.page = filters.page;
      }
      if (filters.limit) {
        params.limit = filters.limit;
      }

      const res = await api.get('/leads', { params });
      const data = res.data || {};
      
      set({
        leads: data.leads || [],
        activeCount: data.active_count ?? 0,
        archivedCount: data.archived_count ?? 0,
        totalCount: data.total_count ?? (data.leads ? data.leads.length : 0),
        totalPages: data.total_pages ?? 1,
        currentPage: data.page ?? 1,
        isLoading: false
      });
      return data;
    } catch (err) {
      console.error('Failed to fetch parent leads:', err);
      set({ error: err.message || 'Failed to load leads', isLoading: false });
      return { leads: [] };
    }
  },

  upsertLead: async (leadData) => {
    try {
      const res = await api.post('/leads/upsert', leadData);
      const savedLead = res.data;

      set((state) => {
        const index = state.leads.findIndex(l => (l.id === savedLead.id || l.lead_id === savedLead.lead_id));
        let updatedLeads;
        if (index >= 0) {
          updatedLeads = [...state.leads];
          updatedLeads[index] = { ...updatedLeads[index], ...savedLead };
        } else {
          updatedLeads = [savedLead, ...state.leads];
        }

        const activeCount = updatedLeads.filter(l => !l.archived).length;
        const archivedCount = updatedLeads.filter(l => l.archived).length;

        return { leads: updatedLeads, activeCount, archivedCount };
      });
      return savedLead;
    } catch (err) {
      console.error('Failed to update lead engagement:', err);
      throw err;
    }
  },

  archiveLead: async (id) => {
    try {
      const res = await api.patch(`/leads/${id}/archive`);
      const updated = res.data;

      set((state) => {
        const updatedLeads = state.leads.map(l => (l.id === id || l.lead_id === id ? { ...l, archived: true } : l));
        const activeCount = updatedLeads.filter(l => !l.archived).length;
        const archivedCount = updatedLeads.filter(l => l.archived).length;
        return { leads: updatedLeads, activeCount, archivedCount };
      });
      return updated;
    } catch (err) {
      console.error('Failed to archive lead:', err);
      throw err;
    }
  },

  unarchiveLead: async (id) => {
    try {
      const res = await api.patch(`/leads/${id}/unarchive`);
      const updated = res.data;

      set((state) => {
        const updatedLeads = state.leads.map(l => (l.id === id || l.lead_id === id ? { ...l, archived: false } : l));
        const activeCount = updatedLeads.filter(l => !l.archived).length;
        const archivedCount = updatedLeads.filter(l => l.archived).length;
        return { leads: updatedLeads, activeCount, archivedCount };
      });
      return updated;
    } catch (err) {
      console.error('Failed to unarchive lead:', err);
      throw err;
    }
  }
}));
