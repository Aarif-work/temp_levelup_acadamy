import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useSearchParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

const getDatesInRange = (startDateStr, endDateStr) => {
  if (!startDateStr || !endDateStr) return [];
  const cleanStart = startDateStr.split(/[T ]/)[0];
  const cleanEnd = endDateStr.split(/[T ]/)[0];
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
import {
  ArrowLeft,
  Mail,
  Phone,
  BookOpen,
  User,
  Edit2,
  AlertTriangle,
  ArrowRightLeft,
  Award,
  Calendar,
  Clock,
  Handshake
} from 'lucide-react';
import StudentAddModal from './components/StudentAddModal';
import StudentEnrollModal from './components/StudentEnrollModal';
import { Card } from '../../components/ui/Card';
import CampusBadge from '../../components/ui/CampusBadge';
import { useAuthStore } from '../../store/useAuthStore';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { useDataStore } from '../../store/useDataStore';
import { formatDateRange } from '../../utils/date';
import api from '../../utils/api';
import ParentReportCardModal from '../../components/ui/ParentReportCardModal';

const getBeltColorBadgeStyle = (beltColor = '') => {
  const color = beltColor.toLowerCase();
  if (color.includes('white')) return 'bg-slate-100 text-slate-800 border-slate-300';
  if (color.includes('yellow')) return 'bg-yellow-100 text-yellow-800 border-yellow-300';
  if (color.includes('orange')) return 'bg-orange-100 text-orange-800 border-orange-300';
  if (color.includes('green')) return 'bg-emerald-100 text-emerald-800 border-emerald-300';
  if (color.includes('blue')) return 'bg-blue-100 text-blue-800 border-blue-300';
  if (color.includes('purple')) return 'bg-purple-100 text-purple-800 border-purple-300';
  if (color.includes('red')) return 'bg-rose-100 text-rose-800 border-rose-300';
  if (color.includes('brown')) return 'bg-amber-800 text-amber-50 border-amber-900';
  if (color.includes('black')) return 'bg-slate-900 text-white border-slate-700';
  return 'bg-indigo-100 text-indigo-800 border-indigo-200';
};

const mapCampToClass = (camp) => ({
  id: String(camp.camp_id || camp.camp_id),
  name: camp.camp_name || camp.camp_name || 'Camp',
  description: camp.camp_description || camp.class_description || '',
  startTime: camp.start_time || '09:00',
  endTime: camp.end_time || '17:00',
  startDate: camp.start_date || '',
  endDate: camp.end_date || '',
  weekStartDate: camp.week_start_date || '',
  campusId: camp.campus_id ? String(camp.campus_id) : '',
  color: '#1865F2'
});

export default function StudentProfile() {
  const { id, campusName, campusId } = useParams();
  const navigate = useNavigate();
  const { camps, students, updateStudent, fetchCamps } = useDataStore();
  const { user: currentUser } = useAuthStore();

  const [studentDetails, setStudentDetails] = useState(null);
  const [parentDetails, setParentDetails] = useState(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(true);
  const [campsOverview, setCampsOverview] = useState({ live: [], future: [], past: [] });
  const [beltEnrollments, setBeltEnrollments] = useState([]);
  const [isLoadingBelts, setIsLoadingBelts] = useState(true);
  const [partnerClasses, setPartnerClasses] = useState([]);
  const [isLoadingPartners, setIsLoadingPartners] = useState(true);
  const [showReportCardModal, setShowReportCardModal] = useState(false);

  const [searchParams, setSearchParams] = useSearchParams();
  const activeCampsTab = searchParams.get('status') || 'live';

  const setActiveCampsTab = (tab) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('status', tab);
      return next;
    }, { replace: true });
  };

  const loadProfileOverview = useCallback(async () => {
    if (!id) return;
    try {
      setIsLoadingDetails(true);
      setIsLoadingBelts(true);
      setIsLoadingPartners(true);

      const response = await api.get(`/students/${id}/profile-overview`);
      const resData = response.data || {};
      const sData = resData.student || {};

      const isCurrentStudent = (item) => !item?.student_id || String(item.student_id) === String(id);
      const rawCamps = resData.camps || { live: [], future: [], past: [] };
      const studentLiveCamps = (rawCamps.live || []).filter(isCurrentStudent);
      const studentFutureCamps = (rawCamps.future || []).filter(isCurrentStudent);
      const studentPastCamps = (rawCamps.past || []).filter(isCurrentStudent);

      setStudentDetails({
        id: sData.student_id || id,
        name: sData.name || `${sData.first_name || ''} ${sData.last_name || ''}`.trim(),
        age: sData.age,
        campusId: sData.campus_id ? String(sData.campus_id) : '',
        parentId: resData.parent?.parent_id || null,
        programType: sData.program_type || null,
        campIds: [
          ...studentLiveCamps.map((c) => String(c.camp_id)),
          ...studentFutureCamps.map((c) => String(c.camp_id)),
          ...studentPastCamps.map((c) => String(c.camp_id))
        ]
      });

      if (resData.parent && (resData.parent.parent_id || resData.parent.name || resData.parent.email || resData.parent.phone)) {
        setParentDetails({
          id: resData.parent.parent_id,
          name: resData.parent.name || resData.parent.parent_name,
          email: resData.parent.email || resData.parent.parent_email,
          phone: resData.parent.phone || resData.parent.parent_phone,
          parentFirstName2: resData.parent.parent_first_name_2,
          parentLastName2: resData.parent.parent_last_name_2,
          parentEmail2: resData.parent.parent_email_2 || resData.parent.secondary_email,
          parentPhone2: resData.parent.parent_phone_2 || resData.parent.secondary_phone
        });
      } else {
        setParentDetails(null);
      }

      setCampsOverview({
        live: studentLiveCamps.map(mapCampToClass),
        future: studentFutureCamps.map(mapCampToClass),
        past: studentPastCamps.map(mapCampToClass),
      });

      const currentStatusParam = new URLSearchParams(window.location.search).get('status');
      if (!currentStatusParam && studentLiveCamps.length === 0 && studentFutureCamps.length === 0 && studentPastCamps.length > 0) {
        setSearchParams((prev) => {
          const next = new URLSearchParams(prev);
          next.set('status', 'past');
          return next;
        }, { replace: true });
      }

      const rawBelts = Array.isArray(resData.belt_enrollments) ? resData.belt_enrollments : [];
      setBeltEnrollments(rawBelts.filter(isCurrentStudent));

      const rawPartners = Array.isArray(resData.partnership_classes) ? resData.partnership_classes : [];
      setPartnerClasses(rawPartners.filter(isCurrentStudent));
    } catch (error) {
      console.error("Failed to fetch student profile overview:", error);
      setBeltEnrollments([]);
      setPartnerClasses([]);
    } finally {
      setIsLoadingDetails(false);
      setIsLoadingBelts(false);
      setIsLoadingPartners(false);
    }
  }, [id, setSearchParams]);

  useEffect(() => {
    let active = true;
    const fetchProfile = async () => {
      if (active) {
        await loadProfileOverview();
      }
    };
    fetchProfile();
    return () => {
      active = false;
    };
  }, [loadProfileOverview]);

  const [isAssigning, setIsAssigning] = useState(false);
  const [assignClassIds, setAssignClassIds] = useState([]);
  const [assignCampsTab, setAssignCampsTab] = useState('active');
  const [isSaving, setIsSaving] = useState(false);
  const [conflictAlert, setConflictAlert] = useState({ show: false, message: '' });

  // Custom schedule assignment modal states
  const [showAssignDateModal, setShowAssignDateModal] = useState(false);
  const [assignDateOption, setAssignDateOption] = useState('today');
  const [assignCustomDate, setAssignCustomDate] = useState('');
  const [scheduleOption, setScheduleOption] = useState('all');
  const [selectedSpecificDates, setSelectedSpecificDates] = useState([]);

  // Profile Edit state
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [transferCamp, setTransferCamp] = useState(null);

  const student = studentDetails;

  const handleGoBack = () => {
    if (window.history.state && window.history.state.idx > 0) {
      navigate(-1);
    } else if (campusName && campusId) {
      navigate(`/${campusName}/${campusId}/students`);
    } else {
      navigate('/students');
    }
  };

  if (isLoadingDetails && !student) {
    return (
      <div className="space-y-6 animate-pulse">
        {/* Header Skeleton */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-slate-200/80 border border-slate-200/60 shrink-0" />
            <div className="h-7 w-56 sm:w-64 rounded-lg bg-slate-200/85" />
          </div>
          <div className="h-10 w-28 rounded-xl bg-slate-200/75" />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
          {/* Left Column Skeleton */}
          <div className="xl:col-span-1 space-y-6">
            {/* Student Identity Card Skeleton */}
            <Card className="p-6 border border-[#1865F2]/10 bg-white shadow-[0_8px_32px_rgba(24,101,242,0.06)] rounded-2xl">
              <div className="flex flex-col items-center py-2 space-y-3">
                <div className="h-6 w-40 rounded-lg bg-slate-200/85" />
                <div className="h-3.5 w-24 rounded-md bg-slate-200/65" />
                <div className="flex items-center justify-center gap-2 pt-1">
                  <div className="h-6 w-28 rounded-lg bg-blue-100/70" />
                  <div className="h-6 w-16 rounded-lg bg-amber-100/70" />
                </div>
              </div>
            </Card>

            {/* Parent / Guardian Card Skeleton */}
            <Card className="border border-[#1865F2]/10 bg-white shadow-[0_8px_32px_rgba(24,101,242,0.06)] rounded-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="h-3 w-36 rounded bg-slate-200/80" />
                  <div className="h-3 w-16 rounded bg-slate-200/60" />
                </div>
                <div className="h-7 w-20 rounded-lg bg-blue-100/70 shrink-0" />
              </div>
              <div className="p-5 space-y-3">
                <div className="h-2.5 w-28 rounded bg-blue-100/80 mb-3" />
                {[1, 2, 3].map((row) => (
                  <div key={row} className="flex items-center gap-3.5 p-3 rounded-xl bg-slate-50/80 border border-slate-100">
                    <div className="w-9 h-9 rounded-xl bg-slate-200/75 shrink-0" />
                    <div className="space-y-1.5 flex-1">
                      <div className="h-2.5 w-16 rounded bg-slate-200/65" />
                      <div className="h-3.5 w-36 rounded bg-slate-200/85" />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* Right Column Skeleton */}
          <div className="xl:col-span-2 space-y-6">
            {/* Assigned Belt Classes Skeleton */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 px-1.5">
                <div className="w-4 h-4 rounded bg-purple-200/70" />
                <div className="h-3.5 w-44 rounded bg-slate-200/80" />
              </div>
              <div className="bg-white border border-slate-200/70 rounded-2xl p-5 space-y-3 shadow-2xs">
                <div className="h-12 w-full rounded-xl bg-slate-100/90" />
                <div className="h-12 w-full rounded-xl bg-slate-100/65" />
              </div>
            </div>

            {/* Assigned Partnership Classes Skeleton */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 px-1.5">
                <div className="w-4 h-4 rounded bg-amber-200/70" />
                <div className="h-3.5 w-52 rounded bg-slate-200/80" />
              </div>
              <div className="bg-white border border-slate-200/70 rounded-2xl p-5 space-y-3 shadow-2xs">
                <div className="h-12 w-full rounded-xl bg-slate-100/90" />
                <div className="h-12 w-full rounded-xl bg-slate-100/65" />
              </div>
            </div>

            {/* Assigned Camps Skeleton */}
            <div className="space-y-3">
              <div className="flex items-center justify-between px-1.5">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded bg-blue-200/70" />
                  <div className="h-3.5 w-36 rounded bg-slate-200/80" />
                </div>
                <div className="h-8 w-28 rounded-full bg-blue-100/70" />
              </div>
              <div className="bg-white border border-slate-200/70 rounded-2xl overflow-hidden shadow-2xs">
                <div className="grid grid-cols-2 border-b border-slate-100">
                  <div className="py-3.5 flex justify-center border-b-2 border-[#1865F2]/40">
                    <div className="h-3 w-24 rounded bg-blue-200/70" />
                  </div>
                  <div className="py-3.5 flex justify-center">
                    <div className="h-3 w-28 rounded bg-slate-200/70" />
                  </div>
                </div>
                <div className="p-5 space-y-3">
                  <div className="h-14 w-full rounded-xl bg-slate-100/90" />
                  <div className="h-14 w-full rounded-xl bg-slate-100/65" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="text-center py-12">
        <h3 className="text-lg font-medium text-gray-900 mb-2">Student not found</h3>
        <Link to="/students">
          <Button variant="outline" icon={ArrowLeft}>Back to Students</Button>
        </Link>
      </div>
    );
  }

  const todayStr = new Date().toISOString().split('T')[0];
  const studentClasses = camps.filter((c) => student.campIds?.includes(String(c.id)) && (!c.endDate || c.endDate >= todayStr));
  const parent = parentDetails;

  const toggleClassSelection = (campId) => {
    const cidStr = String(campId);
    if (assignClassIds.includes(cidStr)) {
      setAssignClassIds(assignClassIds.filter(id => id !== cidStr));
    } else {
      const c = camps.find(cls => String(cls.id) === cidStr);
      if (c) {
        const conflictingId = assignClassIds.find(id => {
          const alreadySelectedClass = camps.find(cls => String(cls.id) === String(id));
          return alreadySelectedClass && alreadySelectedClass.weekStartDate === c.weekStartDate;
        });
         if (conflictingId) {
            const conflictingClass = camps.find(cls => String(cls.id) === String(conflictingId));
            setConflictAlert({
              show: true,
              message: `Conflict: "${c.name}" is scheduled for the same week (${c.weekStartDate}) as already selected camp "${conflictingClass?.name || ''}". You can only assign one camp per week. Would you like to force change to "${c.name}"?`,
              onForceChange: () => {
                setAssignClassIds([
                  ...assignClassIds.filter(id => String(id) !== String(conflictingId)),
                  cidStr
                ]);
                setConflictAlert({ show: false, message: '', onForceChange: null });
              }
            });
            return;
          }
        }
        setAssignClassIds([...assignClassIds, cidStr]);
      }
    };
 
    const handleAssignClass = async (opts = {}) => {
      setIsSaving(true);
      try {
        const updateParams = { campIds: assignClassIds };
        if (opts.scheduled_days !== undefined) {
          updateParams.scheduled_days = opts.scheduled_days;
        }
        if (opts.enrolled_at !== undefined) {
          updateParams.enrolled_at = opts.enrolled_at;
        }
        await updateStudent(student.id, updateParams);
        loadProfileOverview();
        setIsAssigning(false);
      } catch (err) {
        let friendlyMessage = err.message;
        if (err.message.includes('already enrolled') || err.message.includes('already booked')) {
          const dateMatch = err.message.match(/\d{4}-\d{2}-\d{2}/);
          if (dateMatch) {
            const dateStr = dateMatch[0];
            const conflictingClass = camps.find(c => (c.weekStartDate === dateStr || c.startDate === dateStr));
            if (conflictingClass) {
              friendlyMessage = `This student is already assigned to camp "${conflictingClass.name}" in the week of ${dateStr}.`;
            } else {
              friendlyMessage = `This student is already assigned to a camp in the week of ${dateStr}.`;
            }
          }
        }
        setConflictAlert({ show: true, message: friendlyMessage });
     } finally {
       setIsSaving(false);
     }
  };





  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <button
            type="button"
            onClick={handleGoBack}
            className="w-10 h-10 rounded-full bg-white border border-slate-200/80 text-slate-650 hover:text-[#1865F2] hover:border-[#1865F2]/30 hover:bg-blue-50/20 flex items-center justify-center transition-all duration-200 shadow-2xs cursor-pointer shrink-0"
            title="Go Back"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <CampusBadge />
            <h2 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight truncate">{student.name}'s Profile</h2>
          </div>
        </div>
        {currentUser?.role !== 'teacher' && (
          <Button
            variant="outline"
            icon={Edit2}
            onClick={() => setIsEditingProfile(true)}
            className="w-full sm:w-auto justify-center rounded-xl border-[#1865F2]/20 bg-white hover:bg-blue-50/70 hover:border-[#1865F2]/40 text-xs font-bold text-[#1865F2] h-10 px-4 shadow-2xs shrink-0"
          >
            Edit Profile
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        {/* Left Column - Profile Card */}
        <div className="xl:col-span-1 space-y-6">
          <Card className="p-5 sm:p-6 border border-[#1865F2]/10 bg-white shadow-[0_8px_32px_rgba(24,101,242,0.06)] rounded-2xl group transition-all duration-300">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between xl:flex-col xl:items-center py-1 gap-4 text-center md:text-left xl:text-center">
              <div className="flex flex-col md:flex-row md:items-center xl:flex-col gap-2 md:gap-3 xl:gap-0">
                <h3 className="text-xl font-black text-slate-850 tracking-tight leading-none">{student.name}</h3>
                {student.age !== undefined && student.age !== null && (
                  <span className="inline-flex items-center self-center md:self-auto xl:self-center px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-600 text-xs font-semibold mt-1 md:mt-0 xl:mt-2">
                    Age: {student.age} years old
                  </span>
                )}
              </div>

              {/* Program & Enrollment Status Badges */}
              {(() => {
                const studentData = students.find((s) => String(s.id) === String(id)) || {};
                const hasPartnerships = partnerClasses.length > 0 || (studentData.partnerClassIds && studentData.partnerClassIds.length > 0) || studentData.programType === 'partnership';
                const hasBelts = beltEnrollments.length > 0 || (studentData.beltIds && studentData.beltIds.length > 0);
                const hasCamps = campsOverview.live.length > 0 || campsOverview.future.length > 0 || campsOverview.past.length > 0 || (student.campIds && student.campIds.length > 0);
                
                const resolvedProgramType = studentData.programType && studentData.programType !== 'not_assigned'
                  ? studentData.programType
                  : hasPartnerships
                    ? 'partnership'
                    : (hasBelts && hasCamps)
                      ? 'both'
                      : hasBelts
                        ? 'belt'
                        : hasCamps
                          ? 'camp'
                          : 'not_assigned';

                const hasLiveBelt = beltEnrollments.some((b) => b.status === 'active' || b.belt_class?.is_active);
                const hasLivePartner = partnerClasses.some((p) => !p.is_completed && p.is_active !== false && p.status !== 'completed' && p.status !== 'inactive');
                const hasLiveCamp = campsOverview.live.length > 0;
                const hasFutureCamp = campsOverview.future.length > 0;
                const hasPastCamp = campsOverview.past.length > 0;

                const resolvedEnrollmentStatus = studentData.enrollmentStatus && studentData.enrollmentStatus !== 'never_assigned'
                  ? studentData.enrollmentStatus
                  : (hasLiveBelt || hasLiveCamp || hasLivePartner)
                    ? 'live'
                    : hasFutureCamp
                      ? 'future'
                      : (hasPastCamp || beltEnrollments.length > 0 || partnerClasses.length > 0)
                        ? 'past_only'
                        : 'never_assigned';

                return (
                  <div className="flex flex-wrap items-center justify-center md:justify-end xl:justify-center gap-1.5 mt-1 md:mt-0 xl:mt-3.5">
                    {/* Program Badge */}
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider shadow-2xs border ${
                      resolvedProgramType === 'partnership'
                        ? 'bg-amber-50 text-amber-700 border-amber-200/70'
                        : resolvedProgramType === 'belt'
                          ? 'bg-purple-50 text-purple-700 border-purple-200/70'
                          : resolvedProgramType === 'both'
                            ? 'bg-gradient-to-r from-blue-50 to-purple-50 text-indigo-700 border-indigo-200/70'
                            : resolvedProgramType === 'camp'
                              ? 'bg-blue-50 text-blue-700 border-blue-200/70'
                              : 'bg-slate-50 text-slate-500 border-slate-200'
                    }`}>
                      <Award className="w-3 h-3" />
                      {resolvedProgramType === 'partnership' ? 'Partnership Program' : resolvedProgramType === 'belt' ? 'Belt Program' : resolvedProgramType === 'both' ? 'Camp & Belt' : resolvedProgramType === 'camp' ? 'Camp Program' : 'No Program'}
                    </span>

                    {/* Status Badge */}
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider shadow-2xs border ${
                      resolvedEnrollmentStatus === 'live'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200/70'
                        : resolvedEnrollmentStatus === 'future'
                          ? 'bg-blue-50 text-blue-700 border-blue-200/70'
                          : resolvedEnrollmentStatus === 'past_only'
                            ? 'bg-amber-50 text-amber-700 border-amber-200/70'
                            : 'bg-slate-50 text-slate-500 border-slate-200'
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${resolvedEnrollmentStatus === 'live' ? 'bg-emerald-500 animate-pulse' : resolvedEnrollmentStatus === 'future' ? 'bg-blue-500' : resolvedEnrollmentStatus === 'past_only' ? 'bg-amber-500' : 'bg-slate-400'}`} />
                      {resolvedEnrollmentStatus === 'live' ? 'Current' : resolvedEnrollmentStatus === 'future' ? 'Future' : resolvedEnrollmentStatus === 'past_only' ? 'Past' : 'Not Enrolled'}
                    </span>
                  </div>
                );
              })()}
            </div>
          </Card>

          {/* Parent/Guardian Details Card */}
          <Card className="border border-[#1865F2]/10 bg-white shadow-[0_8px_32px_rgba(24,101,242,0.06)] rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between gap-3">
              <h4 className="font-black text-slate-700 text-xs uppercase tracking-wider whitespace-nowrap">Parent / Guardian</h4>
              {currentUser?.role !== 'teacher' && (
                <button
                  onClick={() => setIsEditingProfile(true)}
                  className="shrink-0 text-[10px] font-bold text-[#1865F2] hover:text-blue-700 bg-blue-50 hover:bg-blue-100/80 border border-blue-200/60 rounded-lg px-3 py-1.5 flex items-center gap-1.5 transition-all shadow-sm whitespace-nowrap"
                >
                  <Edit2 className="w-3 h-3" />
                  Change
                </button>
              )}
            </div>
            <div className="p-5 space-y-6">
              {parent ? (
                <div className="space-y-6">
                  {/* Primary Contact Details */}
                  <div className="space-y-3">
                    <h5 className="text-[10px] font-bold text-[#1865F2] uppercase tracking-wider">Primary Contact</h5>
                    <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-1 gap-3">
                      <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-xl border border-slate-100 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center shrink-0">
                          <User className="w-4 h-4 text-indigo-600" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider leading-none">Full Name</p>
                          <p className="text-sm font-semibold text-slate-800 mt-1 truncate">{parent.name}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-xl border border-slate-100 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-sky-50 flex items-center justify-center shrink-0">
                          <Mail className="w-4 h-4 text-sky-600" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider leading-none">Email Address</p>
                          <p className="text-xs sm:text-sm font-semibold text-slate-800 mt-1 break-all">
                            {currentUser?.role === 'teacher' ? '********@****.***' : parent.email}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-xl border border-slate-100 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
                          <Phone className="w-4 h-4 text-emerald-600" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider leading-none">Phone Contact</p>
                          <p className="text-sm font-semibold text-slate-800 mt-1">{parent.phone}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Secondary Contact Details (Optional) */}
                  {(parent.parentFirstName2 || parent.parentLastName2 || parent.parentEmail2 || parent.parentPhone2) ? (
                    <div className="space-y-3 pt-3 border-t border-dashed border-slate-200">
                      <h5 className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Secondary Contact</h5>
                      {(parent.parentFirstName2 || parent.parentLastName2) && (
                        <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-xl border border-slate-100">
                          <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center shrink-0">
                            <User className="w-4 h-4 text-slate-500" />
                          </div>
                          <div>
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider leading-none">Full Name</p>
                            <p className="text-sm font-semibold text-slate-800 mt-1">
                              {`${parent.parentFirstName2 || ''} ${parent.parentLastName2 || ''}`.trim()}
                            </p>
                          </div>
                        </div>
                      )}

                      {parent.parentEmail2 && (
                        <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-xl border border-slate-100">
                          <div className="w-8 h-8 rounded-lg bg-sky-50 flex items-center justify-center shrink-0">
                            <Mail className="w-4 h-4 text-sky-600" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider leading-none">Email Address</p>
                            <p className="text-sm font-semibold text-slate-800 mt-1 truncate">
                              {currentUser?.role === 'teacher' ? '********@****.***' : parent.parentEmail2}
                            </p>
                          </div>
                        </div>
                      )}

                      {parent.parentPhone2 && (
                        <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-xl border border-slate-100">
                          <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
                            <Phone className="w-4 h-4 text-emerald-600" />
                          </div>
                          <div>
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider leading-none">Phone Contact</p>
                            <p className="text-sm font-semibold text-slate-800 mt-1">{parent.parentPhone2}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : null}
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic py-2 text-center">No parent linked to this student record.</p>
              )}
            </div>
          </Card>
        </div>

        {/* Right Column - Belt Classes, Partnerships and Camps */}
        <div className="xl:col-span-2 flex flex-col gap-6 min-w-0">

          {/* Assigned Belt Classes Section */}
          <div className={`space-y-3 ${beltEnrollments.length > 0 ? 'order-1' : 'order-4'}`}>
            <div className="flex items-center justify-between px-1.5">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-purple-600" />
                <h4 className="font-black text-slate-700 text-xs uppercase tracking-wider">
                  Assigned Belt Classes {beltEnrollments.length > 0 && `(${beltEnrollments.length})`}
                </h4>
              </div>
            </div>

            <div className="bg-white border border-[#1865F2]/10 rounded-2xl overflow-hidden shadow-[0_8px_32px_rgba(24,101,242,0.06)]">
              {isLoadingBelts ? (
                <div className="p-5 space-y-3 animate-pulse">
                  <div className="h-12 w-full rounded-xl bg-slate-100/90" />
                  <div className="h-12 w-full rounded-xl bg-slate-100/65" />
                </div>
              ) : beltEnrollments.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[520px] text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/50">
                        <th className="py-3 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Belt Class</th>
                        <th className="py-3 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Belt Level</th>
                        <th className="py-3 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Weekly Schedule</th>
                        <th className="py-3 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {beltEnrollments.map((enrollment) => {
                        const bClass = enrollment.belt_class || {};
                        const beltColor = bClass.belt_color || 'Belt';
                        const className = bClass.class_name || 'Belt Class';
                        const classDay = bClass.class_day || '';
                        const timeRange = bClass.start_time && bClass.end_time ? `${bClass.start_time} - ${bClass.end_time}` : '';
                        const isClassActive = enrollment.status === 'active' || bClass.is_active;

                        return (
                          <tr key={enrollment.enrollment_id || enrollment.class_id} className="hover:bg-purple-50/30 transition-colors group">
                            <td className="py-4 px-4 align-middle">
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-slate-800 leading-tight truncate">{className}</p>
                                {enrollment.enrolled_at && (
                                  <p className="text-[10px] text-slate-400 mt-0.5 font-medium">
                                    Enrolled: {new Date(enrollment.enrolled_at).toLocaleDateString()}
                                  </p>
                                )}
                              </div>
                            </td>
                            <td className="py-4 px-4 align-middle">
                              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-black uppercase tracking-wider border shadow-2xs ${getBeltColorBadgeStyle(beltColor)}`}>
                                <Award className="w-3.5 h-3.5" />
                                {beltColor.toUpperCase()}
                              </span>
                            </td>
                            <td className="py-4 px-4 align-middle">
                              <div className="text-xs text-slate-600 font-semibold space-y-0.5">
                                {classDay && (
                                  <div className="flex items-center gap-1.5 text-slate-700 font-bold">
                                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                                    <span>{classDay}</span>
                                  </div>
                                )}
                                {timeRange && (
                                  <div className="flex items-center gap-1.5 text-slate-500">
                                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                                    <span>{timeRange}</span>
                                  </div>
                                )}
                              </div>
                            </td>
                            <td className="py-4 px-4 align-middle text-right">
                              <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider shadow-2xs border ${
                                isClassActive
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200/60'
                                  : 'bg-slate-50 text-slate-500 border-slate-200'
                              }`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${isClassActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
                                {enrollment.status ? enrollment.status.toUpperCase() : isClassActive ? 'ACTIVE' : 'INACTIVE'}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-8 px-4 bg-slate-50/30">
                  <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-400 flex items-center justify-center mx-auto mb-2.5">
                    <Award className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-bold text-slate-600">No Belt Classes Assigned</p>
                  <p className="text-xs text-slate-400 mt-0.5">This student is currently not enrolled in any belt program classes.</p>
                </div>
              )}
            </div>
          </div>

          {/* Assigned Partnership Classes Section */}
          <div className={`space-y-3 ${partnerClasses.length > 0 ? 'order-2' : 'order-5'}`}>
            <div className="flex items-center justify-between px-1.5">
              <div className="flex items-center gap-2">
                <Handshake className="w-4 h-4 text-amber-600" />
                <h4 className="font-black text-slate-700 text-xs uppercase tracking-wider">
                  Assigned Partnership Classes {partnerClasses.length > 0 && `(${partnerClasses.length})`}
                </h4>
              </div>
            </div>

            <div className="bg-white border border-[#1865F2]/10 rounded-2xl overflow-hidden shadow-[0_8px_32px_rgba(24,101,242,0.06)]">
              {isLoadingPartners ? (
                <div className="p-5 space-y-3 animate-pulse">
                  <div className="h-12 w-full rounded-xl bg-slate-100/90" />
                  <div className="h-12 w-full rounded-xl bg-slate-100/65" />
                </div>
              ) : partnerClasses.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[520px] text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/50">
                        <th className="py-3 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Partnership Class</th>
                        <th className="py-3 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">School</th>
                        <th className="py-3 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Schedule</th>
                        <th className="py-3 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {partnerClasses.map((pClass) => {
                        const className = pClass.class_name || pClass.name || 'Partnership Class';
                        const schoolName = pClass.school_name || pClass.partner_school_name || 'Partner School';
                        const classDay = pClass.class_day || '';
                        const timeRange = pClass.start_time && pClass.end_time ? `${pClass.start_time} - ${pClass.end_time}` : '';
                        const isCompleted = Boolean(pClass.is_completed || pClass.isCompleted || pClass.status === 'completed');
                        const isClassActive = !isCompleted && (pClass.status === 'active' || pClass.is_active !== false);

                        return (
                          <tr key={pClass.class_id || pClass.id} className="hover:bg-amber-50/30 transition-colors group">
                            <td className="py-4 px-4 align-middle">
                              <p className="text-sm font-bold text-slate-800 leading-tight">{className}</p>
                              {(pClass.start_date || pClass.end_date) && (
                                <p className="text-[11px] font-medium text-slate-400 mt-1">
                                  {formatDateRange(pClass.start_date, pClass.end_date)}
                                </p>
                              )}
                            </td>
                            <td className="py-4 px-4 align-middle">
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200/70 shadow-2xs">
                                {schoolName}
                              </span>
                            </td>
                            <td className="py-4 px-4 align-middle">
                              <div className="space-y-0.5">
                                {classDay && (
                                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                                    <Calendar className="w-3.5 h-3.5 text-amber-600" />
                                    <span>{classDay}</span>
                                  </div>
                                )}
                                {timeRange && (
                                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                                    <Clock className="w-3 h-3 text-slate-400" />
                                    <span>{timeRange}</span>
                                  </div>
                                )}
                                {!classDay && !timeRange && (
                                  <span className="text-xs text-slate-400 italic">No schedule set</span>
                                )}
                              </div>
                            </td>
                            <td className="py-4 px-4 align-middle text-right">
                              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                                isClassActive
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200/60'
                                  : isCompleted
                                    ? 'bg-amber-50 text-amber-700 border-amber-200/60'
                                    : 'bg-slate-50 text-slate-500 border-slate-200'
                              }`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${isClassActive ? 'bg-emerald-500 animate-pulse' : isCompleted ? 'bg-amber-500' : 'bg-slate-400'}`} />
                                {isClassActive ? 'ACTIVE' : isCompleted ? 'COMPLETED' : 'INACTIVE'}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-8 px-4 bg-slate-50/30">
                  <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-400 flex items-center justify-center mx-auto mb-2.5">
                    <Handshake className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-bold text-slate-600">No Partnership Classes Assigned</p>
                  <p className="text-xs text-slate-400 mt-0.5">This student is currently not enrolled in any partnership program classes.</p>
                </div>
              )}
            </div>
          </div>

          {/* Assigned Camps Section */}
          <div className={`space-y-3 ${(campsOverview.live.length + campsOverview.future.length + campsOverview.past.length) > 0 ? 'order-3' : 'order-6'}`}>
            <div className="flex items-center justify-between px-1.5">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#1865F2]" />
                <h4 className="font-black text-slate-700 text-xs uppercase tracking-wider">Assigned Camps</h4>
              </div>
              {!isAssigning && (
                <button
                  onClick={() => {
                    setAssignClassIds(student.campIds || []);
                    fetchCamps(student.campusId || undefined, true);
                    setIsAssigning(true);
                  }}
                  className="text-[11px] font-bold text-[#1865F2] hover:text-blue-700 bg-blue-50/50 hover:bg-blue-100/50 border border-blue-100/50 rounded-xl px-3 py-1.5 flex items-center gap-1.5 transition-all shadow-2xs"
                >
                  <Edit2 className="w-3 h-3" />
                  {studentClasses.length > 0 ? 'Edit Assignments' : 'Assign Camps'}
                </button>
              )}
            </div>

            <div className="bg-white border border-[#1865F2]/10 rounded-2xl overflow-hidden shadow-[0_8px_32px_rgba(24,101,242,0.06)] flex flex-col">
              {/* Tab selector buttons */}
              <div className="p-1.5 sm:p-2 border-b border-slate-100 bg-slate-50/70 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveCampsTab('live')}
                  className={`flex-1 py-2 sm:py-2.5 px-2 sm:px-3 rounded-xl text-center text-[11px] sm:text-xs font-extrabold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap ${
                    activeCampsTab === 'live'
                      ? 'bg-white text-[#1865F2] shadow-xs border border-slate-200/70'
                      : 'text-slate-500 hover:text-slate-800 hover:bg-white/50'
                  }`}
                >
                  <span>Active Camps</span>
                  <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${
                    activeCampsTab === 'live' ? 'bg-blue-50 text-[#1865F2]' : 'bg-slate-200/70 text-slate-500'
                  }`}>
                    {campsOverview.live.length + campsOverview.future.length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveCampsTab('past')}
                  className={`flex-1 py-2 sm:py-2.5 px-2 sm:px-3 rounded-xl text-center text-[11px] sm:text-xs font-extrabold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap ${
                    activeCampsTab === 'past'
                      ? 'bg-white text-[#1865F2] shadow-xs border border-slate-200/70'
                      : 'text-slate-500 hover:text-slate-800 hover:bg-white/50'
                  }`}
                >
                  <span>Completed / Past</span>
                  <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${
                    activeCampsTab === 'past' ? 'bg-blue-50 text-[#1865F2]' : 'bg-slate-200/70 text-slate-500'
                  }`}>
                    {campsOverview.past.length}
                  </span>
                </button>
              </div>

              {/* Tab Contents */}
              <div className="p-0 bg-white">
                {activeCampsTab === 'live' && (() => {
                  const activeClasses = [
                    ...campsOverview.live.map(c => ({ ...c, isUpcoming: false })),
                    ...campsOverview.future.map(c => ({ ...c, isUpcoming: true }))
                  ];
                  return activeClasses.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[520px] text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-100 bg-slate-50/50">
                            <th className="py-3 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Camp Assignment</th>
                            <th className="py-3 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Duration Schedule</th>
                            <th className="py-3 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {activeClasses.map((sClass) => {
                            const isUpcoming = sClass.isUpcoming;
                            return (
                              <tr key={sClass.id} className="hover:bg-slate-50/50 transition-colors group">
                                <td className="py-4 px-4 align-middle">
                                  <div className="min-w-0">
                                    <p className="text-sm font-bold text-slate-800 leading-tight truncate">{sClass.name}</p>
                                    {isUpcoming && <p className="text-[9px] font-black text-amber-500 uppercase tracking-wider mt-1">Upcoming</p>}
                                  </div>
                                </td>
                                <td className="py-4 px-4 align-middle text-xs text-slate-600 font-semibold">
                                  {formatDateRange(sClass.startDate || sClass.weekStartDate, sClass.endDate)}
                                </td>
                                <td className="py-4 px-4 align-middle text-right">
                                  {currentUser?.role !== 'teacher' && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setTransferCamp(sClass);
                                        setShowEnrollModal(true);
                                      }}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-[#1865F2] bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors border border-blue-100 cursor-pointer shadow-2xs"
                                      title="Change Camp / Transfer Student"
                                    >
                                      <ArrowRightLeft className="w-3.5 h-3.5" />
                                      <span>Change</span>
                                    </button>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="text-center py-8 px-4">
                      <BookOpen className="w-10 h-10 text-slate-200 mx-auto mb-2" />
                      <p className="text-sm font-bold text-slate-500">No active camps assigned</p>
                      <p className="text-xs text-slate-400 mt-0.5 max-w-xs mx-auto">This student hasn't been assigned to any active camp sessions yet.</p>
                      {beltEnrollments.length > 0 && (
                        <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-50 border border-purple-100 rounded-xl text-purple-700 text-xs font-bold shadow-2xs">
                          <Award className="w-3.5 h-3.5 text-purple-600" />
                          <span>Student is actively enrolled in the Belt Program shown above</span>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {activeCampsTab === 'past' && (
                  campsOverview.past.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[520px] text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-100 bg-slate-50/50">
                            <th className="py-3 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Completed Camp</th>
                            <th className="py-3 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Completed Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {campsOverview.past.map((sClass) => (
                            <tr key={sClass.id} className="hover:bg-slate-50/70 transition-colors group">
                              <td className="py-4 px-4 align-middle">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <p className="text-sm font-bold text-slate-700 leading-tight truncate">{sClass.name}</p>
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200/60 shrink-0">
                                    Completed
                                  </span>
                                </div>
                              </td>
                              <td className="py-4 px-4 align-middle text-xs text-slate-500 font-semibold">
                                <div className="inline-flex items-center gap-1.5">
                                  <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                  <span>{formatDateRange(sClass.startDate || sClass.weekStartDate, sClass.endDate)}</span>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="text-center py-8 px-4">
                      <BookOpen className="w-10 h-10 text-slate-200 mx-auto mb-2" />
                      <p className="text-sm font-bold text-slate-500">No completed or past camps</p>
                      <p className="text-xs text-slate-400 mt-0.5">This student has not completed any camp sessions yet.</p>
                    </div>
                  )
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Conflict Alert Modal */}
      <Modal
        open={conflictAlert.show}
        onClose={() => setConflictAlert({ show: false, message: '', onForceChange: null })}
        title="Schedule Conflict"
        size="sm"
      >
        <div className="flex flex-col items-center text-center p-2">
          <div className="w-12 h-12 bg-amber-50 text-amber-500 rounded-full flex items-center justify-center mb-4">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <p className="text-sm text-gray-650 font-semibold leading-relaxed mb-6">
            {conflictAlert.message}
          </p>
          <div className="flex gap-3 w-full">
            <Button
              variant={conflictAlert.onForceChange ? "outline" : "accent"}
              className="flex-1 text-xs"
              onClick={() => setConflictAlert({ show: false, message: '', onForceChange: null })}
            >
              {conflictAlert.onForceChange ? 'Cancel' : 'Understood'}
            </Button>
            {conflictAlert.onForceChange && (
              <Button
                variant="accent"
                className="flex-1 text-xs bg-red-650 hover:bg-red-700 border-red-650"
                onClick={conflictAlert.onForceChange}
              >
                Force Change
              </Button>
            )}
          </div>
        </div>
      </Modal>
      {isEditingProfile && (
        <StudentAddModal
          showModal={isEditingProfile}
          setShowModal={setIsEditingProfile}
          editingStudent={{...studentDetails, parent_name: parentDetails?.name, parent_email: parentDetails?.email, parent_phone: parentDetails?.phone}}
          setEditingStudent={() => {}}
          formatDateRange={formatDateRange}
          campusId={studentDetails?.campusId || ''}
          onSuccess={loadProfileOverview}
        />
      )}

      <StudentEnrollModal
        showModal={showEnrollModal}
        setShowModal={(val) => {
          setShowEnrollModal(val);
          if (!val) setTransferCamp(null);
        }}
        triggerNotification={(msg) => alert(msg)}
        initialStudent={student}
        initialCamp={transferCamp}
        campusId={studentDetails?.campusId || student?.campusId || student?.campus_id || transferCamp?.campusId || transferCamp?.campus_id}
        mode="transfer"
        fetchStudents={async () => {
          await useDataStore.getState().fetchStudents();
          loadProfileOverview();
        }}
      />

      {/* Assign Date Selection Modal */}
      <Modal
        open={showAssignDateModal}
        onClose={() => setShowAssignDateModal(false)}
        title="Enroll Student in Camp"
        subtitle="Assign selected student to the camp class and define the start date."
        size="md"
      >
        <div className="space-y-6 pt-2">
          {/* Date Option Selection */}
          <div className="space-y-3">
            <label className="block text-xs font-bold text-slate-700 tracking-tight uppercase">
              Enrollment Start Date
            </label>
            <div className="flex items-center gap-6 bg-slate-50 border border-slate-150 p-2.5 rounded-2xl">
              <button
                type="button"
                onClick={() => setAssignDateOption("today")}
                className={`flex items-center gap-2 cursor-pointer select-none py-2 px-3 rounded-xl flex-1 justify-center transition-all ${
                  assignDateOption === "today" ? "bg-white shadow-sm border border-slate-200/50" : "border border-transparent"
                }`}
              >
                <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-all ${
                  assignDateOption === "today" ? "border-blue-600" : "border-slate-350"
                }`}>
                  {assignDateOption === "today" && <div className="w-2 h-2 rounded-full bg-blue-600" />}
                </div>
                <span className={`text-xs font-semibold ${assignDateOption === "today" ? "text-slate-800 font-bold" : "text-slate-500"}`}>
                  Today (Default)
                </span>
              </button>
              <button
                type="button"
                onClick={() => setAssignDateOption("custom")}
                className={`flex items-center gap-2 cursor-pointer select-none py-2 px-3 rounded-xl flex-1 justify-center transition-all ${
                  assignDateOption === "custom" ? "bg-white shadow-sm border border-slate-200/50" : "border border-transparent"
                }`}
              >
                <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-all ${
                  assignDateOption === "custom" ? "border-blue-600" : "border-slate-350"
                }`}>
                  {assignDateOption === "custom" && <div className="w-2 h-2 rounded-full bg-blue-600" />}
                </div>
                <span className={`text-xs font-semibold ${assignDateOption === "custom" ? "text-slate-800 font-bold" : "text-slate-500"}`}>
                  Custom Date
                </span>
              </button>
            </div>
          </div>

          {/* Date picker field with slide transition */}
          <AnimatePresence initial={false}>
            {assignDateOption === "custom" && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2, ease: "easeInOut" }}
                className="overflow-hidden"
              >
                <div className="relative pt-1">
                  <Input
                    type="datetime-local"
                    value={assignCustomDate}
                    onChange={(e) => setAssignCustomDate(e.target.value)}
                    min={camps.find(c => String(c.id) === String(assignClassIds[0]))?.startDate ? `${camps.find(c => String(c.id) === String(assignClassIds[0])).startDate}T00:00` : undefined}
                    max={camps.find(c => String(c.id) === String(assignClassIds[0]))?.endDate ? `${camps.find(c => String(c.id) === String(assignClassIds[0])).endDate}T23:59` : undefined}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Schedule Options Section */}
          <div className="space-y-3">
            <label className="block text-xs font-bold text-slate-700 tracking-tight uppercase">
              Schedule Options
            </label>
            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => setScheduleOption("all")}
                className={`flex items-center gap-2 cursor-pointer select-none py-2.5 px-4 rounded-xl flex-1 justify-center border transition-all text-xs font-bold ${
                  scheduleOption === "all"
                    ? "bg-blue-50 border-blue-200 text-blue-700"
                    : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                }`}
              >
                Attend All Days
              </button>
              <button
                type="button"
                onClick={() => setScheduleOption("custom")}
                className={`flex items-center gap-2 cursor-pointer select-none py-2.5 px-4 rounded-xl flex-1 justify-center border transition-all text-xs font-bold ${
                  scheduleOption === "custom"
                    ? "bg-blue-50 border-blue-200 text-blue-700"
                    : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                }`}
              >
                Custom Schedule
              </button>
            </div>
          </div>

          {/* Custom Schedule Details */}
          <AnimatePresence initial={false}>
            {scheduleOption === "custom" && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2, ease: "easeInOut" }}
                className="overflow-hidden space-y-4"
              >
                <div className="border border-slate-150 p-4 rounded-2xl bg-slate-50/50 space-y-4">
                  <div className="space-y-3">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Select Camp Dates</span>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {getDatesInRange(camps.find(c => String(c.id) === String(assignClassIds[0]))?.startDate || camps.find(c => String(c.id) === String(assignClassIds[0]))?.weekStartDate, camps.find(c => String(c.id) === String(assignClassIds[0]))?.endDate).map((dateStr) => {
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

          {/* Modal Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <Button
              variant="ghost"
              onClick={() => setShowAssignDateModal(false)}
              className="px-6 rounded-2xl border border-slate-200/95"
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button
              variant="accent"
              onClick={async () => {
                setShowAssignDateModal(false);
                const activeClass = camps.find(c => String(c.id) === String(assignClassIds[0]));
                const dates = scheduleOption === 'custom' 
                  ? selectedSpecificDates 
                  : getDatesInRange(activeClass?.startDate || activeClass?.weekStartDate, activeClass?.endDate);
                
                const opts = {
                  scheduled_days: dates,
                };
                if (assignDateOption === 'today') {
                  opts.enrolled_at = new Date().toISOString();
                } else if (assignDateOption === 'custom' && assignCustomDate) {
                  opts.enrolled_at = `${assignCustomDate}:00`;
                }
                await handleAssignClass(opts);
              }}
              className="px-6 rounded-2xl"
              disabled={isSaving}
            >
              {isSaving ? "Saving..." : "Assign & Enroll"}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Assign Camps Modal */}
      <Modal
        open={isAssigning}
        onClose={() => setIsAssigning(false)}
        title="Assign Camps"
        size="lg"
      >
        <div className="space-y-4 pt-2">
          {/* Tab selector */}
          <div className="flex border border-slate-200/80 bg-slate-50/50 rounded-2xl p-1 gap-1">
            <button
              type="button"
              onClick={() => setAssignCampsTab('active')}
              className={`flex-1 py-2 text-center text-xs font-bold rounded-xl transition-all cursor-pointer ${
                assignCampsTab === 'active'
                  ? 'bg-white shadow-2xs text-[#1865F2] font-black'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Active Camps
            </button>
            <button
              type="button"
              onClick={() => setAssignCampsTab('completed')}
              className={`flex-1 py-2 text-center text-xs font-bold rounded-xl transition-all cursor-pointer ${
                assignCampsTab === 'completed'
                  ? 'bg-white shadow-2xs text-[#1865F2] font-black'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Completed Camps
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#1865F2] animate-pulse" />
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
              Select {assignCampsTab === 'active' ? 'Active' : 'Completed'} Camps to Enroll In (Multiple Allowed)
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[60vh] overflow-y-auto pr-1">
            {camps
              .filter((cls) => {
                if (cls.is_deleted === true || cls.isDeleted === true || cls.is_deleted === 1 || String(cls.is_deleted).toLowerCase() === 'true') {
                  return false;
                }
                const targetCampusId = student?.campusId || sessionStorage.getItem('activeCampusId');
                if (targetCampusId && targetCampusId !== 'all' && cls.campusId) {
                  if (String(cls.campusId) !== String(targetCampusId)) {
                    return false;
                  }
                }
                const isCompleted = cls.endDate && cls.endDate < todayStr;
                return assignCampsTab === 'completed' ? isCompleted : !isCompleted;
              })
              .map((cls) => {
                const isSelected = assignClassIds.includes(String(cls.id));
                return (
                  <button
                    key={cls.id}
                    type="button"
                    onClick={() => toggleClassSelection(cls.id)}
                    className={`text-left p-3.5 rounded-2xl transition-all border flex items-center gap-3.5 shadow-2xs cursor-pointer select-none group w-full ${
                      isSelected
                        ? 'border-blue-500 bg-blue-50/35 text-[#1865F2] ring-2 ring-blue-500/10'
                        : 'border-slate-200/80 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    {/* Left icon with camp color background */}
                    <div
                      className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 shadow-inner"
                      style={{
                        backgroundColor: isSelected ? (cls.color || '#1865F2') + '15' : '#F1F5F9'
                      }}
                    >
                      <BookOpen
                        className="w-4 h-4"
                        style={{
                          color: isSelected ? (cls.color || '#1865F2') : '#94A3B8'
                        }}
                      />
                    </div>
                    
                    {/* Camp Info */}
                    <div className="flex-1 min-w-0">
                      <span className="font-bold text-slate-800 text-xs block truncate leading-snug">
                        {cls.name}
                      </span>
                      <span className="text-[10px] text-slate-450 block font-semibold mt-1">
                        {formatDateRange(cls.startDate || cls.weekStartDate, cls.endDate)} • {cls.startTime || '—'}
                      </span>
                    </div>

                    {/* Custom Checkbox circle */}
                    <div
                      className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border transition-all duration-200 ${
                        isSelected
                          ? 'bg-[#1865F2] border-[#1865F2] text-white scale-100'
                          : 'border-slate-300 bg-white group-hover:border-slate-400 scale-95'
                      }`}
                    >
                      {isSelected && <span className="text-[9px] font-black">✓</span>}
                    </div>
                  </button>
                );
              })}
          </div>
          <div className="flex items-center gap-2 pt-3 border-t border-slate-100 justify-end mt-4">
            <button
              onClick={() => setIsAssigning(false)}
              disabled={isSaving}
              className="flex items-center gap-1.5 px-4.5 py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-500 font-bold border border-slate-200 rounded-xl text-xs transition-all"
            >
              Cancel
            </button>
            <Button
              variant="accent"
              onClick={() => {
                if (assignClassIds.length === 0) {
                  handleAssignClass();
                } else {
                  // Prompt for schedule dates and enrollment date
                  const now = new Date();
                  const year = now.getFullYear();
                  const month = String(now.getMonth() + 1).padStart(2, '0');
                  const day = String(now.getDate()).padStart(2, '0');
                  const hours = String(now.getHours()).padStart(2, '0');
                  const minutes = String(now.getMinutes()).padStart(2, '0');
                  setAssignCustomDate(`${year}-${month}-${day}T${hours}:${minutes}`);
                  
                  // Match the first class details for schedule
                  const activeClass = camps.find(c => String(c.id) === String(assignClassIds[0]));
                  if (activeClass) {
                    setSelectedSpecificDates(getDatesInRange(activeClass.startDate || activeClass.weekStartDate, activeClass.endDate));
                    setScheduleOption("all");
                  } else {
                    setSelectedSpecificDates([]);
                    setScheduleOption("all");
                  }
                  
                  setShowAssignDateModal(true);
                  setIsAssigning(false); // close the modal immediately as we show the next one
                }
              }}
              loading={isSaving}
            >
              Save Assignments
            </Button>
          </div>
        </div>
      </Modal>

      <ParentReportCardModal
        isOpen={showReportCardModal}
        onClose={() => setShowReportCardModal(false)}
        studentId={student.id}
      />
    </motion.div>
  );
}
