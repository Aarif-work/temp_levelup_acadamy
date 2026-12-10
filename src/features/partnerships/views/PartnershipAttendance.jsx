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
import { partnershipService } from '../services/partnershipApi';
import api from '../../../utils/api';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { AlertConfirmModal } from '../../../components/ui/AlertConfirmModal';

const getCurrentTimeIso = () => {
  return new Date().toISOString();
};

export default function PartnershipAttendance() {
  const { classId } = useParams();

  const [students, setStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(true);
  
  const [viewMode, setViewMode] = useState('history');
  const [historyRecords, setHistoryRecords] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [modalConfig, setModalConfig] = useState({ open: false, title: '', message: '', type: 'alert' });

  const [selectedDate, setSelectedDate] = useState(() => {
    return new Date().toISOString().split('T')[0];
  });

  const [attendanceMap, setAttendanceMap] = useState({});
  const [activeAttendanceTab, setActiveAttendanceTab] = useState('unmarked');
  const [searchQuery, setSearchQuery] = useState('');

  // ── Load students when classId or selectedDate changes ────────────────────
  useEffect(() => {
    const loadStudents = async () => {
      setLoadingStudents(true);
      try {
        const res = await api.get(`/partner/classes/${classId}/students`, { params: { date: selectedDate } });
        const data = Array.isArray(res.data) ? res.data : [];
        const mapped = data.map(s => ({
          id: s.student_id,
          name: s.student_name || `${s.first_name || ''} ${s.last_name || ''}`.trim() || 'Unknown',
          parentEmail: s.parent_email || s.guardian_email || '',
          enrolledAt: s.enrolled_at || s.created_at || null,
        }));
        setStudents(mapped);
        
        // Initialize attendance map for students
        const initialMap = {};
        mapped.forEach(s => {
          initialMap[s.id] = { isPresent: undefined, checkinTime: getCurrentTimeIso() };
        });
        setAttendanceMap(initialMap);
      } catch (err) {
        console.error('Failed to fetch students:', err);
      } finally {
        setLoadingStudents(false);
      }
    };
    if (classId) loadStudents();
  }, [classId, selectedDate]);

  // ── Load attendance for selected date (only when marking) ──────────────────────
  useEffect(() => {
    const loadAttendance = async () => {
      try {
        const attRes = await api.get(`/partner/classes/${classId}/attendance`, { params: { attendance_date: selectedDate } }).catch(() => ({ data: [] }));
        const attData = Array.isArray(attRes.data) ? attRes.data : [];
        setAttendanceMap(prev => {
          const newMap = { ...prev };
          // Re-apply attendance records on top of existing student entries
          Object.keys(newMap).forEach(sid => {
            const record = attData.find(a => String(a.student_id) === String(sid));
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
  }, [classId, selectedDate, viewMode]);

  useEffect(() => {
    if (viewMode !== 'history') return;
    
    let isMounted = true;
    const loadHistory = async () => {
      setLoadingHistory(true);
      try {
        const res = await partnershipService.getAttendanceHistory(classId);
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
  }, [viewMode, classId]);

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
    try {
      const records = Object.entries(attendanceMap)
        .filter(([, att]) => att && att.isPresent !== undefined)
        .map(([studentId, att]) => ({
          student_id: studentId,
          is_present: att.isPresent,
          checkin_time: att.checkinTime,
        }));

      if (records.length === 0) {
        setModalConfig({ open: true, title: 'Notice', message: 'Please mark attendance for at least one student.', type: 'alert' });
        return;
      }

      await partnershipService.submitAttendance(classId, {
        class_id: classId,
        attendance_date: selectedDate,
        records
      });

      setModalConfig({ open: true, title: 'Success', message: 'Attendance saved successfully', type: 'alert' });
      setViewMode('history');
    } catch (err) {
      console.error('Failed to submit attendance:', err);
      setModalConfig({ open: true, title: 'Error', message: err?.response?.data?.detail || 'Failed to save attendance.', type: 'error' });
    }
  };

  const eligibleStudents = useMemo(() => {
    return students;
  }, [students]);

  const filteredStudents = useMemo(() => {
    return eligibleStudents.filter((s) => {
      if (!s.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      return true;
    });
  }, [eligibleStudents, searchQuery]);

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
              <h3 className="text-sm font-extrabold text-slate-800 tracking-wide">Partnership Attendance</h3>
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
                    const groupDateStr = group.raw_date || group.date;
                    const dateEligibleStudents = students.filter(s => {
                      if (s.enrolledAt && groupDateStr) {
                        try {
                          const eStr = new Date(s.enrolledAt).toISOString().split('T')[0];
                          if (eStr > groupDateStr) return false;
                        } catch {
                          // ignore parse error
                        }
                      }
                      return true;
                    });

                    const totalEnrolledOnDate = group.total_enrolled !== undefined ? group.total_enrolled : dateEligibleStudents.length;
                    const totalMarked = group.marked_count !== undefined ? group.marked_count : (group.present_count + group.absent_count);
                    const isComplete = group.status ? (group.status === 'Complete') : (totalMarked >= totalEnrolledOnDate && totalEnrolledOnDate > 0);
                    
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
                            <span className="flex items-center gap-1 text-blue-600">{totalMarked}/{Math.max(totalEnrolledOnDate, totalMarked)} Marked</span>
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
                  Partnership Class
                  <span className="text-[11px] font-bold text-slate-400">({eligibleStudents.length} enrolled)</span>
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
                    Total: {eligibleStudents.length}
                  </span>
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                <div className="w-[170px]">
                   <Input
                     type="date"
                     value={selectedDate}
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
              </div>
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
                  { id: 'unmarked', label: 'Unmarked', count: eligibleStudents.filter(s => attendanceMap[s.id]?.isPresent === undefined).length, color: 'text-slate-500 bg-slate-100' },
                  { id: 'present', label: 'Present', count: eligibleStudents.filter(s => attendanceMap[s.id]?.isPresent === true).length, color: 'text-emerald-600 bg-emerald-50' },
                  { id: 'absent', label: 'Absent', count: eligibleStudents.filter(s => attendanceMap[s.id]?.isPresent === false).length, color: 'text-red-600 bg-red-50' }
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
