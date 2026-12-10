import { useState, useEffect, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Search,
  Tent,
  Award,
  GraduationCap,
  UserCheck,
  UserPlus,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import TeacherAssignModal from './TeacherAssignModal';
import { teacherService } from '../services/teachersApi';

export default function TeacherScheduleView({
  activeCampusId,
  selectedCampusFilter
}) {
  const [schedules, setSchedules] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [programFilter, setProgramFilter] = useState('all'); // 'all' | 'camp' | 'belt' | 'partner'
  const [assignmentFilter, setAssignmentFilter] = useState('all'); // 'all' | 'assigned' | 'unassigned'

  const [selectedScheduleForModal, setSelectedScheduleForModal] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Fetch unified schedule assignments
  const fetchSchedules = useCallback(async () => {
    setIsLoading(true);
    try {
      const targetCampus = activeCampusId || (selectedCampusFilter !== 'all' && selectedCampusFilter !== 'unassigned' ? selectedCampusFilter : null);
      const params = {};
      if (targetCampus) {
        params.campus_id = targetCampus;
      }
      if (programFilter !== 'all') {
        params.program_type = programFilter;
      }
      params.status = 'active';
      params.active_only = true;

      const res = await teacherService.getScheduleAssignments(params);
      setSchedules(res.schedules || []);
      setTeachers(res.teachers || []);
      setStats(res.stats || null);
    } catch (err) {
      console.error('Failed to load schedule assignments:', err);
    } finally {
      setIsLoading(false);
    }
  }, [activeCampusId, selectedCampusFilter, programFilter]);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    fetchSchedules();
  }, [fetchSchedules]);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Client-side filtering by search query & assignment status
  const filteredSchedules = useMemo(() => {
    return schedules.filter(item => {
      // Search query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = (item.name || item.title || '').toLowerCase().includes(q);
        const matchesDetails = (item.details || '').toLowerCase().includes(q);
        const matchesDay = (item.class_day || '').toLowerCase().includes(q);
        const matchesCampus = (item.campus_name || '').toLowerCase().includes(q);
        const matchesTeacher = (item.teachers || []).some(t => 
          (t.name || t.admin_name || '').toLowerCase().includes(q) ||
          (t.email || t.admin_email || '').toLowerCase().includes(q)
        );
        if (!matchesName && !matchesDetails && !matchesDay && !matchesCampus && !matchesTeacher) {
          return false;
        }
      }

      // Assignment status filter
      if (assignmentFilter === 'assigned' && !item.is_assigned) {
        return false;
      }
      if (assignmentFilter === 'unassigned' && item.is_assigned) {
        return false;
      }

      return true;
    });
  }, [schedules, searchQuery, assignmentFilter]);

  const handleOpenAssignModal = (schedule) => {
    setSelectedScheduleForModal(schedule);
    setIsModalOpen(true);
  };

  const handleAssignmentSaved = () => {
    fetchSchedules();
  };

  // Helper for program badge & calendar styling
  const getTrackTheme = (programKey) => {
    const key = (programKey || '').toLowerCase();
    if (key.includes('camp')) {
      return {
        badgeBg: 'bg-amber-50 text-amber-800 border-amber-200/80',
        calendarHeader: 'bg-amber-600',
        accentBorder: 'border-l-4 border-l-amber-500'
      };
    }
    if (key.includes('belt')) {
      return {
        badgeBg: 'bg-indigo-50 text-indigo-800 border-indigo-200/80',
        calendarHeader: 'bg-indigo-600',
        accentBorder: 'border-l-4 border-l-indigo-500'
      };
    }
    return {
      badgeBg: 'bg-teal-50 text-teal-800 border-teal-200/80',
      calendarHeader: 'bg-teal-600',
      accentBorder: 'border-l-4 border-l-teal-500'
    };
  };

  // Parse date badge details
  const getCalendarDisplay = (item) => {
    const dateStr = item.start_date;
    if (dateStr && dateStr.length >= 10) {
      try {
        const d = new Date(dateStr + 'T00:00:00');
        const month = d.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
        const day = d.getDate();
        const weekday = item.class_day || d.toLocaleDateString('en-US', { weekday: 'short' });
        return { month, day, weekday };
      } catch {
        // fallback
      }
    }
    return {
      month: 'CLASS',
      day: '—',
      weekday: item.class_day || 'SCHEDULE'
    };
  };

  return (
    <div className="space-y-6">
      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search classes by name, instructor, time, or location..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl text-xs text-slate-800 placeholder-slate-400 transition-all"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Program Track Tabs */}
            <div className="flex items-center bg-slate-100/80 p-1 rounded-xl gap-1">
              {[
                { key: 'all', label: 'All Tracks' },
                { key: 'camp', label: 'Camps', icon: Tent },
                { key: 'belt', label: 'Belts', icon: Award },
                { key: 'partner', label: 'Partners', icon: GraduationCap }
              ].map(tab => {
                const isSelected = programFilter === tab.key;
                const TabIcon = tab.icon;
                return (
                  <button
                    key={tab.key}
                    onClick={() => setProgramFilter(tab.key)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-white text-blue-600 shadow-sm font-bold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {TabIcon && <TabIcon className="w-3.5 h-3.5" />}
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Status Tabs */}
            <div className="flex items-center bg-slate-100/80 p-1 rounded-xl gap-1">
              {[
                { 
                  key: 'all', 
                  label: 'All Status', 
                  count: stats?.total_classes ?? schedules.length 
                },
                { 
                  key: 'assigned', 
                  label: 'Assigned', 
                  count: stats?.assigned_count ?? schedules.filter(s => s.is_assigned).length 
                },
                { 
                  key: 'unassigned', 
                  label: 'Needs Teacher', 
                  count: stats?.unassigned_count ?? schedules.filter(s => !s.is_assigned).length,
                  highlight: (stats?.unassigned_count ?? schedules.filter(s => !s.is_assigned).length) > 0
                }
              ].map(statusTab => {
                const isSelected = assignmentFilter === statusTab.key;
                return (
                  <button
                    key={statusTab.key}
                    onClick={() => setAssignmentFilter(statusTab.key)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-white text-slate-900 shadow-sm font-bold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>{statusTab.label}</span>
                    {typeof statusTab.count === 'number' && (
                      <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                        statusTab.highlight && statusTab.key === 'unassigned'
                          ? isSelected ? 'bg-amber-100 text-amber-800' : 'bg-amber-100/80 text-amber-700'
                          : isSelected ? 'bg-slate-100 text-slate-700' : 'bg-slate-200/70 text-slate-600'
                      }`}>
                        {statusTab.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Refresh Button */}
            <Button
              variant="outline"
              size="sm"
              icon={RefreshCw}
              onClick={fetchSchedules}
              disabled={isLoading}
              className={isLoading ? 'animate-spin' : ''}
              title="Refresh schedule list"
            />
          </div>
        </div>
      </div>

      {/* Schedule Items List */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map(idx => (
            <div key={idx} className="bg-white rounded-2xl p-5 border border-slate-200/70 shadow-sm flex items-center justify-between animate-pulse">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-slate-100 rounded-xl" />
                <div className="space-y-2">
                  <div className="w-48 h-4 bg-slate-200 rounded" />
                  <div className="w-32 h-3 bg-slate-100 rounded" />
                </div>
              </div>
              <div className="w-28 h-9 bg-slate-100 rounded-xl" />
            </div>
          ))}
        </div>
      ) : filteredSchedules.length === 0 ? (
        <Card className="text-center py-16 bg-white border border-slate-200/80 rounded-2xl shadow-sm">
          <div className="max-w-md mx-auto space-y-3">
            <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto text-slate-400">
              <Calendar className="w-8 h-8" />
            </div>
            <h4 className="text-base font-bold text-slate-800">No classes found</h4>
            <p className="text-xs text-slate-500">
              {searchQuery || programFilter !== 'all' || assignmentFilter !== 'all'
                ? 'Try adjusting your search criteria or program track filter.'
                : 'No active classes are currently scheduled in this campus.'}
            </p>
          </div>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredSchedules.map(item => {
            const theme = getTrackTheme(item.program_key);
            const cal = getCalendarDisplay(item);
            const assignedTeachers = item.teachers || [];
            const hasTeachers = assignedTeachers.length > 0;
            const progKey = (item.program_key || '').toLowerCase();

            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm hover:shadow-md transition-all duration-200 ${theme.accentBorder}`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Left Block: Calendar Box + Class Details */}
                  <div className="flex items-start gap-4 min-w-0">
                    {/* Calendar Badge */}
                    <div className="w-16 shrink-0 bg-slate-50 border border-slate-200 rounded-xl overflow-hidden text-center shadow-sm">
                      <div className={`${theme.calendarHeader} text-white text-[10px] font-extrabold uppercase py-1 tracking-wider`}>
                        {cal.month}
                      </div>
                      <div className="py-1 text-xl font-black text-slate-900 leading-none">
                        {cal.day}
                      </div>
                      <div className="pb-1 text-[9px] font-bold text-slate-500 uppercase tracking-tight">
                        {cal.weekday}
                      </div>
                    </div>

                    {/* Class Information */}
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border ${theme.badgeBg}`}>
                          {progKey.includes('camp') ? (
                            <Tent className="w-3 h-3" />
                          ) : progKey.includes('belt') ? (
                            <Award className="w-3 h-3" />
                          ) : (
                            <GraduationCap className="w-3 h-3" />
                          )}
                          {item.program_type}
                        </span>

                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 bg-slate-50 px-2 py-0.5 rounded-lg border border-slate-200/60">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          {item.campus_name || 'Campus'}
                        </span>

                        {item.student_count > 0 && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 bg-slate-50 px-2 py-0.5 rounded-lg border border-slate-200/60">
                            <Users className="w-3 h-3 text-slate-400" />
                            {item.student_count} Enrolled
                          </span>
                        )}
                      </div>

                      <h4 className="text-base font-bold text-slate-900 truncate">
                        {item.name || item.title}
                      </h4>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span className="flex items-center gap-1.5 font-medium">
                          <Clock className="w-3.5 h-3.5 text-blue-600" />
                          {item.schedule_display}
                        </span>

                        {item.details && (
                          <span className="text-slate-400 hidden sm:inline">
                            &bull;
                          </span>
                        )}

                        {item.details && (
                          <span className="text-slate-600 font-medium">
                            {item.details}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right Block: Assigned Instructor & Actions */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between lg:justify-end gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100 shrink-0">
                    {/* Instructor Badges */}
                    <div className="min-w-[190px]">
                      {hasTeachers ? (
                        <div className="space-y-1">
                          <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">
                            Assigned Instructor{assignedTeachers.length > 1 ? 's' : ''}
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {assignedTeachers.map(t => (
                              <div
                                key={t.admin_id || t.teacher_id}
                                className="inline-flex items-center gap-2 px-2.5 py-1 bg-blue-50/70 border border-blue-200/70 rounded-xl text-xs font-semibold text-blue-900"
                              >
                                <div className="w-5 h-5 rounded-full bg-blue-600 text-white font-bold text-[10px] flex items-center justify-center">
                                  {(t.name || t.admin_name || 'I').charAt(0).toUpperCase()}
                                </div>
                                <span className="truncate max-w-[140px]">{t.name || t.admin_name}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-xl text-xs font-bold text-amber-700">
                          <AlertCircle className="w-3.5 h-3.5" />
                          <span>No Instructor Assigned</span>
                        </div>
                      )}
                    </div>

                    {/* Manage Button */}
                    <Button
                      variant={hasTeachers ? 'outline' : 'primary'}
                      size="sm"
                      icon={hasTeachers ? UserCheck : UserPlus}
                      onClick={() => handleOpenAssignModal(item)}
                      className="shrink-0"
                    >
                      {hasTeachers ? 'Manage Assignment' : 'Assign Instructor'}
                    </Button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Assignment Modal with Automatic Email Dispatch */}
      {isModalOpen && selectedScheduleForModal && (
        <TeacherAssignModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedScheduleForModal(null);
          }}
          scheduleItem={selectedScheduleForModal}
          availableTeachers={teachers}
          onAssignmentSaved={handleAssignmentSaved}
        />
      )}
    </div>
  );
}
