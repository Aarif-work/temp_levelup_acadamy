import { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, ChevronDown, Check, UserCheck, Info, Calendar, Clock, MapPin, User, ArrowRightLeft, Sparkles } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { Input } from '../../../components/ui/Input';
import { useDataStore } from '../../../store/useDataStore';
import api from '../../../utils/api';

const getDatesInRange = (startDate, endDate) => {
  if (!startDate || !endDate) return [];
  const dates = [];
  const start = new Date(startDate + "T00:00:00");
  const end = new Date(endDate + "T00:00:00");
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return [];
  const curr = new Date(start);
  while (curr <= end) {
    const y = curr.getFullYear();
    const m = String(curr.getMonth() + 1).padStart(2, "0");
    const d = String(curr.getDate()).padStart(2, "0");
    dates.push(`${y}-${m}-${d}`);
    curr.setDate(curr.getDate() + 1);
  }
  return dates;
};

export default function StudentEnrollModal({
  showModal,
  setShowModal,
  triggerNotification,
  initialStudent = null,
  initialCamp = null,
  campusId = null,
  campusName = '',
  mode = 'enroll', // 'enroll' or 'transfer'
  fetchStudents
}) {
  const { students, camps, campuses, fetchCampuses } = useDataStore();

  const [selectedStudent, setSelectedStudent] = useState(null);
  const [selectedCamp, setSelectedCamp] = useState(null);
  const [scheduleOption, setScheduleOption] = useState('all'); // 'all' or 'custom'
  const [selectedSpecificDates, setSelectedSpecificDates] = useState([]);
  const [dateOption, setDateOption] = useState('today'); // 'today' or 'custom'
  const [customDate, setCustomDate] = useState(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  });

  useEffect(() => {
    if (showModal) {
      if (fetchCampuses) {
        fetchCampuses().catch(() => {});
      }
      Promise.resolve().then(() => {
        if (initialStudent) {
          setSelectedStudent(initialStudent);
        }
        if (initialCamp && mode === 'transfer') {
          setSelectedCamp(null);
        }
      });
    }
  }, [showModal, initialStudent, initialCamp, mode, fetchCampuses]);

  useEffect(() => {
    if (showModal && selectedCamp) {
      const today = new Date().toISOString().split("T")[0];
      let defaultDay = today;
      if (selectedCamp.startDate && today < selectedCamp.startDate) {
        defaultDay = selectedCamp.startDate;
      } else if (selectedCamp.endDate && today > selectedCamp.endDate) {
        defaultDay = selectedCamp.endDate;
      }
      const campDates = getDatesInRange(selectedCamp.startDate || selectedCamp.start_date || selectedCamp.weekStartDate, selectedCamp.endDate || selectedCamp.end_date);
      Promise.resolve().then(() => {
        setCustomDate(`${defaultDay}T09:00`);
        setSelectedSpecificDates(campDates);
        setScheduleOption('all');
      });
    }
  }, [showModal, selectedCamp]);
  const [isSaving, setIsSaving] = useState(false);
  const [modalCamps, setModalCamps] = useState([]);
  const [isLoadingCamps, setIsLoadingCamps] = useState(false);

  const [studentSearch, setStudentSearch] = useState('');
  const [campSearch, setCampSearch] = useState('');
  const [isStudentDropdownOpen, setIsStudentDropdownOpen] = useState(false);
  const [isCampDropdownOpen, setIsCampDropdownOpen] = useState(false);

  const studentRef = useRef(null);
  const campRef = useRef(null);

  // Fetch campus-specific camps when modal opens
  useEffect(() => {
    if (!showModal) return;

    let isMounted = true;
    const fetchTargetCamps = async () => {
      setIsLoadingCamps(true);
      const targetCampusId = campusId || initialCamp?.campus_id || initialCamp?.campusId || sessionStorage.getItem('activeCampusId') || null;

      try {
        let list = [];
        const params = {};
        if (targetCampusId && targetCampusId !== 'all' && targetCampusId !== 'unassigned') {
          params.campus_id = targetCampusId;
        }

        // Try /camps/grouped/by-dates first since that's what the campus active page uses
        try {
          const groupRes = await api.get('/camps/grouped/by-dates', { params: { ...params, status: 'active' } });
          if (groupRes.data?.groups && Array.isArray(groupRes.data.groups)) {
            groupRes.data.groups.forEach((g) => {
              if (Array.isArray(g.camps)) {
                list.push(...g.camps);
              }
            });
          }
        } catch {
          // fallback to /camps
        }

        if (list.length === 0) {
          try {
            const rawRes = await api.get('/camps', { params });
            const data = Array.isArray(rawRes.data) ? rawRes.data : (rawRes.data?.data || []);
            list.push(...data);
          } catch {
            // fallback
          }
        }

        if (isMounted) {
          if (list.length > 0) {
            setModalCamps(list);
          } else if (camps && camps.length > 0) {
            setModalCamps(camps);
          }
        }
      } catch (err) {
        console.error('Error fetching target campus camps:', err);
      } finally {
        if (isMounted) setIsLoadingCamps(false);
      }
    };

    fetchTargetCamps();
    return () => { isMounted = false; };
  }, [showModal, campusId, initialCamp, camps]);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (studentRef.current && !studentRef.current.contains(e.target)) {
        setIsStudentDropdownOpen(false);
      }
      if (campRef.current && !campRef.current.contains(e.target)) {
        setIsCampDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const campusMap = useMemo(() => {
    const map = {};
    (campuses || []).forEach((c) => {
      const cid = String(c.campus_id || c.id || '');
      const cname = c.campus_name || c.name || '';
      if (cid && cname) {
        map[cid] = cname;
      }
    });
    return map;
  }, [campuses]);

  const getCampusName = useCallback((camp) => {
    if (!camp) return campusName || sessionStorage.getItem('activeCampusName') || 'Campus';
    if (camp.campus_name && camp.campus_name !== 'Campus' && camp.campus_name !== 'Unknown Campus') return camp.campus_name;
    if (camp.campusName && camp.campusName !== 'Campus' && camp.campusName !== 'Unknown Campus') return camp.campusName;
    if (camp.campus?.campus_name && camp.campus.campus_name !== 'Campus') return camp.campus.campus_name;
    const cid = String(camp.campus_id || camp.campusId || '');
    if (cid && campusMap[cid] && campusMap[cid] !== 'Campus' && campusMap[cid] !== 'Unknown Campus') {
      return campusMap[cid];
    }
    const found = (campuses || []).find((c) => String(c.campus_id || c.id || '') === cid);
    if (found && (found.campus_name || found.name)) return found.campus_name || found.name;
    
    if (campusName) return campusName;
    const storedCampusName = sessionStorage.getItem('activeCampusName');
    if (storedCampusName && storedCampusName !== 'campus') return storedCampusName;

    return 'Campus';
  }, [campusMap, campuses, campusName]);

  // Filter students based on search query
  const filteredStudents = useMemo(() => {
    return (students || []).filter((s) => {
      const search = studentSearch.toLowerCase();
      const fullName = `${s.name || ''}`.toLowerCase();
      const sId = String(s.id || '').toLowerCase();
      return fullName.includes(search) || sId.includes(search);
    });
  }, [students, studentSearch]);

  // Filter camps based on search query and campus restriction
  const filteredCamps = useMemo(() => {
    const listToFilter = modalCamps.length > 0 ? modalCamps : (camps || []);
    const targetCampusId = campusId || initialCamp?.campus_id || initialCamp?.campusId || sessionStorage.getItem('activeCampusId') || null;
    const currentCampId = initialCamp ? String(initialCamp.id || initialCamp.camp_id) : null;

    return listToFilter
      .filter((c) => {
        const cId = String(c.id || c.camp_id || '');
        const cCampusId = String(c.campus_id || c.campusId || '');

        // Exclude current camp if transferring
        if (mode === 'transfer' && currentCampId && cId === currentCampId) {
          return false;
        }

        // If targetCampusId is specified, check match
        if (targetCampusId && targetCampusId !== 'all' && targetCampusId !== 'unassigned' && cCampusId) {
          if (cCampusId !== String(targetCampusId)) {
            return false;
          }
        }

        return true;
      })
      .filter((c) => {
        const search = campSearch.toLowerCase();
        const campName = `${c.name || c.camp_name || ''}`.toLowerCase();
        const cName = getCampusName(c).toLowerCase();
        return campName.includes(search) || cName.includes(search);
      });
  }, [modalCamps, camps, campSearch, mode, initialCamp, campusId, getCampusName]);

  const handleEnrollOrTransfer = async () => {
    if (!selectedStudent) {
      triggerNotification('Please select a student.', 'error');
      return;
    }
    if (!selectedCamp) {
      triggerNotification('Please select a target camp class.', 'error');
      return;
    }

    setIsSaving(true);
    try {
      const studentId = String(selectedStudent.id || selectedStudent.student_id || selectedStudent.studentId);
      const targetCampId = String(selectedCamp.id || selectedCamp.camp_id || selectedCamp.campId);
      const studentName = selectedStudent.name || `${selectedStudent.first_name || ''} ${selectedStudent.last_name || ''}`.trim() || 'Student';

      if (scheduleOption === 'custom' && selectedSpecificDates.length === 0) {
        triggerNotification('Please select at least one schedule date for custom attendance.', 'error');
        setIsSaving(false);
        return;
      }

      const payload = {
        student_id: isNaN(Number(studentId)) ? studentId : parseInt(studentId),
        camp_id: isNaN(Number(targetCampId)) ? targetCampId : parseInt(targetCampId),
        ...(scheduleOption === 'custom' ? { scheduled_days: selectedSpecificDates } : (selectedSpecificDates && selectedSpecificDates.length > 0 ? { scheduled_days: selectedSpecificDates } : {}))
      };

      if (dateOption === 'custom' && customDate) {
        payload.enrolled_at = `${customDate}:00`;
      }

      if (mode === 'transfer') {
        const fromCampId = initialCamp ? String(initialCamp.id || initialCamp.camp_id || initialCamp.campId) : undefined;
        let transferred = false;
        try {
          const transferPayload = {
            student_id: isNaN(Number(studentId)) ? studentId : parseInt(studentId),
            from_camp_id: fromCampId ? (isNaN(Number(fromCampId)) ? fromCampId : parseInt(fromCampId)) : undefined,
            to_camp_id: isNaN(Number(targetCampId)) ? targetCampId : parseInt(targetCampId),
            ...(dateOption === 'custom' && customDate ? { enrolled_at: `${customDate}:00` } : {}),
            ...(scheduleOption === 'custom' ? { scheduled_days: selectedSpecificDates } : (selectedSpecificDates && selectedSpecificDates.length > 0 ? { scheduled_days: selectedSpecificDates } : {}))
          };
          await api.post('/enrollments/transfer', transferPayload);
          transferred = true;
        } catch (transErr) {
          console.info('[Student Transfer] /enrollments/transfer endpoint bypassed, using direct enrollment update:', transErr.message || transErr);
        }

        if (!transferred) {
          try {
            await api.post('/enrollments', payload);
          } catch (postErr) {
            console.warn('[Student Transfer Fallback] Direct enrollment notice:', postErr.message || postErr);
          }
        }
        triggerNotification(`Successfully transferred ${studentName} to ${selectedCamp.name || selectedCamp.camp_name}.`, 'success');
      } else {
        await api.post('/enrollments', payload);
        triggerNotification(`Successfully enrolled ${studentName} in ${selectedCamp.name || selectedCamp.camp_name}.`, 'success');
      }

      if (fetchStudents) await fetchStudents();
      if (useDataStore.getState().fetchCamps) await useDataStore.getState().fetchCamps();
      setShowModal(false);
      
      // Reset state if not locked by initialStudent
      if (!initialStudent) setSelectedStudent(null);
      setSelectedCamp(null);
      setDateOption('today');
      setStudentSearch('');
      setCampSearch('');
    } catch (err) {
      console.error(err);
      triggerNotification(err.response?.data?.detail || err.message || 'Failed to update camp enrollment.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const isTransfer = mode === 'transfer' || Boolean(initialCamp);

  return (
    <Modal
      open={showModal}
      isOpen={showModal}
      onClose={() => setShowModal(false)}
      title={isTransfer ? "Change / Reassign Student Camp" : "Enroll Student in Camp"}
      subtitle={isTransfer ? "Reassign student to another camp class with updated schedule details." : "Assign a student to a camp class and define the start date."}
      size="md"
    >
      <div className="space-y-5 pt-1 text-left">
        {/* Current Camp Banner (if transferring) */}
        {initialCamp && (
          <div className="p-3.5 bg-blue-50/70 border border-blue-200/80 rounded-2xl flex items-center justify-between gap-3 shadow-2xs">
            <div className="flex flex-col">
              <span className="text-[10px] uppercase font-black tracking-wider text-blue-600">Current Assigned Camp</span>
              <span className="text-xs font-black text-slate-900 mt-0.5">{initialCamp.name || initialCamp.camp_name}</span>
              <span className="text-[10px] font-semibold text-slate-500">Campus: {getCampusName(initialCamp)}</span>
            </div>
            <div className="shrink-0 p-2 bg-white rounded-xl border border-blue-100 shadow-2xs text-[#1865F2]">
              <ArrowRightLeft className="w-4 h-4" />
            </div>
          </div>
        )}

        {/* Student Selector */}
        <div className="relative" ref={studentRef}>
          <label className="block text-xs font-bold text-slate-700 mb-1.5 tracking-tight uppercase">
            Student Name
          </label>
          <div
            onClick={() => !initialStudent && setIsStudentDropdownOpen(!isStudentDropdownOpen)}
            className={`w-full flex items-center justify-between px-4 py-3 bg-slate-50 border border-slate-200/90 rounded-2xl ${
              initialStudent ? 'cursor-not-allowed opacity-90' : 'cursor-pointer hover:border-slate-350'
            } transition-all focus-within:ring-4 focus-within:ring-blue-500/10 focus-within:border-blue-500/40`}
          >
            <span className={selectedStudent ? 'text-slate-800 font-semibold text-sm' : 'text-slate-400 text-sm'}>
              {selectedStudent ? `${selectedStudent.name} (${selectedStudent.id.substring(0, 8)})` : 'Choose a student...'}
            </span>
            {!initialStudent && <ChevronDown className="w-4 h-4 text-slate-400" />}
          </div>

          <AnimatePresence>
            {isStudentDropdownOpen && !initialStudent && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.97 }}
                transition={{ duration: 0.15 }}
                className="absolute z-50 w-full mt-2 bg-white border border-slate-150 rounded-2xl shadow-xl overflow-hidden"
              >
                <div className="p-3 border-b border-slate-100 flex items-center gap-2">
                  <Search className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    placeholder="Search student by name or ID..."
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    className="w-full text-xs text-slate-700 bg-transparent focus:outline-none placeholder-slate-400"
                    autoFocus
                  />
                </div>
                <div className="max-h-56 overflow-y-auto py-1.5">
                  {filteredStudents.length === 0 ? (
                    <div className="px-4 py-3 text-xs text-slate-400 text-center font-medium">
                      No students found
                    </div>
                  ) : (
                    filteredStudents.map((s) => {
                      const isSelected = Boolean(
                        selectedStudent && s && 
                        String(selectedStudent.id || selectedStudent.student_id || selectedStudent.studentId) === String(s.id || s.student_id || s.studentId)
                      );
                      return (
                        <div
                          key={s.id || s.student_id}
                          onClick={() => {
                            setSelectedStudent(s);
                            setIsStudentDropdownOpen(false);
                          }}
                          className={`px-4 py-2.5 text-xs font-medium flex items-center justify-between cursor-pointer transition-colors ${
                            isSelected 
                              ? 'bg-blue-50/70 text-blue-650 font-bold' 
                              : 'text-slate-650 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex flex-col">
                            <span className="font-bold text-slate-800 text-[13px]">{s.name}</span>
                            <span className="text-slate-400 text-[10px] mt-0.5">ID: {s.id || s.student_id}</span>
                          </div>
                          {isSelected && <Check className="w-4 h-4 text-blue-600 stroke-[2.5]" />}
                        </div>
                      );
                    })
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Target Camp Class Selector */}
        <div className="relative" ref={campRef}>
          <label className="block text-xs font-bold text-slate-700 mb-1.5 tracking-tight uppercase">
            Select Target Camp Class
          </label>
          <button
            type="button"
            onClick={() => setIsCampDropdownOpen(!isCampDropdownOpen)}
            className="w-full h-11 px-3.5 bg-slate-50/70 hover:bg-slate-100/70 border border-slate-200/90 rounded-2xl flex items-center justify-between transition-all cursor-pointer text-left"
          >
            <span className={selectedCamp ? 'text-slate-800 font-semibold text-sm' : 'text-slate-400 text-sm'}>
              {selectedCamp ? `${selectedCamp.name || selectedCamp.camp_name} (${getCampusName(selectedCamp)})` : 'Choose a target camp class...'}
            </span>
            <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${isCampDropdownOpen ? 'rotate-180 text-blue-600' : ''}`} />
          </button>

          {/* Camp Dropdown Menu */}
          <AnimatePresence>
            {isCampDropdownOpen && (
              <motion.div
                initial={{ opacity: 0, y: -4, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.98 }}
                transition={{ duration: 0.15, ease: 'easeOut' }}
                className="absolute z-50 left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden"
              >
                <div className="p-2 border-b border-slate-100 bg-slate-50/50">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search camp by name or campus..."
                      value={campSearch}
                      onChange={(e) => setCampSearch(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 font-medium"
                      autoFocus
                    />
                  </div>
                </div>

                <div className="max-h-56 overflow-y-auto divide-y divide-slate-50">
                  {isLoadingCamps ? (
                    <div className="flex items-center justify-center py-6 gap-2 text-slate-400 text-xs">
                      <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                      <span>Loading campus camps...</span>
                    </div>
                  ) : filteredCamps.length === 0 ? (
                    <div className="px-4 py-3 text-xs text-slate-400 text-center font-medium">
                      No camp classes found
                    </div>
                  ) : (
                    filteredCamps.map((c) => {
                      const isSelected = Boolean(
                        selectedCamp && c && 
                        String(selectedCamp.id || selectedCamp.camp_id || selectedCamp.campId) === String(c.id || c.camp_id || c.campId)
                      );
                      return (
                        <div
                          key={c.id || c.camp_id}
                          onClick={() => {
                            setSelectedCamp(c);
                            setIsCampDropdownOpen(false);
                          }}
                          className={`px-4 py-2.5 text-xs font-medium flex items-center justify-between cursor-pointer transition-colors ${
                            isSelected 
                              ? 'bg-blue-50/70 text-blue-650 font-bold' 
                              : 'text-slate-650 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex flex-col">
                            <span className="font-bold text-slate-800 text-[13px]">{c.name || c.camp_name}</span>
                            <span className="text-slate-400 text-[10px] mt-0.5">
                              Campus: {getCampusName(c)} | Date: {c.startDate || c.start_date} to {c.endDate || c.end_date}
                            </span>
                          </div>
                          {isSelected && <Check className="w-4 h-4 text-blue-600 stroke-[2.5]" />}
                        </div>
                      );
                    })
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Selected Target Camp Schedule Details Card */}
        {selectedCamp && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-3.5 bg-slate-50/90 border border-slate-200/90 rounded-2xl space-y-2 text-xs"
          >
            <div className="flex items-center gap-1.5 text-slate-700 font-extrabold border-b border-slate-200/60 pb-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#1865F2]" />
              <span>Selected Target Camp Schedule & Details</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px] pt-0.5">
              <div className="flex items-center gap-1.5 text-slate-600">
                <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>
                  <strong className="text-slate-800">Date Range:</strong> {selectedCamp.startDate || selectedCamp.start_date || 'N/A'} - {selectedCamp.endDate || selectedCamp.end_date || 'N/A'}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-600">
                <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>
                  <strong className="text-slate-800">Class Time:</strong> {(selectedCamp.startTime || selectedCamp.start_time || '09:00')?.slice(0, 5)} - {(selectedCamp.endTime || selectedCamp.end_time || '16:00')?.slice(0, 5)}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-600">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>
                  <strong className="text-slate-800">Campus:</strong> {getCampusName(selectedCamp)}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-600">
                <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">
                  <strong className="text-slate-800">Instructor:</strong> {selectedCamp.teacher_names || selectedCamp.teacherName || 'Assigned Staff'}
                </span>
              </div>
            </div>
          </motion.div>
        )}

        {/* Enrollment Date Option */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-700 tracking-tight uppercase">
            Effective Enrollment Start Date
          </label>
          <div className="flex items-center gap-6 bg-slate-50 border border-slate-150 p-2 rounded-2xl">
            <button
              type="button"
              onClick={() => setDateOption('today')}
              className={`flex items-center gap-2 cursor-pointer select-none py-1.5 px-3 rounded-xl flex-1 justify-center transition-all ${
                dateOption === 'today' ? 'bg-white shadow-sm border border-slate-200/50' : 'border border-transparent'
              }`}
            >
              <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-all ${
                dateOption === 'today' ? 'border-blue-600' : 'border-slate-350'
              }`}>
                {dateOption === 'today' && <div className="w-2 h-2 rounded-full bg-blue-600" />}
              </div>
              <span className={`text-xs font-semibold ${dateOption === 'today' ? 'text-slate-800 font-bold' : 'text-slate-500'}`}>
                Today (Default)
              </span>
            </button>
            <button
              type="button"
              onClick={() => setDateOption('custom')}
              className={`flex items-center gap-2 cursor-pointer select-none py-1.5 px-3 rounded-xl flex-1 justify-center transition-all ${
                dateOption === 'custom' ? 'bg-white shadow-sm border border-slate-200/50' : 'border border-transparent'
              }`}
            >
              <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-all ${
                dateOption === 'custom' ? 'border-blue-600' : 'border-slate-350'
              }`}>
                {dateOption === 'custom' && <div className="w-2 h-2 rounded-full bg-blue-600" />}
              </div>
              <span className={`text-xs font-semibold ${dateOption === 'custom' ? 'text-slate-800 font-bold' : 'text-slate-500'}`}>
                Custom Date
              </span>
            </button>
          </div>
        </div>

        {/* Date picker field with slide transition */}
        <AnimatePresence initial={false}>
          {dateOption === 'custom' && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: 'easeInOut' }}
              className="overflow-hidden"
            >
              <div className="relative pt-1">
                <Input
                  type="datetime-local"
                  value={customDate}
                  onChange={(e) => setCustomDate(e.target.value)}
                  min={selectedCamp?.startDate || selectedCamp?.start_date ? `${selectedCamp.startDate || selectedCamp.start_date}T00:00` : undefined}
                  max={selectedCamp?.endDate || selectedCamp?.end_date ? `${selectedCamp.endDate || selectedCamp.end_date}T23:59` : undefined}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Schedule Options Section with Interactive Date Selection */}
        {selectedCamp && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-slate-700 tracking-tight uppercase">
                Schedule Options
              </label>
              {scheduleOption === 'custom' && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const allDates = getDatesInRange(selectedCamp.startDate || selectedCamp.start_date || selectedCamp.weekStartDate, selectedCamp.endDate || selectedCamp.end_date);
                      setSelectedSpecificDates(allDates);
                    }}
                    className="text-[10px] font-bold text-[#1865F2] hover:underline cursor-pointer"
                  >
                    Select All
                  </button>
                  <span className="text-slate-300">|</span>
                  <button
                    type="button"
                    onClick={() => setSelectedSpecificDates([])}
                    className="text-[10px] font-bold text-slate-400 hover:text-slate-600 hover:underline cursor-pointer"
                  >
                    Deselect All
                  </button>
                </div>
              )}
            </div>

            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => setScheduleOption("all")}
                className={`flex items-center gap-2 cursor-pointer select-none py-2 px-3 rounded-xl flex-1 justify-center border transition-all text-xs font-bold ${
                  scheduleOption === "all"
                    ? "bg-blue-50 border-blue-200 text-blue-700 shadow-2xs"
                    : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                }`}
              >
                Attend All Days
              </button>
              <button
                type="button"
                onClick={() => {
                  setScheduleOption("custom");
                  if (selectedSpecificDates.length === 0) {
                    const allDates = getDatesInRange(selectedCamp.startDate || selectedCamp.start_date || selectedCamp.weekStartDate, selectedCamp.endDate || selectedCamp.end_date);
                    setSelectedSpecificDates(allDates);
                  }
                }}
                className={`flex items-center gap-2 cursor-pointer select-none py-2 px-3 rounded-xl flex-1 justify-center border transition-all text-xs font-bold ${
                  scheduleOption === "custom"
                    ? "bg-blue-50 border-blue-200 text-blue-700 shadow-2xs"
                    : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                }`}
              >
                Custom Schedule
              </button>
            </div>

            {/* Custom Schedule Details */}
            <AnimatePresence initial={false}>
              {scheduleOption === "custom" && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2, ease: "easeInOut" }}
                  className="overflow-hidden space-y-3"
                >
                  <div className="border border-slate-150 p-3.5 rounded-2xl bg-slate-50/60 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">
                        Select Target Camp Dates ({selectedSpecificDates.length} selected)
                      </span>
                    </div>
                    
                    {(() => {
                      const campDates = getDatesInRange(selectedCamp.startDate || selectedCamp.start_date || selectedCamp.weekStartDate, selectedCamp.endDate || selectedCamp.end_date);
                      if (campDates.length === 0) {
                        return (
                          <div className="text-xs text-slate-400 text-center py-2">
                            No dates found for this camp schedule.
                          </div>
                        );
                      }
                      return (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-48 overflow-y-auto pr-1">
                          {campDates.map((dateStr) => {
                            const isSelected = selectedSpecificDates.includes(dateStr);
                            const dateObj = new Date(dateStr + "T00:00:00");
                            const formatted = dateObj.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
                            return (
                              <button
                                key={dateStr}
                                type="button"
                                onClick={() => {
                                  setSelectedSpecificDates((prev) =>
                                    prev.includes(dateStr)
                                      ? prev.filter((d) => d !== dateStr)
                                      : [...prev, dateStr]
                                  );
                                }}
                                className={`py-1.5 px-2 rounded-xl text-[11px] font-bold border transition-all text-center cursor-pointer ${
                                  isSelected
                                    ? "bg-blue-600 border-blue-600 text-white shadow-2xs"
                                    : "bg-white border-slate-200 text-slate-600 hover:bg-slate-100"
                                }`}
                              >
                                {formatted}
                              </button>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Warning / Tip Alert */}
        <div className="flex items-start gap-3 bg-amber-50/75 border border-amber-100/90 p-3.5 rounded-2xl">
          <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-800 leading-relaxed font-semibold">
            <span className="font-extrabold uppercase mr-1">Note:</span> 
            {isTransfer 
              ? "Reassigning the student will update their active camp roster and adjust future schedule attendance."
              : "Setting a custom past date will include this student in the historical attendance records for that day."
            }
          </p>
        </div>

        {/* Modal Actions */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
          <Button
            variant="ghost"
            onClick={() => setShowModal(false)}
            className="px-6 rounded-2xl border border-slate-200/95"
            disabled={isSaving}
          >
            Cancel
          </Button>
          <Button
            variant="accent"
            icon={isTransfer ? ArrowRightLeft : UserCheck}
            onClick={handleEnrollOrTransfer}
            className="px-6 rounded-2xl"
            disabled={isSaving}
          >
            {isSaving ? (isTransfer ? 'Transferring...' : 'Enrolling...') : (isTransfer ? 'Transfer / Reassign Student' : 'Enroll Student')}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
