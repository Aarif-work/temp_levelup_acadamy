import { Search, X, ChevronDown } from 'lucide-react';
import { DEFAULT_TIME_SLOTS } from '../utils/scheduleUtils';

export default function ScheduleFilters({
  searchQuery,
  onSearchChange,
  categoryFilter,
  onCategoryChange,
  statusFilter,
  onStatusChange,
  instructorFilter,
  onInstructorChange,
  timeSlotFilter,
  onTimeSlotChange,
  teachers = [],
  onClearFilters,
  activeFilterCount = 0
}) {
  return (
    <div className="bg-white rounded-2xl p-3 border border-slate-200/80 shadow-xs">
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5">
        {/* Search Input */}
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search classes, instructors..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-9 pr-8 py-2 bg-slate-50/80 hover:bg-slate-100/60 focus:bg-white border border-slate-200/80 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded-full"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Dropdowns Row */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Categories Filter */}
          <div className="relative">
            <select
              value={categoryFilter}
              onChange={(e) => onCategoryChange(e.target.value)}
              className="appearance-none pl-3 pr-7 py-2 bg-slate-50/80 hover:bg-slate-100/70 border border-slate-200/80 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer focus:outline-none focus:border-blue-500"
            >
              <option value="all">All Categories</option>
              <option value="camp">Camps</option>
              <option value="belt">Belt Programs</option>
              <option value="partner">Partnerships</option>
              <option value="tech_club">Tech Clubs</option>
              <option value="event">Events</option>
              <option value="makeup">Makeup Lessons</option>
              <option value="training">Training</option>
              <option value="trial">Trial Classes</option>
            </select>
            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
          </div>

          {/* Status Filter */}
          <div className="relative">
            <select
              value={statusFilter}
              onChange={(e) => onStatusChange(e.target.value)}
              className="appearance-none pl-3 pr-7 py-2 bg-slate-50/80 hover:bg-slate-100/70 border border-slate-200/80 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer focus:outline-none focus:border-blue-500"
            >
              <option value="all">All Status</option>
              <option value="assigned">Assigned</option>
              <option value="unassigned">Needs Instructor</option>
              <option value="conflict">Conflicts</option>
            </select>
            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
          </div>

          {/* Instructor Filter */}
          <div className="relative">
            <select
              value={instructorFilter}
              onChange={(e) => onInstructorChange(e.target.value)}
              className="appearance-none pl-3 pr-7 py-2 bg-slate-50/80 hover:bg-slate-100/70 border border-slate-200/80 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer focus:outline-none focus:border-blue-500 max-w-[150px] truncate"
            >
              <option value="all">All Instructors</option>
              {teachers.map(t => {
                const tid = String(t.teacher_id || t.admin_id || t.id);
                const name = t.name || t.admin_name || 'Instructor';
                return (
                  <option key={tid} value={tid}>
                    {name}
                  </option>
                );
              })}
            </select>
            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
          </div>

          {/* Time Slot Filter */}
          <div className="relative">
            <select
              value={timeSlotFilter}
              onChange={(e) => onTimeSlotChange(e.target.value)}
              className="appearance-none pl-3 pr-7 py-2 bg-slate-50/80 hover:bg-slate-100/70 border border-slate-200/80 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer focus:outline-none focus:border-blue-500"
            >
              <option value="all">All Time Slots</option>
              {DEFAULT_TIME_SLOTS.map(slot => (
                <option key={slot.id} value={slot.id}>
                  {slot.timeRange}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
          </div>

          {/* Clear Filters Action */}
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={onClearFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-xl transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear Filters</span>
              <span className="w-4 h-4 rounded-full bg-blue-100 text-blue-700 text-[10px] flex items-center justify-center font-black">
                {activeFilterCount}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
