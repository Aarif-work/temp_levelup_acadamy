/* eslint-disable */
import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDataStore } from '../../../store/useDataStore';
import { MapPin, Plus, Users, Clock, Loader2, GraduationCap, Edit2, Trash2, X, CalendarDays, CheckCircle2, RotateCcw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '../../../store/useAuthStore';
import partnershipsData from '../../../data/partnership-data/partnerships.json';
import api from '../../../utils/api';
import { partnershipService } from '../services/partnershipApi';
import PartnershipCurriculum from './PartnershipCurriculum';

export default function PartnershipOverview() {
  const { campusId, partnershipId, campusName } = useParams();
  const navigate = useNavigate();
  const _campusName = campusName || sessionStorage.getItem('activeCampusNameSlug') || 'campus';
  const campusPrefix = `/${_campusName}/${campusId}`;
  const partnership = partnershipsData.find(b => b.id === partnershipId) || partnershipsData[0];

  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('classes');

  const { 
    partnershipClasses, fetchPartnershipClasses, 
    partnershipEnrollments, fetchPartnershipEnrollments, 
    teachers, fetchTeachers,
    partnershipChapters, fetchPartnershipChapters,
    fetchPartnershipSummary, fetchPartnerships
  } = useDataStore();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingClassId, setEditingClassId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sprints, setSprints] = useState([]);
  const [newClass, setNewClass] = useState({ 
    class_name: '', 
    current_chapter_id: '',
    current_lesson_id: '',
    teacher_id: '',
    class_day: '',
    start_time: '',
    end_time: '',
    start_date: '',
    end_date: ''
  });

  const { user } = useAuthStore();
  const isTeacher = user?.role === 'teacher';

  React.useEffect(() => {
    const initData = async () => {
      setLoading(true);
      try {
        const response = await api.get('/partnerships/classes/overview', { params: { campus_id: campusId || '9d52c632-c4f7-4205-9d3f-e02c0a70d810', partnership_id: partnershipId } });
        const rawData = Array.isArray(response.data) ? response.data : [];
        
        const mapped = rawData.map(c => {
          const isCompleted = c.is_completed === true || c.isCompleted === true || c.status === 'completed';
          const status = c.status || (isCompleted ? 'completed' : (c.is_active === false ? 'inactive' : 'active'));
          return {
            ...c,
            id: c.class_id,
            partnershipId: c.partnership_id,
            campusId: c.campus_id,
            name: c.class_name,
            isMakeup: c.class_type === 'makeup' || (c.class_name && c.class_name.toLowerCase().includes('make-up')),
            status,
            is_completed: isCompleted,
            isCompleted,
            teacherId: c.teacher_id,
            teacher: c.teacher_name || 'Unassigned',
            currentChapterId: c.current_chapter_id,
            currentLessonId: c.current_lesson_id,
            students: c.students_count || 0
          };
        });
        
        setClasses(mapped);
      } catch (err) {
        console.error("Failed to load classes overview:", err);
      } finally {
        setLoading(false);
      }
      
      if (partnershipId) {
        fetchPartnershipChapters(partnershipId);
      }
    };
    initData();
  }, [partnershipId, campusId, fetchPartnershipChapters]);

  React.useEffect(() => {
    if (isModalOpen) {
      if (teachers.length === 0 && fetchTeachers) fetchTeachers();
      const isTeacher = useAuthStore.getState().user?.role === 'teacher';
      if (isTeacher && fetchPartnerships) fetchPartnerships();
    }
  }, [isModalOpen, teachers.length, fetchTeachers, fetchPartnerships]);

  React.useEffect(() => {
    if (partnershipChapters[partnershipId]) {
      setSprints(partnershipChapters[partnershipId]);
    }
  }, [partnershipChapters, partnershipId]);

  const handleCreateClass = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const payload = {
        class_name: newClass.class_name,
        campus_id: campusId || '9d52c632-c4f7-4205-9d3f-e02c0a70d810',
        partnership_id: partnershipId,
        current_chapter_id: newClass.current_chapter_id || null,
        current_lesson_id: newClass.current_lesson_id || null,
        teacher_id: newClass.teacher_id || null,
        class_day: newClass.class_day,
        start_time: newClass.start_time,
        end_time: newClass.end_time,
        start_date: newClass.start_date || null,
        end_date: newClass.end_date || null,
        is_active: true
      };
      
      if (editingClassId) {
        await api.put(`/partnership-classes/${editingClassId}`, payload);
        
        // Handle teacher assignment explicitly since PUT /partnership-classes ignores it
        const oldTeacherId = classes.find(c => c.id === editingClassId)?.teacherId;
        
        if (newClass.teacher_id !== oldTeacherId) {
          // If there was an old teacher, unassign them first
          if (oldTeacherId) {
            try {
              await api.delete('/partnership-teachers', { data: { class_id: editingClassId, teacher_id: oldTeacherId } });
            } catch (e) {
              console.error('Failed to unassign old teacher:', e);
            }
          }
          
          // If a new teacher was selected, assign them
          if (newClass.teacher_id) {
            try {
              await api.post('/partnership-teachers', { class_id: editingClassId, teacher_id: newClass.teacher_id });
            } catch (e) {
              console.error('Failed to assign new teacher:', e);
            }
          }
        }
        
        const updatedClasses = await api.get('/partnerships/classes/overview', { params: { campus_id: campusId || '9d52c632-c4f7-4205-9d3f-e02c0a70d810', partnership_id: partnershipId } }).catch(() => ({ data: [] }));
        if (updatedClasses.data) {
           setClasses(updatedClasses.data.map(c => ({ ...c, id: c.class_id, teacher: c.teacher_name || 'Unassigned', students: c.students_count || 0, isMakeup: c.class_type === 'makeup' || (c.class_name && c.class_name.toLowerCase().includes('make-up')) })));
        }

      } else {
        const response = await api.post('/partnership-classes', payload);
        
        // Handle initial teacher assignment
        if (newClass.teacher_id && response.data) {
          const newClassId = response.data.class_id || response.data.id;
          if (newClassId) {
            try {
              await api.post('/partnership-teachers', { class_id: newClassId, teacher_id: newClass.teacher_id });
            } catch (e) {
              console.error('Failed to assign teacher:', e);
            }
          }
        }
        
        const updatedClasses = await api.get('/partnerships/classes/overview', { params: { campus_id: campusId || '9d52c632-c4f7-4205-9d3f-e02c0a70d810', partnership_id: partnershipId } }).catch(() => ({ data: [] }));
        if (updatedClasses.data) {
           setClasses(updatedClasses.data.map(c => ({ ...c, id: c.class_id, teacher: c.teacher_name || 'Unassigned', students: c.students_count || 0, isMakeup: c.class_type === 'makeup' || (c.class_name && c.class_name.toLowerCase().includes('make-up')) })));
        }

      }
      
      setIsModalOpen(false);
      setEditingClassId(null);
      setNewClass({ class_name: '', current_chapter_id: '', current_lesson_id: '', teacher_id: '', class_day: '', start_time: '', end_time: '', start_date: '', end_date: '' });
      setIsSubmitting(false);
    } catch (err) {
      console.error(err);
      setIsSubmitting(false);
    }
  };

  const formatTimeForInput = (t) => {
    if (!t) return '';
    try {
      if (t.toUpperCase().includes('M')) {
        const d = new Date('1970-01-01 ' + t);
        return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
      }
      return t;
    } catch { return t; }
  };

  const handleEditClick = (cls) => {
    setEditingClassId(cls.id);
    setNewClass({
      class_name: cls.name,
      current_chapter_id: cls.currentChapterId || '', 
      current_lesson_id: cls.currentLessonId || '',
      teacher_id: cls.teacherId || '',
      class_day: cls.class_day || '',
      start_time: formatTimeForInput(cls.start_time),
      end_time: formatTimeForInput(cls.end_time),
      start_date: cls.start_date || '',
      end_date: cls.end_date || ''
    });
    setIsModalOpen(true);
  };

  const handleDeleteClass = async (cls) => {
    if (window.confirm(`Are you sure you want to delete the class "${cls.name}"?`)) {
      try {
        await api.delete(`/partnership-classes/${cls.id}`);
        setClasses(classes.filter(c => c.id !== cls.id));
      } catch (err) {
        console.error("Failed to delete class:", err);
      }
    }
  };

  const handleToggleClassStatus = async (cls) => {
    const isCompleted = cls.status === 'completed' || cls.is_completed;
    const newStatus = isCompleted ? 'active' : 'completed';
    try {
      await partnershipService.updateClassStatus(cls.id, {
        status: newStatus,
        is_completed: !isCompleted,
      });
      setClasses(prev => prev.map(c =>
        c.id === cls.id ? { ...c, status: newStatus, is_completed: !isCompleted, isCompleted: !isCompleted } : c
      ));
    } catch (err) {
      console.error('Failed to update class status:', err);
      alert('Failed to update class status.');
    }
  };

  const hex = '#1865F2'; // Base theme color for cards

  return (
    <div className="space-y-6 pb-4">
      <div className="mb-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
           <div>
              <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-2">{partnership.name} Classes</h1>
              <p className="text-slate-500 font-bold flex items-center gap-2">
                 <MapPin className="w-4 h-4" />
                 Campus {campusId} <span className="text-slate-300 mx-2">•</span> Core Focus: {partnership.focus}
              </p>
           </div>
           <div className="flex items-center gap-3">
             <div className="flex bg-slate-100 p-1 rounded-xl">
                <button
                  onClick={() => setActiveTab('classes')}
                  className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors ${activeTab === 'classes' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  Classes
                </button>
                <button
                  onClick={() => setActiveTab('curriculum')}
                  className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors ${activeTab === 'curriculum' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  Curriculum
                </button>
             </div>
             {activeTab === 'classes' && !isTeacher && (
               <button 
                 onClick={() => setIsModalOpen(true)}
                 className="flex items-center gap-2 px-5 py-2.5 bg-[#1865F2] text-white font-black text-sm rounded-xl hover:bg-blue-600 transition-all shadow-md"
               >
                 <Plus className="w-4 h-4" strokeWidth={3} />
                 Create Class
               </button>
             )}
           </div>
        </div>
      </div>

      {activeTab === 'classes' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {loading ? (
          <div className="col-span-full py-12 text-center text-slate-500 font-bold bg-white rounded-2xl border border-slate-200">
            Loading classes...
          </div>
        ) : classes.length === 0 ? (
          <div className="col-span-full py-12 text-center text-slate-500 font-bold bg-white rounded-2xl border border-slate-200">
            No classes found for this partnership at this campus.
          </div>
        ) : classes.map((cls, index) => (
          <motion.div
            key={cls.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: index * 0.04 }}
            onClick={(e) => {
              if (false) {
                const match = classes.find(c => !false && c.name === cls.name);
                if (match) {
                  navigate(`${campusPrefix}/partnerships/${match.partnershipId}/classes/${match.id}`);
                } else {
                  alert("Parent class not found for this make-up session.");
                }
              } else {
                navigate(`${campusPrefix}/partnerships/${partnershipId}/classes/${cls.id}`);
              }
            }}
            className={`group bg-white border border-slate-200/60 rounded-2xl ${false ? 'pt-10 pb-5 px-5' : 'p-5'} hover:border-blue-200 hover:shadow-md shadow-[0_1px_3px_rgba(0,0,0,0.03)] transition-all duration-200 cursor-pointer relative overflow-hidden`}
          >
            {/* Make-up Top Banner */}
            {false && (
              <div className="absolute top-0 left-0 right-0 bg-gradient-to-r from-orange-50 to-amber-50 border-b border-orange-100/50 text-orange-600 text-[10px] font-black uppercase tracking-widest py-1.5 px-5 flex items-center justify-between z-10">
                <div className="flex items-center gap-1.5">
                  <CalendarDays className="w-3.5 h-3.5" /> 
                  Make-up Session
                </div>
              </div>
            )}

            {/* Subtle right-side colored vertical bar */}
            <div
              className="absolute right-0 top-0 bottom-0 w-1.5 rounded-r-2xl opacity-0 group-hover:opacity-100 transition-opacity"
              style={{ backgroundColor: hex }}
            />

            {!isTeacher && !false && (
              <div className="absolute top-4 right-4 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                  <button 
                    onClick={(e) => { e.stopPropagation(); handleToggleClassStatus(cls); }}
                    className={`w-8 h-8 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center hover:shadow-sm transition-all z-10 ${
                      cls.is_completed || cls.status === 'completed' 
                        ? 'text-emerald-600 hover:text-blue-600 hover:border-blue-200' 
                        : 'text-slate-400 hover:text-emerald-600 hover:border-emerald-200'
                    }`}
                    title={cls.is_completed || cls.status === 'completed' ? 'Mark Active' : 'Mark Completed'}
                  >
                    {cls.is_completed || cls.status === 'completed' ? (
                      <RotateCcw className="w-3.5 h-3.5" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button 
                    onClick={(e) => { e.stopPropagation(); handleEditClick(cls); }}
                    className="w-8 h-8 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-400 hover:text-[#1865F2] hover:shadow-sm hover:border-slate-300 transition-all z-10"
                    title="Edit Class"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button 
                    onClick={(e) => { e.stopPropagation(); handleDeleteClass(cls); }}
                    className="w-8 h-8 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-400 hover:text-red-500 hover:shadow-sm hover:border-red-200 transition-all z-10"
                    title="Delete Class"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
              </div>
            )}

            <div className="flex items-start gap-4 mb-5 pr-16">
              <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0 text-[#1865F2] group-hover:bg-[#1865F2] group-hover:text-white transition-colors">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-black text-slate-900 tracking-tight leading-tight">{cls.name}</h3>
                  {(cls.is_completed || cls.status === 'completed') && (
                    <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[9px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                      Completed
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1 mt-0.5">
                  <Clock className="w-3 h-3" /> {cls.schedule}
                </span>
                {cls.start_date && cls.end_date && (
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1 mt-0.5">
                    {new Date(cls.start_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} - {new Date(cls.end_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                )}
              </div>
            </div>

            {/* Stats row */}
            <div className="border-t border-slate-100 pt-4 grid grid-cols-2 gap-4 pr-3">
              <div>
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1 flex items-center gap-1">
                  <Users className="w-3 h-3" /> Students
                </p>
                <p className="text-sm font-black text-slate-800">
                  {cls.students} <span className="text-slate-400 font-semibold text-xs ml-0.5">Enrolled</span>
                </p>
              </div>
              <div>
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1 flex items-center gap-1">
                  Teacher
                </p>
                <p className="text-sm font-black text-slate-800 truncate" title={cls.teacher || 'Unassigned'}>
                  {cls.teacher || 'Unassigned'}
                </p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
      ) : (
        <PartnershipCurriculum partnershipId={partnershipId} />
      )}

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 10 }}
                className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-xl flex flex-col max-h-[90vh]"
              >
                <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-slate-50/50 shrink-0">
                <h2 className="text-lg font-black text-slate-900">{editingClassId ? 'Edit Class' : 'Create New Class'}</h2>
                <button 
                  onClick={() => {
                    setIsModalOpen(false);
                    setEditingClassId(null);
                    setNewClass({ class_name: '', current_chapter_id: '', class_day: '', start_time: '', end_time: '' });
                  }}
                  className="p-2 rounded-xl hover:bg-slate-200 text-slate-400 hover:text-slate-700 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateClass} className="p-5 space-y-4 overflow-y-auto">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-1.5">Class Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Monday Evening Group"
                      value={newClass.class_name}
                      onChange={(e) => setNewClass({ ...newClass, class_name: e.target.value })}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:bg-white focus:border-[#1865F2] focus:ring-1 focus:ring-[#1865F2] outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-1.5">Teacher (Optional)</label>
                    <Select
                      name="teacher_id"
                      value={newClass.teacher_id}
                      onChange={(e) => {
                        if (e.target.value === 'CREATE_TEACHER') {
                          navigate('/teachers?action=create');
                          return;
                        }
                        setNewClass({ ...newClass, teacher_id: e.target.value });
                      }}
                      placeholder="Select a teacher..."
                      options={[
                        { value: '', label: 'Select a teacher...' },
                        ...teachers.map(t => ({ value: t.id, label: t.name })),
                        ...(teachers.length === 0 ? [{ value: 'CREATE_TEACHER', label: '+ Create a new teacher...' }] : [])
                      ]}
                    />
                  </div>

                  <div className="col-span-2">
                    <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-1.5">Day</label>
                    <Select
                      name="class_day"
                      value={newClass.class_day}
                      onChange={(e) => setNewClass({ ...newClass, class_day: e.target.value })}
                      placeholder="Day"
                      options={[
                        { value: '', label: 'Day' },
                        ...['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].map(d => ({ value: d, label: d }))
                      ]}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-1.5">Start Time</label>
                    <input
                      type="time"
                      value={newClass.start_time}
                      onChange={(e) => setNewClass({ ...newClass, start_time: e.target.value })}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:bg-white focus:border-[#1865F2] focus:ring-1 focus:ring-[#1865F2] outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-1.5">End Time</label>
                    <input
                      type="time"
                      value={newClass.end_time}
                      onChange={(e) => setNewClass({ ...newClass, end_time: e.target.value })}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:bg-white focus:border-[#1865F2] focus:ring-1 focus:ring-[#1865F2] outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-1.5">Start Date</label>
                    <input
                      type="date"
                      value={newClass.start_date}
                      onChange={(e) => setNewClass({ ...newClass, start_date: e.target.value })}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:bg-white focus:border-[#1865F2] focus:ring-1 focus:ring-[#1865F2] outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-1.5">End Date</label>
                    <input
                      type="date"
                      value={newClass.end_date}
                      onChange={(e) => setNewClass({ ...newClass, end_date: e.target.value })}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:bg-white focus:border-[#1865F2] focus:ring-1 focus:ring-[#1865F2] outline-none transition-all"
                    />
                  </div>
                </div>

                <div className="pt-2 flex gap-3 mt-4 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setIsModalOpen(false);
                      setEditingClassId(null);
                      setNewClass({ class_name: '', current_chapter_id: '', current_lesson_id: '', teacher_id: '', class_day: '', start_time: '', end_time: '', start_date: '', end_date: '' });
                    }}
                    className="flex-1 px-4 py-2.5 bg-white border border-slate-200 text-slate-600 font-bold text-sm rounded-xl hover:bg-slate-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || !newClass.class_name}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-[#1865F2] text-white font-black text-sm rounded-xl hover:bg-blue-600 shadow-sm shadow-[#1865F2]/20 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : (editingClassId ? 'Save Changes' : 'Create Class')}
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
 
