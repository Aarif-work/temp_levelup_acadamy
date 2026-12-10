import { useState, useMemo } from 'react';
import { UserPlus, Search, X, Users, Plus, Check, Mail, Phone, Calendar, User } from 'lucide-react';

export default function AddInstructorToDayModal({
  isOpen,
  onClose,
  targetDay,
  allInstructors = [],
  assignedInstIds = new Set(),
  onAddInstructor,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [roleTab, setRoleTab] = useState('all');

  // Count instructors per role
  const roleCounts = useMemo(() => {
    let teacher = 0;
    let admin = 0;
    let groupAdmin = 0;
    allInstructors.forEach(inst => {
      const r = (inst.role || '').toLowerCase();
      if (r === 'teacher') teacher++;
      else if (r === 'sub_director' || r === 'admin') admin++;
      else if (r === 'director' || r === 'group_admin') groupAdmin++;
    });
    return {
      all: allInstructors.length,
      teacher,
      sub_director: admin,
      admin,
      director: groupAdmin,
      group_admin: groupAdmin,
    };
  }, [allInstructors]);

  // Filtered instructors based on role tab and search query
  const filteredInstructors = useMemo(() => {
    return allInstructors.filter(inst => {
      // 1. Role filter
      if (roleTab !== 'all') {
        const instRole = (inst.role || '').toLowerCase();
        if (roleTab === 'director' || roleTab === 'group_admin') {
          if (instRole !== 'director' && instRole !== 'group_admin') return false;
        } else if (roleTab === 'sub_director' || roleTab === 'admin') {
          if (instRole !== 'sub_director' && instRole !== 'admin') return false;
        } else if (instRole !== roleTab.toLowerCase()) {
          return false;
        }
      }
      // 2. Search query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = (inst.name || '').toLowerCase().includes(q);
        const matchesEmail = (inst.email || '').toLowerCase().includes(q);
        if (!matchesName && !matchesEmail) return false;
      }
      return true;
    });
  }, [allInstructors, roleTab, searchQuery]);

  if (!isOpen || !targetDay) return null;

  const dayLabel = targetDay.dayName || 'Day';
  const shortDay = targetDay.shortName || dayLabel;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 md:p-6 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white rounded-3xl w-full max-w-6xl h-[92vh] max-h-[92vh] shadow-2xl border border-slate-200/90 overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="px-6 py-4.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/90 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20 shrink-0">
              <UserPlus className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black text-slate-900 tracking-tight">
                  Add Instructor to {dayLabel}
                </h3>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                  {shortDay}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                {targetDay.formattedLabel || targetDay.dateString} • Assign any campus instructor to this day to manage availability and assign classes
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 rounded-xl transition-all cursor-pointer"
            title="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="px-6 py-3.5 border-b border-slate-100 bg-white flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 shrink-0">
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by instructor name or email (e.g. Aiden)..."
              className="w-full pl-9.5 pr-8 py-2 bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all placeholder:text-slate-400"
              autoFocus
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Role Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {[
              { id: 'all', label: 'All Staff', count: roleCounts.all },
              { id: 'director', label: 'Directors', count: (roleCounts.director || roleCounts.group_admin || 0) },
              { id: 'sub_director', label: 'Sub Directors', count: (roleCounts.sub_director || roleCounts.admin || 0) },
              { id: 'teacher', label: 'Teachers', count: roleCounts.teacher }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRoleTab(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 flex items-center gap-1.5 ${
                  roleTab === tab.id
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 hover:bg-slate-200/70 text-slate-600'
                }`}
              >
                <span>{tab.label}</span>
                <span className={`px-1.5 py-0.2 rounded-full text-[9.5px] font-black ${
                  roleTab === tab.id ? 'bg-white/25 text-white' : 'bg-slate-200 text-slate-600'
                }`}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Cards Grid Body */}
        <div className="p-5 md:p-6 overflow-y-auto custom-scrollbar flex-1 bg-slate-50/60">
          {filteredInstructors.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-2xl border border-slate-200/80 max-w-md mx-auto p-8 shadow-2xs">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                <Users className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-extrabold text-slate-800">No instructors found</h4>
              <p className="text-xs text-slate-500 mt-1">
                No staff match &ldquo;{searchQuery}&rdquo;. Try another search or switch role filters.
              </p>
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="mt-4 px-3.5 py-1.5 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold text-xs cursor-pointer transition-colors"
                >
                  Clear search
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredInstructors.map(inst => {
                const isAlreadyOnDay = assignedInstIds.has(String(inst.id));
                const assignedClasses = inst.weekAssignedClasses || [];
                const assignedCount = assignedClasses.length;

                return (
                  <div
                    key={`card_inst_${inst.id}`}
                    className={`group rounded-2xl border transition-all duration-200 p-4 flex flex-col justify-between gap-3.5 ${
                      isAlreadyOnDay
                        ? 'bg-slate-50/90 border-slate-200/90 shadow-2xs'
                        : 'bg-white hover:bg-white border-slate-200 hover:border-blue-400 shadow-2xs hover:shadow-md hover:-translate-y-0.5'
                    }`}
                  >
                    {/* Top: Avatar, Name, Role & Email */}
                    <div className="flex items-start gap-3">
                      {inst.photo_url || inst.avatar_url ? (
                        <img 
                          src={inst.photo_url || inst.avatar_url} 
                          alt={inst.name} 
                          className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0" 
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center shrink-0">
                          <User className="w-5 h-5 text-blue-600" />
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <h4 className="text-sm font-extrabold text-slate-900 truncate leading-snug group-hover:text-blue-700 transition-colors">
                            {inst.name}
                          </h4>
                          <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-md shrink-0 uppercase tracking-wider ${
                            inst.role === 'sub_director' || inst.role === 'admin' 
                              ? 'bg-blue-50 text-blue-700 border border-blue-200' 
                              : inst.role === 'director' || inst.role === 'group_admin'
                              ? 'bg-purple-50 text-purple-700 border border-purple-200' 
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}>
                            {inst.role === 'sub_director' || inst.role === 'admin' ? 'Sub Director' : (inst.role === 'director' || inst.role === 'group_admin') ? 'Director' : 'Teacher'}
                          </span>
                        </div>

                        {inst.email && (
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-1 truncate">
                            <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="truncate">{inst.email}</span>
                          </div>
                        )}
                        {inst.phone && (
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-0.5 truncate">
                            <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate">{inst.phone}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Middle: Weekly Coverage Box */}
                    <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-100 flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider">
                        <span className="text-slate-400 flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          <span>Assigned This Week</span>
                        </span>
                        <span className={assignedCount > 0 ? 'text-indigo-600 font-black' : 'text-slate-400'}>
                          {assignedCount} class{assignedCount === 1 ? '' : 'es'}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1">
                        {assignedCount === 0 ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold bg-white text-slate-500 border border-slate-200/80 shadow-2xs">
                            <div className="w-1.5 h-1.5 rounded-full bg-slate-300 mr-1.5 shrink-0" />
                            Open for assignments
                          </span>
                        ) : (
                          assignedClasses.slice(0, 2).map((cls, idx) => (
                            <span
                              key={cls.id || `cls_${idx}`}
                              className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-white text-slate-700 border border-slate-200 shadow-2xs truncate max-w-[160px]"
                            >
                              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5 shrink-0" />
                              <span className="truncate">{cls.name || cls.title || 'Scheduled Class'}</span>
                            </span>
                          ))
                        )}
                        {assignedCount > 2 && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-black bg-slate-200 text-slate-700">
                            +{assignedCount - 2} more
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Bottom: Action Button */}
                    <div className="pt-1 mt-auto">
                      {isAlreadyOnDay ? (
                        <div className="w-full py-2 px-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-extrabold text-xs flex items-center justify-center gap-1.5 select-none shadow-2xs">
                          <Check className="w-4 h-4 text-emerald-600 stroke-[3]" />
                          <span>Already on {shortDay}</span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onAddInstructor(inst)}
                          className="w-full py-2 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white font-black text-xs shadow-xs hover:shadow transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Plus className="w-4 h-4 stroke-[3]" />
                          <span>Add to {dayLabel}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-slate-100 bg-white flex items-center justify-between text-xs text-slate-500 font-semibold shrink-0">
          <span>
            Showing <strong className="text-slate-800">{filteredInstructors.length}</strong> of {allInstructors.length} campus instructors
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-95 border border-slate-200 font-bold text-slate-700 cursor-pointer transition-all"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
