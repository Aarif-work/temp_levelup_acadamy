import { useState, useEffect } from 'react';
import { GraduationCap, Users, Mail, Phone, UserPlus, School, Calendar, Info } from 'lucide-react';
import { Modal } from "@components/ui/Modal";
import { Input } from "@components/ui/Input";
import { Button } from "@components/ui/Button";
import { useDataStore } from "@store/useDataStore";
import { useAuthStore } from "@store/auth/useAuthStore";
import { motion, AnimatePresence } from 'framer-motion';
import api from "@shared/services/api";

const MONTH_MAP = {
  jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
  jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12'
};

const parseDateStrToIso = (str, fallbackYear = new Date().getFullYear()) => {
  if (!str) return null;
  const s = String(str).trim();
  if (!s) return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
    return s.split(/[T ]/)[0];
  }
  if (/^\d{1,2}\/\d{1,2}\/\d{4}/.test(s)) {
    const [m, d, y] = s.split('/');
    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }
  const mMatch = s.match(/([a-zA-Z]{3,9})\s+(\d{1,2})(?:,?\s+(\d{4}))?/i);
  if (mMatch) {
    const monStr = mMatch[1].slice(0, 3).toLowerCase();
    const mon = MONTH_MAP[monStr];
    const day = String(mMatch[2]).padStart(2, '0');
    const yr = mMatch[3] || String(fallbackYear);
    if (mon) return `${yr}-${mon}-${day}`;
  }
  const d = new Date(s);
  if (!isNaN(d.getTime())) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  return null;
};

const extractDatesFromCampObj = (camp) => {
  if (!camp) return { start: null, end: null };
  const rawStart = camp.startDate || camp.start_date || camp.weekStartDate || camp.week_start_date;
  const rawEnd = camp.endDate || camp.end_date;
  let start = parseDateStrToIso(rawStart);
  let end = parseDateStrToIso(rawEnd);

  if (!start || !end) {
    const name = camp.name || camp.camp_name || camp.title || '';
    const titleMatch = name.match(/\(([a-zA-Z]{3,9})\s+(\d{1,2})\s*[-–to]+\s*(?:([a-zA-Z]{3,9})\s+)?(\d{1,2})(?:,?\s*(\d{4}))?\)/i) ||
      name.match(/([a-zA-Z]{3,9})\s+(\d{1,2})\s*[-–to]+\s*(?:([a-zA-Z]{3,9})\s+)?(\d{1,2})(?:,?\s*(\d{4}))?/i);
    if (titleMatch) {
      const startMonStr = titleMatch[1].slice(0, 3).toLowerCase();
      const startMon = MONTH_MAP[startMonStr];
      const startDay = String(titleMatch[2]).padStart(2, '0');
      const endMonStr = (titleMatch[3] || titleMatch[1]).slice(0, 3).toLowerCase();
      const endMon = MONTH_MAP[endMonStr] || startMon;
      const endDay = String(titleMatch[4]).padStart(2, '0');
      const yr = titleMatch[5] || String(new Date().getFullYear());
      if (startMon && !start) start = `${yr}-${startMon}-${startDay}`;
      if (endMon && !end) end = `${yr}-${endMon}-${endDay}`;
    }
  }
  return { start, end };
};

const getDatesInRange = (startDateStr, endDateStr, campFallback = null) => {
  let cleanStart = parseDateStrToIso(startDateStr);
  let cleanEnd = parseDateStrToIso(endDateStr);

  if ((!cleanStart || !cleanEnd) && campFallback) {
    const extracted = extractDatesFromCampObj(campFallback);
    if (!cleanStart) cleanStart = extracted.start;
    if (!cleanEnd) cleanEnd = extracted.end;
  }

  if (!cleanStart && cleanEnd) cleanStart = cleanEnd;
  if (cleanStart && !cleanEnd) cleanEnd = cleanStart;
  if (!cleanStart || !cleanEnd) return [];

  const start = new Date(cleanStart + "T00:00:00");
  const end = new Date(cleanEnd + "T00:00:00");
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return [];
  const dates = [];
  const curr = new Date(start);
  let limit = 0;
  while (curr <= end && limit < 31) {
    const year = curr.getFullYear();
    const month = String(curr.getMonth() + 1).padStart(2, '0');
    const day = String(curr.getDate()).padStart(2, '0');
    dates.push(`${year}-${month}-${day}`);
    curr.setDate(curr.getDate() + 1);
    limit++;
  }
  return dates;
};

