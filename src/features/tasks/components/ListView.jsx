import { Clock, Flag, Check, Trash2, Pencil, Calendar, RotateCw } from 'lucide-react';
import { useTaskStore } from '../../../store/tasks/useTaskStore';
import AssigneeBadges from './AssigneeBadges';

export default function ListView({ tasks, activeFilter = 'All Status' }) {
  const { updateTask, setTaskToDelete, openTaskModal, openAssigneeModal, isLoading } = useTaskStore();

  const filteredTasks = tasks.filter(t => activeFilter === 'All Status' || t.status === activeFilter);

  const toggleComplete = (e, task) => {
    e.stopPropagation();
    const isCompleted = task.status === 'Completed';
    updateTask(task.task_id || task.id, { status: isCompleted ? 'To Do' : 'Completed' });
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200/60 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50">
                <th className="w-14 px-4 py-3.5"></th>
                <th className="px-4 py-3.5 text-xs font-black text-slate-500 uppercase tracking-wider">Task</th>
                <th className="px-4 py-3.5 text-xs font-black text-slate-500 uppercase tracking-wider">Workspace</th>
                <th className="px-4 py-3.5 text-xs font-black text-slate-500 uppercase tracking-wider">Status</th>
                <th className="px-4 py-3.5 text-xs font-black text-slate-500 uppercase tracking-wider">Priority</th>
                <th className="px-4 py-3.5 text-xs font-black text-slate-500 uppercase tracking-wider">Assignee</th>
                <th className="px-4 py-3.5 text-xs font-black text-slate-500 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[1, 2, 3, 4, 5].map(i => (
                <tr key={i} className="animate-pulse">
                  <td className="px-4 py-4"><div className="w-[22px] h-[22px] rounded-md bg-slate-200 mx-auto" /></td>
                  <td className="px-4 py-4">
                    <div className="space-y-2">
                      <div className="h-4 bg-slate-200 rounded w-48" />
                      <div className="h-3 bg-slate-200 rounded w-24" />
                    </div>
                  </td>
                  <td className="px-4 py-4"><div className="h-5 bg-slate-200 rounded w-20" /></td>
                  <td className="px-4 py-4"><div className="h-5 bg-slate-200 rounded w-24" /></td>
                  <td className="px-4 py-4"><div className="h-4 bg-slate-200 rounded w-16" /></td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-slate-200 shrink-0" />
                      <div className="h-3 bg-slate-200 rounded w-24" />
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex justify-end">
                      <div className="w-8 h-8 rounded-xl bg-slate-200" />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (filteredTasks.length === 0) {
    return (
      <div className="bg-white rounded-3xl border-2 border-dashed border-slate-200/60 p-8 flex flex-col items-center justify-center min-h-[250px]">
        <span className="text-slate-400 text-sm font-bold">No tasks found</span>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl border border-slate-200/60 overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/50">
              <th className="w-14 px-4 py-3.5"></th>
              <th className="px-4 py-3.5 text-xs font-black text-slate-500 uppercase tracking-wider">Task</th>
              <th className="px-4 py-3.5 text-xs font-black text-slate-500 uppercase tracking-wider">Workspace</th>
              <th className="px-4 py-3.5 text-xs font-black text-slate-500 uppercase tracking-wider">Status</th>
              <th className="px-4 py-3.5 text-xs font-black text-slate-500 uppercase tracking-wider">Priority</th>
              <th className="px-4 py-3.5 text-xs font-black text-slate-500 uppercase tracking-wider">Assignee</th>
              <th className="px-4 py-3.5 text-xs font-black text-slate-500 uppercase tracking-wider text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredTasks.map(task => {
              const isCompleted = task.status === 'Completed';
              const isOverdue = task.due_date && new Date(task.due_date) < new Date();
              
              return (
                <tr 
                  key={task.task_id || task.id} 
                  className={`group hover:bg-slate-50/80 transition-colors cursor-pointer ${isCompleted ? 'opacity-75 bg-emerald-50/10' : ''}`}
                >
                  <td className="px-4 py-3">
                    <button 
                      onClick={(e) => toggleComplete(e, task)}
                      className={`w-5 h-5 rounded border-2 transition-all flex items-center justify-center mx-auto ${
                        isCompleted 
                          ? 'bg-emerald-500 border-emerald-500 text-white' 
                          : 'border-slate-200 hover:border-blue-400 group-hover:border-blue-400 bg-white'
                      }`}
                    >
                      {isCompleted && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col gap-1 w-max">
                      <span className={`font-black text-[14px] ${isCompleted ? 'text-slate-500 line-through decoration-slate-300' : 'text-slate-800'}`}>
                        {task.title}
                      </span>
                      <div className="flex items-center gap-2">
                        {isOverdue && !isCompleted ? (
                          <span className="text-red-500 text-[11px] font-bold flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            Overdue
                          </span>
                        ) : task.due_date ? (
                          <span className="text-slate-400 text-[11px] font-medium flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {new Date(task.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                          </span>
                        ) : null}
                        {task.recurrence && task.recurrence !== 'One-time' && (
                          <span className="text-blue-600 text-[10px] font-bold flex items-center gap-1 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200/50">
                            <RotateCw className="w-2.5 h-2.5" />
                            {task.recurrence.includes('Weekday') ? 'Daily (Mon-Fri)' : task.recurrence.includes('Every day') ? 'Daily (7 days)' : task.recurrence}
                          </span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {task.workspace ? (
                      <span className="px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-700 text-[11px] font-bold w-max block">
                        #{task.workspace}
                      </span>
                    ) : (
                      <span className="text-slate-400 text-[11px] font-bold">-</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1.5 w-max ${
                      task.status === 'To Do' ? 'bg-blue-50 text-blue-700' :
                      task.status === 'In Progress' ? 'bg-orange-50 text-orange-700' :
                      task.status === 'Blocked' ? 'bg-yellow-50 text-yellow-700' :
                      'bg-emerald-50 text-emerald-700'
                    }`}>
                      <div className={`w-1.5 h-1.5 rounded-full ${
                        task.status === 'To Do' ? 'bg-blue-500' :
                        task.status === 'In Progress' ? 'bg-orange-500' :
                        task.status === 'Blocked' ? 'bg-yellow-500' :
                        'bg-emerald-500'
                      }`} />
                      {task.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {task.priority ? (
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1 w-max ${
                        task.priority === 'High' ? 'bg-red-50 text-red-600' :
                        task.priority === 'Medium' ? 'bg-blue-50 text-blue-600' :
                        'bg-slate-100 text-slate-600'
                      }`}>
                        <Flag className="w-2.5 h-2.5" />
                        {task.priority}
                      </span>
                    ) : (
                      <span className="text-slate-400 text-[11px] font-bold">-</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <AssigneeBadges 
                      task={task} 
                      onClick={(e) => {
                        e.stopPropagation();
                        openAssigneeModal(task);
                      }} 
                    />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end items-center gap-1 transition-opacity">
                      <button 
                        onClick={(e) => { e.stopPropagation(); openTaskModal(task); }}
                        className="w-8 h-8 flex items-center justify-center rounded-xl text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                        title="Edit Task"
                      >
                        <Pencil className="w-[17px] h-[17px]" />
                      </button>
                      <button 
                        onClick={(e) => { e.stopPropagation(); setTaskToDelete(task.task_id || task.id); }}
                        className="w-8 h-8 flex items-center justify-center rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                        title="Delete Task"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
