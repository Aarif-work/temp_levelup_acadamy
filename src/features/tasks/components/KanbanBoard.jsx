import { useState } from 'react';
import { Plus } from 'lucide-react';
import TaskCard from './TaskCard';
import { useTaskStore } from '../../../store/tasks/useTaskStore';

export default function KanbanBoard({ tasks, activeFilter = 'All Status' }) {
  const { updateTask, isLoading, openTaskModal } = useTaskStore();
  const [activeCol, setActiveCol] = useState(null);

  const columns = [
    {
      id: 'To Do',
      title: 'TO DO',
      color: 'bg-blue-500',
      colStyle: 'bg-gradient-to-b from-blue-50/45 via-slate-50/40 to-white border-blue-200/60 shadow-[0_6px_24px_-6px_rgba(37,99,235,0.10)]',
      activeStyle: 'bg-blue-50/70 border-blue-300 shadow-[0_10px_28px_-6px_rgba(37,99,235,0.18)]',
    },
    {
      id: 'In Progress',
      title: 'IN PROGRESS',
      color: 'bg-orange-500',
      colStyle: 'bg-gradient-to-b from-orange-50/45 via-slate-50/40 to-white border-orange-200/60 shadow-[0_6px_24px_-6px_rgba(249,115,22,0.10)]',
      activeStyle: 'bg-orange-50/70 border-orange-300 shadow-[0_10px_28px_-6px_rgba(249,115,22,0.18)]',
    },
    {
      id: 'Blocked',
      title: 'BLOCKED',
      color: 'bg-rose-500',
      colStyle: 'bg-gradient-to-b from-rose-50/45 via-slate-50/40 to-white border-rose-200/60 shadow-[0_6px_24px_-6px_rgba(244,63,94,0.10)]',
      activeStyle: 'bg-rose-50/70 border-rose-300 shadow-[0_10px_28px_-6px_rgba(244,63,94,0.18)]',
    },
    {
      id: 'Completed',
      title: 'COMPLETED',
      color: 'bg-emerald-500',
      colStyle: 'bg-gradient-to-b from-emerald-50/45 via-slate-50/40 to-white border-emerald-200/60 shadow-[0_6px_24px_-6px_rgba(16,185,129,0.10)]',
      activeStyle: 'bg-emerald-50/70 border-emerald-300 shadow-[0_10px_28px_-6px_rgba(16,185,129,0.18)]',
    },
  ].filter(col => activeFilter === 'All Status' || col.id === activeFilter);


  const handleDragOver = (e, colId) => {
    e.preventDefault(); // Necessary to allow dropping
    if (activeCol !== colId) setActiveCol(colId);
  };

  const handleDragLeave = () => {
    setActiveCol(null);
  };

  const handleDrop = (e, status) => {
    e.preventDefault();
    setActiveCol(null);
    const taskId = e.dataTransfer.getData('taskId');
    if (taskId) {
      updateTask(taskId, { status });
    }
  };

  const isSingleColumn = columns.length === 1;

  return (
    <div className={`grid ${isSingleColumn ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-4'} gap-3 flex-1 min-h-0`}>
      {columns.map(col => {
        const colTasks = tasks.filter(t => t.status === col.id);
        const isActive = activeCol === col.id;
        return (
          <div 
            key={col.id} 
            className={`border rounded-3xl p-3 flex flex-col h-full min-h-[320px] transition-all ${
              isActive ? col.activeStyle : col.colStyle
            }`}
            onDragOver={(e) => handleDragOver(e, col.id)}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, col.id)}
          >
            <div className="flex items-center justify-between mb-4 px-2">
              <div className="flex items-center gap-2">
                <div className={`w-2.5 h-2.5 rounded-full ${col.color}`} />
                <h3 className="font-black text-slate-800 text-[13px] tracking-wide">{col.title}</h3>
                <span className="bg-white border border-slate-200 text-slate-600 px-2 py-0.5 rounded-md text-xs font-bold shadow-sm">
                  {colTasks.length}
                </span>
              </div>
              <button 
                onClick={() => openTaskModal({ status: col.id, isNew: true })}
                className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-500 bg-slate-100 hover:bg-[#1865F2] hover:text-white transition-colors shadow-sm"
              >
                <Plus className="w-[18px] h-[18px]" />
              </button>
            </div>

            <div className={`flex-1 min-h-0 overflow-y-auto pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${isSingleColumn ? 'grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-2 2xl:grid-cols-3 gap-6 place-content-start' : 'flex flex-col gap-4'}`}>
              {isLoading ? (
                <>
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="bg-white rounded-[20px] shadow-sm border border-slate-100 p-4 pb-3 flex flex-col gap-3 animate-pulse h-[115px]">
                      <div className="flex items-start gap-3">
                        <div className="w-[22px] h-[22px] rounded-md bg-slate-200 shrink-0 mt-0.5" />
                        <div className="flex-1 space-y-2 pt-1">
                          <div className="h-4 bg-slate-200 rounded w-3/4" />
                          <div className="h-4 bg-slate-200 rounded w-1/2" />
                        </div>
                      </div>
                      <div className="mt-auto flex justify-between items-center border-t border-slate-100/80 pt-3">
                        <div className="flex gap-2 items-center">
                           <div className="w-6 h-6 rounded-full bg-slate-200" />
                           <div className="w-16 h-3 rounded bg-slate-200" />
                        </div>
                      </div>
                    </div>
                  ))}
                </>
              ) : colTasks.length > 0 ? (
                colTasks.map(task => (
                  <TaskCard key={task.task_id || task.id} task={task} />
                ))
              ) : (
                <div className={`border-2 border-dashed border-slate-200/60 rounded-2xl flex items-center justify-center ${isSingleColumn ? 'col-span-full h-32' : 'h-24'}`}>
                  <span className="text-slate-400 text-[13px] font-bold">No tasks in {col.id.toLowerCase()}</span>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
