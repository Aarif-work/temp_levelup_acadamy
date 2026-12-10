import api from '../utils/api';

/**
 * Service for fetching TapTime Report data
 */
export const tapTimeService = {
  /**
   * Fetch TapTime Report by company identifier and date range
   * GET /taptime/report?company_identifier=...&start_date=...&end_date=...
   * 
   * @param {Object} params
   * @param {string} params.company_identifier - "sammamish" or "lynnwood" (or campus ID)
   * @param {string} params.start_date - "YYYY-MM-DD"
   * @param {string} params.end_date - "YYYY-MM-DD"
   * @returns {Promise<Object>} Response data { status, data: [...] }
   */
  getReport: async ({ company_identifier, campus_id, start_date, end_date, type, search, pin, emp_id, summary }) => {
    const params = {};
    if (campus_id) params.campus_id = campus_id;
    if (company_identifier) params.company_identifier = company_identifier;
    if (start_date) params.start_date = start_date;
    if (end_date) params.end_date = end_date;
    if (type) params.type = type;
    if (search) params.search = search;
    if (pin) params.pin = pin;
    if (emp_id) params.emp_id = emp_id;
    if (summary) params.summary = true;

    const response = await api.get('/taptime/report', { params });
    return response.data;
  },

  getSummary: async ({ company_identifier, campus_id, start_date, end_date, type, search }) => {
    const params = {};
    if (campus_id) params.campus_id = campus_id;
    if (company_identifier) params.company_identifier = company_identifier;
    if (start_date) params.start_date = start_date;
    if (end_date) params.end_date = end_date;
    if (type) params.type = type;
    if (search) params.search = search;

    const response = await api.get('/taptime/summary', { params });
    return response.data;
  },

  /**
   * Fetch Current Salary Report
   * GET /salary-report/current?campus_id=...
   */
  getCurrentSalaryReport: async ({ company_id, campus_id } = {}) => {
    const params = {};
    if (campus_id) params.campus_id = campus_id;
    if (company_id) params.company_id = company_id;
    const response = await api.get('/salary-report/current', { params });
    return response.data;
  },

  /**
   * Fetch Salary History periods
   * GET /salary-report/history?campus_id=...
   */
  getSalaryHistory: async ({ company_id, campus_id } = {}) => {
    const params = {};
    if (campus_id) params.campus_id = campus_id;
    if (company_id) params.company_id = company_id;
    const response = await api.get('/salary-report/history', { params });
    return response.data;
  },

  /**
   * Fetch Salary Report for a specific period or backend preset
   * GET /salary-report/period?campus_id=...&start_date=YYYY-MM-DD&end_date=YYYY-MM-DD&period_type=...
   */
  getPeriodSalaryReport: async ({ company_id, campus_id, start_date, end_date, period_type } = {}) => {
    const params = {};
    if (campus_id) params.campus_id = campus_id;
    if (company_id) params.company_id = company_id;
    if (period_type) params.period_type = period_type;
    if (start_date) params.start_date = start_date;
    if (end_date) params.end_date = end_date;
    const response = await api.get('/salary-report/period', { params });
    return response.data;
  },
};
