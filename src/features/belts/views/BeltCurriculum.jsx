import { useState, useEffect } from 'react';
import { Plus, BookOpen, ChevronDown, ChevronRight, Edit2, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../../utils/api';
import { useDataStore } from '../../../store/useDataStore';
import SprintModal from '../../SprintModal';
import LessonModal from '../../LessonModal';

export default function BeltCurriculum({ beltId }) {
  const [expandedSprints, setExpandedSprints] = useState({});
  const { beltSprints, fetchBeltSprints, isFetchingBeltSprints } = useDataStore();

  // Modals
  const [sprintModal, setSprintModal] = useState({ open: false, editingSprint: null });
  const [lessonModal, setLessonModal] = useState({ open: false, sprintId: null, editingLesson: null });

  useEffect(() => {
    if (beltId) {
      fetchBeltSprints(beltId);
    }
  }, [beltId, fetchBeltSprints]);

  const sprintsRaw = beltSprints[beltId] || [];
  
  // Format and sort sprints
  const sprints = sprintsRaw.map(s => {
    const lessons = Array.isArray(s.lessons) ? s.lessons : [];
    return {
      ...s,
      lessons: lessons.sort((a, b) => (a.sequence || 0) - (b.sequence || 0))
    };
  }).sort((a, b) => (a.sequence || 0) - (b.sequence || 0));

  const toggleSprint = (sprintId) => {
    setExpandedSprints(prev => ({ ...prev, [sprintId]: !prev[sprintId] }));
  };

  const handleSaveSprint = async (formData) => {
    try {
      if (sprintModal.editingSprint) {
        // Update existing
        await api.put(`/belts/sprints/${sprintModal.editingSprint.sprint_id}`, {
          belt_id: beltId,
          sprint_name: formData.title,
          description: formData.description,
          sprint_number: parseInt(formData.sequence, 10) || 1
        }).catch(() => {});
        await fetchBeltSprints(beltId, true);
      } else {
        // Create new
        await api.post('/belts/sprints', {
          belt_id: beltId,
          sprint_name: formData.title,
          description: formData.description,
          sprint_number: parseInt(formData.sequence, 10) || 1
        }).catch((err) => { console.error(err.response?.data); throw err; });
        await fetchBeltSprints(beltId, true);
      }
      setSprintModal({ open: false, editingSprint: null });
    } catch (err) {
      console.error("Failed to save sprint:", err);
      alert("Failed to save Sprint. Check console for details.");
    }
  };

  const handleSaveLesson = async (formData) => {
    try {
      if (lessonModal.editingLesson) {
        // Edit existing
        await api.put(`/sprints/lessons/${lessonModal.editingLesson.lesson_id}`, formData).catch(() => {});
        await fetchBeltSprints(beltId, true);
      } else {
        // Create new
        await api.post('/sprints/lessons', {
          sprint_id: lessonModal.sprintId,
          lesson_title: formData.title,
          lesson_summary: formData.summary,
          key_concepts: formData.key_concepts,
          sequence: formData.sequence
        }).catch(() => {});
        await fetchBeltSprints(beltId, true);
      }
      setLessonModal({ open: false, sprintId: null, editingLesson: null });
    } catch (err) {
      console.error("Failed to save lesson:", err);
      alert("Failed to save Lesson. Check console for details.");
    }
  };

  if (isFetchingBeltSprints && (!beltSprints[beltId] || beltSprints[beltId].length === 0)) {
    return (
      <div className="py-12 flex flex-col items-center justify-center text-slate-400">
        <Loader2 className="w-8 h-8 animate-spin mb-4 text-[#1865F2]" />
        <p className="font-bold">Loading Curriculum...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-xl font-black text-slate-900">Curriculum Syllabus</h2>
          <p className="text-sm font-medium text-slate-500 mt-1">Manage the sequence of Sprints and Lessons for this Belt.</p>
        </div>
        <button
          onClick={() => setSprintModal({ open: true, editingSprint: null })}
          className="flex items-center gap-2 px-4 py-2.5 bg-[#1865F2] text-white font-bold text-sm rounded-xl hover:bg-blue-600 transition-all shadow-md shrink-0"
        >
          <Plus className="w-4 h-4" strokeWidth={3} />
          Add Sprint
        </button>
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
            const isExpanded = expandedSprints[sprint.sprint_id];
            
            return (
              <div key={sprint.sprint_id || sIdx} className="mb-2">
                <div 
                  className="flex items-center justify-between py-3 border-b border-gray-300 cursor-pointer group"
                  onClick={() => toggleSprint(sprint.sprint_id)}
                >
                  <div className="flex items-center gap-2">
                    {isExpanded ? <ChevronDown className="w-4 h-4 text-gray-600" /> : <ChevronRight className="w-4 h-4 text-gray-600" />}
                    <h3 className="text-[14px] font-bold text-gray-800">
                      Sprint {sprint.sprint_number || sprint.sequence || (sIdx + 1)}: {sprint.title || sprint.sprint_title || sprint.sprint_name || 'Unnamed Sprint'}
                    </h3>
                  </div>
                  <div className="flex items-center gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={(e) => { e.stopPropagation(); setLessonModal({ open: true, sprintId: sprint.sprint_id, editingLesson: null }); }}
                      className="text-[11px] font-bold text-[#1865F2] bg-blue-50 px-2 py-1 rounded hover:bg-blue-100 transition-colors flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" /> Lesson
                    </button>
                    <button 
                      onClick={(e) => { e.stopPropagation(); setSprintModal({ open: true, editingSprint: sprint }); }}
                      className="text-gray-400 hover:text-[#1865F2] transition-colors"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                  </div>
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
                            No lessons added to this sprint yet.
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
                                  <button 
                                    onClick={() => setLessonModal({ open: true, sprintId: sprint.sprint_id, editingLesson: lesson })}
                                    className="p-1 opacity-0 group-hover/lesson:opacity-100 text-gray-400 hover:text-[#1865F2] transition-all mr-2"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>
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
    </div>
  );
}
