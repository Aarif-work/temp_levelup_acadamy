import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Mail, Phone, Calendar,
  CheckCircle2, AlertCircle, PhoneCall,
  Shield, Trash2, BookOpen, History, Save, Loader2, Edit3, Check, ChevronDown,
  Search, Users, User
} from 'lucide-react';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import { AlertConfirmModal } from '../../../components/ui/AlertConfirmModal';
import api from '../../../utils/api';

import TrialBookingModal from './TrialBookingModal';

const LEAD_STAGES = [
  { value: 'New Lead', dot: 'bg-blue-500' },
  { value: 'Contact Required', dot: 'bg-indigo-400' },
  { value: 'Contacted', dot: 'bg-indigo-500' },
  { value: 'Follow-up Required', dot: 'bg-amber-500' },
  { value: 'Trial Booked', dot: 'bg-violet-500' },
  { value: 'Trial Attended', dot: 'bg-teal-500' },
  { value: 'Trial Feedback Pending', dot: 'bg-rose-400' },
  { value: 'Enrollment Recommended', dot: 'bg-cyan-500' },
  { value: 'Enrollment Pending', dot: 'bg-cyan-600' },
  { value: 'Enrolled', dot: 'bg-emerald-500' },
  { value: 'Lost', dot: 'bg-slate-500' },
  { value: 'Inactive', dot: 'bg-slate-400' },
  { value: 'Dead Lead', dot: 'bg-slate-600' },
];

const DAYS_OF_WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const STAFF_ROLE_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'super_admin', label: 'Super Admin' },
  { id: 'director', label: 'Director' },
  { id: 'sub_director', label: 'Sub Director' },
  { id: 'teacher', label: 'Teacher' },
];

