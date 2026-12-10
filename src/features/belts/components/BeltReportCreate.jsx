import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, X, ArrowLeft, Check, ChevronRight, Loader2, FileText, RotateCcw } from 'lucide-react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import beltsData from '../../../data/belt-data/belts.json';
import api from '../../../utils/api';
import { AlertConfirmModal } from '../../../components/ui/AlertConfirmModal';
import { Input } from '../../../components/ui/Input';
import { useAuthStore } from '../../../store/useAuthStore';
import { useDataStore } from '../../../store/useDataStore';

const AmericanDateInput = ({ value, onChange, name, className }) => {
  const [isFocused, setIsFocused] = React.useState(false);
  
  const displayValue = value && value.includes('-') && value.split('-').length === 3 
    ? `${value.split('-')[1]}/${value.split('-')[2]}/${value.split('-')[0]}` 
    : value;

  return (
    <input
      type={isFocused ? 'date' : 'text'}
      name={name}
      value={isFocused ? value : displayValue}
      placeholder="MM/DD/YYYY"
      className={className}
      onFocus={() => setIsFocused(true)}
      onBlur={() => setIsFocused(false)}
      onChange={onChange}
    />
  );
};

const steps = [
  { id: 1, name: 'Basic Info' },
  { id: 2, name: 'Attendance' },
  { id: 3, name: 'Core Content' },
  { id: 4, name: 'Activity & Notes' },
  { id: 5, name: 'Media & Files' },
  { id: 6, name: 'Homework' },
  { id: 7, name: 'Parent Comms' },
  { id: 8, name: 'Review' },
];


