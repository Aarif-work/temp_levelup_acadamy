import { useState, useEffect, useCallback } from 'react';
import { BookOpen, ChevronDown, ChevronRight, Loader2, Edit2, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../utils/api';
import SprintModal from './SprintModal';
import LessonModal from './LessonModal';
import { useAuthStore } from '../../store/useAuthStore';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';

export default function ClassCurriculum({ classId, beltId, title, titleClassName }) {
  const [sprints, setSprints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedSprints, setExpandedSprints] = useState({});
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [pendingLessonChanges, setPendingLessonChanges] = useState({});
  const [isSavingCompletions, setIsSavingCompletions] = useState(false);

  // Modals
  const [sprintModal, setSprintModal] = useState({ open: false, editingSprint: null });
  const [lessonModal, setLessonModal] = useState({ open: false, sprintId: null, editingLesson: null });

  const { user } = useAuthStore();
  const isTeacher = user?.role === 'teacher';

  const fetchCurriculum = useCallback(async () => {
    try {
      setLoading(true);
      // Fetch Class Sprints
      const endpoint = isTeacher ? `/teacher/belt-classes/${classId}/sprints` : `/belt-classes/${classId}/sprints`;
      const sprintRes = await api.get(endpoint, { skipGlobalErrorLogging: true }).catch(() => ({ data: [] }));
      let sprintData = Array.isArray(sprintRes.data) ? sprintRes.data : [];
      
      // Fallback: If this class has no custom sprints, fetch the parent Belt's default sprints
      if (sprintData.length === 0 && beltId) {
        try {
          const fallbackEndpoint = isTeacher ? '/teacher/belts/sprints/list' : '/belts/sprints/list';
          const beltRes = await api.get(fallbackEndpoint, { params: { belt_id: beltId }, skipGlobalErrorLogging: true });
          if (Array.isArray(beltRes.data) && beltRes.data.length > 0) {
            sprintData = beltRes.data;
          }
        } catch (fallbackErr) {
          console.error("Failed to fetch fallback belt sprints:", fallbackErr);
        }
      }
      
      const formattedSprints = sprintData.map(s => {
        const lessons = Array.isArray(s.lessons) ? s.lessons : [];
        return {
          ...s,
          lessons: lessons.sort((a, b) => (a.sequence || 0) - (b.sequence || 0))
        };
      });

      setSprints(formattedSprints.sort((a, b) => (a.sequence || 0) - (b.sequence || 0)));
    } catch (err) {
      console.error("Failed to fetch curriculum:", err);
    } finally {
      setLoading(false);
    }
  }, [classId, beltId, isTeacher]);

  useEffect(() => {
    if (classId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchCurriculum();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classId]);

  const toggleSprint = (sprint) => {
    const sprintId = sprint.sprint_id || sprint.class_sprint_id || sprint.id;
    if (!sprintId) return;

    setExpandedSprints(prev => ({
      ...prev,
      [sprintId]: !prev[sprintId]
    }));
  };

  const handleSaveSprint = async (formData) => {
    try {
      const newSprint = {
        sprint_id: sprintModal.editingSprint?.sprint_id || Math.random().toString(),
        title: formData.title,
        sprint_title: formData.title,
        description: formData.description,
        sequence: parseInt(formData.sequence, 10) || 1,
        lessons: sprintModal.editingSprint?.lessons || []
      };

      if (sprintModal.editingSprint) {
        // Edit existing (assuming PUT endpoint)
        await api.put(`/belt-classes/sprints/${sprintModal.editingSprint.sprint_id}`, {
          belt_id: beltId,
          class_id: classId,
          sprint_name: formData.title,
          description: formData.description,
          sprint_number: parseInt(formData.sequence, 10) || 1
        }).catch(() => {});
        setSprints(prev => prev.map(s => s.sprint_id === newSprint.sprint_id ? newSprint : s).sort((a, b) => (a.sequence || 0) - (b.sequence || 0)));
      } else {
        // Create new
        await api.post(`/belt-classes/${classId}/sprints`, {
          belt_id: beltId,
          class_id: classId,
          sprint_name: formData.title,
          description: formData.description,
          sprint_number: parseInt(formData.sequence, 10) || 1
        }).catch((err) => { console.error(err.response?.data); throw err; });
        setSprints(prev => [...prev, newSprint].sort((a, b) => (a.sequence || 0) - (b.sequence || 0)));
      }
      setSprintModal({ open: false, editingSprint: null });
    } catch (err) {
      console.error("Failed to save sprint:", err);
      alert("Failed to save Sprint. Check console for details.");
    }
  };

  const handleSaveLesson = async (formData) => {
    try {
      const newLesson = {
        lesson_id: lessonModal.editingLesson?.lesson_id || Math.random().toString(),
        title: formData.title,
        lesson_title: formData.title,
        summary: formData.summary,
        lesson_summary: formData.summary,
        key_concepts: formData.key_concepts || [],
        sequence: parseInt(formData.sequence, 10) || 1
      };

      if (lessonModal.editingLesson) {
        // Edit existing
        await api.put(`/belt-classes/lessons/${lessonModal.editingLesson.lesson_id}`, formData).catch(() => {});
        setSprints(prev => prev.map(s => {
          if (s.sprint_id === lessonModal.sprintId) {
             return { ...s, lessons: s.lessons.map(l => l.lesson_id === newLesson.lesson_id ? newLesson : l).sort((a, b) => (a.sequence || 0) - (b.sequence || 0)) };
          }
          return s;
        }));
      } else {
        // Create new
        await api.post(`/belt-classes/sprints/${lessonModal.sprintId}/lessons`, {
          lesson_title: formData.title,
          lesson_summary: formData.summary,
          key_concepts: formData.key_concepts,
          sequence: formData.sequence
        }).catch(() => {});
        setSprints(prev => prev.map(s => {
          if (s.sprint_id === lessonModal.sprintId) {
             return { ...s, lessons: [...s.lessons, newLesson].sort((a, b) => (a.sequence || 0) - (b.sequence || 0)) };
          }
          return s;
        }));
      }
      setLessonModal({ open: false, sprintId: null, editingLesson: null });
    } catch (err) {
      console.error("Failed to save lesson:", err);
      alert("Failed to save Lesson. Check console for details.");
    }
  };

  const handleToggleCompletion = (sprintId, lessonId, currentStatus) => {
    const newStatus = !currentStatus;
    
    // Optimistically update UI
    setSprints(prev => prev.map(s => {
      if (s.sprint_id === sprintId || s.id === sprintId || s.class_sprint_id === sprintId) {
        return {
          ...s,
          lessons: s.lessons.map(l => 
            (l.lesson_id === lessonId || l.id === lessonId) 
              ? { 
                  ...l, 
                  is_completed: newStatus,
                  is_reported: newStatus ? l.is_reported : false,
                  status: newStatus ? 'completed' : 'not_started'
                } 
              : l
          )
        };
      }
      return s;
    }));
    
    // Record pending change
    setPendingLessonChanges(prev => ({
      ...prev,
      [lessonId]: newStatus
    }));
  };

  const handleToggleSprintCompletion = (sprintId, isCurrentlyAllChecked) => {
    const newStatus = !isCurrentlyAllChecked;
    const updates = {};
    
    // Update local state for immediate feedback
    setSprints(prev => prev.map(s => {
      if (s.sprint_id === sprintId || s.id === sprintId || s.class_sprint_id === sprintId) {
        return {
          ...s,
          lessons: s.lessons.map(l => {
            const lId = l.lesson_id || l.id;
            updates[lId] = newStatus;
            return { 
              ...l, 
              is_completed: newStatus,
              is_reported: newStatus ? l.is_reported : false,
              status: newStatus ? 'completed' : 'not_started'
            };
          })
        };
      }
      return s;
    }));
    
    // Record pending changes
    setPendingLessonChanges(prev => ({
      ...prev,
      ...updates
    }));
  };

  const handleCloseCompletionModal = () => {
    if (Object.keys(pendingLessonChanges).length > 0) {
      // Revert unsaved changes
      fetchCurriculum();
      setPendingLessonChanges({});
    }
    setShowCompletionModal(false);
  };

  const handleSaveCompletions = async () => {
    const changeKeys = Object.keys(pendingLessonChanges);
    if (changeKeys.length === 0) {
      setShowCompletionModal(false);
      return;
    }

    setIsSavingCompletions(true);
    try {
      const promises = changeKeys.map(lessonId => {
        const isComp = pendingLessonChanges[lessonId];
        return api.put(`/belt-classes/lessons/${lessonId}`, { 
          is_completed: isComp,
          isCompleted: isComp,
          status: isComp ? 'completed' : 'not_started'
        });
      });
      await Promise.all(promises);
      setPendingLessonChanges({});
      setShowCompletionModal(false);
      await fetchCurriculum();
    } catch (err) {
      console.error("Failed to save completions:", err);
      alert("Failed to save some completions. Please try again.");
      await fetchCurriculum(); // Reload true state from server
    } finally {
      setIsSavingCompletions(false);
    }
  };

  if (loading) {
    return (
      <div className="py-12 flex flex-col items-center justify-center text-slate-400">
        <Loader2 className="w-8 h-8 animate-spin mb-4 text-[#1865F2]" />
        <p className="font-bold">Loading Curriculum...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">

      <div className={`flex items-center justify-between ${title ? 'mb-8' : ''}`}>
        {title ? (
          <h1 className={titleClassName}>{title}</h1>
        ) : <div />}
        {!isTeacher && (
          <button 
            onClick={() => setShowCompletionModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-white border-2 border-slate-200 text-slate-700 font-black text-xs rounded-xl hover:border-[#1865F2] hover:text-[#1865F2] hover:bg-blue-50 transition-all shadow-sm shrink-0 uppercase tracking-wide cursor-pointer"
          >
            <Edit2 className="w-3.5 h-3.5" strokeWidth={2.5} />
            Edit Completion
          </button>
        )}
      </div>

      <div className="space-y-4">
        {sprints.length === 0 ? (
          <div className="bg-slate-50 border border-dashed border-slate-200 rounded-2xl p-12 text-center">
            <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-black text-slate-700">No Sprints Found</h3>
            <p className="text-slate-500 mt-2 font-medium max-w-sm mx-auto">This Belt doesn't have a curriculum yet. Get started by adding the first Sprint.</p>
          </div>
        ) : (
          sprints.map((sprint, sIdx) => {
            const sprintId = sprint.sprint_id || sprint.class_sprint_id || sprint.id;
            const isExpanded = expandedSprints[sprintId];
            
            // Calculate progress based on original sprint data
            const totalLessons = sprint?.lessons?.length || 0;
            const completedLessons = sprint?.lessons?.filter(l => l.is_completed || l.is_reported).length || 0;
            
            return (
              <div key={sprintId || sIdx} className="mb-2">
                <div 
                  className="flex items-center justify-between py-3 border-b border-gray-300 cursor-pointer group"
                  onClick={() => toggleSprint(sprint)}
                >
                  <div className="flex items-center gap-2">
                    {isExpanded ? <ChevronDown className="w-4 h-4 text-gray-600" /> : <ChevronRight className="w-4 h-4 text-gray-600" />}
                    <h3 className="text-[14px] font-bold text-gray-800 flex items-center gap-3">
                      <span>Sprint {sprint.sprint_number || sprint.sequence || (sIdx + 1)}: {sprint.title || sprint.sprint_title || sprint.sprint_name || 'Unnamed Sprint'}</span>
                    </h3>
                  </div>
                  {totalLessons > 0 && (
                    <span className={`text-[11px] px-2 py-0.5 rounded-full font-black uppercase tracking-wider flex items-center gap-1 ${completedLessons === totalLessons ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                      {completedLessons}/{totalLessons} COMPLETED
                    </span>
                  )}
                </div>

                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="pb-2">
                        {(!sprint.lessons || sprint.lessons.length === 0) ? (
                          <p className="text-[13px] text-gray-400 italic py-3 pl-6 border-b border-gray-100">
                            No lessons found.
                          </p>
                        ) : (
                          <div className="flex flex-col">
                            {sprint.lessons.map((lesson, lIdx) => (
                              <div key={lesson.lesson_id || lIdx} className="flex flex-col group/lesson">
                                {/* Lesson Header */}
                                <div className="flex items-center justify-between py-3 pl-6 border-b border-gray-100 hover:bg-gray-50/50 transition-colors">
                                  <div className="flex items-center gap-3">
                                    <BookOpen className="w-4 h-4 text-gray-400" />
                                    <h4 className="text-[13px] text-gray-700">
                                      Lesson {lesson.sequence || (lIdx + 1)}: {lesson.lesson_title || lesson.title}
                                    </h4>
                                  </div>
                                  {(lesson.is_completed || lesson.is_reported) && (
                                    <div className="flex items-center gap-2 mr-4">
                                      {(lesson.completed_at || lesson.reported_at || lesson.updated_at || lesson.date || lesson.class_date || lesson.created_at) && (
                                        <span className="text-[10px] font-bold text-slate-400">
                                          {new Date(lesson.completed_at || lesson.reported_at || lesson.updated_at || lesson.date || lesson.class_date || lesson.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                        </span>
                                      )}
                                      <div className="px-2 py-1 rounded bg-emerald-50 text-emerald-600 text-[10px] font-bold uppercase tracking-wider flex items-center justify-center">
                                        Completed
                                      </div>
                                    </div>
                                  )}
                                </div>
                                
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })
        )}
      </div>

      <SprintModal 
        isOpen={sprintModal.open} 
        editingSprint={sprintModal.editingSprint}
        onClose={() => setSprintModal({ open: false, editingSprint: null })}
        onSave={handleSaveSprint}
      />

      <LessonModal
        isOpen={lessonModal.open}
        editingLesson={lessonModal.editingLesson}
        onClose={() => setLessonModal({ open: false, sprintId: null, editingLesson: null })}
        onSave={handleSaveLesson}
      />

      <Modal
        open={showCompletionModal}
        onClose={handleCloseCompletionModal}
        title="Edit Lesson Completion"
        subtitle="Check off the lessons that have been completed in this class. Click Done to save all changes."
        icon={CheckCircle2}
        size="lg"
        noPadding={true}
        footer={
          <Button onClick={handleSaveCompletions} disabled={isSavingCompletions} className="px-10 py-2.5 font-black flex items-center gap-2 rounded-xl shadow-md hover:shadow-lg transition-all text-sm">
            {isSavingCompletions && <Loader2 className="w-4 h-4 animate-spin" />}
            {isSavingCompletions ? 'Saving...' : 'Save & Close'}
          </Button>
        }
      >
        <div className="p-4 sm:p-8 space-y-6 bg-[#F8FAFC] min-h-full">
          {sprints.map((sprint, sIdx) => {
            const sprintId = sprint.sprint_id || sprint.class_sprint_id || sprint.id;
            if (!sprint.lessons || sprint.lessons.length === 0) return null;
            
            const totalLessons = sprint.lessons.length;
            const completedCount = sprint.lessons.filter(l => l.is_completed || l.is_reported).length;
            const allLessonsCompleted = totalLessons > 0 && completedCount === totalLessons;
            
            return (
              <div key={sprintId} className={`bg-white rounded-[20px] border overflow-hidden shadow-[0_2px_12px_rgba(15,23,42,0.03)] transition-all duration-300 ${allLessonsCompleted ? 'border-[#1865F2]/30 shadow-[#1865F2]/5' : 'border-slate-200/80 hover:border-slate-300/80'}`}>
                {/* Sprint Header */}
                <div className={`px-5 py-4 border-b flex items-center justify-between transition-colors group ${allLessonsCompleted ? 'bg-blue-50/40 border-blue-100/50' : 'bg-white border-slate-100'}`}>
                  <label className="flex items-center gap-3.5 cursor-pointer select-none flex-1">
                    <div className="relative flex items-center justify-center">
                      <input 
                        type="checkbox"
                        checked={allLessonsCompleted}
                        onChange={() => handleToggleSprintCompletion(sprintId, allLessonsCompleted, sprint.lessons)}
                        className={`peer w-5 h-5 rounded-md border-2 cursor-pointer transition-all appearance-none ${allLessonsCompleted ? 'bg-[#1865F2] border-[#1865F2]' : 'border-slate-300 bg-slate-50 hover:border-[#1865F2]/50'}`}
                      />
                      <CheckCircle2 className={`absolute w-3.5 h-3.5 text-white pointer-events-none transition-opacity ${allLessonsCompleted ? 'opacity-100' : 'opacity-0'}`} strokeWidth={4} />
                    </div>
                    <div className="flex flex-col">
                      <h3 className={`text-[15px] font-black tracking-wide transition-colors ${allLessonsCompleted ? 'text-[#1865F2]' : 'text-slate-800 group-hover:text-slate-900'}`}>
                        Sprint {sprint.sprint_number || sprint.sequence || (sIdx + 1)}
                      </h3>
                      {sprint.title && sprint.title !== `Sprint ${sprint.sprint_number || sprint.sequence || (sIdx + 1)}` && (
                        <p className="text-[11px] font-bold text-slate-400 mt-0.5">{sprint.title}</p>
                      )}
                    </div>
                  </label>
                  <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-colors ${allLessonsCompleted ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-slate-50 border-slate-200/60 text-slate-500'}`}>
                    <BookOpen className={`w-3.5 h-3.5 ${allLessonsCompleted ? 'text-emerald-500' : 'text-slate-400'}`} />
                    <span className="text-[11px] font-black uppercase tracking-wider mt-0.5">
                      {completedCount} / {totalLessons}
                    </span>
                  </div>
                </div>
                
                {/* Lesson List */}
                <div className="flex flex-col">
                  {sprint.lessons.map((lesson) => {
                    const isCompleted = lesson.is_completed || lesson.is_reported;
                    return (
                      <label 
                        key={lesson.lesson_id || lesson.id} 
                        className={`flex items-center justify-between px-5 py-3.5 border-b border-slate-100/60 last:border-0 cursor-pointer transition-all group ${isCompleted ? 'bg-slate-50/30' : 'hover:bg-slate-50/50'}`}
                      >
                        <div className="flex items-center gap-3.5 flex-1 pl-[1px]">
                          <div className="relative flex items-center justify-center">
                            <input 
                              type="checkbox"
                              checked={isCompleted || false}
                              onChange={() => handleToggleCompletion(sprintId, lesson.lesson_id || lesson.id, isCompleted)}
                              className={`peer w-[18px] h-[18px] rounded-[5px] border-2 cursor-pointer transition-all appearance-none ${isCompleted ? 'bg-emerald-500 border-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.25)]' : 'border-slate-300 bg-white group-hover:border-emerald-400/50'}`}
                            />
                            <svg className={`absolute w-3 h-3 text-white pointer-events-none transition-all ${isCompleted ? 'opacity-100 scale-100' : 'opacity-0 scale-50'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={4}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                          </div>
                          <span className={`text-[13px] font-semibold transition-all ${isCompleted ? 'text-slate-900' : 'text-slate-600 group-hover:text-slate-800'}`}>
                            {lesson.lesson_title || lesson.title}
                          </span>
                        </div>
                        {isCompleted && (
                          <motion.span 
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="text-[10px] px-2 py-0.5 bg-emerald-100/80 text-emerald-700 rounded-md font-bold uppercase tracking-wider"
                          >
                            Completed
                          </motion.span>
                        )}
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </Modal>
    </div>
  );
}
