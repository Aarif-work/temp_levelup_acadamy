import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useTaskStore } from '../../store/tasks/useTaskStore';
import { useAuthStore } from '../../store/useAuthStore';
import KanbanBoard from './components/KanbanBoard';
import CreateTaskModal from './components/CreateTaskModal';
import DeleteConfirmModal from './components/DeleteConfirmModal';
import AssigneeSearchModal from './components/AssigneeSearchModal';
import { Button } from '../../components/ui/Button';
import CampusBadge from '../../components/ui/CampusBadge';

export default function Tasks() {
  const { campusId: urlCampusId } = useParams();
  const { tasks, fetchTasks, openTaskModal, isAssigneeModalOpen, closeAssigneeModal, taskToReassign, updateTask } = useTaskStore();
  const { user } = useAuthStore();
  const campusId = urlCampusId || sessionStorage.getItem('activeCampusId') || user?.campus_id || user?.campusId;
  const [assigneeFilter, setAssigneeFilter] = useState('all'); // 'all' or 'me'
  const [statusFilter, setStatusFilter] = useState('All Status');
  const [localAssignees, setLocalAssignees] = useState([]);

  useEffect(() => {
    if (isAssigneeModalOpen && taskToReassign) {
       // eslint-disable-next-line react-hooks/set-state-in-effect
       setLocalAssignees(taskToReassign.assignees || (taskToReassign.assignee ? [taskToReassign.assignee] : []));
    }
  }, [isAssigneeModalOpen, taskToReassign]);

  useEffect(() => {
    fetchTasks({ 
      assigned_to: assigneeFilter === 'me' ? 'me' : undefined,
      status: statusFilter !== 'All Status' ? statusFilter : undefined,
      campus_id: campusId && campusId !== 'all' ? campusId : undefined
    });
  }, [fetchTasks, assigneeFilter, statusFilter, campusId]);

  // Stats
  const statuses = ['To Do', 'In Progress', 'Blocked', 'Completed'];
  const filteredTasks = tasks; // All filtering is now done via the backend API

  return (
    <div className="h-[calc(100vh-76px)] lg:h-[calc(100vh-28px)] flex flex-col font-sans">
      <div className="w-full flex-1 min-h-0 flex flex-col">
        {/* ── Header ──────────────────────────────────────────────────── */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 mb-1 shrink-0">
          <div>
            <CampusBadge />
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">My Tasks</h1>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <Button
              variant="accent"
              size="sm"
              icon={Plus}
              onClick={() => openTaskModal()}
              className="h-10"
            >
              New task
            </Button>
          </div>
        </div>

        {/* Tabs & Filters */}
        <div className="flex flex-col md:flex-row md:items-end justify-between border-b border-slate-200 mt-1 mb-3 gap-4 shrink-0">
          <div className="flex gap-6">
            <button
              onClick={() => setAssigneeFilter('me')}
              className={`pb-3 text-xs font-bold tracking-wider uppercase border-b-2 transition-all ${
                assigneeFilter === 'me'
                  ? 'border-[#1865F2] text-[#1865F2]'
                  : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              Assigned to Me
            </button>
            <button
              onClick={() => setAssigneeFilter('all')}
              className={`pb-3 text-xs font-bold tracking-wider uppercase border-b-2 transition-all ${
                assigneeFilter === 'all'
                  ? 'border-[#1865F2] text-[#1865F2]'
                  : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              All Tasks
            </button>
          </div>

          <div className="pb-2 overflow-x-auto">
            {/* Status Segmented Control (Reduced Height) */}
            <div className="flex items-center gap-1 shrink-0 z-10 bg-slate-100/70 backdrop-blur-md p-1 rounded-xl border border-slate-200/80 shadow-[0_2px_12px_rgb(0,0,0,0.04)] w-max">
              <button 
                onClick={() => setStatusFilter('All Status')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all duration-200 select-none ${
                  statusFilter === 'All Status' 
                    ? 'bg-white shadow-sm border border-slate-200/60 text-[#1865F2]' 
                    : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/50 border border-transparent'
                }`}
              >
                All Status
                <span className={`px-1.5 py-0.5 rounded text-[10px] leading-none ${statusFilter === 'All Status' ? 'bg-[#1865F2]/10 text-[#1865F2]' : 'bg-slate-200/70 text-slate-500'}`}>{tasks.length}</span>
              </button>
              
              {statuses.map(s => {
                const count = tasks.filter(t => t.status === s).length;
                const isActive = statusFilter === s;
                const dotColor = s === 'To Do' ? 'bg-blue-500' : s === 'In Progress' ? 'bg-orange-500' : s === 'Blocked' ? 'bg-rose-500' : 'bg-emerald-500';
                
                return (
                  <button 
                    key={s}
                    onClick={() => setStatusFilter(s)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all duration-200 select-none ${
                      isActive 
                        ? 'bg-white shadow-sm border border-slate-200/60 text-[#1865F2]' 
                        : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/50 border border-transparent'
                    }`}
                  >
                    {!isActive && <div className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />}
                    {s}
                    <span className={`px-1.5 py-0.5 rounded text-[10px] leading-none ${isActive ? 'bg-[#1865F2]/10 text-[#1865F2]' : 'bg-slate-200/70 text-slate-500'}`}>{count}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Board View */}
        <div className="flex-1 min-h-0 flex flex-col">
          <KanbanBoard tasks={filteredTasks} activeFilter={statusFilter} />
        </div>

      </div>

      <CreateTaskModal />
      <DeleteConfirmModal />

      {/* Global Assignee Search Modal for quick reassignment */}
      <AssigneeSearchModal
        showModal={isAssigneeModalOpen}
        setShowModal={closeAssigneeModal}
        isMultiSelect={true}
        selectedAssignees={localAssignees}
        onSelectAssignee={async (user) => {
          if (taskToReassign) {
            const taskId = taskToReassign.task_id || taskToReassign.id;
            
            let newAssignees;
            const exists = localAssignees.find(a => (a.admin_id || a.id) === (user.admin_id || user.id));
            if (exists) {
                newAssignees = localAssignees.filter(a => (a.admin_id || a.id) !== (user.admin_id || user.id));
            } else {
                newAssignees = [...localAssignees, user];
            }
            
            setLocalAssignees(newAssignees);
            await updateTask(taskId, { assignees: newAssignees.map(a => a.admin_id || a.id || a) });
          }
        }}
      />
    </div>
  );
}
