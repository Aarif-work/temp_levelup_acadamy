import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, 
  Trash2, 
  ArrowLeft, 
  FileText, 
  Check, 
  X, 
  ChevronRight, 
  ChevronLeft, 
  Loader2,
  Upload,
  Image as ImageIcon
} from 'lucide-react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import partnershipsData from '../../../data/partnership-data/partnerships.json';
import api from '../../../utils/api';
import { AlertConfirmModal } from '../../../components/ui/AlertConfirmModal';
import { Input } from '../../../components/ui/Input';
import { useAuthStore } from '../../../store/useAuthStore';
import { useDataStore } from '../../../store/useDataStore';
import { partnershipService } from '../services/partnershipApi';



const steps = [
  { id: 1, name: 'Attendance' },
  { id: 2, name: 'Main Details' },
  { id: 3, name: 'Media' },
  { id: 4, name: 'Extras' },
  { id: 5, name: 'Review' },
];


const normalizeDate = (rawDate) => {
  if (!rawDate) return '';
  const str = String(rawDate).trim();
  if (str.includes('T')) return str.split('T')[0];
  if (str.includes(' ')) return str.split(' ')[0];
  return str;
};

const formatDateToUS = (val) => {
  if (!val) return '—';
  const clean = normalizeDate(val);
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    const [y, m, d] = clean.split('-');
    return `${m}/${d}/${y}`;
  }
  return val;
};

