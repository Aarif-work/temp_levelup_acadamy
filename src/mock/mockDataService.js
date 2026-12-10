import usersData from './users.json';
import campusesData from './campuses.json';
import studentsData from './students.json';
import teachersData from './teachers.json';
import campsData from './camps.json';
import beltsData from './belts.json';
import beltClassesData from './belt_classes.json';
import partnershipsData from './partnerships.json';
import attendanceData from './attendance.json';
import reportsData from './reports.json';
import weeklySchedulesData from './weekly_schedules.json';
import notificationsData from './notifications.json';

const STORAGE_KEY = 'levelup_academy_mock_db_v1';

const initialDb = {
  users: usersData,
  campuses: campusesData,
  students: studentsData,
  teachers: teachersData,
  camps: campsData,
  belts: beltsData,
  belt_classes: beltClassesData,
  partnerships: partnershipsData,
  attendance: attendanceData,
  reports: reportsData,
  weekly_schedules: weeklySchedulesData,
  notifications: notificationsData,
};

function loadDb() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return { ...structuredClone(initialDb), ...JSON.parse(raw) };
    }
  } catch {
    // Fallback to initialDb
  }
  return structuredClone(initialDb);
}

let db = loadDb();
const listeners = new Set();

function saveDb() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors
  }
  listeners.forEach((fn) => fn(db));
}

export const mockDataService = {
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  reset() {
    db = structuredClone(initialDb);
    saveDb();
    return db;
  },

  getAll(collection, filterFn = null) {
    const items = db[collection] || [];
    return filterFn ? items.filter(filterFn) : [...items];
  },

  getById(collection, id) {
    const items = db[collection] || [];
    return items.find((item) => String(item.id) === String(id) || String(item.campus_id) === String(id) || String(item.camp_id) === String(id)) || null;
  },

  create(collection, payload) {
    if (!db[collection]) db[collection] = [];
    const newItem = {
      id: payload.id || `${collection.slice(0, 3)}-${Date.now()}`,
      ...payload,
    };
    db[collection] = [newItem, ...db[collection]];
    saveDb();
    return newItem;
  },

  update(collection, id, updates) {
    if (!db[collection]) return null;
    let updated = null;
    db[collection] = db[collection].map((item) => {
      if (String(item.id) === String(id) || String(item.campus_id) === String(id) || String(item.camp_id) === String(id)) {
        updated = { ...item, ...updates };
        return updated;
      }
      return item;
    });
    if (updated) saveDb();
    return updated;
  },

  remove(collection, id) {
    if (!db[collection]) return false;
    const before = db[collection].length;
    db[collection] = db[collection].filter(
      (item) => String(item.id) !== String(id) && String(item.campus_id) !== String(id) && String(item.camp_id) !== String(id)
    );
    const removed = db[collection].length < before;
    if (removed) saveDb();
    return removed;
  },

  getDashboardStats(campusId = null) {
    const byCampus = (item) => !campusId || campusId === 'all' || String(item.campusId || item.campus_id) === String(campusId);

    const students = this.getAll('students', byCampus);
    const teachers = this.getAll('teachers', byCampus);
    const camps = this.getAll('camps', byCampus);
    const beltClasses = this.getAll('belt_classes', byCampus);
    const partnerships = this.getAll('partnerships', byCampus);
    const attendance = this.getAll('attendance', byCampus);
    const reports = this.getAll('reports', byCampus);
    const notifications = this.getAll('notifications', byCampus);

    const presentCount = attendance.filter((a) => a.status === 'present' || a.status === 'late').length;
    const attendanceRate = attendance.length > 0 ? Math.round((presentCount / attendance.length) * 100) : 0;

    return {
      totalStudents: students.length,
      activeStudents: students.filter((s) => s.status === 'active').length,
      totalTeachers: teachers.length,
      totalCamps: camps.length,
      activeCamps: camps.filter((c) => c.status === 'active').length,
      totalBeltClasses: beltClasses.length,
      totalPartnerships: partnerships.length,
      totalReports: reports.length,
      attendanceRate,
      unreadNotifications: notifications.filter((n) => !n.read).length,
    };
  },
};
