import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Check, Calendar, Clock } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { Select } from '../../../components/ui/Select';
import { useLeadsStore } from '../../../store/leads/useLeadsStore';

export default function LeadModal({ isOpen, onClose, lead }) {
  const { upsertLead } = useLeadsStore();
  const [isSaving, setIsSaving] = useState(false);

  const [formData, setFormData] = useState({
    studentName: '',
    parentName: '',
    parentEmail: '',
    parentPhone: '',
    status: 'Not Contacted',
    notes: '',
    reminderDate: ''
  });
  const [reminderPreset, setReminderPreset] = useState(null);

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

  useEffect(() => {
    if (lead) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFormData({
        studentName: lead.student_name || lead.studentName || '',
        parentName: lead.parent_name || lead.parentName || '',
        parentEmail: lead.parent_email || lead.parentEmail || '',
        parentPhone: lead.parent_phone || lead.parentPhone || '',
        status: lead.status || 'Not Contacted',
        notes: lead.notes || '',
        reminderDate: (lead.reminder_date || lead.reminderDate) ? new Date(lead.reminder_date || lead.reminderDate).toISOString().slice(0, 16) : ''
      });
    } else {
      setFormData({
        studentName: '',
        parentName: '',
        parentEmail: '',
        parentPhone: '',
        status: 'Not Contacted',
        notes: '',
        reminderDate: ''
      });
    }
  }, [lead, isOpen]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const payload = {
        id: lead?.id,
        lead_id: lead?.lead_id,
        student_id: lead?.student_id || lead?.id,
        campus_id: lead?.campus_id,
        student_name: formData.studentName,
        parent_name: formData.parentName,
        parent_email: formData.parentEmail,
        parent_phone: formData.parentPhone,
        status: formData.status,
        notes: formData.notes,
        reminder_date: formData.reminderDate ? new Date(formData.reminderDate).toISOString() : null
      };

      await upsertLead(payload);
      onClose();
    } catch (err) {
      console.error('Failed to save lead:', err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div key="modal-backdrop" className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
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
            className="relative w-full max-w-2xl bg-white rounded-[24px] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
              <div>
                <h2 className="text-[20px] font-black tracking-tight text-slate-800">
                  {lead ? 'Edit Engagement' : 'Log Engagement'}
                </h2>
                <p className="text-xs font-medium text-slate-500 mt-0.5">
                  Record call logs, emails, and set follow-up reminders
                </p>
              </div>
              <button 
                onClick={onClose}
                className="w-8 h-8 flex items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Student Info */}
                <div className="space-y-4">
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 tracking-wider uppercase mb-1.5 block">Student Name</label>
                    <input 
                      type="text"
                      className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200 text-[13px] font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2] focus:ring-1 focus:ring-[#1865F2]"
                      value={formData.studentName}
                      onChange={e => setFormData({...formData, studentName: e.target.value})}
                      placeholder="e.g. John Doe"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 tracking-wider uppercase mb-1.5 block">Parent Name</label>
                    <input 
                      type="text"
                      className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200 text-[13px] font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2] focus:ring-1 focus:ring-[#1865F2]"
                      value={formData.parentName}
                      onChange={e => setFormData({...formData, parentName: e.target.value})}
                      placeholder="e.g. Jane Doe"
                    />
                  </div>
                </div>

                {/* Contact Info */}
                <div className="space-y-4">
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 tracking-wider uppercase mb-1.5 block">Parent Email</label>
                    <input 
                      type="email"
                      className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200 text-[13px] font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2] focus:ring-1 focus:ring-[#1865F2]"
                      value={formData.parentEmail}
                      onChange={e => setFormData({...formData, parentEmail: e.target.value})}
                      placeholder="e.g. jane@example.com"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 tracking-wider uppercase mb-1.5 block">Parent Phone</label>
                    <input 
                      type="tel"
                      className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200 text-[13px] font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2] focus:ring-1 focus:ring-[#1865F2]"
                      value={formData.parentPhone}
                      onChange={e => setFormData({...formData, parentPhone: e.target.value})}
                      placeholder="e.g. +1 234 567 8900"
                    />
                  </div>
                </div>

                {/* Engagement details */}
                <div className="md:col-span-2 space-y-4 pt-4 border-t border-slate-100">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 tracking-wider uppercase mb-1.5 block">Status</label>
                      <Select 
                        value={formData.status}
                        onChange={e => setFormData({...formData, status: e.target.value})}
                        options={[
                          { value: 'Not Contacted', label: 'Not Contacted' },
                          { value: 'Needs Follow-up', label: 'Needs Follow-up' },
                          { value: 'No Answer', label: 'No Answer' },
                          { value: 'Contacted', label: 'Contacted' },
                          { value: 'Enrolled', label: 'Enrolled' },
                        ]}
                        buttonClassName="bg-slate-50/50"
                      />
                    </div>
                    
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-bold text-slate-500 tracking-wider uppercase block">Reminder Date & Time</label>
                        {formData.reminderDate && (
                          <button
                            type="button"
                            onClick={() => {
                              setReminderPreset(null);
                              setFormData(prev => ({ ...prev, reminderDate: '' }));
                            }}
                            className="text-[10px] font-bold text-slate-400 hover:text-red-500 transition-colors cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                      </div>

                      {/* Quick Presets */}
                      <div className="grid grid-cols-2 gap-1.5 pb-1">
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
                              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer border ${
                                isActive
                                  ? 'bg-[#1865F2] text-white border-[#1865F2] shadow-2xs'
                                  : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200'
                              }`}
                            >
                              {preset.id === 'custom' ? <Calendar className="w-3 h-3 shrink-0" /> : <Clock className="w-3 h-3 shrink-0" />}
                              <span className="whitespace-nowrap text-[11px]">{preset.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      <input 
                        type="datetime-local" 
                        value={formData.reminderDate}
                        onChange={e => {
                          setReminderPreset('custom');
                          setFormData({...formData, reminderDate: e.target.value});
                        }}
                        className="w-full px-3 py-2.5 rounded-xl bg-slate-50/50 border border-slate-200 focus:bg-white focus:ring-4 focus:ring-[#1865F2]/10 focus:border-[#1865F2] outline-none transition-all text-[13px] font-semibold text-slate-800 placeholder-slate-400 cursor-pointer"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-500 tracking-wider uppercase mb-1.5 block">Description / Notes</label>
                    <textarea 
                      rows={4}
                      value={formData.notes}
                      onChange={e => setFormData({...formData, notes: e.target.value})}
                      placeholder="e.g. Didn't pick up. Sent text, mail and voice message."
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-50/50 border border-slate-200 focus:bg-white focus:ring-4 focus:ring-[#1865F2]/10 focus:border-[#1865F2] outline-none transition-all text-[13px] font-semibold text-slate-800 placeholder-slate-400 resize-none"
                    />
                  </div>
                </div>

              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/80 backdrop-blur flex justify-end gap-3 rounded-b-[24px]">
              <Button 
                variant="outline"
                size="sm"
                onClick={onClose}
                className="border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 hover:border-slate-300 h-9 px-4"
              >
                Cancel
              </Button>
              <Button 
                variant="accent"
                size="sm"
                onClick={handleSave}
                icon={Check}
                disabled={isSaving}
                className="h-9 px-5"
              >
                {isSaving ? 'Saving...' : 'Save Log'}
              </Button>
            </div>

          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
