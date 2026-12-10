import { useState, useMemo } from 'react';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  Plus, 
  Mail,
  Search,
  ArrowLeft,
  ChevronRight,
  User
} from 'lucide-react';
import { getCategoryTheme, isClassActive } from '../utils/scheduleUtils';

export default function InstructorView({
  teachers = [],
  schedules = [],
  onSelectClass,
  onAssignInstructor,
  colorThemes = null,
  initialInstructorId = null,
  onInstructorChange = null,
  onBackToGrid = null,
  activeCampusName = ''
}) {
  const [selectedInstructorId, setSelectedInstructorId] = useState(null);
  const [searchInstructor, setSearchInstructor] = useState('');

  const activeId = selectedInstructorId || initialInstructorId;

  const handleSelectInstructor = (id) => {
    setSelectedInstructorId(id);
    onInstructorChange?.(id);
  };

  // Instructors with their active classes
  const instructorProfiles = useMemo(() => {
    return teachers.map(t => {
      const tid = String(t.teacher_id || t.admin_id || t.id);
      const name = t.name || t.admin_name || 'Instructor';
      const email = t.email || t.admin_email || '';
      const initials = name
        .split(' ')
        .map(n => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();

      const assigned = schedules.filter(item => 
        isClassActive(item) &&
        ((item.teachers || []).some(teacher => String(teacher.teacher_id || teacher.admin_id || teacher.id) === tid) ||
        (item.teacher_ids || []).map(String).includes(tid))
      );

      return {
        id: tid,
        raw: t,
        name,
        email,
        initials,
        assigned,
        assignedCount: assigned.length
      };
    });
  }, [teachers, schedules]);

  const filteredInstructors = useMemo(() => {
    if (!searchInstructor.trim()) return instructorProfiles;
    const q = searchInstructor.toLowerCase();
    return instructorProfiles.filter(i => 
      i.name.toLowerCase().includes(q) || i.email.toLowerCase().includes(q)
    );
  }, [instructorProfiles, searchInstructor]);

  const activeInstructor = useMemo(() => {
    if (activeId) {
      return instructorProfiles.find(i => i.id === activeId) || instructorProfiles[0];
    }
    return instructorProfiles[0];
  }, [instructorProfiles, activeId]);

  return (
    <div className="space-y-4 w-full animate-fadeIn">
      {/* Top Navigation & Breadcrumbs Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white px-5 py-3.5 rounded-2xl border border-slate-200/90 shadow-2xs">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToGrid}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 hover:border-blue-300 font-bold text-xs shadow-2xs transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
            <span>Back to Schedule Grid</span>
          </button>

          <div className="hidden sm:flex items-center gap-2 text-xs font-semibold text-slate-400">
            <span>Schedule</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
            <span className="text-slate-600 font-bold">Instructors</span>
            {activeInstructor && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                <span className="text-blue-600 font-extrabold">{activeInstructor.name}</span>
              </>
            )}
          </div>
        </div>

        {activeCampusName && (
          <div className="flex items-center gap-2">
            <span className="text-[10.5px] font-black uppercase tracking-wider px-2.5 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg">
              {activeCampusName}
            </span>
          </div>
        )}
      </div>

      {/* Main Grid Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Instructor Selector List (4 cols) */}
        <div className="lg:col-span-4 bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Instructors ({filteredInstructors.length})
            </span>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search instructor..."
              value={searchInstructor}
              onChange={(e) => setSearchInstructor(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Instructor List */}
          <div className="space-y-1.5 max-h-[560px] overflow-y-auto pr-1 custom-scrollbar">
            {filteredInstructors.map(inst => {
              const isSelected = activeInstructor?.id === inst.id;
              return (
                <div
                  key={inst.id}
                  onClick={() => handleSelectInstructor(inst.id)}
                  className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                    isSelected
                      ? 'bg-blue-50/80 border-blue-300 text-blue-900 shadow-xs'
                      : 'bg-white hover:bg-slate-50 border-slate-200/80 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {inst.raw?.photo_url || inst.raw?.avatar_url ? (
                      <img 
                        src={inst.raw.photo_url || inst.raw.avatar_url} 
                        alt="" 
                        className="w-8 h-8 rounded-full object-cover shrink-0 border border-slate-200" 
                      />
                    ) : (
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                        isSelected ? 'bg-blue-600 text-white' : 'bg-blue-50 text-blue-600 border border-blue-200'
                      }`}>
                        <User className="w-4 h-4" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="font-bold text-xs text-slate-900 truncate">
                        {inst.name}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {inst.email}
                      </div>
                    </div>
                  </div>

                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                    inst.assignedCount > 0 ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'
                  }`}>
                    {inst.assignedCount} {inst.assignedCount === 1 ? 'class' : 'classes'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Schedule Details (8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          {activeInstructor ? (
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-5">
              {/* Instructor Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  {activeInstructor.raw?.photo_url || activeInstructor.raw?.avatar_url ? (
                    <img 
                      src={activeInstructor.raw.photo_url || activeInstructor.raw.avatar_url} 
                      alt="" 
                      className="w-12 h-12 rounded-2xl object-cover shadow-sm shrink-0 border border-slate-200" 
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-black text-base shadow-sm">
                      <User className="w-6 h-6 text-white" />
                    </div>
                  )}
                  <div>
                    <h3 className="text-lg font-extrabold text-slate-900">
                      {activeInstructor.name}
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      <span>{activeInstructor.email}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="text-xl font-black text-slate-900">
                      {activeInstructor.assignedCount}
                    </div>
                    <div className="text-[10.5px] font-bold text-slate-400 uppercase tracking-tight">
                      Total Assigned Classes
                    </div>
                  </div>

                  {onAssignInstructor && (
                    <button
                      type="button"
                      onClick={() => onAssignInstructor({ teacher_ids: [activeInstructor.id] })}
                      className="inline-flex items-center gap-1.5 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                      <span>Assign Class</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Assigned Classes Timeline / Cards */}
              <div className="space-y-3">
                <div className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Assigned Classes & Schedule
                </div>

                {activeInstructor.assigned.length === 0 ? (
                  <div className="text-center py-12 px-4 bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-slate-400 space-y-2">
                    <Calendar className="w-7 h-7 mx-auto text-slate-300" />
                    <div className="text-sm font-bold text-slate-700">No classes assigned</div>
                    <p className="text-xs text-slate-400">This instructor is currently available for weekly assignments.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {activeInstructor.assigned.map(item => {
                      const theme = getCategoryTheme(item, colorThemes);

                      return (
                        <div
                          key={item.id}
                          onClick={() => onSelectClass && onSelectClass(item)}
                          className={`p-4 rounded-2xl border shadow-2xs hover:shadow-xs transition-all cursor-pointer space-y-2 ${theme.border} bg-white`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${theme.badge}`}>
                              {item.program_type}
                            </span>
                            <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1 truncate max-w-[140px]" title={item.school_name ? `School: ${item.school_name}` : (item.campus_name || 'Campus')}>
                              <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                              <span className="truncate">{item.school_name || item.campus_name || 'Campus'}</span>
                            </span>
                          </div>

                          <div className="font-bold text-sm text-slate-900 truncate">
                            {item.name || item.title}
                          </div>

                          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 pt-1 border-t border-slate-100">
                            <Clock className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                            <span>{item.schedule_display || `${item.class_day} ${item.start_time} - ${item.end_time}`}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl p-12 text-center text-slate-400 border border-slate-200/80">
              Select an instructor to view their schedule details.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