export default function FamilyProfileModal({ isOpen, onClose, parentId, onUpdated }) {
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // Sub-modal states
  const [isBookingOpen, setIsBookingOpen] = useState(false);

  // Note form state
  const [newNoteContent, setNewNoteContent] = useState('');
  const [isSubmittingNote, setIsSubmittingNote] = useState(false);

  // Availability form state
  const [availableDays, setAvailableDays] = useState([]);
  const [timeRanges, setTimeRanges] = useState('');
  const [preferredSlots, setPreferredSlots] = useState('');
  const [constraints, setConstraints] = useState('');
  const [availabilityNotes, setAvailabilityNotes] = useState('');

  // Quick-view editable lead & family details state
  const [formMeta, setFormMeta] = useState({
    campuses: [],
    owners: [],
    instructors: [],
    leadSources: ['Phone call', 'Walk-in', 'School Event', 'Referral', 'Website', 'Social Media', 'Google Search', 'Community Partner', 'Camp Alumni', 'Other'],
    programs: ['Camp', 'Belt Program', 'Partnership', 'Free Trial Class', 'Other'],
  });
  const [detailForm, setDetailForm] = useState({
    parentName: '',
    parentPhone: '',
    parentEmail: '',
    studentName: '',
    studentAge: '',
    interestedProgram: 'Belt Program',
    leadSource: 'Website',
    sourceDetails: '',
    campusId: '',
    ownerId: '',
    instructorId: '',
    followUpDate: '',
  });
  const [staffPickerTarget, setStaffPickerTarget] = useState(null); // 'owner' | 'instructor' | null
  const [staffSearch, setStaffSearch] = useState('');
  const [staffRoleFilter, setStaffRoleFilter] = useState('all');
  const [matchingClasses, setMatchingClasses] = useState([]);
  const [isSavingDetails, setIsSavingDetails] = useState(false);
  const [saveDetailsMsg, setSaveDetailsMsg] = useState('');
  const [showChangeNextStep, setShowChangeNextStep] = useState(false);
  const [nextStepInput, setNextStepInput] = useState('');
  const [showFollowUpForm, setShowFollowUpForm] = useState(false);
  const [followUpNote, setFollowUpNote] = useState('');
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [isDeletingFamily, setIsDeletingFamily] = useState(false);
  const [nowTs, setNowTs] = useState(() => Date.now());
  const [isStageMenuOpen, setIsStageMenuOpen] = useState(false);
  const stageMenuRef = useRef(null);

  const loadProfile = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const resp = await api.get(`/family-leads/parents/${parentId}/full-profile`);
      const d = resp.data;
      setNowTs(Date.now());
      setProfile(d);

      const firstStudent = d.students?.[0];
      const latestTrial = d.trials?.[0];
      const openDue = (d.tasks || []).find(t => t.status !== 'Completed' && t.due_date)?.due_date;
      const rawReminder = d.reminder_date || openDue || '';
      const formattedReminder = rawReminder ? String(rawReminder).slice(0, 10) : '';
      setDetailForm({
        parentName: d.parent_name || '',
        parentPhone: d.parent_phone || '',
        parentEmail: d.parent_email || '',
        studentName: firstStudent ? `${firstStudent.first_name || ''} ${firstStudent.last_name || ''}`.trim() : '',
        studentAge: firstStudent?.age !== null && firstStudent?.age !== undefined ? String(firstStudent.age) : '',
        interestedProgram: firstStudent?.program_interests || firstStudent?.program_type || 'Belt Program',
        leadSource: d.lead_source || 'Website',
        sourceDetails: d.source_details || '',
        campusId: d.campus_id || '',
        ownerId: d.assigned_staff_id || '',
        instructorId: latestTrial?.assigned_instructor_id || '',
        followUpDate: formattedReminder,
      });

      if (d.availabilities && d.availabilities.length > 0) {
        const av = d.availabilities[0];
        setAvailableDays(av.available_days || []);
        setTimeRanges(av.time_ranges || '');
        setPreferredSlots(av.preferred_time_slots || '');
        setConstraints(av.scheduling_constraints || '');
        setAvailabilityNotes(av.additional_notes || '');
      } else {
        setAvailableDays([]);
        setTimeRanges('');
        setPreferredSlots('');
        setConstraints('');
        setAvailabilityNotes('');
      }

      if (d.campus_id) {
        api.get('/belt-classes', { params: { campus_id: d.campus_id } })
          .then(clsResp => setMatchingClasses(Array.isArray(clsResp.data) ? clsResp.data : []))
          .catch(() => setMatchingClasses([]));
      } else {
        setMatchingClasses([]);
      }
    } catch (err) {
      console.error('Failed to load family full profile:', err);
      setError(err.response?.data?.detail || err.message || 'Failed to load family profile.');
    } finally {
      setIsLoading(false);
    }
  }, [parentId]);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    if (isOpen && parentId) {
      loadProfile();
      setSaveDetailsMsg('');
      setShowChangeNextStep(false);
      setShowFollowUpForm(false);
      setIsStageMenuOpen(false);
      setStaffPickerTarget(null);
      setStaffSearch('');
      setStaffRoleFilter('all');
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [isOpen, parentId, loadProfile]);

  useEffect(() => {
    if (!isStageMenuOpen) return;
    const handleOutside = (e) => {
      if (stageMenuRef.current && !stageMenuRef.current.contains(e.target)) {
        setIsStageMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isStageMenuOpen]);

  useEffect(() => {
    if (!isOpen) return;
    api.get('/leads/form-metadata', {
      params: profile?.campus_id ? { campus_id: profile.campus_id } : undefined,
    }).then(resp => {
      if (!resp.data) return;
      setFormMeta(prev => ({
        campuses: resp.data.campuses || prev.campuses,
        owners: resp.data.owners || prev.owners,
        instructors: resp.data.instructors || prev.instructors,
        leadSources: resp.data.lead_sources?.length ? resp.data.lead_sources : prev.leadSources,
        programs: resp.data.programs?.length ? resp.data.programs : prev.programs,
      }));
    }).catch(() => {});
  }, [isOpen, profile?.campus_id]);

  const handleStageChange = async (newStage) => {
    try {
      await api.patch(`/family-leads/parents/${parentId}/stage`, {
        stage: newStage,
        closure_reason: newStage === 'Dead Lead' ? 'Marked dead lead' : (newStage === 'Lost' ? 'Marked lost' : null)
      });
      loadProfile();
      onUpdated?.();
    } catch (err) {
      console.error('Failed to update stage:', err);
      alert('Could not update lead stage: ' + (err.response?.data?.detail || err.message));
    }
  };

  const handleSaveDetails = async (e) => {
    e.preventDefault();
    setIsSavingDetails(true);
    setSaveDetailsMsg('');
    try {
      const targetCampusId = detailForm.campusId || profile?.campus_id;
      await api.post('/leads/upsert', {
        parent_name: detailForm.parentName.trim(),
        parent_phone: detailForm.parentPhone.trim(),
        parent_email: detailForm.parentEmail.trim() || null,
        student_name: detailForm.studentName.trim() || undefined,
        student_age: detailForm.studentAge ? parseInt(detailForm.studentAge, 10) : null,
        interested_program: detailForm.interestedProgram || null,
        lead_source: detailForm.leadSource || 'Website',
        source_details: detailForm.sourceDetails.trim() || null,
        campus_id: targetCampusId,
        owner_id: detailForm.ownerId || null,
        reminder_date: detailForm.followUpDate
          ? new Date(`${detailForm.followUpDate}T09:00:00`).toISOString()
          : null,
      });

      if (parentId && !String(parentId).startsWith('lead_')) {
        await api.put(`/parents/${parentId}`, {
          parent_name: detailForm.parentName.trim(),
          parent_phone: detailForm.parentPhone.trim(),
          parent_email: detailForm.parentEmail.trim() || null,
        }).catch(() => {});

        await api.post(`/family-leads/parents/${parentId}/availability`, {
          campus_id: targetCampusId,
          available_days: availableDays,
          time_ranges: timeRanges,
          preferred_time_slots: preferredSlots,
          scheduling_constraints: constraints,
          additional_notes: availabilityNotes,
        }).catch(() => {});
      }

      setSaveDetailsMsg('Details saved');
      loadProfile();
      onUpdated?.();
    } catch (err) {
      console.error('Failed to save family details:', err);
      alert('Failed to save details: ' + (err.response?.data?.detail || err.message));
    } finally {
      setIsSavingDetails(false);
    }
  };

  const formatApiError = (err) => {
    const detail = err?.response?.data?.detail;
    if (Array.isArray(detail)) {
      return detail.map(d => d?.msg || JSON.stringify(d)).join(', ');
    }
    if (typeof detail === 'object' && detail !== null) {
      return detail.msg || JSON.stringify(detail);
    }
    return detail || err?.message || 'Unexpected error';
  };

  const nextTask = useMemo(() => {
    const open = (profile?.tasks || []).filter(t => t.status !== 'Completed');
    return open.sort((a, b) => new Date(a.due_date || 0) - new Date(b.due_date || 0))[0] || null;
  }, [profile]);

  const nextTaskBadge = useMemo(() => {
    if (!nextTask?.due_date) return 'Next step';
    const diffDays = Math.floor((nowTs - new Date(nextTask.due_date).getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays > 0) return `Next step · Overdue ${diffDays} day${diffDays === 1 ? '' : 's'}`;
    if (diffDays === 0) return 'Next step · Due today';
    return `Next step · Due in ${Math.abs(diffDays)}d`;
  }, [nextTask, nowTs]);

  const handleSaveNextStep = async (e) => {
    e.preventDefault();
    const cleanStep = nextStepInput.trim();
    if (!cleanStep) return;
    try {
      if (nextTask?.task_id) {
        await api.put(`/tasks/${nextTask.task_id}`, {
          title: cleanStep,
          description: cleanStep,
        });
      }
      await api.post(`/family-leads/parents/${parentId}/notes`, {
        parent_id: parentId,
        category: 'Next Step',
        content: `Next step updated: ${cleanStep}`,
      });
      setNextStepInput('');
      setShowChangeNextStep(false);
      await loadProfile();
      onUpdated?.();
    } catch (err) {
      alert('Failed to update next step: ' + formatApiError(err));
    }
  };

  const handleLogFollowUp = async (e) => {
    e.preventDefault();
    if (!followUpNote.trim()) return;
    try {
      await api.post(`/family-leads/parents/${parentId}/notes`, {
        parent_id: parentId,
        category: 'Follow-up',
        content: followUpNote.trim(),
      });
      setFollowUpNote('');
      setShowFollowUpForm(false);
      loadProfile();
      onUpdated?.();
    } catch (err) {
      alert('Failed to log follow-up: ' + formatApiError(err));
    }
  };

  const handleDeleteFamily = async () => {
    setIsDeletingFamily(true);
    try {
      await api.delete(`/leads/${parentId}`);
      setIsDeleteConfirmOpen(false);
      onUpdated?.();
      onClose();
    } catch (err) {
      alert('Failed to delete family: ' + (err.response?.data?.detail || err.message));
    } finally {
      setIsDeletingFamily(false);
    }
  };

  const selectedOwner = useMemo(() => {
    if (!detailForm.ownerId) return null;
    return formMeta.owners.find(o => String(o.id) === String(detailForm.ownerId)) || null;
  }, [formMeta.owners, detailForm.ownerId]);

  const selectedInstructor = useMemo(() => {
    if (!detailForm.instructorId) return null;
    return formMeta.instructors.find(i => String(i.id) === String(detailForm.instructorId)) || null;
  }, [formMeta.instructors, detailForm.instructorId]);

  const filteredStaffList = useMemo(() => {
    const sourceList = staffPickerTarget === 'instructor' ? formMeta.instructors : formMeta.owners;
    const q = staffSearch.trim().toLowerCase();
    return sourceList.filter(person => {
      if (staffRoleFilter !== 'all' && String(person.role || '').toLowerCase() !== staffRoleFilter) {
        return false;
      }
      if (!q) return true;
      return (
        (person.name || '').toLowerCase().includes(q) ||
        (person.email || '').toLowerCase().includes(q) ||
        (person.role || '').toLowerCase().includes(q)
      );
    });
  }, [staffPickerTarget, formMeta.owners, formMeta.instructors, staffSearch, staffRoleFilter]);

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!newNoteContent.trim()) return;

    setIsSubmittingNote(true);
    try {
      await api.post(`/family-leads/parents/${parentId}/notes`, {
        parent_id: parentId,
        category: 'General',
        content: newNoteContent.trim()
      });
      setNewNoteContent('');
      loadProfile();
      onUpdated?.();
    } catch (err) {
      console.error('Failed to add note:', err);
      alert('Could not add note: ' + (err.response?.data?.detail || err.message));
    } finally {
      setIsSubmittingNote(false);
    }
  };

  const toggleDay = (day) => {
    setAvailableDays(prev =>
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
    );
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Comprehensive Family Enrollment Dossier" size="full">
      <div className="space-y-4 font-sans">
        {isLoading && (
          <div className="space-y-4 animate-pulse">
            {/* Top Header Card Skeleton */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-slate-200" />
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="h-4 w-36 bg-slate-200 rounded" />
                    <div className="h-3 w-16 bg-slate-100 rounded" />
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="h-3 w-32 bg-slate-100 rounded" />
                    <div className="h-3 w-24 bg-slate-100 rounded" />
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-7 w-28 bg-slate-200/80 rounded-xl" />
                <div className="h-7 w-24 bg-slate-200/80 rounded-xl" />
              </div>
            </div>

            {/* Navigation Tabs Skeleton */}
            <div className="flex gap-2 border-b border-slate-200/80 pb-2">
              <div className="h-8 w-28 bg-slate-200/80 rounded-xl" />
              <div className="h-8 w-32 bg-slate-100 rounded-xl" />
              <div className="h-8 w-28 bg-slate-100 rounded-xl" />
            </div>

            {/* Content Body Skeleton */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-white rounded-2xl border border-slate-200/80 space-y-3">
                <div className="h-3.5 w-32 bg-slate-200 rounded" />
                <div className="space-y-2">
                  <div className="h-3 w-full bg-slate-100 rounded" />
                  <div className="h-3 w-4/5 bg-slate-100 rounded" />
                  <div className="h-3 w-3/4 bg-slate-100 rounded" />
                </div>
              </div>
              <div className="p-4 bg-white rounded-2xl border border-slate-200/80 space-y-3">
                <div className="h-3.5 w-36 bg-slate-200 rounded" />
                <div className="space-y-2">
                  <div className="h-3 w-full bg-slate-100 rounded" />
                  <div className="h-3 w-4/5 bg-slate-100 rounded" />
                  <div className="h-3 w-2/3 bg-slate-100 rounded" />
                </div>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2 text-xs text-red-600 font-medium">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {profile && (
          <>
            {/* Top Header Card */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-slate-900 text-base">
                      {profile.parent_name}
                    </h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-semibold mt-0.5">
                    <span>{profile.campus_name || 'Campus'}</span>
                    <span>·</span>
                    <span className="text-[#1865F2] font-bold">{profile.current_stage || 'New Lead'}</span>
                    {profile.created_at && (
                      <>
                        <span>·</span>
                        <span>
                          added {new Date(profile.created_at).toLocaleString('en-US', {
                            weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'
                          })}
                        </span>
                      </>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 font-medium mt-1">
                    {profile.parent_email && (
                      <span className="flex items-center gap-1">
                        <Mail className="w-3.5 h-3.5 text-[#1865F2]" />
                        {profile.parent_email}
                      </span>
                    )}
                    {profile.parent_phone && (
                      <span className="flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5 text-[#1865F2]" />
                        {profile.parent_phone}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Custom Stage Dropdown */}
              <div className="relative" ref={stageMenuRef}>
                {(() => {
                  const currentStageVal = profile.current_stage || 'New Lead';
                  const activeStage = LEAD_STAGES.find(s => s.value === currentStageVal) || LEAD_STAGES[0];
                  return (
                    <>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Stage</span>
                        <button
                          type="button"
                          onClick={() => setIsStageMenuOpen(prev => !prev)}
                          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-slate-300 shadow-2xs text-xs font-bold text-slate-800 transition-all cursor-pointer focus:outline-none focus:border-[#1865F2] focus:ring-2 focus:ring-[#1865F2]/10"
                        >
                          <span className={`w-2 h-2 rounded-full ${activeStage.dot}`} />
                          <span>{activeStage.value}</span>
                          <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isStageMenuOpen ? 'rotate-180' : ''}`} />
                        </button>
                      </div>

                      {isStageMenuOpen && (
                        <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white border border-slate-200/90 shadow-xl py-1.5 z-50">
                          <div className="px-3 py-1.5 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            Select Lead Stage
                          </div>
                          <div className="py-1 max-h-64 overflow-y-auto">
                            {LEAD_STAGES.map(st => {
                              const isSelected = currentStageVal === st.value;
                              return (
                                <button
                                  key={st.value}
                                  type="button"
                                  onClick={() => {
                                    setIsStageMenuOpen(false);
                                    if (st.value !== currentStageVal) {
                                      handleStageChange(st.value);
                                    }
                                  }}
                                  className={`w-full px-3 py-2 flex items-center justify-between text-left text-xs font-semibold transition-colors cursor-pointer ${
                                    isSelected
                                      ? 'bg-blue-50/80 text-[#1865F2]'
                                      : 'text-slate-700 hover:bg-slate-50'
                                  }`}
                                >
                                  <span className="flex items-center gap-2.5">
                                    <span className={`w-2 h-2 rounded-full ${st.dot}`} />
                                    <span>{st.value}</span>
                                  </span>
                                  {isSelected && <Check className="w-3.5 h-3.5 text-[#1865F2] stroke-[2.5]" />}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            </div>

            {/* Overview — All-in-one Lead & Family Detail View */}
            <div className="space-y-5 pt-1">
                {/* 1. Next Step Banner + Quick Action Pills */}
                <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-800 block">
                        {nextTaskBadge}
                      </span>
                      <p className="text-xs font-bold text-slate-900">
                        {nextTask?.title || 'Follow up with family, offer a trial class, or update stage'}
                      </p>
                      {nextTask?.description && (
                        <p className="text-xs text-slate-600">{nextTask.description}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowChangeNextStep(prev => !prev)}
                      className="text-xs font-bold text-[#1865F2] hover:underline flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Edit3 className="w-3 h-3" />
                      Change next step
                    </button>
                  </div>

                  {showChangeNextStep && (
                    <form onSubmit={handleSaveNextStep} className="flex flex-col sm:flex-row gap-2 pt-1">
                      <input
                        type="text"
                        placeholder="Enter updated next step..."
                        value={nextStepInput}
                        onChange={(e) => setNextStepInput(e.target.value)}
                        className="flex-1 px-3 py-1.5 rounded-xl border border-amber-300 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:border-[#1865F2]"
                      />
                      <Button type="submit" size="sm" className="text-xs">Save</Button>
                    </form>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowFollowUpForm(prev => !prev)}
                      className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer shadow-2xs"
                    >
                      <PhoneCall className="w-3.5 h-3.5 text-[#1865F2]" />
                      Log a follow-up
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsBookingOpen(true)}
                      className="px-3 py-1.5 rounded-xl bg-white hover:bg-purple-50 border border-purple-200 text-xs font-bold text-purple-700 flex items-center gap-1.5 cursor-pointer shadow-2xs"
                    >
                      <Calendar className="w-3.5 h-3.5 text-purple-600" />
                      Booked a trial
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStageChange('Enrolled')}
                      className="px-3 py-1.5 rounded-xl bg-white hover:bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-700 flex items-center gap-1.5 cursor-pointer shadow-2xs"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      Enrolled
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStageChange('Lost')}
                      className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer shadow-2xs"
                    >
                      Lost
                    </button>
                  </div>

                  {showFollowUpForm && (
                    <form onSubmit={handleLogFollowUp} className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-amber-200/70">
                      <input
                        type="text"
                        placeholder="Log call/text/email outcome..."
                        value={followUpNote}
                        onChange={(e) => setFollowUpNote(e.target.value)}
                        className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:border-[#1865F2]"
                      />
                      <Button type="submit" size="sm" className="text-xs">Save Log</Button>
                    </form>
                  )}
                </div>

                {/* 2. Internal Notes (Kept Internal to LevelUp Academy) */}
                <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Shield className="w-4 h-4 text-amber-600" />
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                        Internal Notes (Kept Internal to LevelUp Academy)
                      </h4>
                    </div>
                    <span className="text-[11px] font-medium text-slate-500">
                      Never sent to the family or put on a calendar.
                    </span>
                  </div>

                  {profile.internal_notes?.length > 0 ? (
                    <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                      {profile.internal_notes.map(note => (
                        <div key={note.note_id} className="p-2.5 bg-white rounded-xl border border-slate-200/70 text-xs">
                          <div className="flex items-center justify-between gap-2 mb-0.5">
                            <span className="font-bold text-slate-700">{note.category || 'General'}</span>
                            <span className="text-[10px] text-slate-400">
                              {note.author_name || 'Staff'} · {note.created_at ? new Date(note.created_at).toLocaleDateString() : ''}
                            </span>
                          </div>
                          <p className="text-slate-700 leading-relaxed">{note.content}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 italic">No internal notes recorded yet.</p>
                  )}

                  <form onSubmit={handleAddNote} className="flex flex-col sm:flex-row gap-2 pt-1">
                    <input
                      type="text"
                      placeholder="Add internal note..."
                      value={newNoteContent}
                      onChange={(e) => setNewNoteContent(e.target.value)}
                      className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:border-[#1865F2]"
                    />
                    <Button type="submit" size="sm" disabled={isSubmittingNote} className="text-xs">
                      {isSubmittingNote ? 'Saving...' : 'Add Note'}
                    </Button>
                  </form>
                </div>

                {/* 3. Editable Family & Lead Details */}
                <form onSubmit={handleSaveDetails} className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                      Family &amp; Lead Details
                    </h4>
                    {saveDetailsMsg && (
                      <span className="text-xs font-bold text-emerald-600">{saveDetailsMsg}</span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Parent name</label>
                      <input
                        type="text"
                        value={detailForm.parentName}
                        onChange={e => setDetailForm({ ...detailForm, parentName: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2]"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Phone</label>
                      <input
                        type="text"
                        value={detailForm.parentPhone}
                        onChange={e => setDetailForm({ ...detailForm, parentPhone: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2]"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Email</label>
                      <input
                        type="email"
                        value={detailForm.parentEmail}
                        onChange={e => setDetailForm({ ...detailForm, parentEmail: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Student name</label>
                      <input
                        type="text"
                        value={detailForm.studentName}
                        onChange={e => setDetailForm({ ...detailForm, studentName: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2]"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Student age</label>
                      <input
                        type="number"
                        value={detailForm.studentAge}
                        onChange={e => setDetailForm({ ...detailForm, studentAge: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2]"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Interested in</label>
                      <select
                        value={detailForm.interestedProgram}
                        onChange={e => setDetailForm({ ...detailForm, interestedProgram: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2]"
                      >
                        {formMeta.programs.map(p => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">How they heard about LevelUp Academy</label>
                      <select
                        value={detailForm.leadSource}
                        onChange={e => setDetailForm({ ...detailForm, leadSource: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2]"
                      >
                        {formMeta.leadSources.map(src => (
                          <option key={src} value={src}>{src}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Source details</label>
                      <input
                        type="text"
                        placeholder="Which event, who referred them..."
                        value={detailForm.sourceDetails}
                        onChange={e => setDetailForm({ ...detailForm, sourceDetails: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Location</label>
                      <div className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 truncate">
                        {profile.campus_name ||
                          formMeta.campuses.find(c => String(c.campus_id) === String(detailForm.campusId))?.campus_name ||
                          'Campus'}
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Owner</label>
                        {detailForm.ownerId && (
                          <button
                            type="button"
                            onClick={() => setDetailForm({ ...detailForm, ownerId: '' })}
                            className="text-[10.5px] font-bold text-rose-600 hover:text-rose-700 cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setStaffSearch('');
                          setStaffRoleFilter('all');
                          setStaffPickerTarget('owner');
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white hover:border-[#1865F2]/50 text-xs font-semibold text-slate-800 flex items-center justify-between gap-2 focus:outline-none focus:border-[#1865F2] cursor-pointer text-left"
                      >
                        <span className={`truncate ${selectedOwner ? 'text-slate-800' : 'text-slate-500'}`}>
                          {selectedOwner ? selectedOwner.name : 'Nobody yet'}
                        </span>
                        <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      </button>
                      <span className="text-[10px] text-slate-400 mt-0.5 block">The person doing the sale.</span>
                    </div>
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Instructor</label>
                        {detailForm.instructorId && (
                          <button
                            type="button"
                            onClick={() => setDetailForm({ ...detailForm, instructorId: '' })}
                            className="text-[10.5px] font-bold text-rose-600 hover:text-rose-700 cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setStaffSearch('');
                          setStaffRoleFilter('all');
                          setStaffPickerTarget('instructor');
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white hover:border-indigo-400 text-xs font-semibold text-slate-800 flex items-center justify-between gap-2 focus:outline-none focus:border-indigo-600 cursor-pointer text-left"
                      >
                        <span className={`truncate ${selectedInstructor ? 'text-slate-800' : 'text-slate-500'}`}>
                          {selectedInstructor ? selectedInstructor.name : 'Nobody yet'}
                        </span>
                        <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                      Days they are consistently available
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {DAYS_OF_WEEK.map(day => {
                        const active = availableDays.includes(day);
                        return (
                          <button
                            key={day}
                            type="button"
                            onClick={() => toggleDay(day)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                              active
                                ? 'bg-[#1865F2] text-white border-[#1865F2] shadow-2xs'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            {day}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                        Availability note
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Fridays, not before 4"
                        value={constraints}
                        onChange={e => setConstraints(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2]"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                        Follow-up date (Optional)
                      </label>
                      <input
                        type="date"
                        value={detailForm.followUpDate}
                        onChange={e => setDetailForm({ ...detailForm, followUpDate: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2] cursor-pointer"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setIsDeleteConfirmOpen(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-600 hover:text-rose-700 cursor-pointer"
                      title="For test entries and duplicates. Their history goes too. Admins only."
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete this family for good
                    </button>

                    <Button type="submit" size="sm" disabled={isSavingDetails} className="inline-flex items-center gap-1.5 text-xs">
                      {isSavingDetails ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                      {isSavingDetails ? 'Saving...' : 'Save details'}
                    </Button>
                  </div>
                </form>

                {/* 4. Classes that fit */}
                <div className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200/80 space-y-3">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#1865F2]" />
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                      Classes that fit
                    </h4>
                  </div>
                  {matchingClasses.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {matchingClasses.slice(0, 6).map(cls => (
                        <div key={cls.class_id} className="p-3 bg-white rounded-xl border border-slate-200/80 flex items-center justify-between gap-2 text-xs">
                          <div className="min-w-0">
                            <span className="font-bold text-slate-900 block truncate">
                              {cls.class_name || cls.belt_level || 'Belt Class'}
                            </span>
                            <span className="text-slate-500 font-medium block truncate">
                              {cls.day_of_week || 'Weekly'} {cls.start_time ? `· ${cls.start_time}` : ''} {cls.end_time ? `– ${cls.end_time}` : ''}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setIsBookingOpen(true)}
                            className="text-[11px] font-bold text-[#1865F2] hover:underline shrink-0 cursor-pointer"
                          >
                            Reserve
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">No campus belt classes found yet for this location.</p>
                  )}
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Any of these can host a trial. Close line from the Ops Manual:{' '}
                    <span className="italic text-slate-700 font-medium">
                      &ldquo;The next available class that fits your child is [day] at [time]. Would you like me to reserve that spot?&rdquo;
                    </span>
                  </p>
                </div>

                {/* 5. History */}
                <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs space-y-2.5">
                  <div className="flex items-center gap-2">
                    <History className="w-4 h-4 text-slate-600" />
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                      History
                    </h4>
                  </div>
                  <div className="space-y-1.5 text-xs text-slate-600">
                    {profile.created_at && (
                      <div>
                        <span className="font-semibold text-slate-800">
                          {new Date(profile.created_at).toLocaleString('en-US', {
                            weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'
                          })}
                        </span>
                        {' · '}created: Lead record added ({profile.lead_source || 'Manual Intake'})
                      </div>
                    )}
                    {(profile.internal_notes || []).slice(0, 5).map(n => (
                      <div key={n.note_id}>
                        <span className="font-semibold text-slate-800">
                          {n.created_at ? new Date(n.created_at).toLocaleString('en-US', {
                            weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'
                          }) : 'Note'}
                        </span>
                        {' · '}{n.category || 'Note'}: {n.content}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
          </>
        )}
      </div>

      {/* Sub-modals */}
      {isBookingOpen && (
        <TrialBookingModal
          isOpen={isBookingOpen}
          onClose={() => setIsBookingOpen(false)}
          family={profile}
          onSuccess={() => {
            loadProfile();
            onUpdated?.();
          }}
        />
      )}

      <AlertConfirmModal
        isOpen={isDeleteConfirmOpen}
        onClose={() => setIsDeleteConfirmOpen(false)}
        onConfirm={handleDeleteFamily}
        title="Delete this family for good?"
        message={`Are you sure you want to permanently delete ${profile?.parent_name || 'this family'} and their lead history?`}
        confirmText={isDeletingFamily ? 'Deleting...' : 'Delete'}
        variant="danger"
      />

      <Modal
        isOpen={Boolean(staffPickerTarget)}
        onClose={() => {
          setStaffPickerTarget(null);
          setStaffSearch('');
        }}
        title={staffPickerTarget === 'instructor' ? 'Search Trial Instructor' : 'Search Lead Owner (Sales)'}
        subtitle={
          staffPickerTarget === 'instructor'
            ? 'Find and select the instructor for this family.'
            : 'Find and select the sales staff member driving this lead.'
        }
        size="full"
        zIndex={200}
        icon={Users}
      >
        <div className="space-y-4">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-gray-400" />
            </div>
            <input
              type="text"
              autoFocus
              placeholder="Search staff by name, email, or role..."
              value={staffSearch}
              onChange={(e) => setStaffSearch(e.target.value)}
              className="block w-full pl-10 pr-4 py-2.5 bg-white border border-gray-300 rounded-xl text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1865F2]/20 focus:border-[#1865F2] transition-all shadow-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {STAFF_ROLE_FILTERS.map(roleOpt => {
              const isActive = staffRoleFilter === roleOpt.id;
              return (
                <button
                  key={roleOpt.id}
                  type="button"
                  onClick={() => setStaffRoleFilter(roleOpt.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#1865F2] text-white border-[#1865F2] shadow-2xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {roleOpt.label}
                </button>
              );
            })}
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl min-h-[calc(100vh-320px)] max-h-[calc(100vh-320px)] overflow-y-auto p-2 shadow-inner">
            {filteredStaffList.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-gray-500 min-h-[300px]">
                <Users className="w-10 h-10 mb-3 text-slate-300" />
                <p className="text-sm font-semibold text-slate-600">No staff members found.</p>
                <p className="text-xs text-slate-400 mt-1 max-w-sm text-center">
                  Try adjusting your search terms or role filter.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 p-1">
                {filteredStaffList.map((person) => {
                  const activeId = staffPickerTarget === 'instructor' ? detailForm.instructorId : detailForm.ownerId;
                  const isCurrent = String(activeId) === String(person.id);
                  return (
                    <div
                      key={person.id}
                      className={`group bg-white border p-3.5 rounded-xl shadow-sm hover:shadow-md hover:border-[#1865F2] hover:ring-1 hover:ring-[#1865F2]/20 transition-all flex flex-col justify-between h-full gap-3 ${
                        isCurrent ? 'border-[#1865F2] ring-1 ring-[#1865F2]/20' : 'border-slate-200'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-50 to-slate-50 border border-blue-100 flex items-center justify-center shrink-0 shadow-sm">
                          <User className="w-5 h-5 text-[#1865F2]" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h4 className="text-[14px] font-extrabold text-slate-800 truncate leading-snug">
                            {person.name}
                          </h4>
                          {person.email && (
                            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium truncate mt-0.5">
                              <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                              <span className="truncate">{person.email}</span>
                            </div>
                          )}
                          {person.role && (
                            <div className="text-[11px] text-slate-400 font-medium capitalize mt-0.5">
                              {String(person.role).replace(/_/g, ' ')}
                            </div>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setDetailForm(prev =>
                            staffPickerTarget === 'instructor'
                              ? { ...prev, instructorId: person.id }
                              : { ...prev, ownerId: person.id }
                          );
                          setStaffPickerTarget(null);
                          setStaffSearch('');
                        }}
                        className={`w-full flex items-center justify-center gap-2 py-1.5 px-4 border text-xs font-bold rounded-lg transition-all shadow-sm cursor-pointer ${
                          isCurrent
                            ? 'bg-[#1865F2] border-[#1865F2] text-white'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-[#1865F2] hover:border-[#1865F2] hover:text-white'
                        }`}
                      >
                        {isCurrent ? 'Selected' : 'Select'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-between items-center pt-4 mt-2 border-t border-slate-100">
          <Button
            variant="ghost"
            onClick={() => {
              setDetailForm(prev =>
                staffPickerTarget === 'instructor'
                  ? { ...prev, instructorId: '' }
                  : { ...prev, ownerId: '' }
              );
              setStaffPickerTarget(null);
              setStaffSearch('');
            }}
          >
            Leave Unassigned
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setStaffPickerTarget(null);
              setStaffSearch('');
            }}
          >
            Cancel
          </Button>
        </div>
      </Modal>

    </Modal>
  );
}
