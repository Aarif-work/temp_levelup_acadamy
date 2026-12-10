/* eslint-disable */
/* eslint-disable react-hooks/set-state-in-effect */
import React, { useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { Users, Search, Plus, Check, Calendar, UserCog, Trash2 } from 'lucide-react';
import StudentAddModal from '../../../pages/students/components/StudentAddModal';
import { AlertConfirmModal } from '../../../components/ui/AlertConfirmModal';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import api from '../../../utils/api';
import { useDataStore } from '../../../store/useDataStore';
import { useAuthStore } from '../../../store/useAuthStore';

export default function BeltStudents() {
  const { beltId, campusId, classId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const searchParams = new URLSearchParams(location.search);
  const isMakeup = searchParams.get('is_makeup') === 'true' || Boolean(location.state?.isMakeup);
  const makeupId = searchParams.get('makeup_id') || location.state?.makeupId;
  const storedMakeup = React.useMemo(() => {
    try {
      const raw = sessionStorage.getItem(`activeMakeup_${classId}`) || (makeupId ? sessionStorage.getItem(`activeMakeup_${makeupId}`) : null);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, [classId, makeupId]);

  const [enrolledStudents, setEnrolledStudents] = useState([]);
  const [availableStudents, setAvailableStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAssigning, setIsAssigning] = useState(false);
  const [beltStartDate, setBeltStartDate] = useState('');
  const [beltEndDate, setBeltEndDate] = useState('');
  const [showDatesModal, setShowDatesModal] = useState(false);
  const [classStartDate, setClassStartDate] = useState('');
  const [classEndDate, setClassEndDate] = useState('');
  const [searchGlobal, setSearchGlobal] = useState('');
  const [searchEnrolled, setSearchEnrolled] = useState('');
  const [searchAvailable, setSearchAvailable] = useState('');

  const { user } = useAuthStore();
  const { beltClasses, fetchBeltClasses } = useDataStore();
  const isTeacher = user?.role === 'teacher';

  React.useEffect(() => {
    if (!beltClasses?.length && fetchBeltClasses) {
      fetchBeltClasses(campusId);
    }
  }, [campusId, beltClasses?.length, fetchBeltClasses]);

  // Set default dates from the class if available
  React.useEffect(() => {
    const cls = beltClasses?.find(c => String(c.id) === String(classId));
    let startStr = '';

    if (cls) {
      if (cls.start_date) {
        startStr = new Date(cls.start_date).toISOString().split('T')[0];
        setClassStartDate(startStr);
        if (!beltStartDate) setBeltStartDate(startStr);
      } else {
        setClassStartDate('');
      }

      if (cls.end_date) {
        const endStr = new Date(cls.end_date).toISOString().split('T')[0];
        setClassEndDate(endStr);
        if (!beltEndDate) setBeltEndDate(endStr);
      } else {
        setClassEndDate('');
      }
    } else {
      setClassStartDate('');
      setClassEndDate('');
    }

    if (!beltStartDate && !startStr) {
      const nowStr = new Date().toISOString().split('T')[0];
      setBeltStartDate(nowStr);
    }
  }, [classId, beltClasses]);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      // ── Dedicated Make-up Students Endpoint Flow ───────────────────────────
      if (isMakeup || storedMakeup) {
        const resolvedMakeupId = makeupId || storedMakeup?.makeupId;
        const parents = useDataStore.getState().parents || [];
        let makeupRoster = [];

        // 1. Try dedicated GET /makeup/{makeup_id}/students endpoint for all associated makeup IDs
        const allMakeupIds = Array.from(new Set([
          resolvedMakeupId,
          ...(Array.isArray(storedMakeup?.makeupIds) ? storedMakeup.makeupIds : []),
          ...(Array.isArray(storedMakeup?.makeup_ids) ? storedMakeup.makeup_ids : [])
        ].filter(Boolean)));

        if (allMakeupIds.length > 0) {
          const results = await Promise.all(
            allMakeupIds.map(mId =>
              api.get(`/makeup/${mId}/students`, { skipGlobalErrorLogging: true }).catch(() => null)
            )
          );

          const seenStudentIds = new Set();
          results.forEach(res => {
            if (Array.isArray(res?.data)) {
              res.data.forEach(s => {
                const sId = String(s.student_id || s.id || '').trim();
                if (sId && !seenStudentIds.has(sId)) {
                  seenStudentIds.add(sId);
                  const parent = parents.find(p => String(p.id) === String(s.parent_id) || p.email === s.parent_email);
                  const upToDateEmail = s.parent_email || (parent ? (parent.email || parent.parentEmail2) : 'No email') || 'No email';
                  makeupRoster.push({
                    id: sId,
                    name: `${s.first_name || ''} ${s.last_name || ''}`.trim() || s.name || 'Unknown Student',
                    guardianEmail: upToDateEmail,
                    parentId: s.parent_id,
                    enrollmentId: null,
                    joinDate: s.created_at ? new Date(s.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' }) : 'N/A',
                    age: s.age
                  });
                }
              });
            }
          });
        }

        // 2. Also incorporate stored makeup students / student_ids if any were missing from API
        if (storedMakeup?.student_ids || storedMakeup?.students || storedMakeup?.studentIds) {
          const rawIds = Array.isArray(storedMakeup.student_ids) && storedMakeup.student_ids.length > 0
            ? storedMakeup.student_ids
            : (Array.isArray(storedMakeup.studentIds) && storedMakeup.studentIds.length > 0
              ? storedMakeup.studentIds
              : (storedMakeup.students || []).map(st => st.id || st.student_id));

          const targetIds = Array.from(new Set((rawIds || []).map(String).filter(Boolean)));
          const cachedStudents = useDataStore.getState().students || [];
          const existingRosterIds = new Set(makeupRoster.map(s => String(s.id)));

          targetIds.forEach(id => {
            if (!existingRosterIds.has(String(id))) {
              const found = cachedStudents.find(st => String(st.id || st.student_id) === String(id)) || (storedMakeup.students || []).find(st => String(st.id || st.student_id) === String(id));
              const parent = parents.find(p => String(p.id) === String(found?.parent_id) || p.email === found?.parent_email);
              const upToDateEmail = found?.parent_email || (parent ? (parent.email || parent.parentEmail2) : 'No email') || 'No email';
              makeupRoster.push({
                id,
                name: found?.name || `${found?.first_name || ''} ${found?.last_name || ''}`.trim() || 'Student',
                guardianEmail: upToDateEmail,
                parentId: found?.parent_id,
                enrollmentId: null,
                joinDate: 'N/A',
                age: found?.age
              });
              existingRosterIds.add(String(id));
            }
          });
        }

        if (makeupRoster.length > 0) {
          setEnrolledStudents(makeupRoster);
          setAvailableStudents([]);
          setLoading(false);
          return;
        }
      }

      if (isTeacher && classId) {
        const studentRes = await api.get(`/teacher/belt-classes/${classId}/students`, { skipGlobalErrorLogging: true }).catch(() => ({ data: [] }));
        const studentData = Array.isArray(studentRes.data) ? studentRes.data : [];
        const parents = useDataStore.getState().parents || [];
        const mapped = studentData.map(s => {
          const parent = parents.find(p => String(p.id) === String(s.parent_id) || p.email === s.parent_email);
          const upToDateEmail = s.parent_email || (parent ? (parent.email || parent.parentEmail2 || parent.parentWorkEmail || parent.parentWorkEmail2) : 'No email') || 'No email';

          return {
            id: s.student_id,
            name: `${s.first_name || ''} ${s.last_name || ''}`.trim() || 'Unknown Student',
            guardianEmail: upToDateEmail,
            parentId: s.parent_id,
            enrollmentId: null,
            joinDate: s.created_at ? new Date(s.created_at).toLocaleDateString() : 'N/A',
            age: s.age
          };
        });
        setEnrolledStudents(mapped);
        setAvailableStudents([]);
        return;
      }

      // 1. Get currently enrolled students (just returns UUIDs)
      const enrollRes = await api.get('/belt-enrollments', { params: { class_id: classId, belt_id: beltId } });
      const enrollData = Array.isArray(enrollRes.data) ? enrollRes.data : [];
      // Manually filter by classId on the frontend to ensure we only show students for THIS class, 
      // in case the backend returns all enrollments or ignores the query parameter.
      const filteredEnrollData = classId
        ? enrollData.filter(e => String(e.class_id) === String(classId) && (!e.status || String(e.status).toLowerCase() === 'active'))
        : enrollData.filter(e => !e.status || String(e.status).toLowerCase() === 'active');
      const enrolledIds = new Set(filteredEnrollData.map(e => e.student_id));
      const enrollmentMap = {};
      filteredEnrollData.forEach(e => {
        enrollmentMap[e.student_id] = {
          enrollmentId: e.enrollment_id || e.id,
          startDate: e.start_date,
          endDate: e.end_date
        };
      });

      const campusRes = await api.get('/students/by-campuses', {
        params: {
          campus_ids: campusId || '9d52c632-c4f7-4205-9d3f-e02c0a70d810',
          limit: 1000
        }
      }).catch(() => ({ data: { students: [] } }));
      const campusData = campusRes.data?.students || (Array.isArray(campusRes.data) ? campusRes.data : []);

      const enrolled = [];
      const available = [];
      const processedStudentIds = new Set();

      const parents = useDataStore.getState().parents || [];
      const cachedStudents = useDataStore.getState().students || [];

      const formatDate = (dateStr) => {
        if (!dateStr) return null;
        return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' });
      };

      campusData.forEach(s => {
        const sId = s.student_id || s.id;
        processedStudentIds.add(String(sId));

        // Find the most up to date parent from the data store if possible
        const parent = parents.find(p => String(p.id) === String(s.parent_id) || p.email === s.parent_email);
        const upToDateEmail = s.parent_email || (parent ? (parent.email || parent.parentEmail2 || parent.parentWorkEmail || parent.parentWorkEmail2) : 'No email') || 'No email';

        const enrollmentInfo = enrollmentMap[sId] || {};

        const mapped = {
          id: sId,
          name: `${s.first_name || ''} ${s.last_name || ''}`.trim() || s.name || 'Unknown Student',
          guardianEmail: upToDateEmail,
          parentId: s.parent_id,
          enrollmentId: enrollmentInfo.enrollmentId || null,
          rawStartDate: enrollmentInfo.startDate || null,
          startDate: formatDate(enrollmentInfo.startDate),
          endDate: formatDate(enrollmentInfo.endDate),
          joinDate: s.created_at ? formatDate(s.created_at) : 'N/A',
          age: s.age
        };

        if (enrolledIds.has(sId)) {
          enrolled.push(mapped);
        } else {
          available.push(mapped);
        }
      });

      // Fallback: If any student in enrolledIds was not found in campusData, resolve them from store or placeholder
      const missingEnrolledIds = Array.from(enrolledIds).filter(id => !processedStudentIds.has(String(id)));
      if (missingEnrolledIds.length > 0) {
        for (const mId of missingEnrolledIds) {
          const found = cachedStudents.find(c => String(c.student_id || c.id) === String(mId));
          const parent = parents.find(p => String(p.id) === String(found?.parent_id) || p.email === found?.parent_email);
          const upToDateEmail = found?.parent_email || (parent ? (parent.email || parent.parentEmail2 || parent.parentWorkEmail || parent.parentWorkEmail2) : 'No email') || 'No email';
          const enrollmentInfo = enrollmentMap[mId] || {};

          enrolled.push({
            id: mId,
            name: found ? `${found.first_name || ''} ${found.last_name || ''}`.trim() || found.name || 'Enrolled Student' : 'Enrolled Student',
            guardianEmail: upToDateEmail,
            parentId: found?.parent_id || null,
            enrollmentId: enrollmentInfo.enrollmentId || null,
            rawStartDate: enrollmentInfo.startDate || null,
            startDate: formatDate(enrollmentInfo.startDate),
            endDate: formatDate(enrollmentInfo.endDate),
            joinDate: found?.created_at ? formatDate(found.created_at) : 'N/A',
            age: found?.age
          });
        }
      }

      setEnrolledStudents(enrolled);
      setAvailableStudents(available);
    } catch (err) {
      console.error("Failed to fetch students:", err);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchStudents();
  }, [classId, beltId, campusId, isMakeup, makeupId, storedMakeup]);

  const [isAdding, setIsAdding] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [assignSelected, setAssignSelected] = useState([]);
  const [isRemoving, setIsRemoving] = useState(false);

  const [removeConfirmOpen, setRemoveConfirmOpen] = useState(false);
  const [studentToRemove, setStudentToRemove] = useState(null);

  const confirmRemove = (student) => {
    if (!student.enrollmentId && !isMakeup && !storedMakeup) {
      alert("Cannot remove: missing enrollment ID.");
      return;
    }
    setStudentToRemove(student);
    setRemoveConfirmOpen(true);
  };

  const handleRemove = async () => {
    if (!studentToRemove) return;

    setIsRemoving(true);
    try {
      if (isMakeup || storedMakeup) {
        const targetMakeupId = makeupId || storedMakeup?.makeupId || classId;
        await api.delete(`/makeup/${targetMakeupId}/students/${studentToRemove.id}`).catch(async (mkErr) => {
          if (studentToRemove.enrollmentId) {
            return api.delete(`/belt-enrollments/${studentToRemove.enrollmentId}`);
          }
          throw mkErr;
        });
      } else {
        await api.delete(`/belt-enrollments/${studentToRemove.enrollmentId}`);
      }
      await fetchStudents();
      setRemoveConfirmOpen(false);
      setStudentToRemove(null);
    } catch (err) {
      console.error("Failed to remove student:", err);
      alert("Failed to remove student. Please try again.");
    } finally {
      setIsRemoving(false);
    }
  };

  const [editEnrollmentModalOpen, setEditEnrollmentModalOpen] = useState(false);
  const [enrollmentToEdit, setEnrollmentToEdit] = useState(null);
  const [editEnrollmentStartDate, setEditEnrollmentStartDate] = useState('');
  const [isUpdatingEnrollment, setIsUpdatingEnrollment] = useState(false);

  const openEditEnrollment = (student) => {
    if (!student.enrollmentId) {
      alert("Cannot edit: missing enrollment ID.");
      return;
    }
    setEnrollmentToEdit(student);
    let formattedDate = '';
    const dateSource = student.rawStartDate || student.startDate;
    if (dateSource) {
      if (typeof dateSource === 'string' && /^\d{4}-\d{2}-\d{2}/.test(dateSource)) {
        formattedDate = dateSource.split('T')[0];
      } else {
        const d = new Date(dateSource);
        if (!isNaN(d.getTime())) {
          formattedDate = d.toISOString().split('T')[0];
        }
      }
    }
    setEditEnrollmentStartDate(formattedDate);
    setEditEnrollmentModalOpen(true);
  };

  const handleUpdateEnrollment = async () => {
    if (!enrollmentToEdit) return;
    setIsUpdatingEnrollment(true);
    try {
      await api.put(`/belt-enrollments/${enrollmentToEdit.enrollmentId}`, {
        start_date: editEnrollmentStartDate || null
      });
      setEditEnrollmentModalOpen(false);
      setEnrollmentToEdit(null);
      await fetchStudents();
    } catch (err) {
      console.error("Failed to update enrollment:", err);
      alert("Failed to update enrollment date. Please try again. (Make sure backend API is updated!)");
    } finally {
      setIsUpdatingEnrollment(false);
    }
  };

  const filteredEnrolled = enrolledStudents.filter(s => {
    const sName = (s.name || '').toLowerCase();
    const sEmail = (s.guardianEmail || '').toLowerCase();
    const enrolledMatch = sName.includes((searchEnrolled || '').toLowerCase()) || sEmail.includes((searchEnrolled || '').toLowerCase());
    const globalMatch = !searchGlobal || sName.includes(searchGlobal.toLowerCase()) || sEmail.includes(searchGlobal.toLowerCase());
    return enrolledMatch && globalMatch;
  });

  const filteredAvailable = availableStudents.filter(s => {
    const sName = (s.name || '').toLowerCase();
    const sEmail = (s.guardianEmail || '').toLowerCase();
    const availableMatch = sName.includes((searchAvailable || '').toLowerCase()) || sEmail.includes((searchAvailable || '').toLowerCase());
    const globalMatch = !searchGlobal || sName.includes(searchGlobal.toLowerCase()) || sEmail.includes(searchGlobal.toLowerCase());
    return availableMatch && globalMatch;
  });

  return (
    <div className="space-y-6 pb-4">
      <AlertConfirmModal
        open={removeConfirmOpen}
        title="Remove Student"
        message={`Are you sure you want to remove ${studentToRemove?.name} from this class?`}
        type="confirm"
        isDanger={true}
        confirmText="Remove"
        isLoading={isRemoving}
        onConfirm={handleRemove}
        onCancel={() => { setRemoveConfirmOpen(false); setStudentToRemove(null); }}
      />

      <Modal
        open={editEnrollmentModalOpen}
        onClose={() => setEditEnrollmentModalOpen(false)}
        title="Edit Enrollment Date"
        subtitle={`Update the start date for ${enrollmentToEdit?.name}.`}
        icon={Calendar}
        size="md"
      >
        <div className="space-y-6 pt-2">
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 tracking-tight uppercase">Enrolling Date</label>
              <input
                type="date"
                min={classStartDate || undefined}
                max={classEndDate || undefined}
                value={editEnrollmentStartDate}
                onChange={(e) => setEditEnrollmentStartDate(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200/90 rounded-2xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500/40 transition-all cursor-pointer"
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <Button
              variant="ghost"
              onClick={() => setEditEnrollmentModalOpen(false)}
              className="px-6 rounded-2xl border border-slate-200/95"
              disabled={isUpdatingEnrollment}
            >
              Cancel
            </Button>
            <Button
              variant="accent"
              onClick={handleUpdateEnrollment}
              className="px-6 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white"
              disabled={isUpdatingEnrollment || !editEnrollmentStartDate}
            >
              {isUpdatingEnrollment ? 'Saving...' : 'Save Date'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Dates Modal */}
      <Modal
        open={showDatesModal}
        onClose={() => setShowDatesModal(false)}
        title="Enrollment Dates"
        subtitle="Set start and end dates for the selected students."
        icon={Calendar}
        size="md"
      >
        <div className="space-y-6 pt-2">
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 tracking-tight uppercase">Enrolling Date</label>
              <input
                type="date"
                min={classStartDate || undefined}
                max={classEndDate || undefined}
                value={beltStartDate}
                onChange={(e) => setBeltStartDate(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200/90 rounded-2xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500/40 transition-all cursor-pointer"
              />
            </div>
          </div>

          {(classStartDate || classEndDate) && (
            <div className="flex items-start gap-3 bg-amber-50/75 border border-amber-100/90 p-4 rounded-2xl mt-4">
              <svg className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>
              <p className="text-xs text-amber-800 leading-relaxed font-semibold">
                {classStartDate && classEndDate
                  ? `Dates must be within the class schedule (${new Date(classStartDate).toLocaleDateString()} to ${new Date(classEndDate).toLocaleDateString()}).`
                  : classStartDate
                    ? `Enrolling date must be on or after ${new Date(classStartDate).toLocaleDateString()}.`
                    : `Enrolling date must be on or before ${new Date(classEndDate).toLocaleDateString()}.`
                }
              </p>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <Button
              variant="ghost"
              onClick={() => setShowDatesModal(false)}
              className="px-6 rounded-2xl border border-slate-200/95"
              disabled={isAssigning}
            >
              Cancel
            </Button>
            <Button
              variant="accent"
              onClick={async () => {
                setIsAssigning(true);
                try {
                  if (isMakeup || storedMakeup) {
                    const targetMakeupId = makeupId || storedMakeup?.makeupId || classId;
                    // Dedicated POST /makeup/{makeup_id}/students endpoint
                    await api.post(`/makeup/${targetMakeupId}/students`, {
                      student_ids: assignSelected,
                      student_id: assignSelected[0]
                    }).catch(async () => {
                      // fallback to belt-enrollments if needed
                      for (const studentId of assignSelected) {
                        await api.post('/belt-enrollments', {
                          student_id: studentId,
                          class_id: classId,
                          status: 'active',
                          start_date: beltStartDate || null,
                          end_date: beltEndDate || null,
                          enrollment_date: new Date().toISOString().split('T')[0]
                        });
                      }
                    });
                  } else {
                    for (const studentId of assignSelected) {
                      await api.post('/belt-enrollments', {
                        student_id: studentId,
                        class_id: classId,
                        status: 'active',
                        start_date: beltStartDate || null,
                        end_date: beltEndDate || null,
                        enrollment_date: new Date().toISOString().split('T')[0]
                      });
                    }
                  }
                  setAssignSelected([]);
                  setShowDatesModal(false);
                  await fetchStudents();
                } catch (err) {
                  console.error("Failed to enroll students:", err);
                  alert("Error enrolling students. Check console.");
                } finally {
                  setIsAssigning(false);
                }
              }}
              className="px-6 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white"
              disabled={isAssigning || !beltStartDate}
            >
              {isAssigning ? 'Saving...' : 'Confirm Enrollment'}
            </Button>
          </div>
        </div>
      </Modal>

      <StudentAddModal
        showModal={isAdding}
        setShowModal={(val) => {
          setIsAdding(val);
          if (!val) {
            setEditingStudent(null);
            fetchStudents(); // Refresh list to get the new student
          }
        }}
        campusId={campusId}
        editingStudent={editingStudent}
        setEditingStudent={setEditingStudent}
        allowEmptyCamps={true}
        defaultClassId={classId}
        defaultBeltId={beltId}
        onStudentAdded={(newId) => {
          if (newId) {
            setAssignSelected([String(newId)]);
            setShowDatesModal(true);
          }
        }}
        formatDateRange={(startDateStr, endDateStr) => {
          if (!startDateStr) return "";
          const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
          const parseDate = (dStr) => {
            const parts = dStr.split("-");
            if (parts.length === 3) {
              const monthIndex = parseInt(parts[1], 10) - 1;
              const day = parseInt(parts[2], 10);
              return { year: parts[0], month: months[monthIndex], day };
            }
            const d = new Date(dStr);
            return { year: d.getFullYear(), month: months[d.getMonth()], day: d.getDate() };
          };
          try {
            const startObj = parseDate(startDateStr);
            if (endDateStr) {
              const endObj = parseDate(endDateStr);
              if (startObj.year !== endObj.year) {
                return `${startObj.month} ${startObj.day}, ${startObj.year} - ${endObj.month} ${endObj.day}, ${endObj.year}`;
              }
              if (startObj.month === endObj.month) {
                return `${startObj.month} ${startObj.day} - ${endObj.day}, ${startObj.year}`;
              } else {
                return `${startObj.month} ${startObj.day} - ${endObj.month} ${endObj.day}, ${startObj.year}`;
              }
            }
            return `${startObj.month} ${startObj.day}, ${startObj.year}`;
          } catch {
            return startDateStr;
          }
        }}
      />

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            {classId ? "Class Students" : "Belt Students"}
          </h1>
        </div>

        <div className="flex gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchGlobal}
              onChange={(e) => setSearchGlobal(e.target.value)}
              placeholder="Search students..."
              className="pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:border-[#1865F2] focus:ring-1 focus:ring-[#1865F2] w-full md:w-64"
            />
          </div>
        </div>
      </div>

      <div className={classId ? "grid grid-cols-1 lg:grid-cols-2 gap-6 items-start" : "space-y-6"}>
        {/* Left: Enrolled (or All) */}
        <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_1px_3px_rgba(0,0,0,0.03)] p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-black text-slate-900">{classId ? "Enrolled Students" : "All Students"}</h2>
              <p className="text-[10px] text-slate-400 font-bold">{filteredEnrolled.length} {classId ? "in class" : "total"}</p>
            </div>
          </div>

          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              value={searchEnrolled}
              onChange={(e) => setSearchEnrolled(e.target.value)}
              placeholder="Search enrolled..."
              className="pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:border-[#1865F2] w-full"
            />
          </div>

          {isTeacher ? (
            /* Teacher Grid View */
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 items-start pb-4">
              {filteredEnrolled.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white border border-slate-100 hover:border-blue-100 transition-all text-left"
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#1865F2]/20 to-[#1865F2]/35 flex items-center justify-center text-[#1865F2] text-[11px] font-black shrink-0">
                    {s.name?.charAt(0)?.toUpperCase() || "?"}
                  </div>
                  <p className="text-[12px] font-bold text-slate-800 truncate flex items-center gap-1">
                    <span>{s.name}</span>
                    {s.age !== undefined && s.age !== null && (
                      <span className="text-[10px] text-slate-500 font-normal">({s.age} yrs)</span>
                    )}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-320px)] min-h-[200px]">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-wider">
                    <th className="pb-2.5 pl-2 w-[35%]">Student</th>
                    <th className="pb-2.5 w-[35%]">Parent Email</th>
                    <th className="pb-2.5 w-[20%]">Enrolling Date</th>
                    <th className="pb-2.5 text-right pr-2 w-[10%]">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan="4" className="text-center py-4 text-xs font-bold text-slate-400">Loading students...</td></tr>
                  ) : filteredEnrolled.length === 0 ? (
                    <tr><td colSpan="4" className="text-center py-4 text-xs font-bold text-slate-400">No students found.</td></tr>
                  ) : filteredEnrolled.map(s => (
                    <tr key={s.id} className="group border-b border-slate-50 last:border-0 hover:bg-slate-50/70 transition-colors">
                      <td className="py-2.5 pl-2 flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-blue-100 text-[#1865F2] flex items-center justify-center font-bold text-xs">
                          {(s.name || '?').charAt(0).toUpperCase()}
                        </div>
                        <span className="font-bold text-sm text-slate-800">{s.name}</span>
                      </td>
                      <td className="py-2.5 pr-4 text-xs font-semibold text-slate-600 max-w-[150px] truncate" title={s.guardianEmail}>{s.guardianEmail}</td>
                      <td className="py-2.5 pr-2 text-xs font-semibold text-slate-600 whitespace-nowrap">
                        {s.startDate ? (
                          <span className="text-[11px] text-slate-700 font-bold">{s.startDate}</span>
                        ) : (
                          <span className="text-slate-400 italic text-[11px]">Not set (Joined: {s.joinDate})</span>
                        )}
                      </td>
                      <td className="py-2.5 text-right pr-2 whitespace-nowrap">
                        {!isTeacher && (
                          <div className="flex items-center justify-end gap-1.5 opacity-60 group-hover:opacity-100 transition-opacity">
                            <button 
                              title="Edit Student Profile"
                              onClick={() => {
                                const nameParts = (s.name || '').trim().split(/\s+/);
                                const firstName = nameParts.length > 1 ? nameParts.slice(0, -1).join(' ') : nameParts[0] || '';
                                const lastName = nameParts.length > 1 ? nameParts[nameParts.length - 1] : '';
                                setEditingStudent({
                                  ...s,
                                  first_name: firstName,
                                  last_name: lastName,
                                  campusId: campusId || s.campusId || '',
                                  campus_id: campusId || s.campus_id || '',
                                });
                                setIsAdding(true);
                              }} 
                              className="w-7 h-7 rounded-lg flex items-center justify-center text-[#1865F2] hover:bg-blue-100/80 hover:shadow-sm transition-all bg-blue-50/50"
                            >
                              <UserCog className="w-3.5 h-3.5" />
                            </button>
                            
                            <button 
                              title="Edit Enrollment Date"
                              onClick={() => openEditEnrollment(s)} 
                              className="w-7 h-7 rounded-lg flex items-center justify-center text-emerald-600 hover:bg-emerald-100/80 hover:shadow-sm transition-all bg-emerald-50/50"
                            >
                              <Calendar className="w-3.5 h-3.5" />
                            </button>
                            
                            <button 
                              title="Remove Student"
                              onClick={() => confirmRemove(s)} 
                              disabled={isRemoving} 
                              className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all bg-red-50/50 hover:bg-red-100/80 hover:shadow-sm ${isRemoving ? 'text-slate-400 cursor-not-allowed opacity-50' : 'text-red-600'}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}</div>
        {/* Right: Assign Students (Only visible if in a specific class and not teacher) */}
        {classId && !isTeacher && (
          <div className="bg-white/60 backdrop-blur-xl border border-emerald-500/15 rounded-2xl p-5 shadow-[0_4px_24px_rgba(16,185,129,0.05)]">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-black text-slate-900">Assign Students</h2>
                <p className="text-[10px] text-slate-400 font-bold">{filteredAvailable.length} available</p>
              </div>
              <button onClick={() => setIsAdding(true)} className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-[#1865F2] font-black text-[11px] rounded-lg hover:bg-blue-100 transition-colors shadow-sm">
                <Plus className="w-3 h-3" strokeWidth={3} />
                New Student
              </button>
            </div>

            <div className="flex gap-2 mb-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                <input
                  type="text"
                  value={searchAvailable}
                  onChange={(e) => setSearchAvailable(e.target.value)}
                  placeholder="Search students..."
                  className="pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:border-emerald-400 w-full"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5 overflow-y-auto max-h-[calc(100vh-320px)] min-h-[200px] pr-0.5">
              {filteredAvailable.length === 0 ? (
                <p className="text-xs text-slate-400 font-bold text-center py-8">No available students found.</p>
              ) : (
                filteredAvailable.map(student => {
                  const id = String(student.id);
                  const sel = assignSelected.includes(id);
                  return (
                    <button
                      key={student.id}
                      type="button"
                      onClick={() => setAssignSelected(prev => sel ? prev.filter(x => x !== id) : [...prev, id])}
                      className={`group flex items-center p-3 rounded-xl border text-left transition-all duration-150 ${sel ? "bg-emerald-50 border-emerald-300 shadow-[0_2px_8px_rgba(16,185,129,0.15)]" : "bg-white border-slate-100 hover:border-emerald-200"}`}
                    >
                      <div className={`w-4 h-4 rounded-md flex items-center justify-center mr-3 shrink-0 border transition-colors ${sel ? 'bg-emerald-500 border-emerald-500' : 'bg-white border-slate-300 group-hover:border-emerald-400'}`}>
                        {sel && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                      </div>
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs mr-3 shrink-0 transition-all ${sel ? "bg-gradient-to-br from-emerald-400 to-emerald-600 text-white" : "bg-gradient-to-br from-slate-100 to-slate-200 text-slate-500"}`}>
                        {(student.name || '?').charAt(0).toUpperCase()}
                      </div>
                      <span className="font-bold text-sm text-slate-800 truncate flex-1">{student.name} <span className="text-slate-500 font-semibold">({student.guardianEmail})</span></span>
                    </button>
                  );
                })
              )}
            </div>
            {assignSelected.length > 0 && (
              <div className="pt-4 mt-2 border-t border-emerald-500/10 space-y-4">
                <button
                  type="button"
                  onClick={() => setShowDatesModal(true)}
                  className={`flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-white text-[12px] font-extrabold transition-all duration-200 bg-gradient-to-r from-emerald-500 to-emerald-600 shadow-[0_4px_16px_rgba(16,185,129,0.3)] hover:shadow-[0_6px_20px_rgba(16,185,129,0.4)] hover:from-emerald-600 hover:to-emerald-700`}
                >
                  <Users className="w-4 h-4" />
                  {`Assign ${assignSelected.length} Student${assignSelected.length !== 1 ? 's' : ''}`}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
