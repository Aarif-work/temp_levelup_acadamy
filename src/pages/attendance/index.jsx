import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Calendar,
  Search,
  ChevronLeft,
  ChevronRight,
  Folder,
  BookOpen,
  Users,
  CheckCircle2,
  XCircle,
  CheckCheck,
  Clock,
  GraduationCap,
  Undo2,
  ArrowLeft,
  Trash2,
  ArrowRightLeft,
  MessageSquare,
  UserPlus,
  Check,
  RotateCw,
  RotateCcw,
  CalendarCheck,
  ShieldCheck,
} from 'lucide-react';
import noDataIllustration from '../../assets/student-no-data.png';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useDataStore } from '../../store/useDataStore';
import { useAuthStore } from '../../store/useAuthStore';
import api from '../../utils/api';
import { campService } from '../../features/camp/services/campApi';
import { AlertConfirmModal } from '../../components/ui/AlertConfirmModal';

const getLocalDateString = () => {
  const d = new Date();
  const offset = d.getTimezoneOffset();
  const localDate = new Date(d.getTime() - offset * 60 * 1000);
  return localDate.toISOString().split('T')[0];
};

const getCurrentTimeIso = () => {
  return new Date().toISOString();
};

const parseUtcDate = (dateStr) => {
  if (!dateStr) return null;
  if (!dateStr.endsWith('Z') && !/[+-]\d{2}:\d{2}$/.test(dateStr)) {
    const formatted = dateStr.replace(' ', 'T');
    return new Date(formatted + 'Z');
  }
  return new Date(dateStr);
};

const convertFormattedDateToIso = (formattedDateStr) => {
  if (!formattedDateStr) return '';
  try {
    const cleaned = formattedDateStr.replace(/^[A-Za-z]+,\s*/, '').replace(/,/g, '');
    const parts = cleaned.trim().split(/\s+/);
    if (parts.length === 3) {
      const monthMap = {
        jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
        jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12'
      };
      const month = monthMap[parts[0].toLowerCase()];
      const day = parts[1].padStart(2, '0');
      const year = parts[2];
      if (month && day && year) {
        return `${year}-${month}-${day}`;
      }
    }
    const d = new Date(formattedDateStr);
    const offset = d.getTimezoneOffset();
    const localDate = new Date(d.getTime() - offset * 60 * 1000);
    return localDate.toISOString().split('T')[0];
  } catch (err) {
    console.error("Failed to parse date", formattedDateStr, err);
    return formattedDateStr;
  }
};

const formatDateRange = (startDateStr, endDateStr) => {
  if (!startDateStr) return '';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const parseDate = (dStr) => {
    const parts = dStr.split('-');
    if (parts.length === 3) {
      return { month: months[parseInt(parts[1], 10) - 1], day: parseInt(parts[2], 10) };
    }
    const d = new Date(dStr);
    return { month: months[d.getMonth()], day: d.getDate() };
  };
  try {
    const startObj = parseDate(startDateStr);
    if (endDateStr) {
      const endObj = parseDate(endDateStr);
      if (startObj.month === endObj.month) {
        return `${startObj.month} ${startObj.day} - ${endObj.day}`;
      }
      return `${startObj.month} ${startObj.day} - ${endObj.month} ${endObj.day}`;
    }
    return `${startObj.month} ${startObj.day}`;
  } catch {
    return startDateStr;
  }
};

const getWeekLabel = (startDateStr, endDateStr) => {
  if (!startDateStr) return 'Timeline';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const parseDate = (dStr) => {
    const parts = dStr.split('-');
    if (parts.length === 3) {
      return { month: months[parseInt(parts[1], 10) - 1], day: parseInt(parts[2], 10) };
    }
    const d = new Date(dStr);
    return { month: months[d.getMonth()], day: d.getDate() };
  };
  try {
    const startObj = parseDate(startDateStr);
    if (endDateStr) {
      const endObj = parseDate(endDateStr);
      if (startObj.month === endObj.month) {
        return `Week of ${startObj.month} ${startObj.day} - ${endObj.day}`;
      }
      return `Week of ${startObj.month} ${startObj.day} - ${endObj.month} ${endObj.day}`;
    }
    return `Week of ${startObj.month} ${startObj.day}`;
  } catch {
    return `Week of ${startDateStr}`;
  }
};

let globalLastAttendanceCampFetchKey = "";
let globalLastAttendanceCampFetchTime = 0;