export default function PartnershipReportCreate() {
  const navigate = useNavigate();
  const location = useLocation();
  const { partnershipId, classId, campusId, campusName } = useParams();
  const _campusName = campusName || sessionStorage.getItem('activeCampusNameSlug') || 'campus';
  const campusPrefix = `/${_campusName}/${campusId}`;
  const [currentStep, setCurrentStep] = useState(1);
  const [isPublishing, setIsPublishing] = useState(false);
  const partnership = partnershipsData.find(b => b.id === partnershipId) || { name: 'Program Partnership', color: 'Blue' };
  
  const [modalConfig, setModalConfig] = useState({ open: false, title: '', message: '', type: 'alert' });
  const [validationErrors, setValidationErrors] = useState({});
  const [classDetails, setClassDetails] = useState(null);

  const { user } = useAuthStore();
  const isTeacher = user?.role === 'teacher';



  const [formData, setFormData] = useState({
    partnershipName: partnership.name,
    classDate: '',
    selectedLessons: [],
    reportTitle: '',
    lessonSummary: '',
    highlights: [],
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
    homeworkInstructions: '',
    completionPercentage: 100,
    youtubeUrl: '',
    youtubeDescription: '',
    youtubeUrl2: '',
    youtubeDescription2: '',
    youtubeUrl3: '',
    youtubeDescription3: '',
    bannerImageUrl: ''
  });
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const [images, setImages] = useState([]);

  const [sprints, setSprints] = useState([]);
  const [loadingSprints, setLoadingSprints] = useState(true);
  const [existingReports, setExistingReports] = useState([]);
  
  const [students, setStudents] = useState([]);
  const [selectedStudentsList, setSelectedStudentsList] = useState([]);
  const [absentStudentsList, setAbsentStudentsList] = useState([]);
  const [isLoadingStudents, setIsLoadingStudents] = useState(false);
  const { parents } = useDataStore();
  const [usedDates, setUsedDates] = useState(new Set());
  const [usedLessonIds, setUsedLessonIds] = useState(new Set());
  const [originalEditLessonIds, setOriginalEditLessonIds] = useState(new Set());
  const [editReportId, setEditReportId] = useState(location.state?.editReportId || null);
  const [reportPopulatedRef] = React.useState({ current: false });
  const [isAutoSaving, setIsAutoSaving] = useState(false);
  const [isNewDraft, setIsNewDraft] = useState(false);
  const isAutoSavingRef = React.useRef(false);

  React.useEffect(() => {
    const fetchExistingReports = async () => {
      try {
        const res = await partnershipService.getReports(classId).catch(() => ({ data: [] }));
        let reports = Array.isArray(res.data) ? res.data : [];
        // Filter out only truly deleted reports so they don't block the date
        reports = reports.filter(r => 
          !r.is_deleted && 
          !r.isDeleted && 
          r.status !== 'deleted' && 
          r.status !== 'Deleted'
        );
        console.log("🔍 [REPORT DEBUG 1] Existing reports loaded:", reports.length, reports);
        setExistingReports(reports);
        setUsedDates(new Set(reports.map(r => normalizeDate(r.session_date || r.sessionDate || r.class_date || r.classDate)).filter(Boolean)));
        
        // For partnerships we track used chapters (not individual lessons)
        const usedChapters = new Set();
        reports.forEach(r => {
          const selLessons = r.selected_lessons || r.selectedLessons;
          if (selLessons) {
            selLessons.forEach(l => {
              // chapter_id stored in sprint_id, chapter_id or id fields of the selected lesson
              if (l.chapter_id) usedChapters.add(String(l.chapter_id));
              if (l.sprint_id) usedChapters.add(String(l.sprint_id));
              if (l.id) usedChapters.add(String(l.id));
            });
          }
          if (r.chapter_id) usedChapters.add(String(r.chapter_id));
        });
        console.log("🔍 [REPORT DEBUG 2] Collected completed chapter IDs:", Array.from(usedChapters));
        setUsedLessonIds(usedChapters);

        // Auto-trigger edit mode if coming from the edit button on the list page
        if (location.state?.editReportId) {
          const targetId = location.state.editReportId;
          const existingReport = reports.find(r => String(r.report_id) === String(targetId) || String(r.weekly_report_id) === String(targetId) || String(r.id) === String(targetId));
          console.log("🔍 [REPORT DEBUG 3] Edit report mode active for ID:", targetId, "Found Report Object:", existingReport);
          if (existingReport) {
            const reportDate = normalizeDate(existingReport.session_date || existingReport.sessionDate || existingReport.class_date || existingReport.classDate);
            setEditReportId(existingReport.report_id || existingReport.weekly_report_id || existingReport.id);
            const rawLessons = existingReport.selected_lessons?.length ? existingReport.selected_lessons : existingReport.selectedLessons?.length ? existingReport.selectedLessons : (existingReport.chapter_id ? [{ id: String(existingReport.chapter_id), chapter_id: existingReport.chapter_id, sprint_id: existingReport.chapter_id }] : []);
            const extractedLessons = rawLessons.map(l => {
              const chId = String(l.chapter_id || l.sprint_id || l.id || existingReport.chapter_id || '');
              return {
                ...l,
                chapter_id: l.chapter_id || chId,
                sprint_id: l.sprint_id || chId,
                id: chId,
                sprint: l.sprint || l.lessonText || l.title || ''
              };
            });
            console.log("🔍 [REPORT DEBUG 4] Populating Edit Report Lessons:", extractedLessons);
            setFormData(prev => ({
                ...prev,
                classDate: reportDate,
                reportTitle: existingReport.report_title || existingReport.reportTitle || '',
                lessonSummary: existingReport.lesson_summary || existingReport.lessonSummary || existingReport.summary || '',
                highlights: (existingReport.key_concepts || existingReport.keyConcepts || []).map(hc => {
                  if (typeof hc === 'string') {
                    try { return JSON.parse(hc); } catch { return { title: hc, description: '' }; }
                  }
                  return hc || { title: '', description: '' };
                }),
                projectCompleted: existingReport.project_completed || existingReport.projectCompleted || '',
                instructorNotes: existingReport.instructor_notes || existingReport.instructorNotes || '',
                nextWeekPreview: existingReport.whats_coming_next || existingReport.next_week_preview || existingReport.nextWeekPreview || '',
                homeworkTitle: existingReport.homework_title || existingReport.homeworkTitle || '',
                homeworkDueDate: normalizeDate(existingReport.homework_due_date || existingReport.homeworkDueDate || ''),
                homeworkInstructions: existingReport.homework_instructions || existingReport.homeworkInstructions || '',
                completionPercentage: existingReport.completion_percentage !== undefined ? existingReport.completion_percentage : 100,
                parentCommAnnouncement: existingReport.parent_announcement || existingReport.parent_comm_announcement || existingReport.parentCommAnnouncement || '',
                parentCommUpcoming: existingReport.parent_comm_upcoming || existingReport.parentCommUpcoming || '',
                youtubeUrl: existingReport.youtubeUrl || existingReport.youtube_url || '',
                youtubeDescription: existingReport.youtubeDescription || existingReport.youtube_description || '',
                youtubeUrl2: existingReport.youtubeUrl2 || existingReport.youtube_url_2 || '',
                youtubeDescription2: existingReport.youtubeDescription2 || existingReport.youtube_description_2 || '',
                youtubeUrl3: existingReport.youtubeUrl3 || existingReport.youtube_url_3 || '',
                youtubeDescription3: existingReport.youtubeDescription3 || existingReport.youtube_description_3 || '',
                selectedLessons: extractedLessons
            }));
            setImages(existingReport.moments_photos || existingReport.momentsPhotos || existingReport.media_files || existingReport.mediaFiles || []);
            reportPopulatedRef.current = true;
            
            // Free up the date and lessons so they don't block the edit
            setUsedDates(prev => {
                const newSet = new Set(prev);
                newSet.delete(reportDate);
                return newSet;
            });
            
            const rawSelLessons = existingReport.selected_lessons || existingReport.selectedLessons;
            const selLessons = Array.isArray(rawSelLessons) && rawSelLessons.length > 0 ? rawSelLessons : null;
            if (selLessons) {
                setUsedLessonIds(prev => {
                  const newSet = new Set(prev);
                  selLessons.forEach(l => {
                      if (l.chapter_id) newSet.delete(String(l.chapter_id));
                      if (l.sprint_id) newSet.delete(String(l.sprint_id));
                      if (l.id) newSet.delete(String(l.id));
                  });
                  if (existingReport.chapter_id) newSet.delete(String(existingReport.chapter_id));
                  return newSet;
                });
                // Track which IDs belong to the report being edited
                const originalSet = new Set();
                selLessons.forEach(l => {
                  if (l.chapter_id) originalSet.add(String(l.chapter_id));
                  if (l.sprint_id) originalSet.add(String(l.sprint_id));
                  if (l.id) originalSet.add(String(l.id));
                });
                if (existingReport.chapter_id) originalSet.add(String(existingReport.chapter_id));
                setOriginalEditLessonIds(originalSet);
            } else if (existingReport.chapter_id) {
                setUsedLessonIds(prev => {
                  const newSet = new Set(prev);
                  newSet.delete(String(existingReport.chapter_id));
                  return newSet;
                });
                setOriginalEditLessonIds(new Set([String(existingReport.chapter_id)]));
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
        const res = await partnershipService.getClassesOverview().catch(() => ({ data: [] }));
        const all = Array.isArray(res.data) ? res.data : [];
        const found = all.find(c => String(c.class_id || c.id) === String(classId)) || {};
        setClassDetails(found);
      } catch (err) {
        console.error("Failed to fetch class details:", err);
      }
    };
    if (classId) fetchClassDetails();
    
    const fetchPartnershipDetails = async () => {
      try {
        const res = await api.get(`/partner/schools/${partnershipId}`, { skipGlobalErrorLogging: true });
        const name = res.data?.partnership_name || res.data?.name || res.data?.partnershipName || res.data?.school_name || (res.data?.partnership_color ? (res.data.partnership_color.toLowerCase().includes('partnership') ? res.data.partnership_color : `${res.data.partnership_color} Partnership`) : res.data?.description);
        if (name) {
          setFormData(prev => ({ ...prev, partnershipName: name }));
        }
      } catch {
        console.warn("Partnership details fetch skipped for this role.");
      }
    };
    if (partnershipId) fetchPartnershipDetails();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classId, partnershipId, isTeacher, location.state]);

  // Auto-detect and populate existing report if formData.classDate matches an existing report
  React.useEffect(() => {
    if (reportPopulatedRef.current || !existingReports.length || !formData.classDate) return;

    const existingReport = existingReports.find(r => {
      const d = normalizeDate(r.session_date || r.sessionDate || r.class_date || r.classDate);
      return d && d === normalizeDate(formData.classDate);
    });

    if (existingReport) {
      const targetId = existingReport.report_id || existingReport.weekly_report_id || existingReport.id;
      if (editReportId !== targetId) {
        const selectedDate = formData.classDate;
        queueMicrotask(() => {
          // Show confirmation popup: user can edit existing or select another date
          setModalConfig({
            open: true,
            title: 'Report Already Exists',
            message: `A report for ${selectedDate} has already been created ("${existingReport.report_title || existingReport.reportTitle || 'Weekly Report'}"). Would you like to edit this report or pick another date?`,
            type: 'confirm',
            confirmText: 'Edit Report',
            cancelText: 'Select Another Date',
            onConfirm: () => {
              setModalConfig({ open: false });
              setEditReportId(targetId);
              setFormData(prev => ({
                ...prev,
                classDate: selectedDate,
                reportTitle: existingReport.report_title || existingReport.reportTitle || '',
                lessonSummary: existingReport.lesson_summary || existingReport.lessonSummary || existingReport.summary || '',
                highlights: (existingReport.key_concepts || existingReport.keyConcepts || []).map(hc => {
                  if (typeof hc === 'string') {
                    try { return JSON.parse(hc); } catch { return { title: hc, description: '' }; }
                  }
                  return hc || { title: '', description: '' };
                }),
                projectCompleted: existingReport.project_completed || existingReport.projectCompleted || '',
                instructorNotes: existingReport.instructor_notes || existingReport.instructorNotes || '',
                nextWeekPreview: existingReport.whats_coming_next || existingReport.next_week_preview || existingReport.nextWeekPreview || '',
                homeworkTitle: existingReport.homework_title || existingReport.homeworkTitle || '',
                homeworkDueDate: existingReport.homework_due_date || existingReport.homeworkDueDate || '',
                homeworkInstructions: existingReport.homework_instructions || existingReport.homeworkInstructions || '',
                completionPercentage: existingReport.completion_percentage !== undefined ? existingReport.completion_percentage : 100,
                parentCommAnnouncement: existingReport.parent_announcement || existingReport.parent_comm_announcement || existingReport.parentCommAnnouncement || '',
                parentCommUpcoming: existingReport.parent_comm_upcoming || existingReport.parentCommUpcoming || '',
                youtubeUrl: existingReport.youtubeUrl || existingReport.youtube_url || '',
                youtubeDescription: existingReport.youtubeDescription || existingReport.youtube_description || '',
                youtubeUrl2: existingReport.youtubeUrl2 || existingReport.youtube_url_2 || '',
                youtubeDescription2: existingReport.youtubeDescription2 || existingReport.youtube_description_2 || '',
                youtubeUrl3: existingReport.youtubeUrl3 || existingReport.youtube_url_3 || '',
                youtubeDescription3: existingReport.youtubeDescription3 || existingReport.youtube_description_3 || '',
                selectedLessons: (existingReport.selected_lessons?.length ? existingReport.selected_lessons : existingReport.selectedLessons?.length ? existingReport.selectedLessons : (existingReport.chapter_id ? [{ id: String(existingReport.chapter_id), chapter_id: existingReport.chapter_id, sprint_id: existingReport.chapter_id }] : [])).map(l => {
                  const chId = String(l.chapter_id || l.sprint_id || l.id || existingReport.chapter_id || '');
                  return {
                    ...l,
                    chapter_id: l.chapter_id || chId,
                    sprint_id: l.sprint_id || chId,
                    id: chId,
                    sprint: l.sprint || l.lessonText || l.title || ''
                  };
                })
              }));
              setImages(existingReport.moments_photos || existingReport.momentsPhotos || existingReport.media_files || existingReport.mediaFiles || []);
              reportPopulatedRef.current = true;

              setUsedDates(prev => {
                const newSet = new Set(prev);
                newSet.delete(selectedDate);
                return newSet;
              });

              const rawSelLessons = existingReport.selected_lessons || existingReport.selectedLessons;
              const selLessons = Array.isArray(rawSelLessons) && rawSelLessons.length > 0 ? rawSelLessons : null;
              if (selLessons) {
                setUsedLessonIds(prev => {
                  const newSet = new Set(prev);
                  selLessons.forEach(l => {
                    if (l.chapter_id) newSet.delete(String(l.chapter_id));
                    if (l.sprint_id) newSet.delete(String(l.sprint_id));
                    if (l.id) newSet.delete(String(l.id));
                  });
                  if (existingReport.chapter_id) newSet.delete(String(existingReport.chapter_id));
                  return newSet;
                });
                const originalSet = new Set();
                selLessons.forEach(l => {
                  if (l.chapter_id) originalSet.add(String(l.chapter_id));
                  if (l.sprint_id) originalSet.add(String(l.sprint_id));
                  if (l.id) originalSet.add(String(l.id));
                });
                if (existingReport.chapter_id) originalSet.add(String(existingReport.chapter_id));
                setOriginalEditLessonIds(originalSet);
              } else if (existingReport.chapter_id) {
                setUsedLessonIds(prev => {
                  const newSet = new Set(prev);
                  newSet.delete(String(existingReport.chapter_id));
                  return newSet;
                });
                setOriginalEditLessonIds(new Set([String(existingReport.chapter_id)]));
              }
            },
            onCancel: () => {
              setModalConfig({ open: false });
              setEditReportId(null);
              setFormData(prev => ({ ...prev, classDate: '' }));
            }
          });
        });
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.classDate, existingReports, editReportId]);
  React.useEffect(() => {
    const fetchSprints = async () => {
      try {
        const params = {};
        if (partnershipId) params.school_id = partnershipId;
        if (classId) params.class_id = classId;
        const response = await partnershipService.getChapters(params).catch(() => ({ data: [] }));
        const chapterData = Array.isArray(response.data) ? response.data : [];
        
        const withLessons = chapterData.map(ch => ({
          ...ch,
          lessons: Array.isArray(ch.lessons) ? ch.lessons.sort((a, b) => a.lesson_number - b.lesson_number) : []
        }));
        setSprints(withLessons);
      } catch (err) {
        console.error("Failed to fetch curriculum:", err);
      } finally {
        setLoadingSprints(false);
      }
    };
    fetchSprints();
  }, [classId, partnershipId, isTeacher]);

  // Auto-select first available (unreported) chapter ONLY when creating a new report (not editing)
  React.useEffect(() => {
    // Skip entirely if:
    // - we're in edit mode (editReportId is set)
    // - the report fields have already been populated from an existing report
    // - user has already selected something
    if (editReportId || reportPopulatedRef.current || !sprints.length || formData.selectedLessons.length > 0) {
      console.log("🔍 [REPORT DEBUG 5] Skipping New Report Auto-Select -> editReportId:", editReportId, "populated:", reportPopulatedRef.current, "selectedCount:", formData.selectedLessons.length);
      return;
    }
    
    const firstAvailable = sprints.find(sprint => {
      const chapterIdStr = String(sprint.chapter_id || sprint.id || sprint.sprint_id || '');
      const isCompleted = usedLessonIds.has(chapterIdStr) || Boolean(sprint.is_completed || sprint.isCompleted);
      return !isCompleted;
    });

    if (firstAvailable) {
      const chapterId = firstAvailable.chapter_id || firstAvailable.id || firstAvailable.sprint_id;
      const sprintSeq = firstAvailable.chapter_number || firstAvailable.sequence || firstAvailable.sprint_number || 1;
      const chapterTitle = firstAvailable.chapter_title || firstAvailable.sprint_name || firstAvailable.title || firstAvailable.sprint_title || 'Unnamed Chapter';
      const sprintBase = `Chapter ${sprintSeq}: ${chapterTitle}`;
      console.log("🔍 [REPORT DEBUG 6] New Report Auto-Selected Chapter:", sprintBase);
      
      queueMicrotask(() => {
        setFormData(prev => {
          if (prev.selectedLessons.length > 0) return prev;
          
          let newCompletionPercentage = prev.completionPercentage;
          if (sprints.length > 0) {
            newCompletionPercentage = Math.min(Math.round((sprintSeq / sprints.length) * 100), 100);
          }

          return {
            ...prev,
            selectedLessons: [{
              id: String(chapterId),
              sprint_id: chapterId,
              chapter_id: chapterId,
              sprint: sprintBase,
              lessonText: sprintBase
            }],
            completionPercentage: newCompletionPercentage
          };
        });
      });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sprints, usedLessonIds, editReportId]);

  React.useEffect(() => {
    if (classId && campusId && currentStep === 1) {
      const fetchStudents = async () => {
        setIsLoadingStudents(true);
        try {
          let mapped = [];
          const studentEndpoint = isTeacher ? `/teacher/partner-classes/${classId}/students` : `/partner/classes/${classId}/students`;
          const studentRes = await api.get(studentEndpoint, { skipGlobalErrorLogging: true }).catch(() => ({ data: [] }));
          const studentData = Array.isArray(studentRes.data) ? studentRes.data : [];
          mapped = studentData.map(s => ({
            ...s,
            id: s.student_id,
            name: `${s.first_name || ''} ${s.last_name || ''}`.trim() || s.student_name || 'Unknown Student',
          }));
          

          if (formData.classDate) {
            const classDateObj = new Date(`${formData.classDate}T23:59:59`);
            mapped = mapped.filter(s => {
              const eDate = s.enrolled_at || s.enrolledAt || s.created_at;
              if (!eDate) return true;
              try {
                const enrollmentDate = new Date(eDate);
                return enrollmentDate <= classDateObj;
              } catch {
                return true;
              }
            });
          }

          setStudents(mapped);
          
          let attendanceMap = {};
          if (formData.classDate) {
            try {
              const attEndpoint = isTeacher ? `/teacher/partner-classes/${classId}/attendance` : `/partner/classes/${classId}/attendance`;
              const attRes = await api.get(attEndpoint, { params: { attendance_date: formData.classDate }, skipGlobalErrorLogging: true }).catch(() => ({ data: [] }));
              const attData = Array.isArray(attRes.data) ? attRes.data : [];
              attData.forEach(a => {
                if (a.is_present !== null && a.is_present !== undefined) {
                  attendanceMap[String(a.student_id)] = a.is_present;
                }
              });
            } catch {
              // ignore
            }
          }

          const presentIds = mapped.filter(s => attendanceMap[String(s.id)] === true).map(s => s.id);
          const absentIds = mapped.filter(s => attendanceMap[String(s.id)] === false).map(s => s.id);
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
  }, [classId, campusId, isTeacher, currentStep, formData.classDate]);

  // Auto-populate next week preview based on next unreported chapter
  // Only auto-populate if NOT in edit mode (to not overwrite the existing value)
  React.useEffect(() => {
    if (!sprints.length || formData.selectedLessons.length === 0) return;
    // In edit mode, don't overwrite the already-loaded nextWeekPreview
    if (editReportId && reportPopulatedRef.current) return;

    const selectedChapterIds = new Set(formData.selectedLessons.map(sl => String(sl.chapter_id || sl.sprint_id || sl.id)));
    const selectedSprints = sprints.filter(s => selectedChapterIds.has(String(s.chapter_id || s.id || s.sprint_id || '')));
    if (selectedSprints.length === 0) return;

    const maxSeq = Math.max(...selectedSprints.map(s => s.chapter_number || s.sequence || s.sprint_number || 0));
    const nextChapter = sprints.find(s => (s.chapter_number || s.sequence || s.sprint_number || 0) === maxSeq + 1);

    let previewText = '';
    if (nextChapter) {
      const seq = nextChapter.chapter_number || nextChapter.sequence || nextChapter.sprint_number || '';
      const title = nextChapter.chapter_title || nextChapter.sprint_name || nextChapter.title || 'Upcoming Chapter';
      previewText = `Chapter ${seq}: ${title}`;
    } else {
      previewText = 'End of curriculum reached.';
    }

    if (formData.nextWeekPreview !== previewText) {
      setTimeout(() => setFormData(prev => ({ ...prev, nextWeekPreview: previewText })), 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.selectedLessons, sprints]);

  const handleChange = (e) => setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  const handleBlur = (e) => {
    if (e.target.name) {
      autoSaveReport(e.target.name, e.target.value);
    }
  };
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
    const normalizedClassDate = normalizeDate(formData.classDate);

    if (currentStep === 1) {
       if (!formData.classDate) {
         newErrors.classDate = 'Please select a class date before continuing.';
       } else if (usedDates.has(normalizedClassDate)) {
         newErrors.classDate = 'A report for this date already exists.';
       }
       if (!formData.reportTitle.trim()) {
         newErrors.reportTitle = 'Please enter a Report Title before continuing.';
       }
       if (students.length > 0 && selectedStudentsList.length + absentStudentsList.length < students.length) {
         newErrors.attendance = 'Please mark attendance (Present or Absent) for all students before continuing.';
       }
    } else if (currentStep === 2) {
      if (formData.selectedLessons.length === 0) {
        newErrors.selectedLessons = 'Please select at least one curriculum chapter.';
      }
      if (formData.lessonSummary.trim().length < 100) {
        newErrors.lessonSummary = `Lesson Summary must be at least 100 characters long (currently ${formData.lessonSummary.trim().length}/100).`;
      }
      if (!formData.projectCompleted.trim()) {
        newErrors.projectCompleted = 'Activity Completed is required.';
      }
      if (!formData.instructorNotes.trim()) {
        newErrors.instructorNotes = 'Instructor Notes are required.';
      }
    }
    
    setValidationErrors(newErrors);
    
    if (Object.keys(newErrors).length > 0) {
      return;
    }

    if (currentStep < steps.length) {
      setCurrentStep(s => s + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };
  
  const autoSaveReport = async (fieldName = null, fieldValue = null) => {
    // Only auto-save if we have the minimum basics for a draft
    if (!formData.classDate || !formData.reportTitle?.trim()) return;
    if (isPublishing || isAutoSavingRef.current) return;
    
    isAutoSavingRef.current = true;
    setIsAutoSaving(true);
    try {
      if (editReportId && fieldName) {
        const fieldMapping = {
          classDate: 'class_date',
          reportTitle: 'report_title',
          lessonSummary: 'lesson_summary',
          projectCompleted: 'project_completed',
          instructorNotes: 'instructor_notes',
          homeworkInstructions: 'homework_instructions',
          parentCommAnnouncement: 'parent_announcement',
          completionPercentage: 'completion_percentage',
          selected_lessons: 'selected_lessons',
          youtubeUrl: 'youtube_url',
          youtubeDescription: 'youtube_description',
          youtubeUrl2: 'youtube_url_2',
          youtubeDescription2: 'youtube_description_2',
          youtubeUrl3: 'youtube_url_3',
          youtubeDescription3: 'youtube_description_3',
          bannerImageUrl: 'banner_image_url'
        };
        const patchPayload = { 
          [fieldName]: fieldValue,
          [fieldMapping[fieldName] || fieldName]: fieldValue
        };
        const endpoint = isTeacher ? `/teacher/partner-classes/${classId}/reports/${editReportId}` : `/partner/classes/${classId}/reports/${editReportId}`;
        await api.patch(endpoint, patchPayload, { skipGlobalErrorLogging: true });
        return;
      }

      const instNotes = formData.instructorNotes || `${formData.teacherNotesBehavior} ${formData.teacherNotesPerformance} ${formData.teacherNotesAchievements} ${formData.teacherNotesImprovements}`;
      const photos = images.map(img => typeof img === 'string' ? img : img.url).filter(Boolean);
      const backendPayload = { 
        class_id: classId,
        chapter_id: formData.selectedLessons?.length > 0 ? (formData.selectedLessons[0].chapter_id || formData.selectedLessons[0].sprint_id || formData.selectedLessons[0].id || formData.selectedLessons[0]) : null,
        lesson_id: formData.selectedLessons?.length > 0 && formData.selectedLessons[0].lesson_number ? formData.selectedLessons[0].id : null,
        classDate: normalizeDate(formData.classDate),
        class_date: normalizeDate(formData.classDate),
        reportTitle: formData.reportTitle,
        report_title: formData.reportTitle,
        lessonSummary: formData.lessonSummary,
        lesson_summary: formData.lessonSummary,
        keyConcepts: formData.highlights.map(h => JSON.stringify(h)),
        key_concepts: formData.highlights.map(h => JSON.stringify(h)),
        projectCompleted: formData.projectCompleted,
        project_completed: formData.projectCompleted,
        instructorNotes: instNotes,
        instructor_notes: instNotes,
        homeworkInstructions: formData.homeworkInstructions,
        homework_instructions: formData.homeworkInstructions,
        completion_percentage: formData.completionPercentage,
        completionPercentage: formData.completionPercentage,
        parentCommAnnouncement: formData.parentCommAnnouncement,
        parent_announcement: formData.parentCommAnnouncement,
        momentsPhotos: photos,
        moments_photos: photos,
        youtubeUrl: formData.youtubeUrl || null,
        youtube_url: formData.youtubeUrl || null,
        youtubeDescription: formData.youtubeDescription || null,
        youtube_description: formData.youtubeDescription || null,
        youtubeUrl2: formData.youtubeUrl2 || null,
        youtube_url_2: formData.youtubeUrl2 || null,
        youtubeDescription2: formData.youtubeDescription2 || null,
        youtube_description_2: formData.youtubeDescription2 || null,
        youtubeUrl3: formData.youtubeUrl3 || null,
        youtube_url_3: formData.youtubeUrl3 || null,
        youtubeDescription3: formData.youtubeDescription3 || null,
        youtube_description_3: formData.youtubeDescription3 || null,
        selected_lessons: formData.selectedLessons || [],
        selectedLessons: formData.selectedLessons || [],
        banner_image_url: formData.bannerImageUrl || null
      };
      
      if (editReportId) {
        const endpoint = isTeacher ? `/teacher/partner-classes/${classId}/reports/${editReportId}` : `/partner/classes/${classId}/reports/${editReportId}`;
        await api.put(endpoint, backendPayload, { skipGlobalErrorLogging: true }).catch(async (err) => {
          if (err.response?.status === 405) {
            return api.patch(endpoint, backendPayload, { skipGlobalErrorLogging: true });
          }
          throw err;
        });
      } else {
        const endpoint = isTeacher ? `/teacher/partner-classes/${classId}/reports` : `/partner/classes/${classId}/reports`;
        const res = await api.post(endpoint, backendPayload, { skipGlobalErrorLogging: true });
        if (res.data) {
          const newId = res.data.report_id || res.data.id || res.data.weekly_report_id;
          if (newId) {
            reportPopulatedRef.current = true;
            setEditReportId(newId);
            setIsNewDraft(true);
            setExistingReports(prev => [...prev, { ...res.data, report_id: newId, class_date: formData.classDate }]);
          }
        }
      }
    } catch (error) {
      console.error("Auto-save failed:", error);
    } finally {
      isAutoSavingRef.current = false;
      setIsAutoSaving(false);
    }
  };

  const handleSave = async () => {
    if (isPublishing) return;
    if (images.some(img => typeof img === 'string' ? img.startsWith('blob:') : img.url?.startsWith('blob:'))) {
      alert("Please wait a moment for all photos to finish uploading before saving.");
      return;
    }

    const normalizedClassDate = normalizeDate(formData.classDate);
    let newErrors = {};
    if (!formData.classDate) {
      newErrors.classDate = 'Please select a class date.';
    }
    if (!formData.reportTitle.trim()) {
      newErrors.reportTitle = 'Please enter a Report Title.';
    }
    if (formData.selectedLessons.length === 0) {
      newErrors.selectedLessons = 'Please select at least one curriculum chapter.';
    }
    if (formData.lessonSummary.trim().length < 100) {
      newErrors.lessonSummary = `Lesson Summary must be at least 100 characters long (currently ${formData.lessonSummary.trim().length}/100).`;
    }
    if (!formData.projectCompleted.trim()) {
      newErrors.projectCompleted = 'Activity Completed is required.';
    }
    if (!formData.instructorNotes.trim()) {
      newErrors.instructorNotes = 'Instructor Notes are required.';
    }

    if (Object.keys(newErrors).length > 0) {
      setValidationErrors(newErrors);
      setModalConfig({
        open: true,
        title: 'Required Fields Missing',
        message: `Please complete all required fields before saving:\n\n• ${Object.values(newErrors).join('\n• ')}`,
        type: 'alert'
      });
      return;
    }

    if (isAutoSavingRef.current) {
        // Wait a moment in case an autosave is currently creating the report ID
        await new Promise(resolve => setTimeout(resolve, 500));
    }
    setIsPublishing(true);
    try {
      const instNotes = formData.instructorNotes || `${formData.teacherNotesBehavior} ${formData.teacherNotesPerformance} ${formData.teacherNotesAchievements} ${formData.teacherNotesImprovements}`;
      const photos = images.map(img => typeof img === 'string' ? img : img.url).filter(Boolean);
      const backendPayload = { 
        class_id: classId,
        chapter_id: formData.selectedLessons?.length > 0 ? (formData.selectedLessons[0].chapter_id || formData.selectedLessons[0].sprint_id || formData.selectedLessons[0].id || formData.selectedLessons[0]) : null,
        lesson_id: formData.selectedLessons?.length > 0 && formData.selectedLessons[0].lesson_number ? formData.selectedLessons[0].id : null,
        classDate: normalizedClassDate,
        class_date: normalizedClassDate,
        reportTitle: formData.reportTitle,
        report_title: formData.reportTitle,
        lessonSummary: formData.lessonSummary,
        lesson_summary: formData.lessonSummary,
        keyConcepts: formData.highlights.map(h => JSON.stringify(h)),
        key_concepts: formData.highlights.map(h => JSON.stringify(h)),
        projectCompleted: formData.projectCompleted,
        project_completed: formData.projectCompleted,
        instructorNotes: instNotes,
        instructor_notes: instNotes,
        homeworkInstructions: formData.homeworkInstructions,
        homework_instructions: formData.homeworkInstructions,
        completion_percentage: formData.completionPercentage,
        completionPercentage: formData.completionPercentage,
        parentCommAnnouncement: formData.parentCommAnnouncement,
        parent_announcement: formData.parentCommAnnouncement,
        momentsPhotos: photos,
        moments_photos: photos,
        youtubeUrl: formData.youtubeUrl || null,
        youtube_url: formData.youtubeUrl || null,
        youtubeDescription: formData.youtubeDescription || null,
        youtube_description: formData.youtubeDescription || null,
        youtubeUrl2: formData.youtubeUrl2 || null,
        youtube_url_2: formData.youtubeUrl2 || null,
        youtubeDescription2: formData.youtubeDescription2 || null,
        youtube_description_2: formData.youtubeDescription2 || null,
        youtubeUrl3: formData.youtubeUrl3 || null,
        youtube_url_3: formData.youtubeUrl3 || null,
        youtubeDescription3: formData.youtubeDescription3 || null,
        youtube_description_3: formData.youtubeDescription3 || null,
        selected_lessons: formData.selectedLessons || [],
        selectedLessons: formData.selectedLessons || [],
        banner_image_url: formData.bannerImageUrl || null
      };
      if (editReportId) {
        const endpoint = isTeacher ? `/teacher/partner-classes/${classId}/reports/${editReportId}` : `/partner/classes/${classId}/reports/${editReportId}`;
        await api.put(endpoint, backendPayload, { skipGlobalErrorLogging: true }).catch(async (err) => {
          if (err.response?.status === 405) {
            return api.patch(endpoint, backendPayload);
          }
          throw err;
        });
      } else {
        const endpoint = isTeacher ? `/teacher/partner-classes/${classId}/reports` : `/partner/classes/${classId}/reports`;
        await api.post(endpoint, backendPayload);
      }
      
      setModalConfig({
        open: true,
        title: 'Report Saved',
        message: 'The weekly report has been successfully saved. You can now share it with parents from the reports list.',
        type: 'success'
      });
    } catch (error) {
      console.error("Error saving partnership report:", error);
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
    <div className="min-h-screen flex-1 flex flex-col font-sans gap-3 p-6 md:p-8 bg-slate-50 relative overflow-hidden">
      {/* Top Header Navigation */}
      <div className="flex items-center justify-between shrink-0 z-10 py-2 relative">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="flex items-center justify-center w-10 h-10 rounded-2xl bg-white text-slate-500 hover:text-[#1865F2] shadow-sm border border-slate-200 hover:border-blue-300 transition-all duration-300 hover:scale-105">
            <ArrowLeft className="w-5 h-5" />
          </button>
        </div>

        <div className="text-center absolute left-1/2 -translate-x-1/2 pointer-events-none">
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">Partnership Report</h1>
          <p className="text-xs font-bold text-slate-500 mt-0.5">
            {[formData.partnershipName, classDetails?.class_name || classDetails?.name || location.state?.className].filter(Boolean).join(' • ') || 'Loading School & Class details...'}
          </p>
        </div>

        <div className="flex items-center gap-4">
          {(window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') && (
            <button
              type="button"
              onClick={() => {
                const today = new Date();
                const year = today.getFullYear();
                const month = String(today.getMonth() + 1).padStart(2, '0');
                const day = String(today.getDate()).padStart(2, '0');
                const dateStr = `${year}-${month}-${day}`;

                // Mark all enrolled students as present
                if (students && students.length > 0) {
                  setSelectedStudentsList(students.map(s => s.id));
                  setAbsentStudentsList([]);
                }

                setFormData(prev => ({
                  ...prev,
                  classDate: prev.classDate || dateStr,
                  reportTitle: prev.reportTitle || `Session Report - ${formData.partnershipName || 'Class'}`,
                  projectCompleted: prev.projectCompleted || 'Built interactive STEM project & conducted group experiment.',
                  lessonSummary: prev.lessonSummary || 'Students engaged in today\'s hands-on lab exercise. We covered key concepts, performed step-by-step problem solving, and achieved all curriculum objectives for the session.',
                  instructorNotes: prev.instructorNotes || 'Class showed great enthusiasm and completed tasks ahead of schedule.',
                  homeworkTitle: prev.homeworkTitle || 'Workbook Exercise 4',
                  homeworkDueDate: prev.homeworkDueDate || dateStr,
                  homeworkInstructions: prev.homeworkInstructions || 'Review pages 12-15 and answer questions 1 to 5.',
                  parentCommAnnouncement: prev.parentCommAnnouncement || 'Upcoming Parent-Teacher Showcase next Friday.',
                  parentCommUpcoming: prev.parentCommUpcoming || 'Bring science kit and workbook for next class.',
                  highlights: [
                    { title: 'Great Problem Solving', description: 'Demonstrated excellent critical thinking skills during the lab.' },
                    { title: 'Teamwork Star', description: 'Collaborated effectively with peers to complete project early.' },
                    { title: '', description: '' }
                  ]
                }));
              }}
              className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-black rounded-xl shadow-sm transition-all flex items-center gap-1.5"
              title="Dev Only: Auto-fill report fields"
            >
              <span>⚡ Auto Fill (Dev)</span>
            </button>
          )}

          {isAutoSaving && <span className="text-xs font-bold text-blue-500 flex items-center gap-2 bg-blue-50 px-3 py-1.5 rounded-full"><Loader2 className="w-4 h-4 animate-spin" /> Saving...</span>}
          <button
            onClick={currentStep === 5 ? handleSave : nextStep}
            disabled={isPublishing || (currentStep === 5 && images.some(img => typeof img === 'string' ? img.startsWith('blob:') : img.url?.startsWith('blob:')))}
            className={`group flex items-center gap-2 px-8 py-3 text-sm font-black rounded-2xl shadow-lg transition-all duration-300 ${currentStep === 5 ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-500/20' : 'bg-[#1865F2] hover:bg-blue-700 text-white shadow-blue-500/20'} disabled:opacity-50 disabled:cursor-not-allowed hover:-translate-y-0.5`}
          >
            {isPublishing ? <Loader2 className="w-5 h-5 animate-spin" /> : currentStep === 5 ? <><Check className="w-4 h-4" /> {editReportId ? 'Update Report' : 'Save Report'}</> : <>Next Step <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" /></>}
          </button>
        </div>
      </div>

      {/* Stepper */}
      <div className="max-w-3xl mx-auto w-full shrink-0 mb-2 mt-4 z-10 pt-1 pb-0">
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

      {/* Form Area */}
      <div className="flex-1 overflow-y-auto px-2 py-2 z-10">
          <AnimatePresence mode="wait">
            {currentStep === 2 && (
            <motion.div key="s2" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.3, ease: "easeOut" }} className="max-w-6xl mx-auto w-full grid grid-cols-1 lg:grid-cols-2 gap-8 h-full min-h-0">
              <div className="flex flex-col gap-8">
                <div className="bg-white border border-slate-200/80 rounded-2xl p-8 shadow-sm flex flex-col flex-1 min-h-[350px]">
                   <div className="flex items-center justify-between mb-6">
                     <h2 className="text-lg font-black text-slate-800 flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700"><Check className="w-4 h-4" /></div>
                        Curriculum Focus
                     </h2>
                     {validationErrors.selectedLessons && <span className="text-[10px] font-black text-rose-500 bg-rose-50 px-3 py-1.5 rounded-xl border border-rose-100">{validationErrors.selectedLessons}</span>}
                   </div>
                   <div className="flex-1 overflow-y-auto custom-scrollbar rounded-2xl bg-slate-50/50 border border-slate-100 shadow-inner p-4">
                                    {loadingSprints ? (
                                       <div className="text-center py-4 text-xs font-bold text-slate-400">Loading curriculum...</div>
                                     ) : sprints.length === 0 ? (
                                        <div className="text-center py-6 px-4 flex flex-col items-center justify-center gap-3">
                                          <span className="text-xs font-bold text-slate-500">No curriculum chapters found for this partnership.</span>
                                          <button 
                                            onClick={() => navigate(`${campusPrefix}/partnerships/${partnershipId}/classes/${classId}/curriculum`)}
                                            className="px-4 py-2 bg-[#1865F2] text-white text-[11px] font-black rounded-lg hover:bg-blue-600 transition-colors shadow-sm"
                                          >
                                            Create Curriculum
                                          </button>
                                        </div>
                                     ) : sprints.map((sprint, i) => {
                                       const chapterId = sprint.chapter_id || sprint.id || sprint.sprint_id;
                                       const chapterIdStr = String(chapterId || '');
                                       const sprintSeq = sprint.chapter_number || sprint.sequence || sprint.sprint_number || i + 1;
                                       const chapterTitle = sprint.chapter_title || sprint.sprint_name || sprint.title || sprint.sprint_title || 'Unnamed Chapter';
                                       const sprintBase = `Chapter ${sprintSeq}: ${chapterTitle}`;
                                       const isChapterSelected = formData.selectedLessons.some(l =>
                                         String(l.chapter_id) === chapterIdStr || String(l.sprint_id) === chapterIdStr || String(l.id) === chapterIdStr || l.sprint === sprintBase
                                       );
                                       const isInOriginalEdit = originalEditLessonIds.has(chapterIdStr);
                                       const isChapterCompleted = !isInOriginalEdit && (usedLessonIds.has(chapterIdStr) || Boolean(sprint.is_completed || sprint.isCompleted));

                                       const handleChapterClick = () => {
                                         if (isChapterCompleted) return; // Prevent selecting chapters already filled in previous reports
                                         setFormData(prev => {
                                           const alreadySelected = prev.selectedLessons.some(l =>
                                             String(l.chapter_id) === chapterIdStr || String(l.sprint_id) === chapterIdStr || String(l.id) === chapterIdStr || l.sprint === sprintBase
                                           );
                                           let newSelections = alreadySelected
                                             ? prev.selectedLessons.filter(l =>
                                                 String(l.chapter_id) !== chapterIdStr && String(l.sprint_id) !== chapterIdStr && String(l.id) !== chapterIdStr && l.sprint !== sprintBase
                                               )
                                             : [...prev.selectedLessons, {
                                                 id: chapterIdStr,
                                                 sprint_id: chapterId,
                                                 chapter_id: chapterId,
                                                 sprint: sprintBase,
                                                 lessonText: sprintBase,
                                                 total_chapters: sprints.length
                                               }];
                                           let newCompletionPercentage = prev.completionPercentage;
                                           if (newSelections.length > 0 && sprints.length > 0) {
                                             let maxSeq = 1;
                                             newSelections.forEach(sel => {
                                               const sprintObj = sprints.find(s => String(s.chapter_id || s.id || s.sprint_id) === String(sel.id));
                                               if (sprintObj) {
                                                 const num = sprintObj.chapter_number || sprintObj.sequence || sprintObj.sprint_number || 1;
                                                 if (num > maxSeq) maxSeq = num;
                                               } else {
                                                 // Fallback to regex if somehow sprintObj is missing
                                                 const match = sel.sprint.match(/(?:chapter|sprint)\s*(\d+)/i);
                                                 if (match) {
                                                   const num = parseInt(match[1], 10);
                                                   if (num > maxSeq) maxSeq = num;
                                                 }
                                               }
                                             });
                                             newCompletionPercentage = Math.min(Math.round((maxSeq / sprints.length) * 100), 100);
                                             
                                             // Tag all selections with the percentage so it travels through the API
                                             newSelections = newSelections.map(s => ({...s, completion_percentage: newCompletionPercentage, total_chapters: sprints.length}));
                                           } else if (newSelections.length === 0) {
                                             newCompletionPercentage = 0;
                                           }

                                           if (prev.classDate && prev.reportTitle) {
                                             setTimeout(() => {
                                                autoSaveReport('selected_lessons', newSelections);
                                                autoSaveReport('completion_percentage', newCompletionPercentage);
                                             }, 0);
                                           }
                                           return { ...prev, selectedLessons: newSelections, completionPercentage: newCompletionPercentage };
                                         });
                                       };

                                       return (
                                           <div
                                             key={chapterId || sprintBase}
                                             onClick={handleChapterClick}
                                             className={`mb-2 px-3.5 py-3 rounded-xl flex items-center justify-between border transition-all ${
                                                isChapterCompleted
                                                  ? 'bg-slate-100/70 border-slate-200 cursor-not-allowed opacity-60'
                                                  : isChapterSelected
                                                    ? 'bg-blue-50/70 border-[#1865F2] shadow-sm cursor-pointer'
                                                    : 'bg-white border-slate-200 hover:border-[#1865F2]/50 hover:bg-blue-50/20 cursor-pointer'
                                             }`}
                                           >
                                             <div className="flex items-center gap-3">
                                               <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                                                 isChapterCompleted
                                                   ? 'bg-emerald-500 border-emerald-500'
                                                   : isChapterSelected
                                                     ? 'bg-[#1865F2] border-[#1865F2]'
                                                     : 'bg-white border-slate-300'
                                               }`}>
                                                 {(isChapterCompleted || isChapterSelected) && <Check className="w-3 h-3 text-white stroke-[3px]" />}
                                               </div>
                                               <div className="flex flex-col">
                                                 <span className={`text-sm font-bold ${
                                                   isChapterCompleted
                                                     ? 'text-slate-500 line-through'
                                                     : isChapterSelected
                                                       ? 'text-[#1865F2]'
                                                       : 'text-slate-800'
                                                 }`}>
                                                   {sprintBase}
                                                 </span>
                                                 {sprint.description && (
                                                   <span className="text-[10px] text-slate-500 font-medium truncate max-w-[240px]">{sprint.description}</span>
                                                 )}
                                               </div>
                                             </div>
                                             {isChapterCompleted && (
                                               <span className="bg-emerald-100 text-emerald-700 px-2.5 py-1 rounded-lg border border-emerald-200 text-[10px] font-extrabold uppercase tracking-wider">Completed</span>
                                             )}
                                           </div>
                                       );
                                    })}
                                 </div>
                  </div>
                </div>

              <div className="bg-white border border-slate-200/80 rounded-2xl p-8 shadow-sm flex flex-col gap-6 overflow-y-auto custom-scrollbar relative">
                  <h2 className="text-lg font-black text-slate-800 flex items-center gap-3 mb-2">
                     <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700"><Check className="w-4 h-4" /></div>
                     Session Insights
                  </h2>
                  
                  <div>
                    <label className={lbl}>Activity Completed <span className="text-rose-500">*</span></label>
                    <input name="projectCompleted" value={formData.projectCompleted} onChange={handleChange} onBlur={handleBlur} placeholder="e.g. Built an LED Circuit" className={`${inp} ${validationErrors.projectCompleted ? 'border-rose-400 ring-4 ring-rose-500/20' : ''}`} />
                    {validationErrors.projectCompleted && <p className="text-rose-500 text-[11px] mt-2 font-bold flex items-center gap-1"><X className="w-3 h-3" /> {validationErrors.projectCompleted}</p>}
                  </div>
                  

                  
                  <div>
                    <div className="flex justify-between items-end mb-2">
                      <label className={lbl.replace('mb-1', 'mb-0')}>Report Summary <span className="text-rose-500">*</span></label>
                      <span className={`text-[10px] font-black px-3 py-1 rounded-xl transition-all ${formData.lessonSummary.length >= 100 ? 'text-emerald-600 bg-emerald-50 border border-emerald-200 shadow-sm' : 'text-amber-600 bg-amber-50 border border-emerald-200'}`}>{formData.lessonSummary.length} / 100 chars</span>
                    </div>
                    <textarea name="lessonSummary" value={formData.lessonSummary} onChange={handleChange} onBlur={handleBlur} placeholder="Provide a detailed summary of what was accomplished today..." className={`${inp} min-h-[160px] resize-none ${validationErrors.lessonSummary ? 'border-rose-400 ring-4 ring-rose-500/20' : ''}`} />
                    {validationErrors.lessonSummary && <p className="text-rose-500 text-[11px] mt-2 font-bold flex items-center gap-1"><X className="w-3 h-3" /> {validationErrors.lessonSummary}</p>}
                  </div>
                  
                  <div>
                    <label className={lbl}>Instructor Notes <span className="text-rose-500">*</span></label>
                    <textarea name="instructorNotes" value={formData.instructorNotes} onChange={handleChange} onBlur={handleBlur} placeholder="Internal observations and highlights (not shown to parents)..." className={`${inp} min-h-[120px] resize-none ${validationErrors.instructorNotes ? 'border-rose-400 ring-4 ring-rose-500/20' : ''}`} />
                    {validationErrors.instructorNotes && <p className="text-rose-500 text-[11px] mt-2 font-bold flex items-center gap-1"><X className="w-3 h-3" /> {validationErrors.instructorNotes}</p>}
                  </div>

                  <div className="pt-6 mt-2 border-t border-slate-100">
                    <div className="flex items-center justify-between mb-1">
                      <label className={lbl}>Standout Moments (Optional Highlights)</label>
                      <button
                        type="button"
                        onClick={() => {
                          const canAdd = formData.highlights.length < 3 && formData.highlights.every(h => h.title.trim() && h.description.trim());
                          if (!canAdd) return;
                          setFormData(prev => ({
                            ...prev,
                            highlights: [...prev.highlights, { title: '', description: '' }]
                          }));
                        }}
                        disabled={formData.highlights.length >= 3 || !formData.highlights.every(h => h.title.trim() && h.description.trim())}
                        className={`flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg transition-all ${
                          formData.highlights.length < 3 && formData.highlights.every(h => h.title.trim() && h.description.trim())
                            ? 'text-[#1865F2] hover:text-blue-700 bg-blue-50 hover:bg-blue-100 cursor-pointer shadow-sm'
                            : 'text-slate-400 bg-slate-100/80 border border-slate-200/60 cursor-not-allowed opacity-60'
                        }`}
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Highlight
                      </button>
                    </div>
                    <p className="text-xs font-semibold text-slate-400 mb-4">Add up to 3 special highlights for specific student achievements.</p>
                    <div className="flex flex-col gap-2.5">
                      {formData.highlights.map((highlight, idx) => (
                        <div key={idx} className="flex flex-col gap-2 p-3 bg-slate-50/50 border border-slate-200/60 rounded-xl hover:border-slate-300 transition-colors relative group">
                          <div className="flex items-center justify-between gap-2">
                            <input 
                              value={highlight.title} 
                              onChange={(e) => { 
                                setFormData(prev => {
                                  const newH = [...prev.highlights];
                                  newH[idx] = { ...newH[idx], title: e.target.value };
                                  return { ...prev, highlights: newH };
                                });
                              }} 
                              onBlur={() => autoSaveReport('keyConcepts', formData.highlights.map(h => JSON.stringify(h)))}
                              placeholder="E.g. Great teamwork!" 
                              className={`${inp} py-1.5 px-3 text-xs flex-1`} 
                            />
                            {formData.highlights.length > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  setFormData(prev => ({
                                    ...prev,
                                    highlights: prev.highlights.filter((_, i) => i !== idx)
                                  }));
                                }}
                                className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors shrink-0"
                                title="Remove Highlight"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                          <textarea 
                            value={highlight.description} 
                            onChange={(e) => { 
                              setFormData(prev => {
                                const newH = [...prev.highlights];
                                newH[idx] = { ...newH[idx], description: e.target.value };
                                return { ...prev, highlights: newH };
                              });
                              e.target.style.height = 'auto';
                              e.target.style.height = `${Math.max(48, e.target.scrollHeight)}px`;
                            }} 
                            onFocus={(e) => {
                              e.target.style.height = 'auto';
                              e.target.style.height = `${Math.max(48, e.target.scrollHeight)}px`;
                            }}
                            onBlur={() => autoSaveReport('keyConcepts', formData.highlights.map(h => JSON.stringify(h)))}
                            placeholder="Detail the highlight here..." 
                            rows={1}
                            className={`${inp} min-h-[48px] overflow-hidden resize-none py-2 px-3 text-xs transition-[height] duration-100`} 
                          />
                        </div>
                      ))}
                    </div>
                  </div>
              </div>
            </motion.div>
            )}
            {currentStep === 1 && (
            <motion.div key="s1" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.3, ease: "easeOut" }} className="max-w-5xl mx-auto w-full h-full min-h-0 flex flex-col">
              
              {/* Attendance Header */}
              <div className="bg-white border border-slate-200/80 rounded-2xl p-6 mb-6 shadow-sm flex items-center justify-between shrink-0 relative">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700">
                    <Check className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-black text-slate-800">Class Attendance</h2>
                    <p className="text-xs font-bold text-slate-400 mt-0.5">Mark who is present today</p>
                  </div>
                </div>
                
                <div className="flex gap-3">
                  <div className="px-4 py-2 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-black uppercase tracking-wider border border-emerald-100 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                    {selectedStudentsList.length} / {students.length} Present
                  </div>
                  {students.length > 0 && selectedStudentsList.length < students.length && (
                    <div className="px-4 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-black uppercase tracking-wider border border-rose-100 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                      {students.length - selectedStudentsList.length} Absent
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 min-h-0">
                  {/* Left Column: Core Details */}
                  <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm flex flex-col shrink-0 relative">
                    <h2 className="text-lg font-black text-slate-800 flex items-center gap-3 mb-6">
                       <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700"><Check className="w-4 h-4" /></div>
                       Core Details
                    </h2>
                    <div className="space-y-5 relative">
                          <div className="relative">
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
                               onBlur={handleBlur}
                               required
                             />
                             {validationErrors.classDate && (
                                <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.classDate}</p>
                             )}
                             {classDetails?.class_day && formData.classDate && new Date(formData.classDate + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase() !== classDetails.class_day.toLowerCase() && (
                                 <p className="text-amber-500 text-[10px] mt-1 font-bold">
                                     Warning: The selected date is not a {classDetails.class_day}.
                                 </p>
                             )}
                          </div>
                          {editReportId ? (
                             <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mt-1 flex items-center justify-between">
                                <p className="text-[#1865F2] text-xs font-bold flex items-center gap-2">
                                   <FileText className="w-4 h-4" /> {isNewDraft ? 'Draft auto-saved.' : 'Editing existing report for this date.'}
                                </p>
                             </div>
                          ) : usedDates.has(formData.classDate) ? (
                             <div className="bg-rose-50 border border-rose-200 rounded-lg p-3 mt-1 flex flex-col gap-2">
                                <p className="text-rose-700 text-xs font-bold flex items-center gap-2">
                                   <X className="w-4 h-4" /> A report for this date already exists.
                                </p>
                             </div>
                          ) : null}
                          <div>
                             <label className={lbl}>Report Title <span className="text-red-500">*</span></label>
                             <input name="reportTitle" value={formData.reportTitle} onChange={handleChange} onBlur={handleBlur} placeholder="e.g. Intro to Solar System" className={`${inp} ${validationErrors.reportTitle ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}`} />
                             {validationErrors.reportTitle && <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.reportTitle}</p>}
                          </div>
                    </div>
                  </div>

                  <div className="lg:col-span-2 min-h-[160px] bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm flex flex-col relative overflow-hidden">
                  
                  <div className="flex items-center justify-between mb-4 relative z-10">
                     <span className="text-xs font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
                       Student Roster
                     </span>
                     <div className="flex items-center gap-2 bg-slate-50/80 p-1 rounded-xl border border-slate-100">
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
                            className={`relative flex flex-col sm:flex-row items-start sm:items-center justify-between py-3 px-4 pl-6 border rounded-xl gap-3 transition-all duration-200 overflow-hidden group ${
                               (isPresent || isAbsent) ? 'bg-white border-blue-200 shadow-sm' : 'bg-slate-50/50 border-slate-200/60 hover:border-slate-300 hover:bg-white'
                            }`}
                          >
                            <div className={`absolute left-0 top-0 bottom-0 w-1.5 transition-colors duration-200 ${
                               isPresent ? 'bg-emerald-500' : isAbsent ? 'bg-rose-500' : 'bg-slate-200 group-hover:bg-slate-300'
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
                                   if (isPresent) return; 
                                   setSelectedStudentsList([...selectedStudentsList, student.id]);
                                   setAbsentStudentsList(absentStudentsList.filter(id => id !== student.id));
                                   try {
                                      const endpoint = isTeacher ? '/teacher/partnership-attendance' : `/partner/classes/${classId}/attendance`;
                                      await api.post(endpoint, {
                                        class_id: classId,
                                        attendance_date: formData.classDate,
                                        records: [{ student_id: student.id, is_present: true }]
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
                                   if (isAbsent) return; 
                                   setAbsentStudentsList([...absentStudentsList, student.id]);
                                   setSelectedStudentsList(selectedStudentsList.filter(id => id !== student.id));
                                   try {
                                      const endpoint = isTeacher ? '/teacher/partnership-attendance' : `/partner/classes/${classId}/attendance`;
                                      await api.post(endpoint, {
                                        class_id: classId,
                                        attendance_date: formData.classDate,
                                        records: [{ student_id: student.id, is_present: false }]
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
            <motion.div key="s3" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.3, ease: "easeOut" }} className="flex flex-col h-full min-h-0">
              <div className="max-w-4xl mx-auto w-full h-full min-h-0 flex flex-col gap-6">
                
                {/* Clean Header */}
                <div className="bg-white border border-slate-200/80 rounded-2xl p-8 shadow-sm flex flex-col shrink-0">
                  <div className="flex items-center justify-between relative z-10">
                        <div className="flex items-center gap-3">
                          <div className="p-2.5 bg-slate-100 border border-slate-200 text-slate-700 rounded-xl">
                            <FileText className="w-5 h-5" />
                          </div>
                          <div>
                            <h3 className="text-base font-black text-slate-800">
                              Files & Resources
                            </h3>
                            <p className="text-xs text-slate-500 font-semibold mt-0.5">
                              Upload files, images, or documents for parents to download.
                            </p>
                          </div>
                        </div>

                        <label className="px-5 py-2.5 bg-[#1865F2] hover:bg-blue-700 text-white font-black text-xs rounded-xl shadow-sm transition-all cursor-pointer flex items-center gap-2 active:scale-95">
                          <span>Upload New File</span>
                          <input type="file" multiple className="hidden" onChange={handleImageChange} />
                        </label>
                      </div>

                      {/* Attached Files Section */}
                      <div className="space-y-3 pt-6 border-t border-slate-100 mt-6">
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
                                  className="p-4 bg-white border border-slate-200 rounded-xl flex items-center justify-between gap-3 shadow-sm group hover:border-slate-300 transition-all duration-200 relative overflow-hidden"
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
                                      <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 text-slate-600 flex items-center justify-center shrink-0 font-black text-xs">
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
                          <div className="p-12 bg-slate-50/50 border-2 border-dashed border-slate-200 hover:border-slate-300 transition-colors duration-200 rounded-2xl text-center flex flex-col items-center justify-center gap-3">
                            <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-slate-400">
                               <FileText className="w-6 h-6" />
                            </div>
                            <div>
                               <p className="text-sm font-black text-slate-700">No media attached yet</p>
                               <p className="text-xs text-slate-400 font-medium mt-1">Share project photos or important documents</p>
                            </div>
                          </div>
                        )}
                        {validationErrors.images && <p className="text-red-500 text-[11px] mt-2 font-bold bg-red-50 p-2 rounded-lg border border-red-100">{validationErrors.images}</p>}
                      </div>
                    </div>

                    {/* YouTube Videos Section */}
                    <div className="bg-white border border-slate-200/80 rounded-2xl p-8 shadow-sm flex flex-col gap-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-600 rounded-xl">
                            <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                            </svg>
                          </div>
                          <div>
                            <h3 className="text-base font-black text-slate-800">
                              YouTube Video Links
                            </h3>
                            <p className="text-xs text-slate-500 font-semibold mt-0.5">
                              Add up to 3 YouTube video URLs & descriptions to showcase student achievements or lesson highlights.
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-5 pt-2">
                        {/* Video 1 */}
                        <div className="p-4 bg-slate-50/70 border border-slate-200 rounded-xl space-y-3">
                          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">YouTube Video 1</span>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                              <label className={lbl}>YouTube URL 1</label>
                              <input
                                name="youtubeUrl"
                                value={formData.youtubeUrl}
                                onChange={handleChange}
                                onBlur={handleBlur}
                                placeholder="https://www.youtube.com/watch?v=..."
                                className={inp}
                              />
                            </div>
                            <div>
                              <label className={lbl}>Description 1</label>
                              <input
                                name="youtubeDescription"
                                value={formData.youtubeDescription}
                                onChange={handleChange}
                                onBlur={handleBlur}
                                placeholder="e.g. Robotics Demonstration Video"
                                className={inp}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Video 2 */}
                        <div className="p-4 bg-slate-50/70 border border-slate-200 rounded-xl space-y-3">
                          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">YouTube Video 2 (Optional)</span>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                              <label className={lbl}>YouTube URL 2</label>
                              <input
                                name="youtubeUrl2"
                                value={formData.youtubeUrl2}
                                onChange={handleChange}
                                onBlur={handleBlur}
                                placeholder="https://www.youtube.com/watch?v=..."
                                className={inp}
                              />
                            </div>
                            <div>
                              <label className={lbl}>Description 2</label>
                              <input
                                name="youtubeDescription2"
                                value={formData.youtubeDescription2}
                                onChange={handleChange}
                                onBlur={handleBlur}
                                placeholder="e.g. Sensor Setup Guide"
                                className={inp}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Video 3 */}
                        <div className="p-4 bg-slate-50/70 border border-slate-200 rounded-xl space-y-3">
                          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">YouTube Video 3 (Optional)</span>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                              <label className={lbl}>YouTube URL 3</label>
                              <input
                                name="youtubeUrl3"
                                value={formData.youtubeUrl3}
                                onChange={handleChange}
                                onBlur={handleBlur}
                                placeholder="https://www.youtube.com/watch?v=..."
                                className={inp}
                              />
                            </div>
                            <div>
                              <label className={lbl}>Description 3</label>
                              <input
                                name="youtubeDescription3"
                                value={formData.youtubeDescription3}
                                onChange={handleChange}
                                onBlur={handleBlur}
                                placeholder="e.g. Class Project Showcase"
                                className={inp}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
              </motion.div>
            )}
            {currentStep === 4 && (
            <motion.div key="s4" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.3, ease: "easeOut" }} className="flex flex-col h-full min-h-0">
              <div className="max-w-5xl mx-auto w-full grid grid-cols-1 lg:grid-cols-2 gap-8 h-full min-h-0">
                {/* Homework Column */}
                <div className="bg-white border border-slate-200/80 rounded-2xl p-8 shadow-sm flex flex-col min-h-0">
                  <div className="flex items-center justify-between mb-8">
                    <h2 className="text-lg font-black text-slate-800 flex items-center gap-3">
                       <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700"><Check className="w-4 h-4" /></div>
                       Homework (Optional)
                    </h2>
                  </div>

                  <div className="space-y-6 flex-1 overflow-y-auto custom-scrollbar pr-2">

                    <div className="flex flex-col min-h-[150px]">
                      <label className={lbl}>Detailed Instructions</label>
                      <textarea name="homeworkInstructions" value={formData.homeworkInstructions} onChange={handleChange} onBlur={handleBlur} placeholder="Complete page 42 of the workbook..." className={`${inp} flex-1 resize-none`} />
                    </div>
                  </div>
                </div>

                {/* Comms Column */}
                <div className="bg-white border border-slate-200/80 rounded-2xl p-8 shadow-sm flex flex-col min-h-0">
                  <div className="flex items-center justify-between mb-8">
                    <h2 className="text-lg font-black text-slate-800 flex items-center gap-3">
                       <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700"><Check className="w-4 h-4" /></div>
                       Parent Comms (Optional)
                    </h2>
                  </div>

                  <div className="space-y-6 flex-1 overflow-y-auto custom-scrollbar pr-2">
                    <div className="flex flex-col min-h-[150px]">
                      <label className={lbl}>Important Announcements</label>
                      <textarea name="parentCommAnnouncement" value={formData.parentCommAnnouncement} onChange={handleChange} onBlur={handleBlur} placeholder="Please note that the upcoming science fair..." className={`${inp} flex-1 resize-none`} />
                    </div>
                    <div className="flex flex-col min-h-[150px]">
                      <label className={lbl}>Materials To Bring Next Camp</label>
                      <textarea name="parentCommUpcoming" value={formData.parentCommUpcoming} onChange={handleChange} onBlur={handleBlur} placeholder="Notebooks, pencils..." className={`${inp} flex-1 resize-none`} />
                    </div>
                  </div>
                </div>
              </div>

              {/* Promotional Banner Upload */}
              <div className="max-w-5xl mx-auto w-full mt-8 bg-white border border-slate-200/80 rounded-3xl p-6 md:p-8 shadow-sm flex flex-col min-h-0">
                  <div className="flex flex-col gap-6">
                    <div className="flex items-start gap-4">
                      <div className="p-3 bg-purple-50 border border-purple-100 text-purple-600 rounded-2xl shrink-0">
                        <ImageIcon className="w-5 h-5" />
                      </div>
                      <div>
                        <h2 className="text-sm font-black text-slate-800 tracking-wide uppercase">
                          PARTNERSHIP PROGRAM FLYER / BANNER (OPTIONAL)
                        </h2>
                        <p className="text-xs text-slate-500 font-semibold mt-1">
                          Upload a custom promo flyer or poster image for the "Check out here" banner. If empty, the default campus flyer will be shown.
                        </p>
                      </div>
                    </div>
                    <div>
                      {formData.bannerImageUrl ? (
                        <div className="relative inline-block group">
                          <img
                            src={formData.bannerImageUrl}
                            alt="Promo Banner Preview"
                            className="max-h-48 rounded-2xl border border-slate-200 shadow-sm"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setFormData(prev => ({ ...prev, bannerImageUrl: '' }));
                              autoSaveReport('banner_image_url', null);
                            }}
                            className="absolute -top-2 -right-2 p-1.5 bg-rose-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-md hover:bg-rose-600"
                            title="Remove custom banner"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="border-2 border-dashed border-slate-200 rounded-2xl p-8 flex flex-col items-center justify-center text-center bg-white transition-colors hover:border-purple-300">
                          <input
                            type="file"
                            accept="image/*"
                            id="banner-upload"
                            className="hidden"
                            disabled={isUploadingBanner}
                            onChange={async (e) => {
                              if (!e.target.files || e.target.files.length === 0) return;
                              const f = e.target.files[0];
                              setIsUploadingBanner(true);
                              try {
                                const formDataUpload = new FormData();
                                formDataUpload.append('file', f);
                                const res = await api.post('/teacher/upload', formDataUpload);
                                const fileUrl = res.data?.url || res.data?.file_url;
                                if (fileUrl) {
                                  setFormData(prev => ({ ...prev, bannerImageUrl: fileUrl }));
                                  setTimeout(() => autoSaveReport('banner_image_url', fileUrl), 100);
                                }
                              } catch (err) {
                                console.error("Banner upload error:", err);
                              } finally {
                                setIsUploadingBanner(false);
                                e.target.value = '';
                              }
                            }}
                          />
                          <label
                            htmlFor="banner-upload"
                            className={`flex flex-col items-center justify-center cursor-pointer ${isUploadingBanner ? 'opacity-70 pointer-events-none' : ''}`}
                          >
                            <div className="w-12 h-12 rounded-2xl bg-purple-50 flex items-center justify-center text-purple-600 mb-3 transition-transform hover:scale-105">
                              {isUploadingBanner ? <Loader2 className="w-6 h-6 animate-spin text-purple-600" /> : <Upload className="w-6 h-6" />}
                            </div>
                            <span className="text-sm font-black text-slate-800 tracking-tight">
                              {isUploadingBanner ? "Uploading flyer..." : "Click to upload custom partnership flyer / poster"}
                            </span>
                            <span className="text-xs font-semibold text-slate-400 mt-1">
                              PNG, JPG, or WebP up to 10MB
                            </span>
                          </label>
                        </div>
                      )}
                    </div>
                  </div>
              </div>

            </motion.div>
            )}
          {/* STEP 5: Review & Preview */}
          {currentStep === 5 && (
            <motion.div key="s5" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.3, ease: "easeOut" }} className="max-w-5xl mx-auto w-full flex flex-col gap-6">
              <div className="bg-white border border-slate-200/80 rounded-2xl p-10 shadow-sm space-y-10">
                  {/* Basic Info Preview */}
                  <div>
                    <h3 className="text-sm font-black text-slate-800 mb-5 pb-3 flex items-center gap-3 border-b border-slate-100">
                      <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center border border-slate-200"><Check className="w-3.5 h-3.5" /></span> Report Details
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6 bg-slate-50 p-6 rounded-2xl border border-slate-100">
                       <div><p className={lbl}>School</p><p className="text-sm font-bold text-slate-800">{formData.partnershipName}</p></div>
                       <div><p className={lbl}>Class</p><p className="text-sm font-bold text-slate-800">{classDetails?.class_name || classDetails?.name || location.state?.className || '—'}</p></div>
                       <div><p className={lbl}>Date</p><p className="text-sm font-bold text-slate-800">{formatDateToUS(formData.classDate)}</p></div>
                       <div><p className={lbl}>Activity</p><p className="text-sm font-bold text-slate-800">{formData.projectCompleted || '—'}</p></div>
                    </div>
                  </div>

                  {/* Attendance Preview */}
                  <div>
                    <h3 className="text-sm font-black text-slate-800 mb-3 pb-2 flex items-center gap-2 border-b border-slate-100">
                      <span className="w-6 h-6 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center border border-slate-200"><Check className="w-3 h-3" /></span> Attendance Stats
                    </h3>
                    {students.length > 0 && (
                      <div className="flex flex-wrap gap-2">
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
                    )}
                  </div>

                  {/* Content Preview */}
                  <div>
                    <h3 className="text-sm font-black text-slate-800 mb-5 pb-3 flex items-center gap-3 border-b border-slate-100">
                      <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center border border-slate-200"><Check className="w-3.5 h-3.5" /></span> Summary & Notes
                    </h3>
                    <div className="space-y-4">
                      <div>
                        <p className={lbl}>Summary</p>
                        <p className="text-xs font-semibold text-slate-700 bg-slate-50 p-4 rounded-xl border border-slate-100 whitespace-pre-wrap">{formData.lessonSummary || '—'}</p>
                      </div>
                      {formData.instructorNotes && (
                        <div>
                          <p className={lbl}>Instructor Notes (Internal)</p>
                          <p className="text-xs font-semibold text-slate-700 bg-slate-50 p-4 rounded-xl border border-slate-100 whitespace-pre-wrap">{formData.instructorNotes}</p>
                        </div>
                      )}
                      <div className="p-4 bg-slate-50 rounded-xl border border-slate-100"><p className={lbl}>Instructor Notes (Private)</p><p className="text-sm font-semibold text-slate-700 whitespace-pre-wrap leading-relaxed">{formData.instructorNotes || '—'}</p></div>
                    </div>
                  </div>

                  {/* Images & Media Preview */}
                  {images.length > 0 && (
                    <div>
                      <h3 className="text-sm font-black text-slate-800 mb-3 pb-2 flex items-center gap-2 border-b border-slate-100">
                        <span className="w-6 h-6 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center border border-slate-200"><Check className="w-3 h-3" /></span> Media & Attached Files
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                         {images.map((media, idx) => {
                           const mediaUrl = typeof media === 'string' ? media : media.url;
                           const mediaName = typeof media === 'string' ? `Media ${idx + 1}` : (media.name || `File ${idx + 1}`);
                           const isImageOrVideo = typeof mediaUrl === 'string' && mediaUrl.match(/\.(png|jpg|jpeg|gif|webp|mp4|webm)$/i);
                           return (
                             <div
                               key={idx}
                               className="p-3 bg-white border border-slate-200/90 rounded-2xl flex items-center justify-between gap-3 shadow-xs group relative overflow-hidden"
                             >
                               <div className="flex items-center gap-3 min-w-0 flex-1">
                                 {isImageOrVideo ? (
                                   <div className="w-12 h-12 shrink-0 rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                                     <img src={mediaUrl} alt="Preview" className="w-full h-full object-cover" />
                                   </div>
                                 ) : (
                                   <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 text-[#1865F2] flex items-center justify-center shrink-0 font-black text-xs shadow-xs">
                                     FILE
                                   </div>
                                 )}
                                 <div className="min-w-0 flex-1">
                                   <p className="text-xs font-bold text-slate-800 truncate" title={mediaName}>
                                     {mediaName}
                                   </p>
                                 </div>
                               </div>
                               <a
                                 href={mediaUrl}
                                 target="_blank"
                                 rel="noopener noreferrer"
                                 className="p-2 bg-blue-50 text-[#1865F2] hover:bg-blue-100 rounded-xl transition-colors text-xs font-bold shrink-0"
                               >
                                 View
                               </a>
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

          {/* Bottom Action Bar Navigation */}
          <div className="max-w-5xl mx-auto w-full mt-6 pt-4 border-t border-slate-200/80 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setCurrentStep(prev => Math.max(1, prev - 1));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              disabled={currentStep === 1}
              className={`px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all ${
                currentStep === 1
                  ? 'opacity-0 cursor-default pointer-events-none'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 shadow-sm active:scale-95'
              }`}
            >
              <ChevronLeft className="w-4 h-4" />
              Previous
            </button>

            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                Step {currentStep} of 5
              </span>
              {currentStep < 5 ? (
                <button
                  type="button"
                  onClick={nextStep}
                  disabled={isPublishing}
                  className="px-6 py-2.5 rounded-xl font-bold text-xs bg-blue-600 text-white hover:bg-blue-700 active:scale-95 transition-all shadow-md shadow-blue-500/10 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={isPublishing || images.some(img => typeof img === 'string' ? img.startsWith('blob:') : img.url?.startsWith('blob:'))}
                  className="px-6 py-2.5 rounded-xl font-bold text-xs bg-emerald-600 text-white hover:bg-emerald-700 active:scale-95 transition-all shadow-md shadow-emerald-500/10 flex items-center gap-2 disabled:opacity-50"
                >
                  {isPublishing ? 'Saving...' : 'Save Report'}
                  <Check className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
      </div>

      <AlertConfirmModal
        open={modalConfig.open}
        title={modalConfig.title}
        message={modalConfig.message}
        type={modalConfig.type}
        confirmText={modalConfig.confirmText}
        cancelText={modalConfig.cancelText}
        onConfirm={() => {
          if (modalConfig.onConfirm) {
            modalConfig.onConfirm();
          } else {
            setModalConfig({ ...modalConfig, open: false });
          }
        }}
        onCancel={() => {
          if (modalConfig.onCancel) {
            modalConfig.onCancel();
          } else {
            setModalConfig({ ...modalConfig, open: false });
            if (modalConfig.type === 'success') {
              navigate(-1);
            }
          }
        }}
      />
    </div>
  );
}
