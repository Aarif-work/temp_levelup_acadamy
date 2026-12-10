import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, Check, User, Phone, Mail, GraduationCap,
  Calendar, Clock, ChevronDown, ExternalLink, Sparkles
} from 'lucide-react';
import api from '../../../utils/api';

const LEAD_STAGES = [
  'New Lead',
  'Contacted',
  'Trial Booked',
  'Trial Attended',
  'No Show',
  'Follow-up Required',
  'Enrollment Pending',
  'Enrolled',
  'Lost',
  'Inactive',
  'Dead Lead'
];

const PROGRAMS = [
  'Camp',
  'Belt Program',
  'Partnership',
  'Free Trial Class',
  'Other'
];

export default function EditLeadModal({
  isOpen,
  onClose,
  lead,
  onSuccess,
  onOpenProfile
}) {
  const [formData, setFormData] = useState({
    parentName: '',
    parentPhone: '',
    parentEmail: '',
    studentName: '',
    studentAge: '',
    program: 'Belt Program',
    stage: 'New Lead',
    notes: '',
    reminderDate: '',
  });

  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [reminderPreset, setReminderPreset] = useState(null);

  // Populate form when lead changes or modal opens
  useEffect(() => {
    if (lead && isOpen) {
      /* eslint-disable react-hooks/set-state-in-effect */
      const studentNameVal = lead.student_names || lead.student_name || (Array.isArray(lead.students) && lead.students[0]?.name) || '';
      const studentAgeVal = lead.student_ages || lead.student_age || (Array.isArray(lead.students) && lead.students[0]?.age) || '';

      const reminderVal = lead.reminder_date || lead.action_due_date || '';
      let formattedReminder = '';
      if (reminderVal) {
        try {
          const dateObj = new Date(reminderVal);
          if (!isNaN(dateObj.getTime())) {
            const tzOffset = dateObj.getTimezoneOffset() * 60000;
            formattedReminder = new Date(dateObj.getTime() - tzOffset).toISOString().slice(0, 16);
          }
        } catch {
          formattedReminder = '';
        }
      }

      setFormData({
        parentName: lead.parent_name || lead.family_name || '',
        parentPhone: lead.parent_phone || '',
        parentEmail: lead.parent_email || '',
        studentName: studentNameVal,
        studentAge: studentAgeVal !== null && studentAgeVal !== undefined ? String(studentAgeVal) : '',
        program: lead.interested_program || 'Belt Program',
        stage: lead.current_stage || lead.status || 'New Lead',
        notes: lead.notes || lead.internal_notes || '',
        reminderDate: formattedReminder,
      });
      setReminderPreset(formattedReminder ? 'custom' : null);
      setErrorMessage('');
      /* eslint-enable react-hooks/set-state-in-effect */
    }
  }, [lead, isOpen]);

  const handlePresetClick = (presetType, daysOffset = null, monthsOffset = null) => {
    setReminderPreset(presetType);
    if (presetType === 'custom') {
      if (!formData.reminderDate) {
        const d = new Date();
        d.setDate(d.getDate() + 1);
        d.setHours(10, 0, 0, 0);
        const tzOffset = d.getTimezoneOffset() * 60000;
        const formatted = new Date(d.getTime() - tzOffset).toISOString().slice(0, 16);
        setFormData(prev => ({ ...prev, reminderDate: formatted }));
      }
      return;
    }

    const d = new Date();
    d.setHours(10, 0, 0, 0);

    if (daysOffset) {
      d.setDate(d.getDate() + daysOffset);
    } else if (monthsOffset) {
      d.setMonth(d.getMonth() + monthsOffset);
    }

    const tzOffset = d.getTimezoneOffset() * 60000;
    const formatted = new Date(d.getTime() - tzOffset).toISOString().slice(0, 16);
    setFormData(prev => ({ ...prev, reminderDate: formatted }));
  };

  if (!isOpen || !lead) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!formData.parentName.trim()) {
      setErrorMessage('Parent name is required.');
      return;
    }
    if (!formData.parentPhone.trim()) {
      setErrorMessage('Parent phone is required.');
      return;
    }
    if (!formData.studentName.trim()) {
      setErrorMessage('Student name is required.');
      return;
    }

    setIsSaving(true);
    try {
      const targetId = lead.lead_id || lead.id || lead.student_id;
      const payload = {
        id: targetId,
        lead_id: lead.lead_id || targetId,
        student_id: lead.student_id || (Array.isArray(lead.students) && lead.students[0]?.id) || null,
        campus_id: lead.campus_id,
        parent_name: formData.parentName.trim(),
        parent_phone: formData.parentPhone.trim(),
        parent_email: formData.parentEmail.trim() || null,
        student_name: formData.studentName.trim(),
        status: formData.stage,
        notes: formData.notes.trim() || null,
        reminder_date: formData.reminderDate ? new Date(formData.reminderDate).toISOString() : null,
      };

      // 1. Update Lead outreach & tracking record
      await api.post('/leads/upsert', payload);

      // 2. If real parent record exists, update Parent table
      const hasRealParentId =
        lead.parent_id &&
        !String(lead.parent_id).startsWith('lead_') &&
        !String(lead.parent_id).startsWith('student_');
      if (hasRealParentId) {
        try {
          await api.put(`/parents/${lead.parent_id}`, {
            name: formData.parentName.trim(),
            phone: formData.parentPhone.trim(),
            email: formData.parentEmail.trim() || null,
          });
        } catch (err) {
          console.warn('Parent record update notice:', err);
        }
      }

      // 3. If stage changed on a real parent, update family stage
      if (hasRealParentId && formData.stage) {
        try {
          await api.patch(`/family-leads/parents/${lead.parent_id}/stage`, {
            stage: formData.stage
          });
        } catch (err) {
          console.warn('Stage transition notice:', err);
        }
      }

      onSuccess?.();
      window.dispatchEvent(new CustomEvent('status-board:refresh'));
      onClose();
    } catch (err) {
      console.error('Failed to update lead:', err);
      setErrorMessage(err.response?.data?.detail || err.message || 'Failed to update lead. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-4 md:p-5 overflow-hidden">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
        />

        {/* Modal Container: Near Fullscreen with small balanced gaps on all 4 sides */}
        <motion.div
          initial={{ opacity: 0, scale: 0.97, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97, y: 10 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className="relative w-full h-full max-w-7xl 2xl:max-w-[1600px] bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col z-10"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 sm:px-8 py-4.5 border-b border-slate-100 bg-slate-50/70 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#1865F2]/10 text-[#1865F2] flex items-center justify-center font-bold">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="text-base sm:text-lg font-bold text-slate-900">Edit Lead Details</h2>
                  {(lead.campus_name || lead.campus) && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold border border-slate-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      {lead.campus_name || lead.campus}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">Update contact info, student information, pipeline stage, and follow-up</p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form Content - 2 Column Responsive Layout */}
          <form onSubmit={handleSubmit} id="edit-lead-form" className="flex-1 overflow-y-auto p-6 sm:p-8">
            {errorMessage && (
              <div className="mb-6 p-3.5 bg-red-50 border border-red-200 rounded-2xl text-xs text-red-600 font-semibold">
                {errorMessage}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-start">
              {/* Column 1: Parent & Student */}
              <div className="space-y-6">
                {/* Parent Card */}
                <div className="bg-slate-50/60 border border-slate-200/80 rounded-2xl p-5 space-y-4 shadow-2xs">
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-200/70">
                    <User className="w-4 h-4 text-[#1865F2]" />
                    <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Parent Contact</h3>
                  </div>

                  <div className="space-y-3.5">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                        Parent Full Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.parentName}
                        onChange={(e) => setFormData({ ...formData, parentName: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2] focus:ring-2 focus:ring-[#1865F2]/10 transition-all placeholder:text-slate-400"
                        placeholder="e.g. John Doe"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                          Phone Number <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                          <input
                            type="tel"
                            required
                            value={formData.parentPhone}
                            onChange={(e) => setFormData({ ...formData, parentPhone: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2] focus:ring-2 focus:ring-[#1865F2]/10 transition-all placeholder:text-slate-400"
                            placeholder="(425) 555-0199"
                          />
                          <Phone className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-3 pointer-events-none" />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                          Email Address
                        </label>
                        <div className="relative">
                          <input
                            type="email"
                            value={formData.parentEmail}
                            onChange={(e) => setFormData({ ...formData, parentEmail: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2] focus:ring-2 focus:ring-[#1865F2]/10 transition-all placeholder:text-slate-400"
                            placeholder="parent@example.com"
                          />
                          <Mail className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-3 pointer-events-none" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Student Card */}
                <div className="bg-slate-50/60 border border-slate-200/80 rounded-2xl p-5 space-y-4 shadow-2xs">
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-200/70">
                    <GraduationCap className="w-4 h-4 text-purple-600" />
                    <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Student & Program</h3>
                  </div>

                  <div className="space-y-3.5">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                      <div className="sm:col-span-2 space-y-1.5">
                        <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                          Student Full Name <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.studentName}
                          onChange={(e) => setFormData({ ...formData, studentName: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2] focus:ring-2 focus:ring-[#1865F2]/10 transition-all placeholder:text-slate-400"
                          placeholder="e.g. Leo Doe"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                          Age / Grade
                        </label>
                        <input
                          type="text"
                          value={formData.studentAge}
                          onChange={(e) => setFormData({ ...formData, studentAge: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2] focus:ring-2 focus:ring-[#1865F2]/10 transition-all placeholder:text-slate-400"
                          placeholder="e.g. 9"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                        Interested Program
                      </label>
                      <div className="relative">
                        <select
                          value={formData.program}
                          onChange={(e) => setFormData({ ...formData, program: e.target.value })}
                          className="w-full appearance-none px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2] focus:ring-2 focus:ring-[#1865F2]/10 transition-all pr-9 cursor-pointer"
                        >
                          {PROGRAMS.map((prog) => (
                            <option key={prog} value={prog}>{prog}</option>
                          ))}
                        </select>
                        <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-3 pointer-events-none" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Column 2: Pipeline, Reminder & Notes */}
              <div className="space-y-6">
                {/* Stage & Follow-Up Card */}
                <div className="bg-slate-50/60 border border-slate-200/80 rounded-2xl p-5 space-y-4 shadow-2xs">
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-200/70">
                    <Calendar className="w-4 h-4 text-indigo-600" />
                    <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Pipeline Stage & Follow-Up</h3>
                  </div>

                  <div className="space-y-3.5">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                        Current Stage
                      </label>
                      <div className="relative">
                        <select
                          value={formData.stage}
                          onChange={(e) => setFormData({ ...formData, stage: e.target.value })}
                          className="w-full appearance-none px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2] focus:ring-2 focus:ring-[#1865F2]/10 transition-all pr-9 cursor-pointer"
                        >
                          {LEAD_STAGES.map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                        <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-3 pointer-events-none" />
                      </div>
                    </div>

                    <div className="space-y-2 pt-1">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                          Reminder Due Date
                        </label>
                        {formData.reminderDate && (
                          <button
                            type="button"
                            onClick={() => {
                              setReminderPreset(null);
                              setFormData(prev => ({ ...prev, reminderDate: '' }));
                            }}
                            className="text-[11px] font-bold text-slate-400 hover:text-red-500 transition-colors cursor-pointer"
                          >
                            Clear Date
                          </button>
                        )}
                      </div>

                      {/* Quick Preset Buttons */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {[
                          { id: '1week', label: '1 Week Later', days: 7 },
                          { id: '14days', label: '14 Days Later', days: 14 },
                          { id: '1month', label: '1 Month Later', months: 1 },
                          { id: 'custom', label: 'Custom Range' },
                        ].map((preset) => {
                          const isActive = reminderPreset === preset.id;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => handlePresetClick(preset.id, preset.days, preset.months)}
                              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer border ${
                                isActive
                                  ? 'bg-[#1865F2] text-white border-[#1865F2] shadow-xs'
                                  : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200 hover:border-slate-300'
                              }`}
                            >
                              {preset.id === 'custom' ? (
                                <Calendar className="w-3.5 h-3.5 shrink-0" />
                              ) : (
                                <Clock className="w-3.5 h-3.5 shrink-0" />
                              )}
                              <span className="whitespace-nowrap">{preset.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      {/* Datetime Input */}
                      <div className="pt-1">
                        <input
                          type="datetime-local"
                          value={formData.reminderDate}
                          onChange={(e) => {
                            setReminderPreset('custom');
                            setFormData({ ...formData, reminderDate: e.target.value });
                          }}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2] focus:ring-2 focus:ring-[#1865F2]/10 transition-all cursor-pointer"
                        />
                      </div>

                      {formData.reminderDate && (
                        <p className="text-[11px] text-slate-500 font-medium">
                          Scheduled for:{' '}
                          <span className="font-bold text-[#1865F2]">
                            {new Date(formData.reminderDate).toLocaleString('en-US', {
                              weekday: 'short',
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                              hour: 'numeric',
                              minute: '2-digit'
                            })}
                          </span>
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Internal Notes Card */}
                <div className="bg-slate-50/60 border border-slate-200/80 rounded-2xl p-5 space-y-3.5 shadow-2xs">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200/70">
                    <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Internal Notes & Context</h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-200/70 text-slate-600">Private</span>
                  </div>
                  <textarea
                    rows={4}
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:border-[#1865F2] focus:ring-2 focus:ring-[#1865F2]/10 transition-all placeholder:text-slate-400 resize-none"
                    placeholder="Enter notes about interactions, student interests, follow-up plans, or parent concerns…"
                  />
                </div>
              </div>
            </div>
          </form>

          {/* Fixed Sticky Footer */}
          <div className="px-6 sm:px-8 py-4 border-t border-slate-100 bg-slate-50/90 backdrop-blur-xs flex items-center justify-between gap-3 shrink-0">
            {onOpenProfile ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenProfile(lead.parent_id);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1865F2] hover:underline cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Full Dossier</span>
              </button>
            ) : <div />}

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="edit-lead-form"
                disabled={isSaving}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#1865F2] hover:bg-blue-600 text-white text-xs font-bold shadow-md shadow-[#1865F2]/20 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
              >
                {isSaving ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Saving…</span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4 stroke-[2.5]" />
                    <span>Save Changes</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