export default function AssignStudentModal({
  open,
  onClose,
  selectedCampId,
  sharingActivity,
  campusId,
}) {
  const { parents, campuses, addParent, fetchParents, fetchStudents } = useDataStore();
  const { user: currentUser } = useAuthStore();

  const [isSavingStudent, setIsSavingStudent] = useState(false);
  const [studentModalError, setStudentModalError] = useState(null);

  const [formStudentFirstName, setFormStudentFirstName] = useState('');
  const [formStudentLastName, setFormStudentLastName] = useState('');
  const [formStudentAge, setFormStudentAge] = useState('');
  const [formParentFirstName, setFormParentFirstName] = useState('');
  const [formParentLastName, setFormParentLastName] = useState('');
  const [formParentEmail, setFormParentEmail] = useState('');
  const [formParentPhone, setFormParentPhone] = useState('');
  const [formParentFirstName2, setFormParentFirstName2] = useState('');
  const [formParentLastName2, setFormParentLastName2] = useState('');
  const [formParentEmail2, setFormParentEmail2] = useState('');
  const [formParentPhone2, setFormParentPhone2] = useState('');
  const [formParentWorkEmail, setFormParentWorkEmail] = useState('');
  const [formParentWorkEmail2, setFormParentWorkEmail2] = useState('');

  const [autoFillCount, setAutoFillCount] = useState(1);
  const [activeCampDetails, setActiveCampDetails] = useState(null);
  const [assignDateOption, setAssignDateOption] = useState('today');
  const [assignCustomDate, setAssignCustomDate] = useState(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  });
  const [scheduleOption, setScheduleOption] = useState('all'); // 'all' | 'custom'
  const [selectedSpecificDates, setSelectedSpecificDates] = useState([]);

  useEffect(() => {
    if (open && selectedCampId) {
      api.get(`/camps/${selectedCampId}`)
        .then((res) => {
          setActiveCampDetails({
            id: String(res.data.camp_id || res.data.id),
            name: res.data.camp_name || res.data.name || '',
            startDate: res.data.start_date || res.data.startDate || '',
            endDate: res.data.end_date || res.data.endDate || '',
            weekStartDate: res.data.week_start_date || res.data.weekStartDate || '',
          });
        })
        .catch((err) => {
          console.error("Failed to fetch active camp details:", err);
        });
    } else {
      Promise.resolve().then(() => setActiveCampDetails(null));
    }
  }, [open, selectedCampId]);

  const handleAutoFill = () => {
    setFormStudentFirstName('Student');
    setFormStudentLastName(String(autoFillCount));
    setFormStudentAge(String(Math.floor(Math.random() * 10) + 5));
    
    setFormParentFirstName('Parent');
    setFormParentLastName(String(autoFillCount));
    setFormParentEmail(`parent${autoFillCount}@example.com`);
    setFormParentPhone(`+1 (555) 000-${String(autoFillCount).padStart(4, '0')}`);
    
    setFormParentFirstName2('Secondary');
    setFormParentLastName2(String(autoFillCount));
    setFormParentEmail2(`secondary${autoFillCount}@example.com`);
    setFormParentPhone2(`+1 (555) 111-${String(autoFillCount).padStart(4, '0')}`);
    setFormParentWorkEmail(`parent.work${autoFillCount}@example.com`);
    setFormParentWorkEmail2(`secondary.work${autoFillCount}@example.com`);

    setAutoFillCount(prev => prev + 1);
  };

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (open) {
      setFormStudentFirstName('');
      setFormStudentLastName('');
      setFormStudentAge('');
      setFormParentFirstName('');
      setFormParentLastName('');
      setFormParentEmail('');
      setFormParentPhone('');
      setFormParentFirstName2('');
      setFormParentLastName2('');
      setFormParentEmail2('');
      setFormParentPhone2('');
      setFormParentWorkEmail('');
      setFormParentWorkEmail2('');
      setStudentModalError(null);
      setIsSavingStudent(false);
      setScheduleOption('custom');
      setSelectedSpecificDates([]);
      setAssignDateOption('today');
    }
  }, [open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSavingStudent) return;
    setIsSavingStudent(true);
    setStudentModalError(null);
    const isSuperAdmin = currentUser?.role === 'super_admin';
    const targetClassId = String(selectedCampId || sharingActivity?.campId || '');
    if (!isSuperAdmin && (!targetClassId || targetClassId === '' || targetClassId === 'null' || targetClassId === 'undefined')) {
      setStudentModalError('You must assign at least one camp to the student.');
      setIsSavingStudent(false);
      return;
    }
    if (scheduleOption === 'custom' && selectedSpecificDates.length === 0) {
      setStudentModalError('Please pick at least one schedule date.');
      setIsSavingStudent(false);
      return;
    }
    try {
      const studentName = `${formStudentFirstName} ${formStudentLastName}`.trim();
      const parentName = `${formParentFirstName} ${formParentLastName}`.trim();

      let finalParentId = null;
      const trimmedEmail = (formParentEmail || '').trim();
      const existingParent = trimmedEmail ? parents.find(
        (p) => p.email && p.email.toLowerCase() === trimmedEmail.toLowerCase()
      ) : null;
      if (existingParent) {
        finalParentId = existingParent.id;
      } else {
        try {
          const parentResult = await addParent({
            name: parentName,
            email: trimmedEmail || null,
            phone: formParentPhone,
            parentFirstName2: formParentFirstName2,
            parentLastName2: formParentLastName2,
            parentEmail2: formParentEmail2,
            parentPhone2: formParentPhone2,
            parentWorkEmail: formParentWorkEmail,
            parentWorkEmail2: formParentWorkEmail2,
          });
          finalParentId = parentResult.parent_id;
        } catch (err) {
          if (
            trimmedEmail && (
            err.response?.status === 400 ||
            err.response?.data?.detail?.includes('registered')
            )
          ) {
            await fetchParents();
            const refetchedParents = useDataStore.getState().parents;
            const matched = refetchedParents.find(
              (p) => p.email && p.email.toLowerCase() === trimmedEmail.toLowerCase()
            );
            if (matched) {
              finalParentId = matched.id;
            } else {
              setStudentModalError(
                err.response?.data?.detail || 'Parent email already registered.'
              );
              setIsSavingStudent(false);
              return;
            }
          } else {
            setStudentModalError(
              'Failed to add parent: ' + (err.response?.data?.detail || err.message)
            );
            setIsSavingStudent(false);
            return;
          }
        }
      }

      const placeholderPhoto = `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(studentName)}`;
      const enrollmentDate = new Date().toISOString().split('T')[0];

      const enrollPayload = {
        student_id: null, // will be handled by store/API
        camp_id: isNaN(Number(targetClassId)) ? targetClassId : parseInt(targetClassId),
        scheduled_days: scheduleOption === 'custom' ? selectedSpecificDates : null,
      };
      if (assignDateOption === 'today') {
        enrollPayload.enrolled_at = new Date().toISOString();
      } else if (assignDateOption === 'custom' && assignCustomDate) {
        enrollPayload.enrolled_at = `${assignCustomDate}:00`;
      }

      const studentData = {
        name: studentName,
        photo: placeholderPhoto,
        campId: targetClassId,
        campIds: [targetClassId],
        parentId: finalParentId,
        enrollmentDate: enrollmentDate,
        campusId: campusId || null,
        age: formStudentAge ? parseInt(formStudentAge) : null,
        enrollPayload, // pass down the enroll payload details
      };

      // Since the store addStudent automatically makes a POST /enrollments request,
      // let's custom-enroll this student if we have specific payload requirements!
      // To ensure custom dates and scheduled days are saved properly, we can intercept and handle it.
      const names = (studentData.name || '').trim().split(/\s+/);
      const first_name = names.length > 1 ? names.slice(0, -1).join(' ') : names[0] || '';
      const last_name = names.length > 1 ? names[names.length - 1] : '';

      const sPayload = {
        first_name: first_name,
        last_name: last_name,
        age: studentData.age !== undefined ? parseInt(studentData.age) : 0,
        parent_id: isNaN(Number(studentData.parentId)) ? studentData.parentId : parseInt(studentData.parentId),
        campus_id: studentData.campusId || null,
      };

      const sResponse = await api.post('/students', sPayload);
      const student_id = sResponse.data.student_id;

      // Now create custom enrollment
      const parsedStudentId = isNaN(Number(student_id)) ? student_id : parseInt(student_id);
      const parsedCampId = isNaN(Number(targetClassId)) ? targetClassId : parseInt(targetClassId);
      
      const payload = {
        student_id: parsedStudentId,
        camp_id: parsedCampId,
        scheduled_days: scheduleOption === 'custom' 
          ? selectedSpecificDates 
          : getDatesInRange(activeCampDetails?.startDate || activeCampDetails?.weekStartDate, activeCampDetails?.endDate, activeCampDetails),
      };
      if (assignDateOption === 'today') {
        payload.enrolled_at = new Date().toISOString();
      } else if (assignDateOption === 'custom' && assignCustomDate) {
        payload.enrolled_at = `${assignCustomDate}:00`;
      }

      await api.post('/enrollments', payload);

      await fetchStudents();
      await fetchParents();
      onClose();
    } catch (err) {
      console.error(err);
      setStudentModalError(
        err.response?.data?.detail ||
          err.response?.data?.message ||
          err.message ||
          'Failed to create student'
      );
    } finally {
      setIsSavingStudent(false);
    }
  };

  const isFormValid =
    formStudentFirstName.trim() !== '' &&
    formStudentLastName.trim() !== '' &&
    formParentFirstName.trim() !== '' &&
    formParentLastName.trim() !== '' &&
    (scheduleOption !== 'custom' || selectedSpecificDates.length > 0);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Enroll New Student"
      subtitle="Fill in student and parent details to complete enrollment"
      icon={UserPlus}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {studentModalError && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl font-medium flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
            <span>{studentModalError}</span>
          </div>
        )}

        {/* Section 1: Student Info */}
        <div className="relative">
          <div className="flex items-center gap-2.5 mb-3.5">
            <div className="w-7 h-7 rounded-lg bg-[#1865F2]/10 flex items-center justify-center">
              <GraduationCap className="w-3.5 h-3.5 text-[#1865F2]" />
            </div>
            <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
              Student Information
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <Input
              label="First Name"
              name="studentFirstName"
              placeholder="e.g. Emma"
              value={formStudentFirstName}
              onChange={(e) => setFormStudentFirstName(e.target.value)}
              required
            />
            <Input
              label="Last Name"
              name="studentLastName"
              placeholder="e.g. Johnson"
              value={formStudentLastName}
              onChange={(e) => setFormStudentLastName(e.target.value)}
              required
            />
            <Input
              label="Age (Optional)"
              name="studentAge"
              type="number"
              placeholder="e.g. 8"
              value={formStudentAge}
              onChange={(e) => setFormStudentAge(e.target.value)}
            />
          </div>
        </div>

        {/* Section 1.5: Campus (Auto-detected) */}
        {campusId && (() => {
          const campObj = campuses.find(c => String(c.campus_id || c.id) === String(campusId));
          return (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-650">
                  <School className="w-3.5 h-3.5" />
                </div>
                <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                  Campus Assignment
                </span>
              </div>
              <div className="w-full bg-slate-100/70 border border-slate-200 rounded-xl px-4 py-3 text-sm text-gray-500 font-semibold shadow-3xs flex items-center justify-between">
                <span>{campObj ? (campObj.campus_name || campObj.name) : 'Current Campus'}</span>
                <span className="text-[10px] bg-slate-250 text-slate-600 px-2 py-0.5 rounded-md font-bold uppercase">Auto-detected</span>
              </div>
            </div>
          );
        })()}

        {/* Section 2: Parent Details */}
        <div className="space-y-3.5 p-4 sm:p-5 bg-gradient-to-br from-slate-50 via-blue-50/20 to-slate-50 rounded-2xl border border-slate-200/60 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="flex items-center gap-2.5 mb-1">
            <div className="w-7 h-7 rounded-lg bg-violet-500/10 flex items-center justify-center">
              <Users className="w-3.5 h-3.5 text-violet-600" />
            </div>
            <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
              Primary Parent / Guardian Details
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Input
              label="First Name"
              name="parentFirstName"
              placeholder="e.g. Michael"
              value={formParentFirstName}
              onChange={(e) => setFormParentFirstName(e.target.value)}
              required
            />
            <Input
              label="Last Name"
              name="parentLastName"
              placeholder="e.g. Johnson"
              value={formParentLastName}
              onChange={(e) => setFormParentLastName(e.target.value)}
              required
            />
          </div>
          <Input
            label="Email Address (Optional)"
            name="parentEmail"
            type="email"
            placeholder="parent@domain.com"
            value={formParentEmail}
            onChange={(e) => setFormParentEmail(e.target.value)}
            icon={Mail}
          />
          <Input
            label="Contact Phone (Optional)"
            name="parentPhone"
            type="tel"
            placeholder="+1 (555) 000-0000"
            value={formParentPhone}
            onChange={(e) => setFormParentPhone(e.target.value)}
            icon={Phone}
          />
          <Input
            label="Work Email Address (Optional)"
            name="parentWorkEmail"
            type="email"
            placeholder="parent.work@domain.com"
            value={formParentWorkEmail}
            onChange={(e) => setFormParentWorkEmail(e.target.value)}
            icon={Mail}
          />

          <hr className="border-gray-150 my-2" />

          <div className="flex items-center gap-2.5 mb-1">
            <div className="w-7 h-7 rounded-lg bg-gray-500/10 flex items-center justify-center">
              <Users className="w-3.5 h-3.5 text-gray-500" />
            </div>
            <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
              Secondary Contact Details (Optional)
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Input
              label="First Name (Optional)"
              name="parentFirstName2"
              placeholder="First name"
              value={formParentFirstName2}
              onChange={(e) => setFormParentFirstName2(e.target.value)}
            />
            <Input
              label="Last Name (Optional)"
              name="parentLastName2"
              placeholder="Last name"
              value={formParentLastName2}
              onChange={(e) => setFormParentLastName2(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Input
              label="Email Address (Optional)"
              name="parentEmail2"
              type="email"
              placeholder="secondary@domain.com"
              value={formParentEmail2}
              onChange={(e) => setFormParentEmail2(e.target.value)}
              icon={Mail}
            />
            <Input
              label="Contact Phone (Optional)"
              name="parentPhone2"
              type="tel"
              placeholder="+1 (555) 000-0000"
              value={formParentPhone2}
              onChange={(e) => setFormParentPhone2(e.target.value)}
              icon={Phone}
            />
            <Input
              label="Secondary Work Email Address (Optional)"
              name="parentWorkEmail2"
              type="email"
              placeholder="secondary.work@domain.com"
              value={formParentWorkEmail2}
              onChange={(e) => setFormParentWorkEmail2(e.target.value)}
              icon={Mail}
            />
          </div>
        </div>

        {/* Section 1.6: Schedule Details */}
        <div className="space-y-4 p-4 sm:p-5 bg-gradient-to-br from-slate-50 via-blue-50/10 to-slate-50 rounded-2xl border border-slate-200/60 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-650">
              <Calendar className="w-3.5 h-3.5" />
            </div>
            <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
              Schedule Assignment
            </span>
          </div>

          {activeCampDetails && (
            <div className="space-y-4">
              <div className="flex flex-col gap-2">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Enrollment Date Option</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setAssignDateOption('today')}
                    className={`flex-1 py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                      assignDateOption === 'today'
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() => setAssignDateOption('custom')}
                    className={`flex-1 py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                      assignDateOption === 'custom'
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Custom Date
                  </button>
                </div>
              </div>

              {assignDateOption === 'custom' && (
                <div className="space-y-1">
                  <Input
                    type="datetime-local"
                    label="Select custom enrollment date & time"
                    value={assignCustomDate}
                    onChange={(e) => setAssignCustomDate(e.target.value)}
                  />
                </div>
              )}

              <div className="flex flex-col gap-2">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Schedule Mode</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setScheduleOption('all')}
                    className={`flex-1 py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                      scheduleOption === 'all'
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Attend All Days
                  </button>
                  <button
                    type="button"
                    onClick={() => setScheduleOption('custom')}
                    className={`flex-1 py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                      scheduleOption === 'custom'
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Custom Schedule
                  </button>
                </div>
              </div>

              <AnimatePresence initial={false}>
                {scheduleOption === 'custom' && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2, ease: "easeInOut" }}
                    className="overflow-hidden space-y-4"
                  >
                    <div className="border border-slate-150 p-4 rounded-2xl bg-white space-y-4">
                      <div className="space-y-3">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Select Camp Dates</span>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {getDatesInRange(activeCampDetails?.startDate || activeCampDetails?.weekStartDate, activeCampDetails?.endDate, activeCampDetails).map((dateStr) => {
                            const isSelected = selectedSpecificDates.includes(dateStr);
                            const dateObj = new Date(dateStr + "T00:00:00");
                            const formatted = dateObj.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
                            return (
                              <button
                                key={dateStr}
                                type="button"
                                onClick={() => {
                                  setSelectedSpecificDates(prev =>
                                    prev.includes(dateStr)
                                      ? prev.filter(d => d !== dateStr)
                                      : [...prev, dateStr]
                                  );
                                }}
                                className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition-all text-center ${
                                  isSelected
                                    ? "bg-blue-600 border-blue-600 text-white shadow-sm"
                                    : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                                }`}
                              >
                                {formatted}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="flex items-start gap-3 bg-amber-50/75 border border-amber-100/90 p-4 rounded-2xl">
                <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-800 leading-relaxed font-semibold">
                  You must select at least one schedule date before confirming the enrollment.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col-reverse sm:flex-row gap-3 pt-5 border-t border-slate-100 justify-end">
          {((import.meta.env.DEV || import.meta.env.MODE === 'testing') && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) && (
            <Button
              type="button"
              variant="ghost"
              className="mr-auto text-amber-600 hover:text-amber-700 hover:bg-amber-50 border border-amber-250 font-bold"
              onClick={handleAutoFill}
            >
              Auto Fill (Dev)
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            className="px-6 py-2.5 text-[12px] font-bold text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-xl"
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="accent"
            className="px-8 py-2.5"
            loading={isSavingStudent}
            disabled={!isFormValid}
          >
            Confirm Enrollment
          </Button>
        </div>
      </form>
    </Modal>
  );
}
