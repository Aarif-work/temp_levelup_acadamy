/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, UserPlus, Check, BookOpen, Clock } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { AlertConfirmModal } from '../../components/ui/AlertConfirmModal';
import api from '../../utils/api';
import { useDataStore } from '../../store/useDataStore';

export default function MakeUpClassModal({
  open,
  onClose,
  absentStudents = [], // Only provided if opening from Attendance
  beltName = 'Belt Program',
  beltId = null,
  parentClassId = null, // If null, we are in standalone mode
  availableClasses = [], // Provided in standalone mode
  campusId = null // Needed to fetch students in standalone mode
}) {
  const navigate = useNavigate();
  const [selectedClassId, setSelectedClassId] = useState(parentClassId || '');
  const [dynamicStudents, setDynamicStudents] = useState(absentStudents);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [selectedStudents, setSelectedStudents] = useState([]);
  const [availableTeachers, setAvailableTeachers] = useState([]);
  const [teacher, setTeacher] = useState('');
  const [date, setDate] = useState('');
  const [day, setDay] = useState('');
  const [time, setTime] = useState('');
  const [lessons, setLessons] = useState('');
  const [sprintCurriculum, setSprintCurriculum] = useState([]);
  const [loadingCurriculum, setLoadingCurriculum] = useState(false);
  const [selectedSprintId, setSelectedSprintId] = useState(null);
  const [selectedLessonIds, setSelectedLessonIds] = useState([]);
  const [isReplacementToggle, setIsReplacementToggle] = useState(false);
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  // Initialize selected students to all absent students when modal opens
  useEffect(() => {
    if (open) {
      setIsReplacementToggle(false);
      setTeacher('');
      setDate('');
      setDay('');
      setTime('');
      setLessons('');
      setSelectedSprintId(null);
      setSelectedLessonIds([]);
      setSprintCurriculum([]);
      if (parentClassId) {
        setSelectedClassId(parentClassId);
        setDynamicStudents(absentStudents);
        setSelectedStudents(absentStudents.map(s => s.id));
      } else {
        setSelectedClassId('');
        setDynamicStudents([]);
        setSelectedStudents([]);
      }
      
      const fetchTeachers = async () => {
        try {
          const res = await api.get('/admin-users?role=teacher');
          setAvailableTeachers(Array.isArray(res.data) ? res.data : []);
        } catch (err) {
          console.error("Failed to fetch teachers", err);
        }
      };
      fetchTeachers();
    }
  }, [open, parentClassId, absentStudents]);

  // Fetch students when a class is selected in standalone mode
  useEffect(() => {
    const fetchStudentsForClass = async () => {
      if (!parentClassId && selectedClassId && campusId) {
        setLoadingStudents(true);
        try {
          // 1. Try class-specific endpoint first (returns only the students of THIS class)
          const classStudentsRes = await api.get(`/teacher/belt-classes/${selectedClassId}/students`, { skipGlobalErrorLogging: true }).catch(() => null)
            || await api.get(`/belt-classes/${selectedClassId}/students`, { skipGlobalErrorLogging: true }).catch(() => null);

          if (Array.isArray(classStudentsRes?.data) && classStudentsRes.data.length > 0) {
            const mapped = classStudentsRes.data.map(s => ({
              id: s.student_id || s.id,
              name: `${s.first_name || ''} ${s.last_name || ''}`.trim() || s.name || 'Unknown Student',
            }));
            setDynamicStudents(mapped);
            setSelectedStudents(mapped.map(s => s.id));
            return;
          }

          // 2. Get enrollments for the selected class
          const response = await api.get('/belt-enrollments', { params: { class_id: selectedClassId } });
          const enrollData = Array.isArray(response.data) ? response.data : [];
          const filteredEnrollData = enrollData.filter(e => String(e.class_id) === String(selectedClassId));
          const enrolledIds = new Set(filteredEnrollData.map(e => e.student_id));

          // 3. Resolve student names using in-memory store if available (no campus-wide network query)
          const cachedStudents = useDataStore.getState().students || [];
          if (cachedStudents.length > 0) {
            const mapped = [];
            enrolledIds.forEach(id => {
              const s = cachedStudents.find(st => String(st.id || st.student_id) === String(id));
              mapped.push({
                id,
                name: s ? (`${s.first_name || ''} ${s.last_name || ''}`.trim() || s.name) : 'Unknown Student',
              });
            });
            if (mapped.length > 0) {
              setDynamicStudents(mapped);
              setSelectedStudents(mapped.map(s => s.id));
              return;
            }
          }

          // 4. Query only this class's students or fetch individual enrolled students (no whole-campus fetch)
          const classStudentsQuery = await api.get('/students/by-campuses', {
            params: { campus_ids: campusId, class_id: selectedClassId },
            skipGlobalErrorLogging: true
          }).catch(() => null);

          const campusData = classStudentsQuery?.data?.students || (Array.isArray(classStudentsQuery?.data) ? classStudentsQuery.data : []);
          
          let mapped = [];
          if (campusData.length > 0) {
            campusData.forEach(s => {
              const sid = s.student_id || s.id;
              if (enrolledIds.size === 0 || enrolledIds.has(sid)) {
                mapped.push({
                  id: sid,
                  name: `${s.first_name || ''} ${s.last_name || ''}`.trim() || s.name || 'Unknown Student',
                });
              }
            });
          }

          if (mapped.length === 0 && enrolledIds.size > 0) {
            const studentFetches = await Promise.allSettled(
              Array.from(enrolledIds).map(id => api.get(`/students/${id}`, { skipGlobalErrorLogging: true }))
            );
            mapped = studentFetches
              .filter(r => r.status === 'fulfilled' && r.value?.data)
              .map(r => {
                const s = r.value.data;
                return {
                  id: s.id || s.student_id,
                  name: `${s.first_name || ''} ${s.last_name || ''}`.trim() || s.name || 'Unknown Student',
                };
              });
          }
          
          setDynamicStudents(mapped);
          setSelectedStudents(mapped.map(s => s.id)); // Select all by default
        } catch (e) {
          console.error("Failed to fetch students", e);
        } finally {
          setLoadingStudents(false);
        }
      }
    };
    
    if (open && selectedClassId && !parentClassId) {
      fetchStudentsForClass();
    }
  }, [selectedClassId, campusId, parentClassId, open]);

  // Fetch curriculum (sprints + lessons) from the selected/parent class
  useEffect(() => {
    const fetchCurriculum = async () => {
      const classToFetch = parentClassId || selectedClassId;
      if (!classToFetch || !open) return;
      setLoadingCurriculum(true);
      setSelectedSprintId(null);
      setSelectedLessonIds([]);
      try {
        const res = await api.get(`/belt-classes/${classToFetch}/sprints`, { skipGlobalErrorLogging: true }).catch(() => ({ data: [] }));
        let data = Array.isArray(res.data) ? res.data : [];
        if (data.length === 0 && beltId) {
          const fallbackRes = await api.get('/belts/sprints/list', { params: { belt_id: beltId }, skipGlobalErrorLogging: true }).catch(() => ({ data: [] }));
          if (Array.isArray(fallbackRes.data) && fallbackRes.data.length > 0) {
            data = fallbackRes.data;
          }
        }
        setSprintCurriculum(data);
      } catch (e) {
        console.error('Failed to fetch curriculum', e);
      } finally {
        setLoadingCurriculum(false);
      }
    };
    fetchCurriculum();
  }, [open, parentClassId, selectedClassId, beltId]);

  // Derive the lessons label from selections
  useEffect(() => {
    if (selectedSprintId && sprintCurriculum.length > 0) {
      const sprint = sprintCurriculum.find(s => String(s.sprint_id) === String(selectedSprintId));
      if (sprint) {
        const sprintSeq = sprint.sequence || sprint.sprint_number || '';
        const sprintBase = `Sprint ${sprintSeq}: ${sprint.sprint_name || sprint.title || sprint.sprint_title || 'Unnamed Sprint'}`;
        if (selectedLessonIds.length > 0) {
          const lessonNames = selectedLessonIds.map(lid => {
            const l = (sprint.lessons || []).find(x => String(x.lesson_id) === String(lid));
            if (!l) return null;
            return `L${l.sequence || ''}: ${l.title || l.lesson_title || 'Lesson'}`;
          }).filter(Boolean);
          setLessons(lessonNames.length > 0 ? `${sprintBase} — ${lessonNames.join(', ')}` : sprintBase);
        } else {
          setLessons(sprintBase);
        }
      }
    } else if (selectedLessonIds.length > 0 && sprintCurriculum.length > 0) {
      const allSelectedLessons = [];
      sprintCurriculum.forEach(s => {
        (s.lessons || []).forEach(l => {
          if (selectedLessonIds.includes(l.lesson_id)) {
            allSelectedLessons.push(`L${l.sequence || ''}: ${l.title || l.lesson_title || 'Lesson'}`);
          }
        });
      });
      setLessons(allSelectedLessons.join(', '));
    } else {
      setLessons('');
    }
  }, [selectedSprintId, selectedLessonIds, sprintCurriculum]);

  const toggleStudent = (id) => {
    setSelectedStudents(prev => 
      prev.includes(id) ? prev.filter(sId => sId !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedClassId) {
      alert("Please select a class to make up for.");
      return;
    }
    if (!selectedSprintId && selectedLessonIds.length === 0) {
      alert("Please select at least one missed sprint or lesson.");
      return;
    }
    if (selectedStudents.length === 0) {
      alert("Please select at least one student for the make-up class.");
      return;
    }
    if (!teacher) {
      alert("Please select a teacher.");
      return;
    }
    if (!date || !time) {
      alert("Please select date and time.");
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      const selectedDay = day || new Date(date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long' });
      
      // 1. Create the Make-up Class
      const classPayload = {
        class_name: `Make-up: ${beltName} (${selectedDay}) - Missed: ${lessons}`,
        campus_id: campusId,
        belt_id: beltId,
        class_type: "makeup",
        parent_class_id: selectedClassId,
        makeup_date: date,
        class_day: selectedDay,
        start_time: time,
        end_time: time, 
        student_ids: selectedStudents,
        students_count: selectedStudents.length,
        students: selectedStudents,
        ...(isReplacementToggle ? { is_replacement: true } : {}),
        // Curriculum pinning — store the exact missed sprint + lessons
        ...(selectedSprintId ? { sprint_id: selectedSprintId } : {}),
        ...(selectedLessonIds.length > 0 ? { lesson_ids: selectedLessonIds } : {}),
      };
      const classRes = await api.post('/belt-classes', classPayload);
      const newClassId = classRes.data.class_id || classRes.data.id;

      // 2. Assign the Teacher
      await api.post('/belt-teachers', {
        class_id: newClassId,
        teacher_id: teacher,
        is_primary: true
      });

      // 3. Enroll the Students
      for (const studentId of selectedStudents) {
        await api.post('/belt-enrollments', {
          class_id: newClassId,
          student_id: studentId,
          status: 'active',
          start_date: date || new Date().toISOString().split('T')[0],
          enrollment_date: date || new Date().toISOString().split('T')[0],
        }, { skipGlobalErrorLogging: true }).catch(() => {});
      }

      setIsSubmitting(false);
      setShowSuccess(true);
    } catch (err) {
      console.error("Failed to create make up class", err);
      alert("Failed to create make up class: " + (err.response?.data?.detail || err.message));
      setIsSubmitting(false);
    }
  };

  const handleCloseSuccess = () => {
    setShowSuccess(false);
    onClose();
  };

  return (
    <>
      <Modal
        open={open && !showSuccess}
        onClose={onClose}
        title={
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4 select-none">
            <span className="text-[17px] sm:text-lg font-bold text-slate-900">Create Make-up Class</span>
            <div className="flex flex-wrap items-center gap-2 bg-[#1865F2]/8 border border-[#1865F2]/15 px-3.5 py-1.5 rounded-xl text-slate-800 shrink-0">
              <span className="text-xs font-black tracking-tight">{beltName}</span>
              <span className="w-1.5 h-1.5 rounded-full bg-[#1865F2]/20" />
              <div className="flex items-center gap-1 text-[11px] font-extrabold text-slate-700">
                <Users className="w-3.5 h-3.5 text-[#1865F2]/75 mr-0.5 shrink-0" />
                <span>{selectedStudents.length} Students Selected</span>
              </div>
            </div>
          </div>
        }
        size="2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left Column (6 Cols): Parent Class Selection, Enrolled Students, Make-up Type */}
            <div className="lg:col-span-6 space-y-5">
              {/* Parent Class Selection */}
              <div className="bg-slate-50 border border-slate-150 rounded-2xl p-4 sm:p-5 space-y-4 shadow-[inset_0_1px_2px_rgba(0,0,0,0.01)]">
                <div className="flex items-center gap-2.5 pb-3 border-b border-slate-200">
                  <div className="w-8 h-8 rounded-lg bg-orange-50 flex items-center justify-center">
                    <BookOpen className="w-4.5 h-4.5 text-orange-600" />
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-slate-800">
                      Parent Class
                    </h4>
                    <p className="text-[10px] sm:text-[11px] text-slate-400">
                      Choose the parent class (ordered Monday to Sunday)
                    </p>
                  </div>
                </div>

                {!parentClassId ? (
                  (() => {
                    const dayOrderMap = {
                      monday: 1, mon: 1,
                      tuesday: 2, tue: 2,
                      wednesday: 3, wed: 3,
                      thursday: 4, thu: 4,
                      friday: 5, fri: 5,
                      saturday: 6, sat: 6,
                      sunday: 7, sun: 7
                    };
                    const getClassDayOrder = (cls) => {
                      const text = `${cls.day || ''} ${cls.class_day || ''} ${(cls.schedule || '').split(' ')[0] || ''} ${cls.name || ''}`.toLowerCase();
                      for (const [dayKey, score] of Object.entries(dayOrderMap)) {
                        if (text.includes(dayKey)) return score;
                      }
                      return 8;
                    };
                    const sorted = [...availableClasses].sort((a, b) => {
                      const orderA = getClassDayOrder(a);
                      const orderB = getClassDayOrder(b);
                      if (orderA !== orderB) return orderA - orderB;
                      return (a.name || '').localeCompare(b.name || '');
                    });

                    return (
                      <div className="space-y-2.5">
                        <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                          Available Classes ({sorted.length})
                        </label>

                        {/* Interactive Class Tiles */}
                        <div className="grid grid-cols-1 gap-2 max-h-56 overflow-y-auto custom-scrollbar pr-1">
                          {sorted.map(cls => {
                            const isSelected = String(selectedClassId) === String(cls.id);
                            const dayName = cls.day || cls.class_day || ((cls.schedule || '').split(' ')[0]) || 'Class';
                            const scheduleText = (cls.schedule || '').replace(/^[A-Za-z]+\s*/, '').trim();

                            return (
                              <button
                                type="button"
                                key={cls.id}
                                onClick={() => setSelectedClassId(cls.id)}
                                className={`
                                  flex items-center justify-between p-3 rounded-xl border text-left transition-all duration-150 cursor-pointer
                                  ${isSelected
                                    ? 'bg-blue-50/70 border-[#1865F2] ring-2 ring-[#1865F2]/20 shadow-xs'
                                    : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/60'
                                  }
                                `}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span className={`
                                    text-[10px] font-black uppercase px-2 py-0.5 rounded-md tracking-wider shrink-0
                                    ${isSelected ? 'bg-[#1865F2] text-white' : 'bg-slate-100 text-slate-600'}
                                  `}>
                                    {dayName}
                                  </span>
                                  <div className="min-w-0">
                                    <div className={`text-xs font-bold truncate ${isSelected ? 'text-[#1865F2]' : 'text-slate-800'}`}>
                                      {cls.name}
                                    </div>
                                    {scheduleText && (
                                      <div className="text-[10px] text-slate-400 font-medium truncate">
                                        {scheduleText}
                                      </div>
                                    )}
                                  </div>
                                </div>
                                <div className={`w-5 h-5 rounded-full flex items-center justify-center border transition-all shrink-0 ml-2 ${
                                  isSelected ? 'bg-[#1865F2] border-[#1865F2] text-white' : 'border-slate-300 bg-white'
                                }`}>
                                  {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                                </div>
                              </button>
                            );
                          })}
                        </div>

                        {/* Fallback Select Dropdown for quick alternative */}
                        {sorted.length > 5 && (
                          <div className="pt-2 border-t border-slate-200/60">
                            <Select
                              placeholder="Or choose from full dropdown..."
                              value={selectedClassId}
                              onChange={(e) => setSelectedClassId(e.target.value)}
                              options={[
                                { value: '', label: 'Select parent class...' },
                                ...sorted.map(c => {
                                  const dayName = c.day || c.class_day || ((c.schedule || '').split(' ')[0]);
                                  const label = dayName && !c.name.toLowerCase().includes(dayName.toLowerCase())
                                    ? `${c.name} (${dayName})`
                                    : c.name;
                                  return { value: c.id, label };
                                })
                              ]}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })()
                ) : (
                  <div className="p-3.5 bg-white border border-slate-200 rounded-xl space-y-1.5">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Parent Class</span>
                    <div className="text-xs font-bold text-slate-800">{beltName}</div>
                    <p className="text-[11px] text-slate-500">
                      {absentStudents.length > 0 ? `${absentStudents.length} absent students detected` : 'Students to select below'}
                    </p>
                  </div>
                )}
              </div>

              {/* Enrolled Students (Bellow Class Selection) */}
              <div className="bg-slate-50 border border-slate-150 rounded-2xl p-4 sm:p-5 space-y-4 shadow-[inset_0_1px_2px_rgba(0,0,0,0.01)]">
                <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center">
                      <Users className="w-4.5 h-4.5 text-indigo-600" />
                    </div>
                    <div>
                      <h4 className="text-xs sm:text-sm font-bold text-slate-800">
                        {parentClassId ? 'Absent Students' : 'Enrolled Students'}
                      </h4>
                      <p className="text-[10px] sm:text-[11px] text-slate-400">
                        Select students who will attend this make-up recovery session
                      </p>
                    </div>
                  </div>

                  {dynamicStudents.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedStudents.length === dynamicStudents.length) {
                          setSelectedStudents([]);
                        } else {
                          setSelectedStudents(dynamicStudents.map(s => s.id));
                        }
                      }}
                      className="text-xs font-bold text-[#1865F2] hover:underline px-2.5 py-1 bg-blue-50 rounded-lg cursor-pointer"
                    >
                      {selectedStudents.length === dynamicStudents.length ? 'Deselect All' : 'Select All'}
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                  <span>Selected Students</span>
                  <span className="text-[#1865F2] font-bold bg-blue-50 px-2 py-0.5 rounded-full border border-blue-100">
                    {selectedStudents.length} / {dynamicStudents.length}
                  </span>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-3 max-h-[240px] overflow-y-auto space-y-2">
                  {!selectedClassId && !parentClassId ? (
                    <p className="text-xs text-slate-500 text-center py-6">Select a parent class above.</p>
                  ) : loadingStudents ? (
                    <div className="flex justify-center py-6"><div className="w-5 h-5 border-2 border-[#1865F2]/20 border-t-[#1865F2] rounded-full animate-spin"></div></div>
                  ) : dynamicStudents.length === 0 ? (
                    <p className="text-xs text-slate-500 text-center py-6">No students found for this class.</p>
                  ) : (
                    dynamicStudents.map((student) => {
                      const isSelected = selectedStudents.includes(student.id);
                      return (
                        <label
                          key={student.id}
                          className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                            isSelected
                              ? 'bg-blue-50/50 border-[#1865F2]/40 shadow-xs'
                              : 'bg-white border-slate-150 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <input 
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleStudent(student.id)}
                              className="w-4 h-4 text-[#1865F2] border-slate-300 rounded focus:ring-[#1865F2]"
                            />
                            <div className="w-7 h-7 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-xs text-slate-600">
                              {student.name.charAt(0).toUpperCase()}
                            </div>
                            <span className="text-xs sm:text-sm font-bold text-slate-800">{student.name}</span>
                          </div>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${isSelected ? 'bg-blue-100 text-[#1865F2]' : 'text-slate-400'}`}>
                            {isSelected ? 'Attending' : 'Excluded'}
                          </span>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Make-up Type toggle */}
              <div className="p-4 bg-white border border-slate-200 rounded-2xl flex flex-col gap-2.5 shadow-xs">
                <div className="flex flex-col">
                  <span className="text-xs sm:text-sm font-bold text-slate-800">Make-up Type</span>
                  <span className="text-[10px] sm:text-[11px] font-medium text-slate-500">
                    Is this replacing this week's class, or making up for a past week?
                  </span>
                </div>
                <div className="flex bg-slate-100 p-1 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setIsReplacementToggle(false)}
                    className={`flex-1 py-1.5 text-[11px] font-bold rounded-md transition-all ${!isReplacementToggle ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                  >
                    Past Week
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsReplacementToggle(true)}
                    className={`flex-1 py-1.5 text-[11px] font-bold rounded-md transition-all ${isReplacementToggle ? 'bg-[#1865F2] text-white shadow-sm' : 'text-slate-700 hover:text-slate-900'}`}
                  >
                    Current Week (Replace)
                  </button>
                </div>
                {isReplacementToggle && (
                  <div className="text-[10px] sm:text-[11px] font-bold text-[#1865F2] bg-blue-50 px-3 py-1.5 rounded-xl border border-blue-100">
                    The original class for this week will be completely hidden from the schedule.
                  </div>
                )}
              </div>
            </div>

            {/* Right Column (6 Cols): Missed Curriculum, Schedule & Teacher, Summary Review */}
            <div className="lg:col-span-6 space-y-5">
              {/* Lessons / Sprints Missed * (Right Side) */}
              <div className="bg-slate-50 border border-slate-150 rounded-2xl p-4 sm:p-5 space-y-4 shadow-[inset_0_1px_2px_rgba(0,0,0,0.01)]">
                <div className="flex items-center gap-2.5 pb-3 border-b border-slate-200">
                  <div className="w-8 h-8 rounded-lg bg-orange-50 flex items-center justify-center">
                    <BookOpen className="w-4.5 h-4.5 text-orange-600" />
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-slate-800">
                      Lessons / Sprints Missed <span className="text-red-500">*</span>
                    </h4>
                    <p className="text-[10px] sm:text-[11px] text-slate-400">
                      Select missed sprints and lessons
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  {!selectedClassId && !parentClassId ? (
                    <div className="bg-white border border-dashed border-slate-200 rounded-xl py-6 px-4 text-center">
                      <p className="text-xs text-slate-400 font-medium">
                        Please select a parent class on the left to view missed sprints and lessons.
                      </p>
                    </div>
                  ) : loadingCurriculum ? (
                    <div className="flex justify-center py-8 bg-white rounded-xl border border-slate-200">
                      <div className="w-6 h-6 border-2 border-[#1865F2]/20 border-t-[#1865F2] rounded-full animate-spin" />
                    </div>
                  ) : sprintCurriculum.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-6 bg-white rounded-xl border border-slate-200">
                      No curriculum found for this class.
                    </p>
                  ) : (
                    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden max-h-[220px] overflow-y-auto p-2.5 space-y-2">
                      {sprintCurriculum.map((sprint, i) => {
                        const sprintSeq = sprint.sequence || sprint.sprint_number || i + 1;
                        const sprintBase = `Sprint ${sprintSeq}: ${sprint.sprint_name || sprint.title || sprint.sprint_title || 'Unnamed Sprint'}`;
                        const hasLessons = sprint.lessons && sprint.lessons.length > 0;
                        const isSprintSelected = hasLessons
                          ? sprint.lessons.length > 0 && sprint.lessons.every(l => selectedLessonIds.includes(l.lesson_id))
                          : String(selectedSprintId) === String(sprint.sprint_id);

                        return (
                          <div key={sprint.sprint_id || sprintBase} className="mb-2">
                            <div
                              onClick={() => {
                                if (hasLessons) {
                                  const allSelected = sprint.lessons.every(l => selectedLessonIds.includes(l.lesson_id));
                                  if (allSelected) {
                                    setSelectedLessonIds(prev => prev.filter(id => !sprint.lessons.some(l => l.lesson_id === id)));
                                    if (String(selectedSprintId) === String(sprint.sprint_id)) {
                                      setSelectedSprintId(null);
                                    }
                                  } else {
                                    setSelectedSprintId(sprint.sprint_id);
                                    const sprintLessonIds = sprint.lessons.map(l => l.lesson_id);
                                    setSelectedLessonIds(prev => Array.from(new Set([...prev, ...sprintLessonIds])));
                                  }
                                } else {
                                  if (String(selectedSprintId) === String(sprint.sprint_id)) {
                                    setSelectedSprintId(null);
                                  } else {
                                    setSelectedSprintId(sprint.sprint_id);
                                  }
                                }
                              }}
                              className={`px-3 py-2.5 rounded-lg flex items-center justify-between border bg-white border-slate-200 hover:border-[#1865F2] hover:bg-blue-50/30 cursor-pointer transition-colors`}
                            >
                              <div className="flex items-center gap-3">
                                <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                                  isSprintSelected ? 'bg-[#1865F2] border-[#1865F2]' : 'bg-white border-slate-300'
                                }`}>
                                  {isSprintSelected && <Check className="w-3 h-3 text-white stroke-[3px]" />}
                                </div>
                                <div className="flex flex-col">
                                  <span className={`text-xs font-bold ${isSprintSelected ? 'text-slate-900' : 'text-slate-700'}`}>
                                    {sprintBase}
                                  </span>
                                  {sprint.description && (
                                    <span className="text-[10px] text-slate-500 font-medium truncate max-w-[200px]">
                                      {sprint.description}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Render individual lessons tree */}
                            {hasLessons && (
                              <div className="ml-5 mt-1.5 pl-4 border-l-2 border-slate-200 flex flex-col gap-1 pb-1 relative">
                                {sprint.lessons.map((lesson, idx) => {
                                  const isLessonSelected = selectedLessonIds.includes(lesson.lesson_id);
                                  const lessonLabel = `Lesson ${lesson.sequence || idx + 1}: ${lesson.title || lesson.lesson_title || 'Unnamed Lesson'}`;
                                  return (
                                    <div
                                      key={lesson.lesson_id}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedSprintId(sprint.sprint_id);
                                        setSelectedLessonIds(prev =>
                                          prev.includes(lesson.lesson_id)
                                            ? prev.filter(id => id !== lesson.lesson_id)
                                            : [...prev, lesson.lesson_id]
                                        );
                                      }}
                                      className={`px-3 py-2 rounded-lg flex items-center gap-3 border relative ${
                                        isLessonSelected ? 'bg-blue-50/50 border-blue-200 cursor-pointer' : 'bg-white border-slate-200 hover:bg-slate-50 cursor-pointer'
                                      } transition-colors`}
                                    >
                                      <div className="absolute -left-[18px] top-1/2 w-[18px] border-t-2 border-slate-200 pointer-events-none" />
                                      {idx === sprint.lessons.length - 1 && (
                                        <div className="absolute -left-[20px] top-1/2 bottom-0 w-[4px] bg-white pointer-events-none" />
                                      )}
                                      <div className={`w-3.5 h-3.5 rounded flex items-center justify-center shrink-0 transition-colors z-10 ${
                                        isLessonSelected ? 'bg-[#1865F2] text-white' : 'border border-slate-300 bg-white'
                                      }`}>
                                        {isLessonSelected && <Check className="w-2.5 h-2.5 stroke-[3px]" />}
                                      </div>
                                      <span className={`text-xs font-semibold ${isLessonSelected ? 'text-[#1865F2]' : 'text-slate-600'}`}>
                                        {lessonLabel}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {lessons && (
                    <p className="text-[11px] text-[#1865F2] mt-1.5 font-bold flex items-center gap-1.5 bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-100">
                      <span>✓ Selected:</span> <span className="font-semibold text-slate-700 truncate">{lessons}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* Schedule & Teacher */}
              <div className="bg-slate-50 border border-slate-150 rounded-2xl p-4 sm:p-5 space-y-4 shadow-[inset_0_1px_2px_rgba(0,0,0,0.01)]">
                <div className="flex items-center gap-2.5 pb-3 border-b border-slate-200">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
                    <Clock className="w-4.5 h-4.5 text-[#1865F2]" />
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-slate-800">
                      Schedule Details & Teacher
                    </h4>
                    <p className="text-[10px] sm:text-[11px] text-slate-400">
                      Assign the teacher, date, and recovery class time
                    </p>
                  </div>
                </div>

                <div>
                  <Select
                    label="Teacher"
                    value={teacher}
                    onChange={(e) => {
                      if (e.target.value === 'CREATE_TEACHER') {
                        navigate('/teachers?action=create');
                        return;
                      }
                      setTeacher(e.target.value);
                    }}
                    options={[
                      { value: '', label: 'Select a teacher...' },
                      ...availableTeachers.map(t => ({ value: t.admin_id || t.id, label: t.admin_name || t.name || 'Unknown' })),
                      ...(availableTeachers.length === 0 ? [{ value: 'CREATE_TEACHER', label: '+ Create a new teacher...' }] : [])
                    ]}
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <Input
                    type="date"
                    label="Date"
                    value={date}
                    onChange={(e) => {
                      setDate(e.target.value);
                      if (e.target.value) {
                        const computedDay = new Date(e.target.value + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long' });
                        setDay(computedDay);
                      }
                    }}
                    required
                  />
                  <Select
                    label="Day"
                    value={day}
                    onChange={(e) => setDay(e.target.value)}
                    options={[
                      { value: '', label: 'Select...' },
                      { value: 'Monday', label: 'Monday' },
                      { value: 'Tuesday', label: 'Tuesday' },
                      { value: 'Wednesday', label: 'Wednesday' },
                      { value: 'Thursday', label: 'Thursday' },
                      { value: 'Friday', label: 'Friday' },
                      { value: 'Saturday', label: 'Saturday' },
                      { value: 'Sunday', label: 'Sunday' }
                    ]}
                    required
                  />
                  <Input
                    type="time"
                    label="Time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* Summary Review Card */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5 shadow-xs">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                  Summary Review
                </span>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-slate-400 text-[11px] block">Program:</span>
                    <span className="font-bold text-slate-800">{beltName}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[11px] block">Students:</span>
                    <span className="font-bold text-slate-800">{selectedStudents.length} student(s)</span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[11px] block">Date & Day:</span>
                    <span className="font-bold text-slate-800">{date ? `${date} (${day || ''})` : 'Not set'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[11px] block">Time:</span>
                    <span className="font-bold text-slate-800">{time || 'Not set'}</span>
                  </div>
                  <div className="col-span-2 pt-1 border-t border-slate-100">
                    <span className="text-slate-400 text-[11px] block">Curriculum Missed:</span>
                    <span className="font-bold text-[#1865F2] truncate block">{lessons || 'None selected'}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Modal Footer - Clean Single Step */}
          <div className="sticky bottom-0 -mx-5 sm:-mx-7 px-5 sm:px-7 py-4 bg-white/95 backdrop-blur-md border-t border-slate-200/80 z-20 flex items-center justify-between rounded-b-[24px]">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-all cursor-pointer whitespace-nowrap active:scale-95"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting || selectedStudents.length === 0 || !teacher || !date || !time || (!selectedSprintId && selectedLessonIds.length === 0) || !selectedClassId}
              className="flex items-center gap-2 px-7 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-[#1865F2] to-[#1251c4] hover:from-[#1557d0] hover:to-[#0f44a8] shadow-md shadow-blue-500/25 hover:shadow-lg hover:shadow-blue-500/35 transition-all cursor-pointer whitespace-nowrap active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin shrink-0" />
                  <span>Creating...</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4 shrink-0" />
                  <span>Create Make-up Class</span>
                </>
              )}
            </button>
          </div>
        </form>
      </Modal>
      
      <AlertConfirmModal
        open={showSuccess}
        title="Make-up Class Created!"
        message={`Successfully scheduled a recovery class for ${selectedStudents.length} students on ${date}.`}
        type="success"
        confirmText="Done"
        onConfirm={handleCloseSuccess}
        onCancel={handleCloseSuccess}
      />
    </>
  );
}
