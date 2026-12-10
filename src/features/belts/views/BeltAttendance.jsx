import { useState, useEffect, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft, 
  Calendar, 
  Search,
  Users,
  CheckCircle2,
  XCircle,
  CheckCheck,
  Clock,
  ChevronRight
} from 'lucide-react';
import api from '../../../utils/api';
import beltsData from '../../../data/belt-data/belts.json';
import { useAuthStore } from '../../../store/useAuthStore';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import MakeUpClassModal from '../../campus/MakeUpClassModal';
import { AlertConfirmModal } from '../../../components/ui/AlertConfirmModal';
import { useDataStore } from '../../../store/useDataStore';

const getCurrentTimeIso = () => {
  return new Date().toISOString();
};

export default function BeltAttendance() {
  const { beltId, campusId, classId } = useParams();
  const currentUser = useAuthStore.getState().user;
  const isTeacher = currentUser?.role === 'teacher';
  const belt = beltsData.find(b => b.id === beltId) || { name: 'Belt Program' };



  const [students, setStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(true);
  
  const [viewMode, setViewMode] = useState('history');
  const [historyRecords, setHistoryRecords] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [modalConfig, setModalConfig] = useState({ open: false, title: '', message: '', type: 'alert' });

  const [selectedDate, setSelectedDate] = useState(() => {
    return new Date().toISOString().split('T')[0];
  });

  const [classData, setClassData] = useState(null);

  const searchParams = new URLSearchParams(window.location.search);
  const storedMakeup = (() => {
    try {
      const raw = sessionStorage.getItem(`activeMakeup_${classId}`) || (searchParams.get('makeup_id') ? sessionStorage.getItem(`activeMakeup_${searchParams.get('makeup_id')}`) : null);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();
  const isMakeupSession = classData?.class_type === 'makeup' || Boolean(classData?.parent_class_id) || searchParams.get('is_makeup') === 'true' || Boolean(storedMakeup);
  const resolvedMakeupId = searchParams.get('makeup_id') || classData?.makeup_id || classData?.id || storedMakeup?.makeupId;

  useEffect(() => {
    if (classId) {
      const loadDetails = async () => {
        try {
          if (isMakeupSession && resolvedMakeupId) {
            const mkRes = await api.get(`/makeup/${resolvedMakeupId}`, { skipGlobalErrorLogging: true }).catch(() => null);
            if (mkRes?.data) {
              setClassData(mkRes.data);
              return;
            }
          }
          const endpoint = isTeacher ? `/teacher/belt-classes/${classId}` : `/belt-classes/${classId}`;
          const res = await api.get(endpoint);
          setClassData(res.data);
          if (res.data?.class_day) {
            const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
            const targetDay = days.indexOf(res.data.class_day.toLowerCase());
            if (targetDay !== -1) {
              const today = new Date();
              const currentDay = today.getDay();
              let diff = currentDay - targetDay;
              if (diff < 0) diff += 7;
              
              today.setDate(today.getDate() - diff);
              const y = today.getFullYear();
              const m = String(today.getMonth() + 1).padStart(2, '0');
              const d = String(today.getDate()).padStart(2, '0');
              
              setSelectedDate(`${y}-${m}-${d}`);
            }
          }
        } catch (err) {
          console.error("Failed to fetch class details", err);
        }
      };
      loadDetails();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classId]);

  const [attendanceMap, setAttendanceMap] = useState({});
  const [activeAttendanceTab, setActiveAttendanceTab] = useState('unmarked');
  const [searchQuery, setSearchQuery] = useState('');
  
  const [isMakeupModalOpen, setIsMakeupModalOpen] = useState(false);

  // ── Load students once (on classId change) ───────────────────────────────
  useEffect(() => {
    const loadStudents = async () => {
      setLoadingStudents(true);
      try {
        const currentUser = useAuthStore.getState().user;
        const isTeacher = currentUser?.role === 'teacher';
        let mapped = [];

        if (isTeacher) {
          const studentRes = await api.get(`/teacher/belt-classes/${classId}/students`, { skipGlobalErrorLogging: true }).catch(() => ({ data: [] }));
          const studentData = Array.isArray(studentRes.data) ? studentRes.data : [];
          mapped = studentData.map(s => ({
            id: s.student_id,
            name: `${s.first_name || ''} ${s.last_name || ''}`.trim() || 'Unknown Student',
            parentId: s.parent_id || '',
            parentEmail: s.parent_email || '',
          }));
        } else {
          // 1. Get enrollments for this class
          const enrollRes = await api.get('/belt-enrollments', { params: { class_id: classId, date: selectedDate }, skipGlobalErrorLogging: true }).catch(() => ({ data: [] }));
          const enrollData = Array.isArray(enrollRes.data) ? enrollRes.data : [];
          const filteredEnrollData = classId ? enrollData.filter(e => String(e.class_id) === String(classId)) : enrollData;
          
          filteredEnrollData.forEach(e => {
            mapped.push({
              id: e.student_id,
              name: 'Unknown Student', // Names will be lazy-loaded when marking mode is entered
              parentId: '',
              parentEmail: '',
            });
          });
        }

        // For make-up classes, query dedicated /makeup/:id/attendance or /makeup/:id/students
        const searchParams = new URLSearchParams(window.location.search);
        const storedMakeup = (() => {
          try {
            const raw = sessionStorage.getItem(`activeMakeup_${classId}`) || (searchParams.get('makeup_id') ? sessionStorage.getItem(`activeMakeup_${searchParams.get('makeup_id')}`) : null);
            return raw ? JSON.parse(raw) : null;
          } catch {
            return null;
          }
        })();

        const isMakeupClass = classData?.class_type === 'makeup' || Boolean(classData?.parent_class_id) || searchParams.get('is_makeup') === 'true' || Boolean(storedMakeup);
        const makeupId = searchParams.get('makeup_id') || classData?.makeup_id || classData?.id || storedMakeup?.makeupId;
        const allMakeupIds = Array.from(new Set([
          makeupId,
          ...(Array.isArray(storedMakeup?.makeupIds) ? storedMakeup.makeupIds : []),
          ...(Array.isArray(storedMakeup?.makeup_ids) ? storedMakeup.makeup_ids : [])
        ].filter(Boolean)));

        if (isMakeupClass && allMakeupIds.length > 0) {
          const resList = await Promise.all(
            allMakeupIds.map(mId =>
              api.get(`/makeup/${mId}/students`, { skipGlobalErrorLogging: true }).catch(() => null)
            )
          );

          const seenIds = new Set();
          const mkStudents = [];
          resList.forEach(res => {
            if (Array.isArray(res?.data)) {
              res.data.forEach(s => {
                const sId = String(s.student_id || s.id || '').trim();
                if (sId && !seenIds.has(sId)) {
                  seenIds.add(sId);
                  mkStudents.push(s);
                }
              });
            }
          });

          if (mkStudents.length > 0) {
            mapped = mkStudents.map(s => ({
              id: s.student_id || s.id,
              name: `${s.first_name || ''} ${s.last_name || ''}`.trim() || s.name || 'Unknown Student',
              parentId: s.parent_id || '',
              parentEmail: s.parent_email || '',
            }));
          } else {
            const mkAttRes = await api.get(`/makeup/${makeupId}/attendance`, { params: { attendance_date: selectedDate }, skipGlobalErrorLogging: true }).catch(() => null);
            const mkAttRows = Array.isArray(mkAttRes?.data) ? mkAttRes.data : [];
            if (mkAttRows.length > 0) {
              mapped = mkAttRows.map(a => ({
                id: a.student_id || a.id,
                name: `${a.first_name || ''} ${a.last_name || ''}`.trim() || a.student_name || 'Unknown Student',
                parentId: a.parent_id || '',
                parentEmail: a.parent_email || '',
              }));
            }
          }
        } else if (isMakeupClass || mapped.length === 0) {
          const attEndpoint = isTeacher ? `/teacher/belt-classes/${classId}/attendance` : `/belt-classes/${classId}/attendance`;
          const attRes = await api.get(attEndpoint, { params: { attendance_date: selectedDate }, skipGlobalErrorLogging: true }).catch(() => ({ data: [] }));
          const attRows = Array.isArray(attRes.data) ? attRes.data : [];
          if (attRows.length > 0) {
            attRows.forEach(a => {
              const sid = a.student_id || a.id;
              if (sid && !mapped.some(m => String(m.id) === String(sid))) {
                mapped.push({
                  id: sid,
                  name: `${a.first_name || ''} ${a.last_name || ''}`.trim() || a.student_name || 'Unknown Student',
                  parentId: a.parent_id || '',
                  parentEmail: a.parent_email || '',
                });
              }
            });
          }
        }

        setStudents(mapped);
      } catch (err) {
        console.error('Failed to fetch students:', err);
      } finally {
        setLoadingStudents(false);
      }
    };
    if (classId) loadStudents();
  }, [classId, selectedDate, classData]);

  // ── Lazy load student names when marking mode is entered ───────────────────────
  useEffect(() => {
    const resolveStudentNames = async () => {
      if (!students.some(s => s.name === 'Unknown Student')) return;

      try {
        let campusData = useDataStore.getState().students || [];
        if (campusData.length === 0) {
           const campusRes = await api.get('/students/by-campuses', { params: { campus_ids: campusId || '9d52c632-c4f7-4205-9d3f-e02c0a70d810', limit: 1000 } }).catch(() => ({ data: { students: [] } }));
           campusData = campusRes.data?.students || (Array.isArray(campusRes.data) ? campusRes.data : []);
        }
        
        setStudents(prev => {
          let hasChanges = false;
          const next = prev.reduce((acc, s) => {
            if (s.name !== 'Unknown Student') {
              acc.push(s);
              return acc;
            }
            const match = campusData.find(c => String(c.student_id || c.id) === String(s.id));
            hasChanges = true;
            if (match) {
              acc.push({
                ...s,
                name: `${match.first_name || ''} ${match.last_name || ''}`.trim() || 'Unknown',
                parentId: match.parent_id || s.parentId,
                parentEmail: match.parent_email || s.parentEmail,
              });
            }
            // If no match found, we skip adding them to `acc`, effectively filtering out deleted/orphaned students
            return acc;
          }, []);
          return hasChanges ? next : prev;
        });
      } catch (err) {
        console.error("Failed to resolve names:", err);
      }
    };

    if (viewMode === 'marking') {
      resolveStudentNames();
    }
  }, [viewMode, students, campusId]);

  // ── Load attendance for selected date (only when marking) ──────────────────────
  useEffect(() => {
    const loadAttendance = async () => {
      try {
        const currentUser = useAuthStore.getState().user;
        const isTeacher = currentUser?.role === 'teacher';

        let attData = [];
        if (isMakeupSession && resolvedMakeupId) {
          const mkRes = await api.get(`/makeup/${resolvedMakeupId}/attendance`, { params: { attendance_date: selectedDate }, skipGlobalErrorLogging: true }).catch(() => null);
          if (Array.isArray(mkRes?.data)) {
            attData = mkRes.data;
          }
        }

        if (attData.length === 0) {
          const attEndpoint = isTeacher ? `/teacher/belt-classes/${classId}/attendance` : `/belt-classes/${classId}/attendance`;
          const attRes = await api.get(attEndpoint, { params: { attendance_date: selectedDate } }).catch(() => 
            api.get(`/teacher/belt-classes/${classId}/attendance`, { params: { attendance_date: selectedDate } })
          ).catch(() => ({ data: [] }));
          attData = Array.isArray(attRes.data) ? attRes.data : [];
        }

        setAttendanceMap(prev => {
          const newMap = { ...prev };
          // Re-apply attendance records on top of existing student entries
          Object.keys(newMap).forEach(sid => {
            const record = attData.find(a => String(a.student_id || a.id) === String(sid));
            newMap[sid] = record && record.is_present !== null && record.is_present !== undefined
              ? { isPresent: record.is_present, checkinTime: record.checkin_time || getCurrentTimeIso() }
              : { isPresent: undefined, checkinTime: getCurrentTimeIso() };
          });
          return newMap;
        });
      } catch (err) {
        console.error('Failed to fetch attendance:', err);
      }
    };
    if (classId && selectedDate && viewMode === 'marking') loadAttendance();
  }, [classId, selectedDate, viewMode, isMakeupSession, resolvedMakeupId]);

  useEffect(() => {
    if (viewMode !== 'history') return;
    
    let isMounted = true;
    const loadHistory = async () => {
      setLoadingHistory(true);
      try {
        const currentUser = useAuthStore.getState().user;
        const isTeacher = currentUser?.role === 'teacher';

        if (isMakeupSession && resolvedMakeupId) {
          const mkHistRes = await api.get(`/makeup/${resolvedMakeupId}/attendance-history`, { skipGlobalErrorLogging: true }).catch(() => null);
          if (isMounted && Array.isArray(mkHistRes?.data)) {
            setHistoryRecords(mkHistRes.data);
            setLoadingHistory(false);
            return;
          }
        }

        const histEndpoint = isTeacher ? `/teacher/belt-classes/${classId}/attendance-history` : `/belt-classes/${classId}/attendance-history`;
        const res = await api.get(histEndpoint).catch(() => 
          api.get(`/teacher/belt-classes/${classId}/attendance-history`)
        );
        if (isMounted) setHistoryRecords(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        if (err.response?.status !== 404) console.error(err);
        if (isMounted) setHistoryRecords([]);
      } finally {
        if (isMounted) setLoadingHistory(false);
      }
    };

    loadHistory();
    return () => { isMounted = false; };
  }, [viewMode, classId, isMakeupSession, resolvedMakeupId]);

  const markAllPresent = () => {
    const time = getCurrentTimeIso();
    setAttendanceMap(prev => {
      const next = { ...prev };
      students.forEach(s => {
        next[s.id] = { isPresent: true, checkinTime: prev[s.id]?.checkinTime || time };
      });
      return next;
    });
  };

  const markAllAbsent = () => {
    const time = getCurrentTimeIso();
    setAttendanceMap(prev => {
      const next = { ...prev };
      students.forEach(s => {
        next[s.id] = { isPresent: false, checkinTime: prev[s.id]?.checkinTime || time };
      });
      return next;
    });
  };

  const setStudentTime = (studentId, time) => {
    setAttendanceMap(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        checkinTime: time,
      },
    }));
  };

  const handleSave = async () => {
    let hasError = false;
    let errorMessage = 'Failed to save attendance';
    try {
      const promises = [];
      for (const s of students) {
        const att = attendanceMap[s.id];
        if (att && att.isPresent !== undefined) {
          const payload = {
            student_id: s.id,
            class_id: classId,
            attendance_date: selectedDate,
            is_present: att.isPresent,
            checkin_time: att.checkinTime,
          };

          if (isMakeupSession && resolvedMakeupId) {
            // First try dedicated POST /makeup/{makeup_id}/attendance
            promises.push(
              api.post(`/makeup/${resolvedMakeupId}/attendance`, payload).catch(async (mkErr) => {
                // Also attempt fallback to teacher/belt-attendance
                return api.post('/teacher/belt-attendance', payload).catch(err => {
                  console.error("Error saving makeup attendance for", s.name, mkErr, err);
                  hasError = true;
                  if (err.response?.data?.detail) {
                    errorMessage = typeof err.response.data.detail === 'string' 
                      ? err.response.data.detail 
                      : 'Invalid request';
                  }
                  throw err;
                });
              })
            );
          } else {
            promises.push(
              api.post('/teacher/belt-attendance', payload).catch(err => {
                console.error("Error saving attendance for", s.name, err);
                hasError = true;
                if (err.response?.data?.detail) {
                  errorMessage = typeof err.response.data.detail === 'string' 
                    ? err.response.data.detail 
                    : 'Invalid request';
                }
                throw err;
              })
            );
          }
        }
      }
      const results = await Promise.allSettled(promises);
      const failed = results.some(r => r.status === 'rejected');
      
      if (failed || hasError) {
        setModalConfig({ open: true, title: 'Error', message: errorMessage, type: 'error' });
      } else {
        setModalConfig({ open: true, title: 'Success', message: 'Attendance saved successfully', type: 'alert' });
        setViewMode('history');
      }
    } catch (err) {
      console.error(err);
      setModalConfig({ open: true, title: 'Error', message: 'Failed to save attendance', type: 'error' });
    }
  };

  const filteredStudents = students.filter((s) =>
    s.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const visibleStudents = useMemo(() => {
    return filteredStudents.filter((s) => {
      const att = attendanceMap[s.id];
      if (activeAttendanceTab === 'unmarked') {
        return att?.isPresent === undefined || att?.isPresent === null;
      } else if (activeAttendanceTab === 'present') {
        return att?.isPresent === true;
      } else if (activeAttendanceTab === 'absent') {
        return att?.isPresent === false;
      }
      return true;
    });
  }, [filteredStudents, attendanceMap, activeAttendanceTab]);

  return (
    <div className="space-y-6 pb-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="space-y-6 relative"
      >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-4">
          {viewMode !== 'history' && (
            <button
              onClick={() => setViewMode('history')}
              className="w-10 h-10 rounded-full bg-white border border-slate-200/80 text-slate-600 hover:text-[#1865F2] hover:border-[#1865F2]/30 hover:bg-blue-50/20 flex items-center justify-center transition-all duration-200 shadow-2xs shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">Attendance</h2>
          </div>
        </div>
      </div>

      {viewMode === 'history' ? (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <h3 className="text-sm font-extrabold text-slate-800 tracking-wide">{belt.name} Attendance</h3>
              <span className="bg-blue-50 text-[#1865F2] text-[10px] font-bold px-2 py-0.5 rounded-full mr-1.5">
                {students.length} student{students.length !== 1 ? 's' : ''} enrolled
              </span>
              <Button
                variant="accent"
                size="sm"
                icon={Calendar}
                onClick={() => setViewMode('marking')}
                className="!rounded-xl h-8 text-[11px] font-extrabold shadow-sm shadow-[#1865F2]/20 hover:scale-[1.02]"
              >
                New Attendance
              </Button>
            </div>
          </div>

          {loadingHistory ? (
            <div className="flex items-center justify-center py-16">
              <div className="flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-3 border-[#1865F2]/20 border-t-[#1865F2] rounded-full animate-spin" />
                <p className="text-xs font-bold text-slate-400">Loading history...</p>
              </div>
            </div>
          ) : historyRecords.length === 0 ? (
            <Card className="text-center py-16 bg-white border border-dashed border-slate-200 rounded-2xl">
              <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-gray-900 mb-1">No attendance records yet</h3>
              <p className="text-xs text-gray-500 max-w-xs mx-auto mb-6">
                No attendance has been taken for this class. Click below to take attendance.
              </p>
              <Button variant="accent" size="md" icon={Calendar} onClick={() => setViewMode('marking')} className="mx-auto">
                Take Attendance
              </Button>
            </Card>
          ) : (
             <div className="flex flex-wrap gap-4">
                 {historyRecords.map((group, idx) => {
                    const totalMarked = group.present_count + group.absent_count;
                    const isComplete = totalMarked >= students.length;
                    
                    // Format date nicely if it's YYYY-MM-DD
                    let formattedDate = group.date;
                    try {
                      const d = new Date(group.date);
                      if (!isNaN(d.getTime())) {
                        formattedDate = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: '2-digit', year: 'numeric' });
                      }
                    } catch (e) {
                      console.error("Failed to parse date", e);
                    }

                    return (
                      <div
                        key={idx}
                        onClick={() => {
                          if (group.raw_date) {
                            setSelectedDate(group.raw_date);
                          }
                          setViewMode('marking');
                        }}
                        className="relative w-64 bg-white border border-slate-100 p-5 rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.02)] hover:shadow-[0_10px_30px_rgba(24,101,242,0.08)] hover:border-[#1865F2]/20 cursor-pointer transition-all duration-300 group flex flex-col justify-between"
                      >
                        <div className="space-y-3.5">
                          <div className="flex items-center justify-between">
                            <span className={`flex items-center gap-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full ${isComplete ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                              <span className={`w-1 h-1 rounded-full ${isComplete ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
                              {isComplete ? 'Complete' : 'Incomplete'}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#1865F2] transition-colors" />
                            </div>
                          </div>
                          
                          <div>
                            <h4 className="text-sm font-bold text-slate-800 group-hover:text-[#1865F2] transition-colors leading-tight">
                              {formattedDate}
                            </h4>
                          </div>
                          
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] font-bold text-slate-505 pt-1">
                            <span className="flex items-center gap-1 text-emerald-600">{group.present_count} Pres</span>
                            <span className="text-slate-300">•</span>
                            <span className="flex items-center gap-1 text-rose-600">{group.absent_count} Abs</span>
                            <span className="text-slate-300">•</span>
                            <span className="flex items-center gap-1 text-blue-600">{totalMarked}/{Math.max(students.length, totalMarked)} Marked</span>
                          </div>
                        </div>
                        
                        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[10px] font-bold text-slate-455">
                           <span className="text-slate-400 group-hover:text-[#1865F2] transition-colors">View / Edit</span>
                           <ChevronRight className="w-3.5 h-3.5 text-slate-350 group-hover:text-[#1865F2] group-hover:translate-x-0.5 transition-all" />
                        </div>
                      </div>
                    );
                 })}
             </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-white/80 backdrop-blur-xl border border-[#1865F2]/10 rounded-2xl p-4 shadow-[0_4px_24px_rgba(24,101,242,0.05)] space-y-3.5">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 pb-0.5">
              <div className="flex flex-col gap-1.5">
                <h3 className="text-base font-extrabold text-slate-800 tracking-tight flex items-center gap-2">
                  {belt.name}
                  <span className="text-[11px] font-bold text-slate-400">({students.length} enrolled)</span>
                </h3>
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
                    Total: {students.length}
                  </span>
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                <div className="w-[170px]">
                   <Input
                     type="date"
                     value={selectedDate}
                     min={classData?.start_date || undefined}
                     max={classData?.end_date || undefined}
                     onChange={(e) => setSelectedDate(e.target.value)}
                   />
                </div>
                <Button variant="success" size="sm" icon={CheckCheck} onClick={markAllPresent} className="shadow-xs !h-8 text-[11px] font-bold px-3">
                  All Present
                </Button>
                <Button variant="danger" size="sm" icon={XCircle} onClick={markAllAbsent} className="shadow-xs !h-8 text-[11px] font-bold px-3">
                  All Absent
                </Button>
                <Button variant="accent" size="sm" icon={CheckCircle2} onClick={handleSave} className="shadow-xs !h-8 text-[11px] font-bold px-3">
                  Done
                </Button>
                {activeAttendanceTab === 'absent' && (
                  <Button 
                    variant="warning" 
                    size="sm" 
                    icon={Calendar} 
                    onClick={() => setIsMakeupModalOpen(true)} 
                    className="shadow-xs !h-8 text-[11px] font-bold px-3"
                  >
                    Create Make-up Class
                  </Button>
                )}
              </div>
              
              {classData && selectedDate && (() => {
                 const dateObj = new Date(selectedDate + 'T12:00:00');
                 const fullDayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
                 const isCorrectDay = classData.class_day ? fullDayNames[dateObj.getDay()] === classData.class_day.toLowerCase() : true;
                 
                 let isWithinClassDates = true;
                 if (classData.start_date) {
                    const sd = new Date(classData.start_date + 'T00:00:00');
                    if (new Date(selectedDate + 'T00:00:00') < sd) isWithinClassDates = false;
                 }
                 if (classData.end_date) {
                    const ed = new Date(classData.end_date + 'T23:59:59');
                    if (new Date(selectedDate + 'T23:59:59') > ed) isWithinClassDates = false;
                 }
                 
                 if (!isCorrectDay || !isWithinClassDates) {
                    return (
                       <div className="text-[10px] font-black text-amber-600 flex items-center gap-1.5 bg-amber-50 px-2 py-1 rounded border border-amber-200 mt-1 max-w-fit">
                          ⚠️ Warning: The selected date does not match the official class schedule ({classData.class_day ? classData.class_day : 'dates'}).
                       </div>
                    );
                 }
                 return null;
              })()}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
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

              <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200 shrink-0">
                {[
                  { id: 'unmarked', label: 'Unmarked', count: students.filter(s => attendanceMap[s.id]?.isPresent === undefined).length, color: 'text-slate-500 bg-slate-100' },
                  { id: 'present', label: 'Present', count: students.filter(s => attendanceMap[s.id]?.isPresent === true).length, color: 'text-emerald-600 bg-emerald-50' },
                  { id: 'absent', label: 'Absent', count: students.filter(s => attendanceMap[s.id]?.isPresent === false).length, color: 'text-red-600 bg-red-50' }
                ].map(tab => (
                  <button
                    key={tab.id}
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

          {loadingStudents ? (
             <div className="text-center py-12 text-slate-500 font-bold text-sm">Loading students...</div>
          ) : visibleStudents.length === 0 ? (
            <Card className="text-center py-16 bg-white border border-dashed border-slate-200 rounded-2xl animate-in fade-in duration-200">
              <Users className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-gray-900 mb-1">
                {activeAttendanceTab === 'unmarked' 
                  ? 'All students marked!' 
                  : activeAttendanceTab === 'present' 
                  ? 'No students marked present' 
                  : 'No students marked absent'}
              </h3>
              <p className="text-xs text-gray-500 max-w-xs mx-auto">
                {activeAttendanceTab === 'unmarked' 
                  ? 'Great job! You have marked attendance for all enrolled students.' 
                  : 'Switch tabs or mark students to see them here.'}
              </p>
            </Card>
          ) : (
            <div className="space-y-2">
              <AnimatePresence mode="popLayout">
                {visibleStudents.map((student) => {
                  const att = attendanceMap[student.id] || { isPresent: undefined, checkinTime: getCurrentTimeIso() };
                  return (
                    <motion.div
                      key={student.id}
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ duration: 0.2 }}
                      className={`bg-white rounded-2xl border ${
                        att.isPresent === true
                          ? 'border-emerald-200/60'
                          : att.isPresent === false
                          ? 'border-red-200/60'
                          : 'border-slate-200'
                      } p-3.5 shadow-[0_4px_16px_rgba(24,101,242,0.04)] hover:shadow-[0_6px_20px_rgba(24,101,242,0.08)] transition-all duration-200`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-extrabold text-slate-800 truncate">{student.name}</p>
                            {student.parentEmail && <p className="text-[10px] text-slate-400 truncate font-semibold">{student.parentEmail}</p>}
                          </div>
                        </div>

                        <div className="relative shrink-0">
                          <Clock className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400 pointer-events-none" />
                          <input
                            type="time"
                            value={att.checkinTime ? new Date(att.checkinTime).toTimeString().slice(0, 5) : ''}
                            onChange={(e) => {
                              const [h, m] = e.target.value.split(':');
                              const d = new Date();
                              d.setHours(parseInt(h, 10), parseInt(m, 10), 0, 0);
                              setStudentTime(student.id, d.toISOString());
                            }}
                            className="pl-7 pr-2 py-1.5 h-9 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-bold text-slate-700 focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400/20 transition-all w-[110px]"
                          />
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <Button
                            variant={att.isPresent === true ? "success" : "ghost"}
                            size="md"
                            icon={CheckCircle2}
                            onClick={() => {
                              setAttendanceMap(prev => ({
                                ...prev,
                                [student.id]: { isPresent: true, checkinTime: prev[student.id]?.checkinTime || getCurrentTimeIso() },
                              }));
                            }}
                            className={`!h-9 !px-3 shadow-xs ${att.isPresent !== true ? 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50' : ''}`}
                          >
                            <span className="text-[11px] font-bold hidden sm:inline">Present</span>
                          </Button>
                          <Button
                            variant={att.isPresent === false ? "danger" : "ghost"}
                            size="md"
                            icon={XCircle}
                            onClick={() => {
                              setAttendanceMap(prev => ({
                                ...prev,
                                [student.id]: { isPresent: false, checkinTime: prev[student.id]?.checkinTime || getCurrentTimeIso() },
                              }));
                            }}
                            className={`!h-9 !px-3 shadow-xs ${att.isPresent !== false ? 'text-slate-400 hover:text-rose-600 hover:bg-rose-50' : ''}`}
                          >
                            <span className="text-[11px] font-bold hidden sm:inline">Absent</span>
                          </Button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </div>
      )}
      
      <MakeUpClassModal 
        open={isMakeupModalOpen}
        onClose={() => setIsMakeupModalOpen(false)}
        absentStudents={students.filter(s => attendanceMap[s.id]?.isPresent === false)}
        beltName={belt.name}
        beltId={beltId}
        campusId={campusId}
        parentClassId={classId}
      />
      
      <AlertConfirmModal 
        open={modalConfig.open}
        onCancel={() => setModalConfig({ ...modalConfig, open: false })}
        title={modalConfig.title}
        message={modalConfig.message}
        type={modalConfig.type}
      />
      </motion.div>
    </div>
  );
}