export default function Attendance() {
  const { camps, parents, campuses, fetchCamps, fetchCampuses } = useDataStore();
  const { user } = useAuthStore();
  const { campusId: paramCampusId, campId: paramClassId, date: paramDate } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryDate = searchParams.get('date');
  const queryCampId = searchParams.get('campId') || searchParams.get('camp_id');

  const selectedCampusId = paramCampusId || sessionStorage.getItem('activeCampusId') || null;
  const selectedCampId = paramClassId || queryCampId || null;

  const activeCampus = campuses.find(c => String(c.campus_id || c.id) === String(selectedCampusId));

  const [fetchedCampDetails, setFetchedCampDetails] = useState(null);

  useEffect(() => {
    if (selectedCampId) {
      const cacheKey = String(selectedCampId);
      const now = Date.now();
      if (globalLastAttendanceCampFetchKey === cacheKey && now - globalLastAttendanceCampFetchTime < 3000) {
        return;
      }
      globalLastAttendanceCampFetchKey = cacheKey;
      globalLastAttendanceCampFetchTime = now;

      campService.getCamp(selectedCampId)
        .then((res) => {
          setFetchedCampDetails(res);
          const resolvedCampusId = res.campus_id || res.campusId || sessionStorage.getItem('activeCampusId');
          if (resolvedCampusId && !paramCampusId) {
            navigate(`/teacher/attendance/campus/${resolvedCampusId}/camp/${selectedCampId}${queryDate ? `?date=${queryDate}` : ''}`, { replace: true });
          }
        })
        .catch((err) => {
          console.error("Failed to fetch camp details in attendance:", err);
          const storedCampusId = sessionStorage.getItem('activeCampusId');
          if (storedCampusId && !paramCampusId) {
            navigate(`/teacher/attendance/campus/${storedCampusId}/camp/${selectedCampId}${queryDate ? `?date=${queryDate}` : ''}`, { replace: true });
          }
        });
    }
  }, [selectedCampId, paramCampusId, queryDate, navigate]);

  const [groupedClasses, setGroupedClasses] = useState([]);
  const [loadingGrouped, setLoadingGrouped] = useState(true);
  const [activeCampTab, setActiveClassTab] = useState('live');

  const [classStudents, setClassStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [teacherParents, setTeacherParents] = useState([]);

  // Attendance form state
  const [attendanceDate, setAttendanceDate] = useState(paramDate || queryDate || getLocalDateString());
  const [attendanceMap, setAttendanceMap] = useState({}); // { studentId: { isPresent, checkinTime, status, notes } }
  const [manuallyEditedTimes, setManuallyEditedTimes] = useState(new Set());
  const [activeAttendanceTab, setActiveAttendanceTab] = useState('unmarked');
  
  // Student Comment / Transfer Note Modal State
  const [switchModalStudent, setSwitchModalStudent] = useState(null);
  const [switchNote, setSwitchNote] = useState('');
  const [isSavingSwitch, setIsSavingSwitch] = useState(false);

  // Unlisted / Missing Student Modal State
  const [showUnlistedModal, setShowUnlistedModal] = useState(false);
  const [unlistedStudentName, setUnlistedStudentName] = useState('');
  const [unlistedComment, setUnlistedComment] = useState('');
  const [isSubmittingUnlisted, setIsSubmittingUnlisted] = useState(false);
  const [reportedUnlistedList, setReportedUnlistedList] = useState([]);

  const [viewMode, setViewMode] = useState((paramDate || queryDate) ? 'marking' : 'history'); // 'history' or 'marking'
  const [historyRecords, setHistoryRecords] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [historySearchQuery, setHistorySearchQuery] = useState("");

  useEffect(() => {
    if (paramDate) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setAttendanceDate(paramDate);
      setViewMode('marking');
    } else if (queryDate) {
      setAttendanceDate(queryDate);
      setViewMode('marking');
    } else {
      setViewMode('history');
    }
  }, [paramDate, queryDate]);

  const fetchedParentCredentialsRef = useRef(null);

  useEffect(() => {
    if (selectedCampId && user?.role === 'teacher' && viewMode === 'marking') {
      if (fetchedParentCredentialsRef.current === selectedCampId) return;
      fetchedParentCredentialsRef.current = selectedCampId;
      api.get(`/teacher/camps/${selectedCampId}/parent-credentials`)
        .then((res) => {
          const mapped = (res.data || []).map((p) => ({
            id: String(p.parent_id || p.id || p.parentId || ''),
            name: p.parent_name || p.name || '',
            email: p.parent_email || p.email || '',
            phone: p.parent_phone || p.phone || '',
          }));
          setTeacherParents(mapped);
        })
        .catch((err) => {
          console.error('Failed to fetch teacher parent credentials:', err);
          setTimeout(() => {
            setTeacherParents([]);
          }, 0);
        });
    } else {
      setTimeout(() => {
        setTeacherParents([]);
      }, 0);
      fetchedParentCredentialsRef.current = null;
    }
  }, [selectedCampId, user?.role, viewMode]);

  const fetchedHistoryCampIdRef = useRef(null);

  const fetchAttendanceHistory = useCallback(async (force = false) => {
    if (!selectedCampId) return;
    if (!force && fetchedHistoryCampIdRef.current === selectedCampId) return;
    fetchedHistoryCampIdRef.current = selectedCampId;

    setLoadingHistory(true);
    try {
      const data = await campService.getAttendanceHistory(selectedCampId, force);
      setHistoryRecords(Array.isArray(data) ? data : data?.data || []);
    } catch (err) {
      if (err.response?.status !== 404) {
        console.error('Failed to fetch attendance history:', err);
      }
      setHistoryRecords([]);
    } finally {
      setLoadingHistory(false);
    }
  }, [selectedCampId]);

  // Live timer to update check-in times for students who haven't been manually adjusted
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setAttendanceMap((prev) => {
        const updated = { ...prev };
        let changed = false;
        Object.keys(updated).forEach((sid) => {
          if (!manuallyEditedTimes.has(sid) && updated[sid]?.isPresent === undefined) {
            const originalDateStr = updated[sid]?.checkinTime;
            const d = originalDateStr ? new Date(originalDateStr) : new Date();
            // Only update time if the date is today's date
            const localToday = getLocalDateString();
            if (attendanceDate === localToday) {
              d.setHours(now.getHours(), now.getMinutes(), now.getSeconds(), now.getMilliseconds());
              updated[sid] = {
                ...updated[sid],
                checkinTime: d.toISOString(),
              };
              changed = true;
            }
          }
        });
        return changed ? updated : prev;
      });
    }, 10000); // every 10 seconds
    return () => clearInterval(timer);
  }, [manuallyEditedTimes, attendanceDate]);

  const [isFetchingAttendance, setIsFetchingAttendance] = useState(false);

  const [dialogState, setDialogState] = useState({
    open: false,
    title: '',
    message: '',
    type: 'confirm',
    confirmText: 'Confirm',
    cancelText: 'Cancel',
    onConfirm: null,
    isDanger: false,
  });

  const [notification, setNotification] = useState({ show: false, message: '', type: 'success' });

  // Get teacher's assigned camps only, otherwise all camps
  const myClasses = useMemo(() => {
    if (!user) return [];
    const userId = String(user.id);
    const userRole = user.role;

    // For super admin/admin show all, for teacher only assigned
    if (userRole === 'super_admin' || userRole === 'admin') {
      return camps;
    }
    return camps.filter(
      (c) => String(c.teacherId) === userId || (c.teacherIds && c.teacherIds.map(String).includes(userId))
    );
  }, [camps, user]);

  const triggerNotification = (message, type = 'success') => {
    setNotification({ show: true, message, type });
    setTimeout(() => {
      setNotification((prev) => ({ ...prev, show: false }));
    }, 4000);
  };



  const handleDeleteHistoryAttendance = async (formattedDate) => {
    setDialogState({
      open: true,
      title: "Clear Attendance",
      message: `Are you sure you want to clear/delete all attendance records for ${formattedDate}?`,
      type: "confirm",
      confirmText: "Clear Attendance",
      cancelText: "Cancel",
      isDanger: true,
      onConfirm: async () => {
        setDialogState((prev) => ({ ...prev, open: false }));
        const isoDate = convertFormattedDateToIso(formattedDate);
        try {
          await api.delete(`/teacher/camps/${selectedCampId}/attendance?attendance_date=${isoDate}`);
          triggerNotification("Attendance cleared successfully", "success");
          fetchAttendanceHistory(true);
        } catch (err) {
          console.error(err);
          triggerNotification(err.response?.data?.detail || err.message || "Failed to clear attendance", "error");
        }
      }
    });
  };

  // Fetch campus -> grouped camps
  useEffect(() => {
    if (selectedCampusId !== null && selectedCampusId !== undefined && !selectedCampId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoadingGrouped(true);
      const isTeacher = user?.role === 'teacher';

      if (isTeacher) {
        api.get(`/camps/by-teacher/${user.id}`)
          .then(res => {
            const rawClasses = res.data || [];
            const filtered = selectedCampusId && selectedCampusId !== 'unassigned'
              ? rawClasses.filter(c => String(c.campus_id) === String(selectedCampusId))
              : rawClasses;
            
            const groupedMap = {};
            filtered.forEach(c => {
              const key = `${c.start_date}_${c.end_date}_${c.campus_id}`;
              if (!groupedMap[key]) {
                groupedMap[key] = {
                  start_date: c.start_date,
                  end_date: c.end_date,
                  campus_id: c.campus_id,
                  camps: []
                };
              }
              groupedMap[key].camps.push(c);
            });

            const sorted = Object.values(groupedMap).sort((a, b) => {
              if (!a.start_date) return 1;
              if (!b.start_date) return -1;
              return a.start_date.localeCompare(b.start_date);
            });
            setGroupedClasses(sorted);
          })
          .catch(err => {
            console.error("Failed to fetch teacher grouped camps:", err);
            setGroupedClasses([]);
          })
          .finally(() => setLoadingGrouped(false));
      } else {
        const url =
          selectedCampusId === 'unassigned'
            ? '/camps/grouped/by-dates'
            : `/camps/grouped/by-dates?campus_id=${selectedCampusId}`;
        api
          .get(url)
          .then((res) => {
            const sorted = (res.data || []).sort((a, b) => {
              if (!a.start_date) return 1;
              if (!b.start_date) return -1;
              return a.start_date.localeCompare(b.start_date);
            });
            setGroupedClasses(sorted);
          })
          .catch((err) => {
            console.error('Failed to fetch grouped camps:', err);
            setGroupedClasses([]);
          })
          .finally(() => setLoadingGrouped(false));
      }
    }
  }, [selectedCampusId, user?.role, user?.id, selectedCampId]);

  const fetchedAttendanceStoreRef = useRef(false);

  useEffect(() => {
    if (fetchedAttendanceStoreRef.current) return;
    fetchedAttendanceStoreRef.current = true;
    if (!camps || camps.length === 0) {
      fetchCamps();
    }
    if (!campuses || campuses.length === 0) {
      fetchCampuses();
    }
  }, [camps, campuses, fetchCamps, fetchCampuses]);

  useEffect(() => {
    if (selectedCampId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchAttendanceHistory();
    } else {
      setHistoryRecords([]);
    }
  }, [selectedCampId, fetchAttendanceHistory]);



  useEffect(() => {
    if (selectedCampId && attendanceDate && viewMode === 'marking') {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoadingStudents(true);
      setIsFetchingAttendance(true);

      const isTeacher = user?.role === 'teacher';

      // 1. Fetch ALL enrolled students for the camp (never filter students by date query)
      const fetchStudentsPromise = isTeacher
        ? api.get(`/teacher/camps/${selectedCampId}/students`).catch(() => api.get(`/camps/${selectedCampId}/students`))
        : api.get(`/camps/${selectedCampId}/students`).catch(() => api.get(`/teacher/camps/${selectedCampId}/students`));

      // 2. Fetch attendance records for this camp on the specific attendance date
      const fetchAttendancePromise = isTeacher
        ? api.get(`/teacher/camps/${selectedCampId}/attendance?attendance_date=${attendanceDate}`).catch(() => ({ data: [] }))
        : api.get(`/attendance/camp/${selectedCampId}?attendance_date=${attendanceDate}`).catch(() => api.get(`/teacher/camps/${selectedCampId}/attendance?attendance_date=${attendanceDate}`)).catch(() => ({ data: [] }));

      // 3. Fetch transfer/missed alerts for this date
      const fetchAlertsPromise = isTeacher
        ? api.get(`/teacher/camps/${selectedCampId}/alerts?date=${attendanceDate}`).catch(() => ({ data: [] }))
        : api.get(`/admin/transfer-alerts?camp_id=${selectedCampId}&alert_date=${attendanceDate}`).catch(() => ({ data: [] }));

      Promise.all([fetchStudentsPromise, fetchAttendancePromise, fetchAlertsPromise])
        .then(([studentsRes, attendanceRes, alertsRes]) => {
          const rawStudents = studentsRes.data || [];
          const rawAttendance = attendanceRes.data || [];
          const rawAlerts = alertsRes.data || [];

          // Deduplicate students by unique student ID
          const seenIds = new Set();
          const uniqueRawStudents = rawStudents.filter((s) => {
            const sid = String(s.student_id || s.id);
            if (!sid || seenIds.has(sid)) return false;
            seenIds.add(sid);
            return true;
          });

          // Map all enrolled students in the camp
          const mapped = uniqueRawStudents.map((s) => ({
            id: String(s.student_id || s.id),
            name: `${s.first_name || ''} ${s.last_name || ''}`.trim() || s.name || s.student_name || 'Student',
            photo: s.photo || `https://api.dicebear.com/7.x/avataaars/svg?seed=${s.first_name || 'student'}`,
            parentId: String(s.parent_id || s.parentId || ''),
            parentName: s.parent_name || s.parent_full_name || s.parent_email || '',
            enrollmentDate: s.created_at?.split('T')[0] || '',
          }));
          setClassStudents(mapped);

          // Initialize attendance state for all enrolled students
          const newAttendanceMap = {};
          const nextManuallyEditedTimes = new Set();
          const defaultCheckinTime = getCurrentTimeIso();

          mapped.forEach((s) => {
            newAttendanceMap[s.id] = {
              attendanceId: undefined,
              isPresent: undefined,
              status: 'unmarked',
              notes: '',
              checkinTime: defaultCheckinTime,
            };
          });

          // Overlay existing attendance records for the selected date
          rawAttendance.forEach((r) => {
            const sid = String(r.student_id || r.studentId || r.id || '');
            const recDate = r.attendance_date || r.date ? String(r.attendance_date || r.date).split('T')[0] : '';
            const targetDate = attendanceDate ? String(attendanceDate).split('T')[0] : '';

            if (newAttendanceMap[sid] && (!recDate || recDate === targetDate)) {
              const isUnmarked = (r.is_present === null || r.is_present === undefined || r.is_present === '') && (!r.status || r.status === 'unmarked');
              const isPresentVal = isUnmarked
                ? undefined
                : (r.is_present === true || r.is_present === 1 || String(r.is_present).toLowerCase() === 'true' || r.status === 'Present' || r.status === 'present');

              const parsedTime = r.checkin_time ? parseUtcDate(r.checkin_time).toISOString() : newAttendanceMap[sid].checkinTime;

              newAttendanceMap[sid] = {
                attendanceId: r.attendance_id || r.id || undefined,
                isPresent: isPresentVal,
                status: r.status || (isPresentVal === true ? 'present' : isPresentVal === false ? 'absent' : 'unmarked'),
                notes: r.notes || '',
                checkinTime: parsedTime,
              };

              if (isPresentVal !== undefined || r.status === 'transferred_out' || r.notes) {
                nextManuallyEditedTimes.add(sid);
              }
            }
          });

          // Merge pending student alerts
          rawAlerts.forEach((a) => {
            const sid = String(a.student_id || '');
            if (sid && newAttendanceMap[sid]) {
              if (a.status === 'PENDING') {
                newAttendanceMap[sid].status = 'transferred_out';
                newAttendanceMap[sid].notes = a.note || newAttendanceMap[sid].notes;
                newAttendanceMap[sid].isPresent = false;
                nextManuallyEditedTimes.add(sid);
              }
            }
          });

          // Extract unlisted / walk-in alerts
          const unlistedAlerts = rawAlerts
            .filter((a) => a.status === 'PENDING' && (a.alert_type === 'WALK_IN_STUDENT' || !a.student_id || (a.note && a.note.includes('[Missed/Unlisted:'))))
            .map((a) => ({
              alert_id: a.alert_id,
              name: a.student_name || (a.note?.split(']')[0]?.replace('[Missed/Unlisted:', '')?.trim()) || 'Walk-In Student',
              comment: a.note || '',
              status: a.status,
            }));
          setReportedUnlistedList(unlistedAlerts);

          setAttendanceMap(newAttendanceMap);
          setManuallyEditedTimes(nextManuallyEditedTimes);
          if (mapped.length > 0 && nextManuallyEditedTimes.size === mapped.length) {
            setActiveAttendanceTab('present');
          } else {
            setActiveAttendanceTab('unmarked');
          }
        })
        .catch((err) => {
          console.error('Failed to fetch camp students or attendance:', err);
          setClassStudents([]);
          setAttendanceMap({});
          setManuallyEditedTimes(new Set());
        })
        .finally(() => {
          setLoadingStudents(false);
          setIsFetchingAttendance(false);
        });
    } else {
      setClassStudents([]);
      setAttendanceMap({});
      setManuallyEditedTimes(new Set());
    }
  }, [selectedCampId, attendanceDate, user?.role, viewMode]);

  const setSelectedCampusId = (id) => {
    if (id === null) {
      navigate('/teacher/attendance');
    } else {
      navigate(`/teacher/attendance/campus/${id}`);
    }
  };

  const setSelectedClassId = (id) => {
    if (id === null) {
      if (selectedCampusId) {
        navigate(`/teacher/attendance/campus/${selectedCampusId}`);
      } else {
        navigate('/teacher/attendance');
      }
    } else {
      navigate(`/teacher/attendance/campus/${selectedCampusId}/camp/${id}`);
    }
  };

  const setStudentTime = (studentId, time) => {
    setAttendanceMap((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        checkinTime: time,
      },
    }));
    setManuallyEditedTimes((prev) => {
      const next = new Set(prev);
      next.add(studentId);
      return next;
    });
  };

  const markAllPresent = async () => {
    const defaultTime = getCurrentTimeIso();
    for (const s of classStudents) {
      const checkinTime = attendanceMap[s.id]?.checkinTime || defaultTime;
      await saveSingleStudentAttendance(s.id, true, checkinTime);
    }
  };

  const markAllAbsent = async () => {
    const defaultTime = getCurrentTimeIso();
    for (const s of classStudents) {
      const checkinTime = attendanceMap[s.id]?.checkinTime || defaultTime;
      await saveSingleStudentAttendance(s.id, false, checkinTime);
    }
  };

  const deleteStudentAttendance = async (studentId, attendanceId) => {
    try {
      if (attendanceId) {
        await api.delete(`/attendance/${attendanceId}`);
      }
      // Also ensure any pending alert for this student on this date is dismissed/resolved
      api.post(`/admin/transfer-alerts/dismiss-by-camp-date?camp_id=${selectedCampId}&alert_date=${attendanceDate}`).catch(() => {});

      setAttendanceMap((prev) => ({
        ...prev,
        [studentId]: {
          attendanceId: undefined,
          isPresent: undefined,
          status: 'unmarked',
          notes: '',
          checkinTime: getCurrentTimeIso(),
        },
      }));
    } catch (err) {
      console.error('Failed to delete student attendance:', err);
      triggerNotification('Failed to reset attendance: ' + (err.response?.data?.detail || err.message), 'error');
    }
  };

  const saveSingleStudentAttendance = async (studentId, isPresent, checkinTime, status = null, notes = '', toCampIdHint = null) => {
    try {
      let checkedBy = user?.id ? String(user.id) : null;

      // If we don't have a valid UUID for checked_by, try to fetch one from /admin-users to avoid DB constraint failure
      if (!checkedBy || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(checkedBy)) {
        try {
          const adminRes = await api.get('/admin-users');
          if (adminRes.data && adminRes.data.length > 0) {
            checkedBy = String(adminRes.data[0].admin_id);
          }
        } catch (err) {
          console.warn("Failed to fetch admin users for checked_by fallback", err);
        }
      }

      if (!checkedBy) {
        checkedBy = 'system';
      }

      const att = attendanceMap[studentId];
      let res;
      const finalStatus = status || (isPresent ? 'present' : isPresent === false ? 'absent' : 'unmarked');

      if (user?.role === 'teacher') {
        const payload = {
          student_id: String(studentId),
          camp_id: String(selectedCampId),
          attendance_date: attendanceDate,
          is_present: isPresent,
          status: finalStatus,
          notes: notes || '',
          to_camp_id_hint: toCampIdHint || null,
        };
        try {
          res = await api.post('/teacher/attendance', payload);

          setAttendanceMap((prev) => ({
            ...prev,
            [studentId]: {
              ...prev[studentId],
              attendanceId: undefined,
              isPresent: isPresent,
              status: finalStatus,
              notes: notes || '',
              checkinTime: checkinTime || prev[studentId]?.checkinTime,
            },
          }));
        } catch (error) {
          console.error('Failed to save attendance:', error);
          const message = error.response?.data?.detail || 'Failed to save attendance';
          triggerNotification(message, 'error');
          return;
        }
      } else {
        if (att?.attendanceId) {
          const payload = {
            is_present: isPresent,
            status: finalStatus,
            notes: notes || '',
            checkin_time: checkinTime,
            checked_by: checkedBy,
          };
          res = await api.put(`/attendance/${att.attendanceId}`, payload);
        } else {
          const payload = {
            student_id: String(studentId),
            camp_id: String(selectedCampId),
            attendance_date: attendanceDate,
            is_present: isPresent,
            status: finalStatus,
            notes: notes || '',
            checkin_time: checkinTime,
            checked_by: checkedBy,
          };
          res = await api.post('/attendance', payload);
        }

        if (res.data && res.data.attendance_id) {
          setAttendanceMap((prev) => ({
            ...prev,
            [studentId]: {
              ...prev[studentId],
              attendanceId: res.data.attendance_id,
              isPresent: isPresent,
              status: finalStatus,
              notes: notes || '',
              checkinTime: checkinTime || prev[studentId]?.checkinTime,
            },
          }));
        }
      }

      // Invalidate attendance history cache so returning to history immediately shows updated counts
      if (selectedCampId) {
        campService.attendanceHistoryCache?.delete(String(selectedCampId));
        fetchedHistoryCampIdRef.current = null;
      }
    } catch (err) {
      console.error('Failed to save student attendance:', err);
      triggerNotification('Failed to save student attendance: ' + (err.response?.data?.detail || err.message), 'error');
    }
  };

  const activeCamp = useMemo(() => {
    if (!selectedCampId) return null;
    const storeCamp = camps.find((c) => String(c.id) === String(selectedCampId));
    const details = fetchedCampDetails || storeCamp;
    if (!details) return null;
    return {
      ...details,
      startDate: fetchedCampDetails?.startDate || fetchedCampDetails?.start_date || storeCamp?.startDate || storeCamp?.start_date || '',
      endDate: fetchedCampDetails?.endDate || fetchedCampDetails?.end_date || storeCamp?.endDate || storeCamp?.end_date || '',
    };
  }, [camps, selectedCampId, fetchedCampDetails]);

  const campusMap = useMemo(() => {
    const m = {};
    campuses.forEach((c) => {
      m[String(c.campus_id)] = c;
    });
    return m;
  }, [campuses]);

  // Filter teacher's camps grouped by campus
  const myClassesByCampus = useMemo(() => {
    const byCampus = {};
    campuses.forEach((c) => {
      byCampus[String(c.campus_id)] = [];
    });
    byCampus['unassigned'] = [];

    myClasses.forEach((cls) => {
      const cId =
        cls.campusId && campusMap[String(cls.campusId)]
          ? String(cls.campusId)
          : 'unassigned';
      if (!byCampus[cId]) byCampus[cId] = [];
      byCampus[cId].push(cls);
    });
    return byCampus;
  }, [myClasses, campuses, campusMap]);

  const todayStr = getLocalDateString();
  const filteredStudents = classStudents.filter((s) =>
    (s.name || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const visibleStudents = useMemo(() => {
    return filteredStudents.filter((s) => {
      const att = attendanceMap[s.id];
      if (activeAttendanceTab === 'unmarked') {
        return (att?.isPresent === undefined || att?.isPresent === null) && att?.status !== 'transferred_out';
      } else if (activeAttendanceTab === 'present') {
        return att?.isPresent === true && att?.status !== 'transferred_out';
      } else if (activeAttendanceTab === 'absent') {
        return att?.isPresent === false && att?.status !== 'transferred_out';
      } else if (activeAttendanceTab === 'transferred') {
        return att?.status === 'transferred_out';
      }
      return true;
    });
  }, [filteredStudents, attendanceMap, activeAttendanceTab]);

  useEffect(() => {
    if (user?.role === 'teacher' && selectedCampusId === null && campuses.length > 0) {
      const campusList = Object.keys(myClassesByCampus).filter((cId) => {
        if (cId === 'unassigned') {
          return myClassesByCampus[cId].length > 0;
        }
        const liveClasses = myClassesByCampus[cId].filter(
          (cls) => !cls.endDate || cls.endDate >= todayStr
        );
        return liveClasses.length > 0;
      });

      if (campusList.length === 1) {
        navigate(`/teacher/attendance/campus/${campusList[0]}`, { replace: true });
      }
    }
  }, [user, selectedCampusId, campuses, myClassesByCampus, todayStr, navigate]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-4 relative pb-2 mb-2 min-h-[calc(100vh-80px)] flex flex-col font-sans"
    >
      {/* Toast Notification */}
      <AnimatePresence>
        {notification.show && (
          <motion.div
            initial={{ opacity: 0, y: -50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-50 bg-[#102A43] text-white px-6 py-4 rounded-2xl shadow-xl flex items-center gap-3 border border-white/10 max-w-md"
          >
            {notification.type === 'success' ? (
              <CheckCircle2 className="w-6 h-6 text-emerald-500 shrink-0" />
            ) : (
              <XCircle className="w-6 h-6 text-red-500 shrink-0" />
            )}
            <p className="text-sm font-semibold">{notification.message}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Premium Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-4">
          {selectedCampusId !== null && selectedCampId !== null && viewMode !== 'history' && (
            <button
              type="button"
              onClick={() => {
                if (selectedCampId) {
                  campService.attendanceHistoryCache?.delete(String(selectedCampId));
                  fetchedHistoryCampIdRef.current = null;
                  fetchAttendanceHistory(true);
                }
                navigate(`/teacher/attendance/campus/${selectedCampusId}/camp/${selectedCampId}`);
              }}
              className="w-10 h-10 rounded-full bg-white border border-slate-200/80 text-slate-600 hover:text-[#1865F2] hover:border-[#1865F2]/30 hover:bg-blue-50/20 flex items-center justify-center transition-all duration-200 shadow-2xs shrink-0"
              title="Back to History"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <div>
            {selectedCampusId !== null && (
              <span className="text-[10px] font-black text-[#1865F2] uppercase tracking-wider block mb-1">
                {(() => {
                  const campusName = activeCampus?.name || "Campus";
                  if (selectedCampId !== null) {
                    const campName = activeCamp?.name || activeCamp?.camp_name || "Camp";
                    const dateRange = formatDateRange(activeCamp?.startDate || activeCamp?.start_date, activeCamp?.endDate || activeCamp?.end_date);
                    const dateSuffix = dateRange ? ` (${dateRange})` : "";
                    return `${campusName} / ${campName}${dateSuffix}`;
                  }
                  return campusName;
                })()}
              </span>
            )}
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">
              Attendance
            </h2>
          </div>
        </div>

        {selectedCampusId !== null && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            {selectedCampId !== null && viewMode === 'history' && (
              <>
                {historyRecords.length > 0 && (
                  <div className="relative w-full sm:w-[280px]">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1865F2]/60" />
                    <input
                      type="text"
                      placeholder="Search logs..."
                      value={historySearchQuery}
                      onChange={(e) => setHistorySearchQuery(e.target.value)}
                      className="w-full pl-9 pr-3 py-1.5 h-11 bg-[#1865F2]/5 hover:bg-[#1865F2]/8 border border-[#1865F2]/15 focus:bg-white focus:border-[#1865F2]/40 focus:ring-2 focus:ring-[#1865F2]/5 focus:outline-none transition-all text-xs text-slate-700 rounded-xl placeholder-gray-400"
                    />
                  </div>
                )}
                <Button
                  variant="accent"
                  size="sm"
                  icon={Calendar}
                  disabled={activeCamp?.startDate && activeCamp.startDate > todayStr}
                  onClick={() => {
                    const today = getLocalDateString();
                    const defaultDate = (activeCamp?.startDate && today < activeCamp.startDate)
                      ? activeCamp.startDate
                      : (activeCamp?.endDate && today > activeCamp.endDate)
                        ? activeCamp.endDate
                        : today;
                    navigate(`/teacher/attendance/campus/${selectedCampusId}/camp/${selectedCampId}/date/${defaultDate}`);
                  }}
                  className="!rounded-xl h-11 px-4 text-xs font-bold shadow-sm shadow-[#1865F2]/20 hover:scale-[1.02]"
                  title={activeCamp?.startDate && activeCamp.startDate > todayStr ? "Cannot take attendance for a future camp" : ""}
                >
                  New Attendance
                </Button>
              </>
            )}
            {selectedCampId === null && (
              <div className="flex items-center gap-2 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setSelectedCampusId(null)}
                  className="flex items-center justify-center w-8 h-8 rounded-xl bg-gradient-to-br from-white/80 to-blue-50/60 backdrop-blur-xl border border-[#1865F2]/15 shadow-[0_4px_20px_rgba(24,101,242,0.06)] text-slate-500 hover:text-[#1865F2] hover:border-[#1865F2]/30 hover:shadow-[0_4px_20px_rgba(24,101,242,0.15)] transition-all duration-200 shrink-0"
                  title="Go back"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="flex items-center gap-0 text-[11px] font-bold w-fit bg-gradient-to-r from-white/80 via-blue-50/60 to-white/80 backdrop-blur-xl border border-[#1865F2]/15 rounded-2xl shadow-[0_4px_20px_rgba(24,101,242,0.06)] px-2 py-1.5 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setSelectedCampusId(null)}
                    className="px-2.5 py-1 rounded-xl hover:bg-[#1865F2]/8 hover:text-[#1865F2] text-slate-500 transition-all duration-200"
                  >
                    Attendance
                  </button>
                  <span className="flex items-center px-0.5 text-[#1865F2]/40">
                    <ChevronRight className="w-3 h-3" />
                  </span>
                  <span className="px-2.5 py-1 rounded-xl bg-[#1865F2]/10 text-[#1865F2] font-extrabold">
                    {selectedCampusId === 'unassigned'
                      ? 'General'
                      : campusMap[String(selectedCampusId)]?.campus_name || 'Campus'}
                  </span>
                </div>
                <div className="flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200/50 w-fit shrink-0 ml-1.5">
                  <button
                    type="button"
                    onClick={() => setActiveClassTab('live')}
                    className={`px-4 py-1.5 rounded-lg text-xs font-black transition-all ${
                      activeCampTab === 'live'
                        ? 'bg-white text-[#1865F2] shadow-2xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Active
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveClassTab('finished')}
                    className={`px-4 py-1.5 rounded-lg text-xs font-black transition-all ${
                      activeCampTab === 'finished'
                        ? 'bg-white text-[#1865F2] shadow-2xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Completed
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Level 3: Selected camp -> show attendance form */}
      {selectedCampusId !== null && selectedCampId !== null ? (
        viewMode === 'history' ? (
          <div className="space-y-4 animate-in fade-in duration-200">


            {/* Loading / Empty / List for History */}
            {(() => {
              const filteredHistory = historyRecords.filter((group) => {
                const query = historySearchQuery.toLowerCase().trim();
                if (!query) return true;
                return (group.date || '').toLowerCase().includes(query) ||
                       (group.status || '').toLowerCase().includes(query);
              });

              return (
                <>


                  {loadingHistory ? (
                    <div className="flex flex-wrap gap-4 animate-pulse pt-2">
                      {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="w-64 h-36 bg-white border border-slate-150/80 p-5 rounded-2xl flex flex-col justify-between shadow-2xs">
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <div className="h-4 w-16 bg-slate-200/80 rounded-full" />
                              <div className="h-4 w-4 bg-slate-150/70 rounded-md" />
                            </div>
                            <div className="h-5 w-36 bg-slate-200/90 rounded-md" />
                          </div>
                          <div className="pt-2 border-t border-slate-100/80 flex items-center justify-between">
                            <div className="h-3 w-16 bg-slate-150/80 rounded-md" />
                            <div className="h-3 w-12 bg-slate-150/80 rounded-md" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : historyRecords.length === 0 ? (
                    <div className="bg-white rounded-3xl border border-slate-100/90 shadow-[0_4px_30px_-4px_rgba(0,0,0,0.03)] p-8 sm:p-12 md:p-16 flex flex-col items-center justify-center text-center relative overflow-hidden">
                      {/* 3D Illustration */}
                      <div className="relative mb-6 flex justify-center items-center">
                        <img
                          src={noDataIllustration}
                          alt="No attendance records"
                          className="w-72 sm:w-80 md:w-96 max-w-full h-auto object-contain select-none pointer-events-none"
                          draggable="false"
                        />
                      </div>

                      {/* Heading */}
                      <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-2">
                        No attendance records yet
                      </h3>

                      {/* Subtitle */}
                      <p className="text-slate-500 text-sm sm:text-base max-w-lg mx-auto mb-8 leading-relaxed font-normal">
                        No attendance sessions have been recorded for this camp yet. Take attendance to track student check-ins and daily presence.
                      </p>

                      {/* Action Buttons */}
                      <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 mb-14">
                        <button
                          type="button"
                          disabled={activeCamp?.startDate && activeCamp.startDate > todayStr}
                          onClick={() => {
                            const today = getLocalDateString();
                            navigate(`/teacher/attendance/campus/${selectedCampusId}/camp/${selectedCampId}/date/${today}`);
                          }}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1865F2] hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm shadow-md shadow-blue-500/20 active:scale-[0.98] transition-all cursor-pointer"
                          title={activeCamp?.startDate && activeCamp.startDate > todayStr ? "Cannot take attendance for a future camp" : ""}
                        >
                          <CalendarCheck className="w-4 h-4" />
                          <span>Take Today&apos;s Attendance</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => fetchAttendanceHistory(true)}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm transition-all cursor-pointer active:scale-[0.98]"
                        >
                          <RotateCw className="w-4 h-4" />
                          <span>Refresh History</span>
                        </button>
                      </div>

                      {/* Bottom Quick-Guide / Feature Highlights */}
                      <div className="w-full max-w-2xl pt-8 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-6 text-left">
                        {/* Daily Tracking */}
                        <div className="flex items-center gap-3.5 p-3 rounded-2xl hover:bg-slate-50/70 transition-all cursor-default group">
                          <div className="w-12 h-12 rounded-2xl bg-emerald-50/90 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                            <CheckCircle2 className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">Daily Tracking</div>
                            <div className="text-xs text-slate-500 truncate">Mark present, absent, or transfer</div>
                          </div>
                        </div>

                        {/* Session History */}
                        <div className="flex items-center gap-3.5 p-3 rounded-2xl hover:bg-slate-50/70 transition-all cursor-default group">
                          <div className="w-12 h-12 rounded-2xl bg-blue-50/90 text-blue-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                            <Clock className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors">Session Logs</div>
                            <div className="text-xs text-slate-500 truncate">Review past session records</div>
                          </div>
                        </div>

                        {/* Parent Visibility */}
                        <div className="flex items-center gap-3.5 p-3 rounded-2xl hover:bg-slate-50/70 transition-all cursor-default group">
                          <div className="w-12 h-12 rounded-2xl bg-purple-50/90 text-purple-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                            <ShieldCheck className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-slate-900 group-hover:text-purple-600 transition-colors">Parent Verified</div>
                            <div className="text-xs text-slate-500 truncate">Synced with daily report access</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : filteredHistory.length === 0 ? (
                    <div className="bg-white rounded-3xl border border-slate-100/90 shadow-[0_4px_30px_-4px_rgba(0,0,0,0.03)] p-8 sm:p-12 md:p-16 flex flex-col items-center justify-center text-center relative overflow-hidden">
                      <div className="relative mb-6 flex justify-center items-center">
                        <img
                          src={noDataIllustration}
                          alt="No matching records"
                          className="w-72 sm:w-80 md:w-96 max-w-full h-auto object-contain select-none pointer-events-none"
                          draggable="false"
                        />
                      </div>
                      <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-2">
                        No matching records found
                      </h3>
                      <p className="text-slate-500 text-sm sm:text-base max-w-lg mx-auto mb-8 leading-relaxed font-normal">
                        No attendance history records match your search &quot;{historySearchQuery}&quot;. Try clearing your search query.
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
                        <button
                          type="button"
                          onClick={() => setHistorySearchQuery('')}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1865F2] hover:bg-blue-600 text-white font-semibold text-sm shadow-md shadow-blue-500/20 active:scale-[0.98] transition-all cursor-pointer"
                        >
                          <RotateCcw className="w-4 h-4" />
                          <span>Clear Search</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-4">
                      {filteredHistory.map((group) => {
                        const isCompleted = group.status === 'Complete';
                        const totalEnrolled = group.total_enrolled;
                        const totalMarked = group.marked_count;

                        return (
                          <div
                            key={group.date}
                            onClick={() => {
                              navigate(`/teacher/attendance/campus/${selectedCampusId}/camp/${selectedCampId}/date/${convertFormattedDateToIso(group.date)}`);
                            }}
                            className="relative w-64 bg-white border border-slate-100 p-5 rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.02)] hover:shadow-[0_10px_30px_rgba(24,101,242,0.08)] hover:border-[#1865F2]/20 cursor-pointer transition-all duration-300 group flex flex-col justify-between"
                          >
                            <div className="space-y-3.5">
                              {/* Status Badge & Icon */}
                              <div className="flex items-center justify-between">
                                <span className={`flex items-center gap-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  isCompleted
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-amber-50 text-amber-700'
                                }`}>
                                  <span className={`w-1 h-1 rounded-full ${isCompleted ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                                  {group.status}
                                </span>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDeleteHistoryAttendance(group.date);
                                    }}
                                    className="p-1 rounded-md text-slate-400 hover:bg-slate-100 hover:text-red-500 transition-all cursor-pointer"
                                    title="Delete Attendance"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                  <Calendar className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#1865F2] transition-colors" />
                                </div>
                              </div>

                              {/* Date */}
                              <div>
                                <h4 className="text-sm font-bold text-slate-800 group-hover:text-[#1865F2] transition-colors leading-tight">
                                  {group.date}
                                </h4>
                              </div>

                              {/* Minimalist Stats */}
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] font-bold text-slate-505 pt-1">
                                <span className="flex items-center gap-1 text-emerald-600">
                                  {group.present_count} Pres
                                </span>
                                <span className="text-slate-300">•</span>
                                <span className="flex items-center gap-1 text-rose-600">
                                  {group.absent_count} Abs
                                </span>
                                <span className="text-slate-300">•</span>
                                <span className="flex items-center gap-1 text-blue-600">
                                  {totalMarked}/{totalEnrolled} Students
                                </span>
                              </div>
                            </div>

                            {/* Footer */}
                            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[10px] font-bold text-slate-455">
                              <span className="text-slate-400 group-hover:text-[#1865F2] transition-colors">View / Edit</span>
                              <ChevronRight className="w-3.5 h-3.5 text-slate-350 group-hover:text-[#1865F2] group-hover:translate-x-0.5 transition-all" />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        ) : (
          <div className="space-y-4">
            {/* Camp header + Date picker + Actions */}
            <div className="bg-white/80 backdrop-blur-xl border border-[#1865F2]/10 rounded-2xl p-4 shadow-[0_4px_24px_rgba(24,101,242,0.05)] space-y-3.5 sticky top-0 z-20">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 pb-0.5">
                <div className="flex flex-col gap-1.5">
                  <h3 className="text-base font-extrabold text-slate-800 tracking-tight flex items-center gap-2">
                    {activeCamp?.name}
                    <span className="text-[11px] font-bold text-slate-400">
                      ({classStudents.length} enrolled)
                    </span>
                  </h3>
                {/* Modern & Compact Inline Stats Badges */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-black border border-emerald-200/35">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                    Present: {Object.values(attendanceMap).filter((a) => a.isPresent === true).length}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-red-50 text-red-700 text-[10px] font-black border border-red-200/35">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
                    Absent: {Object.values(attendanceMap).filter((a) => a.isPresent === false).length}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-600 text-[10px] font-black border border-blue-200/35">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#1865F2]"></span>
                    Total: {classStudents.length}
                  </span>
                </div>
              </div>
              
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="w-38">
                  <Input
                    type="date"
                    value={attendanceDate}
                    onChange={(e) => navigate(`/teacher/attendance/campus/${selectedCampusId}/camp/${selectedCampId}/date/${e.target.value}`)}
                    min={activeCamp?.startDate || undefined}
                    max={activeCamp?.endDate && activeCamp.endDate < getLocalDateString() ? activeCamp.endDate : getLocalDateString()}
                    className="!h-9 !text-xs font-bold !rounded-xl border-slate-200 bg-slate-50 hover:bg-white focus:bg-white shadow-2xs"
                  />
                </div>
                <button
                  type="button"
                  onClick={markAllPresent}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100/80 border border-emerald-200 text-xs font-black shadow-2xs transition-all active:scale-97 cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>All Present</span>
                </button>
                <button
                  type="button"
                  onClick={markAllAbsent}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-red-50 text-red-700 hover:bg-red-100/80 border border-red-200 text-xs font-black shadow-2xs transition-all active:scale-97 cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>All Absent</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowUnlistedModal(true);
                    setUnlistedStudentName('');
                    setUnlistedComment('');
                  }}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-amber-50/70 text-amber-800 hover:bg-amber-100/90 border border-amber-200 text-xs font-black shadow-2xs transition-all active:scale-97 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>+ Missed Student</span>
                </button>
              </div>
            </div>

            {/* Scrollable list content */}
            <div className="max-h-[calc(100vh-325px)] lg:max-h-[calc(100vh-270px)] overflow-y-auto pr-1 pb-4 space-y-4">
              {/* Search and Tabs Container */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
              {/* Search */}
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search students..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 h-10 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#1865F2]/40 focus:bg-white focus:ring-2 focus:ring-[#1865F2]/10 transition-all"
                />
              </div>

              {/* Sub-tabs for Unmarked, Present, Absent, Not in this camp */}
              <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200 shrink-0">
                {[
                  { id: 'unmarked', label: 'Unmarked', count: classStudents.filter(s => (attendanceMap[s.id]?.isPresent === undefined || attendanceMap[s.id]?.isPresent === null) && attendanceMap[s.id]?.status !== 'transferred_out').length, color: 'text-slate-500 bg-slate-100' },
                  { id: 'present', label: 'Present', count: classStudents.filter(s => attendanceMap[s.id]?.isPresent === true && attendanceMap[s.id]?.status !== 'transferred_out').length, color: 'text-emerald-600 bg-emerald-50' },
                  { id: 'absent', label: 'Absent', count: classStudents.filter(s => attendanceMap[s.id]?.isPresent === false && attendanceMap[s.id]?.status !== 'transferred_out').length, color: 'text-red-600 bg-red-50' },
                  { id: 'transferred', label: 'Not in this camp', count: classStudents.filter(s => attendanceMap[s.id]?.status === 'transferred_out').length, color: 'text-amber-700 bg-amber-50' }
                ].map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveAttendanceTab(tab.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-black transition-all duration-200 border ${
                      activeAttendanceTab === tab.id
                        ? 'bg-white text-[#1865F2] border-[#1865F2]/10 shadow-xs'
                        : 'text-slate-500 hover:bg-slate-100/50 border-transparent hover:text-slate-800'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${tab.color}`}>
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Students list */}
          {loadingStudents || isFetchingAttendance ? (
            <div className="flex items-center justify-center py-16">
              <div className="flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-3 border-[#1865F2]/20 border-t-[#1865F2] rounded-full animate-spin" />
                <p className="text-xs font-bold text-slate-400">Loading students...</p>
              </div>
            </div>
          ) : classStudents.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-100/90 shadow-[0_4px_30px_-4px_rgba(0,0,0,0.03)] flex-1 min-h-[calc(100vh-215px)] p-8 sm:p-12 md:p-16 flex flex-col items-center justify-center text-center relative overflow-hidden my-auto">
              <div className="relative mb-6 flex justify-center items-center">
                <img
                  src={noDataIllustration}
                  alt="No students enrolled"
                  className="w-72 sm:w-80 md:w-96 max-w-full h-auto object-contain select-none pointer-events-none"
                  draggable="false"
                />
              </div>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-2">
                No students enrolled yet
              </h3>
              <p className="text-slate-500 text-sm sm:text-base max-w-lg mx-auto mb-8 leading-relaxed font-normal">
                This camp currently has 0 enrolled students. Students must be enrolled before taking or marking attendance.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 mb-14">
                <button
                  type="button"
                  onClick={() => navigate(`/teacher/attendance/campus/${selectedCampusId}/camp/${selectedCampId}`)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1865F2] hover:bg-blue-600 text-white font-semibold text-sm shadow-md shadow-blue-500/20 active:scale-[0.98] transition-all cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to Attendance History</span>
                </button>
              </div>
              <div className="w-full max-w-2xl pt-8 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-6 text-left">
                <div className="flex items-center gap-3.5 p-3 rounded-2xl hover:bg-slate-50/70 transition-all cursor-default group">
                  <div className="w-12 h-12 rounded-2xl bg-blue-50/90 text-blue-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <Users className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors">Class Roster</div>
                    <div className="text-xs text-slate-500 truncate">Enroll students into the camp</div>
                  </div>
                </div>
                <div className="flex items-center gap-3.5 p-3 rounded-2xl hover:bg-slate-50/70 transition-all cursor-default group">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50/90 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">Daily Check-ins</div>
                    <div className="text-xs text-slate-500 truncate">Track attendance every session</div>
                  </div>
                </div>
                <div className="flex items-center gap-3.5 p-3 rounded-2xl hover:bg-slate-50/70 transition-all cursor-default group">
                  <div className="w-12 h-12 rounded-2xl bg-purple-50/90 text-purple-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 group-hover:text-purple-600 transition-colors">Verified Records</div>
                    <div className="text-xs text-slate-500 truncate">Safe and secure audit trail</div>
                  </div>
                </div>
              </div>
            </div>
          ) : visibleStudents.length === 0 ? (
            <Card className="text-center py-16 bg-white border border-dashed border-slate-200 rounded-2xl animate-in fade-in duration-200">
              <Users className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-gray-900 mb-1">
                {activeAttendanceTab === 'unmarked' 
                  ? 'All students marked!' 
                  : activeAttendanceTab === 'present' 
                  ? 'No students marked present' 
                  : activeAttendanceTab === 'absent'
                  ? 'No students marked absent'
                  : 'No students marked as not in this camp'}
              </h3>
              <p className="text-xs text-gray-500 max-w-xs mx-auto">
                {activeAttendanceTab === 'unmarked' 
                  ? 'Great job! You have marked attendance for all enrolled students.' 
                  : 'Switch tabs or mark students to see them here.'}
              </p>
            </Card>
          ) : (
            <div className="space-y-2">
              {/* Reported Missed / Unlisted Students Banner */}
              {reportedUnlistedList.length > 0 && (
                <div className="space-y-2 mb-3">
                  {reportedUnlistedList.map((item, idx) => (
                    <div key={idx} className="p-3.5 bg-amber-50/60 border border-amber-200 rounded-2xl flex items-center justify-between gap-3 text-xs font-bold text-amber-950 shadow-xs">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold shrink-0">
                          <UserPlus className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="font-extrabold text-slate-900">{item.name} <span className="font-semibold text-amber-800 text-[11px]">(Reported Missed / Walk-In)</span></p>
                          <p className="text-[11px] text-slate-600 font-medium italic">"{item.comment}"</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="px-2.5 py-1 rounded-lg bg-amber-100/90 text-amber-800 border border-amber-300/40 text-[10px] shrink-0 font-bold">
                          Alert Sent to Admin
                        </span>
                        {user?.role !== 'teacher' && (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                if (item.alert_id) {
                                  await api.post(`/admin/transfer-alerts/${item.alert_id}/dismiss`);
                                } else {
                                  await api.post(`/admin/transfer-alerts/dismiss-by-camp-date?camp_id=${selectedCampId}&alert_date=${attendanceDate}`);
                                }
                                setReportedUnlistedList((prev) => prev.filter((_, i) => i !== idx));
                                triggerNotification('Alert marked as resolved / done!', 'success');
                              } catch (err) {
                                console.error('Failed to dismiss alert:', err);
                                triggerNotification(err.response?.data?.detail || 'Failed to dismiss alert', 'error');
                              }
                            }}
                            className="flex items-center gap-1 text-[10px] font-black text-white bg-amber-600 hover:bg-amber-700 px-2.5 py-1 rounded-lg transition-all shadow-xs cursor-pointer active:scale-95"
                          >
                            <Check className="w-3 h-3 stroke-[3]" />
                            Mark Done
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <AnimatePresence mode="popLayout">
                {visibleStudents.map((student) => {
                  const att = attendanceMap[student.id] || { isPresent: undefined, status: 'unmarked', notes: '', checkinTime: getCurrentTimeIso() };
                  const parent = [...teacherParents, ...parents].find((p) => String(p.id || p.parent_id) === String(student.parentId));
                  const parentDisplayName = parent?.name || student.parentName || '';
                  return (
                    <motion.div
                      key={student.id}
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ duration: 0.2 }}
                      className={`bg-white rounded-2xl border ${
                        att.status === 'transferred_out'
                          ? 'border-amber-200/80 bg-amber-50/20'
                          : att.isPresent === true
                          ? 'border-emerald-200/60'
                          : att.isPresent === false
                          ? 'border-red-200/60'
                          : 'border-slate-200'
                      } p-3.5 shadow-[0_4px_16px_rgba(24,101,242,0.04)] hover:shadow-[0_6px_20px_rgba(24,101,242,0.08)] transition-all duration-200`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                        {/* Student info */}
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-extrabold text-slate-800 truncate">
                                {student.name}
                              </p>
                              {att.status === 'transferred_out' && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100/90 text-amber-800 border border-amber-200/60 text-[10px] font-bold shrink-0">
                                  <ArrowRightLeft className="w-3 h-3 text-amber-700" />
                                  Not in this camp
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-slate-400 truncate font-semibold">
                              {parentDisplayName || 'No parent'}{user?.role !== 'teacher' && parent?.email ? ` · ${parent.email}` : ''}
                              {att.notes && att.status === 'transferred_out' ? (
                                <span className="text-amber-700 font-semibold">{` · Note: "${att.notes}"`}</span>
                              ) : ''}
                            </p>
                          </div>
                        </div>

                        {/* Check-in time */}
                        <div className="relative shrink-0">
                          <Clock className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
                          <input
                            type="time"
                            disabled={att.status === 'transferred_out'}
                            value={
                              att.checkinTime
                                ? new Date(att.checkinTime).toTimeString().slice(0, 5)
                                : ''
                            }
                            onChange={(e) => {
                              const [h, m] = e.target.value.split(':');
                              const d = new Date(attendanceDate);
                              d.setHours(parseInt(h, 10), parseInt(m, 10), 0, 0);
                              setStudentTime(student.id, d.toISOString());
                            }}
                            className="pl-6.5 pr-1.5 py-1.5 h-9 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400/20 transition-all w-[128px] disabled:opacity-50"
                          />
                        </div>

                        {/* Toggle buttons */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Button
                            variant={att.isPresent === true && att.status !== 'transferred_out' ? "success" : "ghost"}
                            size="md"
                            icon={CheckCircle2}
                            onClick={() => {
                              const time = getCurrentTimeIso();
                              setAttendanceMap((prev) => ({
                                ...prev,
                                [student.id]: {
                                  ...prev[student.id],
                                  isPresent: true,
                                  status: 'present',
                                  checkinTime: time,
                                },
                              }));
                              setManuallyEditedTimes((prev) => {
                                const next = new Set(prev);
                                next.add(student.id);
                                return next;
                              });
                              saveSingleStudentAttendance(student.id, true, time, 'present');
                            }}
                            className={att.isPresent !== true || att.status === 'transferred_out' ? "border border-slate-200 text-slate-500 bg-white hover:border-emerald-300 hover:text-emerald-600 font-semibold !h-9 text-[11px]" : "shadow-sm !h-9 text-[11px]"}
                          >
                            Present
                          </Button>
                          <Button
                            variant={att.isPresent === false && att.status !== 'transferred_out' ? "danger" : "ghost"}
                            size="md"
                            icon={XCircle}
                            onClick={() => {
                              const time = getCurrentTimeIso();
                              setAttendanceMap((prev) => ({
                                ...prev,
                                [student.id]: {
                                  ...prev[student.id],
                                  isPresent: false,
                                  status: 'absent',
                                  checkinTime: time,
                                },
                              }));
                              setManuallyEditedTimes((prev) => {
                                const next = new Set(prev);
                                next.add(student.id);
                                return next;
                              });
                              saveSingleStudentAttendance(student.id, false, time, 'absent');
                            }}
                            className={att.isPresent !== false || att.status === 'transferred_out' ? "border border-slate-200 text-slate-500 bg-white hover:border-red-300 hover:text-red-600 font-semibold !h-9 text-[11px]" : "shadow-sm !h-9 text-[11px]"}
                          >
                            Absent
                          </Button>

                          {/* Not in this camp button */}
                          <Button
                            variant={att.status === 'transferred_out' || att.notes ? "warning" : "ghost"}
                            size="md"
                            icon={MessageSquare}
                            onClick={() => {
                              const studentDisplayName = student.name || `${student.first_name || ''} ${student.last_name || ''}`.trim() || 'Student';
                              const note = att.notes || `[${studentDisplayName}] Student is not in this camp`;
                              setAttendanceMap((prev) => ({
                                ...prev,
                                [student.id]: {
                                  ...prev[student.id],
                                  isPresent: false,
                                  status: 'transferred_out',
                                  notes: note,
                                },
                              }));
                              setManuallyEditedTimes((prev) => {
                                const next = new Set(prev);
                                next.add(student.id);
                                return next;
                              });
                              saveSingleStudentAttendance(
                                student.id,
                                false,
                                null,
                                'transferred_out',
                                note
                              );
                            }}
                            className={att.status === 'transferred_out' || att.notes ? "shadow-sm !h-9 text-[11px]" : "border border-slate-200 text-slate-500 bg-white hover:border-amber-300 hover:text-amber-700 font-semibold !h-9 text-[11px]"}
                          >
                            Not in this camp
                          </Button>

                          {user?.role !== 'teacher' && (att.isPresent !== undefined && att.isPresent !== null || att.status === 'transferred_out') && (
                            <button
                              type="button"
                              onClick={() => {
                                const attObj = attendanceMap[student.id];
                                deleteStudentAttendance(student.id, attObj?.attendanceId);
                                setManuallyEditedTimes((prev) => {
                                  const next = new Set(prev);
                                  next.delete(student.id);
                                  return next;
                                });
                              }}
                              className="p-2 text-slate-400 hover:text-slate-650 hover:bg-slate-100 rounded-lg transition-colors shrink-0"
                              title="Reset to Unmarked"
                            >
                              <Undo2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
            </div>
          </div>
        )
      ) : selectedCampusId !== null ? (
        <div className="space-y-6 animate-in fade-in duration-200">

          {loadingGrouped ? (
            <div className="flex flex-col items-center justify-center py-20 space-y-4">
              <div className="w-8 h-8 border-4 border-[#1865F2] border-t-transparent rounded-full animate-spin"></div>
              <p className="text-xs font-bold text-slate-500">Loading grouped camps...</p>
            </div>
          ) : (() => {
              const activeGroups = groupedClasses
                .map((g) => ({
                  ...g,
                  camps: (g.camps || []).filter((cls) => {
                    const end = cls.end_date || g.end_date;
                    return !end || end >= todayStr;
                  }).filter(
                    (cls) => 
                      String(cls.teacher_id || cls.teacherId) === String(user?.id) || 
                      (cls.teacher_ids && cls.teacher_ids.map(String).includes(String(user?.id))) ||
                      (cls.teacherIds && cls.teacherIds.map(String).includes(String(user?.id))) ||
                      user?.role === 'admin' || 
                      user?.role === 'super_admin' ||
                      user?.role === 'special_admin'
                  ),
                }))
                .filter((g) => g.camps.length > 0);

              const futureGroups = groupedClasses
                .map((g) => ({
                  ...g,
                  camps: (g.camps || []).filter((cls) => {
                    const start = cls.start_date || g.start_date;
                    if (!start) return false;
                    return start > todayStr;
                  }).filter(
                    (cls) => 
                      String(cls.teacher_id || cls.teacherId) === String(user?.id) || 
                      (cls.teacher_ids && cls.teacher_ids.map(String).includes(String(user?.id))) ||
                      (cls.teacherIds && cls.teacherIds.map(String).includes(String(user?.id))) ||
                      user?.role === 'admin' || 
                      user?.role === 'super_admin' ||
                      user?.role === 'special_admin'
                  ),
                }))
                .filter((g) => g.camps.length > 0);

              const endedGroups = groupedClasses
                .map((g) => ({
                  ...g,
                  camps: (g.camps || []).filter((cls) => {
                    const end = cls.end_date || g.end_date;
                    return end && end < todayStr;
                  }).filter(
                    (cls) => 
                      String(cls.teacher_id || cls.teacherId) === String(user?.id) || 
                      (cls.teacher_ids && cls.teacher_ids.map(String).includes(String(user?.id))) ||
                      (cls.teacherIds && cls.teacherIds.map(String).includes(String(user?.id))) ||
                      user?.role === 'admin' || 
                      user?.role === 'super_admin' ||
                      user?.role === 'special_admin'
                  ),
                }))
                .filter((g) => g.camps.length > 0);

              const visibleGroups =
                activeCampTab === 'live' ? activeGroups : activeCampTab === 'future' ? futureGroups : endedGroups;

              if (visibleGroups.length === 0) {
                return (
                  <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                    <BookOpen className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="text-xs font-bold text-slate-500">
                      No {activeCampTab === 'live' ? 'active' : 'completed'} camps assigned to you in this campus
                    </p>
                  </div>
                );
              }

              return (
                <div className="space-y-2">
                  {visibleGroups.map((group, groupIdx) => {
                    const weekLabel = getWeekLabel(group.start_date, group.end_date);
                    return (
                      <div
                        key={groupIdx}
                        className="space-y-2.5 pb-2 border-b border-slate-100/60 last:border-b-0"
                      >
                        <div className="flex items-center pt-0">
                          <div className="px-3 py-1.5 bg-blue-50 text-blue-600 text-xs font-black rounded-lg border border-blue-100/50 shadow-2xs">
                            {weekLabel}
                          </div>
                        </div>

                        <div className="w-full overflow-x-auto flex gap-4 pb-2.5 scrollbar-none">
                          {group.camps.map((cls) => (
                            <div
                              key={cls.camp_id || cls.id}
                              onClick={() => {
                                setSelectedClassId(cls.camp_id || cls.id);
                              }}
                              className="relative w-64 bg-white border border-slate-150/80 p-4 rounded-2xl transition-all duration-300 shrink-0 group flex flex-col justify-between overflow-hidden hover:shadow-[0_8px_24px_rgba(24,101,242,0.06)] hover:border-[#1865F2]/20 cursor-pointer"
                            >
                              <div>
                                <h4 className="text-xs font-black text-slate-800 line-clamp-2 min-h-[32px] group-hover:text-[#1865F2] transition-colors leading-tight">
                                  {cls.camp_name || cls.camp_name || cls.name}
                                </h4>
                                <p className="text-[10px] text-slate-455 font-bold mt-1">
                                  {formatDateRange(cls.start_date, cls.end_date)}
                                </p>
                                <p className="text-[10px] text-slate-550 mt-2.5 line-clamp-3 leading-relaxed">
                                  {cls.camp_description ||
                                    cls.class_description ||
                                    cls.description ||
                                    'No description provided.'}
                                </p>
                              </div>
                              <div className="mt-3.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[9px] font-bold text-slate-455">
                                {cls.start_time && (
                                  <span>
                                    {cls.start_time} - {cls.end_time}
                                  </span>
                                )}
                                <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-[#1865F2] group-hover:translate-x-0.5 transition-all" />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
          })()}
        </div>
      ) : (
        // Level 1: Show Campus folders (only campuses with active camps assigned to teacher)
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="pb-2 border-b border-slate-100">
            <h3 className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">
              Campus Folders
            </h3>
          </div>

          {(() => {
            const campusList = Object.keys(myClassesByCampus)
              .filter((cId) => {
                if (cId === 'unassigned') {
                  return myClassesByCampus[cId].length > 0;
                }
                // Only show campuses that have at least one LIVE camp
                const liveClasses = myClassesByCampus[cId].filter(
                  (cls) => !cls.endDate || cls.endDate >= todayStr
                );
                return liveClasses.length > 0;
              })
              .map((cId) => {
                const campusInfo =
                  cId === 'unassigned'
                    ? { campus_name: 'General', campus_id: 'unassigned' }
                    : campusMap[cId];
                const liveClasses = myClassesByCampus[cId].filter(
                  (cls) => !cls.endDate || cls.endDate >= todayStr
                );
                return {
                  ...campusInfo,
                  id: cId,
                  campCount: liveClasses.length,
                };
              });

            if (campusList.length === 0) {
              return (
                <Card className="text-center py-16 bg-white border border-slate-100 rounded-3xl shadow-sm shadow-slate-100/50">
                  <GraduationCap className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                  <h3 className="text-lg font-bold text-gray-900 mb-1">
                    No active camps assigned
                  </h3>
                  <p className="text-xs text-gray-500 max-w-xs mx-auto">
                    You don't have any live camps yet. Contact your administrator to be assigned to a camp.
                  </p>
                </Card>
              );
            }

            return (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                {campusList.map((camp) => (
                  <div
                    key={camp.id}
                    onClick={() => setSelectedCampusId(camp.id)}
                    className="relative bg-gradient-to-br from-white/70 via-white/50 to-white/30 backdrop-blur-xl border border-white/80 rounded-3xl p-6 shadow-[0_12px_40px_rgba(16,42,67,0.05)] hover:shadow-[0_20px_50px_rgba(24,101,242,0.15)] hover:border-[#1865F2]/30 hover:-translate-y-1 transition-all duration-300 cursor-pointer overflow-hidden group"
                  >
                    <div className="absolute inset-0 bg-gradient-to-br from-[#1865F2]/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                    <div className="flex items-start justify-between mb-6 relative z-10">
                      <div className="relative">
                        <div className="absolute inset-0 bg-[#1865F2]/20 backdrop-blur-xs rounded-2xl translate-x-1.5 translate-y-1.5 rotate-3 scale-95 border border-white/20 transition-transform group-hover:rotate-6 duration-300" />
                        <div className="absolute inset-0 bg-white/40 backdrop-blur-xs rounded-2xl -translate-x-1 -translate-y-1 -rotate-3 scale-95 border border-white/20 transition-transform group-hover:-rotate-6 duration-300" />
                        <div className="relative p-4 bg-gradient-to-br from-[#1865F2]/80 to-blue-400/60 border border-white/50 text-white rounded-2xl shadow-lg shadow-[#1865F2]/20 backdrop-blur-md group-hover:scale-105 transition-transform duration-300">
                          <Folder className="w-6 h-6 fill-current" />
                        </div>
                      </div>

                      {camp.campCount > 0 && (
                        <span className="bg-white/80 backdrop-blur-md text-slate-650 text-[10px] font-black px-2.5 py-1 rounded-full border border-white/60 shadow-2xs">
                          {camp.campCount} Camp{camp.campCount !== 1 ? 's' : ''}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between mt-4 relative z-10">
                      <div>
                        <h4 className="text-base font-extrabold text-slate-800 tracking-tight group-hover:text-[#1865F2] transition-colors">
                          {camp.campus_name}
                        </h4>
                        <p className="text-[11px] text-slate-400 font-semibold mt-1 flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          Active Campus
                        </p>
                      </div>
                      <div className="p-2 rounded-xl bg-white/80 backdrop-blur-md text-slate-450 group-hover:bg-[#1865F2] group-hover:text-white transition-all duration-300 border border-white/60 shadow-2xs">
                        <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}
        </div>
      )}

      {/* Custom Alert/Confirmation Modal */}
      <AlertConfirmModal
        open={dialogState.open}
        title={dialogState.title}
        message={dialogState.message}
        type={dialogState.type}
        confirmText={dialogState.confirmText}
        cancelText={dialogState.cancelText}
        onConfirm={dialogState.onConfirm}
        onCancel={() => setDialogState((prev) => ({ ...prev, open: false }))}
        isDanger={dialogState.isDanger}
      />

      {/* Teacher Student Comment / Issue Modal */}
      <AnimatePresence>
        {switchModalStudent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSwitchModalStudent(null)}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 z-10 space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
                    <MessageSquare className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-900">Student Comment / Issue</h3>
                    <p className="text-xs text-slate-500 font-semibold">{switchModalStudent.name}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSwitchModalStudent(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Quick Reason / Templates
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { label: 'Student is not in this camp', template: 'Student is not in this camp' },
                      { label: 'Replaced by another student', template: 'Replaced by another student' },
                      { label: 'Student is in another room', template: 'Student is in another room / camp' },
                      { label: 'Student missed / absent today', template: 'Student missed / absent today' },
                    ].map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => setSwitchNote(item.template)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors text-left cursor-pointer ${
                          switchNote === item.template
                            ? 'bg-amber-100 text-amber-900 border-amber-300 font-bold'
                            : 'bg-amber-50/60 text-amber-800 border-amber-200/60 hover:bg-amber-100'
                        }`}
                      >
                        + {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Teacher's Comment / Explanation (Sent to Admin)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Describe what happened (e.g. Student is not in this camp)..."
                    value={switchNote}
                    onChange={(e) => setSwitchNote(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 resize-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSwitchModalStudent(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isSavingSwitch || !switchNote.trim()}
                  onClick={async () => {
                    try {
                      setIsSavingSwitch(true);
                      const finalNote = switchNote.trim() || 'Student is not in this camp';

                      await saveSingleStudentAttendance(
                        switchModalStudent.id,
                        false,
                        null,
                        'transferred_out',
                        finalNote
                      );
                      setSwitchModalStudent(null);
                    } finally {
                      setIsSavingSwitch(false);
                    }
                  }}
                  className="px-4 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>{isSavingSwitch ? 'Submitting...' : 'Save & Send to Admin'}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Report Missed / Walk-In Student Modal */}
      <AnimatePresence>
        {showUnlistedModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowUnlistedModal(false)}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 z-10 space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
                    <UserPlus className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-900">Report Missed / Walk-In Student</h3>
                    <p className="text-xs text-slate-500 font-semibold">Notify Admin about a student in this room</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowUnlistedModal(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Student Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Alex Johnson"
                    value={unlistedStudentName}
                    onChange={(e) => setUnlistedStudentName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Quick Reason / Templates
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      'Student arrived in my room today but missing from roster',
                      'Walk-in student sent by parent',
                      'Student transferred from another camp room',
                    ].map((template) => (
                      <button
                        key={template}
                        type="button"
                        onClick={() => setUnlistedComment(template)}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200/60 hover:bg-amber-100 transition-colors text-left cursor-pointer"
                      >
                        + {template}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Teacher's Comment / Details
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Describe what happened (e.g. Student is in this camp today but not on the list)..."
                    value={unlistedComment}
                    onChange={(e) => setUnlistedComment(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 resize-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowUnlistedModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isSubmittingUnlisted || !unlistedStudentName.trim()}
                  onClick={async () => {
                    try {
                      setIsSubmittingUnlisted(true);
                      await api.post('/teacher/report-missed-student', {
                        camp_id: String(selectedCampId),
                        attendance_date: attendanceDate,
                        student_name: unlistedStudentName.trim(),
                        note: unlistedComment.trim() || 'Student is attending this camp but missing from roster'
                      });

                      setReportedUnlistedList((prev) => [
                        ...prev,
                        {
                          name: unlistedStudentName.trim(),
                          comment: unlistedComment.trim() || 'Attending camp (missing from roster)'
                        }
                      ]);

                      setShowUnlistedModal(false);
                    } catch (err) {
                      console.error('Failed to report missed student:', err);
                      alert('Failed to report missed student: ' + (err.response?.data?.detail || err.message));
                    } finally {
                      setIsSubmittingUnlisted(false);
                    }
                  }}
                  className="px-4 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{isSubmittingUnlisted ? 'Submitting...' : 'Send Alert to Admin'}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
