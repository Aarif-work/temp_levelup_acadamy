import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  X,
  Mail,
  Calendar,
  Clock,
  MapPin,
  UserCheck,
  Check,
  Search,
  Sparkles,
  Loader2,
  Tent,
  Award,
  GraduationCap,
  AlertCircle
} from 'lucide-react';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import { teacherService } from '../services/teachersApi';
import { isClassActive } from '../../schedule/utils/scheduleUtils';

export default function TeacherAssignModal({
  isOpen,
  onClose,
  scheduleItem,
  availableTeachers = [],
  onAssignmentSaved
}) {
  const [selectedTeacherIds, setSelectedTeacherIds] = useState(() => {
    return scheduleItem?.teacher_ids || [];
  });
  const sendEmail = false;
  const [searchTeacher, setSearchTeacher] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Filter teachers by search query and campus match
  const filteredTeachers = useMemo(() => {
    let list = availableTeachers || [];
    if (scheduleItem?.campus_id) {
      const cid = String(scheduleItem.campus_id);
      list = list.filter(t => {
        const tCampuses = (t.campus_ids || []).map(String);
        return tCampuses.length === 0 || tCampuses.includes(cid);
      });
    }
    if (searchTeacher.trim()) {
      const q = searchTeacher.toLowerCase();
      list = list.filter(t => 
        (t.name || t.admin_name || '').toLowerCase().includes(q) ||
        (t.email || t.admin_email || '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [availableTeachers, scheduleItem, searchTeacher]);

  if (!scheduleItem) return null;

  const isClassCompleted = !isClassActive(scheduleItem);

  const toggleTeacher = (teacherId) => {
    if (isClassCompleted) return;
    setSelectedTeacherIds(prev => {
      const idStr = String(teacherId);
      if (prev.includes(idStr)) {
        return prev.filter(id => id !== idStr);
      } else {
        return [...prev, idStr];
      }
    });
  };

  const handleSave = async () => {
    if (isClassCompleted) {
      setErrorMessage('This class is completed. Completed classes cannot be assigned.');
      return;
    }
    setIsSaving(true);
    setErrorMessage('');
    try {
      await teacherService.assignSchedule({
        program_type: scheduleItem.program_key || scheduleItem.program_type?.toLowerCase(),
        class_id: scheduleItem.class_id,
        teacher_ids: selectedTeacherIds,
        send_email: sendEmail
      });

      setSaveSuccess(true);
      setTimeout(() => {
        if (onAssignmentSaved) {
          onAssignmentSaved();
        }
        onClose();
      }, 700);
    } catch (err) {
      console.error('Failed to update teacher assignment:', err);
      setErrorMessage(err?.response?.data?.detail || err?.message || 'Failed to update schedule assignment');
    } finally {
      setIsSaving(false);
    }
  };

  const getTrackTheme = () => {
    const key = (scheduleItem.program_key || '').toLowerCase();
    if (key.includes('camp')) {
      return {
        badgeBg: 'bg-amber-50 text-amber-700 border-amber-200',
        calendarBg: 'bg-gradient-to-br from-amber-500 to-orange-600',
        accentColor: '#ea580c'
      };
    }
    if (key.includes('belt')) {
      return {
        badgeBg: 'bg-indigo-50 text-indigo-700 border-indigo-200',
        calendarBg: 'bg-gradient-to-br from-indigo-500 to-purple-600',
        accentColor: '#6366f1'
      };
    }
    return {
      badgeBg: 'bg-teal-50 text-teal-700 border-teal-200',
      calendarBg: 'bg-gradient-to-br from-teal-500 to-emerald-600',
      accentColor: '#0d9488'
    };
  };

  const theme = getTrackTheme();
  const progKey = (scheduleItem.program_key || '').toLowerCase();

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg">
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${theme.badgeBg}`}>
                {progKey.includes('camp') ? (
                  <Tent className="w-3 h-3" />
                ) : progKey.includes('belt') ? (
                  <Award className="w-3 h-3" />
                ) : (
                  <GraduationCap className="w-3 h-3" />
                )}
                {scheduleItem.program_type}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                <MapPin className="w-3 h-3 text-slate-400" />
                {scheduleItem.campus_name || 'Campus'}
              </span>
            </div>
            <h3 className="text-xl font-bold text-slate-900 tracking-tight">
              {scheduleItem.name || scheduleItem.title}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Schedule Summary Card */}
        <div className="bg-slate-50/80 rounded-2xl p-4 border border-slate-200/70 space-y-2.5 text-xs text-slate-600">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-600 shrink-0" />
              <div>
                <span className="font-semibold text-slate-700 block">Dates:</span>
                <span>{scheduleItem.start_date || 'Ongoing'} {scheduleItem.end_date ? `to ${scheduleItem.end_date}` : ''}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-600 shrink-0" />
              <div>
                <span className="font-semibold text-slate-700 block">Schedule:</span>
                <span>{scheduleItem.schedule_display || `${scheduleItem.start_time} - ${scheduleItem.end_time}`}</span>
              </div>
            </div>
          </div>
          {scheduleItem.details && (
            <div className="pt-2 border-t border-slate-200/50 text-[11px] text-slate-500">
              <span className="font-semibold text-slate-700">Track Detail:</span> {scheduleItem.details}
            </div>
          )}
        </div>

        {/* Teacher Selection Section */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
              Assign Instructor(s) ({selectedTeacherIds.length} Selected)
            </label>
            <span className="text-[11px] text-slate-500">
              Click to toggle selection
            </span>
          </div>

          {/* Search Teacher Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search teacher by name or email..."
              value={searchTeacher}
              onChange={(e) => setSearchTeacher(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            />
          </div>

          {/* Teachers List */}
          <div className="max-h-56 overflow-y-auto space-y-1.5 custom-scrollbar pr-1">
            {filteredTeachers.length === 0 ? (
              <div className="text-center py-6 text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                No active instructors found matching the criteria.
              </div>
            ) : (
              filteredTeachers.map((teacher) => {
                const tid = String(teacher.teacher_id || teacher.admin_id || teacher.id);
                const isSelected = selectedTeacherIds.includes(tid);
                const name = teacher.name || teacher.admin_name || 'Instructor';
                const email = teacher.email || teacher.admin_email || '';

                return (
                  <motion.div
                    key={tid}
                    whileTap={{ scale: 0.99 }}
                    onClick={() => toggleTeacher(tid)}
                    className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all duration-150 ${
                      isSelected
                        ? 'bg-blue-50/80 border-blue-300 text-blue-900 shadow-sm shadow-blue-100'
                        : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                        isSelected ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-xs text-slate-900 truncate">
                          {name}
                        </div>
                        {email && (
                          <div className="text-[11px] text-slate-400 truncate">
                            {email}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0 pl-2">
                      <div className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors ${
                        isSelected
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'border-slate-300 bg-white'
                      }`}>
                        {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </div>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        </div>

        {/* Automated Calendar Notification Email Callout (Paused) */}
        <div className="bg-slate-50/80 rounded-2xl p-4 border border-slate-200/80 flex items-start gap-3">
          <div className="p-2 bg-slate-200 text-slate-600 rounded-xl shadow-sm shrink-0">
            <Mail className="w-4 h-4" />
          </div>
          <div className="space-y-1 flex-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-slate-500" />
                Teacher Assignment Email Notification
              </span>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-slate-200/80 text-slate-600 uppercase tracking-wide">
                Stopped
              </span>
            </div>
            <p className="text-[11.5px] text-slate-500 leading-relaxed">
              Email notifications are currently stopped. Teachers will be assigned and saved without dispatching emails.
            </p>
          </div>
        </div>

        {/* Completed Class Notice */}
        {isClassCompleted && (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>This class is completed. Completed classes cannot be assigned.</span>
          </div>
        )}

        {/* Error message */}
        {errorMessage && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">
            {errorMessage}
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isSaving}
          >
            Cancel
          </Button>

          <Button
            variant="primary"
            onClick={handleSave}
            disabled={isSaving || saveSuccess || isClassCompleted}
            className="min-w-[130px] justify-center disabled:opacity-50"
          >
            {isSaving ? (
              <span className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                Saving...
              </span>
            ) : saveSuccess ? (
              <span className="flex items-center gap-1.5 text-white">
                <Check className="w-4 h-4" />
                Saved!
              </span>
            ) : isClassCompleted ? (
              <span className="flex items-center gap-1.5 text-slate-400">
                Class Completed
              </span>
            ) : (
              <span className="flex items-center gap-1.5">
                <UserCheck className="w-4 h-4" />
                Save Assignment
              </span>
            )}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
