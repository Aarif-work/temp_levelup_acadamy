import { useState, useEffect, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { Plus, BookOpen, Loader2, X, Check, Pencil } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { partnershipService } from '../services/partnershipApi';

export default function PartnershipCurriculum({ classId: propClassId, partnershipId: propPartnershipId }) {
  const params = useParams();
  const classId = propClassId || params.classId;
  const partnershipId = propPartnershipId || params.partnershipId;
  const [chapters, setChapters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reportedChapterIds, setReportedChapterIds] = useState(new Set());

  const [isChapterModalOpen, setIsChapterModalOpen] = useState(false);
  const [chapterForm, setChapterForm] = useState({ course_name: 'Partnership Curriculum', chapter_number: '', chapter_title: '', description: '' });

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingChapter, setEditingChapter] = useState(null);
  const [editForm, setEditForm] = useState({ chapter_number: '', chapter_title: '', description: '' });

  const [saving, setSaving] = useState(false);

  const chapterParams = useMemo(() => {
    const p = {};
    if (partnershipId) p.school_id = partnershipId;
    if (classId) p.class_id = classId;
    return p;
  }, [partnershipId, classId]);

  const loadCurriculum = async () => {
    try {
      let reportsPromise = Promise.resolve({ data: [] });

      if (classId) {
        reportsPromise = partnershipService.getReports(classId).catch(() => ({ data: [] }));
      } else {
        // Fetch all classes overview to gather reports for all classes in this view
        reportsPromise = partnershipService.getClassesOverview({}).then(async (classesRes) => {
          const rawClasses = Array.isArray(classesRes.data) ? classesRes.data : [];
          if (!rawClasses.length) return { data: [] };
          const allReportsArrays = await Promise.all(
            rawClasses.map(c => partnershipService.getReports(c.class_id || c.id).then(r => r.data || []).catch(() => []))
          );
          return { data: allReportsArrays.flat() };
        }).catch(() => ({ data: [] }));
      }

      const [curriculumRes, reportsRes] = await Promise.all([
        partnershipService.getChapters(chapterParams),
        reportsPromise
      ]);

      const rawChapters = Array.isArray(curriculumRes.data) ? curriculumRes.data : [];
      setChapters(rawChapters.sort((a, b) => a.chapter_number - b.chapter_number));

      const rawReports = Array.isArray(reportsRes.data) ? reportsRes.data : [];
      const activeReports = rawReports.filter(r => !r.is_deleted && !r.isDeleted && r.status !== 'deleted');
      const usedIds = new Set();
      activeReports.forEach(r => {
        const sel = r.selected_lessons || r.selectedLessons;
        if (sel) {
          sel.forEach(l => {
            if (l.chapter_id) usedIds.add(String(l.chapter_id));
            if (l.sprint_id) usedIds.add(String(l.sprint_id));
            if (l.id) usedIds.add(String(l.id));
          });
        }
        if (r.chapter_id) usedIds.add(String(r.chapter_id));
      });
      setReportedChapterIds(usedIds);
    } catch (err) {
      console.error('Failed to load curriculum:', err);
      setChapters([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    
    const reportsPromise = classId
      ? partnershipService.getReports(classId).catch(() => ({ data: [] }))
      : partnershipService.getClassesOverview({}).then(async (classesRes) => {
          const rawClasses = Array.isArray(classesRes.data) ? classesRes.data : [];
          if (!rawClasses.length) return { data: [] };
          const allReportsArrays = await Promise.all(
            rawClasses.map(c => partnershipService.getReports(c.class_id || c.id).then(r => r.data || []).catch(() => []))
          );
          return { data: allReportsArrays.flat() };
        }).catch(() => ({ data: [] }));

    Promise.all([
      partnershipService.getChapters(chapterParams),
      reportsPromise
    ])
      .then(([curriculumRes, reportsRes]) => {
        if (!isMounted) return;
        const rawChapters = Array.isArray(curriculumRes.data) ? curriculumRes.data : [];
        setChapters(rawChapters.sort((a, b) => a.chapter_number - b.chapter_number));

        const rawReports = Array.isArray(reportsRes.data) ? reportsRes.data : [];
        const activeReports = rawReports.filter(r => !r.is_deleted && !r.isDeleted && r.status !== 'deleted');
        const usedIds = new Set();
        activeReports.forEach(r => {
          const sel = r.selected_lessons || r.selectedLessons;
          if (sel) {
            sel.forEach(l => {
              if (l.chapter_id) usedIds.add(String(l.chapter_id));
              if (l.sprint_id) usedIds.add(String(l.sprint_id));
              if (l.id) usedIds.add(String(l.id));
            });
          }
          if (r.chapter_id) usedIds.add(String(r.chapter_id));
        });
        setReportedChapterIds(usedIds);
      })
      .catch(err => {
        if (!isMounted) return;
        console.error('Failed to load curriculum:', err);
        setChapters([]);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [classId, partnershipId, chapterParams]);

  const handleCreateChapter = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await partnershipService.createChapter({
        course_name: chapterForm.course_name,
        chapter_number: parseInt(chapterForm.chapter_number, 10),
        chapter_title: chapterForm.chapter_title,
        description: chapterForm.description,
        partner_school_id: partnershipId,
        school_id: partnershipId,
        class_id: classId
      });
      setIsChapterModalOpen(false);
      setChapterForm({ course_name: 'Partnership Curriculum', chapter_number: '', chapter_title: '', description: '' });
      await loadCurriculum();
    } catch (err) {
      console.error(err);
      alert('Failed to create chapter');
    } finally {
      setSaving(false);
    }
  };

  const handleOpenEditModal = (chapter) => {
    setEditingChapter(chapter);
    setEditForm({
      chapter_number: chapter.chapter_number || '',
      chapter_title: chapter.chapter_title || '',
      description: chapter.description || ''
    });
    setIsEditModalOpen(true);
  };

  const handleUpdateChapter = async (e) => {
    e.preventDefault();
    if (!editingChapter) return;
    setSaving(true);
    try {
      const chId = String(editingChapter.id || editingChapter.chapter_id || '');
      await partnershipService.updateChapter(chId, {
        chapter_title: editForm.chapter_title,
        description: editForm.description
      });
      setIsEditModalOpen(false);
      setEditingChapter(null);
      await loadCurriculum();
    } catch (err) {
      console.error(err);
      alert('Failed to update chapter');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleCompletion = async (chapter) => {
    const chId = String(chapter.id || chapter.chapter_id || '');
    const currentCompleted = Boolean(chapter.is_completed || chapter.isCompleted || reportedChapterIds.has(chId));
    try {
      await partnershipService.updateChapter(chId, { is_completed: !currentCompleted });
      await loadCurriculum();
    } catch (err) {
      console.error("Failed to update chapter completion status:", err);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-[#1865F2]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end py-1">
        <button 
          onClick={() => {
            const nextNum = chapters.length > 0 ? Math.max(...chapters.map(c => c.chapter_number || 0)) + 1 : 1;
            setChapterForm({ course_name: 'Partnership Curriculum', chapter_number: nextNum, chapter_title: '', description: '' });
            setIsChapterModalOpen(true);
          }}
          className="bg-[#1865F2] hover:bg-blue-600 text-white px-4 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 transition-all shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Chapter
        </button>
      </div>

      <div className="divide-y divide-slate-200/80">
        {chapters.length === 0 ? (
          <div className="py-12 text-center">
            <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-black text-slate-700">No Chapters Found</h3>
            <p className="text-slate-500 mt-2 font-medium">There is currently no curriculum defined for the partnership program.</p>
          </div>
        ) : (
          chapters.map((chapter) => {
            const chId = String(chapter.id || chapter.chapter_id || '');
            const isCompleted = Boolean(chapter.is_completed || chapter.isCompleted || reportedChapterIds.has(chId));
            return (
              <div 
                key={chId} 
                className="py-4 px-3 flex items-center justify-between transition-colors hover:bg-slate-50/60 rounded-xl gap-4"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <button
                    type="button"
                    onClick={() => handleToggleCompletion(chapter)}
                    title={isCompleted ? "Mark as In Progress" : "Mark as Completed"}
                    className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm shrink-0 transition-all cursor-pointer ${
                      isCompleted
                        ? 'bg-emerald-50 text-emerald-600 border border-emerald-200 hover:bg-emerald-100'
                        : 'bg-blue-50 text-[#1865F2] border border-blue-100 hover:bg-blue-100'
                    }`}
                  >
                    {isCompleted ? <Check className="w-5 h-5 stroke-[3px]" /> : chapter.chapter_number}
                  </button>
                  <div className="min-w-0">
                    <h3 className={`text-base font-extrabold truncate ${isCompleted ? 'text-slate-500 line-through' : 'text-slate-900'}`}>
                      Chapter {chapter.chapter_number}: {chapter.chapter_title}
                    </h3>
                    {chapter.description && (
                      <p className="text-xs text-slate-500 mt-0.5 font-medium line-clamp-2">{chapter.description}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleOpenEditModal(chapter)}
                    title="Edit Chapter"
                    className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-[#1865F2] hover:bg-blue-50 hover:border-blue-200 transition-all cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleCompletion(chapter)}
                    className={`px-3 py-2 rounded-xl border text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                      isCompleted
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                        : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5 stroke-[3px]" />
                    {isCompleted ? "Completed" : "Mark Complete"}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <AnimatePresence>
        {isChapterModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden"
            >
              <div className="flex items-center justify-between p-5 border-b border-slate-100">
                <h3 className="font-black text-slate-800 text-lg">Add New Chapter</h3>
                <button onClick={() => setIsChapterModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleCreateChapter} className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">Course Name</label>
                  <input
                    type="text"
                    disabled
                    readOnly
                    className="w-full bg-slate-100 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-500 cursor-not-allowed select-none focus:outline-none"
                    value={chapterForm.course_name}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">Chapter Number</label>
                  <input
                    type="number"
                    disabled
                    readOnly
                    className="w-full bg-slate-100 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-500 cursor-not-allowed select-none focus:outline-none"
                    value={chapterForm.chapter_number}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">Chapter Title</label>
                  <input
                    type="text"
                    required
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1865F2]/20 focus:border-[#1865F2] transition-all"
                    value={chapterForm.chapter_title}
                    onChange={e => setChapterForm(prev => ({ ...prev, chapter_title: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">Description (Optional)</label>
                  <textarea
                    rows={3}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1865F2]/20 focus:border-[#1865F2] transition-all"
                    value={chapterForm.description}
                    onChange={e => setChapterForm(prev => ({ ...prev, description: e.target.value }))}
                  />
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <button type="button" onClick={() => setIsChapterModalOpen(false)} className="px-5 py-2.5 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-100 transition-colors">
                    Cancel
                  </button>
                  <button type="submit" disabled={saving} className="px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-[#1865F2] hover:bg-blue-600 transition-colors flex items-center gap-2">
                    {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                    Create Chapter
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {isEditModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden"
            >
              <div className="flex items-center justify-between p-5 border-b border-slate-100">
                <h3 className="font-black text-slate-800 text-lg">Edit Chapter</h3>
                <button onClick={() => setIsEditModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleUpdateChapter} className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">Chapter Number</label>
                  <input
                    type="number"
                    disabled
                    readOnly
                    className="w-full bg-slate-100 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-500 cursor-not-allowed select-none focus:outline-none"
                    value={editForm.chapter_number}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">Chapter Title</label>
                  <input
                    type="text"
                    required
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1865F2]/20 focus:border-[#1865F2] transition-all"
                    value={editForm.chapter_title}
                    onChange={e => setEditForm(prev => ({ ...prev, chapter_title: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">Description (Optional)</label>
                  <textarea
                    rows={3}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1865F2]/20 focus:border-[#1865F2] transition-all"
                    value={editForm.description}
                    onChange={e => setEditForm(prev => ({ ...prev, description: e.target.value }))}
                  />
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <button type="button" onClick={() => setIsEditModalOpen(false)} className="px-5 py-2.5 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-100 transition-colors">
                    Cancel
                  </button>
                  <button type="submit" disabled={saving} className="px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-[#1865F2] hover:bg-blue-600 transition-colors flex items-center gap-2">
                    {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                    Save Changes
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
