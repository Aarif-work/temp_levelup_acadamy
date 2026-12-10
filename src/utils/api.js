import { mockDataService } from '../mock/mockDataService';

const resolveCollection = (url = '') => {
  const clean = url.split('?')[0].toLowerCase();
  if (clean.includes('campus')) return 'campuses';
  if (clean.includes('student')) return 'students';
  if (clean.includes('teacher')) return 'teachers';
  if (clean.includes('belt-class') || clean.includes('belt_class')) return 'belt_classes';
  if (clean.includes('belt')) return 'belts';
  if (clean.includes('partnership')) return 'partnerships';
  if (clean.includes('attendance')) return 'attendance';
  if (clean.includes('report')) return 'reports';
  if (clean.includes('schedule')) return 'weekly_schedules';
  if (clean.includes('notification')) return 'notifications';
  if (clean.includes('camp')) return 'camps';
  if (clean.includes('user')) return 'users';
  if (clean.includes('lead')) return 'students';
  if (clean.includes('task')) return 'notifications';
  if (clean.includes('feedback')) return 'reports';
  if (clean.includes('doc')) return 'reports';
  if (clean.includes('finance') || clean.includes('expense') || clean.includes('spend')) return 'camps';
  if (clean.includes('marketing')) return 'reports';
  if (clean.includes('log') || clean.includes('bounced')) return 'notifications';
  return null;
};

const extractId = (url = '') => {
  const parts = url.split('?')[0].split('/').filter(Boolean);
  const last = parts[parts.length - 1];
  return last && !['list', 'all', 'active', 'stats', 'dashboard'].includes(last) ? last : null;
};

export const API_BASE_URL = '';

const ok = (data) => Promise.resolve({ data, status: 200, statusText: 'OK' });

const api = {
  get: async (url, config = {}) => {
    const clean = url.split('?')[0].toLowerCase();
    if (clean.includes('dashboard') || clean.includes('stats')) {
      const campusId = config?.params?.campusId || config?.params?.campus_id || null;
      return ok(mockDataService.getDashboardStats(campusId));
    }
    const collection = resolveCollection(url);
    if (!collection) return ok([]);
    const id = extractId(url);
    if (id && !['campuses', 'students', 'teachers', 'camps', 'belts', 'belt_classes', 'partnerships', 'attendance', 'reports', 'weekly_schedules', 'notifications', 'users'].includes(id)) {
      const item = mockDataService.getById(collection, id);
      if (item) return ok(item);
    }
    return ok(mockDataService.getAll(collection));
  },

  post: async (url, body = {}) => {
    const clean = url.split('?')[0].toLowerCase();
    if (clean.includes('/auth/login')) {
      const users = mockDataService.getAll('users');
      const email = body instanceof URLSearchParams ? body.get('username') : body?.email || body?.username;
      const password = body instanceof URLSearchParams ? body.get('password') : body?.password;
      const matched = users.find((u) => u.email.toLowerCase() === String(email).toLowerCase() && u.password === password);
      if (!matched) {
        return Promise.reject({ response: { status: 401, data: { detail: 'Invalid credentials' } } });
      }
      const payload = btoa(JSON.stringify({
        sub: matched.id,
        id: matched.id,
        email: matched.email,
        name: matched.name,
        role: matched.role,
        campusIds: matched.campusIds || [],
        exp: 9999999999,
      }));
      return ok({ access_token: `mock.${payload}.sig`, token_type: 'bearer', user: matched });
    }
    const collection = resolveCollection(url);
    if (!collection) return ok({ success: true });
    return ok(mockDataService.create(collection, body));
  },

  put: async (url, body = {}) => {
    const collection = resolveCollection(url);
    const id = extractId(url) || body?.id;
    if (!collection || !id) return ok(body);
    return ok(mockDataService.update(collection, id, body));
  },

  patch: async (url, body = {}) => {
    const collection = resolveCollection(url);
    const id = extractId(url) || body?.id;
    if (!collection || !id) return ok(body);
    return ok(mockDataService.update(collection, id, body));
  },

  delete: async (url) => {
    const collection = resolveCollection(url);
    const id = extractId(url);
    if (!collection || !id) return ok({ success: true });
    return ok({ success: mockDataService.remove(collection, id) });
  },

  interceptors: {
    request: { use: () => {} },
    response: { use: () => {} },
  },
};

export default api;
