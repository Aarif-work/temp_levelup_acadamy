import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { useDataStore } from '../../../store/useDataStore';
import { useAuthStore } from '../../../store/useAuthStore';
import { formatAmericanDate } from '../../../utils/date';
import api from '../../../utils/api';
import { dashboardService } from '../services/dashboardApi';

export function useDashboard() {
  const { campusId: routeCampusId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const {
    camps,
    campuses,
    beltClasses,
    partnershipClasses,
    dashboardSummary,
    fetchDashboardSummary,
    clearDashboardSummary,
    students,
    isLoading,
    sendReportEmail,
    fetchCampusDetails,
  } = useDataStore();

  const activeCampusId = routeCampusId || searchParams.get('campusId') || sessionStorage.getItem('activeCampusId');
  const activeCampusName = useMemo(() => {
    if (!activeCampusId || activeCampusId === 'all' || activeCampusId === 'undefined' || activeCampusId === 'null') {
      return '';
    }
    const activeCamp = (campuses || []).find((c) => String(c.id || c.campus_id) === String(activeCampusId));
    if (activeCamp) return activeCamp.campus_name || activeCamp.name || '';
    const storedName = sessionStorage.getItem('activeCampusName');
    if (storedName && storedName.toLowerCase() !== 'all') {
      return storedName;
    }
    return '';
  }, [campuses, activeCampusId]);

  useEffect(() => {
    if (activeCampusId && activeCampusId !== 'all') {
      const activeCamp = (campuses || []).find((c) => String(c.id || c.campus_id) === String(activeCampusId));
      if (activeCamp) {
        const correctName = activeCamp.campus_name || activeCamp.name || '';
        if (correctName && sessionStorage.getItem('activeCampusName') !== correctName) {
          sessionStorage.setItem('activeCampusName', correctName);
          const slug = correctName.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]+/g, '');
          sessionStorage.setItem('activeCampusNameSlug', slug);
        }
      } else if (fetchCampusDetails) {
        fetchCampusDetails(activeCampusId);
      }
    }
  }, [activeCampusId, campuses, fetchCampusDetails]);

  const { user: currentUser } = useAuthStore();

  const [reportType, setReportType] = useState('all');
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [showStudentEditModal, setShowStudentEditModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [fixMissingEmailState, setFixMissingEmailState] = useState({
    open: false,
    studentId: '',
    studentName: '',
    parentName: '',
    email: '',
  });
  const [isUpdatingEmail, setIsUpdatingEmail] = useState(false);
  const [updateEmailError, setUpdateEmailError] = useState(null);

  const [showSendConfirm, setShowSendConfirm] = useState(false);
  const [reportToSend, setReportToSend] = useState(null);
  const [isSendingReport, setIsSendingReport] = useState(false);

  const [showShareModal, setShowShareModal] = useState(false);
  const [sharingActivity, setSharingActivity] = useState(null);
  const [showShareWeeklyModal, setShowShareWeeklyModal] = useState(false);
  const [sharingWeeklyReport, setSharingWeeklyReport] = useState(null);
  const [allCampStudents, setAllClassStudents] = useState([]);
  const [modalStudentsLoading, setModalStudentsLoading] = useState(false);
  const [modalParents, setModalParents] = useState([]);
  const [notification, setNotification] = useState({
    show: false,
    message: "",
    type: "success",
  });

  const triggerNotification = useCallback((message, type = "success") => {
    setNotification({ show: true, message, type });
    setTimeout(() => {
      setNotification((prev) => ({ ...prev, show: false }));
    }, 4000);
  }, []);

  useEffect(() => {
    if (showShareModal && sharingActivity?.campId && sharingActivity?.date) {
      Promise.resolve().then(() => {
        setModalStudentsLoading(true);
      });
      const isTeacher = currentUser?.role === "teacher";
      const fetchStudents = api.get(`/camps/${sharingActivity.campId}/students`)
        .catch(() => api.get(`/teacher/camps/${sharingActivity.campId}/students`))
        .catch(() => ({ data: [] }));

      const fetchAttendance = isTeacher
        ? api.get(`/teacher/camps/${sharingActivity.campId}/attendance?attendance_date=${sharingActivity.date}`).catch(() => ({ data: [] }))
        : api.get(`/attendance/camp/${sharingActivity.campId}?attendance_date=${sharingActivity.date}`).catch(() => ({ data: [] }));

      const fetchCredentials = api.get(`/teacher/camps/${sharingActivity.campId}/parent-credentials`).catch(() => ({ data: [] }));
      const fetchParentsList = api.get('/parents').catch(() => ({ data: [] }));

      Promise.all([fetchStudents, fetchAttendance, fetchCredentials, fetchParentsList])
        .then(([studentsRes, attendanceRes, credentialsRes, parentsRes]) => {
          const rawStudents = studentsRes.data || [];
          const rawAttendance = attendanceRes.data || [];
          const rawCredentials = credentialsRes.data || [];
          const rawParents = parentsRes.data || [];

          const parentsMap = {};
          rawParents.forEach(p => {
            parentsMap[String(p.parent_id || p.id)] = p;
          });

          // Build mappedParents
          const mappedParents = [];
          const addedParentIds = new Set();

          rawCredentials.forEach(c => {
            const pId = String(c.parent_id || '');
            if (pId && !addedParentIds.has(pId)) {
              addedParentIds.add(pId);
              mappedParents.push({
                id: pId,
                name: c.parent_name || parentsMap[pId]?.parent_name || 'Parent',
                email: c.parent_email || parentsMap[pId]?.parent_email || ''
              });
            }
          });

          rawParents.forEach(p => {
            const pId = String(p.parent_id || p.id || '');
            if (pId && !addedParentIds.has(pId)) {
              addedParentIds.add(pId);
              mappedParents.push({
                id: pId,
                name: p.parent_name || p.name || 'Parent',
                email: p.parent_email || p.email || p.parent_email_2 || p.parent_work_email || ''
              });
            }
          });

          setModalParents(mappedParents);

          const attendanceMap = {};
          rawAttendance.forEach(r => {
            const recDate = r.attendance_date ? String(r.attendance_date).split('T')[0] : '';
            const targetDate = sharingActivity.date ? String(sharingActivity.date).split('T')[0] : '';
            if (recDate === targetDate || !r.attendance_date) {
              attendanceMap[String(r.student_id)] = {
                isPresent: r.is_present === null || r.is_present === undefined ? undefined : (r.is_present === true),
                attendanceId: r.attendance_id,
                checkinTime: r.checkin_time,
              };
            }
          });

          const mappedAll = rawStudents.map((s) => {
            const sId = String(s.student_id || s.id);
            const att = attendanceMap[sId] || {
              isPresent: undefined,
              attendanceId: undefined,
              checkinTime: new Date().toISOString(),
            };
            const pId = String(s.parent_id || s.parentId || '');
            const matchedParent = parentsMap[pId] || mappedParents.find(p => String(p.id) === pId);
            const pEmail = s.parent_email || s.parentEmail || matchedParent?.email || matchedParent?.parent_email || matchedParent?.parentEmail || '';
            const pName = s.parent_name || s.parentName || matchedParent?.name || matchedParent?.parent_name || matchedParent?.parentName || '';

            return {
              id: sId,
              name: `${s.first_name || ""} ${s.last_name || ""}`.trim() || s.name || "Student",
              photo: s.photo || `https://api.dicebear.com/7.x/avataaars/svg?seed=${s.first_name || "student"}`,
              parentId: pId,
              parentEmail: pEmail,
              parent_email: pEmail,
              parentName: pName,
              parent_name: pName,
              enrollmentDate: s.created_at?.split("T")[0] || new Date().toISOString().split("T")[0],
              isPresent: att.isPresent,
              attendanceId: att.attendanceId,
              checkinTime: att.checkinTime,
            };
          });

          setAllClassStudents(mappedAll);
        })
        .catch((err) => {
          console.error("Failed to fetch dashboard modal students and parents:", err);
        })
        .finally(() => {
          setModalStudentsLoading(false);
        });
    } else {
      setTimeout(() => {
        setAllClassStudents([]);
        setModalStudentsLoading(false);
      }, 0);
    }
  }, [
    showShareModal,
    sharingActivity?.campId,
    sharingActivity?.date,
    currentUser?.role,
  ]);

  const loadDashboardData = useCallback(async (force = false) => {
    try {
      setDashboardLoading(true);
      const targetCampusId = routeCampusId || searchParams.get('campusId') || sessionStorage.getItem('activeCampusId');
      await fetchDashboardSummary(targetCampusId, reportType, force);
    } catch (err) {
      console.error('Failed to refresh dashboard data:', err);
    } finally {
      setDashboardLoading(false);
    }
  }, [
    fetchDashboardSummary,
    routeCampusId,
    searchParams,
    reportType
  ]);

  const handleConfirmSendReport = async () => {
    if (!reportToSend) return;
    setIsSendingReport(true);
    try {
      const activeId = reportToSend.campId || reportToSend.camp_id;
      const className = reportToSend.className || reportToSend.title;
      const subject = `Camp Report: ${className} - ${formatAmericanDate(reportToSend.date)}`;
      const previewLink = `${window.location.origin}/teacher/camp-report/preview/${encodeURIComponent(className)}/${reportToSend.date}?campId=${activeId}`;
      const body = `Interactive Camp Report Link: ${previewLink}`;

      await sendReportEmail(activeId, reportToSend.date, { subject, body });
      setShowSendConfirm(false);
      setReportToSend(null);
      loadDashboardData(true);
    } catch (err) {
      alert(err.response?.data?.detail || err.message || 'Failed to send report');
    } finally {
      setIsSendingReport(false);
    }
  };

  const handleUpdateParentEmail = async (e) => {
    e.preventDefault();
    if (!fixMissingEmailState.email.trim()) {
      setUpdateEmailError("Email is required");
      return;
    }
    setIsUpdatingEmail(true);
    setUpdateEmailError(null);
    try {
      await dashboardService.updateParentEmail(
          fixMissingEmailState.studentId,
          fixMissingEmailState.email.trim()
      );
      setFixMissingEmailState({ open: false, studentId: '', studentName: '', parentName: '', email: '' });
      loadDashboardData();
    } catch (err) {
      setUpdateEmailError(err.response?.data?.detail || err.response?.data?.message || err.message || "Failed to update email");
    } finally {
      setIsUpdatingEmail(false);
    }
  };

  const handleDeleteLoginLog = async (logId) => {
    if (!window.confirm('Are you sure you want to delete this login log?')) return;
    try {
      await api.delete(`/admin/audit-logs/login-attempts/${logId}`);
      loadDashboardData();
    } catch (err) {
      console.error('Failed to delete login log:', err);
      alert(err.response?.data?.detail || 'Failed to delete login log');
    }
  };

  const fetchedDashboardRef = useRef(null);

  useEffect(() => {
    const targetCampusId = routeCampusId || searchParams.get('campusId') || sessionStorage.getItem('activeCampusId') || 'all';
    const key = `${targetCampusId}_${reportType}`;
    if (fetchedDashboardRef.current === key) return;
    fetchedDashboardRef.current = key;
    setDashboardLoading(true);
    if (clearDashboardSummary) {
      clearDashboardSummary();
    }
    loadDashboardData();
  }, [loadDashboardData, routeCampusId, searchParams, reportType, clearDashboardSummary]);

  useEffect(() => {
    return () => {
      if (clearDashboardSummary) {
        clearDashboardSummary();
      }
    };
  }, [clearDashboardSummary]);

  useEffect(() => {
    const targetCampusId = routeCampusId || searchParams.get('campusId');
    if (targetCampusId) {
      sessionStorage.setItem('activeCampusId', targetCampusId);
    }
  }, [routeCampusId, searchParams]);

  const resolvedBouncesAndMissing = useMemo(() => {
    const list = [];
    if (dashboardSummary && Array.isArray(dashboardSummary.bounced_emails)) {
      dashboardSummary.bounced_emails.forEach((log) => {
        const logCampusId = log.campus_id || log.campusId || '';
        const matchingClass = camps.find((c) =>
            String(c.name || c.camp_name || '').toLowerCase() === String(log.camp_name || log.camp_name || '').toLowerCase() &&
            (!logCampusId || String(c.campusId || c.campus_id) === String(logCampusId))
        );
        const matchingBelt = (beltClasses || []).find((b) => String(b.id || b.class_id) === String(log.camp_id || log.class_id));
        const matchingPartner = (partnershipClasses || []).find((p) => String(p.id || p.class_id) === String(log.camp_id || log.class_id));

        const campId = log.camp_id || log.class_id || matchingClass?.id || matchingClass?.camp_id || '';
        const campusId = logCampusId || matchingClass?.campusId || matchingClass?.campus_id || matchingBelt?.campusId || matchingPartner?.campusId || '';
        const progCat = log.program_category || (matchingPartner ? 'partner' : matchingBelt ? 'belt' : (matchingClass?.beltId || matchingClass?.belt_id ? 'belt' : 'daily'));

        list.push({
          type: 'bounced',
          log_id: `bounced-${log.bounced_email_id || log.id}`,
          parentName: log.parent_name || 'Unknown Parent',
          parentEmail: currentUser?.role === 'teacher' ? '********@****.***' : (log.bounced_email || 'Unknown Email'),
          className: log.camp_name || log.class_name || 'Unknown Class',
          campusName: log.campus_name || 'Unknown Campus',
          studentNames: log.student_names || '',
          bounced_at: log.bounced_at || log.bouncedAt,
          parent_id: log.parent_id || '',
          camp_id: campId,
          campusId: campusId,
          program_category: progCat,
          partnership_id: log.partnership_id || matchingPartner?.partnershipId || matchingPartner?.partner_school_id || '',
          belt_id: log.belt_id || matchingBelt?.beltId || '',
        });
      });
    }

    if (dashboardSummary && Array.isArray(dashboardSummary.students_missing_emails)) {
      dashboardSummary.students_missing_emails.forEach((s) => {
        const studentName = `${s.first_name || ''} ${s.last_name || ''}`.trim();
        const campName = s.camps?.[0]?.camp_name || 'No Class';
        const campId = s.camps?.[0]?.camp_id || s.class_id || '';

        list.push({
          type: 'missing',
          log_id: `missing-${s.student_id}`,
          parentName: s.parent_name || 'Unknown Parent',
          parentEmail: 'Missing Email',
          className: campName,
          campusName: s.campus_name || 'Unknown Campus',
          studentNames: studentName,
          parent_id: s.parent_id || '',
          camp_id: campId,
          campusId: s.campus_id || '',
          studentId: s.student_id,
          program_category: s.program_category || 'daily',
          partnership_id: s.partnership_id || s.partner_school_id || '',
          belt_id: s.belt_id || '',
        });
      });
    }

    return list;
  }, [dashboardSummary, camps, beltClasses, partnershipClasses, currentUser]);

  const missingReportsRecent = useMemo(() => {
    if (!dashboardSummary || !Array.isArray(dashboardSummary.missing_reports)) return [];
    const todayStr = new Date().toISOString().split("T")[0];
    return dashboardSummary.missing_reports
        .map((r, index) => {
          const classId = r.camp_id || r.class_id || r.id;
          let matchingClass = camps.find((c) => String(c.id || c.camp_id) === String(classId));
          let matchingBelt = (beltClasses || []).find((b) => String(b.id || b.class_id) === String(classId));
          let matchingPartner = (partnershipClasses || []).find((p) => String(p.id || p.class_id) === String(classId));

          if (!matchingClass && !matchingBelt && !matchingPartner && (r.camp_name || r.class_name)) {
            const nameToMatch = String(r.camp_name || r.class_name || '').toLowerCase();
            matchingClass = camps.find((c) => String(c.name || c.camp_name || '').toLowerCase() === nameToMatch);
            matchingBelt = (beltClasses || []).find((b) => String(b.name || b.class_name || '').toLowerCase() === nameToMatch);
            matchingPartner = (partnershipClasses || []).find((p) => String(p.name || p.class_name || '').toLowerCase() === nameToMatch);
          }
          const finalClassId = classId || matchingClass?.id || matchingClass?.camp_id || matchingBelt?.id || matchingPartner?.id || '';

          let teacherName = r.teacher_name || r.teacherName || '';
          if (!teacherName) {
            teacherName = matchingPartner?.teacher || matchingBelt?.teacher || '';
          }

          const progCat = r.program_category || (matchingPartner ? 'partner' : matchingBelt ? 'belt' : (matchingClass?.beltId || matchingClass?.belt_id ? 'belt' : 'daily'));

          return {
            id: finalClassId,
            campId: finalClassId,
            class_id: finalClassId,
            name: r.camp_name || r.class_name || r.name,
            missingDate: r.missing_date,
            campusName: r.campus_name,
            campusId: r.campus_id || matchingClass?.campusId || matchingBelt?.campusId || matchingPartner?.campusId || '',
            teacherName: teacherName || 'Unknown Teacher',
            uniqueKey: `${progCat}-${finalClassId}-${r.missing_date}-${index}`,
            endDate: matchingClass?.endDate || '',
            startDate: matchingClass?.startDate || '',
            program_category: progCat,
            partnershipId: r.partnership_id || matchingPartner?.partnershipId || matchingPartner?.partner_school_id || '',
            beltId: r.belt_id || matchingBelt?.beltId || matchingClass?.beltId || matchingClass?.belt_id || '',
          };
        })
        .filter((r) => !r.startDate || r.startDate <= todayStr);
  }, [dashboardSummary, camps, beltClasses, partnershipClasses]);

  const unsentReportsRecent = useMemo(() => {
    if (!dashboardSummary || !Array.isArray(dashboardSummary.unsent_reports)) return [];
    return dashboardSummary.unsent_reports
        .map((report) => {
          const classId = report.camp_id || report.campId || report.class_id || report.classId || '';
          let matchingClass = camps.find((c) => String(c.id || c.camp_id) === String(classId));
          let matchingBelt = (beltClasses || []).find((b) => String(b.id || b.class_id) === String(classId));
          let matchingPartner = (partnershipClasses || []).find((p) => String(p.id || p.class_id) === String(classId));

          if (!matchingClass && !matchingBelt && !matchingPartner && (report.camp_name || report.class_name)) {
            const nameToMatch = String(report.camp_name || report.class_name || '').toLowerCase();
            matchingClass = camps.find((c) => String(c.name || c.camp_name || '').toLowerCase() === nameToMatch);
            matchingBelt = (beltClasses || []).find((b) => String(b.name || b.class_name || '').toLowerCase() === nameToMatch);
            matchingPartner = (partnershipClasses || []).find((p) => String(p.name || p.class_name || '').toLowerCase() === nameToMatch);
          }
          const finalClassId = classId || matchingClass?.id || matchingClass?.camp_id || matchingBelt?.id || matchingPartner?.id || '';

          let teacherName = report.teacher_name || report.teacherName || report.created_by_name || report.createdBy || report.author || report.author_name || report.admin_name || '';
          if (!teacherName) {
            teacherName = matchingPartner?.teacher || matchingBelt?.teacher || '';
          }

          const progCat = report.program_category || (matchingPartner ? 'partner' : matchingBelt ? 'belt' : (matchingClass?.beltId || matchingClass?.belt_id ? 'belt' : 'daily'));

          return {
            id: report.id || report.report_id,
            title: report.title || report.report_title || 'Session Report',
            className: report.camp_name || report.class_name || 'Class',
            date: report.date || report.report_date,
            campId: finalClassId,
            class_id: finalClassId,
            campusId: report.campus_id || matchingClass?.campusId || matchingBelt?.campusId || matchingPartner?.campusId || '',
            endDate: matchingClass?.endDate || '',
            teacherName: teacherName || '—',
            description: report.what_we_learned || report.description || report.whatWeLearned || '',
            program_category: progCat,
            partnershipId: report.partnership_id || matchingPartner?.partnershipId || matchingPartner?.partner_school_id || '',
            beltId: report.belt_id || matchingBelt?.beltId || matchingClass?.beltId || matchingClass?.belt_id || '',
          };
      });
  }, [dashboardSummary, camps, beltClasses, partnershipClasses]);

  const resolvedAccessLogs = useMemo(() => {
    if (!dashboardSummary || !Array.isArray(dashboardSummary.parent_access_logs)) return [];
    const seen = new Set();
    const uniqueLogs = [];

    for (const log of dashboardSummary.parent_access_logs) {
      let classId = log.camp_id || log.campId || log.class_id || '';
      let matchingClass = classId ? camps.find((c) => String(c.id || c.camp_id) === String(classId)) : null;
      let matchingBelt = classId ? (beltClasses || []).find((b) => String(b.id || b.class_id) === String(classId)) : null;
      let matchingPartner = classId ? (partnershipClasses || []).find((p) => String(p.id || p.class_id) === String(classId)) : null;

      if (!classId && (log.camp_name || log.class_name)) {
        const nameToMatch = String(log.camp_name || log.class_name).trim().toLowerCase();
        matchingClass = camps.find((c) => String(c.name || c.camp_name || '').trim().toLowerCase() === nameToMatch);
        matchingBelt = (beltClasses || []).find((b) => String(b.name || b.class_name || '').trim().toLowerCase() === nameToMatch);
        matchingPartner = (partnershipClasses || []).find((p) => String(p.name || p.class_name || '').trim().toLowerCase() === nameToMatch);
        classId = matchingClass?.id || matchingClass?.camp_id || matchingBelt?.id || matchingPartner?.id || '';
      }

      const repDate = log.report_date || (log.date || log.accessed_at || '').split('T')[0];
      const pId = String(log.parent_id || log.parent_email || log.parent_name || '');
      const dedupeKey = `${pId}_${classId || log.camp_name || log.class_name}_${repDate}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);

      let studentName = log.student_name || '';
      if (!studentName && log.report_name) {
        studentName = log.report_name.split("'s")[0];
      } else if (!studentName && students && students.length > 0) {
        if (pId) {
          const matchingStudents = students.filter(s => String(s.parent_id || s.parentId) === String(pId));
          if (matchingStudents.length > 0) {
            studentName = matchingStudents.map(s => s.name).join(', ');
          }
        }
      }

      const progCat = log.program_category || (matchingPartner ? 'partner' : matchingBelt ? 'belt' : (matchingClass?.beltId || matchingClass?.belt_id ? 'belt' : 'daily'));

      uniqueLogs.push({
        log_id: log.log_id || log.id,
        parentName: log.parent_name || 'Unknown Parent',
        studentName: studentName,
        parentEmail: currentUser?.role === 'teacher' ? '********@****.***' : (log.parent_email || 'Unknown Email'),
        className: log.camp_name || log.class_name || matchingClass?.name || matchingBelt?.name || matchingPartner?.name || log.report_name || 'Unknown Class',
        opened_at: log.accessed_at,
        report_date: repDate,
        report_created_at: log.report_created_at || null,
        campusId: log.campus_id || matchingClass?.campusId || matchingBelt?.campusId || matchingPartner?.campusId || '',
        camp_id: classId,
        class_id: classId,
        program_category: progCat,
        partnership_id: log.partnership_id || matchingPartner?.partnershipId || matchingPartner?.partner_school_id || '',
        belt_id: log.belt_id || matchingBelt?.beltId || '',
      });
    }

    return uniqueLogs.slice(0, 5);
  }, [dashboardSummary, currentUser, camps, beltClasses, partnershipClasses, students]);

  const weeklyTargetClass = sharingWeeklyReport
      ? camps.find((c) => String(c.id) === String(sharingWeeklyReport.campId))
      : null;

  const resolvedLoginLogs = useMemo(() => {
    if (!dashboardSummary || !Array.isArray(dashboardSummary.login_logs)) return [];
    const storeParents = useDataStore.getState().parents || [];
    const storeStudents = students || [];

    return dashboardSummary.login_logs.map((log) => {
      let enrichedParentName = log.parent_name && !log.parent_name.toLowerCase().includes('unknown') ? log.parent_name : null;
      let enrichedStudentName = log.student_name && !log.student_name.toLowerCase().includes('unknown') ? log.student_name : null;
      const enteredTerm = (log.username_entered || '').toLowerCase().trim();

      if (!enrichedParentName && enteredTerm && storeParents.length > 0) {
        const p = storeParents.find(p => {
          const email = (p.email || p.parent_email || '').toLowerCase().trim();
          const name = (p.name || p.parent_name || '').toLowerCase().trim();
          return email === enteredTerm || name === enteredTerm;
        });
        if (p) {
          enrichedParentName = (p.name || p.parent_name || `${p.first_name || ''} ${p.last_name || ''}`).trim() || log.username_entered;
        }
      }

      if (!enrichedStudentName && (enteredTerm || enrichedParentName) && storeStudents.length > 0) {
        const s = storeStudents.find(st => {
          const pEmail = (st.parentEmail || st.parent_email || st.email || '').toLowerCase().trim();
          const pName = (st.parentName || st.parent_name || '').toLowerCase().trim();
          return (enteredTerm && pEmail === enteredTerm) || (enrichedParentName && pName === (enrichedParentName || '').toLowerCase());
        });
        if (s) {
          enrichedStudentName = s.first_name || s.name || s.student_name;
        }
      }

      const isTeacher = currentUser?.role === 'teacher';
      const fallbackParentName = isTeacher
        ? (enrichedStudentName ? `Parent of ${enrichedStudentName}` : 'Parent')
        : (log.username_entered || 'Unknown Parent');

      return {
        ...log,
        parent_name: enrichedParentName || (log.parent_name && !log.parent_name.toLowerCase().includes('unknown') ? log.parent_name : fallbackParentName),
        student_name: enrichedStudentName || log.student_name,
      };
    });
  }, [dashboardSummary, students, currentUser]);

  return {
    camps,
    currentUser,
    isLoading,
    searchParams,
    navigate,
    reportType,
    setReportType,
    dashboardLoading,
    showStudentEditModal,
    setShowStudentEditModal,
    editingStudent,
    setEditingStudent,
    fixMissingEmailState,
    setFixMissingEmailState,
    isUpdatingEmail,
    updateEmailError,
    showSendConfirm,
    setShowSendConfirm,
    reportToSend,
    setReportToSend,
    isSendingReport,
    showShareModal,
    setShowShareModal,
    sharingActivity,
    setSharingActivity,
    showShareWeeklyModal,
    setShowShareWeeklyModal,
    sharingWeeklyReport,
    setSharingWeeklyReport,
    students,
    allCampStudents,
    modalStudentsLoading,
    setAllClassStudents,
    modalParents,
    setModalParents,
    notification,
    triggerNotification,
    loadDashboardData,
    handleConfirmSendReport,
    handleUpdateParentEmail,
    handleDeleteLoginLog,
    resolvedBouncesAndMissing,
    missingReportsRecent,
    unsentReportsRecent,
    resolvedAccessLogs,
    resolvedLoginLogs,
    weeklyTargetClass,
    activeCampusName,
  };
}



