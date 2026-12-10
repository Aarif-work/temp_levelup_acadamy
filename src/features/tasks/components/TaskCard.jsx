import { Check, Trash2, Pencil, Calendar, RotateCw } from 'lucide-react';
import { useTaskStore } from '../../../store/tasks/useTaskStore';

import AssigneeBadges from './AssigneeBadges';

const formatDueBadge = (dueDateStr) => {
  if (!dueDateStr) return null;
  const due = new Date(dueDateStr);
  const now = new Date();
  due.setHours(0, 0, 0, 0);
  now.setHours(0, 0, 0, 0);
  const diffDays = Math.round((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  
  const formatted = due.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  if (diffDays < 0) {
    return { text: `Overdue: ${formatted}`, cls: 'text-red-600' };
  } else if (diffDays === 0) {
    return { text: 'Due Today', cls: 'text-amber-600' };
  } else if (diffDays === 1) {
    return { text: 'Due Tomorrow', cls: 'text-blue-600' };
  }
  return { text: formatted, cls: 'text-slate-500' };
};

const formatRecurrence = (rec) => {
  if (!rec || rec === 'One-time') return null;
  if (rec.includes('Weekday') || rec.includes('Mon-Fri')) return 'Daily (Mon-Fri)';
  if (rec.includes('Every day') || rec.includes('Mon-Sun')) return 'Daily (7 days)';
  return rec;
};

const STATUS_CARD_THEMES = {
  'To Do': {
    card: 'border-blue-200/80 bg-gradient-to-br from-blue-50/70 via-white to-white hover:border-blue-300 hover:shadow-[0_8px_24px_rgba(37,99,235,0.10)]',
    corner: 'bg-gradient-to-bl from-blue-500/18 via-blue-300/10 to-transparent',
    strip: 'bg-gradient-to-r from-blue-500/80 via-blue-400/40 to-transparent',
  },
  'In Progress': {
    card: 'border-orange-200/80 bg-gradient-to-br from-orange-50/75 via-white to-white hover:border-orange-300 hover:shadow-[0_8px_24px_rgba(249,115,22,0.10)]',
    corner: 'bg-gradient-to-bl from-orange-500/18 via-orange-300/10 to-transparent',
    strip: 'bg-gradient-to-r from-orange-500/80 via-orange-400/40 to-transparent',
  },
  Blocked: {
    card: 'border-rose-200/90 bg-gradient-to-br from-rose-50/80 via-white to-white hover:border-rose-300 hover:shadow-[0_8px_24px_rgba(244,63,94,0.12)]',
    corner: 'bg-gradient-to-bl from-rose-500/20 via-rose-300/10 to-transparent',
    strip: 'bg-gradient-to-r from-rose-500/85 via-rose-400/40 to-transparent',
  },
  Completed: {
    card: 'border-emerald-200/90 bg-gradient-to-br from-emerald-50/80 via-white to-white hover:border-emerald-300 hover:shadow-[0_8px_24px_rgba(16,185,129,0.10)] opacity-90',
    corner: 'bg-gradient-to-bl from-emerald-500/18 via-emerald-300/10 to-transparent',
    strip: 'bg-gradient-to-r from-emerald-500/80 via-emerald-400/40 to-transparent',
  },
};

export default function TaskCard({ task }) {
  const { updateTask, setTaskToDelete, openTaskModal, openAssigneeModal } = useTaskStore();
  const isCompleted = task.status === 'Completed';
  const statusTheme = STATUS_CARD_THEMES[task.status] || STATUS_CARD_THEMES['To Do'];
  const dueBadge = formatDueBadge(task.due_date || task.dueDate);
  const recBadge = formatRecurrence(task.recurrence);
  
  const handleDragStart = (e) => {
    e.dataTransfer.setData('taskId', task.task_id || task.id);
  };

  const toggleComplete = (e) => {
    e.stopPropagation(); // Prevent drag event interference
    updateTask(task.task_id || task.id, { status: isCompleted ? 'To Do' : 'Completed' });
  };

  return (
    <div 
      draggable
      onDragStart={handleDragStart}
      className={`rounded-[20px] shadow-[0_2px_12px_rgb(0,0,0,0.03)] border transition-all duration-300 cursor-grab active:cursor-grabbing flex flex-col group relative overflow-hidden shrink-0 ${statusTheme.card}`}
    >
      {/* Status Gradient Top Strip & Corner Accent */}
      <div className={`h-[2.5px] w-full shrink-0 ${statusTheme.strip}`} />
      <div className={`pointer-events-none absolute top-0 right-0 w-24 h-24 rounded-bl-full ${statusTheme.corner}`} />
      {/* Top Section */}
      <div className="p-4 pb-3">
        {(dueBadge || recBadge) && (
          <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
            {dueBadge && (
              <span className={`inline-flex items-center gap-1 text-[11px] font-semibold ${dueBadge.cls}`}>
                <Calendar className="w-3 h-3 shrink-0 opacity-75" />
                {dueBadge.text}
              </span>
            )}

            {recBadge && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200/60">
                <RotateCw className="w-2.5 h-2.5 shrink-0" />
                {recBadge}
              </span>
            )}
          </div>
        )}

        <div className="flex gap-3 items-start">
          {/* Checkbox */}
          <div className="pt-0.5 shrink-0">
            <button 
              onClick={toggleComplete}
              className={`w-[18px] h-[18px] rounded-[5px] border-2 transition-all flex items-center justify-center ${
                isCompleted 
                  ? 'bg-emerald-500 border-emerald-500 text-white shadow-sm' 
                  : 'border-slate-200 hover:border-[#1865F2] hover:bg-blue-50 group-hover:border-[#1865F2]/50 bg-white'
              }`}
            >
              {isCompleted && <Check className="w-3 h-3 stroke-[3]" />}
            </button>
          </div>

          <div className="flex-1 min-w-0">
            {/* Title Header */}
            <h4 className={`font-bold text-[15px] leading-[1.3] line-clamp-2 ${
              isCompleted ? 'text-slate-500 line-through decoration-slate-300' : 'text-slate-800'
            }`}>
              {task.title}
            </h4>
          </div>
        </div>

        {/* Description */}
        {task.description && (
          <p className={`text-[12px] leading-relaxed line-clamp-3 mt-2 ${
            isCompleted ? 'text-slate-400' : 'text-slate-500'
          }`}>
            {task.description}
          </p>
        )}
      </div>

      {/* Footer Section */}
      <div className="px-4 py-3 bg-slate-50/50 border-t border-slate-100/80 flex items-center justify-between mt-auto shrink-0">
        <AssigneeBadges 
          task={task} 
          onClick={(e) => {
            e.stopPropagation();
            openAssigneeModal(task);
          }} 
        />
        
        {/* Action Buttons */}
        <div className="flex items-center gap-1 transition-opacity">
          <button 
            onClick={(e) => { e.stopPropagation(); openTaskModal(task); }}
            className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-300 hover:text-blue-600 hover:bg-blue-50 transition-all"
            title="Edit Task"
          >
            <Pencil className="w-[15px] h-[15px]" />
          </button>
          <button 
            onClick={(e) => { e.stopPropagation(); setTaskToDelete(task.task_id || task.id); }}
            className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 transition-all -mr-1"
            title="Delete Task"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