export default function BeltReportCreate() {
  const navigate = useNavigate();
  const location = useLocation();
  const { beltId, classId, campusId, campusName } = useParams();
  const _campusName = campusName || sessionStorage.getItem('activeCampusNameSlug') || 'campus';
  const { user } = useAuthStore();
  const isTeacher = user?.role === 'teacher';
  const { parents, beltClasses, fetchBeltClasses } = useDataStore();
  const campusPrefix = `/${_campusName}/${campusId}`;
  const [currentStep, setCurrentStep] = useState(1);
  const [isPublishing, setIsPublishing] = useState(false);
  const belt = beltsData.find(b => b.id === beltId) || { name: 'Program Belt', color: 'Blue' };
  
  const [modalConfig, setModalConfig] = useState({ open: false, title: '', message: '', type: 'alert' });
  const [validationErrors, setValidationErrors] = useState({});
  const [classDetails, setClassDetails] = useState(null);

  const searchParams = React.useMemo(() => new URLSearchParams(location.search), [location.search]);
  const storedMakeup = React.useMemo(() => {
    if (!classId) return null;
    try {
      const raw = sessionStorage.getItem(`activeMakeup_${classId}`) || (searchParams.get('makeup_id') ? sessionStorage.getItem(`activeMakeup_${searchParams.get('makeup_id')}`) : null);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, [classId, searchParams]);

  const isMakeupSession = Boolean(
    searchParams.get('is_makeup') === 'true' ||
    searchParams.has('makeup_id') ||
    searchParams.has('makeup_date') ||
    location.state?.isMakeup ||
    location.state?.makeupClass ||
    storedMakeup?.isMakeup ||
    classDetails?.class_type === 'makeup' ||
    classDetails?.parent_class_id ||
    classDetails?.isMakeup
  );

  const [formData, setFormData] = useState({
    beltName: belt.name,
    classDate: location.state?.classDate || new Date().toISOString().split('T')[0],
    selectedLessons: [],
    reportTitle: '',
    lessonSummary: '',
    highlights: [
      { title: '', description: '' },
      { title: '', description: '' }
    ],
    projectCompleted: '',
    instructorNotes: '',
    attendancePresent: 0,
    attendanceTotal: 0,
    teacherNotesBehavior: '',
    teacherNotesPerformance: '',
    teacherNotesAchievements: '',
    teacherNotesImprovements: '',
    parentCommAnnouncement: '',
    parentCommUpcoming: '',
    nextWeekPreview: '',
    homeworkTitle: '',
    homeworkDueDate: '',
    homeworkInstructions: ''
  });
  const [images, setImages] = useState([]);
  const [generatedPreview, setGeneratedPreview] = useState('');

  const [sprints, setSprints] = useState([]);
  const [loadingSprints, setLoadingSprints] = useState(true);
  const [existingReports, setExistingReports] = useState([]);
  
  const [students, setStudents] = useState([]);
  const [selectedStudentsList, setSelectedStudentsList] = useState([]);
  const [absentStudentsList, setAbsentStudentsList] = useState([]);
  const [isLoadingStudents, setIsLoadingStudents] = useState(false);
  const [usedDates, setUsedDates] = useState(new Set());
  const [usedLessonIds, setUsedLessonIds] = useState(new Set());
  const [halfLessonIds, setHalfLessonIds] = useState(new Set());
  const [originalEditLessonIds, setOriginalEditLessonIds] = useState(new Set());
  const [editReportId, setEditReportId] = useState(null);
  const [reportPopulatedRef] = React.useState({ current: false });
  const isAutoSavingRef = React.useRef(false);

  React.useEffect(() => {
    const fetchExistingReports = async () => {
      try {
        const resolvedMakeupId = searchParams.get('makeup_id') || location.state?.makeupId || storedMakeup?.makeupId || (isMakeupSession ? classId : null);
        let reports = [];

        if (isMakeupSession && resolvedMakeupId) {
          const mkRes = await api.get(`/makeup/${resolvedMakeupId}/reports`, { skipGlobalErrorLogging: true }).catch(() => null);
          reports = Array.isArray(mkRes?.data) ? mkRes.data : [];
        } else {
          const url = isTeacher ? `/teacher/belt-classes/${classId}/weekly-reports` : '/belt-weekly-reports';
          const res = await api.get(url, isTeacher ? { skipGlobalErrorLogging: true } : { params: { class_id: classId } }).catch(() => ({ data: [] }));
          reports = Array.isArray(res.data) ? res.data : [];
        }
        // Filter out only truly deleted reports so they don't block the date
        reports = reports.filter(r => 
          !r.is_deleted && 
          !r.isDeleted && 
          r.status !== 'deleted' && 
          r.status !== 'Deleted'
        );
        setExistingReports(reports);
        setUsedDates(new Set(reports.map(r => r.class_date || r.classDate)));
        
        const usedLessons = new Set();
        const halfLessons = new Set();
        reports.forEach(r => {
          const selLessons = r.selected_lessons || r.selectedLessons;
          if (selLessons) {
            selLessons.forEach(l => {
              const id = l.lesson_id || l.id;
              if (id) {
                if (l.lessonText?.includes('(Half)')) {
                  if (!usedLessons.has(id)) {
                    halfLessons.add(id);
                  }
                } else {
                  usedLessons.add(id);
                  halfLessons.delete(id);
                }
              }
            });
          }
        });
        setUsedLessonIds(usedLessons);
        setHalfLessonIds(halfLessons);

        // Auto-trigger edit mode if coming from the edit button on the list page
        if (location.state?.editReportId && location.state?.classDate) {
          const existingReport = reports.find(r => r.weekly_report_id === location.state.editReportId || r.id === location.state.editReportId);
          if (existingReport) {
            setEditReportId(existingReport.weekly_report_id || existingReport.id);
            setFormData(prev => ({
                ...prev,
                classDate: existingReport.class_date || existingReport.classDate,
                reportTitle: existingReport.report_title || existingReport.reportTitle || '',
                lessonSummary: existingReport.lesson_summary || existingReport.lessonSummary || existingReport.summary || '',
                highlights: existingReport.highlights?.length >= 2 
                  ? existingReport.highlights 
                  : [
                      { title: existingReport.highlights?.[0]?.title || '', description: existingReport.highlights?.[0]?.description || '' },
                      { title: existingReport.highlights?.[1]?.title || '', description: existingReport.highlights?.[1]?.description || '' }
                    ],
                projectCompleted: existingReport.project_completed || existingReport.projectCompleted || '',
                instructorNotes: existingReport.instructor_notes || existingReport.instructorNotes || '',
                nextWeekPreview: existingReport.whats_coming_next || existingReport.next_week_preview || existingReport.nextWeekPreview || '',
                homeworkTitle: existingReport.homework_title || existingReport.homeworkTitle || '',
                homeworkDueDate: existingReport.homework_due_date || existingReport.homeworkDueDate || '',
                homeworkInstructions: existingReport.homework_instructions || existingReport.homeworkInstructions || '',
                parentCommAnnouncement: existingReport.parent_comm_announcement || existingReport.parentCommAnnouncement || '',
                parentCommUpcoming: existingReport.parent_comm_upcoming || existingReport.parentCommUpcoming || '',
                selectedLessons: existingReport.selected_lessons || existingReport.selectedLessons || []
            }));
            setImages(existingReport.media_files || existingReport.mediaFiles || []);
            reportPopulatedRef.current = true;
            
            // Free up the date and lessons so they don't block the edit
            setUsedDates(prev => {
                const newSet = new Set(prev);
                newSet.delete(existingReport.class_date || existingReport.classDate);
                return newSet;
            });
            
            const selLessons = existingReport.selected_lessons || existingReport.selectedLessons;
            if (selLessons) {
                const originalSet = new Set();
                selLessons.forEach(l => {
                    if (l.lesson_id) originalSet.add(l.lesson_id);
                    if (l.id) originalSet.add(l.id);
                });
                setOriginalEditLessonIds(originalSet);
                
                setUsedLessonIds(prev => {
                  const newSet = new Set(prev);
                  selLessons.forEach(l => {
                      if (l.lesson_id) newSet.delete(l.lesson_id);
                      if (l.id) newSet.delete(l.id);
                  });
                  return newSet;
                });
                
                setHalfLessonIds(prev => {
                  const newSet = new Set(prev);
                  selLessons.forEach(l => {
                      if (l.lesson_id) newSet.delete(l.lesson_id);
                      if (l.id) newSet.delete(l.id);
                  });
                  return newSet;
                });
            }
          }
        }
      } catch (err) {
        console.error("Failed to fetch existing reports:", err);
      }
    };
    if (classId) fetchExistingReports();

    const fetchClassDetails = async () => {
      try {
        const url = isTeacher ? `/teacher/belt-classes/${classId}` : `/belt-classes/${classId}`;
        const res = await api.get(url, { skipGlobalErrorLogging: true }).catch(() => ({ data: {} }));
        setClassDetails(res.data);

        const searchParams = new URLSearchParams(location.search);
        const storedMakeup = (() => {
          if (!classId) return null;
          try {
            const raw = sessionStorage.getItem(`activeMakeup_${classId}`);
            return raw ? JSON.parse(raw) : null;
          } catch {
            return null;
          }
        })();

        const isMakeupParam = searchParams.get('is_makeup') === 'true' || searchParams.has('makeup_id') || searchParams.has('makeup_date') || Boolean(storedMakeup?.isMakeup);
        const makeupDateParam = searchParams.get('makeup_date') || location.state?.makeupDate || storedMakeup?.makeupDate;
        const makeupIdParam = searchParams.get('makeup_id') || location.state?.makeupId || storedMakeup?.makeupId;

        const isMakeupSession = Boolean(
          isMakeupParam ||
          location.state?.isMakeup ||
          storedMakeup?.isMakeup ||
          res.data?.class_type === 'makeup' ||
          res.data?.parent_class_id ||
          res.data?.isMakeup ||
          location.state?.makeupClass ||
          storedMakeup?.makeupClass
        );

        let resolvedMakeupClass = location.state?.makeupClass || storedMakeup?.makeupClass || null;

        // If it's a make-up session, try to resolve the specific make-up class record
        if (isMakeupSession) {
          try {
            if (makeupIdParam) {
              const directMkRes = await api.get(`/makeup/${makeupIdParam}`, { skipGlobalErrorLogging: true }).catch(() => null);
              if (directMkRes?.data) {
                resolvedMakeupClass = directMkRes.data;
              } else {
                const mkUrl = isTeacher ? `/teacher/belt-classes/${makeupIdParam}` : `/belt-classes/${makeupIdParam}`;
                const mkRes = await api.get(mkUrl, { skipGlobalErrorLogging: true }).catch(() => null);
                if (mkRes?.data && (mkRes.data.class_id || mkRes.data.id)) {
                  resolvedMakeupClass = mkRes.data;
                }
              }
            }

            if (!resolvedMakeupClass && campusId) {
              const overviewRes = await api.get('/belts/classes/overview', { params: { campus_id: campusId }, skipGlobalErrorLogging: true }).catch(() => null);
              const overviewList = Array.isArray(overviewRes?.data) ? overviewRes.data : [];
              resolvedMakeupClass = overviewList.find(c => {
                const isMk = c.is_makeup || c.class_type === 'makeup';
                if (!isMk) return false;
                if (makeupIdParam && (String(c.makeup_id) === String(makeupIdParam) || String(c.id) === String(makeupIdParam))) {
                  return true;
                }
                const matchesParent = String(c.parent_class_id || c.class_id) === String(classId);
                const matchesDate = makeupDateParam ? String(c.makeup_date).split('T')[0] === String(makeupDateParam).split('T')[0] : true;
                return matchesParent && matchesDate;
              });
            }

            if (!resolvedMakeupClass && Array.isArray(beltClasses) && beltClasses.length > 0) {
              resolvedMakeupClass = beltClasses.find(c => {
                const isMk = c.class_type === 'makeup' || c.is_makeup || c.isMakeup;
                if (!isMk) return false;
                const matchesParent = String(c.parent_class_id || c.parentClassId) === String(classId);
                const matchesDate = makeupDateParam ? String(c.makeup_date || c.makeupDate).split('T')[0] === String(makeupDateParam).split('T')[0] : true;
                return matchesParent && matchesDate;
              }) || beltClasses.find(c => {
                const isMk = c.class_type === 'makeup' || c.is_makeup || c.isMakeup;
                if (!isMk) return false;
                return String(c.parent_class_id || c.parentClassId) === String(classId);
              });
            }

            if (!resolvedMakeupClass && campusId) {
              const listUrl = isTeacher ? '/teacher/belt-classes' : '/belt-classes';
              const listRes = await api.get(listUrl, { params: { campus_id: campusId }, skipGlobalErrorLogging: true }).catch(() => null);
              const classList = Array.isArray(listRes?.data) ? listRes.data : [];
              
              resolvedMakeupClass = classList.find(c => {
                const isMk = c.class_type === 'makeup' || c.is_makeup;
                if (!isMk) return false;
                const matchesParent = String(c.parent_class_id) === String(classId);
                const matchesDate = makeupDateParam ? String(c.makeup_date).split('T')[0] === String(makeupDateParam).split('T')[0] : true;
                return matchesParent && matchesDate;
              }) || classList.find(c => {
                const isMk = c.class_type === 'makeup' || c.is_makeup;
                if (!isMk) return false;
                return String(c.parent_class_id) === String(classId);
              });
            }
          } catch (e) {
            console.warn('Could not resolve make-up class record:', e);
          }
        }

        const makeupDateVal = makeupDateParam || resolvedMakeupClass?.makeup_date || location.state?.classDate || res.data?.makeup_date || (res.data?.class_type === 'makeup' ? res.data?.start_date : null);

        if (isMakeupSession && makeupDateVal) {
          const formattedDate = String(makeupDateVal).split('T')[0];
          setFormData(prev => ({ ...prev, classDate: formattedDate }));
          if (resolvedMakeupClass) {
            setClassDetails(prev => ({
              ...prev,
              ...resolvedMakeupClass,
              parent_class_id: classId,
              isMakeup: true,
              makeup_class: resolvedMakeupClass
            }));
          }
        } else if (res.data?.class_day && !location.state?.classDate) {
          const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
          const targetDay = days.indexOf(res.data.class_day.toLowerCase());
          if (targetDay !== -1) {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            
            let bestDate = null;
            let minDiff = Infinity;
            
            // Scan a wide window to find the closest valid class day
            for (let i = -180; i <= 180; i++) {
                const checkDate = new Date(today);
                checkDate.setDate(today.getDate() + i);
                
                if (checkDate.getDay() === targetDay) {
                    const y = checkDate.getFullYear();
                    const m = String(checkDate.getMonth() + 1).padStart(2, '0');
                    const d = String(checkDate.getDate()).padStart(2, '0');
                    const dateStr = `${y}-${m}-${d}`;
                    
                    let valid = true;
                    if (res.data.start_date && dateStr < res.data.start_date) valid = false;
                    if (res.data.end_date && dateStr > res.data.end_date) valid = false;
                    
                    if (valid) {
                        const diff = Math.abs(i);
                        // Tie-breaker: prefer past/present over future
                        const adjustedDiff = i <= 0 ? diff : diff + 0.1; 
                        
                        if (adjustedDiff < minDiff) {
                            minDiff = adjustedDiff;
                            bestDate = dateStr;
                        }
                    }
                }
            }
            
            if (bestDate) {
                setFormData(prev => ({ ...prev, classDate: bestDate }));
            } else {
                // Fallback: If no date found in bounds (e.g. range is too small to contain the day),
                // just pick the closest matching day to the start_date, ignoring end_date.
                const startRef = res.data.start_date ? new Date(res.data.start_date) : new Date();
                const currentDay = startRef.getDay();
                let diff = targetDay - currentDay;
                // Find the first targetDay on or after start_date
                if (diff < 0) diff += 7;
                startRef.setDate(startRef.getDate() + diff);
                
                const y = startRef.getFullYear();
                const m = String(startRef.getMonth() + 1).padStart(2, '0');
                const d = String(startRef.getDate()).padStart(2, '0');
                setFormData(prev => ({ ...prev, classDate: `${y}-${m}-${d}` }));
            }
          }
        }
      } catch (err) {
        console.error("Failed to fetch class details:", err);
      }
    };
    if (classId) fetchClassDetails();
    
    const fetchBeltDetails = async () => {
      try {
        const res = await api.get(`/belts/${beltId}`, { skipGlobalErrorLogging: true });
        const name = res.data?.belt_name || res.data?.name || res.data?.beltName || (res.data?.belt_color ? (res.data.belt_color.toLowerCase().includes('belt') ? res.data.belt_color : `${res.data.belt_color} Belt`) : res.data?.description);
        if (name) {
          setFormData(prev => ({ ...prev, beltName: name }));
        }
      } catch {
        console.warn("Belt details fetch skipped for this role.");
      }
    };
    if (beltId) fetchBeltDetails();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classId, beltId, isTeacher, location.state]);
  
  React.useEffect(() => {
    if (!beltClasses?.length && fetchBeltClasses) {
      fetchBeltClasses();
    }
  }, [beltClasses?.length, fetchBeltClasses]);

  const currentClass = beltClasses?.find(c => String(c.id) === String(classId));
  const classNameStr = currentClass ? (currentClass.class_name || currentClass.name || 'Class') : 'Class';

  React.useEffect(() => {
    const fetchSprints = async () => {
      try {
        const searchParams = new URLSearchParams(location.search);
        const makeupIdParam = searchParams.get('makeup_id') || location.state?.makeupId;
        const storedMakeup = (() => {
          try {
            const keys = [
              classId && `activeMakeup_${classId}`,
              makeupIdParam && `activeMakeup_${makeupIdParam}`,
              classDetails?.parent_class_id && `activeMakeup_${classDetails.parent_class_id}`
            ].filter(Boolean);
            for (const key of keys) {
              const raw = sessionStorage.getItem(key);
              if (raw) return JSON.parse(raw);
            }
          } catch {
            return null;
          }
          return null;
        })();

        // Check if this report is for a Make-up class session
        const isMakeupSession = Boolean(
          searchParams.get('is_makeup') === 'true' ||
          searchParams.has('makeup_id') ||
          searchParams.has('makeup_date') ||
          location.state?.isMakeup ||
          storedMakeup?.isMakeup ||
          classDetails?.class_type === 'makeup' ||
          classDetails?.isMakeup ||
          classDetails?.parent_class_id ||
          location.state?.makeupClass ||
          storedMakeup?.makeupClass
        );

        // Tier 1: Try fetching class sprints
        const endpoint = isTeacher ? `/teacher/belt-classes/${classId}/sprints` : `/belt-classes/${classId}/sprints`;
        const response = await api.get(endpoint, { skipGlobalErrorLogging: true }).catch(() => ({ data: [] }));
        let sprintData = Array.isArray(response.data) ? response.data : [];

        // Tier 2: If empty and class has parent class, query parent class sprints
        const parentId = classDetails?.parent_class_id || storedMakeup?.parent_class_id || storedMakeup?.makeupClass?.parent_class_id;
        if (sprintData.length === 0 && parentId && String(parentId) !== String(classId)) {
          try {
            const parentEndpoint = isTeacher ? `/teacher/belt-classes/${parentId}/sprints` : `/belt-classes/${parentId}/sprints`;
            const parentRes = await api.get(parentEndpoint, { skipGlobalErrorLogging: true }).catch(() => ({ data: [] }));
            if (Array.isArray(parentRes.data) && parentRes.data.length > 0) {
              sprintData = parentRes.data;
            }
          } catch {
            // ignore parent fetch error
          }
        }

        // Tier 3: If still empty, query belt level sprints list
        const effectiveBeltId = beltId || classDetails?.belt_id || classDetails?.beltId || storedMakeup?.beltId || storedMakeup?.makeupClass?.belt_id || location.state?.beltId;
        if (sprintData.length === 0 && effectiveBeltId) {
          try {
            const beltEndpoint = isTeacher ? '/teacher/belts/sprints/list' : '/belts/sprints/list';
            const beltRes = await api.get(beltEndpoint, { params: { belt_id: effectiveBeltId }, skipGlobalErrorLogging: true }).catch(() => ({ data: [] }));
            if (Array.isArray(beltRes.data) && beltRes.data.length > 0) {
              sprintData = beltRes.data;
            }
          } catch {
            // ignore belt sprints fetch error
          }
        }

        // Normalize sprint structure to guarantee consistent sprint_id and lesson_id
        sprintData = sprintData.map(s => {
          const sId = s.sprint_id || s.class_sprint_id || s.id;
          const lessons = (Array.isArray(s.lessons) ? s.lessons : []).map(l => ({
            ...l,
            lesson_id: l.lesson_id || l.class_lesson_id || l.id,
            id: l.lesson_id || l.class_lesson_id || l.id,
            title: l.title || l.lesson_title || l.name || ''
          }));
          return {
            ...s,
            sprint_id: sId,
            id: sId,
            sprint_name: s.sprint_name || s.title || s.sprint_title || s.name || '',
            lessons
          };
        });

        // Gather target selected lesson IDs & sprint IDs for this make-up session
        const targetLessonIdSet = new Set();
        const targetSprintIdSet = new Set();

        const addLessonId = (id) => {
          if (id !== undefined && id !== null && String(id).trim() !== '') {
            targetLessonIdSet.add(String(id));
          }
        };

        const addSprintId = (id) => {
          if (id !== undefined && id !== null && String(id).trim() !== '') {
            targetSprintIdSet.add(String(id));
          }
        };

        const mkClass = location.state?.makeupClass || storedMakeup?.makeupClass;
        const resolvedMakeupId = makeupIdParam || mkClass?.id || mkClass?.makeup_id || (classDetails?.class_type === 'makeup' ? classDetails?.id : null);
        let makeupDetails = null;

        // Fetch make-up class details from server if needed
        if (isMakeupSession && resolvedMakeupId) {
          try {
            const directMkRes = await api.get(`/makeup/${resolvedMakeupId}`, { skipGlobalErrorLogging: true }).catch(() => null);
            if (directMkRes?.data) {
              makeupDetails = directMkRes.data;
            } else {
              const mkEndpoint = isTeacher ? `/teacher/belt-classes/${resolvedMakeupId}` : `/belt-classes/${resolvedMakeupId}`;
              const mkRes = await api.get(mkEndpoint, { skipGlobalErrorLogging: true }).catch(() => null);
              if (mkRes?.data && (mkRes.data.class_id || mkRes.data.id)) {
                makeupDetails = mkRes.data;
              }
            }
          } catch (e) {
            console.warn('Could not fetch makeup class details:', e);
          }
        }

        // Populate targets from storedMakeup
        if (storedMakeup) {
          if (Array.isArray(storedMakeup.lessonIds)) storedMakeup.lessonIds.forEach(addLessonId);
          if (storedMakeup.lessonId) addLessonId(storedMakeup.lessonId);
          if (storedMakeup.sprintId) addSprintId(storedMakeup.sprintId);
          if (storedMakeup.makeupClass) {
            const sm = storedMakeup.makeupClass;
            if (Array.isArray(sm.lesson_ids)) sm.lesson_ids.forEach(addLessonId);
            if (Array.isArray(sm.lessonIds)) sm.lessonIds.forEach(addLessonId);
            if (sm.lesson_id) addLessonId(sm.lesson_id);
            if (sm.lessonId) addLessonId(sm.lessonId);
            if (sm.sprint_id) addSprintId(sm.sprint_id);
            if (sm.sprintId) addSprintId(sm.sprintId);
          }
        }

        if (makeupDetails) {
          if (Array.isArray(makeupDetails.lesson_ids)) makeupDetails.lesson_ids.forEach(addLessonId);
          if (Array.isArray(makeupDetails.lessonIds)) makeupDetails.lessonIds.forEach(addLessonId);
          if (makeupDetails.lesson_id) addLessonId(makeupDetails.lesson_id);
          if (makeupDetails.lessonId) addLessonId(makeupDetails.lessonId);
          if (makeupDetails.current_lesson_id) addLessonId(makeupDetails.current_lesson_id);
          if (makeupDetails.currentLessonId) addLessonId(makeupDetails.currentLessonId);

          if (makeupDetails.sprint_id) addSprintId(makeupDetails.sprint_id);
          if (makeupDetails.sprintId) addSprintId(makeupDetails.sprintId);
          if (makeupDetails.current_sprint_id) addSprintId(makeupDetails.current_sprint_id);
          if (makeupDetails.currentSprintId) addSprintId(makeupDetails.currentSprintId);
        }

        // From location.state
        if (location.state?.lessonIds && Array.isArray(location.state.lessonIds)) {
          location.state.lessonIds.forEach(addLessonId);
        }
        if (location.state?.lessonId) {
          addLessonId(location.state.lessonId);
        }
        if (location.state?.sprintId) {
          addSprintId(location.state.sprintId);
        }

        // From mkClass
        if (mkClass) {
          if (Array.isArray(mkClass.lesson_ids)) mkClass.lesson_ids.forEach(addLessonId);
          if (Array.isArray(mkClass.lessonIds)) mkClass.lessonIds.forEach(addLessonId);
          if (mkClass.lesson_id) addLessonId(mkClass.lesson_id);
          if (mkClass.lessonId) addLessonId(mkClass.lessonId);
          if (mkClass.currentLessonId) addLessonId(mkClass.currentLessonId);
          if (mkClass.current_lesson_id) addLessonId(mkClass.current_lesson_id);

          if (mkClass.sprint_id) addSprintId(mkClass.sprint_id);
          if (mkClass.sprintId) addSprintId(mkClass.sprintId);
          if (mkClass.currentSprintId) addSprintId(mkClass.currentSprintId);
          if (mkClass.current_sprint_id) addSprintId(mkClass.current_sprint_id);
        }

        // From classDetails
        if (classDetails) {
          if (Array.isArray(classDetails.lesson_ids)) classDetails.lesson_ids.forEach(addLessonId);
          if (Array.isArray(classDetails.lessonIds)) classDetails.lessonIds.forEach(addLessonId);
          if (classDetails.lesson_id) addLessonId(classDetails.lesson_id);
          if (classDetails.lessonId) addLessonId(classDetails.lessonId);
          if (classDetails.current_lesson_id) addLessonId(classDetails.current_lesson_id);
          if (classDetails.currentLessonId) addLessonId(classDetails.currentLessonId);

          if (classDetails.sprint_id) addSprintId(classDetails.sprint_id);
          if (classDetails.sprintId) addSprintId(classDetails.sprintId);
          if (classDetails.current_sprint_id) addSprintId(classDetails.current_sprint_id);
          if (classDetails.currentSprintId) addSprintId(classDetails.currentSprintId);

          if (classDetails.makeup_class) {
            const subMk = classDetails.makeup_class;
            if (Array.isArray(subMk.lesson_ids)) subMk.lesson_ids.forEach(addLessonId);
            if (subMk.lesson_id) addLessonId(subMk.lesson_id);
            if (subMk.sprint_id) addSprintId(subMk.sprint_id);
            if (subMk.current_sprint_id) addSprintId(subMk.current_sprint_id);
          }
        }

        // From currentClass from store
        if (currentClass) {
          if (Array.isArray(currentClass.lesson_ids)) currentClass.lesson_ids.forEach(addLessonId);
          if (currentClass.lesson_id) addLessonId(currentClass.lesson_id);
          if (currentClass.current_lesson_id) addLessonId(currentClass.current_lesson_id);
          if (currentClass.sprint_id) addSprintId(currentClass.sprint_id);
          if (currentClass.current_sprint_id) addSprintId(currentClass.current_sprint_id);
        }

        // Parse from notes, class_name, or query if target lesson IDs were not explicitly passed
        const notesOrName = (
          storedMakeup?.notes ||
          storedMakeup?.className ||
          storedMakeup?.makeupClass?.notes ||
          storedMakeup?.makeupClass?.class_name ||
          mkClass?.notes || 
          location.state?.notes || 
          makeupDetails?.notes || 
          makeupDetails?.class_name || 
          makeupDetails?.name || 
          classDetails?.class_name || 
          classDetails?.notes ||
          mkClass?.name || 
          ''
        );

        if (notesOrName && sprintData.length > 0) {
          // Identify which sprint is mentioned in notes or name
          let foundSprintInNotes = null;
          sprintData.forEach((sprint, sIdx) => {
            const sId = String(sprint.sprint_id || sprint.id);
            const sprintSeq = sprint.sequence || sprint.sprint_number || sIdx + 1;
            const sprintTitle = (sprint.sprint_name || sprint.title || sprint.sprint_title || '').trim();
            const seqMatch = sprintSeq && new RegExp(`\\bSprint\\s*${sprintSeq}\\b`, 'i').test(notesOrName);
            const titleMatch = sprintTitle.length > 5 && notesOrName.toLowerCase().includes(sprintTitle.toLowerCase());
            if (seqMatch || titleMatch) {
              addSprintId(sId);
              if (!foundSprintInNotes) foundSprintInNotes = sprint;
            }
          });

          // Identify which lessons are mentioned (e.g. "L1:", "Lesson 1:", "L1 ", "Lesson 1")
          const missedLessonNums = new Set();
          const lessonRegex = /\b(?:L|Lesson)\s*:?\s*(\d+)/gi;
          let match;
          while ((match = lessonRegex.exec(notesOrName)) !== null) {
            missedLessonNums.add(parseInt(match[1], 10));
          }

          // Match lessons strictly within the target sprint(s)
          sprintData.forEach((sprint) => {
            const sId = String(sprint.sprint_id || sprint.id);
            const isTargetSprint = targetSprintIdSet.size > 0 
              ? targetSprintIdSet.has(sId)
              : (!foundSprintInNotes || String(foundSprintInNotes.sprint_id || foundSprintInNotes.id) === sId);

            if (!isTargetSprint) return;

            (sprint.lessons || []).forEach((l, lIdx) => {
              const lId = String(l.lesson_id || l.id);
              const lNum = l.sequence || lIdx + 1;
              const titleSnippet = (l.title || l.lesson_title || '').trim();
              if (
                missedLessonNums.has(Number(lNum)) ||
                notesOrName.includes(`L${lNum}:`) ||
                notesOrName.includes(`L${lNum} `) ||
                notesOrName.includes(`Lesson ${lNum}:`) ||
                notesOrName.includes(`Lesson ${lNum} `) ||
                (titleSnippet.length > 5 && notesOrName.toLowerCase().includes(titleSnippet.toLowerCase()))
              ) {
                addLessonId(lId);
                addSprintId(sId);
              }
            });
          });
        }

        // Filter or synthesize curriculum for make-up sessions
        if (isMakeupSession) {
          // If no target sprint or lesson was identified yet, fallback to class current sprint or first sprint
          if (targetSprintIdSet.size === 0 && targetLessonIdSet.size === 0 && sprintData.length > 0) {
            const activeSprintId = (
              classDetails?.current_sprint_id ||
              classDetails?.sprint_id ||
              makeupDetails?.current_sprint_id ||
              makeupDetails?.sprint_id ||
              currentClass?.current_sprint_id ||
              currentClass?.sprint_id ||
              sprintData[0]?.sprint_id ||
              sprintData[0]?.id
            );
            if (activeSprintId) {
              addSprintId(activeSprintId);
            }
          }

          if (sprintData.length > 0) {
            const matchedSprints = sprintData
              .filter(sprint => {
                const sId = String(sprint.sprint_id || sprint.id || '');
                if (targetSprintIdSet.size > 0 && targetSprintIdSet.has(sId)) {
                  return true;
                }
                const sSeq = sprint.sequence || sprint.sprint_number;
                if (sSeq && targetSprintIdSet.has(String(sSeq))) {
                  return true;
                }
                return (sprint.lessons || []).some(l => {
                  const lId = String(l.lesson_id || l.id || '');
                  return targetLessonIdSet.has(lId);
                });
              })
              .map(sprint => {
                const allLessons = sprint.lessons || [];
                let filteredLessons = allLessons;

                if (targetLessonIdSet.size > 0) {
                  const matchedLessons = allLessons.filter(l => {
                    const lId = String(l.lesson_id || l.id || '');
                    return targetLessonIdSet.has(lId);
                  });
                  if (matchedLessons.length > 0) {
                    filteredLessons = matchedLessons;
                  }
                }

                return {
                  ...sprint,
                  is_reported: false,
                  lessons: filteredLessons.map(l => ({ ...l, pre_selected: true, is_reported: false }))
                };
              })
              .filter(sprint => 
                (sprint.lessons && sprint.lessons.length > 0) || 
                (targetSprintIdSet.has(String(sprint.sprint_id || sprint.id || '')) && (!sprint.lessons || sprint.lessons.length === 0))
              );

            if (matchedSprints.length > 0) {
              sprintData = matchedSprints;
            } else if (sprintData.length > 0) {
              // If ID matching missed due to ID format mismatch, use the first sprint
              sprintData = [{
                ...sprintData[0],
                is_reported: false,
                lessons: (sprintData[0].lessons || []).map(l => ({ ...l, pre_selected: true, is_reported: false }))
              }];
            }
          }

          // If sprintData is STILL empty, synthesize from notesOrName or make-up selection
          if (sprintData.length === 0) {
            let parsedSprintName = '';
            let parsedLessons = [];

            if (notesOrName) {
              // Extract missed portion: e.g. "Sprint 1: Introduction to Solar System — L1: Planets Overview"
              const missedPart = notesOrName.includes('Missed:')
                ? notesOrName.split('Missed:')[1].trim()
                : notesOrName.replace(/^Make-up:\s*[^—–-]+[—–-]\s*/i, '').trim();

              const parts = missedPart.split(/\s*[—–]\s*|\s*--\s*/);
              if (parts.length >= 2) {
                parsedSprintName = parts[0].trim();
                const lessonTokens = parts.slice(1).join(' ').split(/,\s*/);
                parsedLessons = lessonTokens.map((tok, idx) => {
                  const seqMatch = tok.match(/(?:L|Lesson)\s*(\d+):?\s*(.*)/i);
                  const seq = seqMatch ? parseInt(seqMatch[1], 10) : idx + 1;
                  const lTitle = seqMatch && seqMatch[2] ? seqMatch[2].trim() : tok.trim();
                  return {
                    lesson_id: Array.from(targetLessonIdSet)[idx] || `makeup_lesson_${seq}`,
                    id: Array.from(targetLessonIdSet)[idx] || `makeup_lesson_${seq}`,
                    title: lTitle || `Lesson ${seq}`,
                    sequence: seq,
                    pre_selected: true,
                    is_reported: false
                  };
                });
              } else if (parts.length === 1 && parts[0].trim()) {
                parsedSprintName = parts[0].trim();
                parsedLessons = [{
                  lesson_id: Array.from(targetLessonIdSet)[0] || 'makeup_lesson_1',
                  id: Array.from(targetLessonIdSet)[0] || 'makeup_lesson_1',
                  title: parsedSprintName,
                  sequence: 1,
                  pre_selected: true,
                  is_reported: false
                }];
              }
            }

            if (!parsedSprintName) {
              parsedSprintName = 'Make-up Session Curriculum';
              parsedLessons = [{
                lesson_id: Array.from(targetLessonIdSet)[0] || 'makeup_lesson_1',
                id: Array.from(targetLessonIdSet)[0] || 'makeup_lesson_1',
                title: 'Make-up Lesson Content',
                sequence: 1,
                pre_selected: true,
                is_reported: false
              }];
            }

            sprintData = [{
              sprint_id: Array.from(targetSprintIdSet)[0] || 'makeup_sprint_1',
              id: Array.from(targetSprintIdSet)[0] || 'makeup_sprint_1',
              sprint_name: parsedSprintName,
              sequence: 1,
              is_reported: false,
              lessons: parsedLessons
            }];
          }
        }

        setSprints(sprintData);

        // For make-up sessions, unblock curriculum lessons from usedLessonIds so they are freely selectable
        // and auto-select the make-up sprint / lessons in formData and pre-populate reportTitle
        if (isMakeupSession) {
          const makeUpLessonIds = [];
          const autoSelections = [];
          sprintData.forEach((sprint, sIdx) => {
            const sprintSeq = sprint.sequence || sprint.sprint_number || sIdx + 1;
            const sName = sprint.sprint_name || sprint.title || sprint.sprint_title || 'Unnamed Sprint';
            const sprintBase = sName.startsWith('Sprint') ? sName : `Sprint ${sprintSeq}: ${sName}`;
            const sId = sprint.sprint_id || sprint.id;
            const hasLessons = sprint.lessons && sprint.lessons.length > 0;
            if (hasLessons) {
              sprint.lessons.forEach((lesson, lIdx) => {
                const lid = lesson.lesson_id || lesson.id;
                makeUpLessonIds.push(lid);
                autoSelections.push({
                  id: lid,
                  sprint_id: sId,
                  sprint: sprintBase,
                  lessonText: `Lesson ${lesson.sequence || lIdx + 1}: ${lesson.title || lesson.lesson_title || 'Unnamed Lesson'}`
                });
              });
            } else if (sId) {
              makeUpLessonIds.push(sId);
              autoSelections.push({
                id: sId,
                sprint_id: sId,
                sprint: sprintBase,
                lessonText: sprintBase
              });
            }
          });

          if (makeUpLessonIds.length > 0) {
            setUsedLessonIds(prev => {
              const next = new Set(prev);
              makeUpLessonIds.forEach(id => next.delete(id));
              return next;
            });
          }

          // Pre-populate formData with auto-selected lessons and default report title
          setFormData(prev => {
            const updates = {};
            if (!prev.selectedLessons || prev.selectedLessons.length === 0) {
              if (autoSelections.length > 0) {
                updates.selectedLessons = autoSelections;
              }
            }
            if (!prev.reportTitle?.trim() && sprintData.length > 0) {
              const firstSprint = sprintData[0];
              const sTitle = (firstSprint.sprint_name || firstSprint.title || '').trim();
              if (sTitle) {
                const cleanTitle = sTitle.replace(/^Sprint\s*\d+\s*:\s*/i, '');
                updates.reportTitle = cleanTitle || sTitle;
              }
            }
            return Object.keys(updates).length > 0 ? { ...prev, ...updates } : prev;
          });
        }
      } catch (err) {
        console.error("Failed to fetch sprints:", err);
      } finally {
        setLoadingSprints(false);
      }
    };
    fetchSprints();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classId, campusId, isTeacher, classDetails, location.state, formData.classDate]);

  React.useEffect(() => {
    if (classId && campusId && currentStep === 2) {
      const fetchStudents = async () => {
        setIsLoadingStudents(true);
        try {
          let mapped = [];
          if (isMakeupSession) {
            const currentParams = new URLSearchParams(location.search);
            const resolvedMkId = currentParams.get('makeup_id') || location.state?.makeupId || location.state?.makeupClass?.id || location.state?.makeupClass?.makeup_id || storedMakeup?.makeupId;
            const allMkIds = Array.from(new Set([
              resolvedMkId,
              ...(Array.isArray(location.state?.makeupIds) ? location.state.makeupIds : []),
              ...(Array.isArray(location.state?.makeupClass?.makeup_ids) ? location.state.makeupClass.makeup_ids : []),
              ...(Array.isArray(storedMakeup?.makeupIds) ? storedMakeup.makeupIds : []),
              ...(Array.isArray(storedMakeup?.makeup_ids) ? storedMakeup.makeup_ids : [])
            ].filter(Boolean)));

            let mkStudents = [];
            if (allMkIds.length > 0) {
              const resList = await Promise.all(
                allMkIds.map(mId =>
                  api.get(`/makeup/${mId}/students`, { skipGlobalErrorLogging: true }).catch(() => null)
                )
              );
              const seenIds = new Set();
              resList.forEach(res => {
                if (Array.isArray(res?.data)) {
                  res.data.forEach(s => {
                    const id = String(s.student_id || s.id || '').trim();
                    if (id && !seenIds.has(id)) {
                      seenIds.add(id);
                      mkStudents.push(s);
                    }
                  });
                }
              });
            }

            if (mkStudents.length > 0) {
              mapped = mkStudents.map(s => ({
                ...s,
                id: s.student_id || s.id,
                name: `${s.first_name || ''} ${s.last_name || ''}`.trim() || s.name || 'Unknown Student',
              }));
            }

            // Also incorporate stored makeup students / student_ids if any were missing from API
            const rawStoredIds = location.state?.student_ids || location.state?.studentIds || location.state?.makeupClass?.student_ids ||
              storedMakeup?.student_ids || storedMakeup?.studentIds || (storedMakeup?.students || []).map(st => st.id || st.student_id);

            if (rawStoredIds && rawStoredIds.length > 0) {
              const targetIds = Array.from(new Set((rawStoredIds || []).map(String).filter(Boolean)));
              const cachedStudents = useDataStore.getState().students || [];
              const existingMappedIds = new Set(mapped.map(s => String(s.id)));

              targetIds.forEach(id => {
                if (!existingMappedIds.has(String(id))) {
                  const found = cachedStudents.find(st => String(st.id || st.student_id) === String(id)) || (storedMakeup?.students || []).find(st => String(st.id || st.student_id) === String(id));
                  mapped.push({
                    id,
                    name: found ? (`${found.first_name || ''} ${found.last_name || ''}`.trim() || found.name) : 'Student',
                  });
                  existingMappedIds.add(String(id));
                }
              });
            }
          }

          if (mapped.length === 0 && isTeacher) {
            const studentRes = await api.get(`/teacher/belt-classes/${classId}/students`, { skipGlobalErrorLogging: true }).catch(() => ({ data: [] }));
            const studentData = Array.isArray(studentRes.data) ? studentRes.data : [];
            mapped = studentData.map(s => ({
              ...s,
              id: s.student_id,
              name: `${s.first_name || ''} ${s.last_name || ''}`.trim() || 'Unknown Student',
            }));
          } else if (mapped.length === 0) {
            const response = await api.get('/belt-enrollments', { params: { class_id: classId, date: formData.classDate }, skipGlobalErrorLogging: true }).catch(() => ({ data: [] }));
            const enrollData = Array.isArray(response.data) ? response.data : [];
            const filteredEnrollData = enrollData.filter(e => String(e.class_id) === String(classId));
            const enrolledIds = new Set(filteredEnrollData.map(e => e.student_id));
            
            const campusRes = await api.get('/students/by-campuses', { params: { campus_ids: campusId, limit: 1000 }, skipGlobalErrorLogging: true }).catch(() => ({ data: [] }));
            const campusData = campusRes.data?.students || (Array.isArray(campusRes.data) ? campusRes.data : []);
            
            campusData.forEach(s => {
              if (enrolledIds.has(s.student_id)) {
                mapped.push({
                  ...s,
                  id: s.student_id,
                  name: `${s.first_name || ''} ${s.last_name || ''}`.trim() || 'Unknown Student',
                });
              }
            });
          }
          
          let attendanceMap = {};
          try {
            const attDate = formData.classDate;
            const currentParams = new URLSearchParams(location.search);
            const resolvedMkId = currentParams.get('makeup_id') || location.state?.makeupId || location.state?.makeupClass?.id || location.state?.makeupClass?.makeup_id || storedMakeup?.makeupId || (isMakeupSession ? classId : null);

            let attRows = [];
            if (isMakeupSession && resolvedMkId) {
              const mkAttRes = await api.get(`/makeup/${resolvedMkId}/attendance`, { params: { attendance_date: attDate }, skipGlobalErrorLogging: true }).catch(() => null);
              if (Array.isArray(mkAttRes?.data)) {
                attRows = mkAttRes.data;
              }
            }

            if (attRows.length === 0) {
              const attEndpoint = isTeacher ? `/teacher/belt-classes/${classId}/attendance` : `/belt-classes/${classId}/attendance`;
              const attRes = await api.get(attEndpoint, { params: { attendance_date: attDate }, skipGlobalErrorLogging: true }).catch(() => ({ data: [] }));
              attRows = Array.isArray(attRes.data) ? attRes.data : [];
            }

            if (attRows.length > 0) {
              attRows.forEach(row => {
                attendanceMap[String(row.student_id || row.id)] = row.is_present;
              });
            }
          } catch(err) {
             console.warn("Failed to fetch attendance:", err);
          }
          
          setStudents(mapped);
          
          let presentIds = [];
          let absentIds = [];
          if (Object.keys(attendanceMap).length > 0) {
            presentIds = mapped.filter(s => attendanceMap[String(s.id)] === true).map(s => s.id);
            absentIds = mapped.filter(s => attendanceMap[String(s.id)] === false).map(s => s.id);
          }
          setSelectedStudentsList(presentIds);
          setAbsentStudentsList(absentIds);
        } catch {
          // ignore
        } finally {
          setIsLoadingStudents(false);
        }
      };
      fetchStudents();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classId, campusId, isTeacher, currentStep, formData.classDate]);

  React.useEffect(() => {
    if (!sprints.length || formData.selectedLessons.length === 0) return;
    if (editReportId && reportPopulatedRef.current) return;
    
    const allLessons = [];
    sprints.forEach(s => {
      if (s.lessons) {
        s.lessons.forEach(l => allLessons.push({ 
          ...l, 
          sprintName: s.title || s.sprint_title || s.sprint_name || 'Unnamed Sprint' 
        }));
      }
    });

    if (allLessons.length === 0) return;

    const selectedIndices = formData.selectedLessons.map(sl => allLessons.findIndex(l => l.lesson_id === sl.id)).filter(i => i !== -1);
    if (selectedIndices.length === 0) return;
    
    const maxIndex = Math.max(...selectedIndices);
    
    const maxSelectedLessonId = allLessons[maxIndex].lesson_id || allLessons[maxIndex].id;
    const maxSelectedLesson = formData.selectedLessons.find(sl => sl.id === maxSelectedLessonId);
    const isHalf = maxSelectedLesson?.lessonText?.includes('(Half)');
    
    const nextLessons = [];
    if (isHalf) {
      nextLessons.push({ ...allLessons[maxIndex], isSecondHalf: true, fallbackSeq: maxIndex + 1 });
      if (maxIndex + 1 < allLessons.length) nextLessons.push({ ...allLessons[maxIndex + 1], fallbackSeq: maxIndex + 2 });
    } else {
      if (maxIndex + 1 < allLessons.length) nextLessons.push({ ...allLessons[maxIndex + 1], fallbackSeq: maxIndex + 2 });
      if (maxIndex + 2 < allLessons.length) nextLessons.push({ ...allLessons[maxIndex + 2], fallbackSeq: maxIndex + 3 });
    }
    
    if (nextLessons.length > 0) {
      let previewText = '';
      let currentSprint = '';
      nextLessons.forEach((l) => {
        if (l.sprintName !== currentSprint) {
           previewText += (currentSprint ? '\n\n' : '') + l.sprintName + ':\n';
           currentSprint = l.sprintName;
        }
        previewText += `- Lesson ${l.sequence || l.fallbackSeq}: ${l.title || l.lesson_title || 'Unnamed Lesson'}${l.isSecondHalf ? ' (Second Half)' : ''}\n`;
      });
      previewText = previewText.trim();
      
      setTimeout(() => setGeneratedPreview(previewText), 0);

      if (formData.nextWeekPreview === '' || formData.nextWeekPreview === generatedPreview || formData.nextWeekPreview === 'End of curriculum reached.') {
        setTimeout(() => setFormData(prev => ({ ...prev, nextWeekPreview: previewText })), 0);
      }
    } else {
      setTimeout(() => setGeneratedPreview('End of curriculum reached.'), 0);
      if (formData.nextWeekPreview === '' || formData.nextWeekPreview === generatedPreview) {
        setTimeout(() => setFormData(prev => ({ ...prev, nextWeekPreview: 'End of curriculum reached.' })), 0);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.selectedLessons, sprints]);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
  const handleImageChange = async (e) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const files = Array.from(e.target.files);
    const uploaded = [];
    for (const f of files) {
      // Optimistically show a local preview while uploading
      const previewUrl = URL.createObjectURL(f);
      const fileInfo = { url: previewUrl, type: f.type, name: f.name, size: (f.size / 1024).toFixed(1) + ' KB' };
      setImages(prev => [...prev, { ...fileInfo, uploading: true }]);
      try {
        const formDataUpload = new FormData();
        formDataUpload.append('file', f);
        const res = await api.post('/teacher/upload', formDataUpload);
        const serverUrl = res.data?.url || res.data?.file_url;
        // Replace the blob preview with the real server URL
        setImages(prev => prev.map(img =>
          img.url === previewUrl ? { ...fileInfo, url: serverUrl } : img
        ));
        uploaded.push({ ...fileInfo, url: serverUrl });
      } catch (err) {
        console.error('Image upload failed:', err);
        // Remove the failed preview
        setImages(prev => prev.filter(img => img.url !== previewUrl));
      }
    }
    // Reset the file input so the same file can be selected again
    e.target.value = '';
  };
  const removeImage = (index) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };
  

  const nextStep = () => {
    let newErrors = {};
    if (currentStep === 1) {
      if (!formData.reportTitle.trim()) {
        newErrors.reportTitle = 'Please enter a Report Title before continuing.';
      }
      if (!isMakeupSession && formData.selectedLessons.length === 0) {
        newErrors.selectedLessons = 'Please select at least one lesson.';
      }
      if (usedDates.has(formData.classDate)) {
        newErrors.classDate = 'A report for this date already exists.';
      }

      // Ensure make-up class report can only be created on the scheduled make-up day
      const scheduledMakeupDate = location.state?.makeupDate || location.state?.classDate || classDetails?.makeup_date || (classDetails?.class_type === 'makeup' ? classDetails?.start_date : null);
      if (isMakeupSession && scheduledMakeupDate) {
        const expectedDate = String(scheduledMakeupDate).split('T')[0];
        if (formData.classDate !== expectedDate) {
          newErrors.classDate = `Make-up class reports can only be created for the scheduled make-up date (${expectedDate}).`;
        }
      }
    } else if (currentStep === 2) {
       if (selectedStudentsList.length + absentStudentsList.length < students.length) {
         newErrors.attendance = 'Please mark attendance (Present or Absent) for all students before continuing.';
       }
    } else if (currentStep === 3) {
      if (formData.lessonSummary.trim().length < 200) {
        newErrors.lessonSummary = 'Lesson Summary must be at least 200 characters long.';
      }
    } else if (currentStep === 4) {
      if (!formData.projectCompleted.trim()) {
        newErrors.projectCompleted = 'Activity Completed is required.';
      }
      if (!formData.instructorNotes.trim()) {
        newErrors.instructorNotes = 'Instructor Notes are required.';
      }
    } else if (currentStep === 5) {
      // Activity media is optional now
    }
    
    setValidationErrors(newErrors);
    
    if (Object.keys(newErrors).length === 0) {
      if (currentStep < steps.length) setCurrentStep(s => s + 1); 
    }
  };
  const prevStep = () => { if (currentStep > 1) setCurrentStep(s => s - 1); };
  
  const autoSaveReport = async (fieldName = null, fieldValue = null) => {
    // Only auto-save if we have the minimum basics for a draft
    if (!formData.classDate || !formData.reportTitle?.trim() || (!isMakeupSession && formData.selectedLessons.length === 0)) return;
    if (isPublishing || isAutoSavingRef.current) return;
    
    isAutoSavingRef.current = true;
    try {
      const backendPayload = { 
        campus_id: campusId || "string",
        class_id: classId || "string",
        summary: formData.lessonSummary,
        whats_coming_next: formData.nextWeekPreview,
        next_class_date: formData.classDate,
        moments: [],
        beltName: formData.beltName,
        classDate: formData.classDate,
        reportTitle: formData.reportTitle,
        selectedLessons: formData.selectedLessons,
        selected_lessons: formData.selectedLessons,
        lessonSummary: formData.lessonSummary,
        highlights: formData.highlights.filter(h => h.title.trim() && h.description.trim()),
        keyConcepts: '',
        projectCompleted: formData.projectCompleted,
        instructorNotes: formData.instructorNotes || `${formData.teacherNotesBehavior} ${formData.teacherNotesPerformance} ${formData.teacherNotesAchievements} ${formData.teacherNotesImprovements}`,
        attendance_present: selectedStudentsList.length,
        attendance_total: students.length > 0 ? students.length : 0,
        behavior_observations: formData.teacherNotesBehavior,
        learning_insights: formData.teacherNotesPerformance,
        special_achievements: formData.teacherNotesAchievements,
        areas_for_improvement: formData.teacherNotesImprovements,
        announcements: formData.parentCommAnnouncement,
        upcoming_events: formData.parentCommUpcoming,
        nextWeekPreview: formData.nextWeekPreview,
        homeworkTitle: formData.homeworkTitle,
        homeworkDueDate: formData.homeworkDueDate || null,
        homeworkInstructions: formData.homeworkInstructions,
        parentCommAnnouncement: formData.parentCommAnnouncement,
        parentCommUpcoming: formData.parentCommUpcoming,
        mediaFiles: images 
      };

      const resolvedMakeupId = searchParams.get('makeup_id') || location.state?.makeupId || storedMakeup?.makeupId || (isMakeupSession ? classId : null);

      if (isMakeupSession && resolvedMakeupId) {
        // Post directly to dedicated /makeup/{makeup_id}/reports
        const mkRes = await api.post(`/makeup/${resolvedMakeupId}/reports`, backendPayload, { skipGlobalErrorLogging: true }).catch(() => null);
        if (mkRes?.data && (mkRes.data.id || mkRes.data.weekly_report_id)) {
          const newId = mkRes.data.id || mkRes.data.weekly_report_id;
          reportPopulatedRef.current = true;
          setEditReportId(newId);
          setExistingReports(prev => [...prev, { ...backendPayload, id: newId, weekly_report_id: newId }]);
          return;
        }
      }

      if (editReportId && fieldName) {
        const patchPayload = { [fieldName]: fieldValue };
        const exists = existingReports.some(r => (r.id || r.weekly_report_id) === editReportId);
        if (exists) {
          const endpoint = isTeacher ? `/teacher/belt-classes/${classId}/weekly-reports/${editReportId}` : `/belt-weekly-reports/${editReportId}`;
          await api.patch(endpoint, patchPayload, { skipGlobalErrorLogging: true }).catch(async (err) => {
            if (err.response?.status === 404 || err.response?.status === 405) {
              const createEndpoint = isTeacher ? `/teacher/belt-classes/${classId}/weekly-reports` : '/belt-weekly-reports';
              const res = await api.post(createEndpoint, backendPayload, { skipGlobalErrorLogging: true }).catch(() => null);
              if (res?.data) {
                const newId = res.data.id || res.data.weekly_report_id;
                if (newId) setEditReportId(newId);
              }
            }
          });
        } else {
          const createEndpoint = isTeacher ? `/teacher/belt-classes/${classId}/weekly-reports` : '/belt-weekly-reports';
          const res = await api.post(createEndpoint, backendPayload, { skipGlobalErrorLogging: true }).catch(() => null);
          if (res?.data) {
            const newId = res.data.id || res.data.weekly_report_id;
            if (newId) setEditReportId(newId);
          }
        }
        return;
      }

      if (editReportId) {
        const exists = existingReports.some(r => (r.id || r.weekly_report_id) === editReportId);
        if (exists) {
          const endpoint = isTeacher ? `/teacher/belt-classes/${classId}/weekly-reports/${editReportId}` : `/belt-weekly-reports/${editReportId}`;
          await api.put(endpoint, backendPayload, { skipGlobalErrorLogging: true }).catch(async (err) => {
            if (err.response?.status === 404 || err.response?.status === 405) {
              const createEndpoint = isTeacher ? `/teacher/belt-classes/${classId}/weekly-reports` : '/belt-weekly-reports';
              const res = await api.post(createEndpoint, backendPayload, { skipGlobalErrorLogging: true }).catch(() => null);
              if (res?.data) {
                const newId = res.data.id || res.data.weekly_report_id;
                if (newId) setEditReportId(newId);
              }
            }
          });
        } else {
          const createEndpoint = isTeacher ? `/teacher/belt-classes/${classId}/weekly-reports` : '/belt-weekly-reports';
          const res = await api.post(createEndpoint, backendPayload, { skipGlobalErrorLogging: true }).catch(() => null);
          if (res?.data && (res.data.id || res.data.weekly_report_id)) {
            const newId = res.data.id || res.data.weekly_report_id;
            setEditReportId(newId);
            setExistingReports(prev => [...prev, { ...backendPayload, id: newId, weekly_report_id: newId }]);
          }
        }
      } else {
        const endpoint = isTeacher ? `/teacher/belt-classes/${classId}/weekly-reports` : '/belt-weekly-reports';
        const res = await api.post(endpoint, backendPayload, { skipGlobalErrorLogging: true });
        if (res.data && (res.data.id || res.data.weekly_report_id)) {
           const newId = res.data.id || res.data.weekly_report_id;
           reportPopulatedRef.current = true;
           setEditReportId(newId);
           setExistingReports(prev => [...prev, { ...backendPayload, id: newId, weekly_report_id: newId }]);
        }
      }
    } catch (error) {
      console.error("Auto-save failed:", error);
    } finally {
      isAutoSavingRef.current = false;
    }
  };

  const handleSave = async () => {
    if (isPublishing) return;
    if (images.some(img => typeof img === 'string' ? img.startsWith('blob:') : img.url?.startsWith('blob:'))) {
      alert("Please wait a moment for all photos to finish uploading before saving.");
      return;
    }
    if (isAutoSavingRef.current) {
        // Wait a moment in case an autosave is currently creating the report ID
        await new Promise(resolve => setTimeout(resolve, 500));
    }
    setIsPublishing(true);
    try {
      const backendPayload = { 
        campus_id: campusId || "string",
        class_id: classId || "string",
        summary: formData.lessonSummary,
        whats_coming_next: formData.nextWeekPreview,
        next_class_date: formData.classDate,
        moments: [],
        beltName: formData.beltName,
        classDate: formData.classDate,
        reportTitle: formData.reportTitle,
        selectedLessons: formData.selectedLessons,
        selected_lessons: formData.selectedLessons,
        lessonSummary: formData.lessonSummary,
        highlights: formData.highlights.filter(h => h.title.trim() && h.description.trim()),
        keyConcepts: '',
        projectCompleted: formData.projectCompleted,
        instructorNotes: formData.instructorNotes || `${formData.teacherNotesBehavior} ${formData.teacherNotesPerformance} ${formData.teacherNotesAchievements} ${formData.teacherNotesImprovements}`,
        attendance_present: selectedStudentsList.length,
        attendance_total: students.length > 0 ? students.length : 0,
        behavior_observations: formData.teacherNotesBehavior,
        learning_insights: formData.teacherNotesPerformance,
        special_achievements: formData.teacherNotesAchievements,
        areas_for_improvement: formData.teacherNotesImprovements,
        announcements: formData.parentCommAnnouncement,
        upcoming_events: formData.parentCommUpcoming,
        nextWeekPreview: formData.nextWeekPreview,
        homeworkTitle: formData.homeworkTitle,
        homeworkDueDate: formData.homeworkDueDate || null,
        homeworkInstructions: formData.homeworkInstructions,
        parentCommAnnouncement: formData.parentCommAnnouncement,
        parentCommUpcoming: formData.parentCommUpcoming,
        mediaFiles: images 
      };

      const resolvedMakeupId = searchParams.get('makeup_id') || location.state?.makeupId || storedMakeup?.makeupId || (isMakeupSession ? classId : null);

      if (isMakeupSession && resolvedMakeupId) {
        // Always try dedicated /makeup/{makeup_id}/reports first
        const mkRes = await api.post(`/makeup/${resolvedMakeupId}/reports`, backendPayload, { skipGlobalErrorLogging: true }).catch(() => null);
        if (mkRes?.data) {
          const newId = mkRes.data.id || mkRes.data.weekly_report_id;
          if (newId) {
            setEditReportId(newId);
            setExistingReports(prev => [...prev, { ...backendPayload, id: newId, weekly_report_id: newId }]);
          }
        }
      }

      if (editReportId) {
        const exists = existingReports.some(r => (r.id || r.weekly_report_id) === editReportId);
        if (exists) {
          const endpoint = isTeacher ? `/teacher/belt-classes/${classId}/weekly-reports/${editReportId}` : `/belt-weekly-reports/${editReportId}`;
          await api.put(endpoint, backendPayload, { skipGlobalErrorLogging: true }).catch(async (err) => {
            if (err.response?.status === 404 || err.response?.status === 405) {
              const createEndpoint = isTeacher ? `/teacher/belt-classes/${classId}/weekly-reports` : '/belt-weekly-reports';
              const res = await api.post(createEndpoint, backendPayload);
              if (res?.data) {
                const newId = res.data.id || res.data.weekly_report_id;
                if (newId) {
                  setEditReportId(newId);
                  setExistingReports(prev => [...prev, { ...backendPayload, id: newId, weekly_report_id: newId }]);
                }
              }
            } else {
              throw err;
            }
          });
        } else {
          const endpoint = isTeacher ? `/teacher/belt-classes/${classId}/weekly-reports` : '/belt-weekly-reports';
          const res = await api.post(endpoint, backendPayload);
          if (res?.data) {
            const newId = res.data.id || res.data.weekly_report_id;
            if (newId) {
              setEditReportId(newId);
              setExistingReports(prev => [...prev, { ...backendPayload, id: newId, weekly_report_id: newId }]);
            }
          }
        }
      } else if (!isMakeupSession) {
        const endpoint = isTeacher ? `/teacher/belt-classes/${classId}/weekly-reports` : '/belt-weekly-reports';
        const res = await api.post(endpoint, backendPayload);
        if (res?.data) {
          const newId = res.data.id || res.data.weekly_report_id;
          if (newId) {
            setEditReportId(newId);
            setExistingReports(prev => [...prev, { ...backendPayload, id: newId, weekly_report_id: newId }]);
          }
        }
      }


      setModalConfig({
        open: true,
        title: 'Report Saved',
        message: 'The weekly report has been successfully saved. You can now share it with parents from the reports list.',
        type: 'success'
      });
    } catch (error) {
      console.error("Error saving belt report:", error);
      const detailMsg = error.response?.data?.detail || error.response?.data?.message || JSON.stringify(error.response?.data);
      setModalConfig({
        open: true,
        title: 'Save Failed',
        message: "Failed to save: " + (detailMsg || error.message),
        type: 'error'
      });
    } finally {
      setIsPublishing(false);
    }
  };



  const inp = "w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:border-[#1865F2] focus:ring-1 focus:ring-[#1865F2] font-semibold text-sm outline-none transition-all";
  const lbl = "block text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1";

  // ── Multi-step form ──────────────────────────────────────────────────────
  return (
    <div className="min-h-screen flex-1 flex flex-col font-sans gap-4 p-6 md:p-8 bg-gradient-to-br from-slate-50 via-blue-50/10 to-slate-50">
      {/* Top bar */}
      <div className="flex items-center justify-between shrink-0">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-slate-400 hover:text-slate-700 font-bold text-sm transition-colors">
          <ArrowLeft className="w-4 h-4" /> Cancel
        </button>
        <div className="flex flex-col items-center">
          <h1 className="text-xl font-black text-slate-900 tracking-tight">Create Weekly Report</h1>
          <div className="flex items-center gap-1.5 text-[11px] font-bold mt-0.5 text-[#1865F2]">
            {classNameStr}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={currentStep === 8 ? handleSave : nextStep}
            disabled={isPublishing || (currentStep === 1 && usedDates.has(formData.classDate)) || (currentStep === 8 && images.some(img => typeof img === 'string' ? img.startsWith('blob:') : img.url?.startsWith('blob:')))}
            className={`flex items-center gap-2 px-5 py-2 text-sm font-black rounded-xl shadow-sm transition-all bg-[#1865F2] text-white hover:bg-blue-700 disabled:opacity-50`}
          >
            {isPublishing ? <Loader2 className="w-4 h-4 animate-spin" /> : currentStep === 8 ? <><Send className="w-3.5 h-3.5" /> Save Report</> : <>Next <ChevronRight className="w-3.5 h-3.5" /></>}
          </button>
        </div>
      </div>

      {/* Stepper */}
      <div className="max-w-2xl mx-auto w-full shrink-0 mb-2 mt-4">
        <div className="flex items-center justify-between relative">
          <div className="absolute left-0 top-[18px] w-full h-0.5 bg-slate-100" />
          <div className="absolute left-0 top-[18px] h-0.5 bg-[#1865F2] transition-all duration-500" style={{ width: `${((currentStep - 1) / (steps.length - 1)) * 100}%` }} />
          {steps.map(step => {
            const done = step.id < currentStep;
            const cur = step.id === currentStep;
            return (
              <div key={step.id} className="relative z-10 flex flex-col items-center gap-1">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center font-black text-xs border-2 transition-all duration-300
                  ${done ? 'bg-[#1865F2] border-[#1865F2] text-white' : cur ? 'bg-white border-[#1865F2] text-[#1865F2] shadow-[0_0_0_3px_rgba(24,101,242,0.1)]' : 'bg-white border-slate-200 text-slate-400'}`}>
                  {done ? <Check className="w-4 h-4 stroke-[3px]" /> : step.id}
                </div>
                <span className={`text-[8px] uppercase tracking-widest font-black ${cur || done ? 'text-slate-700' : 'text-slate-400'}`}>{step.name}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Form card */}
      <div onBlur={(e) => {
         if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
            autoSaveReport(e.target.name, e.target.value);
         }
      }} className="bg-white border border-slate-200 rounded-2xl flex-1 overflow-hidden flex flex-col min-h-0">
        <div className="flex-1 px-7 py-5 overflow-hidden min-h-0">
          <AnimatePresence mode="wait">
            {currentStep === 1 && (
              <motion.div key="s1" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.18 }} className="flex flex-col gap-4 h-full">
                <p className="text-xs text-slate-400 font-medium">Fill in the basic details for this week's report.</p>
                <div className="flex flex-col gap-4 h-full min-h-0">
                  <div className="grid grid-cols-2 gap-6 h-full min-h-0">
                     <div className="flex flex-col gap-6">
                        <div className="relative">
                           {(() => {
                              const isMakeupSession = Boolean(
                                location.state?.isMakeup ||
                                classDetails?.class_type === 'makeup' ||
                                classDetails?.parent_class_id ||
                                classDetails?.isMakeup ||
                                location.state?.makeupClass
                              );
                              const scheduledMakeupDate = location.state?.makeupDate || location.state?.classDate || classDetails?.makeup_date || (classDetails?.class_type === 'makeup' ? classDetails?.start_date : null);

                              if (isMakeupSession && scheduledMakeupDate) {
                                return (
                                  <div>
                                    <div className="flex items-center justify-between mb-1">
                                      <label className={lbl}>MAKE-UP CLASS DATE <span className="text-red-500">*</span></label>
                                      <span className="px-2.5 py-0.5 rounded-full text-[9px] font-bold tracking-wide bg-blue-50 text-[#1865F2] border border-blue-200">
                                        Session Date
                                      </span>
                                    </div>
                                    <input
                                      type="date"
                                      name="classDate"
                                      value={formData.classDate}
                                      readOnly
                                      disabled
                                      className={`${inp} bg-slate-50 text-slate-700 cursor-default font-bold border-slate-200`}
                                    />
                                    <p className="text-[11px] text-slate-500 font-medium mt-1.5 flex items-center gap-1.5">
                                      <span className="w-1.5 h-1.5 rounded-full bg-[#1865F2]"></span>
                                      Report is set for scheduled make-up date ({formData.classDate}).
                                    </p>
                                    {validationErrors.classDate && (
                                      <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.classDate}</p>
                                    )}
                                  </div>
                                );
                              }

                              return (
                                <>
                                  <Input
                                    label="CLASS DATE"
                                    type="date"
                                    name="classDate"
                                    value={formData.classDate}
                                    min={classDetails?.start_date || undefined}
                                    max={classDetails?.end_date || undefined}
                                    onChange={(e) => {
                                      setFormData(prev => ({ ...prev, classDate: e.target.value }));
                                    }}
                                    required
                                  />
                                  {classDetails?.class_day && formData.classDate && new Date(formData.classDate + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase() !== classDetails.class_day.toLowerCase() && (
                                    <p className="text-amber-500 text-[10px] mt-1 font-bold">
                                      Warning: The selected date is not a {classDetails.class_day}.
                                    </p>
                                  )}
                                  {validationErrors.classDate && (
                                    <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.classDate}</p>
                                  )}
                                </>
                              );
                           })()}
                        </div>
                        {usedDates.has(formData.classDate) && (
                           <div className="bg-rose-50 border border-rose-200 rounded-lg p-3 mt-1 flex flex-col gap-2">
                              <p className="text-rose-700 text-xs font-bold flex items-center gap-2">
                                 <X className="w-4 h-4" /> A report for this date already exists.
                              </p>
                              <div className="flex gap-2">

                                 <button 
                                    type="button"
                                    onClick={() => {
                                       const existingReport = existingReports.find(r => (r.class_date || r.classDate) === formData.classDate);
                                       if (existingReport) {
                                          setEditReportId(existingReport.weekly_report_id || existingReport.id);
                                          setFormData(prev => ({
                                             ...prev,
                                             reportTitle: existingReport.report_title || existingReport.reportTitle || '',
                                             lessonSummary: existingReport.lesson_summary || existingReport.lessonSummary || existingReport.summary || '',
                                             keyConcepts: existingReport.key_concepts || existingReport.keyConcepts || '',
                                             projectCompleted: existingReport.project_completed || existingReport.projectCompleted || '',
                                             instructorNotes: existingReport.instructor_notes || existingReport.instructorNotes || '',
                                             nextWeekPreview: existingReport.whats_coming_next || existingReport.next_week_preview || existingReport.nextWeekPreview || '',
                                             selectedLessons: existingReport.selected_lessons || existingReport.selectedLessons || []
                                          }));
                                          setImages(existingReport.media_files || existingReport.mediaFiles || []);
                                          
                                          // Free up the date and lessons so they don't block the edit
                                          setUsedDates(prev => {
                                             const newSet = new Set(prev);
                                             newSet.delete(existingReport.class_date || existingReport.classDate);
                                             return newSet;
                                          });
                                          
                                          const selLessons = existingReport.selected_lessons || existingReport.selectedLessons;
                                          if (selLessons) {
                                             const originalSet = new Set();
                                             selLessons.forEach(l => {
                                                 if (l.lesson_id) originalSet.add(l.lesson_id);
                                                 if (l.id) originalSet.add(l.id);
                                             });
                                             setOriginalEditLessonIds(originalSet);
                                             
                                             setUsedLessonIds(prev => {
                                                const newSet = new Set(prev);
                                                selLessons.forEach(l => {
                                                   if (l.lesson_id) newSet.delete(l.lesson_id);
                                                   if (l.id) newSet.delete(l.id);
                                                });
                                                return newSet;
                                             });
                                          }
                                       }
                                    }}
                                    className="text-[#1865F2] bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-md text-[11px] font-black w-fit transition-colors"
                                 >
                                    Edit Existing Report
                                 </button>
                              </div>
                           </div>
                        )}
                        <div>
                           <label className={lbl}>Report Title <span className="text-red-500">*</span></label>
                           <input name="reportTitle" value={formData.reportTitle} onChange={handleChange} placeholder="e.g. Intro to Solar System" className={`${inp} ${validationErrors.reportTitle ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}`} />
                           {validationErrors.reportTitle && <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.reportTitle}</p>}
                        </div>
                        <div>
                           <label className={lbl}>Belt Program</label>
                           <input 
                              type="text" 
                              value={formData.beltName} 
                              disabled 
                              className={`${inp} bg-slate-100 text-slate-500 cursor-not-allowed`} 
                           />
                        </div>
                     </div>
                     <div className="flex flex-col h-[400px] border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm relative">
                        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between z-10 shrink-0">
                           <div>
                              <label className={`${lbl} !mb-0`}>Lessons Taught {!isMakeupSession && <span className="text-red-500">*</span>}</label>
                              {validationErrors.selectedLessons && <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.selectedLessons}</p>}
                           </div>
                           {isMakeupSession && (
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-blue-50 text-[#1865F2] border border-blue-200">
                                 Make-up Selection
                              </span>
                           )}
                        </div>
                        <div className="flex-1 overflow-y-auto p-2 scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent">
                                    {loadingSprints ? (
                                       <div className="text-center py-4 text-xs font-bold text-slate-400">Loading curriculum...</div>
                                     ) : sprints.length === 0 ? (
                                        <div className="text-center py-6 px-4 flex flex-col items-center justify-center gap-3">
                                          <span className="text-xs font-bold text-slate-500">
                                            {isMakeupSession ? 'No curriculum assigned for this make-up session.' : 'No curriculum sprints found for this belt.'}
                                          </span>
                                          {!isMakeupSession && (
                                            <button 
                                              onClick={() => navigate(`${campusPrefix}/belts/${beltId}/classes/${classId}/curriculum`)}
                                              className="px-4 py-2 bg-[#1865F2] text-white text-[11px] font-black rounded-lg hover:bg-blue-600 transition-colors shadow-sm"
                                            >
                                              Create Curriculum
                                            </button>
                                          )}
                                        </div>
                                     ) : sprints.map((sprint, i) => {
                                      const sprintSeq = sprint.sequence || sprint.sprint_number || i + 1;
                                      const sprintBase = `Sprint ${sprintSeq}: ${sprint.sprint_name || sprint.title || sprint.sprint_title || 'Unnamed Sprint'}`;
                                      const hasLessons = sprint.lessons && sprint.lessons.length > 0;
                                      const sprintIdVal = sprint.sprint_id || sprint.id;
                                      const isSprintUsed = !isMakeupSession && (sprint.is_reported || (hasLessons 
                                        ? sprint.lessons.every(l => usedLessonIds.has(l.lesson_id || l.id))
                                        : usedLessonIds.has(sprintIdVal || sprintBase)));
                                      
                                      // Check if sprint itself or all its lessons are selected
                                      const isSprintSelected = hasLessons 
                                        ? sprint.lessons.every(l => formData.selectedLessons.some(sl => String(sl.id) === String(l.lesson_id || l.id)))
                                        : formData.selectedLessons.some(l => String(l.id) === String(sprintIdVal) || l.id === sprintBase);
                                      
                                      const handleSprintClick = () => {
                                        setFormData(prev => {
                                          if (hasLessons) {
                                            const allLessonsSelected = sprint.lessons.every(l => 
                                              prev.selectedLessons.some(sl => String(sl.id) === String(l.lesson_id || l.id))
                                            );
                                            let newSelections = [...prev.selectedLessons];
                                            if (allLessonsSelected) {
                                              newSelections = newSelections.filter(sl => String(sl.sprint_id) !== String(sprintIdVal));
                                            } else {
                                              sprint.lessons.forEach((l, lIdx) => {
                                                const lid = l.lesson_id || l.id;
                                                if (isMakeupSession || !usedLessonIds.has(lid)) {
                                                  if (!newSelections.some(sl => String(sl.id) === String(lid))) {
                                                    newSelections.push({
                                                      id: lid,
                                                      sprint_id: sprintIdVal,
                                                      sprint: sprintBase,
                                                      lessonText: `Lesson ${l.sequence || lIdx + 1}: ${l.title || l.lesson_title || 'Unnamed Lesson'}`
                                                    });
                                                  }
                                                }
                                              });
                                            }
                                            if (prev.classDate && prev.reportTitle) {
                                              setTimeout(() => autoSaveReport('selected_lessons', newSelections), 0);
                                            }
                                            return { ...prev, selectedLessons: newSelections };
                                          } else {
                                            const isSelected = prev.selectedLessons.some(l => String(l.id) === String(sprintIdVal) || l.id === sprintBase);
                                            const newSelections = isSelected 
                                              ? prev.selectedLessons.filter(l => String(l.id) !== String(sprintIdVal) && l.id !== sprintBase)
                                              : [...prev.selectedLessons, { id: sprintIdVal || sprintBase, sprint_id: sprintIdVal, sprint: sprintBase, lessonText: sprintBase }];
                                            if (prev.classDate && prev.reportTitle) {
                                              setTimeout(() => autoSaveReport('selected_lessons', newSelections), 0);
                                            }
                                            return { ...prev, selectedLessons: newSelections };
                                          }
                                        });
                                      };

                                      return (
                                          <div key={sprintIdVal || sprintBase} className="mb-2">
                                            <div 
                                               onClick={handleSprintClick}
                                               className={`px-3 py-2.5 rounded-lg flex items-center justify-between border bg-white border-slate-200 hover:border-[#1865F2] hover:bg-blue-50/30 cursor-pointer transition-colors`}
                                            >
                                               <div className="flex items-center gap-3">
                                                  <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                                                     isSprintSelected ? 'bg-[#1865F2] border-[#1865F2]' : 'bg-white border-slate-300'
                                                  }`}>
                                                     {isSprintSelected && <Check className="w-3 h-3 text-white stroke-[3px]" />}
                                                  </div>
                                                  <div className="flex flex-col">
                                                     <span className={`text-sm font-bold ${isSprintSelected ? 'text-slate-900' : 'text-slate-700'}`}>
                                                        {sprintBase}
                                                     </span>
                                                     {sprint.description && <span className="text-[10px] text-slate-500 font-medium truncate max-w-[200px]">{sprint.description}</span>}
                                                  </div>
                                               </div>
                                               {isSprintUsed && !hasLessons && <span className="bg-amber-50 px-2 py-0.5 rounded border border-amber-200 text-[9px] font-black uppercase tracking-widest text-amber-600">Previously Taught</span>}
                                               {isSprintUsed && hasLessons && <span className="bg-slate-50 px-2 py-0.5 rounded border border-slate-200 text-[9px] font-black uppercase tracking-widest text-slate-500">Previously Taught</span>}
                                            </div>
                                            
                                            {/* Render individual lessons if available */}
                                            {hasLessons && (
                                              <div className="ml-5 mt-1.5 pl-4 border-l-2 border-slate-200 flex flex-col gap-1 pb-1 relative">
                                                {sprint.lessons.map((lesson, idx) => {
                                                  const lid = lesson.lesson_id || lesson.id;
                                                  const isLessonSelected = formData.selectedLessons.some(l => String(l.id) === String(lid));
                                                  const backendReported = !isMakeupSession && (sprint.is_reported || lesson.is_reported);
                                                  // pre_selected lessons (makeup class) must never be locked out
                                                  const isPreSelected = isMakeupSession || lesson.pre_selected === true;
                                                  const isCurrentlyCompleted = Boolean(lesson.is_completed || lesson.is_reported || sprint.is_reported);
                                                  const isLessonUsed = !isPreSelected && isCurrentlyCompleted && (usedLessonIds.has(lid) || (backendReported && !halfLessonIds.has(lid) && !originalEditLessonIds.has(lid) && !originalEditLessonIds.has(lesson.class_lesson_id)));
                                                  const isLessonHalfUsed = !isMakeupSession && halfLessonIds.has(lid) && !isLessonUsed;
                                                  
                                                  return (
                                                    <div 
                                                      key={lid || idx}
                                                      onClick={(e) => {
                                                        e.stopPropagation();
                                                        if (isLessonUsed) return;
                                                        setFormData(prev => {
                                                          const newSelections = isLessonSelected
                                                            ? prev.selectedLessons.filter(l => String(l.id) !== String(lid))
                                                            : [...prev.selectedLessons, {
                                                                id: lid,
                                                                sprint_id: sprintIdVal,
                                                                sprint: sprintBase,
                                                                lessonText: `Lesson ${lesson.sequence || idx + 1}: ${lesson.title || lesson.lesson_title || 'Unnamed Lesson'}`
                                                              }];
                                                          if (prev.classDate && prev.reportTitle) {
                                                            setTimeout(() => autoSaveReport('selected_lessons', newSelections), 0);
                                                          }
                                                          return { ...prev, selectedLessons: newSelections };
                                                        });
                                                      }}
                                                      className={`px-3 py-2 rounded-lg flex items-center gap-3 border relative ${
                                                          isLessonUsed ? 'bg-slate-50 border-slate-100 opacity-60 cursor-not-allowed' :
                                                          isLessonSelected ? 'bg-blue-50/50 border-blue-200 cursor-pointer' : 'bg-transparent border-transparent hover:bg-slate-50 cursor-pointer'
                                                      } transition-colors`}
                                                    >
                                                      {/* Tree connecting line */}
                                                      <div className="absolute -left-[18px] top-1/2 w-[18px] border-t-2 border-slate-200 pointer-events-none" />
                                                      
                                                      {/* Cover the excess left border for the last item to form an L shape */}
                                                      {idx === sprint.lessons.length - 1 && (
                                                         <div className="absolute -left-[20px] top-1/2 bottom-0 w-[4px] bg-white pointer-events-none" />
                                                      )}
                                                      
                                                      <div className={`w-3.5 h-3.5 rounded flex items-center justify-center shrink-0 transition-colors z-10 ${
                                                        isLessonSelected ? 'bg-[#1865F2] text-white' : 'border border-slate-300 bg-white'
                                                      }`}>
                                                        {isLessonSelected && <Check className="w-2.5 h-2.5 stroke-[3px]" />}
                                                      </div>
                                                      <span className={`text-xs font-semibold ${isLessonSelected ? 'text-[#1865F2]' : 'text-slate-600'}`}>
                                                        Lesson {lesson.sequence || idx + 1}: {lesson.title || lesson.lesson_title || 'Unnamed Lesson'}
                                                      </span>
                                                      
                                                      {isLessonSelected && !isLessonHalfUsed && (
                                                        <label 
                                                          onClick={(e) => e.stopPropagation()} 
                                                          className="ml-auto flex items-center gap-1.5 cursor-pointer bg-slate-50 border border-slate-200 px-2 py-1 rounded-md transition-colors hover:bg-slate-100 shadow-sm"
                                                        >
                                                          <input 
                                                            type="checkbox" 
                                                            className="w-3 h-3 accent-[#1865F2] cursor-pointer"
                                                            checked={formData.selectedLessons.find(l => l.id === lesson.lesson_id)?.lessonText?.includes('(Half)')}
                                                            onChange={(e) => {
                                                              const isHalf = e.target.checked;
                                                              setFormData(prev => {
                                                                const newSelections = prev.selectedLessons.map(l => {
                                                                  if (l.id === lesson.lesson_id) {
                                                                    const baseText = `Lesson ${lesson.sequence || idx + 1}: ${lesson.title || lesson.lesson_title || 'Unnamed Lesson'}`;
                                                                    return { ...l, lessonText: isHalf ? baseText + ' (Half)' : baseText };
                                                                  }
                                                                  return l;
                                                                });
                                                                if (prev.classDate && prev.reportTitle) {
                                                                  setTimeout(() => autoSaveReport('selected_lessons', newSelections), 0);
                                                                }
                                                                return { ...prev, selectedLessons: newSelections };
                                                              });
                                                            }}
                                                          />
                                                          <span className="text-[9px] font-black uppercase tracking-widest text-slate-500">Half Lesson</span>
                                                        </label>
                                                      )}
                                                      
                                                      {isLessonUsed && !isLessonSelected && <span className="ml-auto bg-slate-50 px-1.5 py-0.5 rounded border border-slate-200 text-[9px] font-black uppercase tracking-widest text-slate-400">Completed</span>}
                                                      {isLessonHalfUsed && !isLessonSelected && <span className="ml-auto bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 text-[9px] font-black uppercase tracking-widest text-amber-600">Continued</span>}
                                                    </div>
                                                  );
                                                })}
                                              </div>
                                            )}
                                         </div>
                                      );
                                    })}
                                 </div>
                     </div>
                  </div>
                </div>
              </motion.div>
            )}
            {currentStep === 2 && (
              <motion.div key="s4" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.18 }} className="flex flex-col gap-4 h-full min-h-0">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-slate-400 font-medium">Record attendance for this class session.</p>
                  <div className="flex gap-2">
                    <div className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-black uppercase tracking-wider border border-emerald-200 flex items-center gap-1.5 shadow-sm">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                      {selectedStudentsList.length} / {students.length} Present
                    </div>
                    {students.length > 0 && selectedStudentsList.length < students.length && (
                      <div className="px-2.5 py-1 rounded-md bg-rose-50 text-rose-700 text-[10px] font-black uppercase tracking-wider border border-rose-200 flex items-center gap-1.5 shadow-sm">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-400"></span>
                        {students.length - selectedStudentsList.length} Absent
                      </div>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8 flex-1 min-h-0">
                    <div className="p-5 rounded-xl border border-slate-200 bg-white shadow-sm flex flex-col shrink-0 overflow-y-auto">
                      <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-4 border-b border-slate-100 pb-2">Session Details</h3>
                      
                      <div className="space-y-4 flex-1">
                        <div className="flex justify-between items-center bg-blue-50/50 p-3 rounded-lg border border-blue-100/50">
                          <span className="text-sm font-bold text-slate-600">Total Enrolled</span>
                          <span className="text-lg font-black text-blue-600">{students.length}</span>
                        </div>
                        <div className="flex justify-between items-center bg-emerald-50/50 p-3 rounded-lg border border-emerald-100/50">
                          <span className="text-sm font-bold text-emerald-700">Present</span>
                          <span className="text-lg font-black text-emerald-600">{selectedStudentsList.length}</span>
                        </div>
                        <div className="flex justify-between items-center bg-rose-50/50 p-3 rounded-lg border border-rose-100/50">
                          <span className="text-sm font-bold text-rose-700">Absent</span>
                          <span className="text-lg font-black text-rose-600">{absentStudentsList.length}</span>
                        </div>
                        <div className="flex justify-between items-center bg-slate-50 p-3 rounded-lg border border-slate-200">
                          <span className="text-sm font-bold text-slate-500">Unmarked</span>
                          <span className="text-lg font-black text-slate-400">{students.length - selectedStudentsList.length - absentStudentsList.length}</span>
                        </div>
                      </div>
                    </div>

                  <div className="lg:col-span-2 min-h-[160px] bg-slate-50 border border-slate-100 rounded-2xl p-4 flex flex-col">
                  <div className="flex items-center justify-between mb-2.5">
                     <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-2">
                       Student Roster
                     </span>
                     <div className="flex items-center gap-2">
                          <button 
                            onClick={() => {
                              const allIds = students.map(s => s.id);
                              setSelectedStudentsList(allIds);
                              setAbsentStudentsList([]);
                            }}
                            className="px-3 py-1.5 text-[10px] font-black text-slate-500 hover:text-[#1865F2] hover:bg-blue-50 rounded-md transition-colors"
                          >
                            All Present
                          </button>
                          <button 
                            onClick={() => {
                              const allIds = students.map(s => s.id);
                              setSelectedStudentsList([]);
                              setAbsentStudentsList(allIds);
                            }}
                            className="px-3 py-1.5 text-[10px] font-black text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                          >
                            All Absent
                          </button>
                          <button 
                            onClick={() => {
                              setSelectedStudentsList([]);
                              setAbsentStudentsList([]);
                            }}
                            className="px-3 py-1.5 text-[10px] font-black text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-md transition-colors border-l border-slate-200/80 pl-2.5"
                            title="Unselect all student attendance"
                          >
                            Unselect All
                          </button>
                     </div>
                  </div>
                  
                  {validationErrors.attendance && <p className="text-red-500 text-[10px] mb-3 font-semibold px-2 py-1 bg-red-50 rounded-lg">{validationErrors.attendance}</p>}

                  <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 flex flex-col gap-2">
                    {isLoadingStudents ? (
                       <p className="text-xs text-slate-500 text-center py-4">Loading students...</p>
                    ) : students.length === 0 ? (
                       <p className="text-xs text-slate-500 text-center py-4">No active students found in this class.</p>
                    ) : students.map((student) => {
                        const parent = parents.find(p => String(p.id) === String(student.parent_id));
                        const parentEmail = parent ? parent.email : student.parent_email || 'No Email';
                        const isPresent = selectedStudentsList.includes(student.id);
                        const isAbsent = absentStudentsList.includes(student.id);
                        
                        return (
                          <div
                            key={student.id}
                            className={`relative flex flex-col sm:flex-row items-start sm:items-center justify-between py-2 px-3 pl-5 border rounded-xl gap-3 transition-all overflow-hidden ${
                               (isPresent || isAbsent) ? 'bg-white border-blue-200 shadow-sm' : 'bg-slate-50/50 border-slate-100'
                            }`}
                          >
                            <div className={`absolute left-0 top-0 bottom-0 w-1.5 transition-colors ${
                               (isPresent || isAbsent) ? 'bg-[#1865F2]' : 'bg-slate-200'
                            }`} />
                            
                            <div className="flex items-center gap-3 min-w-0">
                               <div className="flex items-center min-w-0 gap-1.5">
                                 <span className={`text-sm font-bold truncate ${isPresent || isAbsent ? 'text-slate-900' : 'text-slate-500'}`}>
                                   {student.name}
                                 </span>
                                 {parentEmail !== 'No Email' && (
                                   <span className="text-[11px] font-medium text-slate-400 truncate hidden sm:inline-block">
                                                     ({parentEmail})
                                   </span>
                                 )}
                               </div>
                            </div>
                            <div className="flex items-center gap-2 mt-2 sm:mt-0">
                               <button
                                 onClick={async () => {
                                   if (isPresent) {
                                     setSelectedStudentsList(selectedStudentsList.filter(id => id !== student.id));
                                     return;
                                   }
                                   setSelectedStudentsList([...selectedStudentsList, student.id]);
                                   setAbsentStudentsList(absentStudentsList.filter(id => id !== student.id));
                                   try {
                                      const endpoint = isTeacher ? '/teacher/belt-attendance' : `/belt-classes/${classId}/attendance`;
                                      await api.post(endpoint, {
                                        student_id: student.id,
                                        class_id: classId,
                                        attendance_date: formData.classDate,
                                        is_present: true
                                      });
                                   } catch (err) {
                                      console.error("Failed to instantly save attendance:", err);
                                   }
                                 }}
                                 className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-[10px] font-black border transition-all ${
                                    isPresent ? 'bg-emerald-50 border-emerald-200 text-emerald-700 shadow-sm' : 'bg-white border-slate-200 text-slate-400 hover:border-emerald-200 hover:text-emerald-600 hover:bg-emerald-50/50 cursor-pointer'
                                 }`}
                               >
                                 <Check className="w-3.5 h-3.5 stroke-[3px]" /> Present
                               </button>
                               <button
                                 onClick={async () => {
                                   if (isAbsent) {
                                     setAbsentStudentsList(absentStudentsList.filter(id => id !== student.id));
                                     return;
                                   }
                                   setAbsentStudentsList([...absentStudentsList, student.id]);
                                   setSelectedStudentsList(selectedStudentsList.filter(id => id !== student.id));
                                   try {
                                      const endpoint = isTeacher ? '/teacher/belt-attendance' : `/belt-classes/${classId}/attendance`;
                                      await api.post(endpoint, {
                                        student_id: student.id,
                                        class_id: classId,
                                        attendance_date: formData.classDate,
                                        is_present: false
                                      });
                                   } catch (err) {
                                      console.error("Failed to instantly save attendance:", err);
                                   }
                                 }}
                                 className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-[10px] font-black border transition-all ${
                                    isAbsent ? 'bg-rose-50 border-rose-200 text-rose-700 shadow-sm' : 'bg-white border-slate-200 text-slate-400 hover:border-rose-200 hover:text-rose-600 hover:bg-rose-50/50 cursor-pointer'
                                 }`}
                               >
                                 <X className="w-3.5 h-3.5 stroke-[3px]" /> Absent
                               </button>
                            </div>
                          </div>
                        );
                    })}
                  </div>
                </div>
              </div>
            </motion.div>
            )}
            {currentStep === 3 && (
              <motion.div key="s3" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.18 }} className="flex flex-col gap-4 h-full min-h-0">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-slate-400 font-medium">Describe what was taught and the key concepts covered.</p>
                  <div className="px-2.5 py-1 rounded-md bg-amber-50 text-amber-700 text-[10px] font-black uppercase tracking-wider border border-amber-200 flex items-center gap-1.5 shadow-sm">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
                    {formData.beltName}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4 flex-1 min-h-0">
                  <div className="flex flex-col min-h-0 h-full">
                    <div className="flex justify-between items-end mb-1">
                      <label className="text-[9px] font-black uppercase tracking-widest text-slate-400">Report Summary <span className="text-red-500">*</span></label>
                      {(() => {
                        const charCount = (formData.lessonSummary || '').length;
                        const isValid = charCount >= 200;
                        return (
                          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded transition-colors ${isValid ? 'text-emerald-600 bg-emerald-50' : 'text-amber-600 bg-amber-50'}`}>
                            {charCount} / 200 chars
                          </span>
                        );
                      })()}
                    </div>
                    <textarea name="lessonSummary" value={formData.lessonSummary} onChange={handleChange} placeholder="Brief summary of today's lesson..." className={`${inp} min-h-[300px] h-full resize-none ${validationErrors.lessonSummary ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}`} />
                    {validationErrors.lessonSummary && <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.lessonSummary}</p>}
                  </div>
                  <div className="flex flex-col min-h-0 h-full">
                    <div className="flex justify-between items-end mb-1">
                      <label className="text-[9px] font-black uppercase tracking-widest text-slate-400">Highlights</label>
                      <span className="text-[9px] font-semibold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">Optional</span>
                    </div>
                    <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar pr-2">
                      <div className="flex flex-col gap-4 pb-2">
                        {formData.highlights.map((highlight, idx) => (
                          <div key={idx} className="flex gap-3 p-3 bg-slate-50 rounded-xl shrink-0">
                            <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-black shrink-0 mt-1">
                              {idx + 1}
                            </div>
                            <div className="flex flex-col gap-2 flex-1">
                              <input 
                                value={highlight.title} 
                                onChange={(e) => {
                                  const newHighlights = [...formData.highlights];
                                  newHighlights[idx].title = e.target.value;
                                  setFormData(prev => ({ ...prev, highlights: newHighlights }));
                                }}
                                placeholder={`Highlight Title`} 
                                className={`${inp} bg-white text-sm`} 
                              />
                              <textarea 
                                value={highlight.description} 
                                onChange={(e) => {
                                  e.target.style.height = 'inherit';
                                  e.target.style.height = `${e.target.scrollHeight}px`;
                                  const newHighlights = [...formData.highlights];
                                  newHighlights[idx].description = e.target.value;
                                  setFormData(prev => ({ ...prev, highlights: newHighlights }));
                                }}
                                placeholder={`Detail the highlight here...`} 
                                className={`${inp} bg-white min-h-[70px] resize-none text-sm overflow-hidden`} 
                              />
                            </div>
                          </div>
                        ))}
                        <button 
                          type="button" 
                          disabled={!formData.highlights[formData.highlights.length - 1].title.trim() || !formData.highlights[formData.highlights.length - 1].description.trim()}
                          onClick={() => setFormData(prev => ({ ...prev, highlights: [...prev.highlights, {title: '', description: ''}] }))} 
                          className={`py-2 text-xs font-bold rounded-lg transition-colors border border-dashed shrink-0 mt-1 ${
                            (!formData.highlights[formData.highlights.length - 1].title.trim() || !formData.highlights[formData.highlights.length - 1].description.trim())
                              ? 'text-slate-400 border-slate-200 bg-slate-50 cursor-not-allowed opacity-60'
                              : 'text-[#1865F2] hover:bg-blue-50 border-blue-200'
                          }`}
                        >
                          + Add Another Highlight
                        </button>
                      </div>
                    </div>
                    {validationErrors.highlights && <p className="text-red-500 text-[10px] mt-2 font-semibold">{validationErrors.highlights}</p>}
                  </div>
                </div>
              </motion.div>
            )}
            {currentStep === 4 && (
              <motion.div key="s3" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.18 }} className="flex flex-col gap-4 h-full">
                <p className="text-xs text-slate-400 font-medium">Add activity details and instructor logs.</p>
                <div className="flex flex-col gap-4 flex-1 min-h-0 h-full">
                  <div className="w-full md:w-[calc(50%-0.5rem)]">
                    <label className={lbl}>Activity Completed <span className="text-red-500">*</span></label>
                    <input name="projectCompleted" value={formData.projectCompleted} onChange={handleChange} placeholder="e.g. LED Circuit Simulation" className={`${inp} ${validationErrors.projectCompleted ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}`} />
                    {validationErrors.projectCompleted && <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.projectCompleted}</p>}
                  </div>
                  <div className={`grid ${isMakeupSession ? "grid-cols-1" : "grid-cols-2"} gap-4 flex-1 min-h-0 h-full pb-1`}>
                    <div className="flex flex-col min-h-0 h-full">
                      <label className={lbl}>Instructor Notes <span className="text-red-500">*</span></label>
                      <textarea name="instructorNotes" value={formData.instructorNotes} onChange={handleChange} placeholder="Observations and highlights..." className={`${inp} min-h-[200px] h-full flex-1 resize-none ${validationErrors.instructorNotes ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}`} />
                      {validationErrors.instructorNotes && <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.instructorNotes}</p>}
                    </div>
                    {!isMakeupSession && (
                    <div className="flex flex-col min-h-0 h-full relative">
                      <div className="flex items-center justify-between mb-1">
                        <label className={`${lbl} !mb-0`}>Next Week Preview</label>
                        {formData.nextWeekPreview !== generatedPreview && generatedPreview && (
                          <button 
                            type="button" 
                            title="Reset to generated preview"
                            onClick={() => setFormData(prev => ({ ...prev, nextWeekPreview: generatedPreview }))}
                            className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-800 transition-colors rounded-md text-[10px] font-black uppercase tracking-wider"
                          >
                            <RotateCcw className="w-3 h-3" strokeWidth={2.5} />
                            Reset
                          </button>
                        )}
                      </div>
                      <textarea name="nextWeekPreview" value={formData.nextWeekPreview} onChange={handleChange} placeholder="- Sensors&#10;- Push Buttons" className={`${inp} h-24 resize-none`} />
                    </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
            {currentStep === 5 && (
              <motion.div key="s5" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.18 }} className="flex flex-col gap-4 h-full">
                <p className="text-xs text-slate-400 font-medium">Upload activity media and preview next week's plan.</p>
                <div className="flex-1 min-h-0">
                  <div className="max-w-4xl mx-auto space-y-6 text-left">
                    {/* Top Control Card */}
                    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-6">
                      <div className="flex items-center justify-between flex-wrap gap-4 pb-4 border-b border-slate-100">
                        <div className="flex items-center gap-3">
                          <div className="p-3 bg-[#1865F2]/10 text-[#1865F2] rounded-xl">
                            <FileText className="w-6 h-6" />
                          </div>
                          <div>
                            <h3 className="text-base font-black text-[#102A43]">
                              Files & Resources
                            </h3>
                            <p className="text-xs text-slate-500 font-semibold mt-0.5">
                              Upload files, images, or documents for parents to download.
                            </p>
                          </div>
                        </div>

                        <label className="px-5 py-2.5 bg-[#1865F2] hover:bg-blue-600 text-white font-black text-xs rounded-xl shadow-sm transition-all cursor-pointer flex items-center gap-2 active:scale-95">
                          <span>Upload New File</span>
                          <input type="file" multiple className="hidden" onChange={handleImageChange} />
                        </label>
                      </div>

                      {/* Attached Files Section */}
                      <div className="space-y-3 pt-2">
                        <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">
                          ATTACHED FILES ({images.length})
                        </h4>

                        {images.length > 0 ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {images.map((media, idx) => {
                              const isImageOrVideo = media.type?.startsWith('image/') || media.type?.startsWith('video/') || (!media.type && media.url?.match(/\.(png|jpg|jpeg|gif|webp)$/i));
                              
                              return (
                                <div
                                  key={idx}
                                  className="p-3 bg-white border border-slate-200/90 rounded-2xl flex items-center justify-between gap-3 shadow-sm group hover:border-[#1865F2]/40 transition-all relative overflow-hidden"
                                >
                                  {media.uploading && (
                                    <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] flex items-center justify-center z-10">
                                      <Loader2 className="w-5 h-5 animate-spin text-[#1865F2]" />
                                    </div>
                                  )}
                                  <div className="flex items-center gap-3 min-w-0 flex-1">
                                    {isImageOrVideo ? (
                                      <div className="w-12 h-12 shrink-0 rounded-xl overflow-hidden border border-slate-200">
                                        {media.type?.startsWith('video/') ? (
                                          <video src={media.url} className="w-full h-full object-cover" />
                                        ) : (
                                          <img src={media.url} alt="Preview" className="w-full h-full object-cover" />
                                        )}
                                      </div>
                                    ) : (
                                      <div className="w-12 h-12 rounded-xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center shrink-0 font-black text-xs shadow-sm">
                                        FILE
                                      </div>
                                    )}
                                    <div className="min-w-0 flex-1">
                                      <p className="text-xs font-bold text-slate-800 truncate" title={media.name || `File ${idx + 1}`}>
                                        {media.name || `Activity Media ${idx + 1}`}
                                      </p>
                                      <span className="text-[10px] font-semibold text-slate-400 block mt-0.5">
                                        {media.size || "Unknown Size"}
                                      </span>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <a
                                      href={media.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="p-2 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-xl transition-colors text-xs font-bold flex items-center gap-1.5"
                                      title="View Document"
                                    >
                                      <FileText className="w-4 h-4" />
                                      <span>View</span>
                                    </a>
                                    <button
                                      type="button"
                                      onClick={() => removeImage(idx)}
                                      className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                                      title="Remove File"
                                    >
                                      <X className="w-4 h-4" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="p-8 bg-slate-50/60 border border-dashed border-slate-200 rounded-2xl text-center space-y-2">
                            <FileText className="w-8 h-8 text-slate-300 mx-auto" />
                            <p className="text-xs font-bold text-slate-500">
                              No files attached to this report yet.
                            </p>
                            <p className="text-[11px] text-slate-400 font-semibold">
                              Click "Upload New File" to attach media or files.
                            </p>
                          </div>
                        )}
                        {validationErrors.images && <p className="text-red-500 text-[11px] mt-2 font-bold bg-red-50 p-2 rounded-lg border border-red-100">{validationErrors.images}</p>}
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
            {currentStep === 6 && (
              <motion.div key="s4" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.18 }} className="flex flex-col gap-4 h-full">
                <p className="text-xs text-slate-400 font-medium">Add homework and assignments for the students.</p>
                <div className="grid grid-cols-2 gap-4 flex-1 min-h-0">
                  <div className="flex flex-col gap-4 min-h-0">
                    <div>
                      <label className={lbl}>Homework Title</label>
                      <input name="homeworkTitle" value={formData.homeworkTitle} onChange={handleChange} placeholder="e.g. Solar System Fact Sheet" className={inp} />
                    </div>
                    <div>
                      <label className={lbl}>Submission Due Date</label>
                      <AmericanDateInput name="homeworkDueDate" value={formData.homeworkDueDate} onChange={handleChange} className={inp} />
                    </div>
                  </div>
                  <div className="flex flex-col min-h-0 h-full">
                    <label className={lbl}>Detailed Instructions</label>
                    <textarea name="homeworkInstructions" value={formData.homeworkInstructions} onChange={handleChange} placeholder="Complete page 42 of the workbook..." className={`${inp} min-h-[150px] h-full resize-none`} />
                  </div>
                </div>
              </motion.div>
            )}
            {currentStep === 7 && (
              <motion.div key="s5" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.18 }} className="flex flex-col gap-4 h-full">
                <div className="flex flex-col mb-1">
                  <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest mb-1">Parents Communication</h3>
                  <p className="text-xs text-slate-400 font-medium">Draft bulletins, events schedules, and test alerts.</p>
                </div>
                <div className="grid grid-cols-2 gap-4 flex-1 min-h-0">
                  <div className="flex flex-col min-h-[250px] h-full">
                    <label className={lbl}>Important Announcements</label>
                    <textarea name="parentCommAnnouncement" value={formData.parentCommAnnouncement} onChange={handleChange} placeholder="Please note that the upcoming science fair..." className={`${inp} h-full resize-none`} />
                  </div>
                  <div className="flex flex-col min-h-[250px] h-full">
                    <label className={lbl}>Materials To Bring Next Camp</label>
                    <textarea name="parentCommUpcoming" value={formData.parentCommUpcoming} onChange={handleChange} placeholder="Notebooks, pencils..." className={`${inp} h-full resize-none`} />
                  </div>
                </div>
              </motion.div>
            )}
            {currentStep === 8 && (
              <motion.div key="s6" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.18 }} className="flex flex-col gap-5 h-full overflow-y-auto custom-scrollbar p-1">
                <p className="text-xs text-slate-400 font-medium shrink-0">Review everything before saving the report.</p>
                <div className="space-y-6 flex-1">
                  {/* Basic Info */}
                  <div>
                    <h3 className="text-sm font-black text-slate-800 mb-3 border-b border-slate-100 pb-2">Report Details</h3>
                    <div className="grid grid-cols-2 gap-y-4 gap-x-8">
                       <div><p className={lbl}>Belt Program</p><p className="text-sm font-semibold text-slate-700">{formData.beltName}</p></div>
                       <div><p className={lbl}>Class Date</p><p className="text-sm font-semibold text-slate-700">{formData.classDate}</p></div>
                       <div><p className={lbl}>Lessons Taught</p><p className="text-sm font-semibold text-slate-700">{formData.selectedLessons.length > 0 ? formData.selectedLessons.map(l => l.lessonText).join(', ') : '—'}</p></div>
                       <div><p className={lbl}>Activity</p><p className="text-sm font-semibold text-slate-700">{formData.projectCompleted || '—'}</p></div>
                    </div>
                  </div>
                  
                  {/* Attendance */}
                  <div>
                    <h3 className="text-sm font-black text-slate-800 mb-3 border-b border-slate-100 pb-2">Attendance Summary</h3>
                     <div className="flex items-center gap-10 mb-4">
                        <div><p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Total Enrolled</p><p className="text-sm font-semibold text-slate-700 leading-tight">{students.length}</p></div>
                        <div><p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Present</p><p className="text-sm font-semibold text-emerald-600 leading-tight">{selectedStudentsList.length}</p></div>
                        <div><p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Absent</p><p className="text-sm font-semibold text-rose-600 leading-tight">{absentStudentsList.length}</p></div>
                     </div>
                     {students.length > 0 && (
                        <div>
                           <p className={lbl}>Student Roster</p>
                           <div className="flex flex-wrap gap-2 mt-1.5">
                              {students.map(student => {
                                 const isPresent = selectedStudentsList.includes(student.id);
                                 const isAbsent = absentStudentsList.includes(student.id);
                                 return (
                                    <div key={student.id} className={`px-2.5 py-1 rounded-md text-[11px] font-bold border flex items-center gap-1.5 ${isPresent ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : isAbsent ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-slate-50 text-slate-500 border-slate-200'}`}>
                                       {isPresent ? <Check className="w-3 h-3 stroke-[3px]" /> : isAbsent ? <X className="w-3 h-3 stroke-[3px]" /> : <span className="w-3 h-3 flex items-center justify-center">-</span>}
                                       {student.name}
                                    </div>
                                 );
                              })}
                           </div>
                        </div>
                     )}
                  </div>
                  
                  {/* Content */}
                  <div>
                    <h3 className="text-sm font-black text-slate-800 mb-3 border-b border-slate-100 pb-2">Content & Notes</h3>
                     <div className="space-y-4">
                        <div><p className={lbl}>Report Summary</p><p className="text-sm font-medium text-slate-700 whitespace-pre-wrap">{formData.lessonSummary || '—'}</p></div>
                        <div>
                          <p className={lbl}>Highlights</p>
                          <div className="flex flex-col gap-3 mt-1">
                            {formData.highlights.filter(h => h.title.trim() && h.description.trim()).map((h, i) => (
                              <div key={i} className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                                <p className="text-xs font-black text-slate-800">{h.title}</p>
                                <p className="text-sm font-medium text-slate-700 whitespace-pre-wrap mt-1">{h.description}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div><p className={lbl}>Instructor Notes</p><p className="text-sm font-medium text-slate-700 whitespace-pre-wrap">{formData.instructorNotes || '—'}</p></div>
                     </div>
                  </div>

                  {/* Homework & Comms */}
                  <div>
                    <h3 className="text-sm font-black text-slate-800 mb-3 border-b border-slate-100 pb-2">Homework & Communication</h3>
                     <div className="grid grid-cols-2 gap-y-4 gap-x-8">
                        <div><p className={lbl}>Homework Title</p><p className="text-sm font-semibold text-slate-700">{formData.homeworkTitle || '—'}</p></div>
                        <div><p className={lbl}>Due Date</p><p className="text-sm font-semibold text-slate-700">{formData.homeworkDueDate || '—'}</p></div>
                        <div className="col-span-2"><p className={lbl}>Homework Instructions</p><p className="text-sm font-medium text-slate-700 whitespace-pre-wrap">{formData.homeworkInstructions || '—'}</p></div>
                        <div className="col-span-2"><p className={lbl}>Announcements</p><p className="text-sm font-medium text-slate-700 whitespace-pre-wrap">{formData.parentCommAnnouncement || '—'}</p></div>
                        <div className="col-span-2"><p className={lbl}>Upcoming Events</p><p className="text-sm font-medium text-slate-700 whitespace-pre-wrap">{formData.parentCommUpcoming || '—'}</p></div>
                     </div>
                  </div>

                  {/* Images */}
                  {images.length > 0 && (
                    <div>
                      <h3 className="text-sm font-black text-slate-800 mb-3 border-b border-slate-100 pb-2">Media & Attached Files</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                         {images.map((media, idx) => {
                           const isImageOrVideo = media.type?.startsWith('image/') || media.type?.startsWith('video/') || (!media.type && media.url?.match(/\.(png|jpg|jpeg|gif|webp)$/i));
                           return (
                             <div
                               key={idx}
                               className="p-3 bg-white border border-slate-200/90 rounded-2xl flex items-center justify-between gap-3 shadow-sm group relative overflow-hidden"
                             >
                               <div className="flex items-center gap-3 min-w-0 flex-1">
                                 {isImageOrVideo ? (
                                   <div className="w-12 h-12 shrink-0 rounded-xl overflow-hidden border border-slate-200">
                                     {media.type?.startsWith('video/') ? (
                                       <video src={media.url} className="w-full h-full object-cover" />
                                     ) : (
                                       <img src={media.url} alt="Preview" className="w-full h-full object-cover" />
                                     )}
                                   </div>
                                 ) : (
                                   <div className="w-12 h-12 rounded-xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center shrink-0 font-black text-xs shadow-sm">
                                     FILE
                                   </div>
                                 )}
                                 <div className="min-w-0 flex-1">
                                   <p className="text-xs font-bold text-slate-800 truncate" title={media.name || `File ${idx + 1}`}>
                                     {media.name || `Activity Media ${idx + 1}`}
                                   </p>
                                   <span className="text-[10px] font-semibold text-slate-400 block mt-0.5">
                                     {media.size || "Unknown Size"}
                                   </span>
                                 </div>
                               </div>
                               <div className="flex items-center gap-1.5 shrink-0">
                                 <a
                                   href={media.url}
                                   target="_blank"
                                   rel="noopener noreferrer"
                                   className="p-2 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-xl transition-colors text-xs font-bold flex items-center gap-1.5"
                                   title="View Document"
                                 >
                                   <FileText className="w-4 h-4" />
                                   <span>View</span>
                                 </a>
                               </div>
                             </div>
                           );
                         })}
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Bottom nav */}
        <div className="px-7 py-3 border-t border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/50">
          <div className="flex gap-2">
            <button onClick={prevStep} disabled={currentStep === 1} className="flex items-center gap-1.5 px-4 py-1.5 text-sm font-black text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors disabled:opacity-30 disabled:pointer-events-none">
              <ArrowLeft className="w-3.5 h-3.5" /> Previous
            </button>
            {import.meta.env.DEV && (
              <button 
                onClick={() => {
                  setFormData(prev => ({
                    ...prev,
                    reportTitle: "Test Report for Dummy Data",
                    lessonSummary: "This is a dummy lesson summary that is intentionally made to be long enough to pass the two hundred character validation requirement that we just added to the form. By typing more text here, I ensure it easily exceeds the minimum limit and allows testing.",
                    highlights: [
                      { title: "Student mastered variables", description: "The student was able to successfully create and use variables in their code without assistance." },
                      { title: "Excellent teamwork", description: "Collaborated well with peers to solve the circuit problem." },
                      { title: "Project completion", description: "Finished the assigned project ahead of schedule." }
                    ],
                    projectCompleted: "Dummy Project"
                  }));
                  if (images.length < 3) {
                    setImages(prev => [
                      ...prev,
                      { url: 'https://via.placeholder.com/150', type: 'image/png', name: 'dummy_image_1.png', size: 24500 },
                      { url: 'https://via.placeholder.com/150', type: 'image/png', name: 'dummy_image_2.png', size: 52100 },
                      { url: 'https://via.placeholder.com/150', type: 'image/png', name: 'dummy_image_3.png', size: 14800 }
                    ]);
                  }
                }}
                className="px-3 py-1.5 text-xs font-bold text-amber-600 bg-amber-50 hover:bg-amber-100 rounded-xl transition-colors"
              >
                Dev: Fill Dummy
              </button>
            )}
          </div>
          <div className="flex gap-1.5 items-center">
            {steps.map(s => (
              <button key={s.id} onClick={() => setCurrentStep(s.id)}
                className={`rounded-full transition-all duration-300 ${currentStep === s.id ? 'bg-[#1865F2] w-5 h-2' : s.id < currentStep ? 'bg-[#1865F2]/40 w-2 h-2' : 'bg-slate-200 w-2 h-2'}`} />
            ))}
          </div>
          <button onClick={currentStep < 8 ? nextStep : handleSave}
            disabled={isPublishing || (currentStep === 8 && images.some(img => typeof img === 'string' ? img.startsWith('blob:') : img.url?.startsWith('blob:')))}
            className={`flex items-center gap-1.5 px-5 py-1.5 text-sm font-black rounded-xl shadow-sm transition-all bg-[#1865F2] text-white hover:bg-blue-700 disabled:opacity-50`}>
            {isPublishing ? <Loader2 className="w-4 h-4 animate-spin" /> : currentStep === 8 ? <><Send className="w-3.5 h-3.5" /> {editReportId ? 'Update Report' : 'Save Report'}</> : <>Next <ChevronRight className="w-3.5 h-3.5" /></>}
          </button>
        </div>
      </div>

      <AlertConfirmModal
        open={modalConfig.open}
        title={modalConfig.title}
        message={modalConfig.message}
        type={modalConfig.type}
        onCancel={() => {
          setModalConfig({ ...modalConfig, open: false });
          if (modalConfig.type === 'success') {
            navigate(-1);
          }
        }}
      />
    </div>
  );
}
