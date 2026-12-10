/* eslint-disable no-unused-vars */
import { create } from 'zustand';
import { ATTENDANCE_STATUS } from '../types';
import api from '../utils/api';
import { useAuthStore } from './useAuthStore';
import { campusService } from '../features/campus/services/campusApi';
import { campService } from '../features/camp/services/campApi';
import { studentService } from '../pages/students/services/studentsApi';
import { teacherService } from '../pages/teachers/services/teachersApi';
import { dashboardService } from '../pages/dashboard/services/dashboardApi';
import { feedbackService } from '../pages/feedback/services/feedbackApi';
import { engagementService } from '../pages/engagement/services/engagementApi';
import { accessLogsService } from '../pages/access-logs/services/accessLogsApi';
import { bouncedEmailsService } from '../pages/bounced-emails/services/bouncedEmailsApi';
import { beltService } from '../features/belts/services/beltApi';
import { partnershipService } from '../features/partnerships/services/partnershipApi';

// Ensure legacy stored data in localStorage is cleared
try {
  localStorage.removeItem('data-storage');
} catch {
  // ignore
}

export const useDataStore = create((set, get) => ({
      students: [],
      totalStudents: 0,
      parents: [],
      camps: [],
      campuses: [],
      activities: [],
      feedback: [],
      attendance: [],
      teachers: [],
      accessLogs: [],
      bouncedEmails: [],
      beltClasses: [],
      belts: [],
      beltEnrollments: [],
      beltSprints: {},
      partnershipClasses: [],
      partnerships: [],
      partnershipEnrollments: [],
      partnershipChapters: {},
      campParentEngagementSummary: [],
      beltParentEngagementSummary: [],
      partnershipParentEngagementSummary: [],
      dashboardSummary: null,
      campusDetails: null,
      isLoading: false,
      isFetchingCampuses: false,
      lastCampusesFetchTime: 0,
      isFetchingStudents: false,
      isFetchingTeachers: false,
      isFetchingBelts: false,
      isFetchingBeltEnrollments: false,
      isFetchingBeltSprints: false,
      isFetchingPartnerships: false,
      isFetchingPartnershipEnrollments: false,
      isFetchingPartnershipChapters: false,
      isFetchingDashboardSummary: false,
      isFetchingBeltSummary: false,
      isFetchingPartnershipSummary: false,
      lastFetchedDashboardKey: null,
      error: null,

      // ============================================
      // API FETCH METHODS
      // ============================================


       fetchBeltClasses: async (campusId = null) => {
        try {
          // Remove aggressive cache block to ensure fresh data on mount
          set({ isLoading: true, error: null });
          const currentUser = useAuthStore.getState().user;
          const isTeacher = currentUser?.role === 'teacher';
          
          let response;
          if (isTeacher) {
            response = await api.get('/teacher/belt-classes', { skipGlobalErrorLogging: true }).catch(() => ({ data: [] }));
          } else {
            const params = campusId && campusId !== 'all' ? { campus_id: campusId } : {};
            response = await beltService.getClassesOverview(params).catch(() => ({ data: [] }));
          }
          
          const rawData = Array.isArray(response.data) ? response.data : [];
          const mappedData = rawData.map(c => ({
              ...c,
              id: c.class_id || c.id,
              beltId: c.belt_id || c.beltId,
              campusId: c.campus_id || c.campusId,
              name: c.class_name || c.name,
              beltName: c.belt_name || 'Unknown Belt',
              beltColor: c.belt_color || 'Blue',
              teacherId: c.teacher_id || c.teacherId,
              teacher: c.teacher_name || 'Unassigned'
          }));
          
          set({ beltClasses: mappedData, isLoading: false });
        } catch (error) {
          console.error('Failed to fetch belt classes:', error);
          set({ error: error.message, isLoading: false, beltClasses: [] });
        }
      },

      fetchBelts: async (force = false) => {
        try {
          if (!force && get().isFetchingBelts) return;
          if (!force && get().belts && get().belts.length > 0) return;
          
          set({ isFetchingBelts: true, error: null });
          const response = await beltService.getBelts().catch(() => ({ data: [] }));
          const rawData = Array.isArray(response.data) ? response.data : [];
          const mappedBelts = rawData.map(b => ({
            ...b,
            id: b.belt_id || b.id,
            name: b.belt_name || b.belt_color || b.name,
            color: b.belt_color || b.color
          }));
          set({ belts: mappedBelts, isFetchingBelts: false });
        } catch (error) {
          console.error('Failed to fetch belts:', error);
          set({ error: error.message, isFetchingBelts: false });
        }
      },

      fetchBeltEnrollments: async (classId = null) => {
        try {
          if (get().isFetchingBeltEnrollments) return;
          
          set({ isFetchingBeltEnrollments: true, error: null });
          const params = classId ? { class_id: classId } : {};
          const response = await beltService.getEnrollments(params).catch(() => ({ data: [] }));
          const rawData = Array.isArray(response.data) ? response.data : [];
          
          // Merge or replace
          if (classId) {
            // Keep existing enrollments for other classes, add/update for this class
            const otherEnrollments = get().beltEnrollments.filter(e => e.class_id !== classId);
            set({ beltEnrollments: [...otherEnrollments, ...rawData], isFetchingBeltEnrollments: false });
          } else {
            set({ beltEnrollments: rawData, isFetchingBeltEnrollments: false });
          }
        } catch (error) {
          console.error('Failed to fetch belt enrollments:', error);
          set({ error: error.message, isFetchingBeltEnrollments: false });
        }
      },

      fetchBeltSprints: async (beltId, _force = false) => {
        try {
          if (!beltId) return;
          if (get().isFetchingBeltSprints) return;

          set({ isFetchingBeltSprints: true, error: null });
          const response = await beltService.getSprints(beltId).catch(() => ({ data: [] }));
          const rawData = Array.isArray(response.data) ? response.data : [];
          
          set(state => ({
            beltSprints: {
              ...state.beltSprints,
              [beltId]: rawData
            },
            isFetchingBeltSprints: false
          }));
        } catch (error) {
          console.error('Failed to fetch belt sprints:', error);
          set({ error: error.message, isFetchingBeltSprints: false });
        }
      },

      fetchPartnershipClasses: async (_force = false, campusId = null) => {
        try {
          set({ isLoading: true, error: null });
          const currentUser = useAuthStore.getState().user;
          const isTeacher = currentUser?.role === 'teacher';
          
          let response;
          if (isTeacher) {
            response = await api.get('/partner/classes', { skipGlobalErrorLogging: true }).catch(() => ({ data: [] }));
          } else {
            const params = campusId && campusId !== 'all' ? { campus_id: campusId } : {};
            response = await partnershipService.getClassesOverview(params).catch(() => ({ data: [] }));
          }
          
          const rawData = Array.isArray(response.data) ? response.data : [];
          const mappedData = rawData.map(c => ({
              ...c,
              id: c.class_id || c.id,
              partnershipId: c.partnership_id || c.partnershipId,
              campusId: c.campus_id || c.campusId,
              name: c.class_name || c.name,
              partnershipName: c.partnership_name || 'Unknown Partnership',
              partnershipColor: c.partnership_color || 'Blue',
              teacherId: c.teacher_id || c.teacherId,
              teacher: c.teacher_name || 'Unassigned'
          }));
          
          set({ partnershipClasses: mappedData, isLoading: false });
        } catch (error) {
          console.error('Failed to fetch partnership classes:', error);
          set({ error: error.message, isLoading: false, partnershipClasses: [] });
        }
      },

      fetchPartnerships: async (_force = false, campusId = null) => {
        try {
          if (get().isFetchingPartnerships) return;

          set({ isFetchingPartnerships: true, error: null });
          const params = campusId ? { campus_id: campusId } : {};
          const response = await partnershipService.getSchools(params).catch(() => ({ data: [] }));
          const rawData = Array.isArray(response.data) ? response.data : [];
          const mappedPartnerships = rawData.map(p => ({
            ...p,
            // Real API field is partner_school_id
            id: p.partner_school_id || p.id,
            name: p.school_name || p.name || '',
            logo_url: p.logo_url || null,
            is_active: p.is_active,
          }));
          set({ partnerships: mappedPartnerships, isFetchingPartnerships: false });
        } catch (error) {
          console.error('Failed to fetch partnerships:', error);
          set({ error: error.message, isFetchingPartnerships: false });
        }
      },

      fetchPartnershipEnrollments: async (_force = false, classId = null) => {
        try {
          if (get().isFetchingPartnershipEnrollments) return;
          
          set({ isFetchingPartnershipEnrollments: true, error: null });
          const response = await partnershipService.getEnrollments(classId).catch(() => ({ data: [] }));
          const rawData = Array.isArray(response.data) ? response.data : [];
          
          if (classId) {
            const otherEnrollments = get().partnershipEnrollments.filter(e => e.class_id !== classId);
            set({ partnershipEnrollments: [...otherEnrollments, ...rawData], isFetchingPartnershipEnrollments: false });
          } else {
            set({ partnershipEnrollments: rawData, isFetchingPartnershipEnrollments: false });
          }
        } catch (error) {
          console.error('Failed to fetch partnership enrollments:', error);
          set({ error: error.message, isFetchingPartnershipEnrollments: false });
        }
      },

      fetchPartnershipChapters: async (partnershipId, _force = false) => {
        try {
          if (!partnershipId) return;
          if (get().isFetchingPartnershipChapters) return;

          set({ isFetchingPartnershipChapters: true, error: null });
          const response = await partnershipService.getChapters({ school_id: partnershipId }).catch(() => ({ data: [] }));
          const rawData = Array.isArray(response.data) ? response.data : [];
          
          set(state => ({
            partnershipChapters: {
              ...state.partnershipChapters,
              [partnershipId]: rawData
            },
            isFetchingPartnershipChapters: false
          }));
        } catch (error) {
          console.error('Failed to fetch partnership chapters:', error);
          set({ error: error.message, isFetchingPartnershipChapters: false });
        }
      },

      fetchStudents: async (status = 'all', campusId = undefined, page = 1, limit = 50, search = '', classId = 'all', programType = 'all') => {
        try {
          if (get().isFetchingStudents) return;
          set({ isFetchingStudents: true, isLoading: true, error: null });
          
          const currentUser = useAuthStore.getState().user;
          const activeCampusId = campusId !== undefined ? campusId : sessionStorage.getItem("activeCampusId");
          
          const filterParams = {};
          if (activeCampusId && activeCampusId !== 'all') {
            filterParams.campus_ids = activeCampusId;
          }
          if (status && status !== 'all') {
            filterParams.statuses = status;
          }
          if (currentUser && (currentUser.role === 'admin' || currentUser.role === 'sub_director' || currentUser.role === 'director' || currentUser.role === 'group_admin' || currentUser.role === 'owner')) {
            filterParams.admin_id = currentUser.id;
          }
          filterParams.page = page;
          filterParams.limit = limit;
          if (search) {
            filterParams.search = search;
          }
          if (classId && classId !== 'all') {
            filterParams.class_id = classId;
          }
          if (programType && programType !== 'all') {
            filterParams.program_type = programType;
          }

          // For admin role, fetch campus scope if not already known
          const hasCampusIds = currentUser?.campus_ids && currentUser.campus_ids.length > 0;
          if (currentUser && (currentUser.role === 'admin' || currentUser.role === 'sub_director' || currentUser.role === 'director' || currentUser.role === 'group_admin' || currentUser.role === 'owner') && !activeCampusId) {
            if (!hasCampusIds) {
              try {
                const adminResponse = await api.get(`/admin-users/${currentUser.id}`);
                const campusIdsList = adminResponse.data.campus_ids || (adminResponse.data.campus_id ? [adminResponse.data.campus_id] : []);
                useAuthStore.setState({
                  user: {
                    ...currentUser,
                    campusIds: campusIdsList,
                    campus_ids: campusIdsList,
                    campusId: adminResponse.data.campus_id || campusIdsList[0] || '',
                    campus_id: adminResponse.data.campus_id || campusIdsList[0] || ''
                  }
                });
                if (campusIdsList.length > 0) {
                  filterParams.campus_ids = campusIdsList.join(',');
                }
              } catch (err) {
                console.error('Failed to fetch admin campus details:', err);
              }
            } else {
              filterParams.campus_ids = currentUser.campus_ids.join(',');
            }
          } else if (currentUser && (currentUser.role === 'special_admin' || currentUser.role === 'super_admin')) {
            const alreadySet = currentUser.campusId === 'all' && 
                               currentUser.campus_id === 'all' && 
                               currentUser.campusIds && currentUser.campusIds[0] === 'all';
            if (!alreadySet) {
              useAuthStore.setState({
                user: {
                  ...currentUser,
                  campusIds: ['all'],
                  campus_ids: ['all'],
                  campusId: 'all',
                  campus_id: 'all'
                }
              });
            }
          }

          const responseData = await studentService.getStudentsByCampuses(filterParams);
          const data = responseData.students || [];
          const totalCount = responseData.total || 0;
          
          const uniqueStudentsMap = new Map();
          (data || []).forEach((student) => {
            if (student && student.student_id) {
              uniqueStudentsMap.set(String(student.student_id), student);
            }
          });
          const uniqueStudents = Array.from(uniqueStudentsMap.values()).filter((student) => {
            // Unconverted lead students from the leads screen must not appear on the students screen until enrolled in a class
            const hasCamps = (student.camp_ids && student.camp_ids.length > 0) || student.camp_id;
            const hasBelts = (student.belt_ids && student.belt_ids.length > 0) || (student.belt_class_ids && student.belt_class_ids.length > 0) || student.belt_id;
            const hasPartnerships = (student.partner_class_ids && student.partner_class_ids.length > 0) || (student.partner_ids && student.partner_ids.length > 0) || student.partner_class_id || student.partner_id;
            const hasAnyEnrollment = Boolean(hasCamps || hasBelts || hasPartnerships);
            if ((student.is_lead || student.isLead) && !hasAnyEnrollment) {
              return false;
            }
            return true;
          });
          const excludedCount = Array.from(uniqueStudentsMap.values()).length - uniqueStudents.length;
          const adjustedTotal = Math.max(0, totalCount - excludedCount);

          const mappedStudents = uniqueStudents.map((student) => {
            const rawProg = student.program_type || student.programType || student.program || (Array.isArray(student.program_types) ? student.program_types.join(' ') : '') || (Array.isArray(student.programs) ? student.programs.join(' ') : '') || '';
            const rawLower = String(rawProg).toLowerCase().trim();

            const hasPartnerships = rawLower.includes('partner') || (student.partner_class_ids && student.partner_class_ids.length > 0) || (student.partner_ids && student.partner_ids.length > 0) || (student.partnership_ids && student.partnership_ids.length > 0) || (student.assigned_partners && student.assigned_partners.length > 0) || (student.assigned_partnerships && student.assigned_partnerships.length > 0) || student.partner_class_id || student.partner_id || student.partnership_id || student.partner_school_id;
            const hasCamps = rawLower.includes('camp') || (student.camp_ids && student.camp_ids.length > 0) || student.camp_id;
            const hasBelts = rawLower.includes('belt') || (student.belt_ids && student.belt_ids.length > 0) || (student.belt_class_ids && student.belt_class_ids.length > 0) || student.belt_id;

            const programTypesList = [];
            if (hasCamps) programTypesList.push('camp');
            if (hasBelts) programTypesList.push('belt');
            if (hasPartnerships) programTypesList.push('partnership');

            if (rawLower.includes('both') && programTypesList.length < 2) {
              if (!hasCamps && !hasBelts && !hasPartnerships) {
                programTypesList.push('camp', 'belt');
              }
            }

            const pType = programTypesList.length > 1 ? 'both' : (programTypesList[0] || (rawLower ? rawLower : 'not_assigned'));

            let status = student.enrollment_status || student.enrollmentStatus || 'never_assigned';
            if (status === 'never_assigned' || !status) {
              const hasAnyAssignment = hasCamps || hasBelts || hasPartnerships;
              if (hasAnyAssignment) {
                status = 'live';
              }
            }

            return {
              id: String(student.student_id || student.id || ''),
              name: `${student.first_name || student.firstName || ''} ${student.last_name || student.lastName || ''}`.trim() || student.name || 'Unknown Student',
              photo: student.photo || `https://api.dicebear.com/7.x/avataaars/svg?seed=${student.first_name || 'student'}`,
              campId: '1',
              parentId: String(student.parent_id || student.parentId || ''),
              parentName: student.parent_name || student.parentName || '',
              parentEmail: student.parent_email || student.parentEmail || '',
              parentPhone: student.parent_phone || student.parentPhone || '',
              parentPhone2: student.parent_phone_2 || student.parentPhone2 || student.secondary_phone || student.secondaryPhone || '',
              parent_phone: student.parent_phone || student.parentPhone || '',
              parent_phone_2: student.parent_phone_2 || student.parentPhone2 || student.secondary_phone || student.secondaryPhone || '',
              enrollmentDate: student.created_at?.split('T')[0] || new Date().toISOString().split('T')[0],
              age: student.age !== undefined ? student.age : 0,
              campusId: student.campus_id || student.campusId || null,
              campIds: student.camp_ids || student.campIds || [],
              beltIds: student.belt_ids || student.beltIds || [],
              partnerClassIds: student.partner_class_ids || student.partnerClassIds || [],
              enrollmentStatus: status,
              programType: pType,
              programTypes: programTypesList.length > 0 ? programTypesList : (pType !== 'not_assigned' ? [pType] : []),
              isLead: Boolean(student.is_lead || student.isLead),
            };
          });

          set({ students: mappedStudents, totalStudents: adjustedTotal, isLoading: false, isFetchingStudents: false });
        } catch (error) {
          console.error('Failed to fetch students:', error);
          set({ error: error.message, isLoading: false, isFetchingStudents: false });
        }
      },

      fetchParents: async () => {
        try {
          set({ isLoading: true, error: null });
          const response = await api.get('/parents');
          
          const rawParents = Array.isArray(response.data)
            ? response.data
            : (response.data?.parents || response.data?.data || []);
          const mappedParents = rawParents.map((parent) => ({
            id: String(parent.parent_id),
            name: parent.parent_name,
            email: parent.parent_email,
            phone: parent.parent_phone,
            parent_phone: parent.parent_phone || '',
            parentEmail2: parent.parent_email_2 || '',
            parent_email: parent.parent_email || '',
            parent_email_2: parent.parent_email_2 || '',
            parentFirstName2: parent.parent_first_name_2 || '',
            parentLastName2: parent.parent_last_name_2 || '',
            parentPhone2: parent.parent_phone_2 || '',
            parent_phone_2: parent.parent_phone_2 || '',
            parentWorkEmail: parent.parent_work_email || '',
            parent_work_email: parent.parent_work_email || '',
            parentWorkEmail2: parent.parent_work_email_2 || '',
            parent_work_email_2: parent.parent_work_email_2 || '',
            studentIds: [],
          }));

          set({ parents: mappedParents, isLoading: false });
        } catch (error) {
          console.error('Failed to fetch parents:', error);
          set({ error: error.message, isLoading: false });
        }
      },

       fetchTeachersOverview: async (campusId = undefined, force = false) => {
        try {
          if (get().isFetchingTeachers && !force) return;
          set({ isLoading: true, isFetchingTeachers: true, error: null });
          const currentUser = useAuthStore.getState().user;
          const activeCampusId = campusId !== undefined ? campusId : sessionStorage.getItem("activeCampusId");

          const filterParams = {};
          const isSuperOrSpecialAdmin = currentUser?.role === 'super_admin' || currentUser?.role === 'special_admin';

          if (activeCampusId && activeCampusId !== 'all') {
            filterParams.campus_ids = activeCampusId;
          } else if (!isSuperOrSpecialAdmin) {
            if (currentUser && (currentUser.role === 'admin' || currentUser.role === 'sub_director' || currentUser.role === 'director' || currentUser.role === 'group_admin' || currentUser.role === 'owner')) {
              const userCampuses = get().campuses || [];
              const storeCampusIds = userCampuses.map(c => String(c.campus_id || c.id)).filter(Boolean);
              const userCampusIds = [
                ...(currentUser?.campus_ids || []),
                ...(currentUser?.campusIds || []),
                ...(currentUser?.campus_id ? [currentUser.campus_id] : []),
                ...(currentUser?.campusId ? [currentUser.campusId] : [])
              ].map(String);

              const allManagedCampusIds = Array.from(new Set([...userCampusIds, ...storeCampusIds]));

              if (allManagedCampusIds.length > 0 && !allManagedCampusIds.includes('all')) {
                filterParams.campus_ids = allManagedCampusIds.join(',');
              }
            }
          }

          const overview = await teacherService.getTeachersOverview(filterParams);

          const rawTeachers = overview.teachers || [];
          const teachers = rawTeachers
            .filter(user => {
              const role = user.role?.toLowerCase();
              return role === 'teacher';
            })
            .map(user => ({
              id: String(user.admin_id || user.id || ''),
              name: user.admin_name || user.name || 'Unknown',
              email: user.admin_email || user.email || '',
              campusId: user.campus_id || user.campusId || '',
              campusIds: user.campus_ids || user.campusIds || [],
              assignedCamps: user.assigned_camps || user.assignedCamps || user.assigned_class_ids || user.assignedClassIds || user.camp_ids || user.campIds || [],
              assignedBelts: user.assigned_belts || user.assignedBelts || user.assigned_belt_class_ids || user.assignedBeltClassIds || [],
              assignedPartnerships: user.assigned_partnerships || user.assignedPartnerships || user.assigned_partners || user.assignedPartners || user.assigned_partner_classes || user.assignedPartnerClasses || [],
              role: user.role,
            }));

          const rawCampuses = overview.campuses || [];
          const campuses = rawCampuses.map(c => ({
            ...c,
            id: String(c.campus_id || c.id),
            name: c.campus_name || c.name
          }));

          const rawCamps = overview.camps || [];
          const camps = rawCamps.map(c => ({
            id: String(c.camp_id || c.id),
            name: c.camp_name || c.name || '',
            campusId: String(c.campus_id || c.campusId || ''),
            campus_id: String(c.campus_id || c.campusId || ''),
            startDate: c.startDate || c.start_date || '',
            endDate: c.endDate || c.end_date || '',
            teacherId: c.teacher_id || c.teacherId || '',
            teacherIds: c.teacher_ids || c.teacherIds || [],
            status: 'active'
          }));

          const rawBelts = overview.belt_classes || [];
          const beltClasses = rawBelts.map(b => ({
            id: String(b.class_id || b.id),
            name: b.class_name || b.name || '',
            campusId: String(b.campus_id || b.campusId || ''),
            campus_id: String(b.campus_id || b.campusId || ''),
            startDate: b.start_date || '',
            endDate: b.end_date || '',
            teacher_id: b.teacher_id || (b.teacher_ids && b.teacher_ids[0]) || '',
            teacher_ids: b.teacher_ids || [],
            status: 'active'
          }));

          const rawPartners = overview.partnership_classes || overview.partner_classes || [];
          const partnershipClasses = rawPartners.map(p => ({
            id: String(p.class_id || p.id),
            class_id: String(p.class_id || p.id),
            name: p.class_name || p.name || '',
            class_name: p.class_name || p.name || '',
            campusId: String(p.campus_id || p.campusId || ''),
            campus_id: String(p.campus_id || p.campusId || ''),
            startDate: p.start_date || '',
            endDate: p.end_date || '',
            teacher_id: p.teacher_id || (p.teacher_ids && p.teacher_ids[0]) || '',
            teacher_ids: p.teacher_ids || [],
            status: p.status || 'active'
          }));

          const existingCampuses = get().campuses || [];
          const campusMap = new Map();
          existingCampuses.forEach(c => campusMap.set(String(c.id || c.campus_id), c));
          campuses.forEach(c => campusMap.set(String(c.id || c.campus_id), c));
          const mergedCampuses = Array.from(campusMap.values());

          set({
            teachers,
            campuses: mergedCampuses.length > 0 ? mergedCampuses : existingCampuses,
            camps: camps.length > 0 ? camps : get().camps,
            beltClasses: beltClasses.length > 0 ? beltClasses : get().beltClasses,
            partnershipClasses: partnershipClasses.length > 0 ? partnershipClasses : get().partnershipClasses,
            isLoading: false,
            isFetchingTeachers: false
          });
          return overview;
        } catch (error) {
          console.error('Failed to fetch teachers overview:', error);
          set({ error: error.message, isLoading: false, isFetchingTeachers: false });
          throw error;
        }
      },

       fetchTeachers: async (campusId = undefined) => {
        try {
          if (get().isFetchingTeachers) return;
          set({ isFetchingTeachers: true, isLoading: true, error: null });
          
          const currentUser = useAuthStore.getState().user;
          const activeCampusId = campusId !== undefined ? campusId : sessionStorage.getItem("activeCampusId");
          
          const filterParams = {};
          const isSuperOrSpecialAdmin = currentUser?.role === 'super_admin' || currentUser?.role === 'special_admin';

          if (activeCampusId && activeCampusId !== 'all') {
            filterParams.campus_ids = activeCampusId;
          } else if (!isSuperOrSpecialAdmin) {
            if (currentUser && (currentUser.role === 'admin' || currentUser.role === 'sub_director' || currentUser.role === 'director' || currentUser.role === 'group_admin' || currentUser.role === 'owner')) {
              const userCampuses = get().campuses || [];
              const storeCampusIds = userCampuses.map(c => String(c.campus_id || c.id)).filter(Boolean);
              const userCampusIds = [
                ...(currentUser?.campus_ids || []),
                ...(currentUser?.campusIds || []),
                ...(currentUser?.campus_id ? [currentUser.campus_id] : []),
                ...(currentUser?.campusId ? [currentUser.campusId] : [])
              ].map(String);

              const allManagedCampusIds = Array.from(new Set([...userCampusIds, ...storeCampusIds]));

              if (allManagedCampusIds.length > 0 && !allManagedCampusIds.includes('all')) {
                filterParams.campus_ids = allManagedCampusIds.join(',');
              }
            }
          }

          const data = await teacherService.getTeachers(filterParams);
          const teachers = data
            .filter(user => {
              const role = user.role?.toLowerCase();
              return role === 'teacher';
            })
            .map(user => ({
              id: String(user.admin_id || user.id || ''),
              name: user.admin_name || user.name || 'Unknown',
              email: user.admin_email || user.email || '',
              campusId: user.campus_id || user.campusId || '',
              campusIds: user.campus_ids || user.campusIds || [],
              assignedCamps: user.assigned_camps || user.assignedCamps || user.assigned_class_ids || user.assignedClassIds || user.camp_ids || user.campIds || [],
              assignedBelts: user.assigned_belts || user.assignedBelts || user.assigned_belt_class_ids || user.assignedBeltClassIds || [],
              assignedPartnerships: user.assigned_partnerships || user.assignedPartnerships || user.assigned_partners || user.assignedPartners || user.assigned_partner_classes || user.assignedPartnerClasses || [],
              role: user.role,
            }));

          set({ teachers: teachers, isLoading: false, isFetchingTeachers: false });
        } catch (error) {
          console.error('Failed to fetch teachers:', error);
          set({ error: error.message, isLoading: false, isFetchingTeachers: false });
        }
      },

      fetchRoleAssignmentStatus: async (filterParams = {}) => {
        try {
          set({ isLoading: true, error: null });
          const response = await teacherService.getRoleAssignmentStatus(filterParams);
          set({ isLoading: false });
          return response;
        } catch (error) {
          console.error('Failed to fetch role assignment status:', error);
          set({ error: error.message, isLoading: false });
          throw error;
        }
      },

      fetchCamps: async (campusId = undefined, force = false) => {
        try {
          if (get().isFetchingCamps) return;
          
          const now = Date.now();
          if (!force && now - (get().lastCampsFetchTime || 0) < 1500 && !campusId) return;

          set({ isFetchingCamps: true, isLoading: true, error: null });
          const currentUser = useAuthStore.getState().user;
          let response;
          let assignments = [];

          if (currentUser && currentUser.role === 'teacher') {
            const res = await api.get('/teacher/camps', { params: { campus_id: campusId } });
            response = { data: res.data || [] };
          } else {
            const params = {};
            if (campusId && campusId !== 'all') {
              params.campus_id = campusId;
            }
            response = { data: await campService.getAllCamps(params) };
            try {
              assignments = await campService.getCampTeachers();
            } catch {
              console.warn('Failed to fetch camp-teachers assignments');
            }
          }

          const mappedClasses = (response.data || [])
            .filter((cls) => cls.is_deleted !== true && cls.isDeleted !== true && cls.is_deleted !== 1 && String(cls.is_deleted).toLowerCase() !== 'true')
            .map((cls) => {
            const teacherIds = (currentUser && currentUser.role === 'teacher')
              ? [String(currentUser.id)]
              : assignments
                  .filter((a) => String(a.camp_id || a.camp_id) === String(cls.camp_id || cls.camp_id))
                  .map((a) => String(a.teacher_id));
            return {
              id: String(cls.camp_id || cls.id || cls.class_id),
              name: cls.camp_name || cls.name || '',
              description: cls.camp_description || cls.class_description || '',
              startTime: cls.start_time || '08:00',
              endTime: cls.end_time || '15:00',
              color: '#1865F2',
              teacherId: teacherIds[0] || '',
              teacherIds: teacherIds,
              startDate: cls.start_date || cls.startDate || '',
              endDate: cls.end_date || cls.endDate || '',
              weekStartDate: cls.week_start_date || cls.weekStartDate || '',
              campusId: (cls.campus_id || cls.campusId) ? String(cls.campus_id || cls.campusId) : (campusId && campusId !== 'all' ? String(campusId) : ''),
              is_deleted: cls.is_deleted,
            };
          });

          set({ camps: mappedClasses, isLoading: false, isFetchingCamps: false, lastCampsFetchTime: Date.now() });
        } catch (error) {
          console.error('Failed to fetch camps:', error);
          set({ error: error.message, isLoading: false, isFetchingCamps: false, lastCampsFetchTime: Date.now() });
        }
      },

      fetchCampuses: async (force = false) => {
        try {
          if (get().isFetchingCampuses) return;
          
          const now = Date.now();
          if (!force && now - get().lastCampusesFetchTime < 1500 && get().campuses && get().campuses.length > 0) return;

          set({ isFetchingCampuses: true, isLoading: true, error: null });
          const currentUser = useAuthStore.getState().user;
          const isTeacher = currentUser?.role === 'teacher';
          
          let mappedCampuses = [];

          try {
            if (isTeacher) {
              const data = await campusService.getAllCampuses();
              // Filter to only show campuses the teacher is assigned to
              const teacherCampusIds = currentUser?.campus_ids || currentUser?.campusIds || [];
              let filtered = [];
              if (teacherCampusIds.length > 0) {
                filtered = data.filter(c =>
                  teacherCampusIds.includes(String(c.campus_id || c.id)) ||
                  teacherCampusIds.includes(c.campus_id || c.id)
                );
              }
              // Fallback: if no campus_ids on user object, show all (shouldn't happen)
              mappedCampuses = (filtered.length > 0 ? filtered : data).map(c => ({
                ...c,
                id: String(c.campus_id || c.id),
                name: c.campus_name || c.name
              }));
            } else {
              try {
                const isAdminOrGroupAdmin = currentUser && (currentUser.role === 'admin' || currentUser.role === 'sub_director' || currentUser.role === 'director' || currentUser.role === 'group_admin' || currentUser.role === 'owner');
                const adminId = isAdminOrGroupAdmin && currentUser?.id ? currentUser.id : '';
                const rawData = await campusService.getCampusesSummary(adminId);
                const data = Array.isArray(rawData) ? rawData : (rawData?.campuses || []);
                mappedCampuses = data.map(c => ({
                  ...c,
                  id: String(c.id || c.campus_id),
                  name: c.campus_name || c.name,
                  campus_id: c.id || c.campus_id
                }));
              } catch (summaryErr) {
                console.warn('Summary endpoint failed, trying with-admins:', summaryErr);
                const data = await campusService.getCampusesWithAdmins();
                if (data && data.length > 0) {
                  mappedCampuses = data.map(c => ({
                    ...c,
                    id: String(c.campus_id || c.id),
                    name: c.campus_name || c.name
                  }));
                } else {
                  const fallbackData = await campusService.getAllCampuses();
                  mappedCampuses = fallbackData.map(c => ({
                    ...c,
                    id: String(c.campus_id || c.id),
                    name: c.campus_name || c.name
                  }));
                }
              }
            }
          } catch {
            const fallbackData = await campusService.getAllCampuses();
            mappedCampuses = fallbackData.map(c => ({
              ...c,
              id: String(c.campus_id || c.id),
              name: c.campus_name || c.name
            }));
          }
          
          set({ campuses: mappedCampuses, lastCampusesFetchTime: Date.now(), isLoading: false, isFetchingCampuses: false });

          // Synchronize activeCampusName and slug if activeCampusId is in session
          const storedActiveCampusId = sessionStorage.getItem("activeCampusId");
          if (storedActiveCampusId && mappedCampuses.length > 0) {
            const matchedCamp = mappedCampuses.find(c => String(c.id || c.campus_id) === String(storedActiveCampusId));
            if (matchedCamp) {
              const properName = matchedCamp.campus_name || matchedCamp.name || '';
              if (properName && sessionStorage.getItem("activeCampusName") !== properName) {
                sessionStorage.setItem("activeCampusName", properName);
                const s = properName.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]+/g, '');
                sessionStorage.setItem("activeCampusNameSlug", s);
              }
            }
          }

          // Synchronize currentUser's campusIds from the fetched campuses list if they are admin/special_admin/owner
          if (currentUser && (currentUser.role === 'admin' || currentUser.role === 'sub_director' || currentUser.role === 'special_admin' || currentUser.role === 'director' || currentUser.role === 'group_admin' || currentUser.role === 'owner')) {
            const myCampuses = mappedCampuses.filter(c => {
              if (!c) return false;
              if (c.assigned_admin) {
                if (Array.isArray(c.assigned_admin)) {
                  return c.assigned_admin.some(adm => String(adm.admin_id || adm.id) === String(currentUser.id));
                }
                return String(c.assigned_admin.admin_id || c.assigned_admin.id) === String(currentUser.id);
              }
              if (c.assigned_admins && Array.isArray(c.assigned_admins)) {
                return c.assigned_admins.some(adm => String(adm.admin_id || adm.id) === String(currentUser.id));
              }
              return false;
            });
            const myCampusIds = myCampuses.map(c => String(c.id));
            
            // If they are special_admin, they get all campuses regardless.
            // Otherwise, use matched campus IDs if found, or fall back to their existing campusIds to prevent wiping them out.
            const finalCampusIds = (currentUser.role === 'special_admin' || currentUser.role === 'super_admin') 
              ? ['all'] 
              : (myCampusIds.length > 0 ? myCampusIds : (currentUser.campusIds || []));
            

            const currentIds = currentUser.campusIds || [];
            const isDifferent = currentIds.length !== finalCampusIds.length || 
                                !currentIds.every((id, idx) => String(id) === String(finalCampusIds[idx]));

            if (isDifferent) {
              useAuthStore.setState({
                user: {
                  ...currentUser,
                  campusIds: finalCampusIds,
                  campus_ids: finalCampusIds,
                  campusId: finalCampusIds[0] || '',
                  campus_id: finalCampusIds[0] || ''
                }
              });
            }
          }
        } catch (error) {
          console.error('Failed to fetch campuses:', error);
          set({ error: error.message, lastCampusesFetchTime: 0, isLoading: false, isFetchingCampuses: false });
        }
      },

      addCampus: async (campusData) => {
        try {
          set({ isLoading: true, error: null });
          const payload = {
            campus_name: campusData.campus_name || campusData.campusName || '',
            zip_code: campusData.zip_code || campusData.zipCode || '',
            timezone: campusData.timezone || 'America/Los_Angeles',
            phone_number: campusData.phone_number || campusData.phoneNumber || '',
            website_url: campusData.website_url || campusData.websiteUrl || '',
            tagline: campusData.tagline !== undefined ? campusData.tagline : 'Computer Science & STEAM Education for K-12',
            google_review_url: campusData.google_review_url || campusData.googleReviewUrl || ''
          };
          const data = await campusService.createCampus(payload);
          await get().fetchCampuses(true);
          set({ isLoading: false });
          return data;
        } catch (error) {
          console.error('Failed to add campus:', error);
          set({ error: error.message, isLoading: false });
          throw error;
        }
      },

      updateCampus: async (campusId, campusData) => {
        try {
          set({ isLoading: true, error: null });
          const payload = {
            campus_name: campusData.campus_name || campusData.campusName || '',
            zip_code: campusData.zip_code || campusData.zipCode || '',
            timezone: campusData.timezone || 'America/Los_Angeles',
            phone_number: campusData.phone_number || campusData.phoneNumber || '',
            website_url: campusData.website_url || campusData.websiteUrl || '',
            tagline: campusData.tagline !== undefined ? campusData.tagline : undefined,
            google_review_url: campusData.google_review_url || campusData.googleReviewUrl || ''
          };
          const data = await campusService.updateCampus(campusId, payload);
          await get().fetchCampuses(true);
          set({ isLoading: false });
          return data;
        } catch (error) {
          console.error('Failed to update campus:', error);
          set({ error: error.message, isLoading: false });
          throw error;
        }
      },

      deleteCampus: async (campusId) => {
        try {
          set({ isLoading: true, error: null });
          // Get all camps associated with this campus
          const classesInCampus = get().camps.filter(cls => String(cls.campusId) === String(campusId));
          // Delete each class in the campus
          for (const cls of classesInCampus) {
            try {
              await campService.deleteCamp(cls.id);
            } catch (err) {
              console.error(`Failed to delete class ${cls.id} in campus ${campusId}:`, err);
            }
          }
          // Delete the campus
          await campusService.deleteCampus(campusId);
          await get().fetchCampuses(true);
          await get().fetchCamps();
          set({ isLoading: false });
        } catch (error) {
          console.error('Failed to delete campus:', error);
          set({ error: error.message, isLoading: false });
          throw error;
        }
      },

      fetchActivities: async () => {
        try {
          set({ isLoading: true, error: null });
          const response = await api.get('/teacher/reports');
          const mappedActivities = response.data.map((report) => ({
            id: String(report.report_id || report.id || `${report.camp_id || report.camp_id || ''}_${report.report_date}`),
            campId: report.camp_id ? String(report.camp_id) : (report.camp_id ? String(report.camp_id) : ""),
            date: report.report_date ? String(report.report_date).split('T')[0] : '',
            title: `${report.subject || 'Class'} Report`,
            description: report.what_we_learned || 'Daily class report details.',
            type: 'science_experiment',
            teacherNotes: report.behavior_observations || '',
            images: Array.isArray(report.gallery_photos) ? report.gallery_photos.map(p => p.image_url || p.photo_url || p.url || p) : [],
            published: true,
            youtubeUrl: report.youtube_url || '',
            createdAt: report.created_at || new Date().toISOString()
          }));
          set({ activities: mappedActivities, isLoading: false });
        } catch (error) {
          console.error('Failed to fetch daily reports:', error);
          set({ error: error.message, isLoading: false });
        }
      },

      fetchFeedback: async (statusFilter = undefined, campId = undefined, reportType = 'daily') => {
        try {
          set({ isLoading: true, error: null });
          const currentUser = useAuthStore.getState().user;
          const isParent = currentUser?.role === 'parent';
          const feedbackList = [];

          if (!isParent) {
            const params = [];
            const activeCampusId = sessionStorage.getItem('activeCampusId') || '';
            if (activeCampusId && activeCampusId !== 'all') {
              params.push(`campus_ids=${activeCampusId}`);
            }
            if (campId) {
              params.push(reportType === 'belt' ? `class_ids=${campId}` : `camp_ids=${campId}`);
            }
            if (statusFilter === 'unread') {
              params.push('is_read=false');
            } else if (statusFilter === 'read') {
              params.push('is_read=true');
            }
            const queryStr = params.length > 0 ? `?${params.join('&')}` : '';
            
            let rawData = [];
            try {
              if (reportType === 'belt') {
                const beltRes = await beltService.getFeedbacks(queryStr);
                rawData = (beltRes.data || []).map(item => ({ ...item, isBelt: true }));
              } else if (reportType === 'partnership' || reportType === 'partner') {
                const isTeacher = currentUser?.role === 'teacher';
                const partnerRes = isTeacher 
                  ? await partnershipService.getTeacherPartnerFeedbacks(queryStr)
                  : await partnershipService.getPartnershipFeedbacks(queryStr);
                rawData = (partnerRes.data || []).map(item => ({ ...item, isPartnership: true }));
              } else {
                const response = await feedbackService.getFeedbacksByCampus(queryStr);
                rawData = response.data || [];
              }
            } catch (err) {
              console.warn(`Failed to fetch ${reportType} feedbacks`, err);
            }
            
            if (rawData.length > 0) {
              const firstItem = rawData[0];
              const isFlat = firstItem.feedback_id !== undefined || firstItem.comments !== undefined || firstItem.rating !== undefined || firstItem.parent_id !== undefined;

              if (isFlat) {
                rawData.forEach((fb) => {
                  if (!fb) return;
                  const pId = fb.parent_id || fb.parentId;
                  const rId = fb.report_id || fb.reportId;
                  feedbackList.push({
                    id: fb.feedback_id || fb.id || `fb_${rId}`,
                    parentId: String(pId),
                    reportId: String(rId),
                    campId: fb.camp_id ? String(fb.camp_id) : '',
                    reportDate: fb.report_date ? String(fb.report_date).split('T')[0] : (fb.created_at ? String(fb.created_at).split('T')[0] : ''),
                    studentId: fb.student_id || '',
                    parentName: fb.parent_name || '',
                    studentName: fb.student_name || fb.studentName || (Array.isArray(fb.student_names) ? fb.student_names.join(', ') : fb.student_names) || (fb.student_first_name ? `${fb.student_first_name} ${fb.student_last_name || ''}`.trim() : '') || (fb.student && (fb.student.name || fb.student.student_name || fb.student.first_name)) || (fb.students && Array.isArray(fb.students) ? fb.students.map(s => s.name || s.student_name || s.first_name).join(', ') : '') || '',
                    teacherName: fb.teacher_name || fb.teacherName || '',
                    rating: Math.round(
                      ( (fb.learning_curriculum || 0) + 
                        (fb.classroom_activities || 0) + 
                        (fb.teacher_engagement || 0) + 
                        (fb.communication_updates || 0) ) / 4
                    ) || 5,
                    feedback: fb.comments || fb.feedback || fb.suggestions || '',
                    suggestions: fb.comments || fb.feedback || fb.suggestions || '',
                    createdAt: fb.created_at || fb.createdAt || new Date().toISOString(),
                    learning_curriculum: fb.learning_curriculum || 0,
                    classroom_activities: fb.classroom_activities || 0,
                    teacher_engagement: fb.teacher_engagement || 0,
                    communication_updates: fb.communication_updates || 0,
                    isRead: fb.is_read !== undefined ? fb.is_read : (fb.isRead || false),
                    isBelt: fb.isBelt,
                    isPartnership: fb.isPartnership,
                    campusName: fb.campus_name || fb.campusName || '',
                    className: fb.camp_name || fb.className || fb.camp_name || fb.name || ''
                  });
                });
              } else {
                rawData.forEach((campus) => {
                  const classesList = campus.camps || campus.belt_classes || [];
                  classesList.forEach((cls) => {
                    const reportsList = cls.reports || cls.daily_reports || cls.dailyReports || cls.weekly_reports || [];
                    reportsList.forEach((report) => {
                      const feedbacksList = report.feedbacks || report.feedback || [];
                      const arrayFeedbacks = Array.isArray(feedbacksList) ? feedbacksList : [feedbacksList];
                      arrayFeedbacks.forEach((fb) => {
                        if (!fb) return;
                        const pId = fb.parent_id || fb.parentId;
                        const rId = fb.report_id || fb.reportId || report.weekly_report_id;
                        feedbackList.push({
                          id: fb.feedback_id || fb.id || `fb_${rId}`,
                          parentId: String(pId),
                          reportId: String(rId),
                          campId: String(cls.camp_id || cls.id || cls.class_id || fb.camp_id || ''),
                          reportDate: report.report_date || report.date || (fb.created_at ? String(fb.created_at).split('T')[0] : ''),
                          studentId: fb.student_id || '',
                          parentName: fb.parent_name || '',
                          studentName: fb.student_name || fb.studentName || (Array.isArray(fb.student_names) ? fb.student_names.join(', ') : fb.student_names) || (fb.student_first_name ? `${fb.student_first_name} ${fb.student_last_name || ''}`.trim() : '') || (fb.student && (fb.student.name || fb.student.student_name || fb.student.first_name)) || (fb.students && Array.isArray(fb.students) ? fb.students.map(s => s.name || s.student_name || s.first_name).join(', ') : '') || '',
                          teacherName: fb.teacher_name || fb.teacherName || cls.teacher_name || cls.teacherName || '',
                          rating: Math.round(
                            ( (fb.learning_curriculum || 0) + 
                              (fb.classroom_activities || 0) + 
                              (fb.teacher_engagement || 0) + 
                              (fb.communication_updates || 0) ) / 4
                          ) || 5,
                          feedback: fb.comments || fb.feedback || fb.suggestions || '',
                          suggestions: fb.comments || fb.feedback || fb.suggestions || '',
                          createdAt: fb.created_at || fb.createdAt || new Date().toISOString(),
                          learning_curriculum: fb.learning_curriculum || 0,
                          classroom_activities: fb.classroom_activities || 0,
                          teacher_engagement: fb.teacher_engagement || 0,
                          communication_updates: fb.communication_updates || 0,
                          isRead: fb.is_read !== undefined ? fb.is_read : (fb.isRead || false),
                          isBelt: campus.isBelt || fb.isBelt,
                          isPartnership: campus.isPartnership || fb.isPartnership,
                          campusName: campus.campus_name || campus.campusName || '',
                          className: cls.class_name || cls.camp_name || cls.className || cls.name || ''
                        });
                      });
                    });
                  });
                });
              }
            }

            // Sort by createdAt descending
            feedbackList.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

            set({ feedback: feedbackList, isLoading: false });
            return;
          }

          const activities = get().activities;
          if (activities.length === 0) {
            await get().fetchActivities();
          }
          const currentActivities = get().activities;
          const parentId = currentUser.id;
          
          await Promise.allSettled(
            currentActivities.map(async (act) => {
              try {
                const response = await feedbackService.getReportFeedback(act.id, parentId);
                if (response.data) {
                  const classStudents = get().students.filter(s => String(s.campId) === String(act.campId) || s.campIds?.includes(String(act.campId)));
                  const matchingStudent = classStudents.find(s => String(s.parentId) === String(response.data.parent_id)) || get().students.find(s => String(s.parentId) === String(response.data.parent_id));
                  
                  feedbackList.push({
                    id: response.data.feedback_id || `fb_${act.id}`,
                    parentId: String(response.data.parent_id),
                    reportId: String(response.data.report_id),
                    studentId: matchingStudent ? matchingStudent.id : '',
                    rating: Math.round(
                      ( (response.data.learning_curriculum || 0) + 
                        (response.data.classroom_activities || 0) + 
                        (response.data.teacher_engagement || 0) + 
                        (response.data.communication_updates || 0) ) / 4
                    ) || 5,
                    feedback: response.data.comments || '',
                    suggestions: response.data.comments || '',
                    createdAt: response.data.created_at || act.date || new Date().toISOString(),
                    learning_curriculum: response.data.learning_curriculum || 0,
                    classroom_activities: response.data.classroom_activities || 0,
                    teacher_engagement: response.data.teacher_engagement || 0,
                    communication_updates: response.data.communication_updates || 0,
                    isRead: response.data.is_read || false,
                  });
                }
              } catch {
                // 404 is normal when a report does not have feedback
              }
            })
          );
          
          set({ feedback: feedbackList, isLoading: false });
        } catch (error) {
          console.error('Failed to fetch feedback:', error);
          set({ error: error.message, isLoading: false });
        }
      },

      updateFeedbackReadStatus: async (feedbackId, isRead) => {
        try {
          const fbItem = get().feedback.find(item => item.id === feedbackId);
          if (fbItem && fbItem.isBelt) {
            await beltService.updateFeedbackReadStatus(feedbackId, isRead);
          } else if (fbItem && fbItem.isPartnership) {
            const currentUser = useAuthStore.getState().user;
            if (currentUser?.role === 'teacher') {
              await partnershipService.updateTeacherPartnerFeedbackReadStatus(feedbackId, isRead);
            } else {
              await partnershipService.updateFeedbackReadStatus(feedbackId, isRead);
            }
          } else {
            await feedbackService.updateReadStatus(feedbackId, isRead);
          }
          const updatedFeedback = get().feedback.map((item) => 
            item.id === feedbackId ? { ...item, isRead } : item
          );
          set({ feedback: updatedFeedback });
        } catch (error) {
          console.error('Failed to update feedback read status:', error);
          throw error;
        }
      },

      fetchAttendance: async () => {
        try {
          set({ isLoading: true, error: null });
          const response = await api.get('/attendance');
          const mappedAttendance = response.data.map((att) => ({
            id: String(att.attendance_id),
            studentId: String(att.student_id),
            date: String(att.attendance_date),
            status: att.is_present ? ATTENDANCE_STATUS.PRESENT : ATTENDANCE_STATUS.ABSENT,
            notes: '',
          }));
          set({ attendance: mappedAttendance, isLoading: false });
        } catch (error) {
          console.error('Failed to fetch attendance:', error);
          set({ error: error.message, isLoading: false });
        }
      },

      fetchAccessLogs: async (type = 'daily', filters = {}) => {
        try {
          set({ isLoading: true, error: null });
          const params = {};
          if (filters.campId || filters.camp_id) {
            params.camp_id = filters.campId || filters.camp_id;
          }
          if (filters.parentId || filters.parent_id) {
            params.parent_id = filters.parentId || filters.parent_id;
          }
          if (filters.studentId || filters.student_id) {
            params.student_id = filters.studentId || filters.student_id;
          }
          if (filters.campusIds || filters.campus_ids || filters.campus_id) {
            const cid = filters.campusIds || filters.campus_ids || filters.campus_id;
            params.campus_ids = cid;
            params.campus_id = cid;
          }
          if (filters.reportDate || filters.report_date) {
            params.report_date = filters.reportDate || filters.report_date;
          }
          if (filters.from_date) {
            params.from_date = filters.from_date;
          }
          if (filters.to_date) {
            params.to_date = filters.to_date;
          }

          params.active_only = false;

          let logs = [];
          if (type === 'daily') {
            const dailyRes = await accessLogsService.getDailyAccessLogs(params).then(data => ({ data })).catch(() => ({ data: [] }));
            logs = (dailyRes.data || []).map(item => ({
              ...item,
              report_type: 'daily',
              report_date: item.report_date,
            }));
          } else if (type === 'belt') {
            let beltWeeklyRes = { data: [] };
            try {
              beltWeeklyRes = await beltService.getWeeklyAccessLogs(params).catch(() => ({ data: [] }));
            } catch(e) {
              console.warn("Error fetching weekly access logs:", e);
            }
            const rawBeltLogs = (beltWeeklyRes.data || []).filter(l => l.camp_name || l.class_name || l.camp_id);
            logs = rawBeltLogs.map(item => ({
              ...item,
              report_type: 'belt',
              report_date: item.email_sent_at ? item.email_sent_at.split('T')[0] : (item.report_date || ''),
            }));
          } else if (type === 'partnership') {
            let partnerRes = { data: [] };
            try {
              partnerRes = await partnershipService.getWeeklyAccessLogs(params).catch(() => ({ data: [] }));
            } catch(e) {
              console.warn("Error fetching partnership access logs:", e);
            }
            const rawPartnerLogs = Array.isArray(partnerRes.data) ? partnerRes.data : (partnerRes.data?.data || []);
            logs = rawPartnerLogs.map(item => ({
              ...item,
              report_type: 'partnership',
              report_date: item.email_sent_at ? item.email_sent_at.split('T')[0] : (item.report_date || ''),
            }));
          } else {
            const weeklyData = await accessLogsService.getWeeklyAccessLogs({
              campus_ids: params.campus_ids,
              camp_id: params.camp_id,
              parent_id: params.parent_id,
              student_id: params.student_id,
              report_date: params.report_date,
              from_date: params.from_date,
              to_date: params.to_date,
              active_only: false,
            }).catch(() => []);
            const rawWeekly = Array.isArray(weeklyData) ? weeklyData : (weeklyData?.data || []);
            logs = rawWeekly.map(item => ({
              ...item,
              report_type: 'weekly',
              report_date: item.email_sent_at ? item.email_sent_at.split('T')[0] : (item.report_date || ''),
            }));
          }

          set({ accessLogs: logs, isLoading: false });
        } catch (error) {
          console.error('Failed to fetch report access logs:', error);
          set({ accessLogs: [], error: error.message, isLoading: false });
        }
      },

      fetchCampParentEngagementSummary: async (campId = undefined, campusId = undefined, status = undefined, fromDate = undefined, toDate = undefined) => {
        try {
          set({ isLoading: true, error: null });
          const params = {};
          if (campId && campId !== 'all') params.camp_id = campId;
          if (campusId && campusId !== 'all') params.campus_id = campusId;
          if (status && status !== 'all') params.status = status;
          if (fromDate) params.from_date = fromDate;
          if (toDate) params.to_date = toDate;
          const response = { data: await engagementService.getParentEngagementSummary(params) };
          set({ campParentEngagementSummary: response.data || [], isLoading: false });
        } catch (error) {
          if (error.response?.status !== 404) {
            console.error('Failed to fetch camp parent engagement summary:', error);
          }
          set({ campParentEngagementSummary: [], error: null, isLoading: false });
        }
      },

      fetchBeltParentEngagementSummary: async (classId = undefined, campusId = undefined) => {
        try {
          set({ isLoading: true, error: null });
          const params = {};
          if (classId && classId !== 'all') params.class_id = classId;
          if (campusId && campusId !== 'all') params.campus_id = campusId;
          const response = await beltService.getParentEngagementSummary(params).catch(() => ({ data: [] }));
          set({ beltParentEngagementSummary: response.data || [], isLoading: false });
        } catch (error) {
          if (error.response?.status !== 404) {
            console.error('Failed to fetch belt parent engagement summary:', error);
          }
          set({ beltParentEngagementSummary: [], error: null, isLoading: false });
        }
      },

      fetchPartnershipParentEngagementSummary: async (classId = undefined, campusId = undefined) => {
        try {
          set({ isLoading: true, error: null });
          const params = {};
          if (classId && classId !== 'all') params.class_id = classId;
          if (campusId && campusId !== 'all') params.campus_id = campusId;
          const response = await partnershipService.getParentEngagementSummary(params).catch(() => ({ data: [] }));
          set({ partnershipParentEngagementSummary: response.data || [], isLoading: false });
        } catch (error) {
          if (error.response?.status !== 404) {
            console.error('Failed to fetch partnership parent engagement summary:', error);
          }
          set({ partnershipParentEngagementSummary: [], error: null, isLoading: false });
        }
      },

      fetchDashboardSummary: async (campusId = undefined, reportType = 'all', force = false) => {
        const activeCampusId = campusId || 'all';
        const key = `${activeCampusId}_${reportType}`;
        const cache = get().dashboardSummaryCache || {};
        const cachedEntry = cache[key];
        const CACHE_TTL_MS = 45 * 1000;
        const isCacheFresh = cachedEntry && (Date.now() - cachedEntry.ts < CACHE_TTL_MS);

        if (!force && isCacheFresh) {
          if (get().lastFetchedDashboardKey !== key || !get().dashboardSummary) {
            set({
              dashboardSummary: cachedEntry.data,
              lastFetchedDashboardKey: key,
              isLoading: false,
            });
          }
          return cachedEntry.data;
        }

        if (get().isFetchingDashboardSummary) return;

        try {
          const stateUpdates = { isFetchingDashboardSummary: true, error: null };
          if (cachedEntry?.data) {
            // Show cached data immediately while revalidating in background
            stateUpdates.dashboardSummary = cachedEntry.data;
            stateUpdates.isLoading = false;
          } else if (force || get().lastFetchedDashboardKey !== key) {
            stateUpdates.dashboardSummary = null;
            stateUpdates.isLoading = true;
          }
          set(stateUpdates);
          const params = {
            program: reportType || 'all',
          };
          if (campusId && campusId !== 'all') {
            params.campus_id = campusId;
          }
          if (force) {
            params.refresh = true;
          }
          const data = await dashboardService.getAllDashboardSummary(params);
          set({
            dashboardSummary: data,
            dashboardSummaryCache: {
              ...(get().dashboardSummaryCache || {}),
              [key]: { data, ts: Date.now() },
            },
            lastFetchedDashboardKey: key,
            isFetchingDashboardSummary: false,
            isLoading: false,
          });
          return data;
        } catch (error) {
          console.error('Failed to fetch dashboard summary:', error);
          set({ error: error.message, isFetchingDashboardSummary: false, isLoading: false });
        }
      },

      clearDashboardSummary: () => {
        set({ dashboardSummary: null, dashboardSummaryCache: {}, lastFetchedDashboardKey: null, isFetchingDashboardSummary: false });
      },

      fetchBeltDashboardSummary: async (campusId = undefined) => {
        const activeCampusId = campusId || 'all';
        if (get().isFetchingBeltDashboardSummary) return;
        
        try {
          set({ isFetchingBeltDashboardSummary: true, isLoading: true, error: null });
          const params = {};
          if (campusId && campusId !== 'all') {
            params.campus_id = campusId;
          }
          
          const response = await api.get('/dashboard/belt-summary', { params });
          const combinedData = response.data;
          
          set({ 
            beltDashboardSummary: combinedData, 
            lastFetchedBeltDashboardKey: activeCampusId,
            isFetchingBeltDashboardSummary: false, 
            isLoading: false 
          });
        } catch (error) {
          console.error('Failed to fetch belt dashboard summary:', error);
          set({ error: error.message, isFetchingBeltDashboardSummary: false, isLoading: false });
        }
      },

      fetchCampusDetails: async (campusId) => {
        try {
          set({ isLoading: true, error: null });
          const response = await api.get(`/campuses/${campusId}/details`);
          const campusName = response.data.campus_name || response.data.name || '';
          if (campusName) {
            sessionStorage.setItem('activeCampusName', campusName);
          }
          set({ campusDetails: response.data, isLoading: false });
        } catch (error) {
          console.error('Failed to fetch campus details:', error);
          set({ error: error.message, isLoading: false });
        }
      },

      fetchBouncedEmails: async (type = 'daily', filters = {}) => {
        try {
          set({ isLoading: true, error: null });
          const params = { report_type: type };
          if (filters.campId || filters.camp_id) {
            params.camp_id = filters.campId || filters.camp_id;
          }
          if (filters.parentId || filters.parent_id) {
            params.parent_id = filters.parentId || filters.parent_id;
          }
          if (filters.campusIds || filters.campus_ids) {
            params.campus_ids = filters.campusIds || filters.campus_ids;
          }
          if (filters.reportDate || filters.report_date) {
            params.report_date = filters.reportDate || filters.report_date;
          }
          if (filters.from_date) {
            params.from_date = filters.from_date;
          }
          if (filters.to_date) {
            params.to_date = filters.to_date;
          }
          let response;
          if (type === 'belt') {
            // Belt endpoint expects singular 'campus_id', 'camp_id' is unused but harmless
            if (filters.campusIds || filters.campus_ids) {
              params.campus_id = filters.campusIds || filters.campus_ids;
            }
            response = await api.get('/dashboard/belt/bounced-emails', { params });
          } else if (type === 'partnership') {
            if (filters.campusIds || filters.campus_ids) {
              params.campus_id = filters.campusIds || filters.campus_ids;
            }
            response = await partnershipService.getBouncedEmails(params).catch(() => ({ data: [] }));
          } else {
            params.report_type = type;
            response = await bouncedEmailsService.getBouncedEmails(params);
          }
          const rawData = Array.isArray(response.data) ? response.data : [];
          const mappedBounces = rawData.map(item => ({
            ...item,
            camp_id: item.camp_id,
            report_type: type,
          }));
          set({ bouncedEmails: mappedBounces, isLoading: false });
        } catch (error) {
          console.error('Failed to fetch bounced email logs:', error);
          set({ bouncedEmails: [], error: error.message, isLoading: false });
        }
      },

      fetchAllData: async () => {
        try {
          set({ isLoading: true, error: null });
          
          const currentUser = useAuthStore.getState().user;
          if (currentUser && (currentUser.role === 'admin' || currentUser.role === 'sub_director' || currentUser.role === 'special_admin' || currentUser.role === 'director' || currentUser.role === 'group_admin' || currentUser.role === 'owner')) {
            if (currentUser.role === 'special_admin') {
              useAuthStore.setState({
                user: {
                  ...currentUser,
                  campusIds: ['all'],
                  campus_ids: ['all'],
                  assignedClassIds: [],
                  assigned_class_ids: []
                }
              });
            } else {
              const hasCampusIds = currentUser?.campus_ids && currentUser.campus_ids.length > 0;
              if (!hasCampusIds) {
                try {
                  const adminResponse = await api.get(`/admin-users/${currentUser.id}`);
                  const campusIdsList = adminResponse.data.campus_ids || (adminResponse.data.campus_id ? [adminResponse.data.campus_id] : []);
                  const assignedClassIdsList = adminResponse.data.assigned_class_ids || [];
                  useAuthStore.setState({
                    user: {
                      ...currentUser,
                      campusIds: campusIdsList,
                      campus_ids: campusIdsList,
                      assignedClassIds: assignedClassIdsList,
                      assigned_class_ids: assignedClassIdsList
                    }
                  });
                } catch (err) {
                  console.error('Failed to pre-fetch admin profile scope:', err);
                }
              }
            }
          }

          const isAdminOrSuper = currentUser?.role === 'admin' || currentUser?.role === 'sub_director' || currentUser?.role === 'special_admin' || currentUser?.role === 'super_admin' || currentUser?.role === 'director' || currentUser?.role === 'group_admin' || currentUser?.role === 'owner';

          const promises = [
            get().fetchCamps(),
            get().fetchCampuses(),
            get().fetchActivities(),
            get().fetchFeedback(),
          ];

          if (isAdminOrSuper) {
            promises.push(
              get().fetchStudents(),
              get().fetchParents(),
              get().fetchTeachers(),
              get().fetchAttendance()
            );
          }

          await Promise.allSettled(promises);
          set({ isLoading: false });
        } catch (error) {
          console.error('Failed to fetch data:', error);
          set({ error: error.message, isLoading: false });
        }
      },

      // ============================================
      // CRUD OPERATIONS (now with API calls)
      // ============================================

      // Students
      addStudent: async (student) => {
        try {
          const names = (student.name || '').trim().split(/\s+/);
          const first_name = student.firstName || (names.length > 1 ? names[0] : names[0] || '');
          const last_name = student.lastName || (names.length > 1 ? names.slice(1).join(' ') : '');

          const payload = {
            first_name: first_name,
            last_name: last_name,
            age: student.age !== undefined ? parseInt(student.age) : 0,
            parent_id: isNaN(Number(student.parentId)) ? student.parentId : parseInt(student.parentId),
            campus_id: student.campusId || null,
          };

          const data = await studentService.createStudent(payload);
          const student_id = data.student_id || data.id;

          const enrollmentsUrl = '/enrollments';
          const targetClassIds = student.campIds || (student.campId ? [student.campId] : []);
          const enrollErrors = [];
          for (const cid of targetClassIds) {
            try {
              const postPayload = {
                student_id: isNaN(Number(student_id)) ? student_id : parseInt(student_id),
                camp_id: isNaN(Number(cid)) ? cid : parseInt(cid),
              };
              if (student.scheduled_days !== undefined) {
                postPayload.scheduled_days = student.scheduled_days;
              }
              if (student.enrolled_at !== undefined) {
                postPayload.enrolled_at = student.enrolled_at;
              }
              await api.post(enrollmentsUrl, postPayload);
            } catch (enrollError) {
              const msg = enrollError.response?.data?.detail || enrollError.message;
              enrollErrors.push(msg);
            }
          }

          const targetBeltIds = student.beltIds || [];
          for (const bid of targetBeltIds) {
            try {
              await api.post('/belt-enrollments', {
                student_id: isNaN(Number(student_id)) ? student_id : parseInt(student_id),
                class_id: bid,
                enrollment_date: new Date().toISOString().split('T')[0],
                start_date: new Date().toISOString().split('T')[0],
                status: 'active',
              });
            } catch (enrollError) {
              const msg = enrollError.response?.data?.detail || enrollError.message;
              enrollErrors.push(msg);
            }
          }

          await get().fetchStudents();

          if (enrollErrors.length > 0) {
            throw new Error(enrollErrors.join('\n'));
          }
          return student_id;
        } catch (error) {
          console.error('Failed to add student:', error);
          set({ error: error.message });
          throw error;
        }
      },

      updateEnrollment: async (enrollmentId, payload) => {
        try {
          await api.put(`/enrollments/${enrollmentId}`, payload);
        } catch (error) {
          console.error('Failed to update enrollment:', error);
          throw error;
        }
      },

      updateStudent: async (id, updates) => {
        try {
          const names = updates.name ? updates.name.trim().split(/\s+/) : [];
          const first_name = names.length > 1 ? names.slice(0, -1).join(' ') : names[0] || '';
          const last_name = names.length > 1 ? names[names.length - 1] : '';

          const payload = {};
          if (updates.name) {
            payload.first_name = first_name;
            payload.last_name = last_name;
          }
          if (updates.age !== undefined) {
            payload.age = isNaN(Number(updates.age)) ? updates.age : parseInt(updates.age);
          }
          if (updates.parentId) {
            payload.parent_id = isNaN(Number(updates.parentId)) ? updates.parentId : parseInt(updates.parentId);
          }
          if (updates.campusId !== undefined) {
            payload.campus_id = updates.campusId;
          }

          await studentService.updateStudent(id, payload);

          const enrollErrors = [];

          if (updates.campIds) {
            try {
              const enrollmentsUrl = '/enrollments';
              // Fetch existing enrollments
              const enrollResponse = await api.get('/enrollments');
              const enrollments = enrollResponse.data;
              
              // Current enrollments for this student
              const currentStudentEnrollments = enrollments.filter(e => String(e.student_id) === String(id));
              const currentClassIds = currentStudentEnrollments.map(e => String(e.camp_id));
              const targetClassIds = updates.campIds.map(cid => String(cid));

              // Delete old ones
              for (const old of currentStudentEnrollments) {
                if (!targetClassIds.includes(String(old.camp_id))) {
                  await api.delete(`${enrollmentsUrl}/${old.enrollment_id}`);
                }
              }

              // Add new ones
              for (const targetId of targetClassIds) {
                if (!currentClassIds.includes(targetId)) {
                  try {
                    const postPayload = {
                      student_id: isNaN(Number(id)) ? id : parseInt(id),
                      camp_id: isNaN(Number(targetId)) ? targetId : parseInt(targetId),
                    };
                    if (updates.scheduled_days !== undefined) {
                      postPayload.scheduled_days = updates.scheduled_days;
                    }
                    if (updates.enrolled_at !== undefined) {
                      postPayload.enrolled_at = updates.enrolled_at;
                    }
                    await api.post(enrollmentsUrl, postPayload);
                  } catch (error) {
                    const msg = error.response?.data?.detail || error.message;
                    enrollErrors.push(msg);
                  }
                }
              }
            } catch (enrollError) {
              console.error('Failed to update student class enrollments:', enrollError);
              enrollErrors.push(enrollError.message);
            }
          } else if (updates.campId) {
            try {
              const enrollmentsUrl = '/enrollments';
              // Fetch existing enrollments
              const enrollResponse = await api.get('/enrollments');
              const enrollments = enrollResponse.data;
              
              // Find and delete previous enrollments for this student
              const oldEnrollments = enrollments.filter(e => String(e.student_id) === String(id));
              for (const old of oldEnrollments) {
                await api.delete(`${enrollmentsUrl}/${old.enrollment_id}`);
              }

              // Create new class enrollment row
              try {
                await api.post(enrollmentsUrl, {
                  student_id: isNaN(Number(id)) ? id : parseInt(id),
                  camp_id: isNaN(Number(updates.campId)) ? updates.campId : parseInt(updates.campId),
                });
              } catch (error) {
                const msg = error.response?.data?.detail || error.message;
                enrollErrors.push(msg);
              }
            } catch (enrollError) {
              console.error('Failed to update student class enrollment:', enrollError);
              enrollErrors.push(enrollError.message);
            }
          }
          
          if (updates.beltIds) {
            try {
              const beltEnrollmentsUrl = '/belt-enrollments';
              const enrollResponse = await api.get(beltEnrollmentsUrl, { params: { student_id: String(id) } });
              const enrollments = Array.isArray(enrollResponse.data) ? enrollResponse.data : [];
              
              const currentStudentEnrollments = enrollments.filter(e => String(e.student_id) === String(id));
              const currentBeltIds = currentStudentEnrollments.map(e => String(e.class_id));
              const targetBeltIds = updates.beltIds.map(cid => String(cid));

              // Delete old ones
              for (const old of currentStudentEnrollments) {
                if (!targetBeltIds.includes(String(old.class_id))) {
                  await api.delete(`${beltEnrollmentsUrl}/${old.id || old.enrollment_id}`);
                }
              }

              // Add new ones
              for (const targetId of targetBeltIds) {
                if (!currentBeltIds.includes(targetId)) {
                  try {
                    await api.post(beltEnrollmentsUrl, {
                      student_id: isNaN(Number(id)) ? id : parseInt(id),
                      class_id: targetId, // Use string for UUID or int if applicable, API typically handles
                      enrollment_date: new Date().toISOString().split('T')[0],
                      start_date: new Date().toISOString().split('T')[0],
                      status: 'active',
                    });
                  } catch (error) {
                    const msg = error.response?.data?.detail || error.message;
                    enrollErrors.push(msg);
                  }
                }
              }
            } catch (enrollError) {
              console.error('Failed to update student belt enrollments:', enrollError);
              enrollErrors.push(enrollError.message);
            }
          }

          await get().fetchStudents();

          if (enrollErrors.length > 0) {
            throw new Error(enrollErrors.join('\n'));
          }
        } catch (error) {
          console.error('Failed to update student:', error);
          set({ error: error.message });
          throw error;
        }

      },

      deleteStudent: async (id) => {
        try {
          const studentToDelete = get().students.find((student) => student.id === id);
          const parentId = studentToDelete?.parentId;
          
          await studentService.deleteStudent(id);
          set({ students: get().students.filter((student) => student.id !== id) });

          if (parentId) {
            const otherStudents = get().students.filter((student) => student.id !== id && String(student.parentId) === String(parentId));
            if (otherStudents.length === 0) {
              try {
                await api.delete(`/parents/${parentId}`);
                set({ parents: get().parents.filter((parent) => parent.id !== parentId) });
              } catch (parentErr) {
                console.warn('Failed to delete associated parent:', parentErr);
              }
            }
          }
        } catch (error) {
          console.error('Failed to delete student:', error);
          set({ error: error.message });
          throw error;
        }
      },

      // Parents
      addParent: async (parent) => {
        try {
          const payload = {
            parent_name: parent.parent_name || parent.name || '',
            parent_email: parent.parent_email || parent.email || null,
            parent_phone: parent.parent_phone || parent.phone || '',
            parent_email_2: parent.parent_email_2 || parent.email2 || parent.parentEmail2 || null,
            parent_first_name_2: parent.parent_first_name_2 || parent.firstName2 || parent.parentFirstName2 || null,
            parent_last_name_2: parent.parent_last_name_2 || parent.lastName2 || parent.parentLastName2 || null,
            parent_phone_2: parent.parent_phone_2 || parent.phone2 || parent.parentPhone2 || null,
            parent_work_email: parent.parent_work_email || parent.parentWorkEmail || null,
            parent_work_email_2: parent.parent_work_email_2 || parent.parentWorkEmail2 || null,
          };

          const response = await api.post('/parents', payload);
          await get().fetchParents();
          return response.data;
        } catch (error) {
          console.error('Failed to add parent:', error);
          set({ error: error.message });
          throw error;
        }
      },

      updateParent: async (id, updates) => {
        try {
          const payload = {
            parent_name: updates.parent_name || updates.name || '',
            parent_email: updates.parent_email || updates.email || null,
            parent_phone: updates.parent_phone || updates.phone || '',
            parent_email_2: updates.parent_email_2 || updates.email2 || updates.parentEmail2 || null,
            parent_first_name_2: updates.parent_first_name_2 || updates.firstName2 || updates.parentFirstName2 || null,
            parent_last_name_2: updates.parent_last_name_2 || updates.lastName2 || updates.parentLastName2 || null,
            parent_phone_2: updates.parent_phone_2 || updates.phone2 || updates.parentPhone2 || null,
            parent_work_email: updates.parent_work_email || updates.parentWorkEmail || null,
            parent_work_email_2: updates.parent_work_email_2 || updates.parentWorkEmail2 || null,
            username: updates.username,
          };

          await api.put(`/parents/${id}`, payload);
          await get().fetchParents();
        } catch (error) {
          console.error('Failed to update parent:', error);
          set({ error: error.message });
          throw error;
        }
      },

      // Teachers (Admin Users with role == teacher)
      addTeacher: async (teacher) => {
        try {
          const assignedClassIds = teacher.assignedClassIds || [];
          const classesState = get().camps || [];
          const classCampuses = classesState
            .filter(cls => assignedClassIds.map(String).includes(String(cls.id)))
            .map(cls => cls.campusId)
            .filter(Boolean)
            .map(String);
          const selectedCampusId = teacher.campusId ? String(teacher.campusId) : null;
          const mergedCampusIds = Array.from(
            new Set([
              ...(selectedCampusId ? [selectedCampusId] : []),
              ...classCampuses
            ])
          ).filter(cId => cId !== 'all');

          const payload = {
            admin_name: teacher.name,
            admin_email: teacher.email,
            password: teacher.password,
            role: 'teacher',
            is_active: true,
            campus_ids: mergedCampusIds,
            campus_id: selectedCampusId || mergedCampusIds[0] || null
          };

          const responseData = await teacherService.createTeacher(payload);
          
          // Handle class teacher assignments if campIds are provided
          if (teacher.assignedClassIds && teacher.assignedClassIds.length > 0) {
            for (const campId of teacher.assignedClassIds) {
              try {
                await api.post('/camp-teachers', {
                  camp_id: isNaN(Number(campId)) ? campId : parseInt(campId),
                  teacher_id: isNaN(Number(responseData.admin_id)) ? responseData.admin_id : parseInt(responseData.admin_id)
                });
              } catch (assignError) {
                console.error('Failed to assign class to teacher:', assignError);
              }
            }
          }

          if (teacher.assignedBeltClassIds && teacher.assignedBeltClassIds.length > 0) {
            for (const beltClassId of teacher.assignedBeltClassIds) {
              try {
                await api.post('/belt-teachers', {
                  class_id: beltClassId,
                  teacher_id: responseData.admin_id,
                  is_primary: true
                });
              } catch (assignError) {
                console.error('Failed to assign belt class to teacher:', assignError);
              }
            }
          }

          await get().fetchTeachers(true);
          await get().fetchCamps(); // refresh camps to sync teacher assignments
          await get().fetchBeltClasses(true); // refresh belt classes
        } catch (error) {
          console.error('Failed to add teacher:', error);
          set({ error: error.message });
          throw error;
        }
      },

      updateTeacher: async (id, updates) => {
        try {
          const currentUser = useAuthStore.getState().user;
          const creatorCampusIds = currentUser?.campusIds || (currentUser?.campusId ? [currentUser.campusId] : []);
          const assignedClassIds = updates.assignedClassIds || [];
          const classesState = get().camps || [];
          const classCampuses = classesState
            .filter(cls => assignedClassIds.map(String).includes(String(cls.id)))
            .map(cls => cls.campusId)
            .filter(Boolean)
            .map(String);
          const selectedCampusId = updates.campusId ? String(updates.campusId) : null;
          
          // Preserve campuses that the current admin doesn't manage to avoid changing/removing them
          const existingTeacher = get().teachers.find(t => String(t.id) === String(id));
          const existingCampusIds = existingTeacher?.campusIds || [];
          const unmanagedCampusIds = existingCampusIds.filter(cId => 
            !creatorCampusIds.map(String).includes(String(cId))
          );

          const mergedCampusIds = Array.from(
            new Set([
              ...(selectedCampusId ? [selectedCampusId] : []),
              ...classCampuses,
              ...unmanagedCampusIds.map(String)
            ])
          ).filter(cId => cId !== 'all');

          const finalCampusId = selectedCampusId || 
            (existingTeacher?.campusId && !creatorCampusIds.map(String).includes(String(existingTeacher.campusId)) ? existingTeacher.campusId : null) || 
            mergedCampusIds[0] || null;

          const payload = {
            admin_name: updates.name,
            admin_email: updates.email,
            role: 'teacher',
            is_active: true,
            campus_ids: mergedCampusIds,
            campus_id: finalCampusId
          };
          if (updates.password) {
            payload.password = updates.password;
          }

          await teacherService.updateTeacher(id, payload);

          // Handle updating class assignments by deleting existing ones and creating new ones
          if (updates.assignedClassIds) {
            try {
              // Delete current class assignments for this teacher
              const classTeachersResponse = await api.get('/camp-teachers');
              const assignments = classTeachersResponse.data;
              const oldAssignments = assignments.filter(a => String(a.teacher_id) === String(id));
              
              for (const old of oldAssignments) {
                await api.delete('/camp-teachers', {
                  data: {
                    camp_id: isNaN(Number(old.camp_id || old.camp_id)) ? (old.camp_id || old.camp_id) : parseInt(old.camp_id || old.camp_id),
                    teacher_id: isNaN(Number(old.teacher_id)) ? old.teacher_id : parseInt(old.teacher_id)
                  }
                });
              }

              // Create new assignments
              for (const campId of updates.assignedClassIds) {
                await api.post('/camp-teachers', {
                  camp_id: isNaN(Number(campId)) ? campId : parseInt(campId),
                  teacher_id: isNaN(Number(id)) ? id : parseInt(id)
                });
              }
            } catch (assignError) {
              console.error('Failed to update class assignments:', assignError);
            }
          }

          if (updates.assignedBeltClassIds) {
            try {
              const overviewRes = await api.get('/belts/classes/overview').catch(() => ({ data: [] }));
              const currentBelts = Array.isArray(overviewRes.data) ? overviewRes.data : [];
              const oldAssignments = currentBelts.filter(c => String(c.teacher_id || c.teacherId) === String(id));
              
              for (const old of oldAssignments) {
                const classId = old.class_id || old.id;
                await api.delete('/belt-teachers', {
                  data: {
                    class_id: classId,
                    teacher_id: id
                  }
                }).catch(() => {});
              }

              for (const beltClassId of updates.assignedBeltClassIds) {
                await api.post('/belt-teachers', {
                  class_id: beltClassId,
                  teacher_id: id,
                  is_primary: true
                });
              }
            } catch (assignError) {
              console.error('Failed to update belt class assignments:', assignError);
            }
          }

          await get().fetchTeachers(true);
          await get().fetchCamps();
        } catch (error) {
          console.error('Failed to update teacher:', error);
          set({ error: error.message });
          throw error;
        }
      },

      deleteTeacher: async (id) => {
        try {
          // Optimistically remove teacher from local store immediately so UI updates without waiting or reloading
          set((state) => ({
            teachers: (state.teachers || []).filter((t) => String(t.id) !== String(id))
          }));

          await teacherService.deleteTeacher(id);

          const activeCampusId = sessionStorage.getItem("activeCampusId");
          await get().fetchTeachers(activeCampusId || undefined, true);
        } catch (error) {
          console.error('Failed to delete teacher:', error);
          // If deletion failed, refetch to restore correct state
          const activeCampusId = sessionStorage.getItem("activeCampusId");
          await get().fetchTeachers(activeCampusId || undefined, true).catch(() => {});
          set({ error: error.message });
          throw error;
        }
      },

      unassignCampFromTeacher: async (teacherId, campId) => {
        try {
          await api.delete('/camp-teachers', {
            data: {
              camp_id: isNaN(Number(campId)) ? campId : parseInt(campId),
              teacher_id: isNaN(Number(teacherId)) ? teacherId : parseInt(teacherId)
            }
          });
          await get().fetchTeachers();
          await get().fetchCamps();
        } catch (error) {
          console.error('Failed to unassign class from teacher:', error);
          set({ error: error.message });
          throw error;
        }
      },

      deleteParent: async (id) => {
        try {
          await api.delete(`/parents/${id}`);
          set({ parents: get().parents.filter((parent) => parent.id !== id) });
        } catch (error) {
          console.error('Failed to delete parent:', error);
          set({ error: error.message });
          throw error;
        }
      },

      // Camps
      addCamp: async (classData) => {
        try {
          const todayStr = new Date().toISOString().split('T')[0];
          const payload = {
            camp_name: classData.name || '',
            camp_description: classData.description || '',
            start_date: classData.startDate || todayStr,
            end_date: classData.endDate || todayStr,
            week_start_date: classData.weekStartDate || todayStr,
            campus_id: classData.campusId ? String(classData.campusId) : null,
            start_time: classData.startTime || '09:00',
            end_time: classData.endTime || '16:00'
          };
          const response = { data: await campService.createCamp(payload) };

          const teacherIds = classData.teacherIds || (classData.teacherId ? [classData.teacherId] : []);
          for (const tId of teacherIds) {
            if (tId) {
              try {
                await campService.assignTeacher({
                  camp_id: isNaN(Number(response.data.camp_id)) ? response.data.camp_id : parseInt(response.data.camp_id),
                  teacher_id: isNaN(Number(tId)) ? tId : parseInt(tId)
                });
              } catch (err) {
                console.error('Failed to link teacher to new class:', err);
              }
            }
          }

          await get().fetchCamps();
          const activeCampusId = classData.campusId || get().campusDetails?.campus_id;
          if (activeCampusId) {
            await get().fetchCampusDetails(activeCampusId);
          }
        } catch (error) {
          console.error('Failed to add class:', error);
          set({ error: error.message });
          throw error;
        }
      },

      updateCamp: async (id, updates) => {
        try {
          const todayStr = new Date().toISOString().split('T')[0];
          const payload = {
            camp_name: updates.name,
            camp_description: updates.description,
            start_date: updates.startDate || todayStr,
            end_date: updates.endDate || todayStr,
            week_start_date: updates.weekStartDate || todayStr,
            campus_id: updates.campusId ? String(updates.campusId) : null,
            start_time: updates.startTime || '09:00',
            end_time: updates.endTime || '16:00'
          };
          await campService.updateCamp(id, payload);

          if (updates.teacherIds || updates.teacherId) {
            try {
              const assignments = await campService.getCampTeachers();
              const classIdStr = String(id);

              const oldAssignments = assignments.filter(a => String(a.camp_id || a.camp_id) === classIdStr);

              for (const old of oldAssignments) {
                await campService.removeTeacher({
                  camp_id: isNaN(Number(old.camp_id || old.camp_id)) ? (old.camp_id || old.camp_id) : parseInt(old.camp_id || old.camp_id),
                  teacher_id: isNaN(Number(old.teacher_id)) ? old.teacher_id : parseInt(old.teacher_id)
                });
              }

              const newTeacherIds = updates.teacherIds || (updates.teacherId ? [updates.teacherId] : []);
              for (const tId of newTeacherIds) {
                if (tId) {
                  await campService.assignTeacher({
                    camp_id: isNaN(Number(id)) ? id : parseInt(id),
                    teacher_id: isNaN(Number(tId)) ? tId : parseInt(tId)
                  });
                }
              }
            } catch (err) {
              console.error('Failed to update class teacher assignment:', err);
            }
          }

          await get().fetchCamps();
          const activeCampusId = updates.campusId || get().campusDetails?.campus_id;
          if (activeCampusId) {
            await get().fetchCampusDetails(activeCampusId);
          }
        } catch (error) {
          console.error('Failed to update class:', error);
          set({ error: error.message });
          throw error;
        }
      },

      deleteCamp: async (id) => {
        try {
          await campService.deleteCamp(id);
          await get().fetchCamps();
          const activeCampusId = get().campusDetails?.campus_id;
          if (activeCampusId) {
            await get().fetchCampusDetails(activeCampusId);
          }
        } catch (error) {
          console.error('Failed to delete class:', error);
          set({ error: error.message });
          throw error;
        }
      },

      // Activities (Managed in local/mock state since backend has no database table)
      addActivity: async (activity) => {
        try {
          const newId = activity.id || String(Date.now());
          const newActivity = {
            ...activity,
            id: newId,
            published: activity.published || false
          };
          set({ activities: [...get().activities, newActivity] });
        } catch (error) {
          console.error('Failed to add activity:', error);
          throw error;
        }
      },

      updateActivity: async (id, updates) => {
        try {
          set({
            activities: get().activities.map((activity) =>
              activity.id === id ? { ...activity, ...updates } : activity
            ),
          });
        } catch (error) {
          console.error('Failed to update activity:', error);
          throw error;
        }
      },

      deleteActivity: async (id) => {
        try {
          await api.delete(`/teacher/reports/${id}`);
          await get().fetchActivities();
          await get().fetchFeedback();
        } catch (error) {
          console.error('Failed to delete activity:', error);
          throw error;
        }
      },

      publishActivity: async (id) => {
        try {
          get().updateActivity(id, { published: true });
        } catch (error) {
          console.error('Failed to publish activity:', error);
          throw error;
        }
      },

      sendCampSummary: async (campId, studentIds, summaryText) => {
        try {
          const formData = new FormData();
          formData.append('camp_id', parseInt(campId));
          formData.append('student_ids_str', JSON.stringify(studentIds.map(id => parseInt(id))));
          formData.append('summary', summaryText);
          
          const response = await api.post('/teacher/camp-summary', formData, {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          });
          return response.data;
        } catch (error) {
          console.error('Failed to send class summary email:', error);
          throw error;
        }
      },

      sendReportEmail: async (campId, date, emailDetails) => {
        try {
          const safeDateStr = date ? String(date).split('T')[0] : date;
          const payload = {
            camp_id: campId,
            attendance_date: safeDateStr,
            subject: emailDetails.subject,
            body_content: emailDetails.body || emailDetails.body_content || '',
          };
          const response = await api.post('/teacher/send-report-email', payload, { timeout: 0 });
          return response.data;
        } catch (error) {
          console.error('Failed to send report email:', error);
          throw error;
        }
      },

      sendWeeklyReportEmail: async (weeklyReportId, emailDetails) => {
        try {
          const payload = {
            weekly_report_id: weeklyReportId,
            subject: emailDetails.subject,
            body_content: emailDetails.body || emailDetails.body_content || '',
          };
          
          const response = await api.post('/teacher/send-weekly-report-email', payload, { timeout: 0 });
          return response.data;
        } catch (error) {
          console.error('Failed to send weekly report email:', error);
          throw error;
        }
      },

      upsertDailyReport: async (payload) => {
        try {
          const response = await api.post('/teacher/reports', payload);
          await get().fetchActivities();
          return response.data;
        } catch (error) {
          console.error('Failed to upsert daily report:', error);
          throw error;
        }
      },

      updateDailyReport: async (reportId, payload) => {
        try {
          const response = await api.put(`/teacher/reports/${reportId}`, payload);
          await get().fetchActivities();
          return response.data;
        } catch (error) {
          console.error('Failed to update daily report:', error);
          throw error;
        }
      },

      fetchDailyReport: async (campId, reportDate) => {
        try {
          const safeDateStr = reportDate ? String(reportDate).split('T')[0] : reportDate;
          const currentUser = useAuthStore.getState().user;
          const url = currentUser?.role === 'parent'
            ? `/parent-portal/camps/${campId}/reports/${safeDateStr}`
            : `/teacher/camps/${campId}/reports/${safeDateStr}`;
          const response = await api.get(url);
          return response.data;
        } catch (error) {
          if (error.response?.status !== 404) {
            console.error('Failed to fetch daily report:', error);
          }
          throw error;
        }
      },

      uploadFile: async (file) => {
        try {
          const formData = new FormData();
          formData.append('file', file);
          const response = await api.post('/teacher/upload', formData, {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          });
          return response.data;
        } catch (error) {
          console.error('Failed to upload file:', error);
          throw error;
        }
      },

      // Feedback (Managed in local state since backend has no table)
      addFeedback: async (feedback) => {
        try {
          const newId = String(get().feedback.length + 1);
          set({ feedback: [...get().feedback, { ...feedback, id: newId }] });
        } catch (error) {
          console.error('Failed to add feedback:', error);
          throw error;
        }
      },
}));

export default useDataStore;
