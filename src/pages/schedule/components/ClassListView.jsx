import { useState, useMemo } from 'react';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  Users, 
  UserCheck, 
  AlertCircle, 
  UserPlus, 
  ArrowUpDown
} from 'lucide-react';
import { getCategoryTheme, isClassActive } from '../utils/scheduleUtils';

export default function ClassListView({
  schedules = [],
  onSelectClass,
  onAssignInstructor,
  conflictIds = new Set(),
  colorThemes = null
}) {
  const [sortField, setSortField] = useState('date'); // 'date' | 'name' | 'status' | 'enrollment'
  const [sortOrder, setSortOrder] = useState('asc');

  const handleSort = (field) => {
    if (sortField === field) {
      setSortOrder(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const sortedSchedules = useMemo(() => {
    const list = [...schedules];
    list.sort((a, b) => {
      let comparison;
      if (sortField === 'name') {
        const nameA = (a.name || a.title || '').toLowerCase();
        const nameB = (b.name || b.title || '').toLowerCase();
        comparison = nameA.localeCompare(nameB);
      } else if (sortField === 'status') {
        const assignedA = a.is_assigned ? 1 : 0;
        const assignedB = b.is_assigned ? 1 : 0;
        comparison = assignedA - assignedB;
      } else if (sortField === 'enrollment') {
        const enrollA = a.enrolled_count || 0;
        const enrollB = b.enrolled_count || 0;
        comparison = enrollA - enrollB;
      } else {
        // 'date' or default
        const dateA = a.start_date || a.class_day || '';
        const dateB = b.start_date || b.class_day || '';
        comparison = dateA.localeCompare(dateB);
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });
    return list;
  }, [schedules, sortField, sortOrder]);

  return (
    <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm overflow-hidden">
      {/* Table Header Bar */}
      <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            All Scheduled Classes
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Showing {sortedSchedules.length} classes for the selected campus and filters
          </p>
        </div>
      </div>

      {/* Table Content */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              <th 
                className="py-3 px-4 cursor-pointer hover:text-slate-800 transition-colors"
                onClick={() => handleSort('name')}
              >
                <div className="flex items-center gap-1.5">
                  <span>Class & Program</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-400" />
                </div>
              </th>
              <th 
                className="py-3 px-4 cursor-pointer hover:text-slate-800 transition-colors"
                onClick={() => handleSort('date')}
              >
                <div className="flex items-center gap-1.5">
                  <span>Day & Time</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-400" />
                </div>
              </th>
              <th className="py-3 px-4">Campus / Location</th>
              <th 
                className="py-3 px-4 cursor-pointer hover:text-slate-800 transition-colors"
                onClick={() => handleSort('enrollment')}
              >
                <div className="flex items-center gap-1.5">
                  <span>Students</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-400" />
                </div>
              </th>
              <th 
                className="py-3 px-4 cursor-pointer hover:text-slate-800 transition-colors"
                onClick={() => handleSort('status')}
              >
                <div className="flex items-center gap-1.5">
                  <span>Assigned Instructor</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-400" />
                </div>
              </th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {sortedSchedules.length === 0 ? (
              <tr>
                <td colSpan="6" className="py-12 text-center text-slate-400">
                  <Calendar className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                  <p className="font-semibold text-slate-600">No classes found</p>
                  <p className="text-xs text-slate-400 mt-1">Try adjusting your filters or date range.</p>
                </td>
              </tr>
            ) : (
              sortedSchedules.map(item => {
                const theme = getCategoryTheme(item, colorThemes);
                const isConflict = conflictIds.has(item.id);
                const assignedTeachers = item.teachers || [];
                const isAssigned = item.is_assigned && assignedTeachers.length > 0;

                return (
                  <tr 
                    key={item.id} 
                    className="hover:bg-slate-50/80 transition-colors group cursor-pointer"
                    onClick={() => onSelectClass && onSelectClass(item)}
                  >
                    {/* Class Name & Category */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-start gap-2.5">
                        <span className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${theme.dot}`} />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-900 group-hover:text-[#2563EB] transition-colors">
                              {item.name || item.title || 'Untitled Class'}
                            </span>
                            {isConflict && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-700">
                                <AlertCircle className="w-3 h-3" />
                                Conflict
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium border ${theme.badge}`}>
                              {theme.label}
                            </span>
                            {item.grade_range && (
                              <span className="text-[11px] text-slate-400">
                                Grades: {item.grade_range}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Day & Time */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5 font-medium text-slate-800">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>{item.class_day || item.start_date || 'Schedule varies'}</span>
                        </div>
                        {(item.start_time || item.end_time) && (
                          <div className="flex items-center gap-1.5 text-slate-500">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            <span>{item.start_time} - {item.end_time}</span>
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Campus / School */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5 text-slate-600">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span className="truncate max-w-[170px]" title={item.school_name ? `School: ${item.school_name}` : (item.campus_name || 'All Campuses')}>
                          {item.school_name || item.campus_name || 'All Campuses'}
                        </span>
                      </div>
                    </td>

                    {/* Enrollment */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        <span className="font-semibold text-slate-700">
                          {item.enrolled_count !== undefined ? item.enrolled_count : (item.capacity ? `0/${item.capacity}` : '—')}
                        </span>
                        {item.capacity && item.enrolled_count !== undefined && (
                          <span className="text-slate-400 text-[11px]">/ {item.capacity}</span>
                        )}
                      </div>
                    </td>

                    {/* Assigned Instructors */}
                    <td className="py-3.5 px-4">
                      {isAssigned ? (
                        <div className="space-y-1">
                          {assignedTeachers.map((t, idx) => {
                            const tName = t.name || t.admin_name || 'Instructor';
                            const initials = tName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
                            return (
                              <div key={idx} className="flex items-center gap-2">
                                <span className="w-5 h-5 rounded-full bg-blue-100 text-[#2563EB] flex items-center justify-center text-[10px] font-bold">
                                  {initials}
                                </span>
                                <span className="font-medium text-slate-800 truncate max-w-[140px]">
                                  {tName}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      ) : !isClassActive(item) ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-500 border border-slate-200">
                          Class Completed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
                          <AlertCircle className="w-3 h-3" />
                          Needs Instructor
                        </span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      {!isClassActive(item) ? (
                        <span className="inline-flex items-center px-2.5 py-1 text-[11px] font-semibold text-slate-400 bg-slate-50 rounded-lg border border-slate-200/60 cursor-not-allowed">
                          Completed
                        </span>
                      ) : isAssigned ? (
                        <button
                          onClick={() => onAssignInstructor && onAssignInstructor(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:border-slate-300 transition-colors shadow-xs"
                        >
                          <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Change</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => onAssignInstructor && onAssignInstructor(item)}
                          className="inline-flex items-center gap-1 px-3 py-1 text-[11px] font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-blue-700 transition-colors shadow-xs"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>Assign</span>
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
