/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Save, Plus, Trash2, Loader2 } from 'lucide-react';

export default function LessonModal({ isOpen, onClose, onSave, editingLesson }) {
  const [formData, setFormData] = useState({ 
    title: '', 
    summary: '', 
    sequence: 1,
    keyConcepts: []
  });
  const [newConcept, setNewConcept] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editingLesson) {
      // Parse keyConcepts if it's a string from the backend
      let parsedConcepts = [];
      if (Array.isArray(editingLesson.key_concepts || editingLesson.keyConcepts)) {
        parsedConcepts = editingLesson.key_concepts || editingLesson.keyConcepts;
      } else if (typeof (editingLesson.key_concepts || editingLesson.keyConcepts) === 'string') {
        try {
          const parsed = JSON.parse(editingLesson.key_concepts || editingLesson.keyConcepts);
          parsedConcepts = Array.isArray(parsed) ? parsed : [editingLesson.key_concepts || editingLesson.keyConcepts];
        } catch {
          parsedConcepts = [editingLesson.key_concepts || editingLesson.keyConcepts];
        }
      }

      setFormData({
        title: editingLesson.title || editingLesson.lesson_title || '',
        summary: editingLesson.summary || editingLesson.lesson_summary || '',
        sequence: editingLesson.sequence || 1,
        keyConcepts: parsedConcepts
      });
    } else {
      setFormData({ title: '', summary: '', sequence: 1, keyConcepts: [] });
    }
    setNewConcept('');
  }, [editingLesson, isOpen]);

  const handleAddConcept = () => {
    if (newConcept.trim()) {
      setFormData(prev => ({
        ...prev,
        keyConcepts: [...prev.keyConcepts, newConcept.trim()]
      }));
      setNewConcept('');
    }
  };

  const handleRemoveConcept = (index) => {
    setFormData(prev => ({
      ...prev,
      keyConcepts: prev.keyConcepts.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    await onSave({
      ...formData,
      key_concepts: formData.keyConcepts
    });
    setIsSubmitting(false);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100 flex flex-col max-h-[90vh]"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-slate-100 bg-slate-50/50 shrink-0">
              <h2 className="text-xl font-black text-slate-800">
                {editingLesson ? 'Edit Lesson' : 'New Lesson'}
              </h2>
              <button
                onClick={onClose}
                className="w-8 h-8 flex items-center justify-center rounded-xl text-slate-400 hover:bg-slate-200/50 hover:text-slate-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="overflow-y-auto flex-1">
              <form id="lesson-form" onSubmit={handleSubmit} className="p-6 space-y-5">
                
                <div className="grid grid-cols-3 gap-4">
                  <div className="col-span-2">
                    <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1.5">
                      Lesson Title
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.title}
                      onChange={e => setFormData({ ...formData, title: e.target.value })}
                      placeholder="e.g. Lesson 1: Print Statements"
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-[#1865F2] focus:ring-1 focus:ring-[#1865F2] transition-all outline-none font-medium text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1.5">
                      Sequence
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={formData.sequence}
                      onChange={e => setFormData({ ...formData, sequence: parseInt(e.target.value) || 1 })}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-[#1865F2] focus:ring-1 focus:ring-[#1865F2] transition-all outline-none font-medium text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1.5">
                    Lesson Summary (What we did)
                  </label>
                  <textarea
                    rows={4}
                    value={formData.summary}
                    onChange={e => setFormData({ ...formData, summary: e.target.value })}
                    placeholder="Describe the activities and goals of this lesson..."
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-[#1865F2] focus:ring-1 focus:ring-[#1865F2] transition-all outline-none font-medium text-sm resize-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1.5">
                    Key Concepts
                  </label>
                  <div className="flex items-center gap-2 mb-3">
                    <input
                      type="text"
                      value={newConcept}
                      onChange={e => setNewConcept(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddConcept();
                        }
                      }}
                      placeholder="Add a new concept..."
                      className="flex-1 px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400 transition-all outline-none font-medium text-sm"
                    />
                    <button
                      type="button"
                      onClick={handleAddConcept}
                      disabled={!newConcept.trim()}
                      className="p-2 bg-slate-100 text-slate-600 rounded-xl hover:bg-emerald-50 hover:text-emerald-600 transition-colors disabled:opacity-50"
                    >
                      <Plus className="w-5 h-5" />
                    </button>
                  </div>
                  
                  {formData.keyConcepts.length > 0 ? (
                    <ul className="space-y-2">
                      {formData.keyConcepts.map((concept, idx) => (
                        <li key={idx} className="flex items-center justify-between p-2.5 bg-emerald-50/50 border border-emerald-100 rounded-xl">
                          <span className="text-sm font-medium text-emerald-900">{concept}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveConcept(idx)}
                            className="p-1.5 text-emerald-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-slate-400 font-medium italic text-center py-4 bg-slate-50 border border-dashed border-slate-200 rounded-xl">
                      No key concepts added yet.
                    </p>
                  )}
                </div>

              </form>
            </div>

            {/* Footer */}
            <div className="p-6 border-t border-slate-100 bg-slate-50/50 shrink-0 flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2.5 bg-white border border-slate-200 text-slate-600 font-bold text-sm rounded-xl hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="lesson-form"
                disabled={isSubmitting}
                className="flex-1 px-4 py-2.5 bg-[#1865F2] text-white font-bold text-sm rounded-xl hover:bg-blue-700 transition-colors shadow-sm flex items-center justify-center gap-2 disabled:opacity-70"
              >
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {editingLesson ? 'Save Changes' : 'Create Lesson'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
