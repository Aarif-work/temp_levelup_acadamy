import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

const getRolePrefix = (role) => {
  if (!role) return '';
  switch(role.toLowerCase()) {
    case 'super_admin': return 'Su: ';
    case 'special_admin': return 'Sp: ';
    case 'owner': return 'Ow: ';
    case 'director':
    case 'group_admin': return 'Dir: ';
    case 'sub_director':
    case 'admin': return 'Sub: ';
    case 'teacher': return 'Tr: ';
    default: return '';
  }
};

const getRoleBadgeStyle = (role) => {
  switch (role?.toLowerCase()) {
    case 'super_admin': return 'bg-purple-100 text-purple-700 border-purple-200';
    case 'special_admin': return 'bg-pink-100 text-pink-700 border-pink-200';
    case 'owner': return 'bg-amber-100 text-amber-800 border-amber-200';
    case 'director':
    case 'group_admin': return 'bg-indigo-100 text-indigo-700 border-indigo-200';
    case 'sub_director':
    case 'admin': return 'bg-sky-100 text-sky-700 border-sky-200';
    case 'teacher': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
    default: return 'bg-slate-100 text-slate-700 border-slate-200';
  }
};

export default function AssigneeBadges({ task, onClick }) {
  const [isExpanded, setIsExpanded] = useState(false);

  const assignees = task.assignees?.length > 0 
    ? task.assignees 
    : (task.assignee ? [task.assignee] : []);

  if (!assignees?.length) {
    return (
      <div 
        className="flex items-center cursor-pointer hover:bg-slate-200/50 p-1.5 rounded-md transition-colors -ml-1.5 flex-1 min-w-0 min-h-[32px]"
        onClick={onClick}
        title="Assign Task"
      >
        <span className="text-[12px] font-bold text-slate-400">Unassigned</span>
      </div>
    );
  }

  const handleToggle = (e) => {
    e.stopPropagation();
    setIsExpanded(!isExpanded);
  };

  const visibleAssignees = isExpanded ? assignees : assignees.slice(0, 1);
  const remainingCount = assignees.length - 1;

  return (
    <div 
      className="flex flex-wrap items-center gap-1.5 cursor-pointer hover:bg-slate-200/50 p-1.5 rounded-md transition-colors -ml-1.5 flex-1 min-w-0 min-h-[32px] relative"
      onClick={onClick}
      title={isExpanded ? "" : "Reassign Task"}
    >
      {visibleAssignees.map(a => (
        <span key={a.admin_id || a.id || a.name} className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-bold whitespace-nowrap ${getRoleBadgeStyle(a.role)}`}>
          {a.role && <span className="opacity-70 font-semibold">{getRolePrefix(a.role)}</span>}
          {a.name}
        </span>
      ))}
      
      {!isExpanded && remainingCount > 0 && (
        <button 
          onClick={handleToggle}
          className="inline-flex items-center justify-center gap-0.5 px-1.5 py-0.5 rounded border bg-slate-100 text-slate-600 border-slate-200 text-[11px] font-bold hover:bg-slate-200 hover:text-slate-800 transition-colors"
          title={`Show ${remainingCount} more`}
        >
          +{remainingCount}
          <ChevronDown className="w-3 h-3 ml-0.5 opacity-70" />
        </button>
      )}

      {isExpanded && remainingCount > 0 && (
        <button 
          onClick={handleToggle}
          className="inline-flex items-center justify-center px-1 py-0.5 rounded text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition-colors ml-0.5 h-full"
          title="Show less"
        >
          <ChevronUp className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}
