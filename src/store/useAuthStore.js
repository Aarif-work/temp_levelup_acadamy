import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ROLES } from '../types';
import api from '../utils/api';
import { superAdminService } from '../pages/super-admin/services/superAdminApi';
import { parentApi } from '../pages/parent/services/parentApi';

const initialUsers = [
  {
    id: '2',
    email: 'teacher@school.com',
    password: 'teacher123',
    name: 'Sarah Mitchell',
    role: ROLES.TEACHER,
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=teacher',
  },
  {
    id: '3',
    email: 'parent@school.com',
    password: 'parent123',
    name: 'Michael Thompson',
    role: ROLES.PARENT,
    studentId: '1',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=parent',
  },
];

const parseJwt = (token) => {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      window.atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
};

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      accessToken: null,
      tokenType: null,
      users: initialUsers,

       login: async (email, password) => {
        let response;
        let loginError = null;

        // Try Admin/Teacher login only
        try {
          const params = new URLSearchParams();
          params.append('username', email);
          params.append('password', password);

          response = await api.post('/auth/login', params, {
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            skipGlobalErrorLogging: true,
          });
        } catch (err) {
          loginError = err;
        }

        if (loginError) {
          // Fallback to local mock users list
          const mockUser = (get().users?.length ? get().users : initialUsers).find(
            (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password
          );

          if (mockUser) {
            if (mockUser.role?.toLowerCase() === 'parent') {
              return {
                success: false,
                error: 'Parent accounts cannot access the Admin Portal.',
              };
            }
            const user = {
              id: mockUser.id,
              email: mockUser.email,
              name: mockUser.name,
              role: mockUser.role,
              avatar: mockUser.avatar,
            };
            set({
              user,
              isAuthenticated: true,
              accessToken: 'mock-token-' + mockUser.role.toLowerCase(),
              tokenType: 'bearer',
            });
            return { success: true };
          }

          if (loginError.response?.status !== 401) {
            console.error('Login error:', loginError);
          }
          return {
            success: false,
            error: loginError.response?.data?.detail || 'Login failed. Please check your credentials.',
          };
        }

        try {
          const { access_token, token_type } = response.data;
          const decoded = parseJwt(access_token);

          if (!decoded) {
            throw new Error('Failed to parse authentication token.');
          }          if (decoded.role?.toLowerCase() === 'parent') {
            return {
              success: false,
              error: 'Parent accounts cannot access the Admin Portal.',
            };
          }

          // Clear previous session's campus data before setting new user
          sessionStorage.removeItem("activeCampusId");
          sessionStorage.removeItem("activeCampusName");
          sessionStorage.removeItem("activeCampusNameSlug");
          sessionStorage.removeItem("activeCampId");
          sessionStorage.removeItem("activeBeltId");

          let campusIds = [];
          let campusId = '';
          let assignedClassIds = [];
          if (decoded.role === 'admin' || decoded.role === 'sub_director' || decoded.role === 'super_admin' || decoded.role === 'special_admin' || decoded.role === 'director' || decoded.role === 'group_admin' || decoded.role === 'owner') {
            try {
              const adminResponse = await api.get(`/admin-users/${decoded.id}`, {
                headers: { Authorization: `Bearer ${access_token}` }
              });
              const adminAssignedCampuses = adminResponse.data.assigned_campuses || adminResponse.data.campuses || [];
              const adminAssignedCampusIds = adminAssignedCampuses.map(c => String(c.campus_id || c.id)).filter(Boolean);
              const adminDirectCampusIds = adminResponse.data.campus_ids || adminResponse.data.campusIds || (adminResponse.data.campus_id ? [adminResponse.data.campus_id] : (adminResponse.data.campusId ? [adminResponse.data.campusId] : []));
              campusIds = [...new Set([...adminDirectCampusIds.map(String), ...adminAssignedCampusIds])];
              if (campusIds.length === 0) {
                const tokenCampusIds = decoded.campus_ids || decoded.campusIds || (decoded.campus_id || decoded.campusId ? [decoded.campus_id || decoded.campusId] : []);
                campusIds = tokenCampusIds.map(String).filter(Boolean);
              }
              campusId = adminResponse.data.campus_id || adminResponse.data.campusId || (campusIds[0] || '');
              assignedClassIds = adminResponse.data.assigned_class_ids || [];
            } catch (err) {
              console.error('Failed to load user campus details during login:', err);
              const tokenCampusIds = decoded.campus_ids || decoded.campusIds || (decoded.campus_id || decoded.campusId ? [decoded.campus_id || decoded.campusId] : []);
              campusIds = tokenCampusIds.map(String).filter(Boolean);
              campusId = campusIds[0] || '';
            }
          } else if (decoded.role === 'teacher') {
            try {
              const teacherResponse = await api.get(`/admin-users/${decoded.id}`, {
                headers: { Authorization: `Bearer ${access_token}` }
              });
              
              const assignedCampuses = teacherResponse.data.assigned_campuses || [];
              const assignedBelts = teacherResponse.data.assigned_belts || [];
              
              // Also check direct campus_ids field as fallback
              const directCampusIds = teacherResponse.data.campus_ids || teacherResponse.data.campusIds || [];
              const assignedCampusIds = assignedCampuses.map(c => String(c.campus_id)).filter(Boolean);
              
              campusIds = [...new Set([...directCampusIds.map(String), ...assignedCampusIds])];
              if (campusIds.length === 0) {
                const tokenCampusIds = decoded.campus_ids || decoded.campusIds || (decoded.campus_id || decoded.campusId ? [decoded.campus_id || decoded.campusId] : []);
                campusIds = tokenCampusIds.map(String).filter(Boolean);
              }
              campusId = campusIds[0] || '';
              
              const beltClassIds = assignedBelts.map(b => b.class_id || b.classId).filter(Boolean);
              const extraClassIds = teacherResponse.data.assigned_belt_class_ids || teacherResponse.data.assignedBeltClassIds || [];
              assignedClassIds = [...new Set([...beltClassIds, ...extraClassIds])];
            } catch (err) {
              console.error('Failed to load teacher campus details during login:', err);
              const tokenCampusIds = decoded.campus_ids || decoded.campusIds || (decoded.campus_id || decoded.campusId ? [decoded.campus_id || decoded.campusId] : []);
              campusIds = tokenCampusIds.map(String).filter(Boolean);
              campusId = campusIds[0] || '';
            }
          }

          // Dynamically build user object from token
          const user = {
            id: String(decoded.id),
            email: decoded.sub,
            name: decoded.sub.split('@')[0],
            role: decoded.role,
            campusIds,
            campus_ids: campusIds,
            campusId,
            campus_id: campusId,
            assignedClassIds,
            assigned_class_ids: assignedClassIds,
            avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${decoded.sub}`,
          };

          // If single campus assigned to a teacher, pre-cache activeCampusId so single-campus teacher goes straight to it
          if (decoded.role === 'teacher' && campusIds.length === 1 && campusIds[0] !== 'all') {
            sessionStorage.setItem("activeCampusId", String(campusIds[0]));
          } else {
            // For admins/directors/sub-directors/multi-campus users, clear previous session so Login routes to /campus
            sessionStorage.removeItem("activeCampusId");
            sessionStorage.removeItem("activeCampusName");
            sessionStorage.removeItem("activeCampusNameSlug");
          }

          // Store token and user info
          set({
            user,
            isAuthenticated: true,
            accessToken: access_token,
            tokenType: token_type,
          });

          return { success: true };
        } catch (error) {
          console.error('Processing token error:', error);
          return {
            success: false,
            error: 'Failed to process login token.',
          };
        }
      },

      googleLogin: async (googleUser) => {
        try {
          const idToken = await googleUser.getIdToken();
          
          // Send Firebase/Google ID token to FastAPI backend /auth/google
          const response = await api.post('/auth/google', { id_token: idToken });
          const { access_token, token_type } = response.data;
          const decoded = parseJwt(access_token);

          if (!decoded) {
            throw new Error('Failed to parse backend authentication token.');
          }

          if (decoded.role?.toLowerCase() === 'parent') {
            return {
              success: false,
              error: 'Parent accounts cannot access the Admin Portal.',
            };
          }

          // Clear previous session's campus data before setting new user
          sessionStorage.removeItem("activeCampusId");
          sessionStorage.removeItem("activeCampusName");
          sessionStorage.removeItem("activeCampusNameSlug");
          sessionStorage.removeItem("activeCampId");
          sessionStorage.removeItem("activeBeltId");

          let campusIds = [];
          let campusId = '';
          let assignedClassIds = [];

          if (decoded.role === 'admin' || decoded.role === 'sub_director' || decoded.role === 'super_admin' || decoded.role === 'special_admin' || decoded.role === 'director' || decoded.role === 'group_admin' || decoded.role === 'owner') {
            try {
              const adminResponse = await api.get(`/admin-users/${decoded.id}`, {
                headers: { Authorization: `Bearer ${access_token}` }
              });
              const adminAssignedCampuses = adminResponse.data.assigned_campuses || adminResponse.data.campuses || [];
              const adminAssignedCampusIds = adminAssignedCampuses.map(c => String(c.campus_id || c.id)).filter(Boolean);
              const adminDirectCampusIds = adminResponse.data.campus_ids || adminResponse.data.campusIds || (adminResponse.data.campus_id ? [adminResponse.data.campus_id] : (adminResponse.data.campusId ? [adminResponse.data.campusId] : []));
              campusIds = [...new Set([...adminDirectCampusIds.map(String), ...adminAssignedCampusIds])];
              if (campusIds.length === 0) {
                const tokenCampusIds = decoded.campus_ids || decoded.campusIds || (decoded.campus_id || decoded.campusId ? [decoded.campus_id || decoded.campusId] : []);
                campusIds = tokenCampusIds.map(String).filter(Boolean);
              }
              campusId = adminResponse.data.campus_id || adminResponse.data.campusId || (campusIds[0] || '');
              assignedClassIds = adminResponse.data.assigned_class_ids || [];
            } catch (err) {
              console.error('Failed to load user campus details during Google login:', err);
              const tokenCampusIds = decoded.campus_ids || decoded.campusIds || (decoded.campus_id || decoded.campusId ? [decoded.campus_id || decoded.campusId] : []);
              campusIds = tokenCampusIds.map(String).filter(Boolean);
              campusId = campusIds[0] || '';
            }
          } else if (decoded.role === 'teacher') {
            try {
              const teacherResponse = await api.get(`/admin-users/${decoded.id}`, {
                headers: { Authorization: `Bearer ${access_token}` }
              });
              const assignedCampuses = teacherResponse.data.assigned_campuses || [];
              const assignedBelts = teacherResponse.data.assigned_belts || [];
              const directCampusIds = teacherResponse.data.campus_ids || teacherResponse.data.campusIds || [];
              const assignedCampusIds = assignedCampuses.map(c => String(c.campus_id)).filter(Boolean);
              campusIds = [...new Set([...directCampusIds.map(String), ...assignedCampusIds])];
              if (campusIds.length === 0) {
                const tokenCampusIds = decoded.campus_ids || decoded.campusIds || (decoded.campus_id || decoded.campusId ? [decoded.campus_id || decoded.campusId] : []);
                campusIds = tokenCampusIds.map(String).filter(Boolean);
              }
              campusId = campusIds[0] || '';
              const beltClassIds = assignedBelts.map(b => b.class_id || b.classId).filter(Boolean);
              const extraClassIds = teacherResponse.data.assigned_belt_class_ids || teacherResponse.data.assignedBeltClassIds || [];
              assignedClassIds = [...new Set([...beltClassIds, ...extraClassIds])];
            } catch (err) {
              console.error('Failed to load teacher campus details during Google login:', err);
              const tokenCampusIds = decoded.campus_ids || decoded.campusIds || (decoded.campus_id || decoded.campusId ? [decoded.campus_id || decoded.campusId] : []);
              campusIds = tokenCampusIds.map(String).filter(Boolean);
              campusId = campusIds[0] || '';
            }
          }

          const user = {
            id: String(decoded.id),
            email: decoded.sub || googleUser.email,
            name: googleUser.displayName || (decoded.sub ? decoded.sub.split('@')[0] : 'User'),
            role: decoded.role,
            avatar: googleUser.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${googleUser.email}`,
            campusIds,
            campus_ids: campusIds,
            campusId,
            campus_id: campusId,
            assignedClassIds,
            assigned_class_ids: assignedClassIds,
          };

          // If single campus assigned to a teacher, pre-cache activeCampusId so single-campus teacher goes straight to it
          if (decoded.role === 'teacher' && campusIds.length === 1 && campusIds[0] !== 'all') {
            sessionStorage.setItem("activeCampusId", String(campusIds[0]));
          } else {
            // For admins/directors/sub-directors/multi-campus users, clear previous session so Login routes to /campus
            sessionStorage.removeItem("activeCampusId");
            sessionStorage.removeItem("activeCampusName");
            sessionStorage.removeItem("activeCampusNameSlug");
          }

          set({
            user,
            isAuthenticated: true,
            accessToken: access_token,
            tokenType: token_type || 'bearer',
          });

          return { success: true, user };
        } catch (err) {
          console.error('Google login store error:', err);
          return {
            success: false,
            error: err.response?.data?.detail || err.message || 'Google authentication failed.',
          };
        }
      },


      directAccessLogin: async (username, password, campId, reportDate, className, logId) => {
        try {
          const payload = {
            username,
            password,
            camp_id: String(campId),
            report_date: reportDate,
            camp_name: className,
          };
          if (logId) {
            payload.log_id = String(logId);
          }
          const response = await api.post('/parent-portal/reports/direct-access', payload);

          const { access_token, token_type, report, parent_id, report_id } = response.data;
          
          if (access_token) {
            const decoded = parseJwt(access_token);
            const user = {
              id: parent_id || (decoded ? String(decoded.id) : 'parent'),
              email: username,
              name: username.split('@')[0],
              role: decoded ? decoded.role : ROLES.PARENT,
              avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(username)}`,
              verifiedClassId: String(campId),
              verifiedClassName: String(className),
              verifiedDate: reportDate,
              currentReport: report,
              currentReportId: report_id,
            };

            set({
              user,
              isAuthenticated: true,
              accessToken: access_token,
              tokenType: token_type || 'bearer',
            });
          }

          return { success: true, report, parentId: parent_id, reportId: report_id };
        } catch (error) {
          console.error('Direct access login error:', error);
          const detail = error.response?.data?.detail;
          let errMsg = 'Direct access verification failed. Please check your credentials.';
          if (typeof detail === 'string') {
            errMsg = detail;
          } else if (Array.isArray(detail)) {
            errMsg = detail.map(e => e.msg || JSON.stringify(e)).join(', ');
          } else if (detail && typeof detail === 'object') {
            errMsg = detail.message || JSON.stringify(detail);
          }
          return {
            success: false,
            error: errMsg,
          };
        }
      },

      weeklyReportDirectAccessLogin: async (username, password, campId, logId) => {
        try {
          const payload = {
            username,
            password,
            camp_id: String(campId),
          };
          if (logId) {
            payload.log_id = String(logId);
          }
          const response = await api.post('/parent-portal/weekly-reports/direct-access', payload);

          const { access_token, token_type, weekly_report, parent_id, weekly_report_id, student_comments } = response.data;

          if (!weekly_report) {
            return {
              success: false,
              error: "Access forbidden. Your child is not enrolled in this camp session."
            };
          }
          
          if (access_token) {
            const decoded = parseJwt(access_token);
            const user = {
              id: parent_id || (decoded ? String(decoded.id) : 'parent'),
              email: username,
              name: username.split('@')[0],
              role: decoded ? decoded.role : ROLES.PARENT,
              avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(username)}`,
              verifiedClassId: String(campId),
              currentWeeklyReport: weekly_report,
              currentWeeklyReportId: weekly_report_id,
              studentComments: student_comments || [],
            };

            set({
              user,
              isAuthenticated: true,
              accessToken: access_token,
              tokenType: token_type || 'bearer',
            });
          }

          return { 
            success: true, 
            weeklyReport: weekly_report, 
            parentId: parent_id, 
            weeklyReportId: weekly_report_id,
            studentComments: student_comments || []
          };
        } catch (error) {
          console.error('Weekly report direct access login error:', error);
          const detail = error.response?.data?.detail;
          let errMsg = 'Direct access verification failed. Please check your credentials.';
          if (typeof detail === 'string') {
            errMsg = detail;
          } else if (Array.isArray(detail)) {
            errMsg = detail.map(e => e.msg || JSON.stringify(e)).join(', ');
          } else if (detail && typeof detail === 'object') {
            errMsg = detail.message || JSON.stringify(detail);
          }
          return {
            success: false,
            error: errMsg,
          };
        }
      },
      googleDirectAccessLogin: async (googleUser, campId, reportDate, className, logId) => {
        try {
          const idToken = await googleUser.getIdToken();
          const loginRes = await api.post('/auth/google', { id_token: idToken });
          const token = loginRes.data?.access_token;
          if (!token) throw new Error("Google authentication failed.");

          const decoded = parseJwt(token);
          const role = decoded?.role || loginRes.data?.role || loginRes.data?.user?.role;
          const isStaff = role === 'super_admin' || role === 'admin' || role === 'sub_director' || role === 'special_admin' || role === 'director' || role === 'group_admin' || role === 'owner' || role === 'teacher';

          if (isStaff) {
            let targetReport = null;
            let targetReportId = null;
            if (campId && reportDate) {
              try {
                const repRes = await api.get(`/camp-reports/camps/${campId}/reports/${reportDate}`, {
                  headers: { Authorization: `Bearer ${token}` },
                  params: logId ? { log_id: logId } : undefined
                }).catch(() => null);
                if (repRes?.data) {
                  targetReport = repRes.data;
                  targetReportId = repRes.data.report_id || repRes.data.id;
                }
              } catch {
                // Ignore
              }
            }

            const user = {
              id: decoded?.id || loginRes.data?.user?.id || 'staff',
              email: googleUser.email,
              name: googleUser.displayName || loginRes.data?.user?.name || googleUser.email.split('@')[0],
              role: ROLES.PARENT,
              originalRole: role,
              avatar: googleUser.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${googleUser.email}`,
              verifiedClassId: String(campId || ''),
              verifiedClassName: String(className || ''),
              verifiedDate: reportDate,
              currentReport: targetReport,
              currentReportId: targetReportId,
            };

            set({
              user,
              isAuthenticated: true,
              accessToken: token,
              tokenType: loginRes.data?.token_type || 'bearer',
            });

            return { success: true, report: targetReport, reportId: targetReportId };
          }

          const dashRes = await api.get('/parent-portal/dashboard', {
            headers: { Authorization: `Bearer ${token}` },
          });

          const children = dashRes.data?.children || [];
          let targetReport = null;
          let targetReportId = null;
          let parentId = dashRes.data?.parent_id || 'parent';
          let targetCampId = campId;
          // If campId is a placeholder (like "1") or not yet resolved, try resolving from dashboard
          for (const child of children) {
            for (const camp of (child.camps || [])) {
              if (String(camp.camp_id) === String(campId) || 
                  (className && camp.camp_name?.toLowerCase() === className.toLowerCase()) ||
                  (className && camp.camp_name?.replace(/-/g, ' ').toLowerCase() === className.replace(/-/g, ' ').toLowerCase())) {
                targetCampId = camp.camp_id;
                break;
              }
            }
            if (targetCampId && targetCampId !== campId) break;
          }

          // Fetch full daily activities report directly from the parent portal reports endpoint
          try {
            const repRes = await api.get(`/parent-portal/camps/${targetCampId}/reports/${reportDate}`, {
              headers: { Authorization: `Bearer ${token}` },
              params: logId ? { log_id: logId } : undefined
            }).catch(() => null);
            if (repRes?.data) {
              targetReport = repRes.data;
              targetReportId = repRes.data.report_id || repRes.data.id;
            }
          } catch {
            // Ignore
          }

          // Fallback: Check dashboard children list
          if (!targetReport) {
            for (const child of children) {
              for (const camp of (child.camps || [])) {
                if (String(camp.camp_id) === String(targetCampId) || 
                    (className && camp.camp_name?.toLowerCase() === className.toLowerCase())) {
                  for (const dRep of (camp.daily_reports || [])) {
                    if (dRep.date === reportDate || dRep.report_date === reportDate) {
                      targetReport = dRep;
                      targetReportId = dRep.report_id || dRep.id;
                      break;
                    }
                  }
                }
                if (targetReport) break;
              }
              if (targetReport) break;
            }
          }

          if (!targetReport) {
             return { success: false, error: "Access forbidden. Report not found in your account." };
          }
          
          const user = {
            id: parentId,
            email: googleUser.email,
            name: googleUser.displayName || googleUser.email.split('@')[0],
            role: decoded?.role || ROLES.PARENT,
            avatar: googleUser.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${googleUser.email}`,
            verifiedClassId: String(targetCampId || campId),
            verifiedClassName: String(className),
            verifiedDate: reportDate,
            currentReport: targetReport,
            currentReportId: targetReportId,
          };
          
          set({
            user,
            isAuthenticated: true,
            accessToken: token,
            tokenType: 'bearer',
          });
          
          return { success: true, report: targetReport, parentId: parentId, reportId: targetReportId };
        } catch (error) {
          console.error('Google Direct access login error:', error);
          return { success: false, error: error.response?.data?.detail || error.message || 'Google verification failed.' };
        }
      },

      googleWeeklyReportDirectAccess: async (googleUser, campId, logId) => {
        try {
          const idToken = await googleUser.getIdToken();
          const loginRes = await api.post('/auth/google', { id_token: idToken });
          const token = loginRes.data?.access_token;
          if (!token) throw new Error("Google authentication failed.");

          const decoded = parseJwt(token);
          const role = decoded?.role || loginRes.data?.role || loginRes.data?.user?.role;
          const isStaff = role === 'super_admin' || role === 'admin' || role === 'sub_director' || role === 'special_admin' || role === 'director' || role === 'group_admin' || role === 'owner' || role === 'teacher';

          const weeklyRes = await api.get(`/weekly-reports/camp/${campId}`, {
            headers: { Authorization: `Bearer ${token}` },
            params: logId ? { log_id: logId } : undefined,
            skipGlobalErrorLogging: true
          }).catch(() => null);

          const weekly_report = weeklyRes?.data?.weekly_report || weeklyRes?.data;
          if (!weekly_report && !isStaff) {
            return { success: false, error: "Access forbidden. Your child is not enrolled in this camp session." };
          }

          const parent_id = weeklyRes?.data?.parent_id || (isStaff ? (decoded?.id || 'staff') : 'parent');
          const weekly_report_id = weeklyRes?.data?.weekly_report_id || weekly_report?.id || weekly_report?.weekly_report_id || null;
          const user = {
            id: parent_id,
            email: googleUser.email,
            name: googleUser.displayName || googleUser.email.split('@')[0],
            role: ROLES.PARENT,
            originalRole: isStaff ? role : ROLES.PARENT,
            avatar: googleUser.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${googleUser.email}`,
            verifiedClassId: String(campId),
            currentReport: weekly_report,
            currentReportId: weekly_report_id,
          };

          set({
            user,
            isAuthenticated: true,
            accessToken: token,
            tokenType: 'bearer',
          });

          return { success: true, weeklyReport: weekly_report, parentId: parent_id, weeklyReportId: weekly_report_id };
        } catch (error) {
          console.error('Google Weekly report direct access login error:', error);
          return { success: false, error: error.response?.data?.detail || error.message || 'Google verification failed.' };
        }
      },


      fetchParentDashboardReports: async (username, password) => {
        return parentApi.fetchParentOrStudentReports(username, password);
      },

      logout: () => {
        sessionStorage.removeItem("activeCampusId");
        sessionStorage.removeItem("activeCampusName");
        sessionStorage.removeItem("activeCampusNameSlug");
        sessionStorage.removeItem("activeCampId");
        sessionStorage.removeItem("activeBeltId");
        set({
          user: null,
          isAuthenticated: false,
          accessToken: null,
          tokenType: null,
        });
      },

      fetchUsers: async (role = undefined, force = false) => {
        try {
          if (get().isFetchingUsers) return;
          if (!force && get().users && get().users.length > 0 && get().users !== initialUsers) return;
          set({ isFetchingUsers: true });
          
          const filterParams = {};
          if (role) {
            filterParams.role = role;
          }
          const data = await superAdminService.getAdminUsers(filterParams);
          const mappedUsers = data.map(u => {
            const uAssignedCampuses = u.assigned_campuses || [];
            const uAssignedCampusIds = uAssignedCampuses.map(c => String(c.campus_id)).filter(Boolean);
            const uDirectCampusIds = u.campus_ids || u.campusIds || (u.campus_id || u.campusId ? [u.campus_id || u.campusId] : []);
            const combinedCampusIds = [...new Set([...uDirectCampusIds.map(String), ...uAssignedCampusIds])];
            
            return {
              id: String(u.admin_id || u.id || u.user_id || ''),
              name: u.admin_name || u.name || u.full_name || u.username || u.email || 'Admin',
              email: u.admin_email || u.email || u.user_email || '',
              role: u.role || 'Unknown',
              campusIds: combinedCampusIds,
              campus_ids: combinedCampusIds,
              campusId: u.campus_id || u.campusId || (combinedCampusIds[0]) || '',
              campus_id: u.campus_id || u.campusId || (combinedCampusIds[0]) || '',
              assigned_campuses: uAssignedCampuses,
              avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(u.admin_name || u.name || u.email || 'Admin')}`,
              assignedBelts: u.assigned_belts || [],
              assignedBeltClassIds: u.assigned_belt_class_ids || u.assigned_class_ids || [],
              assigned_belt_class_ids: u.assigned_belt_class_ids || u.assigned_class_ids || [],
              assignedClassIds: u.assigned_class_ids || u.assigned_belt_class_ids || [],
            };
          });

          const currentUser = get().user;
          if (currentUser && currentUser.role !== 'parent') {
            const freshUser = mappedUsers.find(u => String(u.id) === String(currentUser.id));
            if (freshUser && (!currentUser.campusIds || currentUser.campusIds.join(',') !== freshUser.campusIds.join(','))) {
              set({
                user: {
                  ...currentUser,
                  campusIds: freshUser.campusIds,
                  campus_ids: freshUser.campusIds,
                  campusId: freshUser.campusId,
                  campus_id: freshUser.campus_id
                }
              });
            }
          }
          
          set({ users: mappedUsers, isFetchingUsers: false });
        } catch (error) {
          console.error('Failed to fetch admin users:', error);
          if (!get().users || get().users.length === 0) {
            set({ users: initialUsers, isFetchingUsers: false });
          } else {
            set({ isFetchingUsers: false });
          }
        }
      },

      register: async (userData) => {
        try {
          const campusIds = userData.campusIds || userData.campus_ids || [];
          const campusId = (campusIds.length > 0 && campusIds[0] !== 'all') ? campusIds[0] : null;
          const payload = {
            admin_name: userData.name,
            admin_email: userData.email,
            password: userData.password,
            role: userData.role,
            campus_id: campusId,
            campus_ids: campusIds,
            is_active: true
          };
          const data = await superAdminService.registerUser(payload);
          await get().fetchUsers(undefined, true);
          return { success: true, user: data };
        } catch (error) {
          console.error('Failed to register user:', error);
          const token = get().accessToken;
          const isMockToken = token && token.startsWith('mock-token-');
          if (!isMockToken && token) {
            return {
              success: false,
              error: error.response?.data?.detail || 'Registration failed. The email may already be registered.'
            };
          }
          const users = get().users?.length ? get().users : [...initialUsers];
          const newUser = { ...userData, id: String(users.length + 1) };
          set({ users: [...users, newUser] });
          return { success: true, user: newUser };
        }
      },
      deleteUser: async (id) => {
        try {
          await superAdminService.deleteUser(id);
          await get().fetchUsers(undefined, true);
        } catch (error) {
          console.error('Failed to delete user:', error);
          const users = get().users?.length ? get().users : [...initialUsers];
          set({ users: users.filter(u => u.id !== id) });
        }
      },
      updateUser: async (id, userData) => {
        try {
          const campusIds = userData.campusIds || userData.campus_ids || [];
          const campusId = (campusIds.length > 0 && campusIds[0] !== 'all') ? campusIds[0] : null;
          const payload = {
            admin_name: userData.name,
            admin_email: userData.email,
            role: userData.role,
            campus_id: campusId,
            campus_ids: campusIds,
            is_active: userData.is_active !== undefined ? userData.is_active : true
          };
          if (userData.password) {
            payload.password = userData.password;
          }
          const data = await superAdminService.updateUser(id, payload);
          await get().fetchUsers(undefined, true);
          return { success: true, user: data };
        } catch (error) {
          console.error('Failed to update user:', error);
          const token = get().accessToken;
          const isMockToken = token && token.startsWith('mock-token-');
          if (!isMockToken && token) {
            return {
              success: false,
              error: error.response?.data?.detail || 'Update failed. The email may already be registered.'
            };
          }
          const users = get().users?.length ? get().users : [...initialUsers];
          const updatedUsers = users.map(u => u.id === id ? { ...u, ...userData } : u);
          set({ users: updatedUsers });
          return { success: true, user: userData };
        }
      },
      isFetchingUsers: false,
    }),
    {
      name: 'auth-storage',
      partialize: (state) =>
        Object.fromEntries(
          Object.entries(state).filter(
            ([key]) => !['users', 'isFetchingUsers'].includes(key)
          )
        ),
    }
  )
);