import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Calendar, Bell, Check, UserPlus } from 'lucide-react';
import { useTaskStore } from '../../../store/tasks/useTaskStore';
import { useAuthStore } from '../../../store/useAuthStore';
import AssigneeSearchModal from './AssigneeSearchModal';
import { Button } from '../../../components/ui/Button';
import { Select } from '../../../components/ui/Select';

const reminderDaysMap = {
  'On due date': 0,
  '1 day before': 1,
  '3 days before': 3,
  '7 days before (1 wk)': 7,
  '14 days before (2 wks)': 14,
  '30 days before (1 mo)': 30
};

const getDaysUntilDue = (dateStr) => {
  if (!dateStr) return 0;
  const [y, m, d] = dateStr.split('-');
  const due = new Date(y, m - 1, d);
  const now = new Date();
  due.setHours(0,0,0,0);
  now.setHours(0,0,0,0);
  const diffTime = due.getTime() - now.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

export default function CreateTaskModal() {
  const { campusId: urlCampusId } = useParams();
  const { isTaskModalOpen, closeTaskModal, taskToEdit, addTask, updateTask } = useTaskStore();
  const { user } = useAuthStore();
  const campusId = urlCampusId || sessionStorage.getItem('activeCampusId') || user?.campus_id || user?.campusId;
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    dueDate: new Date().toISOString().split('T')[0],
    status: 'To Do',
    assignees: ['me'],
    recurrence: 'One-time',
    reminders: ['1 day before']
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showAssigneeModal, setShowAssigneeModal] = useState(false);


  useEffect(() => {
    let newDueDate = new Date().toISOString().split('T')[0];
    let newReminders = ['1 day before'];

    if (taskToEdit) {
      newDueDate = taskToEdit.due_date ? taskToEdit.due_date.split('T')[0] : (taskToEdit.isNew ? newDueDate : '');
      newReminders = taskToEdit.isNew ? newReminders : (taskToEdit.reminders || []);
    }
    
    const daysUntilDue = getDaysUntilDue(newDueDate);
    const validReminders = newReminders.filter(r => daysUntilDue >= (reminderDaysMap[r] ?? 999));

    if (taskToEdit) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFormData({
        title: taskToEdit.title || '',
        description: taskToEdit.description || '',
        dueDate: newDueDate,
        status: taskToEdit.status || 'To Do',
        assignees: taskToEdit.assignees?.length > 0 ? taskToEdit.assignees : (
            taskToEdit.assigned_to ? (taskToEdit.assigned_to === 'me' ? ['me'] : [taskToEdit.assignee]) : ['me']
        ),
        recurrence: taskToEdit.recurrence || 'One-time',
        reminders: validReminders
      });
    } else {
      setFormData({
        title: '',
        description: '',
        dueDate: newDueDate,
        status: 'To Do',
        assignees: ['me'],
        recurrence: 'One-time',
        reminders: validReminders
      });
    }
    setErrors({});
  }, [taskToEdit, isTaskModalOpen]);

  const statuses = [
    { id: 'To Do', color: 'bg-blue-500', bg: 'bg-blue-50', border: 'border-blue-600', text: 'text-white', activeBg: 'bg-[#1865F2]' },
    { id: 'In Progress', color: 'bg-orange-500', bg: 'bg-slate-50', border: 'border-slate-200', text: 'text-white', activeBg: 'bg-orange-500' },
    { id: 'Blocked', color: 'bg-yellow-500', bg: 'bg-slate-50', border: 'border-slate-200', text: 'text-white', activeBg: 'bg-yellow-500' },
    { id: 'Completed', color: 'bg-emerald-500', bg: 'bg-slate-50', border: 'border-slate-200', text: 'text-white', activeBg: 'bg-emerald-500' }
  ];

  const remindersList = [
    'On due date', '1 day before', '3 days before', '7 days before (1 wk)', '14 days before (2 wks)', '30 days before (1 mo)'
  ];


  const toggleReminder = (r) => {
    setFormData(prev => ({
      ...prev,
      reminders: prev.reminders.includes(r) 
        ? prev.reminders.filter(x => x !== r)
        : [...prev.reminders, r]
    }));
  };

  const onClose = closeTaskModal;

  const handleCreate = async () => {
    const newErrors = {};
    if (!formData.title.trim()) {
      newErrors.title = 'Task title is required';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);
    try {
      const extractedAssignees = formData.assignees.map(a => a.admin_id || a.id || a);
      const assignedTo = extractedAssignees.length > 0 ? extractedAssignees[0] : null;

      const payload = {
        title: formData.title,
        description: formData.description,
        status: formData.status,
        due_date: formData.dueDate ? new Date(formData.dueDate).toISOString() : null,
        priority: 'Medium',
        assignees: extractedAssignees,
        assigned_to: assignedTo,
        recurrence: formData.recurrence || 'One-time',
        reminders: formData.reminders,
        campus_id: campusId && campusId !== 'all' ? campusId : null
      };

      if (taskToEdit && !taskToEdit.isNew) {
        await updateTask(taskToEdit.task_id || taskToEdit.id, payload);
      } else {
        await addTask(payload);
      }
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAutoFill = () => {
    setFormData({
      title: 'Auto-generated task ' + Math.floor(Math.random() * 1000),
      description: 'This is a test description generated automatically for local testing.',
      dueDate: new Date().toISOString().split('T')[0],
      status: 'To Do',
      assignees: ['me'],
      recurrence: 'One-time',
      reminders: ['7 days before (1 wk)']
    });
    setErrors({});
  };

  return (
    <AnimatePresence>
      {isTaskModalOpen && (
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
          className="relative w-full max-w-4xl bg-white rounded-[24px] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
            <div>
              <h2 className="text-[20px] font-black tracking-tight text-slate-800">{(taskToEdit && !taskToEdit.isNew) ? 'Edit Task' : 'Create new task'}</h2>
              <p className="text-xs font-medium text-slate-500 mt-0.5">{(taskToEdit && !taskToEdit.isNew) ? 'Update action item or deadline' : 'Add a new action item or deadline to any workspace'}</p>
            </div>
            <button 
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-50 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Body */}
          <div className="p-6 md:p-8 overflow-y-auto space-y-7 bg-[#FAFAFA]">
            
            {/* Title */}
            <div className="space-y-2">
              <label className="text-[11px] font-bold text-slate-600 tracking-wide uppercase flex items-center gap-2">
                Task Title <span className="text-red-500">*</span>
              </label>
              <input 
                type="text" 
                placeholder="What needs to be done?"
                value={formData.title}
                onChange={e => {
                  setFormData({...formData, title: e.target.value});
                  if (errors.title) setErrors({...errors, title: null});
                }}
                className={`w-full px-4 py-3.5 rounded-xl bg-white border shadow-sm focus:ring-4 outline-none transition-all text-[15px] font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-medium ${
                  errors.title 
                    ? 'border-red-300 focus:ring-red-500/10 focus:border-red-500' 
                    : 'border-slate-200 focus:ring-[#1865F2]/10 focus:border-[#1865F2]'
                }`}
              />
              {errors.title && <span className="text-[11px] text-red-500 font-bold mt-1.5 block">{errors.title}</span>}
            </div>

            {/* Description */}
            <div className="space-y-2">
              <label className="text-[11px] font-bold text-slate-600 tracking-wide uppercase">Description & Notes</label>
              <textarea 
                placeholder="Add details, requirements, portal links, or instructions..."
                rows={3}
                value={formData.description}
                onChange={e => setFormData({...formData, description: e.target.value})}
                className="w-full px-4 py-3.5 rounded-xl bg-white border border-slate-200 shadow-sm focus:ring-4 focus:ring-[#1865F2]/10 focus:border-[#1865F2] outline-none transition-all text-[14px] font-medium text-slate-700 placeholder:text-slate-400 resize-none"
              />
            </div>

            {/* Middle Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-2">
              
              {/* Left Column */}
              <div className="space-y-7">
                
                {/* Status */}
                <div className="space-y-3">
                  <label className="text-[11px] font-bold text-slate-600 tracking-wide uppercase">Status</label>
                  <div className="grid grid-cols-2 gap-2.5">
                    {statuses.map(s => {
                       const isSelected = formData.status === s.id;
                       return (
                         <button
                           key={s.id}
                           onClick={() => setFormData({...formData, status: s.id})}
                           className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-[13px] font-bold transition-all border ${
                             isSelected ? `${s.activeBg} ${s.text} border-transparent shadow-md shadow-${s.color.split('-')[1]}-500/20` : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-300 shadow-sm'
                           }`}
                         >
                          <div className={`w-2.5 h-2.5 rounded-full ${isSelected ? 'bg-white' : s.color}`} />
                          {s.id}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Assignee */}
                <div className="space-y-3">
                  <label className="text-[11px] font-bold text-slate-600 tracking-wide uppercase">Assignee</label>
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-bold transition-all border ${
                        formData.assignees.length === 0 ? 'bg-slate-800 text-white border-slate-800 shadow-md' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-300 shadow-sm'
                      }`}
                      onClick={() => setFormData({...formData, assignees: []})}
                    >
                      Unassigned
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData({...formData, assignees: ['me']})}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-bold transition-all border ${
                        formData.assignees.length === 1 && formData.assignees[0] === 'me' ? 'bg-[#1865F2] text-white border-[#1865F2] shadow-md shadow-blue-500/20' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-300 shadow-sm'
                      }`}
                    >
                      Assign to Me
                    </button>
                    
                    {formData.assignees.filter(a => typeof a === 'object').map((assignee, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-bold transition-all border bg-purple-600 text-white border-purple-600 shadow-md shadow-purple-500/20"
                      >
                        <UserPlus className="w-4 h-4 text-white/80" />
                        {assignee.name || assignee.admin_name}
                      </div>
                    ))}
                    
                    <button
                      type="button"
                      onClick={() => setShowAssigneeModal(true)}
                      className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-bold transition-all border bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-300 shadow-sm"
                    >
                      <UserPlus className="w-4 h-4 text-slate-400" />
                      Choose Person
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Column */}
              <div className="space-y-7">
                {/* Due Date */}
                <div className="space-y-3">
                  <label className="text-[11px] font-bold text-slate-600 tracking-wide uppercase">Due Date</label>
                  <div className="relative">
                    <input 
                      type="date" 
                      value={formData.dueDate}
                      onChange={e => {
                        const newDate = e.target.value;
                        const daysUntilDue = getDaysUntilDue(newDate);
                        const validReminders = formData.reminders.filter(r => daysUntilDue >= reminderDaysMap[r]);
                        setFormData({...formData, dueDate: newDate, reminders: validReminders});
                      }}
                      className="w-full px-4 py-3 pl-10 rounded-xl bg-white border border-slate-200 shadow-sm focus:ring-4 focus:ring-[#1865F2]/10 focus:border-[#1865F2] outline-none transition-all text-[14px] font-semibold text-slate-800"
                    />
                    <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                {/* Recurrence */}
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-slate-600 tracking-wide uppercase">Recurrence</label>
                  <Select 
                    value={formData.recurrence}
                    onChange={e => setFormData({...formData, recurrence: e.target.value})}
                    options={[
                      { value: 'One-time', label: 'One-time (No recurrence)' },
                      { value: 'Daily (Weekdays only / Mon-Fri)', label: 'Daily (Weekdays only: Mon - Fri)' },
                      { value: 'Daily (Every day / Mon-Sun)', label: 'Daily (Every day: Mon - Sun including weekends)' },
                      { value: 'Weekly', label: 'Weekly (Every 7 days)' },
                      { value: 'Monthly', label: 'Monthly (Same day each month)' }
                    ]}
                    buttonClassName="bg-white shadow-sm border border-slate-200 h-[46px] rounded-xl text-[14px] font-semibold"
                  />
                  {formData.recurrence === 'Daily (Weekdays only / Mon-Fri)' && (
                    <p className="text-[11px] font-semibold text-emerald-700 bg-emerald-50/80 px-3 py-1.5 rounded-lg border border-emerald-200/60 leading-tight">
                      ✓ Skips Saturday & Sunday. Friday tasks automatically rollover to Monday upon completion.
                    </p>
                  )}
                  {formData.recurrence === 'Daily (Every day / Mon-Sun)' && (
                    <p className="text-[11px] font-semibold text-blue-700 bg-blue-50/80 px-3 py-1.5 rounded-lg border border-blue-200/60 leading-tight">
                      ✓ Runs every day including Saturday and Sunday.
                    </p>
                  )}
                  {formData.recurrence === 'Weekly' && (
                    <p className="text-[11px] font-semibold text-indigo-700 bg-indigo-50/80 px-3 py-1.5 rounded-lg border border-indigo-200/60 leading-tight">
                      ✓ Repeats on the same day next week (+7 days).
                    </p>
                  )}
                  {formData.recurrence === 'Monthly' && (
                    <p className="text-[11px] font-semibold text-purple-700 bg-purple-50/80 px-3 py-1.5 rounded-lg border border-purple-200/60 leading-tight">
                      ✓ Repeats on the same calendar day next month (+1 month).
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Email Reminders */}
            <div className="space-y-3 pt-5 border-t border-slate-200/60">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold text-slate-600 tracking-wide uppercase flex items-center gap-1.5">
                  <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center">
                    <Bell className="w-3.5 h-3.5 text-blue-600" />
                  </div>
                  Email Reminders
                </label>
                <span className="text-[11px] font-medium text-slate-400 hidden sm:block">Dispatched via email to assignee before deadline</span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {remindersList.map(r => {
                  const isSelected = formData.reminders.includes(r);
                  const daysUntilDue = getDaysUntilDue(formData.dueDate);
                  const isDisabled = daysUntilDue < reminderDaysMap[r];
                  
                  return (
                    <button
                      key={r}
                      onClick={() => !isDisabled && toggleReminder(r)}
                      disabled={isDisabled}
                      className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-[12px] font-bold transition-all border ${
                        isDisabled
                          ? 'bg-slate-50 border-slate-100 text-slate-300 cursor-not-allowed'
                          : isSelected 
                            ? 'bg-[#1865F2] text-white border-[#1865F2] shadow-md shadow-blue-500/20' 
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-300 shadow-sm'
                      }`}
                    >
                      <Bell className={`w-3.5 h-3.5 ${isDisabled ? 'text-slate-300' : isSelected ? 'text-white' : 'text-slate-400'}`} />
                      {r}
                    </button>
                  )
                })}
              </div>
            </div>

          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/80 backdrop-blur flex justify-end gap-3 rounded-b-[24px]">
            {((import.meta.env.DEV || import.meta.env.MODE === 'testing') && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="mr-auto text-amber-600 hover:text-amber-700 hover:bg-amber-50 border border-amber-250 font-bold h-9 px-4"
                onClick={handleAutoFill}
              >
                Auto Fill (Dev)
              </Button>
            )}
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
              onClick={handleCreate}
              icon={isSubmitting ? null : Check}
              disabled={isSubmitting}
              className={`h-9 px-5 ${isSubmitting ? 'opacity-70 cursor-not-allowed' : ''}`}
            >
              {isSubmitting ? (
                <div className="flex items-center gap-2">
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {(taskToEdit && !taskToEdit.isNew) ? 'Saving...' : 'Creating...'}
                </div>
              ) : (
                (taskToEdit && !taskToEdit.isNew) ? 'Save Changes' : 'Create task'
              )}
            </Button>
          </div>

        </motion.div>
        </div>
      )}

      {/* Assignee Search Modal */}
      <AssigneeSearchModal 
        showModal={showAssigneeModal} 
        setShowModal={setShowAssigneeModal}
        isMultiSelect={true}
        selectedAssignees={formData.assignees}
        onSelectAssignee={(user) => {
          setFormData(prev => {
            const current = prev.assignees.filter(a => typeof a === 'object');
            const exists = current.find(a => (a.admin_id || a.id) === (user.admin_id || user.id));
            if (exists) {
              return { ...prev, assignees: current.filter(a => (a.admin_id || a.id) !== (user.admin_id || user.id)) };
            } else {
              return { ...prev, assignees: [...current, user] };
            }
          });
        }} 
      />
    </AnimatePresence>
  );
}

