/* eslint-disable */
import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { Users, Search, Plus, Check, Loader2, UserCog, Trash2, Calendar } from 'lucide-react';
import { partnershipService } from '../services/partnershipApi';
import api from '../../../utils/api';
import StudentAddModal from '../../../pages/students/components/StudentAddModal';
import { AlertConfirmModal } from '../../../components/ui/AlertConfirmModal';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import { useAuthStore } from '../../../store/useAuthStore';

const AmericanDateInput = ({ value, onChange, min, max, className }) => {
  return (
    <input
      type="date"
      value={value || ''}
      min={min}
      max={max}
      onChange={onChange}
      className={className}
    />
  );
};

export default function PartnershipStudents() {
  const { campusId, classId } = useParams();
  const currentUser = useAuthStore(state => state.user) || useAuthStore.getState().user;
  const isTeacher = currentUser?.role === 'teacher';

  const [enrolledStudents, setEnrolledStudents] = useState([]);
  const [availableStudents, setAvailableStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAssigning, setIsAssigning] = useState(false);
  const [searchEnrolled, setSearchEnrolled] = useState('');
  const [searchAvailable, setSearchAvailable] = useState('');
  const [assignSelected, setAssignSelected] = useState([]);
  const [isAdding, setIsAdding] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [assignError, setAssignError] = useState('');
  const [isRemoving, setIsRemoving] = useState(false);
  const [removeConfirmOpen, setRemoveConfirmOpen] = useState(false);
  const [studentToRemove, setStudentToRemove] = useState(null);

  const [showDatesModal, setShowDatesModal] = useState(false);
  const [partnershipStartDate, setPartnershipStartDate] = useState('');
  const [partnershipEndDate, setPartnershipEndDate] = useState('');
  const [classStartDate, setClassStartDate] = useState('');
  const [classEndDate, setClassEndDate] = useState('');

  const [editingEnrollmentStudent, setEditingEnrollmentStudent] = useState(null);
  const [editEnrollmentDate, setEditEnrollmentDate] = useState('');
  const [isUpdatingEnrollmentDate, setIsUpdatingEnrollmentDate] = useState(false);

  const handleUpdateEnrollmentDate = async () => {
    if (!editingEnrollmentStudent || !editingEnrollmentStudent.enrollmentId || !editEnrollmentDate) return;
    setIsUpdatingEnrollmentDate(true);
    try {
      await partnershipService.updateEnrollment(editingEnrollmentStudent.enrollmentId, {
        enrolled_at: editEnrollmentDate
      });
      await fetchEnrolled();
      setEditingEnrollmentStudent(null);
      setEditEnrollmentDate('');
    } catch (err) {
      console.error('Failed to update enrollment date:', err);
      alert('Failed to update enrollment date. Please try again.');
    } finally {
      setIsUpdatingEnrollmentDate(false);
    }
  };

  // Auto-set the current date as default
  useEffect(() => {
    if (!partnershipStartDate) {
      const nowStr = new Date().toISOString().split('T')[0];
      setPartnershipStartDate(nowStr);
    }
  }, [partnershipStartDate]);

  const confirmRemove = (student) => {
    if (!student.enrollmentId) {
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
      await partnershipService.removeEnrollment(studentToRemove.enrollmentId);
      await fetchEnrolled();
      setRemoveConfirmOpen(false);
      setStudentToRemove(null);
    } catch (err) {
      console.error("Failed to remove student:", err);
      alert("Failed to remove student. Please try again.");
    } finally {
      setIsRemoving(false);
    }
  };

  // ── Fetch enrolled students via real Partnership API ─────────────────────
  const fetchEnrolled = useCallback(async () => {
    if (!classId) return;
    setLoading(true);
    try {
      const res = await partnershipService.getEnrollments(classId);
      const data = Array.isArray(res.data) ? res.data : [];

      // Also get campus students list to ensure parent emails & parent IDs are mapped even if partnership response has missing parent_email
      let campusStudentsMap = {};
      if (campusId) {
        try {
          const campusRes = await api.get('/students/by-campuses', {
            params: { campus_ids: campusId },
            skipGlobalErrorLogging: true,
          }).catch(() => ({ data: { students: [] } }));
          const list = campusRes.data?.students || (Array.isArray(campusRes.data) ? campusRes.data : []);
          list.forEach(cs => {
            campusStudentsMap[cs.student_id] = cs;
          });
        } catch (_) {}
      }

      const mapped = data.map(s => {
        const campusStudent = campusStudentsMap[s.student_id] || {};
        const email = s.parent_email || s.guardian_email || campusStudent.parent_email || '—';
        const pId = s.parent_id || campusStudent.parent_id || null;

        return {
          id: s.student_id,
          enrollmentId: s.enrollment_id,
          name: s.student_name || `${s.first_name || ''} ${s.last_name || ''}`.trim() || 'Unknown',
          guardianEmail: email,
          parentId: pId,
          enrolledAt: s.enrolled_at || s.created_at || null,
        };
      });
      setEnrolledStudents(mapped);
    } catch (err) {
      console.error('Failed to load enrolled students:', err);
      setEnrolledStudents([]);
    } finally {
      setLoading(false);
    }
  }, [classId, campusId]);

  // ── Fetch campus students for "available" list ────────────────────────────
  // Uses a confirmed general student API; safe to reuse for student selection.
  const fetchAvailable = useCallback(async () => {
    if (!campusId) return;
    try {
      const res = await api.get('/students/by-campuses', {
        params: { campus_ids: campusId, limit: 1000 },
        skipGlobalErrorLogging: true,
      }).catch(() => ({ data: { students: [] } }));
      const list = res.data?.students || (Array.isArray(res.data) ? res.data : []);
      setAvailableStudents(list.map(s => ({
        id: s.student_id,
        name: `${s.first_name || ''} ${s.last_name || ''}`.trim() || 'Unknown',
        guardianEmail: s.parent_email || '—',
      })));
    } catch (err) {
      console.error('Failed to load available students:', err);
    }
  }, [campusId]);

  useEffect(() => {
    fetchEnrolled();
  }, [fetchEnrolled]);

  useEffect(() => {
    fetchAvailable();
  }, [fetchAvailable]);

  const enrolledIds = new Set(enrolledStudents.map(s => String(s.id)));

  const filteredEnrolled = enrolledStudents.filter(s =>
    s.name.toLowerCase().includes(searchEnrolled.toLowerCase()) ||
    (s.guardianEmail || '').toLowerCase().includes(searchEnrolled.toLowerCase())
  );

  const filteredAvailable = availableStudents
    .filter(s => !enrolledIds.has(String(s.id)))
    .filter(s =>
      s.name.toLowerCase().includes(searchAvailable.toLowerCase()) ||
      (s.guardianEmail || '').toLowerCase().includes(searchAvailable.toLowerCase())
    );

  const handleAssign = async () => {
    if (!classId || assignSelected.length === 0) return;
    setIsAssigning(true);
    setAssignError('');
    try {
      await partnershipService.enrollStudents(classId, {
        class_id: classId,
        student_ids: assignSelected,
        start_date: partnershipStartDate || null,
        end_date: partnershipEndDate || null
      });
      setAssignSelected([]);
      setShowDatesModal(false);
      await fetchEnrolled();
    } catch (err) {
      console.error('Failed to enroll students:', err);
      setAssignError(err?.response?.data?.detail || 'Enrollment failed. Please try again.');
    } finally {
      setIsAssigning(false);
    }
  };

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

      {/* Single Student Enrolling Date Modal */}
      <Modal
        open={Boolean(editingEnrollmentStudent)}
        onClose={() => setEditingEnrollmentStudent(null)}
        title="Edit Enrolling Date"
        subtitle={`Update enrolling date for ${editingEnrollmentStudent?.name || 'student'}.`}
        icon={Calendar}
        size="md"
      >
        <div className="space-y-6 pt-2">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 tracking-tight uppercase">Enrolling Date</label>
            <AmericanDateInput
              value={editEnrollmentDate}
              onChange={(e) => setEditEnrollmentDate(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200/90 rounded-2xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500/40 transition-all cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <Button
              variant="ghost"
              onClick={() => setEditingEnrollmentStudent(null)}
              className="px-6 rounded-2xl border border-slate-200/95"
              disabled={isUpdatingEnrollmentDate}
            >
              Cancel
            </Button>
            <Button
              variant="accent"
              onClick={handleUpdateEnrollmentDate}
              className="px-6 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white"
              disabled={isUpdatingEnrollmentDate || !editEnrollmentDate}
            >
              {isUpdatingEnrollmentDate ? 'Saving...' : 'Save Changes'}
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
              <AmericanDateInput
                min={classStartDate || undefined}
                max={classEndDate || undefined}
                value={partnershipStartDate}
                onChange={(e) => setPartnershipStartDate(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200/90 rounded-2xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500/40 transition-all cursor-pointer"
              />
            </div>
          </div>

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
              onClick={handleAssign}
              className="px-6 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white"
              disabled={isAssigning || !partnershipStartDate}
            >
              {isAssigning ? 'Saving...' : 'Confirm Enrollment'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Students</h1>
          <p className="text-sm text-slate-500 mt-0.5">{enrolledStudents.length} student{enrolledStudents.length !== 1 ? 's' : ''} enrolled</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ── Enrolled Students ──────────────────────────────────────────────── */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-black text-slate-900">Enrolled Students</h2>
            <span className="text-xs font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
              {filteredEnrolled.length}
            </span>
          </div>

          <div className="relative mb-3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              value={searchEnrolled}
              onChange={e => setSearchEnrolled(e.target.value)}
              placeholder="Search enrolled..."
              className="pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:border-[#1865F2] w-full"
            />
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-[#1865F2]" />
            </div>
          ) : filteredEnrolled.length === 0 ? (
            <p className="text-xs font-bold text-slate-400 text-center py-8">No enrolled students found.</p>
          ) : (
            <div className="overflow-y-auto max-h-[calc(100vh-360px)] min-h-[200px]">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-wider">
                    <th className="pb-2.5 pl-2 w-[55%]">Student</th>
                    {!isTeacher && <th className="pb-2.5 w-[25%]">Parent Email</th>}
                    <th className="pb-2.5 w-[20%]">Enrolling Date</th>
                    {!isTeacher && <th className="pb-2.5 text-right pr-2 w-[10%]">Action</th>}
                  </tr>
                </thead>
                <tbody>
                  {filteredEnrolled.map(s => (
                    <tr key={s.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/70 transition-colors group">
                      <td className="py-2.5 pl-2 flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-blue-100 text-[#1865F2] flex items-center justify-center font-black text-xs shrink-0">
                          {(s.name || 'S').charAt(0).toUpperCase()}
                        </div>
                        <span className="font-bold text-sm text-slate-800">{s.name}</span>
                      </td>
                      {!isTeacher && (
                        <td className="py-2.5 pr-4 text-xs font-semibold text-slate-500 max-w-[150px] truncate" title={s.guardianEmail}>
                          {s.guardianEmail}
                        </td>
                      )}
                      <td className="py-2.5 pr-2 text-xs font-semibold text-slate-600 whitespace-nowrap">
                        {s.enrolledAt ? (
                          <span className="text-[11px] text-slate-700 font-bold">
                            {(() => {
                              const d = new Date(s.enrolledAt);
                              if (isNaN(d.getTime())) return s.enrolledAt;
                              const mm = String(d.getMonth() + 1).padStart(2, '0');
                              const dd = String(d.getDate()).padStart(2, '0');
                              const yyyy = d.getFullYear();
                              return `${mm}/${dd}/${yyyy}`;
                            })()}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic text-[11px]">Not set</span>
                        )}
                      </td>
                      {!isTeacher && (
                        <td className="py-2.5 text-right pr-2 whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5 opacity-60 group-hover:opacity-100 transition-opacity">
                            <button 
                              title="Edit Student Profile"
                              onClick={() => {
                                const nameParts = (s.name || '').trim().split(/\s+/);
                                const firstName = nameParts.length > 1 ? nameParts.slice(0, -1).join(' ') : nameParts[0] || '';
                                const lastName = nameParts.length > 1 ? nameParts[nameParts.length - 1] : '';
                                setEditingStudent({
                                  ...s,
                                  id: s.id,
                                  student_id: s.id,
                                  first_name: firstName,
                                  last_name: lastName,
                                  parentId: s.parentId,
                                  parent_id: s.parentId,
                                  parentEmail: s.guardianEmail !== '—' ? s.guardianEmail : null,
                                  parent_email: s.guardianEmail !== '—' ? s.guardianEmail : null,
                                  campus_id: campusId || ''
                                });
                                setIsAdding(true);
                              }} 
                              className="w-7 h-7 rounded-lg flex items-center justify-center text-[#1865F2] hover:bg-blue-100/80 hover:shadow-sm transition-all bg-blue-50/50"
                            >
                              <UserCog className="w-3.5 h-3.5" />
                            </button>

                            <button 
                              title="Edit Enrolling Date"
                              onClick={() => {
                                setEditingEnrollmentStudent(s);
                                const formattedDate = s.enrolledAt ? new Date(s.enrolledAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0];
                                setEditEnrollmentDate(formattedDate);
                              }} 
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
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ── Assign Students ────────────────────────────────────────────────── */}
        {!isTeacher && (
          <div className="bg-white/60 backdrop-blur-xl border border-emerald-500/15 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-black text-slate-900">Add Students</h2>
              <p className="text-[10px] text-slate-400 font-bold">{filteredAvailable.length} available</p>
            </div>
            <button
              onClick={() => setIsAdding(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-[#1865F2] font-black text-xs rounded-lg hover:bg-blue-100 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={3} />
              New Student
            </button>
          </div>

          <div className="relative mb-3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              value={searchAvailable}
              onChange={e => setSearchAvailable(e.target.value)}
              placeholder="Search students..."
              className="pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:border-emerald-400 w-full"
            />
          </div>

          <div className="flex flex-col gap-1.5 overflow-y-auto max-h-[calc(100vh-420px)] min-h-[180px]">
            {filteredAvailable.length === 0 ? (
              <p className="text-xs font-bold text-slate-400 text-center py-8">No available students found.</p>
            ) : (
              filteredAvailable.map(student => {
                const sid = String(student.id);
                const sel = assignSelected.includes(sid);
                return (
                  <button
                    key={sid}
                    type="button"
                    onClick={() => setAssignSelected(prev => sel ? prev.filter(x => x !== sid) : [...prev, sid])}
                    className={`group flex items-center p-3 rounded-xl border text-left transition-all duration-150 ${sel ? 'bg-emerald-50 border-emerald-300 shadow-sm' : 'bg-white border-slate-100 hover:border-emerald-200'}`}
                  >
                    <div className={`w-4 h-4 rounded-md flex items-center justify-center mr-3 shrink-0 border transition-colors ${sel ? 'bg-emerald-500 border-emerald-500' : 'bg-white border-slate-300'}`}>
                      {sel && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                    </div>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-xs mr-3 shrink-0 ${sel ? 'bg-emerald-400 text-white' : 'bg-slate-100 text-slate-500'}`}>
                      {(student.name || 'S').charAt(0).toUpperCase()}
                    </div>
                    <span className="font-bold text-sm text-slate-800 truncate flex-1">
                      {student.name}{' '}
                      <span className="text-slate-500 font-normal text-xs">({student.guardianEmail})</span>
                    </span>
                  </button>
                );
              })
            )}
          </div>

          {assignSelected.length > 0 && (
            <div className="pt-4 mt-2 border-t border-emerald-500/10 space-y-2">
              {assignError && (
                <p className="text-xs text-red-500 font-bold">{assignError}</p>
              )}
              <button
                type="button"
                onClick={() => setShowDatesModal(true)}
                disabled={isAssigning}
                className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-white text-xs font-extrabold transition-all bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 shadow-md disabled:opacity-60"
              >
                <Users className="w-4 h-4" />
                {`Enroll ${assignSelected.length} Student${assignSelected.length !== 1 ? 's' : ''}`}
              </button>
            </div>
          )}
        </div>
        )}
      </div>

      {/* New student creation modal */}
      <StudentAddModal
        showModal={isAdding}
        setShowModal={val => {
          setIsAdding(val);
          if (!val) {
            setEditingStudent(null);
            fetchAvailable();
          }
        }}
        campusId={campusId}
        editingStudent={editingStudent}
        setEditingStudent={setEditingStudent}
        allowEmptyCamps={true}
        onStudentAdded={newId => {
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
    </div>
  );
}
