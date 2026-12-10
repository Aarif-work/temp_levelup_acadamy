import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../../store/useAuthStore';
import { Search, Plus, Eye, Edit2, Trash2, Image, Send, CalendarDays } from 'lucide-react';
import { motion } from 'framer-motion';
import { AlertConfirmModal } from '../../../components/ui/AlertConfirmModal';
import BeltShareModal from '../components/BeltShareModal';
import beltsData from '../../../data/belt-data/belts.json';
import api from '../../../utils/api';

const formatReportDate = (dateStr) => {
  if (!dateStr) return '';
  const parts = dateStr.split('T')[0].split('-');
  if (parts.length === 3 && parts[0].length === 4) {
    const date = new Date(parts[0], parts[1] - 1, parts[2]);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
  return dateStr;
};

export default function BeltReportsList() {
  const navigate = useNavigate();
  const location = useLocation();
  const { beltId, campusId, classId, campusName } = useParams();
  const _campusName = campusName || sessionStorage.getItem('activeCampusNameSlug') || 'campus';
  const campusPrefix = `/${_campusName}/${campusId}`;
  const belt = beltsData.find(b => b.id === beltId) || { name: 'Program' };

  const searchParams = new URLSearchParams(location.search);

  // Retrieve any active make-up session context saved for this class
  const savedMakeup = React.useMemo(() => {
    if (!classId) return null;
    try {
      const raw = sessionStorage.getItem(`activeMakeup_${classId}`);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, [classId]);

  const rawMakeupDate = searchParams.get('makeup_date') || location.state?.makeupDate;
  const rawIsMakeup = searchParams.has('is_makeup') 
    ? searchParams.get('is_makeup') === 'true' 
    : (location.state?.isMakeup !== undefined ? location.state.isMakeup : undefined);
  const rawMakeupId = searchParams.get('makeup_id') || location.state?.makeupId || location.state?.makeupClass?.id;

  // Persist make-up context when present in URL/state
  useEffect(() => {
    if (classId && (rawIsMakeup || rawMakeupDate || rawMakeupId)) {
      const context = {
        isMakeup: true,
        makeupDate: rawMakeupDate || savedMakeup?.makeupDate,
        makeupId: rawMakeupId || savedMakeup?.makeupId,
        makeupIds: location.state?.makeupIds || savedMakeup?.makeupIds,
        studentIds: location.state?.studentIds || savedMakeup?.studentIds,
        studentNames: location.state?.studentNames || savedMakeup?.studentNames,
        students: location.state?.students || savedMakeup?.students,
        className: location.state?.className || savedMakeup?.className,
        makeupClass: location.state?.makeupClass || savedMakeup?.makeupClass,
        sprintId: location.state?.sprintId || savedMakeup?.sprintId,
        lessonIds: location.state?.lessonIds || savedMakeup?.lessonIds,
        lessonId: location.state?.lessonId || savedMakeup?.lessonId,
        notes: location.state?.notes || savedMakeup?.notes
      };
      sessionStorage.setItem(`activeMakeup_${classId}`, JSON.stringify(context));
    }
  }, [classId, rawIsMakeup, rawMakeupDate, rawMakeupId, location.state, savedMakeup]);

  const makeupDateParam = rawMakeupDate || savedMakeup?.makeupDate;
  const isMakeupParam = rawIsMakeup !== undefined ? rawIsMakeup : Boolean(savedMakeup?.isMakeup);
  const makeupIdParam = rawMakeupId || savedMakeup?.makeupId;

  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalConfig, setModalConfig] = useState({ open: false, title: '', message: '', type: 'confirm', onConfirm: null, isDanger: false });
  const [shareModalConfig, setShareModalConfig] = useState({ open: false, report: null });
  const [isDeleting, setIsDeleting] = useState(false);
  const [isMakeupClass, setIsMakeupClass] = useState(false);
  const [showAllReports, setShowAllReports] = useState(false);

  const isMakeupSession = isMakeupParam || isMakeupClass;
  const resolvedMakeupId = makeupIdParam || savedMakeup?.makeupId || classId;

  const fetchReports = React.useCallback(async () => {
    if (!classId) return;
    setLoading(true);
    try {
      const currentUser = useAuthStore.getState().user;
      const isTeacher = currentUser?.role === 'teacher';
      let data = [];

      if (isMakeupSession && resolvedMakeupId) {
        // Query dedicated makeup reports endpoint only
        const mkRes = await api.get(`/makeup/${resolvedMakeupId}/reports`, { skipGlobalErrorLogging: true }).catch(() => null);
        data = Array.isArray(mkRes?.data) ? mkRes.data : [];
      } else {
        // Regular class report fetch
        const url = isTeacher ? `/teacher/belt-classes/${classId}/weekly-reports` : '/belt-weekly-reports';
        const config = isTeacher ? { skipGlobalErrorLogging: true } : { params: { class_id: classId }, skipGlobalErrorLogging: true };
        const res = await api.get(url, config).catch(() => ({ data: [] }));
        data = Array.isArray(res.data) ? res.data : [];
      }

      // Filter out only truly deleted reports
      data = data.filter(r =>
        r.isDeleted !== true &&
        r.is_deleted !== true &&
        r.is_deleted !== 1 &&
        String(r.isDeleted).toLowerCase() !== "true" &&
        String(r.is_deleted).toLowerCase() !== "true" &&
        String(r.is_deleted) !== "1"
      );

      // Deduplicate by ID
      const uniqueReports = [];
      const seenIds = new Set();
      data.forEach(r => {
        const id = r.weekly_report_id || r.id;
        if (id && !seenIds.has(id)) {
          seenIds.add(id);
          uniqueReports.push(r);
        } else if (!id) {
          uniqueReports.push(r);
        }
      });

      setReports(uniqueReports);
    } catch (error) {
      console.error("Error fetching reports:", error);
    } finally {
      setLoading(false);
    }
  }, [classId, isMakeupSession, resolvedMakeupId]);

  useEffect(() => {
    const fetchClassDetails = async () => {
      if (!classId) return;
      try {
        const currentUser = useAuthStore.getState().user;
        const isTeacher = currentUser?.role === 'teacher';

        if (isMakeupSession && resolvedMakeupId) {
          const mkRes = await api.get(`/makeup/${resolvedMakeupId}`, { skipGlobalErrorLogging: true }).catch(() => null);
          if (mkRes?.data) {
            const name = mkRes.data.course_name || mkRes.data.class_name || mkRes.data.title;
            if (name) {
              window.dispatchEvent(new CustomEvent('activeCampNameChanged', { detail: name }));
            }
            setIsMakeupClass(true);
            return;
          }
        }

        const endpoint = isTeacher ? `/teacher/belt-classes/${classId}` : `/belt-classes/${classId}`;
        const res = await api.get(endpoint, { skipGlobalErrorLogging: true }).catch(() => ({ data: {} }));
        if (res.data && res.data.class_name) {
          window.dispatchEvent(new CustomEvent('activeCampNameChanged', { detail: res.data.class_name }));
          if (res.data.class_type === 'makeup' || res.data.isMakeup) {
            setIsMakeupClass(true);
          }
        }
      } catch (err) {
        console.error("Failed to fetch class details:", err);
      }
    };

    if (classId) {
      setTimeout(() => {
        fetchReports();
        fetchClassDetails();
      }, 0);
    }
  }, [classId, fetchReports, isMakeupSession, resolvedMakeupId]);

  const handleDelete = (reportId) => {
    setModalConfig({
      open: true,
      title: 'Delete Weekly Report',
      message: 'Are you sure you want to delete this weekly report? This action cannot be undone.',
      type: 'confirm',
      isDanger: true,
      onConfirm: async () => {
        setIsDeleting(true);
        try {
          const currentUser = useAuthStore.getState().user;
          const isTeacher = currentUser?.role === 'teacher';
          const endpoint = isTeacher 
            ? `/teacher/belt-classes/${classId}/weekly-reports/${reportId}`
            : `/belt-weekly-reports/${reportId}`;
          await api.delete(endpoint);
          setReports(prev => prev.filter(r => r.id !== reportId && r.weekly_report_id !== reportId));
          setModalConfig({ open: false });
        } catch (error) {
          console.error("Failed to delete report:", error);
          setModalConfig({
            open: true,
            title: 'Delete Failed',
            message: "Failed to delete report: " + (error.response?.data?.detail || error.message),
            type: 'error'
          });
        } finally {
          setIsDeleting(false);
        }
      }
    });
  };

  const displayReports = [...reports]
    .filter(r => {
      if (isMakeupSession && makeupDateParam && !showAllReports) {
        const rDate = (r.class_date || r.classDate || r.next_class_date || '').split('T')[0];
        return rDate === makeupDateParam;
      }
      return true;
    })
    .sort((a, b) => {
      const dateA = new Date(a.classDate || a.next_class_date || 0);
      const dateB = new Date(b.classDate || b.next_class_date || 0);
      return dateB - dateA;
    });

  return (
    <div className="space-y-6 pb-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-3">
            <h1 className="text-[32px] font-extrabold text-slate-900 tracking-tight">Reports</h1>
            {isMakeupSession && (
              <span className="px-3 py-1 bg-gradient-to-r from-orange-50 to-amber-50 text-orange-700 font-bold text-xs rounded-xl border border-orange-200 shadow-xs flex items-center gap-1.5">
                <CalendarDays className="w-3.5 h-3.5" />
                Make-up Session{makeupDateParam ? `: ${formatReportDate(makeupDateParam)}` : ''}
              </span>
            )}
          </div>
          {isMakeupSession && makeupDateParam && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>
                {showAllReports
                  ? 'Showing all class reports.'
                  : <>Showing reports specifically for make-up class on <strong className="text-slate-800">{formatReportDate(makeupDateParam)}</strong>.</>}
              </span>
              <button
                type="button"
                onClick={() => setShowAllReports(prev => !prev)}
                className="text-[#1865F2] hover:underline font-bold cursor-pointer"
              >
                {showAllReports ? 'Filter to make-up date only' : 'View all class reports'}
              </button>
            </div>
          )}
        </div>
        
        <div className="flex items-center gap-4">
           <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="text" 
                placeholder="Search reports..." 
                className="pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:border-[#1865F2] focus:ring-1 focus:ring-[#1865F2] w-full md:w-64 text-slate-600 placeholder:text-slate-400 shadow-sm"
              />
           </div>
           <button 
             onClick={() => {
               if (beltId && classId) {
                  const createParams = new URLSearchParams();
                  if (isMakeupSession) createParams.set('is_makeup', 'true');
                  if (makeupDateParam) createParams.set('makeup_date', makeupDateParam);
                  if (makeupIdParam) createParams.set('makeup_id', makeupIdParam);
                  const qs = createParams.toString() ? '?' + createParams.toString() : '';

                  navigate(`${campusPrefix}/belts/${beltId}/classes/${classId}/reports/create${qs}`, {
                    state: {
                      classDate: isMakeupSession ? makeupDateParam : undefined,
                      isMakeup: isMakeupSession,
                      makeupDate: makeupDateParam,
                      makeupId: makeupIdParam,
                      makeupClass: location.state?.makeupClass || savedMakeup?.makeupClass,
                      studentIds: location.state?.studentIds || savedMakeup?.studentIds || savedMakeup?.student_ids,
                      student_ids: location.state?.student_ids || savedMakeup?.student_ids || savedMakeup?.studentIds,
                      studentNames: location.state?.studentNames || savedMakeup?.studentNames || savedMakeup?.student_names,
                      student_names: location.state?.student_names || savedMakeup?.student_names || savedMakeup?.studentNames,
                      students: location.state?.students || savedMakeup?.students || savedMakeup?.studentsList,
                      sprintId: location.state?.sprintId || savedMakeup?.sprintId,
                      lessonIds: location.state?.lessonIds || savedMakeup?.lessonIds,
                      lessonId: location.state?.lessonId || savedMakeup?.lessonId,
                      notes: location.state?.notes || savedMakeup?.notes
                    }
                  });
                }
             }}
             className="flex items-center gap-2 px-5 py-2.5 bg-[#1865F2] text-white font-black text-sm rounded-xl hover:bg-blue-600 transition-all shadow-md whitespace-nowrap shrink-0 cursor-pointer"
           >
             <Plus className="w-4 h-4" strokeWidth={3} />
             Create Report
           </button>
        </div>
      </div>

      <div className="space-y-4 pt-4">
         <div className="flex items-center gap-4 mb-4">
            <h3 className="text-sm font-extrabold text-slate-900">Reports <span className="text-[#1865F2] ml-1">{displayReports.length} reports</span></h3>
         </div>
         
         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
           {loading ? (
             <div className="col-span-full flex items-center justify-center py-16">
               <div className="flex flex-col items-center gap-3">
                 <div className="w-8 h-8 border-3 border-[#1865F2]/20 border-t-[#1865F2] rounded-full animate-spin" />
                 <p className="text-xs font-bold text-slate-400">Loading reports...</p>
               </div>
             </div>
           ) : displayReports.length === 0 ? (
             <div className="col-span-full flex flex-col items-center justify-center py-12 bg-white rounded-3xl border border-dashed border-slate-200 shadow-sm mt-4 text-center px-4">
               <div className="w-12 h-12 bg-blue-50 text-[#1865F2] rounded-xl flex items-center justify-center mb-3">
                 {isMakeupSession ? <CalendarDays className="w-6 h-6 stroke-[2.5px]" /> : <Plus className="w-6 h-6 stroke-[2.5px]" />}
               </div>
               <h3 className="text-lg font-black text-slate-900 mb-1.5">
                 {isMakeupSession && makeupDateParam ? `No Reports for Make-up Session (${formatReportDate(makeupDateParam)})` : 'No Reports Found'}
               </h3>
               <p className="text-sm text-slate-500 font-medium mb-5 max-w-md text-center">
                 {isMakeupSession && makeupDateParam
                   ? `No weekly report has been submitted for this specific make-up class yet. Click below to create a report for ${formatReportDate(makeupDateParam)}.`
                   : 'It looks like there are no weekly reports for this class yet. Start by creating the first one.'}
               </p>
               <div className="flex flex-col sm:flex-row items-center gap-3">
                 <button 
                    onClick={() => {
                      if (beltId && classId) {
                  const createParams = new URLSearchParams();
                  if (isMakeupSession) createParams.set('is_makeup', 'true');
                  if (makeupDateParam) createParams.set('makeup_date', makeupDateParam);
                  if (makeupIdParam) createParams.set('makeup_id', makeupIdParam);
                  const qs = createParams.toString() ? '?' + createParams.toString() : '';

                  navigate(`${campusPrefix}/belts/${beltId}/classes/${classId}/reports/create${qs}`, {
                    state: {
                      classDate: isMakeupSession ? makeupDateParam : undefined,
                      isMakeup: isMakeupSession,
                      makeupDate: makeupDateParam,
                      makeupId: makeupIdParam,
                      makeupClass: location.state?.makeupClass || savedMakeup?.makeupClass,
                      studentIds: location.state?.studentIds || savedMakeup?.studentIds || savedMakeup?.student_ids,
                      student_ids: location.state?.student_ids || savedMakeup?.student_ids || savedMakeup?.studentIds,
                      studentNames: location.state?.studentNames || savedMakeup?.studentNames || savedMakeup?.student_names,
                      student_names: location.state?.student_names || savedMakeup?.student_names || savedMakeup?.studentNames,
                      students: location.state?.students || savedMakeup?.students || savedMakeup?.studentsList,
                      sprintId: location.state?.sprintId || savedMakeup?.sprintId,
                      lessonIds: location.state?.lessonIds || savedMakeup?.lessonIds,
                      lessonId: location.state?.lessonId || savedMakeup?.lessonId,
                      notes: location.state?.notes || savedMakeup?.notes
                    }
                  });
                }
                    }}
                    className="bg-[#1865F2] text-white hover:bg-blue-700 px-6 py-2.5 rounded-xl font-black text-sm flex items-center gap-2 shadow-sm transition-all hover:-translate-y-0.5 cursor-pointer"
                 >
                    <Plus className="w-4 h-4 stroke-[3px]" />
                    {isMakeupSession && makeupDateParam ? `Create Make-up Report (${formatReportDate(makeupDateParam)})` : 'Create First Report'}
                 </button>
                 {isMakeupSession && makeupDateParam && reports.length > 0 && (
                   <button
                     type="button"
                     onClick={() => setShowAllReports(true)}
                     className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-all cursor-pointer"
                   >
                     View Regular Class Reports ({reports.length})
                   </button>
                 )}
               </div>
             </div>
           ) : displayReports.map((report) => {
             const isShared = report.isSent === true || report.is_sent === true || report.is_sent === 1;
             return (
             <motion.div
                key={report.weekly_report_id || report.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="relative bg-white rounded-2xl border border-[#1865F2]/10 shadow-[0_8px_32px_rgba(24,101,242,0.08)] hover:shadow-[0_12px_40px_rgba(24,101,242,0.15)] hover:border-[#1865F2]/20 transition-all duration-300 overflow-hidden group hover:-translate-y-0.5 flex flex-col justify-between min-h-[200px]"
              >
                <div className={`absolute left-0 top-0 bottom-0 w-[3px] ${isShared ? 'bg-emerald-500' : 'bg-red-500'}`} />
                
                <div className="p-3.5 pl-4 flex-1 flex flex-col justify-between">
                  <div>
                    {/* Title & Status */}
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <div className="min-w-0">
                        <h3 className="font-black text-[#1865F2] text-[13px] leading-tight group-hover:text-blue-700 transition-colors mb-0.5">
                          {formatReportDate(report.classDate || report.next_class_date)}
                        </h3>
                        <p className="text-[11px] text-slate-700 font-bold line-clamp-1">
                          {report.reportTitle || "Weekly Report"}
                        </p>
                      </div>
                      {isShared ? (
                        <span className="shrink-0 text-[8px] font-black px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-600">
                          Published
                        </span>
                      ) : (
                        <span className="shrink-0 text-[8px] font-black px-1.5 py-0.5 rounded-md bg-red-50 text-red-600">
                          Draft
                        </span>
                      )}
                    </div>

                    {/* Compact Sprint & Lesson Breadcrumbs */}
                    {(() => {
                      let rawLessons = report.selected_lessons || report.selectedLessons;
                      if (typeof rawLessons === 'string') {
                        try { rawLessons = JSON.parse(rawLessons); } catch { /* ignore */ }
                      }
                      const lessons = Array.isArray(rawLessons) ? rawLessons : [];

                      // Group lessons by sprint
                      const grouped = {};
                      lessons.forEach(l => {
                        const sprintName = l.sprint || l.sprint_name || l.sprintTitle || 'Curriculum Content';
                        if (!grouped[sprintName]) grouped[sprintName] = [];
                        const text = (l.lessonText || l.title || l.lesson_title || '').trim();
                        if (text && text !== sprintName) {
                          grouped[sprintName].push(text);
                        }
                      });

                      if (Object.keys(grouped).length === 0) {
                        const directSprint = report.sprint || report.sprint_name || report.sprintTitle || report.current_sprint_name || report.course_name;
                        if (directSprint) {
                          grouped[directSprint] = [];
                        }
                      }

                      const sprintEntries = Object.entries(grouped);
                      if (sprintEntries.length === 0) return null;

                      return (
                        <div className="flex flex-col gap-1 mt-1 mb-1">
                          {sprintEntries.map(([sprint, sprintLessons], sIdx) => {
                            const uniqueLessons = Array.from(new Set(sprintLessons));
                            return (
                              <div key={sIdx} className="flex items-center gap-1.5 flex-wrap">
                                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-blue-50/90 border border-blue-200/70 text-[10px] font-extrabold text-[#1865F2] tracking-tight max-w-[200px] truncate" title={sprint}>
                                  {sprint}
                                </span>
                                {uniqueLessons.map((lText, lIdx) => (
                                  <span key={lIdx} className="inline-flex items-center text-[10px] font-semibold text-slate-500 bg-slate-100/80 border border-slate-200/60 px-1.5 py-0.5 rounded-md max-w-[170px] truncate" title={lText}>
                                    <span className="text-slate-300 mr-1 font-bold">›</span>
                                    {lText}
                                  </span>
                                ))}
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}

                    {/* Meta & Progress Row */}
                    <div className="flex items-center justify-between gap-3 mt-1.5 mb-1.5 px-0.5">
                      {/* Photos Count */}
                      <div className="flex items-center shrink-0">
                        {(() => {
                          const media = report.media_files || report.mediaFiles || report.images || [];
                          if (media.length > 0) {
                            return (
                              <span className="inline-flex items-center gap-1 text-[9px] text-slate-500 font-extrabold bg-slate-100/70 px-2 py-0.5 rounded-md border border-slate-200/60 shadow-sm">
                                <Image className="w-3 h-3 text-slate-400" />
                                {media.length} photo{media.length > 1 ? "s" : ""}
                              </span>
                            );
                          }
                          return (
                              <span className="inline-flex items-center gap-1 text-[9px] text-slate-400 font-bold px-1">
                                No photos
                              </span>
                          );
                        })()}
                      </div>
                      
                      {/* Progress Line */}
                      {(() => {
                        const lessons = report.selected_lessons || report.selectedLessons || [];
                        if (lessons.length === 0) return null;
                        
                        // Match parent portal logic
                        let percent = 0;
                        if (lessons.length > 0) {
                          let maxSprintNum = 1;
                          let maxLessonNum = 1;
                  
                          lessons.forEach(l => {
                            const sName = l.sprint || '';
                            const lName = l.lessonText || '';
                            
                            const sMatch = sName.match(/sprint\s*(\d+)/i);
                            const lMatch = lName.match(/(?:lesson\s*)?(\d+)/i);
                            
                            const sNum = sMatch ? parseInt(sMatch[1], 10) : 1;
                            const lNum = lMatch ? parseInt(lMatch[1], 10) : 1;
                            
                            if (sNum > maxSprintNum || (sNum === maxSprintNum && lNum > maxLessonNum)) {
                              maxSprintNum = sNum;
                              maxLessonNum = lNum;
                            }
                          });
                  
                          // 9 sprints, 8 lessons each = 72 lessons total
                          const totalLessonsCompleted = ((maxSprintNum - 1) * 8) + maxLessonNum;
                          percent = Math.min(Math.round((totalLessonsCompleted / 72) * 100), 100);
                        }
                        
                        return (
                          <div className="flex-1 max-w-[180px] flex items-center gap-1.5" title="Session Progress">
                            <div className="flex-1 bg-slate-100 rounded-full h-2.5 overflow-hidden shadow-inner">
                               <div 
                                 className="bg-gradient-to-r from-[#1865F2] to-indigo-500 h-full rounded-full transition-all duration-700 ease-out shadow-[0_0_8px_rgba(24,101,242,0.4)] relative" 
                                 style={{ width: `${percent}%` }} 
                               >
                                 <div className="absolute inset-y-0 right-0 w-3 bg-gradient-to-l from-white/40 to-transparent" />
                               </div>
                            </div>
                            <span className="text-[11px] font-black text-[#1865F2] shrink-0 min-w-[32px] text-right">
                               {percent}%
                            </span>
                          </div>
                        );
                      })()}
                    </div>

                    {/* Description */}
                    <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed mb-2.5 mt-1.5">
                      {report.summary}
                    </p>

                    {/* Teacher Notes */}
                    <div className="px-1 mt-2.5 mb-2">
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-wide">Teacher Notes</p>
                      <p className="text-[10px] text-slate-500 line-clamp-2 mt-0.5 leading-relaxed">
                        {report.instructorNotes || "Excellent participation and teamwork observed from all students during today's activities."}
                      </p>
                    </div>
                  </div>

                  {/* Actions Row */}
                  <div className="flex items-center gap-1.5 border-t border-slate-50 pt-3 mt-1">
                    <button
                      title="View Report"
                      onClick={() => {
                        const token = useAuthStore.getState().accessToken;
                        const isTeacher = useAuthStore.getState().user?.role === 'teacher';
                        const tokenParam = isTeacher ? `teacherToken=${token}` : `adminToken=${token}`;
                        window.open(`/parent-portal/belt-classes/${classId}/weekly-reports/${report.id || report.weekly_report_id}?${tokenParam}`, '_blank');
                      }}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[10px] font-bold text-[#1865F2] bg-[#1865F2]/8 hover:bg-[#1865F2] hover:text-white transition-all duration-300 border border-[#1865F2]/10 hover:border-transparent hover:shadow-sm hover:shadow-[#1865F2]/20 active:scale-95"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      View
                    </button>
                    {(!isShared && useAuthStore.getState().user?.role !== 'teacher') && (
                      <button
                        title="Publish"
                        onClick={() => setShareModalConfig({ open: true, report })}
                        className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[10px] font-bold text-emerald-600 bg-emerald-50 hover:bg-emerald-600 hover:text-white transition-all duration-300 border border-emerald-100 hover:border-transparent hover:shadow-sm hover:shadow-emerald-600/20 active:scale-95"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Publish
                      </button>
                    )}
                    
                    <div className="flex-1" />
                    
                    {!isShared && (
                      <button
                        title="Edit"
                        onClick={() => navigate(`${campusPrefix}/belts/${beltId}/classes/${classId}/reports/create`, { state: { editReportId: report.weekly_report_id || report.id, classDate: report.class_date || report.classDate } })}
                        className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all duration-150"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {(!isShared && useAuthStore.getState().user?.role !== 'teacher') && (
                      <button
                        title="Delete"
                        onClick={() => handleDelete(report.id || report.weekly_report_id)}
                        className="p-1 rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 transition-all duration-150"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            )
           })}
         </div>
      </div>
      <AlertConfirmModal
        open={modalConfig.open}
        title={modalConfig.title}
        message={modalConfig.message}
        type={modalConfig.type}
        isDanger={modalConfig.isDanger}
        isLoading={isDeleting}
        onConfirm={modalConfig.onConfirm}
        onCancel={() => setModalConfig({ ...modalConfig, open: false })}
      />
      <BeltShareModal
        open={shareModalConfig.open}
        onClose={() => setShareModalConfig({ open: false, report: null })}
        report={shareModalConfig.report}
        classId={classId}
        className={belt?.name}
        triggerNotification={(msg) => setModalConfig({
          open: true,
          title: 'Success',
          message: msg,
          type: 'success',
          isDanger: false,
          onConfirm: null
        })}
        onSuccess={() => {
          setReports(prev => prev.map(r => 
            (r.id === shareModalConfig.report?.id || r.weekly_report_id === shareModalConfig.report?.weekly_report_id || r.weekly_report_id === shareModalConfig.report?.id || r.id === shareModalConfig.report?.weekly_report_id) 
              ? { ...r, is_sent: true, isSent: true } 
              : r
          ));
        }}
      />
    </div>
  );
}
