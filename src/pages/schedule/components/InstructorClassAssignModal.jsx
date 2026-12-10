import { useState, useMemo, useCallback } from 'react';
import { 
  X, 
  Search, 
  Clock, 
  Users, 
  Check, 
  Loader2, 
  Tent, 
  Award, 
  GraduationCap,
  Calendar,
  UserPlus,
  CheckCircle2,
  BookOpen,
  AlertTriangle,
  Building2
} from 'lucide-react';
import { Modal } from '../../../components/ui/Modal';
import { 
  getCategoryTheme, 
  getDaysForClass,
  getTimesForClass,
  classMatchesDay,
  isClassActive,
  normalizeToIsoDate
} from '../utils/scheduleUtils';

export default function InstructorClassAssignModal({
  isOpen,
  onClose,
  instructor,
  schedules = [],
  colorThemes = null,
  initialCategory = 'belt',
  highlightedClassId = null,
  initialDay = 'all',
  initialDate = null,
  activeWeekDays = [],
  activeCampusId = null,
  onAssignmentSaved
}) {
  const [activeTab, setActiveTab] = useState(initialCategory || 'belt'); // 'camp' | 'belt' | 'partner'
  const [prevInitialCategory, setPrevInitialCategory] = useState(initialCategory);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'unassigned' | 'assigned_to_this' | 'assigned_to_others'
  const [dayFilter, setDayFilter] = useState(initialDay || 'all');
  const [prevInitialDay, setPrevInitialDay] = useState(initialDay);
  const [processingClassId, setProcessingClassId] = useState(null);
  const [successToast, setSuccessToast] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [localOverrides, setLocalOverrides] = useState({});
  const [pendingConflict, setPendingConflict] = useState(null); // { classItem, conflicts }

  const weekStartIso = activeWeekDays?.[0]?.dateString;
  const scheduleRemovalStorageKey = weekStartIso
    ? `schedule_removed_assignments_${activeCampusId || 'default'}_${weekStartIso}`
    : `schedule_removed_assignments_${activeCampusId || 'default'}`;

  const [removedScheduleAssignmentKeys, setRemovedScheduleAssignmentKeys] = useState(() => {
    try {
      const raw = localStorage.getItem(scheduleRemovalStorageKey);
      return new Set(raw ? JSON.parse(raw) : []);
    } catch {
      return new Set();
    }
  });

  const updateRemovedScheduleAssignment = useCallback((instId, classId, isRemoved) => {
    try {
      const raw = localStorage.getItem(scheduleRemovalStorageKey);
      const current = new Set(raw ? JSON.parse(raw) : []);
      const key = `${instId}_${classId}`;
      if (isRemoved) {
        current.add(key);
      } else {
        current.delete(key);
      }
      const arr = Array.from(current);
      localStorage.setItem(scheduleRemovalStorageKey, JSON.stringify(arr));
      setRemovedScheduleAssignmentKeys(new Set(arr));
    } catch (e) {
      console.error("Failed to update removed schedule assignments:", e);
    }
  }, [scheduleRemovalStorageKey]);

  if (initialDay !== prevInitialDay) {
    setPrevInitialDay(initialDay);
    setDayFilter(initialDay || 'all');
  }

  if (initialCategory && initialCategory !== prevInitialCategory) {
    setPrevInitialCategory(initialCategory);
    setActiveTab(initialCategory);
  }

  // Derive target date and day object for date-precise matching
  const targetDayObj = useMemo(() => {
    if (!activeWeekDays || activeWeekDays.length === 0) {
      if (initialDate && dayFilter !== 'all') {
        return { dateString: initialDate, dayName: dayFilter };
      }
      return null;
    }
    if (dayFilter !== 'all') {
      const df = dayFilter.toLowerCase();
      return activeWeekDays.find(d => 
        (d.dayName || '').toLowerCase() === df || 
        (d.shortName || '').toLowerCase() === df ||
        d.dateString === df
      ) || null;
    }
    return null;
  }, [activeWeekDays, dayFilter, initialDate]);

  const targetDateStr = (dayFilter !== 'all') ? (targetDayObj?.dateString || initialDate || null) : null;

  // Helper to categorize each schedule item into camp, partner, or belt
  const getProgramCategory = (item) => {
    const key = (item.program_key || item.program_type || '').toLowerCase();
    const title = (item.name || item.title || '').toLowerCase();
    if (key.includes('camp') || title.includes('camp')) return 'camp';
    if (key.includes('partner') || title.includes('partner')) return 'partner';
    return 'belt';
  };

  // Check if a class is assigned to this specific instructor on the schedule screen
  const isAssignedToThisInstructor = useCallback((classItem) => {
    if (!instructor) return false;
    const targetId = String(instructor.id);
    const cid = String(classItem.class_id || classItem.id);
    if (removedScheduleAssignmentKeys.has(`${targetId}_${cid}`)) {
      return false;
    }
    const teacherIds = (classItem.teacher_ids || (classItem.teachers || []).map(t => String(t.teacher_id || t.admin_id || t.id))).map(String);
    return teacherIds.includes(targetId);
  }, [instructor, removedScheduleAssignmentKeys]);

  // Helper to format minutes into 12-hour AM/PM string
  const formatMinutesTo12Hour = (totalMin) => {
    if (totalMin === null || isNaN(totalMin)) return '';
    const h24 = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    const mm = m < 10 ? `0${m}` : `${m}`;
    const ampm = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${h12}:${mm} ${ampm}`;
  };

  // Helper to detect conflicts between a target class and already assigned classes for this instructor
  const findConflictsForClass = useCallback((targetClass, assignedList) => {
    const targetId = String(targetClass.class_id || targetClass.id);
    const targetDays = getDaysForClass(targetClass);
    const targetTimes = getTimesForClass(targetClass);
    if (targetDays.length === 0 || targetTimes.start === null || targetTimes.end === null) {
      return [];
    }

    const conflictsList = [];
    (assignedList || []).forEach(other => {
      const otherId = String(other.class_id || other.id);
      if (otherId === targetId) return;

      const otherDays = getDaysForClass(other);
      const otherTimes = getTimesForClass(other);
      if (otherDays.length === 0 || otherTimes.start === null || otherTimes.end === null) return;

      const commonDays = targetDays.filter(d => otherDays.includes(d));
      if (commonDays.length === 0) return;

      // Completed or past classes cannot conflict
      if (!isClassActive(other) || !isClassActive(targetClass)) return;

      // Date range overlap check: If both classes have start/end dates, their calendar dates must overlap
      const isCampA = (targetClass.program_key || targetClass.program_type || '').toLowerCase().includes('camp');
      const isCampB = (other.program_key || other.program_type || '').toLowerCase().includes('camp');
      const sDateA = normalizeToIsoDate(targetClass.start_date);
      const eDateA = normalizeToIsoDate(targetClass.end_date) || (isCampA ? (sDateA || null) : null);
      const sDateB = normalizeToIsoDate(other.start_date);
      const eDateB = normalizeToIsoDate(other.end_date) || (isCampB ? (sDateB || null) : null);

      if (sDateA && eDateA && sDateB && eDateB) {
        if (sDateA > eDateB || eDateA < sDateB) {
          return; // Completely different calendar periods, no conflict!
        }
      }

      // Direct interval overlap: max(startA, startB) < min(endA, endB)
      if (Math.max(targetTimes.start, otherTimes.start) < Math.min(targetTimes.end, otherTimes.end)) {
        const overlapStart = Math.max(targetTimes.start, otherTimes.start);
        const overlapEnd = Math.min(targetTimes.end, otherTimes.end);
        conflictsList.push({
          conflictingClass: other,
          commonDays,
          overlapStart,
          overlapEnd,
          overlapText: `${formatMinutesTo12Hour(overlapStart)} - ${formatMinutesTo12Hour(overlapEnd)}`
        });
      }
    });

    return conflictsList;
  }, []);

  // Filter schedules to only ACTIVE classes (exclude completed, inactive, cancelled or expired classes)
  const activeSchedules = useMemo(() => {
    return (schedules || []).filter(item => isClassActive(item));
  }, [schedules]);

  // Combined active schedules with any local optimistic updates
  const localAssignments = useMemo(() => {
    return activeSchedules.map(item => {
      const cid = String(item.class_id || item.id);
      if (localOverrides[cid]) {
        return {
          ...item,
          ...localOverrides[cid]
        };
      }
      return item;
    });
  }, [activeSchedules, localOverrides]);

  // Program tabs config with counts (counts all active classes available for assignment)
  const tabCounts = useMemo(() => {
    const counts = { camp: 0, belt: 0, partner: 0 };
    (localAssignments || []).forEach(item => {
      const cat = getProgramCategory(item);
      if (counts[cat] !== undefined) {
        counts[cat]++;
      }
    });
    return counts;
  }, [localAssignments]);

  const tabs = [
    { id: 'belt', label: 'Belt Programs', icon: Award, count: tabCounts.belt },
    { id: 'camp', label: 'Camps', icon: Tent, count: tabCounts.camp },
    { id: 'partner', label: 'Partnerships', icon: GraduationCap, count: tabCounts.partner }
  ];

  // Days list extracted from available active classes in current tab (ordered Monday to Sunday)
  const availableDays = useMemo(() => {
    const ORDERED_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const daysSet = new Set();
    (localAssignments || []).forEach(item => {
      if (getProgramCategory(item) === activeTab) {
        const itemDays = getDaysForClass(item);
        if (itemDays.length > 0) {
          itemDays.forEach(d => daysSet.add(d));
        } else {
          const d = item.class_day || (item.schedule_display ? item.schedule_display.split(' ')[0] : '');
          if (d && d !== '—' && d !== 'Weekly') daysSet.add(d);
        }
      }
    });
    return ORDERED_DAYS.filter(d => daysSet.has(d));
  }, [localAssignments, activeTab]);

  // Filtered classes for current tab (strictly checking active date and active status)
  const tabClasses = useMemo(() => {
    const filtered = (localAssignments || []).filter(item => {
      // 1. Strict active check for target date
      if (!isClassActive(item, targetDateStr)) return false;

      // 2. Tab match
      if (getProgramCategory(item) !== activeTab) return false;

      // 3. Day / Date filter
      if (dayFilter !== 'all') {
        if (targetDayObj) {
          if (!classMatchesDay(item, targetDayObj)) return false;
        } else {
          const matchingDays = getDaysForClass(item);
          const dayFilterLower = dayFilter.toLowerCase();
          if (matchingDays.length > 0) {
            const matches = matchingDays.some(d => {
              const dl = d.toLowerCase();
              return dl === dayFilterLower || dl.startsWith(dayFilterLower.slice(0, 3));
            });
            if (!matches) return false;
          } else {
            const d = `${item.class_day || ''} ${item.schedule_display || ''}`.toLowerCase();
            if (!d.includes(dayFilterLower)) return false;
          }
        }
      } else if (activeWeekDays && activeWeekDays.length > 0) {
        // When 'All Days' is chosen, for camps check that it runs in this week;
        // recurring classes (belts & partnerships) are weekly ongoing programs and remain available
        const isCamp = (item.program_key || item.program_type || '').toLowerCase().includes('camp');
        if (isCamp) {
          const runsInWeek = activeWeekDays.some(day => classMatchesDay(item, day));
          if (!runsInWeek) return false;
        }
      }


      // 4. Status filter
      const isAssignedToThis = isAssignedToThisInstructor(item);
      const isUnassigned = !item.is_assigned || (item.teachers || []).length === 0;
      const isAssignedToOthers = !isUnassigned && !isAssignedToThis;

      if (statusFilter === 'unassigned' && !isUnassigned) return false;
      if (statusFilter === 'assigned_to_this' && !isAssignedToThis) return false;
      if (statusFilter === 'assigned_to_others' && !isAssignedToOthers) return false;

      // 5. Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const name = (item.name || item.title || '').toLowerCase();
        const time = (item.schedule_display || `${item.class_day || ''} ${item.start_time || ''}`).toLowerCase();
        const teacherNames = (item.teachers || []).map(t => (t.name || '').toLowerCase()).join(' ');
        return name.includes(q) || time.includes(q) || teacherNames.includes(q);
      }

      return true;
    });

    // If a class was clicked from the grid, sort that highlighted class to appear first
    if (highlightedClassId) {
      const targetCidStr = String(highlightedClassId);
      filtered.sort((a, b) => {
        const aMatches = String(a.class_id || a.id) === targetCidStr;
        const bMatches = String(b.class_id || b.id) === targetCidStr;
        if (aMatches && !bMatches) return -1;
        if (!aMatches && bMatches) return 1;
        return 0;
      });
    }

    return filtered;
  }, [localAssignments, activeTab, statusFilter, dayFilter, targetDateStr, targetDayObj, activeWeekDays, searchQuery, isAssignedToThisInstructor, highlightedClassId]);

  const totalAssignedToThis = useMemo(() => {
    return (localAssignments || []).filter(c => isAssignedToThisInstructor(c)).length;
  }, [localAssignments, isAssignedToThisInstructor]);

  // Instructor's currently assigned classes for collision checking
  const assignedClassesForThisInstructor = useMemo(() => {
    return (localAssignments || []).filter(c => isAssignedToThisInstructor(c));
  }, [localAssignments, isAssignedToThisInstructor]);

  if (!instructor) return null;

  const handleToggleAssign = async (classItem, shouldAssign) => {
    const classId = classItem.class_id || classItem.id;
    setProcessingClassId(classId);
    setErrorMessage('');
    setSuccessToast('');

    const targetTeacherId = String(instructor.id);

    // If removing from schedule screen: ONLY remove from the schedule screen grid
    // Keep the teacher assigned to the class in Belt Programs / Partnerships!
    if (!shouldAssign) {
      updateRemovedScheduleAssignment(targetTeacherId, classId, true);

      setLocalOverrides(prev => ({
        ...prev,
        [String(classId)]: {
          ...classItem,
          is_removed_from_schedule: true
        }
      }));

      const msg = `Removed "${classItem.name || classItem.title}" from ${instructor.name}'s schedule grid`;
      setSuccessToast(msg);
      setTimeout(() => setSuccessToast(''), 3000);

      const existingTeacherIds = (classItem.teacher_ids || (classItem.teachers || []).map(t => String(t.teacher_id || t.admin_id || t.id))).map(String);
      const updatedTeacherIds = existingTeacherIds.filter(id => id !== targetTeacherId);
      const updatedTeachers = (classItem.teachers || []).filter(t => String(t.teacher_id || t.admin_id || t.id) !== targetTeacherId);

      const updatedClassItem = {
        ...classItem,
        teacher_ids: updatedTeacherIds,
        teachers: updatedTeachers,
        is_assigned: updatedTeacherIds.length > 0,
        is_removed_from_schedule: true
      };

      if (onAssignmentSaved) {
        onAssignmentSaved(updatedClassItem, targetDateStr);
      }
      setProcessingClassId(null);
      return;
    }

    // shouldAssign === true
    // Strictly verify class is active when assigning
    if (!isClassActive(classItem, targetDateStr)) {
      setErrorMessage(`Cannot assign: "${classItem.name || classItem.title}" is already completed or inactive.`);
      setProcessingClassId(null);
      return;
    }

    try {
      // Un-remove from schedule grid if previously removed
      updateRemovedScheduleAssignment(targetTeacherId, classId, false);

      const existingTeacherIds = (classItem.teacher_ids || (classItem.teachers || []).map(t => String(t.teacher_id || t.admin_id || t.id))).map(String);

      const updatedTeachers = (classItem.teachers || []).some(t => String(t.teacher_id || t.admin_id || t.id) === targetTeacherId)
        ? classItem.teachers
        : [...(classItem.teachers || []), { id: targetTeacherId, name: instructor.name }];

      setLocalOverrides(prev => ({
        ...prev,
        [String(classId)]: {
          teacher_ids: [...existingTeacherIds, targetTeacherId],
          teachers: updatedTeachers,
          is_assigned: true,
          is_removed_from_schedule: false
        }
      }));

      const msg = `Assigned "${classItem.name || classItem.title}" to ${instructor.name}`;
      setSuccessToast(msg);
      setTimeout(() => setSuccessToast(''), 3000);

      const updatedClassItem = {
        ...classItem,
        teacher_ids: [...existingTeacherIds, targetTeacherId],
        teachers: updatedTeachers,
        is_assigned: true,
        is_removed_from_schedule: false
      };

      if (onAssignmentSaved) {
        onAssignmentSaved(updatedClassItem, targetDateStr);
      }
    } catch (err) {
      console.error('Failed to update class assignment:', err);
      setErrorMessage(err?.response?.data?.detail || err?.message || 'Failed to assign class');
    } finally {
      setProcessingClassId(null);
    }
  };

  // Click handler for Assign:
  // If a time collision is found with an already assigned class, display warning modal with 2 options (Cancel vs Assign with Warning)
  // If no collision, assign directly without prompt ("if no need that show like normally if")
  const handleAssignClick = (classItem) => {
    if (!isClassActive(classItem, targetDateStr)) {
      setErrorMessage(`Cannot assign: "${classItem.name || classItem.title}" is already completed or inactive.`);
      return;
    }
    const conflicts = findConflictsForClass(classItem, assignedClassesForThisInstructor);
    if (conflicts.length > 0) {
      setPendingConflict({
        classItem,
        conflicts
      });
    } else {
      handleToggleAssign(classItem, true);
    }
  };

  const handleConfirmConflictAssign = () => {
    if (!pendingConflict?.classItem) return;
    const itemToAssign = pendingConflict.classItem;
    setPendingConflict(null);
    handleToggleAssign(itemToAssign, true);
  };

  const handleCancelConflictAssign = () => {
    setPendingConflict(null);
  };

  const instructorFirstName = instructor.name?.split(' ')[0] || instructor.name || 'Instructor';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="full"
      noPadding
      contentClassName="flex-1 flex flex-col min-h-0 overflow-hidden"
      className="h-[calc(100vh-1rem)] sm:h-[calc(100vh-1.5rem)] max-h-[calc(100vh-1rem)] sm:max-h-[calc(100vh-1.5rem)] w-[calc(100vw-1rem)] sm:w-[calc(100vw-1.5rem)] max-w-none flex flex-col overflow-hidden bg-white shadow-2xl border border-slate-200/90 rounded-2xl sm:rounded-3xl"
    >
      {/* 1. Sleek Navigation Header (Replaces bulky avatar/title header) */}
      <div className="px-6 py-3.5 bg-white border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
        {/* Left: Program Segmented Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100/90 rounded-xl w-fit shrink-0">
          {tabs.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setSearchQuery('');
                  setDayFilter('all');
                }}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-blue-600 stroke-[2.5]' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                  isActive ? 'bg-blue-100 text-blue-800' : 'bg-slate-200/90 text-slate-600'
                }`}>
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Right: Search + Assigned Badge + Close Button */}
        <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
          {/* Search Box */}
          <div className="relative flex-1 sm:w-[260px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${tabs.find(t => t.id === activeTab)?.label}...`}
              className="w-full pl-8.5 pr-8 py-1.5 h-8.5 bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 focus:border-blue-500 rounded-xl text-xs font-semibold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/15 transition-all shadow-2xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Assigned Counter Pill */}
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-200/80 text-xs font-bold shadow-2xs shrink-0">
            <Check className="w-3.5 h-3.5 stroke-[3] text-emerald-600" />
            <span>{totalAssignedToThis} Assigned</span>
          </div>

          {/* Close Button */}
          <button
            type="button"
            onClick={onClose}
            className="w-8.5 h-8.5 flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-all cursor-pointer border border-slate-200/80 shadow-2xs shrink-0"
            title="Close"
          >
            <X className="w-4 h-4 stroke-[2.2]" />
          </button>
        </div>
      </div>

      {/* 2. Sub-Header: Day Filter Pills & Status Filter */}
      <div className="px-6 py-2.5 bg-slate-50/70 border-b border-slate-200/70 flex flex-wrap items-center justify-between gap-3 shrink-0 text-xs">
        {/* Days Filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar py-0.5">
          <span className="text-[10.5px] font-extrabold text-slate-400 uppercase tracking-wider mr-1 flex items-center gap-1 shrink-0">
            <Calendar className="w-3 h-3 text-slate-400" />
            <span>Day:</span>
          </span>
          <button
            type="button"
            onClick={() => setDayFilter('all')}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              dayFilter === 'all'
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
            }`}
          >
            All Days
          </button>
          {availableDays.map(day => (
            <button
              key={day}
              type="button"
              onClick={() => setDayFilter(day)}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                dayFilter === day
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
              }`}
            >
              {day}
            </button>
          ))}
        </div>

        {/* Active Scope Badge */}
        <div className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-800 rounded-lg border border-emerald-200/80 text-[11px] font-bold shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
          <span>
            {targetDayObj?.dayName 
              ? `Active on ${targetDayObj.dayName} (${targetDayObj.formattedLabel || targetDayObj.dateString})` 
              : targetDateStr 
              ? `Active on ${targetDateStr}` 
              : 'Active classes only'}
          </span>
        </div>

        {/* Status Filters */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              statusFilter === 'all'
                ? 'bg-slate-900 text-white shadow-2xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
            }`}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('unassigned')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              statusFilter === 'unassigned'
                ? 'bg-amber-500 text-white shadow-2xs'
                : 'bg-white text-amber-800 border border-amber-200/80 hover:bg-amber-50'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusFilter === 'unassigned' ? 'bg-white' : 'bg-amber-400'}`} />
            <span>Unassigned</span>
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('assigned_to_this')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              statusFilter === 'assigned_to_this'
                ? 'bg-emerald-600 text-white shadow-2xs'
                : 'bg-white text-emerald-800 border border-emerald-200/80 hover:bg-emerald-50'
            }`}
          >
            <Check className="w-3 h-3 stroke-[3]" />
            <span>Assigned ({instructorFirstName})</span>
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('assigned_to_others')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              statusFilter === 'assigned_to_others'
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
            }`}
          >
            Others
          </button>
        </div>
      </div>

      {/* Dynamic Alerts */}
      {(successToast || errorMessage) && (
        <div className="px-6 py-2 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-xs animate-fadeIn">
          {successToast && (
            <div className="flex items-center gap-2 text-emerald-800 font-bold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{successToast}</span>
            </div>
          )}
          {errorMessage && (
            <div className="flex items-center gap-2 text-rose-800 font-bold">
              <X className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>
      )}

      {/* 4. Scrollable Class Cards Grid */}
      <div className="p-6 overflow-y-auto flex-1 custom-scrollbar bg-slate-50/60">
        {tabClasses.length === 0 ? (
          <div className="py-16 text-center bg-white rounded-2xl border border-dashed border-slate-200 text-slate-400 space-y-3 max-w-md mx-auto shadow-xs p-6">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-500 flex items-center justify-center mx-auto shadow-2xs">
              <BookOpen className="w-6 h-6" />
            </div>
            <div className="text-sm font-extrabold text-slate-800">No classes match this filter</div>
            <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
              {searchQuery 
                ? `No ${tabs.find(t => t.id === activeTab)?.label} matching "${searchQuery}"`
                : `There are currently no classes available under the selected day or status filter.`
              }
            </p>
            {(searchQuery || statusFilter !== 'all' || dayFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                  setDayFilter('all');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
              >
                <span>Reset all filters</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
            {tabClasses.map(classItem => {
              const classId = classItem.class_id || classItem.id;
              const isAssignedToThis = isAssignedToThisInstructor(classItem);
              const isProcessing = processingClassId === classId;
              const isTargetHighlighted = highlightedClassId && String(classId) === String(highlightedClassId);
              const theme = getCategoryTheme(classItem, colorThemes);
              const otherTeachers = (classItem.teachers || []).filter(
                t => String(t.teacher_id || t.admin_id || t.id) !== String(instructor.id)
              );
              const isUnassigned = !classItem.is_assigned || (classItem.teachers || []).length === 0;

              // Check for conflict against instructor's already assigned classes
              const conflicts = findConflictsForClass(classItem, assignedClassesForThisInstructor);
              const hasConflict = conflicts.length > 0;

              return (
                <div
                  key={classId}
                  className={`bg-white rounded-2xl p-5 border transition-all duration-200 flex flex-col justify-between hover:shadow-lg relative group ${
                    isTargetHighlighted
                      ? 'border-blue-500 ring-4 ring-blue-500/25 shadow-md bg-blue-50/20'
                      : isAssignedToThis
                      ? hasConflict
                        ? 'border-rose-400 ring-2 ring-rose-500/20 shadow-sm bg-rose-50/15'
                        : 'border-emerald-400 ring-2 ring-emerald-500/15 shadow-sm'
                      : hasConflict
                      ? 'border-amber-300 hover:border-amber-400 hover:shadow-md'
                      : 'border-slate-200/90 hover:border-blue-400/80 hover:shadow-md'
                  }`}
                >
                  {/* Card Body */}
                  <div>
                    {/* Category & Status */}
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${theme.dot}`} />
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider border truncate ${theme.badge}`}>
                          {theme.tag || theme.label}
                        </span>
                      </div>

                      {isAssignedToThis ? (
                        hasConflict ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-rose-100 text-rose-800 border border-rose-300 shadow-2xs shrink-0" title="Scheduling Conflict with another assigned class">
                            <AlertTriangle className="w-3 h-3 stroke-[2.5] text-rose-600" />
                            <span>Conflict Alert</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs shrink-0">
                            <Check className="w-3 h-3 stroke-[3] text-emerald-600" />
                            <span>Assigned</span>
                          </span>
                        )
                      ) : hasConflict ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-amber-50 text-amber-800 border border-amber-300/90 shrink-0" title="Schedule overlaps with an assigned class">
                          <AlertTriangle className="w-3 h-3 text-amber-600 stroke-[2.5]" />
                          <span>Overlap Warning</span>
                        </span>
                      ) : isUnassigned ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-amber-50 text-amber-700 border border-amber-200/90 shrink-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                          <span>Unassigned</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold bg-slate-100 text-slate-600 border border-slate-200 shrink-0">
                          Assigned
                        </span>
                      )}
                    </div>

                    {/* Class Title */}
                    <h3 className="font-bold text-[13.5px] text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-2 leading-snug">
                      {classItem.name || classItem.title}
                    </h3>

                    {/* Partner School Badge (if partnership) */}
                    {(classItem.school_name || classItem.partner_school_name || (classItem.program_key === 'partner' && classItem.details)) && (
                      <div className="mt-1.5 flex items-center gap-1.5 text-xs font-bold text-teal-900 bg-teal-50 px-2.5 py-1 rounded-lg border border-teal-200/80 w-fit">
                        <Building2 className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                        <span className="truncate">{classItem.school_name || classItem.partner_school_name || classItem.details}</span>
                      </div>
                    )}

                    {/* Schedule Time Box */}
                    <div className="mt-3 flex items-center gap-2 px-3 py-2 bg-slate-50/90 rounded-xl border border-slate-200/70 text-slate-700">
                      <Clock className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      <span className="text-xs font-bold text-slate-800 truncate">
                        {classItem.schedule_display || `${classItem.class_day || ''} • ${classItem.start_time || ''}`}
                      </span>
                    </div>

                    {/* Active Period / Session Dates */}
                    {(classItem.start_date || classItem.end_date) && (
                      <div className="mt-2 text-[10.5px] font-semibold text-slate-500 flex items-center gap-1.5 px-1 truncate">
                        <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="truncate">
                          {classItem.start_date && classItem.end_date
                            ? `${classItem.start_date} to ${classItem.end_date}`
                            : classItem.start_date
                            ? `Starts ${classItem.start_date}`
                            : `Ends ${classItem.end_date}`}
                        </span>
                      </div>
                    )}

                    {/* Conflict Highlight Banner on the Card */}
                    {hasConflict && (
                      <div className={`mt-2.5 flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold ${
                        isAssignedToThis 
                          ? 'bg-rose-50 text-rose-900 border-rose-200/90' 
                          : 'bg-amber-50/90 text-amber-900 border-amber-200/90'
                      }`}>
                        <AlertTriangle className={`w-3.5 h-3.5 shrink-0 ${isAssignedToThis ? 'text-rose-600' : 'text-amber-600'}`} />
                        <span className="truncate">
                          {isAssignedToThis ? 'Conflicts with: ' : 'Overlaps: '}
                          {conflicts[0].conflictingClass.name} ({conflicts[0].commonDays.join(', ')})
                        </span>
                      </div>
                    )}

                    {/* Meta Info */}
                    <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500 font-medium">
                      <div className="flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        <span>{classItem.student_count || 0} students enrolled</span>
                      </div>

                      {otherTeachers.length > 0 && (
                        <span className="truncate max-w-[130px] font-semibold text-slate-600" title={otherTeachers.map(t => t.name).join(', ')}>
                          Co-teach: {otherTeachers.map(t => t.name?.split(' ')[0]).join(', ')}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Card Action Button */}
                  <div className="mt-4 pt-3 border-t border-slate-100">
                    {isAssignedToThis ? (
                      <div className={`flex items-center justify-between gap-2 p-1.5 rounded-xl border ${
                        hasConflict ? 'bg-rose-50/80 border-rose-200' : 'bg-emerald-50/90 border-emerald-200/90'
                      }`}>
                        <div className={`flex items-center gap-2 px-2 text-xs font-bold truncate ${
                          hasConflict ? 'text-rose-900' : 'text-emerald-800'
                        }`}>
                          <div className={`w-5 h-5 rounded-lg flex items-center justify-center shrink-0 ${
                            hasConflict ? 'bg-rose-200 text-rose-800' : 'bg-emerald-200/80 text-emerald-800'
                          }`}>
                            {hasConflict ? (
                              <AlertTriangle className="w-3 h-3 stroke-[2.5]" />
                            ) : (
                              <Check className="w-3 h-3 stroke-[3]" />
                            )}
                          </div>
                          <span className="truncate">
                            {hasConflict ? 'Assigned (Conflict)' : `Assigned to ${instructorFirstName}`}
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={isProcessing}
                          onClick={() => handleToggleAssign(classItem, false)}
                          className="px-2.5 py-1 text-[11px] font-bold text-rose-600 hover:text-white hover:bg-rose-600 border border-rose-200 hover:border-rose-600 rounded-lg transition-all cursor-pointer shadow-2xs flex items-center gap-1 disabled:opacity-50 shrink-0"
                          title={`Remove assignment from ${instructorFirstName}`}
                        >
                          {isProcessing ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <>
                              <X className="w-3 h-3 stroke-[2.5]" />
                              <span>Remove</span>
                            </>
                          )}
                        </button>
                      </div>
                    ) : hasConflict ? (
                      <button
                        type="button"
                        disabled={isProcessing}
                        onClick={() => handleAssignClick(classItem)}
                        className="w-full py-2.5 px-3.5 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 active:bg-amber-800 rounded-xl transition-all shadow-xs hover:shadow-md hover:shadow-amber-500/25 active:scale-[0.99] cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                      >
                        {isProcessing ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <>
                            <AlertTriangle className="w-3.5 h-3.5 stroke-[2.5]" />
                            <span>Assign to {instructorFirstName} (Has Conflict)</span>
                          </>
                        )}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isProcessing}
                        onClick={() => handleAssignClick(classItem)}
                        className="w-full py-2.5 px-3.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-xl transition-all shadow-xs hover:shadow-md hover:shadow-blue-500/20 active:scale-[0.99] cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                      >
                        {isProcessing ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <>
                            <UserPlus className="w-3.5 h-3.5 stroke-[2.5]" />
                            <span>Assign to {instructorFirstName}</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 5. Executive Bottom Action Bar */}
      <div className="px-6 py-3.5 bg-white border-t border-slate-200/80 flex items-center justify-between shrink-0 mt-auto shadow-xs">
        <div className="flex items-center gap-2.5 text-xs text-slate-500 font-medium">
          <span>
            Showing <strong className="text-slate-800 font-extrabold">{tabClasses.length}</strong> {tabs.find(t => t.id === activeTab)?.label}
          </span>
          <span className="text-slate-300">•</span>
          <span className="text-emerald-700 font-bold">
            {tabClasses.filter(c => isAssignedToThisInstructor(c)).length} assigned to {instructorFirstName}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-5 rounded-xl bg-slate-900 hover:bg-slate-800 active:scale-[0.98] text-white font-bold text-xs transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
          >
            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Done</span>
          </button>
        </div>
      </div>

      {/* 6. Conflict Warning Dialog with Two Options (Cancel vs Assign with Warning) */}
      {pendingConflict && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-fadeIn"
          onClick={handleCancelConflictAssign}
        >
          <div
            className="bg-white rounded-3xl shadow-2xl border border-rose-200/90 w-full max-w-lg overflow-hidden animate-scaleIn flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Alert Header */}
            <div className="px-6 py-5 bg-gradient-to-r from-rose-50 via-white to-amber-50/40 border-b border-rose-100 flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0 shadow-2xs border border-rose-200/80">
                <AlertTriangle className="w-6 h-6 stroke-[2.3]" />
              </div>
              <div className="flex-1 min-w-0 pr-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-extrabold text-slate-900 tracking-tight">
                    Schedule Conflict Warning
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-100 text-rose-800 border border-rose-200">
                    Time Overlap
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Assigning this class will create a schedule collision for <strong className="text-slate-800 font-bold">{instructor.name}</strong>.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCancelConflictAssign}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-xl hover:bg-slate-100 transition-colors"
                title="Cancel"
              >
                <X className="w-4 h-4 stroke-[2.5]" />
              </button>
            </div>

            {/* Conflict Details */}
            <div className="p-6 space-y-4 text-xs bg-white">
              {/* Collision Summary Badge */}
              <div className="p-3 bg-rose-50/90 border border-rose-200 rounded-2xl flex items-center gap-3 text-rose-950">
                <div className="w-8 h-8 rounded-xl bg-rose-200/80 text-rose-800 flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4 stroke-[2.5]" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[10.5px] font-black uppercase tracking-wider text-rose-700">Overlapping Schedule Detected</div>
                  <div className="font-extrabold text-xs text-rose-950">
                    {pendingConflict.conflicts[0].commonDays.join(', ')} • {pendingConflict.conflicts[0].overlapText}
                  </div>
                </div>
              </div>

              {/* Classes Compared */}
              <div className="space-y-2.5">
                {/* Class to be assigned */}
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                  <div className="text-[10px] font-extrabold text-blue-600 uppercase tracking-wider mb-1 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                    <span>Class to Assign</span>
                  </div>
                  <div className="font-bold text-slate-900 text-sm truncate">
                    {pendingConflict.classItem.name || pendingConflict.classItem.title}
                  </div>
                  <div className="text-slate-500 text-xs mt-1 flex items-center gap-1.5 font-medium">
                    <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>
                      {pendingConflict.classItem.schedule_display || `${pendingConflict.classItem.class_day || ''} • ${pendingConflict.classItem.start_time || ''}`}
                    </span>
                  </div>
                </div>

                {/* Conflicting Assigned Class */}
                <div className="p-3 rounded-2xl bg-amber-50/60 border border-amber-200/80">
                  <div className="text-[10px] font-extrabold text-amber-700 uppercase tracking-wider mb-1 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                    <span>Conflicts With Already Assigned</span>
                  </div>
                  <div className="font-bold text-slate-900 text-sm truncate">
                    {pendingConflict.conflicts[0].conflictingClass.name || pendingConflict.conflicts[0].conflictingClass.title}
                  </div>
                  <div className="text-slate-600 text-xs mt-1 flex items-center gap-1.5 font-medium">
                    <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>
                      {pendingConflict.conflicts[0].conflictingClass.schedule_display || `${pendingConflict.conflicts[0].conflictingClass.class_day || ''} • ${pendingConflict.conflicts[0].conflictingClass.start_time || ''}`}
                    </span>
                  </div>
                </div>
              </div>

              <p className="text-[11.5px] text-slate-500 leading-relaxed bg-slate-50/80 p-3 rounded-xl border border-slate-100">
                ⚠️ If you proceed with this assignment, both classes will be assigned to <strong>{instructor.name}</strong>, and will be displayed with a <strong className="text-rose-700">red conflict alert</strong> on the schedule grid.
              </p>
            </div>

            {/* Two Options Action Footer */}
            <div className="px-6 py-4 bg-slate-50/80 border-t border-slate-200/80 flex items-center justify-end gap-3">
              {/* Option 1: Cancel */}
              <button
                type="button"
                onClick={handleCancelConflictAssign}
                className="h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs transition-colors cursor-pointer shadow-2xs"
              >
                Cancel
              </button>

              {/* Option 2: Assign with Conflict Alert */}
              <button
                type="button"
                onClick={handleConfirmConflictAssign}
                className="h-10 px-5 rounded-xl bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white font-extrabold text-xs transition-all shadow-sm hover:shadow-md hover:shadow-rose-500/25 active:scale-[0.98] cursor-pointer flex items-center gap-2"
              >
                <AlertTriangle className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Assign with Conflict Alert</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
