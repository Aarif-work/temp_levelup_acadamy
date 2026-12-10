import { useState, useMemo, useEffect, useRef, useCallback, Fragment } from 'react';
import { 
  Users, 
  AlertTriangle, 
  Plus, 
  Minus,
  X, 
  RotateCcw, 
  Calendar, 
  Clock, 
  Sparkles,
  Check,
  Trash2,
  Undo2,
  Search,
  Filter,
  RefreshCw,
  Mail,
  Phone,
  User,
  UserPlus,
  GripVertical,
  Building2,
  ArrowDownUp,
  ArrowLeftRight,
  Globe,
  FileEdit,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { Modal } from '../../../components/ui/Modal';
import { 
  getCategoryTheme, 
  getBeltAccentColor,
  getStatusConfig,
  DEFAULT_TIME_SLOTS, 
  classMatchesDay,
  isClassActive,
  getTimesForClass,
  parseTimeToMinutes,
  formatLocalDateString
} from '../utils/scheduleUtils';
import { teacherService } from '../../teachers/services/teachersApi';
import InstructorClassAssignModal from './InstructorClassAssignModal';
import ReassignInstructorModal from './ReassignInstructorModal';
import AddInstructorToDayModal from './AddInstructorToDayModal';

// Common presets for quick time slot addition
const COMMON_PRESET_SLOTS = [
  { id: 'morning_early', label: '8 AM', timeRange: '8:00 AM - 10:00 AM', startMin: 480, endMin: 600 },
  { id: 'morning', label: '9 AM', timeRange: '9:00 AM - 1:00 PM', startMin: 540, endMin: 780 },
  { id: 'morning_mid', label: '10 AM', timeRange: '10:00 AM - 12:00 PM', startMin: 600, endMin: 720 },
  { id: 'morning_late', label: '11 AM', timeRange: '11:00 AM - 1:00 PM', startMin: 660, endMin: 780 },
  { id: 'noon', label: '12 PM', timeRange: '12:00 PM - 2:00 PM', startMin: 720, endMin: 840 },
  { id: 'afternoon_early', label: '1 PM', timeRange: '1:00 PM - 3:00 PM', startMin: 780, endMin: 900 },
  { id: 'afternoon_1', label: '2 PM', timeRange: '2:00 PM - 4:00 PM', startMin: 840, endMin: 960 },
  { id: 'afternoon_mid', label: '3 PM', timeRange: '3:00 PM - 5:00 PM', startMin: 900, endMin: 1020 },
  { id: 'afternoon_2', label: '4 PM', timeRange: '4:00 PM - 6:00 PM', startMin: 960, endMin: 1080 },
  { id: 'evening_early', label: '5 PM', timeRange: '5:00 PM - 7:00 PM', startMin: 1020, endMin: 1140 },
  { id: 'evening', label: '6 PM', timeRange: '6:00 PM - 8:00 PM', startMin: 1080, endMin: 1200 },
  { id: 'evening_mid', label: '7 PM', timeRange: '7:00 PM - 9:00 PM', startMin: 1140, endMin: 1260 },
  { id: 'evening_late', label: '8 PM', timeRange: '8:00 PM - 10:00 PM', startMin: 1200, endMin: 1320 }
];

function format24to12(timeStr) {
  if (!timeStr) return '';
  const clean = String(timeStr).trim();
  if (/am|pm/i.test(clean)) return clean;
  const parts = clean.split(':');
  if (parts.length >= 2) {
    let h = parseInt(parts[0], 10);
    if (isNaN(h)) return clean;
    const m = parts[1].padStart(2, '0');
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${m} ${ampm}`;
  }
  return clean;
}

function formatMinutesTo12(mins) {
  if (mins === null || isNaN(mins)) return '';
  let h = Math.floor(mins / 60);
  const m = String(mins % 60).padStart(2, '0');
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${m} ${ampm}`;
}

// Sanitizes daySpecificSlots map by removing stale overrides where no class exists and slots match global
function sanitizeDaySpecificSlots(daySlotsMap, baseCustomSlots = [], schedulesList = []) {
  if (!daySlotsMap || typeof daySlotsMap !== 'object') return {};
  // If schedules have not loaded yet or are empty, preserve daySlotsMap as-is to avoid stripping valid slots
  if (!Array.isArray(schedulesList) || schedulesList.length === 0) {
    return daySlotsMap;
  }
  const cleanMap = {};
  const baseSlotIds = new Set((baseCustomSlots || []).map(s => s.id));

  Object.entries(daySlotsMap).forEach(([dateStr, slotsList]) => {
    if (!Array.isArray(slotsList) || slotsList.length === 0) return;

    // Find any classes on this date that are active
    const classesOnDate = (schedulesList || []).filter(item => {
      if (!isClassActive(item, dateStr)) return false;
      return classMatchesDay(item, { dateString: dateStr });
    });

    // Check which slots in slotsList actually belong:
    // A slot belongs if it is in baseCustomSlots, OR if a class on this date starts or runs in it
    const validSlots = slotsList.filter(slot => {
      if (baseSlotIds.has(slot.id)) return true;
      return classesOnDate.some(item => {
        const times = getTimesForClass(item);
        if (times.start === null) return false;
        return Math.abs(slot.startMin - times.start) < 15 || 
               (times.end !== null && Math.abs(slot.startMin - times.end) < 15) ||
               (slot.startMin <= times.start && slot.endMin > times.start);
      });
    });

    // If validSlots matches baseCustomSlots exactly, this day does NOT need an override
    const validIds = new Set(validSlots.map(s => s.id));
    const isSameAsBase = validSlots.length === (baseCustomSlots || []).length &&
      (baseCustomSlots || []).every(s => validIds.has(s.id));

    if (!isSameAsBase && validSlots.length > 0) {
      cleanMap[dateStr] = validSlots;
    }
  });

  return cleanMap;
}

export default function WeeklyScheduleGrid({
  teachers = [],
  schedules = [],
  weekDays = [],
  activeCampusId = null,
  activeCampusName = '',
  selectedDate = null,
  onSelectTeacher,
  onReloadInstructors,
  onUpdateScheduleItem,
  timeSlots = DEFAULT_TIME_SLOTS,
  backendScheduleSettings = null,
  colorThemes = null,
  isPublishedView = false,
  onSwitchToDraft = null,
  pinnedStatus = 'available',
  pinnedStatuses = ['available', 'busy', 'unavailable'],
  onSelectActiveStamp = null,
  onTogglePinStatus = null,
  customCategories = [],
  scheduleLayoutMode: propLayoutMode,
  setScheduleLayoutMode: propSetLayoutMode,
  preferredStreamDirection: propStreamDirection
}) {
  const [hoveredSlot, setHoveredSlot] = useState(null);
  const tableContainerRef = useRef(null);

  // Compute currently effective active stamp tool from pinned list
  const effectiveActiveStatus = pinnedStatus && (pinnedStatuses || []).includes(pinnedStatus)
    ? pinnedStatus
    : ((pinnedStatuses && pinnedStatuses[0]) || 'available');

  const [selectedInstructorForAssign, setSelectedInstructorForAssign] = useState(null);
  const [selectedAssignDay, setSelectedAssignDay] = useState('all');
  const [selectedAssignDate, setSelectedAssignDate] = useState(null);
  const [selectedAssignCategory, setSelectedAssignCategory] = useState('belt');
  const [highlightedClassId, setHighlightedClassId] = useState(null);

  const [scheduleAssignmentsVersion, setScheduleAssignmentsVersion] = useState(0);

  const weekStartIso = weekDays?.[0]?.dateString;

  // Set of keys ("${teacherId}_${classId}") that have been removed from the schedule grid view
  const removedScheduleAssignmentKeys = useMemo(() => {
    void scheduleAssignmentsVersion;
    try {
      const storageKey = isPublishedView
        ? (weekStartIso ? `schedule_published_removed_assignments_${activeCampusId || 'default'}_${weekStartIso}` : `schedule_published_removed_assignments_${activeCampusId || 'default'}`)
        : (weekStartIso ? `schedule_removed_assignments_${activeCampusId || 'default'}_${weekStartIso}` : `schedule_removed_assignments_${activeCampusId || 'default'}`);
      const raw = localStorage.getItem(storageKey);
      return new Set(raw ? JSON.parse(raw) : []);
    } catch {
      return new Set();
    }
  }, [activeCampusId, scheduleAssignmentsVersion, isPublishedView, weekStartIso]);

  // Staff & Instructor Management State
  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [fetchedCampusStaff, setFetchedCampusStaff] = useState([]);
  const [isFetchingStaff, setIsFetchingStaff] = useState(false);

  // Active role filter on main grid: 'all' | 'teacher' | 'admin' | 'group_admin'
  const [staffRoleFilter, setStaffRoleFilter] = useState('all');
  // Role filter tab inside the Staff Modal (isolated from main grid)
  const [modalRoleTab, setModalRoleTab] = useState('all');
  const [isRoleDropdownOpen, setIsRoleDropdownOpen] = useState(false);
  const roleDropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (roleDropdownRef.current && !roleDropdownRef.current.contains(e.target)) {
        setIsRoleDropdownOpen(false);
      }
    };
    if (isRoleDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isRoleDropdownOpen]);

  const [prevCampusId, setPrevCampusId] = useState(activeCampusId);
  if (prevCampusId !== activeCampusId) {
    setPrevCampusId(activeCampusId);
    setStaffRoleFilter('all');
  }

  // Hidden Staff IDs (explicitly unchecked/hidden by user for this campus)
  const [hiddenStaffIds, setHiddenStaffIds] = useState(() => {
    try {
      const saved = localStorage.getItem(`schedule_hidden_staff_${activeCampusId || 'default'}`);
      if (saved) return new Set(JSON.parse(saved));
    } catch {
      // ignore
    }
    return new Set();
  });

  // Explicitly chosen staff IDs from the Staff modal
  const [customSelectedStaffIds, setCustomSelectedStaffIds] = useState(() => {
    try {
      const saved = localStorage.getItem(`schedule_selected_staff_${activeCampusId || 'default'}`);
      if (saved) return new Set(JSON.parse(saved));
    } catch {
      // ignore
    }
    return new Set();
  });

  // Search query inside the Staff modal
  const [staffSearchQuery, setStaffSearchQuery] = useState('');

  // Temp selected staff IDs while modal is open
  const [tempVisibleStaffIds, setTempVisibleStaffIds] = useState(new Set());

  // Explicitly assigned instructors per specific day dateString: { [dateString]: [instId1, instId2] }
  const [dayCustomInstructors, setDayCustomInstructors] = useState(() => {
    try {
      const saved = localStorage.getItem(`schedule_day_custom_instructors_${activeCampusId || 'default'}`);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return {};
  });

  // Custom instructor order per specific day dateString: { [dateString]: [instId1, instId2] }
  const [dayInstructorOrder, setDayInstructorOrder] = useState(() => {
    try {
      const saved = localStorage.getItem(`schedule_day_instructor_order_${activeCampusId || 'default'}`);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return {};
  });

  // Modal state for adding an instructor to a specific day: { day, slot } or null
  const [targetDayForAddStaff, setTargetDayForAddStaff] = useState(null);

  // Instructor Column Width (default 185px, adjustable between 120px and 340px)
  const [instructorColWidth, setInstructorColWidth] = useState(() => {
    try {
      const saved = localStorage.getItem(`schedule_instructor_col_width_${activeCampusId || 'default'}`);
      if (saved) {
        const val = parseInt(saved, 10);
        if (!isNaN(val) && val >= 120 && val <= 360) return val;
      }
    } catch {
      // ignore
    }
    return 185;
  });

  // Instructor row divider line intensity: 'subtle' (1px slate-200), 'medium' (1px slate-300, default reduced), 'bold' (2px slate-300)
  const [dividerIntensity, setDividerIntensity] = useState(() => {
    try {
      const saved = localStorage.getItem('schedule_instructor_divider_intensity');
      if (saved && ['subtle', 'medium', 'bold'].includes(saved)) {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'medium'; // reduced from previous 2px bold, perfectly balanced
  });

  const handleSetDividerIntensity = (level) => {
    setDividerIntensity(level);
    try {
      localStorage.setItem('schedule_instructor_divider_intensity', level);
    } catch {
      // ignore
    }
  };

  const dividerBorderClass = useMemo(() => {
    if (dividerIntensity === 'subtle') {
      return 'border-b border-slate-300';
    }
    if (dividerIntensity === 'bold') {
      return 'border-b-2 border-slate-500';
    }
    // 'medium' (default) - crisp visible line
    return 'border-b border-slate-400';
  }, [dividerIntensity]);

  // View Layout Mode: 'vertical_stream' (Vertical Day Order) vs 'horizontal_stream' (Horizontal Day Order) vs 'matrix' (Full Week Grid)
  const [internalLayoutMode, setInternalLayoutMode] = useState(() => {
    try {
      const saved = localStorage.getItem('schedule_layout_mode');
      if (saved === 'matrix' || saved === 'vertical_stream' || saved === 'horizontal_stream') {
        return saved;
      }
      if (saved === 'day_stream' || saved === 'day_order') {
        return 'vertical_stream';
      }
    } catch {
      // ignore
    }
    return 'vertical_stream';
  });

  const scheduleLayoutMode = propLayoutMode !== undefined ? propLayoutMode : internalLayoutMode;
  const setScheduleLayoutMode = propSetLayoutMode || setInternalLayoutMode;

  // Saved preference for Day Order scroll direction ('vertical_stream' or 'horizontal_stream')
  const preferredStreamDirection = propStreamDirection || 'vertical_stream';

  const handleSelectDayOrder = () => {
    const targetMode = preferredStreamDirection || 'vertical_stream';
    setScheduleLayoutMode(targetMode);
    try {
      localStorage.setItem('schedule_layout_mode', targetMode);
    } catch {
      // ignore
    }
  };



  const handleSetColWidth = (w) => {
    const val = Math.max(120, Math.min(340, w));
    setInstructorColWidth(val);
    try {
      localStorage.setItem(`schedule_instructor_col_width_${activeCampusId || 'default'}`, String(val));
    } catch {
      // ignore
    }
  };

  // Drag-to-resize column width handle
  const handleStartColResize = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startWidth = instructorColWidth;

    const onMouseMove = (moveEvent) => {
      const delta = moveEvent.clientX - startX;
      const newWidth = Math.max(120, Math.min(340, startWidth + delta));
      setInstructorColWidth(newWidth);
    };

    const onMouseUp = () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      setInstructorColWidth(curr => {
        try {
          localStorage.setItem(`schedule_instructor_col_width_${activeCampusId || 'default'}`, String(curr));
        } catch {
          // ignore
        }
        return curr;
      });
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  };

  // Base default slot column width (100px - 340px, default 185px)
  const [baseSlotWidth, setBaseSlotWidth] = useState(() => {
    try {
      const saved = localStorage.getItem(`schedule_slot_col_width_${activeCampusId || 'default'}`);
      if (saved) {
        const val = parseInt(saved, 10);
        if (!isNaN(val) && val >= 100 && val <= 340) return val;
      }
    } catch {
      // ignore
    }
    return 185;
  });

  // Individual Separate Customizable Column Widths per Column (Day DateString + Slot ID)
  // Format: { [`${day.dateString}_${slot.id}`]: widthInPixels }
  const [colCustomWidths, setColCustomWidths] = useState(() => {
    try {
      const saved = localStorage.getItem(`schedule_custom_col_widths_${activeCampusId || 'default'}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // ignore
    }
    return {};
  });

  // Helper to get effective width of a specific column with content-aware auto-fitting
  const getColumnWidth = useCallback((day, slot) => {
    if (!day || !slot) return baseSlotWidth;
    const colKey = `${day.dateString}_${slot.id}`;
    if (colCustomWidths[colKey] && typeof colCustomWidths[colKey] === 'number') {
      return colCustomWidths[colKey];
    }
    if (colCustomWidths[slot.id] && typeof colCustomWidths[slot.id] === 'number') {
      return colCustomWidths[slot.id];
    }

    // Auto-fit column width tightly based on content on this day:
    const activeClassesOnDay = schedules.filter(item => {
      if (!isClassActive(item, day.dateString)) return false;
      return classMatchesDay(item, day);
    });

    // Check classes overlapping or placed in this slot
    const classesInSlot = activeClassesOnDay.filter(item => {
      const times = getTimesForClass(item);
      if (times.start === null) return false;
      const cEnd = times.end || (times.start + 60);
      // Slot starts during the class
      if (slot.startMin >= times.start && slot.startMin < cEnd) return true;
      // Slot exactly marks the class end (e.g. 7 PM for a 5-7 PM class)
      if (Math.abs(slot.startMin - cEnd) < 15) return true;
      return false;
    });

    if (classesInSlot.length === 0) {
      // Empty column on this day: tightly fit header and dot (compact)
      return Math.max(56, Math.min(76, Math.round(baseSlotWidth * 0.40)));
    }

    // Check if any class in this slot is a single-slot class (needs full base width for title)
    // vs multi-slot spanning class (spans multiple columns, so each column can be compact)
    const hasSingleSlotClass = classesInSlot.some(item => {
      const times = getTimesForClass(item);
      if (times.start === null || times.end === null) return true;
      // Duration in minutes: <= 75 mins means single slot
      return (times.end - times.start) <= 75;
    });

    if (hasSingleSlotClass) {
      return Math.max(120, Math.min(160, baseSlotWidth));
    }

    // Multi-slot spanning class (e.g. 2hr / 3-slot class): compact column so combined span fits tightly
    return Math.max(85, Math.min(115, Math.round(baseSlotWidth * 0.58)));
  }, [colCustomWidths, baseSlotWidth, schedules]);

  // Helper to get total width for a card spanning multiple slots
  const getColSpanWidth = useCallback((day, daySlots, startIdx, colSpan) => {
    let totalW = 0;
    for (let i = startIdx; i < startIdx + colSpan; i++) {
      if (daySlots && daySlots[i]) {
        totalW += getColumnWidth(day, daySlots[i]);
      } else {
        totalW += baseSlotWidth;
      }
    }
    return totalW;
  }, [getColumnWidth, baseSlotWidth]);

  // Adjust base slot width with [-] / [+]
  const handleResizeBaseSlotWidth = (delta) => {
    setBaseSlotWidth(prev => {
      const next = Math.max(100, Math.min(340, prev + delta));
      try {
        localStorage.setItem(`schedule_slot_col_width_${activeCampusId || 'default'}`, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleSetBaseSlotWidth = (w) => {
    const val = Math.max(100, Math.min(340, w));
    setBaseSlotWidth(val);
    try {
      localStorage.setItem(`schedule_slot_col_width_${activeCampusId || 'default'}`, String(val));
    } catch {
      // ignore
    }
  };

  // Drag-to-resize a SINGLE column without affecting any other column
  const handleStartSingleColResize = (e, day, slot) => {
    e.preventDefault();
    e.stopPropagation();
    const colKey = `${day.dateString}_${slot.id}`;
    const startX = e.clientX;
    const startWidth = getColumnWidth(day, slot);

    const onMouseMove = (moveEvent) => {
      const delta = moveEvent.clientX - startX;
      // Allow individual column width from 70px to 420px
      const newWidth = Math.max(70, Math.min(420, startWidth + delta));
      setColCustomWidths(prev => ({
        ...prev,
        [colKey]: newWidth
      }));
    };

    const onMouseUp = () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      setColCustomWidths(curr => {
        try {
          localStorage.setItem(
            `schedule_custom_col_widths_${activeCampusId || 'default'}`,
            JSON.stringify(curr)
          );
        } catch {
          // ignore
        }
        return curr;
      });
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  };

  // Reset a single column's width back to base default on double-click
  const handleResetSingleColWidth = (e, day, slot) => {
    e.preventDefault();
    e.stopPropagation();
    const colKey = `${day.dateString}_${slot.id}`;
    setColCustomWidths(prev => {
      const next = { ...prev };
      delete next[colKey];
      delete next[slot.id];
      try {
        localStorage.setItem(
          `schedule_custom_col_widths_${activeCampusId || 'default'}`,
          JSON.stringify(next)
        );
      } catch {
        // ignore
      }
      return next;
    });
  };

  const storageKey = `schedule_grid_settings_${activeCampusId || 'default'}`;

  // Read initial cache from localStorage for instant, zero-flicker reload
  const getInitialCache = useCallback(() => {
    try {
      const saved = localStorage.getItem(`schedule_grid_settings_${activeCampusId || 'default'}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed;
      }
    } catch {
      // ignore
    }
    return null;
  }, [activeCampusId]);

  // Dynamic state for Columns (Time Slots)
  const [customSlots, setCustomSlots] = useState(() => {
    const cached = getInitialCache();
    if (cached && Array.isArray(cached.custom_slots)) {
      return cached.custom_slots;
    }
    return timeSlots || DEFAULT_TIME_SLOTS;
  });

  // Dynamic state for Date-specific Custom Slots { [dateString]: Slot[] }
  const [daySpecificSlots, setDaySpecificSlots] = useState(() => {
    const cached = getInitialCache();
    if (cached?.day_specific_slots && typeof cached.day_specific_slots === 'object') {
      const activeSlots = Array.isArray(cached.custom_slots) ? cached.custom_slots : (timeSlots || DEFAULT_TIME_SLOTS);
      return sanitizeDaySpecificSlots(cached.day_specific_slots, activeSlots, []);
    }
    return {};
  });

  // Dynamic state for Dates (Days) - derived cleanly without useEffect setState
  const [includeSunday, setIncludeSunday] = useState(() => {
    const cached = getInitialCache();
    return Boolean(cached?.include_sunday);
  });

  const [hiddenDateStrings, setHiddenDateStrings] = useState(() => {
    const cached = getInitialCache();
    if (cached && Array.isArray(cached.hidden_days)) {
      return new Set(cached.hidden_days);
    }
    return new Set();
  });

  const [extraDays, setExtraDays] = useState(() => {
    const cached = getInitialCache();
    if (cached && Array.isArray(cached.extra_days)) {
      return cached.extra_days;
    }
    return [];
  });

  // Debounced persistence helper (saves immediately to localStorage and calls backend)
  const saveTimeoutRef = useRef(null);
  const persistSettings = useCallback((slots, hidden, extra, sunday, daySlots = daySpecificSlots) => {
    const payload = {
      campus_id: activeCampusId,
      custom_slots: slots,
      hidden_days: Array.from(hidden),
      extra_days: extra,
      include_sunday: sunday,
      day_specific_slots: daySlots
    };

    // Immediate localStorage save (instant reload resilience)
    try {
      localStorage.setItem(storageKey, JSON.stringify(payload));
    } catch {
      // ignore
    }

    // Debounced backend save
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    saveTimeoutRef.current = setTimeout(async () => {
      try {
        await teacherService.saveScheduleSettings(payload);
      } catch (err) {
        console.warn('Failed to persist schedule settings to backend:', err?.message || err);
      }
    }, 500);
  }, [activeCampusId, storageKey, daySpecificSlots]);

  // Callback to apply schedule settings (custom slots, hidden days, extra days, etc.)
  const applyBackendSettingsData = useCallback((res) => {
    if (!res || !res.success) return;
    if (res.is_customized) {
      const activeSlots = Array.isArray(res.custom_slots) ? res.custom_slots : (timeSlots || DEFAULT_TIME_SLOTS);
      if (Array.isArray(res.custom_slots)) {
        setCustomSlots(res.custom_slots);
      }
      // Strip any stale unassigned static slots from day_specific_slots
      const cleanedDaySpecific = sanitizeDaySpecificSlots(res.day_specific_slots, activeSlots, schedules);
      setDaySpecificSlots(cleanedDaySpecific);
      if (Array.isArray(res.hidden_days)) {
        setHiddenDateStrings(new Set(res.hidden_days));
      }
      if (Array.isArray(res.extra_days)) {
        setExtraDays(res.extra_days);
      }
      if (typeof res.include_sunday === 'boolean') {
        setIncludeSunday(res.include_sunday);
      }
      try {
        localStorage.setItem(storageKey, JSON.stringify({
          campus_id: activeCampusId,
          custom_slots: activeSlots,
          day_specific_slots: cleanedDaySpecific,
          hidden_days: res.hidden_days || [],
          extra_days: res.extra_days || [],
          include_sunday: res.include_sunday
        }));
      } catch {
        // ignore
      }
    } else {
      // Not customized on backend for this campus
      const cached = getInitialCache();
      if (!cached) {
        setCustomSlots(timeSlots || DEFAULT_TIME_SLOTS);
        setDaySpecificSlots({});
        setHiddenDateStrings(new Set());
        setExtraDays([]);
        setIncludeSunday(false);
      }
    }
  }, [activeCampusId, storageKey, schedules, timeSlots, getInitialCache]);

  // Apply settings from parent (schedule/index.jsx)
  useEffect(() => {
    if (backendScheduleSettings) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      applyBackendSettingsData(backendScheduleSettings);
    }
  }, [backendScheduleSettings, applyBackendSettingsData]);

  // Modals state
  const [isAddSlotModalOpen, setIsAddSlotModalOpen] = useState(false);
  const [isAddDateModalOpen, setIsAddDateModalOpen] = useState(false);
  const [slotTargetDay, setSlotTargetDay] = useState(null); // null = all days, or specific day object
  const [addDateModalMonth, setAddDateModalMonth] = useState(() => (selectedDate ? new Date(selectedDate) : new Date()));

  // Form states for Custom Slot Modal
  const [newSlotLabel, setNewSlotLabel] = useState('');
  const [newSlotStartTime, setNewSlotStartTime] = useState('10:00');
  const [newSlotEndTime, setNewSlotEndTime] = useState('12:00');

  // Form states for Custom Date Modal
  const [newCustomDate, setNewCustomDate] = useState('');

  // In-grid toast notification with Undo support & progress loading bar
  const [gridToast, setGridToast] = useState(null);
  const [isToastPaused, setIsToastPaused] = useState(false);
  const [toastSeconds, setToastSeconds] = useState(5);
  const toastTimeoutRef = useRef(null);
  const toastRemainingRef = useRef(5500);
  const toastStartTimeRef = useRef(0);

  // Instructor custom order state (persisted per campus in localStorage)
  const orderStorageKey = `schedule_instructor_order_${activeCampusId || 'default'}`;
  const [instructorOrder, setInstructorOrder] = useState(() => {
    try {
      const saved = localStorage.getItem(orderStorageKey);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn('Failed to parse saved instructor order', e);
    }
    return [];
  });

  const [draggedInstructorId, setDraggedInstructorId] = useState(null);
  const [dragOverInstructorId, setDragOverInstructorId] = useState(null);

  const handleDismissToast = useCallback(() => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    setGridToast(null);
    setIsToastPaused(false);
  }, []);

  const showNotification = useCallback((message, onUndo = null, duration = onUndo ? 5500 : 3500) => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    setIsToastPaused(false);
    toastRemainingRef.current = duration;
    toastStartTimeRef.current = Date.now();

    setToastSeconds(Math.ceil(duration / 1000));

    setGridToast({
      id: Date.now(),
      message,
      onUndo,
      duration
    });

    toastTimeoutRef.current = setTimeout(() => {
      setGridToast(null);
    }, duration);
  }, []);

  const handleToastUndo = useCallback(() => {
    if (gridToast && typeof gridToast.onUndo === 'function') {
      const undoAction = gridToast.onUndo;
      handleDismissToast();
      undoAction();
    }
  }, [gridToast, handleDismissToast]);

  const handleToastMouseEnter = useCallback(() => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    const elapsed = Date.now() - toastStartTimeRef.current;
    toastRemainingRef.current = Math.max(1000, toastRemainingRef.current - elapsed);
    setIsToastPaused(true);
  }, []);

  const handleToastMouseLeave = useCallback(() => {
    setIsToastPaused(false);
    toastStartTimeRef.current = Date.now();
    toastTimeoutRef.current = setTimeout(() => {
      setGridToast(null);
    }, toastRemainingRef.current);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) {
        clearTimeout(toastTimeoutRef.current);
      }
    };
  }, []);

  // Guard helper: In Published mode, prevent direct editing and automatically redirect to Draft mode
  const ensureDraftMode = useCallback((actionDescriptor = null) => {
    if (isPublishedView) {
      if (actionDescriptor) {
        try {
          sessionStorage.setItem('schedule_pending_draft_action', JSON.stringify(actionDescriptor));
        } catch {
          // ignore
        }
      }
      if (typeof onSwitchToDraft === 'function') {
        onSwitchToDraft();
      }
      showNotification('Switched to Draft mode. Published schedule is read-only — make your edits here, then click Publish when ready.');
      return false;
    }
    return true;
  }, [isPublishedView, onSwitchToDraft, showNotification]);

  const prevSelectedDateStrRef = useRef(null);

  // Synchronize when a date is selected from the mini calendar or date picker:
  // Automatically restores/unhides the day if it was hidden, enables Sunday if clicked, and scrolls to that day!
  useEffect(() => {
    if (!selectedDate) return;
    const targetDate = selectedDate instanceof Date ? selectedDate : new Date(selectedDate);
    if (isNaN(targetDate.getTime())) return;
    const dateStr = formatLocalDateString(targetDate);
    if (!dateStr) return;

    // Skip auto-scroll & highlight on initial page mount so the top header & campus badge stay visible
    if (prevSelectedDateStrRef.current === null) {
      prevSelectedDateStrRef.current = dateStr;
      return;
    }
    if (prevSelectedDateStrRef.current === dateStr) {
      return;
    }
    prevSelectedDateStrRef.current = dateStr;

    let updatedHidden = hiddenDateStrings;
    let updatedSunday = includeSunday;
    let updatedExtra = extraDays;
    let needsPersist = false;

    // 1. If target date was hidden in the current week, unhide it!
    if (hiddenDateStrings.has(dateStr)) {
      updatedHidden = new Set(hiddenDateStrings);
      updatedHidden.delete(dateStr);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setHiddenDateStrings(updatedHidden);
      needsPersist = true;
    }

    // 2. If target is Sunday of current week and Sunday was disabled, enable it!
    const isCurrentWeekSunday = (weekDays || []).some(w => w.dateString === dateStr && (w.shortName === 'Sun' || w.dayName === 'Sunday'));
    if (isCurrentWeekSunday && !includeSunday) {
      updatedSunday = true;
      setIncludeSunday(true);
      needsPersist = true;
    }

    // 3. If target is an extra date not yet in extraDays and not in base weekDays (e.g. Nov 9, Nov 10, or any other)
    const isStandardWeekDay = (weekDays || []).some(w => w.dateString === dateStr);
    const isAlreadyExtra = extraDays.some(e => e.dateString === dateStr);
    if (!isStandardWeekDay && !isAlreadyExtra) {
      const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const dayShort = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const dayIdx = targetDate.getDay();
      const newExtraDay = {
        date: targetDate,
        dateString: dateStr,
        dayName: dayNames[dayIdx],
        shortName: dayShort[dayIdx],
        dayNumber: targetDate.getDate(),
        monthShort: targetDate.toLocaleDateString('en-US', { month: 'short' }),
        formattedLabel: `${targetDate.toLocaleDateString('en-US', { month: 'short' })} ${targetDate.getDate()}`
      };
      updatedExtra = [...extraDays, newExtraDay];
      setExtraDays(updatedExtra);
      needsPersist = true;
    }

    if (needsPersist) {
      persistSettings(customSlots, updatedHidden, updatedExtra, updatedSunday);
      showNotification(`Restored ${targetDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} to schedule.`);
    }

    // Smooth scroll and pulse highlight the card
    const timer = setTimeout(() => {
      const cardEl = document.getElementById(`day_stream_card_${dateStr}`) || document.getElementById(`day_hdr_${dateStr}`);
      if (cardEl) {
        cardEl.scrollIntoView({ behavior: 'smooth', block: 'start', inline: 'center' });
        cardEl.classList.add('ring-2', 'ring-blue-500', 'ring-offset-2');
        setTimeout(() => {
          cardEl.classList.remove('ring-2', 'ring-blue-500', 'ring-offset-2');
        }, 1800);
      }
    }, 150);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate, weekDays]);

  // Instructor Availability per slot state (persisted per campus in localStorage)
  const availabilityStorageKey = isPublishedView
    ? `schedule_published_instructor_availability_${activeCampusId || 'default'}`
    : `schedule_instructor_availability_${activeCampusId || 'default'}`;

  const [instructorAvailability, setInstructorAvailability] = useState(() => {
    try {
      const primaryKey = isPublishedView
        ? `schedule_published_instructor_availability_${activeCampusId || 'default'}`
        : `schedule_instructor_availability_${activeCampusId || 'default'}`;
      const saved = localStorage.getItem(primaryKey) || localStorage.getItem(`schedule_instructor_availability_${activeCampusId || 'default'}`);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn('Failed to parse saved instructor availability', e);
    }
    return {};
  });

  // Instructor Substitution & Reassignment state (persisted per campus in localStorage)
  const reassignmentStorageKey = isPublishedView
    ? `schedule_published_reassignments_${activeCampusId || 'default'}`
    : `schedule_reassignments_${activeCampusId || 'default'}`;

  const [scheduleReassignments, setScheduleReassignments] = useState(() => {
    try {
      const primaryKey = isPublishedView
        ? `schedule_published_reassignments_${activeCampusId || 'default'}`
        : `schedule_reassignments_${activeCampusId || 'default'}`;
      const saved = localStorage.getItem(primaryKey) || localStorage.getItem(`schedule_reassignments_${activeCampusId || 'default'}`);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn('Failed to parse saved schedule reassignments', e);
    }
    return {};
  });

  // Reassign Modal state
  const [reassignModalData, setReassignModalData] = useState(null);

  // Sync availability & reassignments when campus or published view toggles
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      const availKey = isPublishedView
        ? `schedule_published_instructor_availability_${activeCampusId || 'default'}`
        : `schedule_instructor_availability_${activeCampusId || 'default'}`;
      const savedAvail = localStorage.getItem(availKey) || localStorage.getItem(`schedule_instructor_availability_${activeCampusId || 'default'}`);
      setInstructorAvailability(savedAvail ? JSON.parse(savedAvail) : {});

      const reKey = isPublishedView
        ? `schedule_published_reassignments_${activeCampusId || 'default'}`
        : `schedule_reassignments_${activeCampusId || 'default'}`;
      const savedRe = localStorage.getItem(reKey) || localStorage.getItem(`schedule_reassignments_${activeCampusId || 'default'}`);
      setScheduleReassignments(savedRe ? JSON.parse(savedRe) : {});
    } catch {
      // ignore
    }
  }, [activeCampusId, isPublishedView]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const handleToggleAvailability = useCallback((instId, dateString, slotId) => {
    if (isPublishedView) {
      ensureDraftMode({
        type: 'toggle_cell',
        instId,
        dateString,
        slotId
      });
      return;
    }
    const key = `${instId}_${dateString}_${slotId}`;
    const targetStatus = effectiveActiveStatus;
    const targetConfig = getStatusConfig(targetStatus, colorThemes, customCategories);

    setInstructorAvailability(prev => {
      const updated = { ...prev };
      const currentVal = updated[key];
      // If cell already has this exact status (or true when targetStatus is 'available'), unmark it
      const isAlreadyCurrentStatus = currentVal === targetStatus || (currentVal === true && targetStatus === 'available');

      if (isAlreadyCurrentStatus) {
        delete updated[key];
        showNotification(`Removed ${targetConfig.label} (${targetConfig.letter}) status.`);
      } else {
        updated[key] = targetStatus;
        showNotification(`Marked instructor as ${targetConfig.label} (${targetConfig.letter}).`);
      }
      try {
        localStorage.setItem(availabilityStorageKey, JSON.stringify(updated));
        localStorage.setItem(`schedule_instructor_availability_${activeCampusId || 'default'}`, JSON.stringify(updated));
      } catch (err) {
        console.warn('Failed to save instructor availability:', err);
      }
      return updated;
    });
  }, [isPublishedView, ensureDraftMode, effectiveActiveStatus, colorThemes, customCategories, showNotification, availabilityStorageKey, activeCampusId]);

  const handleSaveReassignment = useCallback((reassignmentData) => {
    const key = `${reassignmentData.classId}_${reassignmentData.dateString}`;
    setScheduleReassignments(prev => {
      const next = { ...prev, [key]: reassignmentData };
      try {
        localStorage.setItem(reassignmentStorageKey, JSON.stringify(next));
        localStorage.setItem(`schedule_reassignments_${activeCampusId || 'default'}`, JSON.stringify(next));
      } catch (err) {
        console.warn('Failed to save reassignment to localStorage:', err);
      }
      return next;
    });

    // Ensure the substitute instructor is visible in the grid (added to customSelectedStaffIds)
    if (reassignmentData.substituteInstructorId) {
      setCustomSelectedStaffIds(prev => {
        const next = new Set(prev);
        next.add(String(reassignmentData.substituteInstructorId));
        try {
          localStorage.setItem(`schedule_selected_staff_${activeCampusId || 'default'}`, JSON.stringify(Array.from(next)));
        } catch {
          // ignore
        }
        return next;
      });
    }

    showNotification(`Reassigned "${reassignmentData.className}" to ${reassignmentData.substituteInstructorName} (Sub card in Orange).`);
    setReassignModalData(null);
  }, [reassignmentStorageKey, activeCampusId, showNotification]);

  const handleRemoveReassignment = useCallback((classId, dateString) => {
    if (isPublishedView) {
      ensureDraftMode();
      return;
    }
    const key = `${classId}_${dateString}`;
    setScheduleReassignments(prev => {
      const next = { ...prev };
      delete next[key];
      try {
        localStorage.setItem(reassignmentStorageKey, JSON.stringify(next));
        localStorage.setItem(`schedule_reassignments_${activeCampusId || 'default'}`, JSON.stringify(next));
      } catch (err) {
        console.warn('Failed to update reassignment removal:', err);
      }
      return next;
    });
    showNotification('Cancelled substitution and restored original instructor assignment.');
  }, [isPublishedView, ensureDraftMode, reassignmentStorageKey, activeCampusId, showNotification]);

  const isInstructorUnavailableForClass = useCallback((instId, assignment, day, daySlots) => {
    if (!instId || !assignment || !day || !daySlots || daySlots.length === 0) return false;
    const times = getTimesForClass(assignment);
    const sStart = times.start;
    const sEnd = times.end;

    return daySlots.some(slot => {
      const isOverlapping = (sStart === null || sEnd === null)
        ? true
        : Math.max(sStart, slot.startMin) < Math.min(sEnd, slot.endMin);
      if (!isOverlapping) return false;
      const key = `${instId}_${day.dateString}_${slot.id}`;
      return instructorAvailability[key] === 'unavailable';
    });
  }, [instructorAvailability]);

  // Live countdown second interval for professional toast
  useEffect(() => {
    if (!gridToast) return;

    const interval = setInterval(() => {
      if (!isToastPaused) {
        setToastSeconds(prev => Math.max(1, prev - 1));
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [gridToast, isToastPaused]);

  // Context-aware icon for toast
  const toastIcon = useMemo(() => {
    if (!gridToast?.message) return <Sparkles className="w-4 h-4" />;
    const msg = gridToast.message.toLowerCase();
    if (msg.includes('date') || msg.includes('day')) {
      return <Calendar className="w-4 h-4" />;
    }
    if (msg.includes('column') || msg.includes('slot') || msg.includes('time')) {
      return <Clock className="w-4 h-4" />;
    }
    if (msg.includes('restore') || msg.includes('revert')) {
      return <RotateCcw className="w-4 h-4" />;
    }
    return <Sparkles className="w-4 h-4" />;
  }, [gridToast]);

  // Derive visible customDays cleanly
  const customDays = useMemo(() => {
    if (!weekDays || weekDays.length === 0) return [];

    const monday = new Date(weekDays[0].date);
    const thisWeekSun = new Date(monday);
    thisWeekSun.setDate(monday.getDate() + 6);
    const thisWeekSunStr = formatLocalDateString(thisWeekSun);

    // Standard days from weekDays
    const baseDays = weekDays.map(d => ({ ...d }));

    // Ensure Sunday of this week (Nov 8) exists as an object if weekDays had only 6 days
    const hasThisSunday = baseDays.some(d => d.dateString === thisWeekSunStr);
    if (!hasThisSunday && (includeSunday || extraDays.some(e => e.dateString === thisWeekSunStr))) {
      baseDays.push({
        date: thisWeekSun,
        dateString: thisWeekSunStr,
        dayName: 'Sunday',
        shortName: 'Sun',
        dayNumber: thisWeekSun.getDate(),
        monthShort: thisWeekSun.toLocaleDateString('en-US', { month: 'short' }),
        formattedLabel: `${thisWeekSun.toLocaleDateString('en-US', { month: 'short' })} ${thisWeekSun.getDate()}`
      });
    }

    // Filter baseDays:
    // Sunday (Nov 8) is included if includeSunday is true OR if it's explicitly in extraDays
    const filteredBaseDays = baseDays.filter(d => {
      const isSun = d.shortName === 'Sun' || d.dayName === 'Sunday';
      if (isSun) {
        return Boolean(includeSunday) || extraDays.some(e => e.dateString === d.dateString);
      }
      return true;
    });

    // Sanitize extraDays to discard any preceding Sunday (e.g. Nov 1 when week starts Nov 2)
    const precedingSunday = new Date(monday);
    precedingSunday.setDate(monday.getDate() - 1);
    const precedingSundayStr = formatLocalDateString(precedingSunday);

    const sanitizedExtraDays = (extraDays || []).filter(d => d.dateString !== precedingSundayStr);

    // Merge by dateString to avoid duplicates
    const daysMap = new Map();
    filteredBaseDays.forEach(d => daysMap.set(d.dateString, d));
    sanitizedExtraDays.forEach(d => daysMap.set(d.dateString, d));

    const combined = Array.from(daysMap.values());
    const visible = combined.filter(d => !hiddenDateStrings.has(d.dateString));
    visible.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    return visible.length > 0 ? visible : filteredBaseDays;
  }, [weekDays, includeSunday, extraDays, hiddenDateStrings]);

  // Fetch full campus staff list (Teachers, Admins, Group Admins)
  const fetchAllCampusStaff = useCallback(async () => {
    // If teachers are already provided via parent props, skip redundant network call
    if (teachers && teachers.length > 0) return;
    setIsFetchingStaff(true);
    try {
      const filter = { campus_ids: activeCampusId, role: 'all' };
      const res = await teacherService.getTeachers(filter);
      const list = Array.isArray(res) ? res : (res?.data || []);
      if (list && list.length > 0) {
        setFetchedCampusStaff(list);
      }
    } catch (err) {
      console.warn('Failed to load campus staff:', err);
    } finally {
      setIsFetchingStaff(false);
    }
  }, [activeCampusId, teachers]);

  // Fetch campus staff on demand (when staff modal opens or when assigning/reassigning instructors)
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (teachers && teachers.length > 0) return;
    if (isStaffModalOpen || selectedInstructorForAssign || reassignModalData) {
      fetchAllCampusStaff();
    }
  }, [fetchAllCampusStaff, teachers, isStaffModalOpen, selectedInstructorForAssign, reassignModalData]);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Combined master list of campus staff
  const allStaffList = useMemo(() => {
    const map = new Map();
    [...(teachers || []), ...(fetchedCampusStaff || [])].forEach(s => {
      const id = String(s.teacher_id || s.admin_id || s.id);
      if (id && id !== 'undefined' && id !== 'null') {
        map.set(id, s);
      }
    });

    // Also include any teacher present on active schedule items
    (schedules || []).forEach(item => {
      (item.teachers || []).forEach(t => {
        const id = String(t.teacher_id || t.admin_id || t.id);
        if (id && id !== 'undefined' && id !== 'null' && !map.has(id)) {
          map.set(id, {
            teacher_id: id,
            admin_id: id,
            id: id,
            name: t.name || t.admin_name || 'Instructor',
            admin_name: t.admin_name || t.name || 'Instructor',
            email: t.email || t.admin_email || '',
            role: (t.role || 'teacher').toLowerCase()
          });
        }
      });
    });

    return Array.from(map.values());
  }, [teachers, fetchedCampusStaff, schedules]);

  // Dynamic minimum rows to automatically fill screen height
  const [viewportHeight, setViewportHeight] = useState(() =>
    typeof window !== 'undefined' ? window.innerHeight : 900
  );

  useEffect(() => {
    const handleResize = () => {
      setViewportHeight(window.innerHeight);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Compute dynamic minimum rows based on available height inside the grid container (~44px per row)
  const dynamicMinRows = useMemo(() => {
    const availableTableHeight = Math.max(400, viewportHeight - 190);
    return Math.max(10, Math.floor(availableTableHeight / 44));
  }, [viewportHeight]);

  // Compute instructor assignments and tags
  const instructorData = useMemo(() => {
    return allStaffList.map(teacher => {
      const tid = String(teacher.teacher_id || teacher.admin_id || teacher.id);
      const name = teacher.name || teacher.admin_name || 'Instructor';
      const initials = name
        .split(' ')
        .map(n => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();

      // Find all classes assigned to this instructor across all schedules (active only)
      const assignedClasses = schedules.filter(item => {
        if (!isClassActive(item)) return false;
        const cid = String(item.class_id || item.id);
        if (removedScheduleAssignmentKeys.has(`${tid}_${cid}`)) return false;
        return ((item.teachers || []).some(t => String(t.teacher_id || t.admin_id || t.id) === tid) ||
        (item.teacher_ids || []).map(String).includes(tid));
      });

      // Find classes assigned to this instructor specifically during the active week (visible days)
      const weekAssignedClasses = assignedClasses.filter(item =>
        customDays.some(day => classMatchesDay(item, day))
      );

      // Determine dynamic role tags for modern display
      const tags = [];
      const userRole = (teacher.role || '').toLowerCase();
      if (userRole === 'super_admin') {
        tags.push({ label: 'Super Admin', color: 'bg-amber-100 text-amber-800 border border-amber-200' });
      } else if (userRole === 'director' || userRole === 'group_admin') {
        tags.push({ label: 'Director', color: 'bg-purple-100 text-purple-800 border border-purple-200' });
      } else if (userRole === 'sub_director' || userRole === 'admin') {
        tags.push({ label: 'Sub Director', color: 'bg-blue-100 text-blue-800 border border-blue-200' });
      } else if (userRole === 'teacher') {
        tags.push({ label: 'Teacher', color: 'bg-emerald-100 text-emerald-800 border border-emerald-200' });
      } else {
        tags.push({ label: 'Instructor', color: 'bg-slate-100 text-slate-700 border border-slate-200' });
      }

      if (weekAssignedClasses.length >= 3) {
        tags.push({ label: 'Lead', color: 'bg-indigo-100 text-indigo-700 border border-indigo-200' });
      }

      return {
        id: tid,
        raw: teacher,
        name,
        initials,
        role: userRole || 'teacher',
        email: teacher.email || teacher.admin_email || '',
        assignedClasses,
        assignedCount: assignedClasses.length,
        weekAssignedClasses,
        weekAssignedCount: weekAssignedClasses.length,
        maxCapacity: 6,
        tags
      };
    });
  }, [allStaffList, schedules, customDays, removedScheduleAssignmentKeys]);

  // Instructors visible on the schedule grid:
  // Shows instructors who have assigned classes in THIS ACTIVE WEEK (weekAssignedCount > 0)
  // OR who have been explicitly chosen in the staff selection modal.
  // Unassigned staff do not automatically populate rows until assigned for this week or explicitly chosen.
  const visibleInstructors = useMemo(() => {
    const list = instructorData.filter(inst => {
      const isAssignedThisWeek = (inst.weekAssignedClasses || []).length > 0;
      const isExplicitlyChosen = customSelectedStaffIds.has(inst.id);
      if (!isAssignedThisWeek && !isExplicitlyChosen) {
        return false;
      }

      if (staffRoleFilter !== 'all') {
        if (staffRoleFilter === 'teacher' && inst.role !== 'teacher') return false;
        if (staffRoleFilter === 'admin' && inst.role !== 'admin') return false;
        if ((staffRoleFilter === 'director' || staffRoleFilter === 'group_admin') && inst.role !== 'director' && inst.role !== 'group_admin') return false;
      }
      if (hiddenStaffIds.has(inst.id) && !customSelectedStaffIds.has(inst.id)) return false;
      return true;
    });

    if (!instructorOrder || instructorOrder.length === 0) {
      return list;
    }

    const orderMap = new Map();
    instructorOrder.forEach((id, idx) => orderMap.set(String(id), idx));

    return [...list].sort((a, b) => {
      const idxA = orderMap.has(String(a.id)) ? orderMap.get(String(a.id)) : 9999;
      const idxB = orderMap.has(String(b.id)) ? orderMap.get(String(b.id)) : 9999;
      return idxA - idxB;
    });
  }, [instructorData, staffRoleFilter, hiddenStaffIds, customSelectedStaffIds, instructorOrder]);

  // Drag and Drop handlers for reordering instructors
  const handleDragStart = useCallback((e, instId) => {
    if (isPublishedView) {
      e.preventDefault();
      ensureDraftMode();
      return;
    }
    setDraggedInstructorId(String(instId));
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(instId));
  }, [isPublishedView, ensureDraftMode]);

  const handleDragOver = useCallback((e, targetInstId) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverInstructorId !== String(targetInstId)) {
      setDragOverInstructorId(String(targetInstId));
    }
  }, [dragOverInstructorId]);

  const handleDragEnd = useCallback(() => {
    setDraggedInstructorId(null);
    setDragOverInstructorId(null);
  }, []);

  const handleDrop = (e, targetInstId) => {
    e.preventDefault();
    const sourceId = draggedInstructorId || e.dataTransfer.getData('text/plain');
    const targetId = String(targetInstId);

    if (!sourceId || sourceId === targetId) {
      setDraggedInstructorId(null);
      setDragOverInstructorId(null);
      return;
    }

    const currentIds = visibleInstructors.map(i => String(i.id));
    const fromIndex = currentIds.indexOf(String(sourceId));
    const toIndex = currentIds.indexOf(String(targetId));

    if (fromIndex !== -1 && toIndex !== -1) {
      const prevOrder = [...instructorOrder];
      const newOrder = [...currentIds];
      const [movedItem] = newOrder.splice(fromIndex, 1);
      newOrder.splice(toIndex, 0, movedItem);

      setInstructorOrder(newOrder);
      try {
        localStorage.setItem(orderStorageKey, JSON.stringify(newOrder));
      } catch (err) {
        console.warn('Failed to save instructor order', err);
      }

      showNotification('Instructor order updated', () => {
        setInstructorOrder(prevOrder);
        try {
          localStorage.setItem(orderStorageKey, JSON.stringify(prevOrder));
        } catch {
          // ignore
        }
      });
    }

    setDraggedInstructorId(null);
    setDragOverInstructorId(null);
  };

  // Quick hide / remove instructor directly from schedule grid
  const handleHideInstructor = (id) => {
    const strId = String(id);
    const prevHidden = new Set(hiddenStaffIds);
    const prevChosen = new Set(customSelectedStaffIds);

    const newHidden = new Set(hiddenStaffIds);
    newHidden.add(strId);
    const newChosen = new Set(customSelectedStaffIds);
    newChosen.delete(strId);

    setHiddenStaffIds(newHidden);
    setCustomSelectedStaffIds(newChosen);

    try {
      localStorage.setItem(`schedule_hidden_staff_${activeCampusId || 'default'}`, JSON.stringify(Array.from(newHidden)));
      localStorage.setItem(`schedule_selected_staff_${activeCampusId || 'default'}`, JSON.stringify(Array.from(newChosen)));
    } catch {
      // ignore
    }
    const inst = instructorData.find(i => i.id === strId);
    showNotification(`Removed ${inst?.name || 'Instructor'} from grid.`, () => {
      setHiddenStaffIds(prevHidden);
      setCustomSelectedStaffIds(prevChosen);
      try {
        localStorage.setItem(`schedule_hidden_staff_${activeCampusId || 'default'}`, JSON.stringify(Array.from(prevHidden)));
        localStorage.setItem(`schedule_selected_staff_${activeCampusId || 'default'}`, JSON.stringify(Array.from(prevChosen)));
      } catch {
        // ignore
      }
      showNotification(`Restored ${inst?.name || 'Instructor'} to grid.`);
    });
  };

  // Pad with empty spreadsheet rows so the grid always fills the full height
  const emptyRowsCount = Math.max(0, dynamicMinRows - visibleInstructors.length);
  const emptyRows = useMemo(() => {
    return Array.from({ length: emptyRowsCount }, (_, i) => ({
      index: visibleInstructors.length + i + 1,
      id: `empty-row-${i + 1}`
    }));
  }, [emptyRowsCount, visibleInstructors.length]);

  // Filtered staff list inside the modal based on modal role tab and search query
  const filteredModalStaff = useMemo(() => {
    return allStaffList.filter(staff => {
      const role = (staff.role || 'teacher').toLowerCase();
      if (modalRoleTab !== 'all') {
        if (modalRoleTab === 'teacher' && role !== 'teacher') return false;
        if (modalRoleTab === 'admin' && role !== 'admin') return false;
        if ((modalRoleTab === 'director' || modalRoleTab === 'group_admin') && role !== 'director' && role !== 'group_admin') return false;
      }
      if (staffSearchQuery.trim()) {
        const q = staffSearchQuery.toLowerCase();
        const name = (staff.name || staff.admin_name || '').toLowerCase();
        const email = (staff.email || staff.admin_email || '').toLowerCase();
        return name.includes(q) || email.includes(q);
      }
      return true;
    });
  }, [allStaffList, modalRoleTab, staffSearchQuery]);

  // Open the Staff Selection Modal and prepare state
  const handleOpenStaffModal = useCallback(() => {
    if (isPublishedView) {
      ensureDraftMode({ type: 'open_staff_modal' });
      return;
    }
    const activeIds = new Set();

    // Include every instructor currently visible on the grid
    visibleInstructors.forEach(inst => {
      activeIds.add(String(inst.id));
    });

    // Include any instructor with classes this week or explicitly chosen (unless hidden)
    instructorData.forEach(inst => {
      const isAssignedThisWeek = (inst?.weekAssignedClasses || []).length > 0;
      if (isAssignedThisWeek || customSelectedStaffIds.has(String(inst.id))) {
        if (!hiddenStaffIds.has(String(inst.id))) {
          activeIds.add(String(inst.id));
        }
      }
    });

    setTempVisibleStaffIds(activeIds);
    setStaffSearchQuery('');
    setModalRoleTab('all');
    setIsRoleDropdownOpen(false);
    setIsStaffModalOpen(true);
    fetchAllCampusStaff();
  }, [isPublishedView, ensureDraftMode, visibleInstructors, instructorData, customSelectedStaffIds, hiddenStaffIds, fetchAllCampusStaff]);

  // Apply staff visibility changes from the modal
  const handleApplyStaffSelection = () => {
    const prevChosen = new Set(customSelectedStaffIds);
    const prevHidden = new Set(hiddenStaffIds);

    const newChosen = new Set(tempVisibleStaffIds);
    const newHidden = new Set(hiddenStaffIds);

    // Any instructor checked in tempVisibleStaffIds MUST NOT be hidden
    tempVisibleStaffIds.forEach(id => {
      newHidden.delete(String(id));
      newChosen.add(String(id));
    });

    // Only staff that were visible on the grid and have now been unchecked should be marked as hidden
    visibleInstructors.forEach(inst => {
      const id = String(inst.id);
      if (!tempVisibleStaffIds.has(id)) {
        newChosen.delete(id);
        newHidden.add(id);
      }
    });

    setCustomSelectedStaffIds(newChosen);
    setHiddenStaffIds(newHidden);

    try {
      localStorage.setItem(`schedule_selected_staff_${activeCampusId || 'default'}`, JSON.stringify(Array.from(newChosen)));
      localStorage.setItem(`schedule_hidden_staff_${activeCampusId || 'default'}`, JSON.stringify(Array.from(newHidden)));
    } catch {
      // ignore
    }
    setIsStaffModalOpen(false);

    const shownCount = newChosen.size;
    onReloadInstructors?.();
    showNotification(`Updated schedule staff (${shownCount} shown on grid).`, () => {
      setCustomSelectedStaffIds(prevChosen);
      setHiddenStaffIds(prevHidden);
      try {
        localStorage.setItem(`schedule_selected_staff_${activeCampusId || 'default'}`, JSON.stringify(Array.from(prevChosen)));
        localStorage.setItem(`schedule_hidden_staff_${activeCampusId || 'default'}`, JSON.stringify(Array.from(prevHidden)));
      } catch {
        // ignore
      }
      onReloadInstructors?.();
      showNotification('Reverted staff visibility changes.');
    });
  };

  // Quick switch role filter
  const handleSetRoleFilter = (role) => {
    setStaffRoleFilter(role);
    try {
      localStorage.setItem(`schedule_staff_role_filter_${activeCampusId || 'default'}`, role);
    } catch {
      // ignore
    }
  };



  // Check if grid has customization compared to standard defaults
  const isCustomized = useMemo(() => {
    const cleanDaySlots = sanitizeDaySpecificSlots(daySpecificSlots, customSlots, schedules);
    if (Object.keys(cleanDaySlots).length > 0) return true;
    if (customSlots.length !== DEFAULT_TIME_SLOTS.length) return true;
    if (customDays.length !== weekDays.length) return true;
    const defaultSlotIds = new Set(DEFAULT_TIME_SLOTS.map(s => s.id));
    if (customSlots.some(s => !defaultSlotIds.has(s.id))) return true;
    const defaultDateStrings = new Set(weekDays.map(d => d.dateString));
    if (customDays.some(d => !defaultDateStrings.has(d.dateString))) return true;
    if (Object.keys(colCustomWidths).length > 0) return true;
    if (baseSlotWidth !== 185) return true;
    return false;
  }, [daySpecificSlots, customSlots, customDays, weekDays, schedules, colCustomWidths, baseSlotWidth]);

  // Helper: Retrieve time slots for a specific day (checks date-specific override first, fallbacks to global,
  // and dynamically accommodates time slots required by active classes on that day only)
  const getSlotsForDay = useCallback((day) => {
    if (!day || !day.dateString) {
      return customSlots;
    }

    // 1. Collect all active classes that run on this day (both assigned and unassigned)
    const classesOnDay = schedules.filter(item => {
      if (!isClassActive(item, day.dateString)) return false;
      return classMatchesDay(item, day);
    });

    // 2. Determine base slots for this day:
    // If this day has explicit customizations, use them as the base; otherwise use global customSlots/DEFAULT_TIME_SLOTS
    let baseSlots;
    if (daySpecificSlots[day.dateString] && Array.isArray(daySpecificSlots[day.dateString]) && daySpecificSlots[day.dateString].length > 0) {
      baseSlots = [...daySpecificSlots[day.dateString]];
      baseSlots.sort((a, b) => (a.startMin || 0) - (b.startMin || 0));
    } else {
      const standardDefaultSlotIds = new Set(DEFAULT_TIME_SLOTS.map(s => s.id));
      const filteredBase = (customSlots || []).filter(s => {
        if (standardDefaultSlotIds.has(s.id)) return true;
        return classesOnDay.some(item => {
          const times = getTimesForClass(item);
          if (times.start === null) return false;
          return Math.abs(s.startMin - times.start) < 15 || 
                 (times.end !== null && Math.abs(s.startMin - times.end) < 15) ||
                 (s.startMin <= times.start && s.endMin > times.start);
        });
      });
      baseSlots = filteredBase.length > 0 ? filteredBase : DEFAULT_TIME_SLOTS;
    }

    if (classesOnDay.length === 0) {
      return baseSlots;
    }

    const currentStartMins = new Set(baseSlots.map(s => s.startMin));
    const autoSlots = [];

    // 3. Collect all distinct start times and end times needed by classes on this day
    const timePoints = new Set();
    classesOnDay.forEach(item => {
      const times = getTimesForClass(item);
      if (times.start !== null) timePoints.add(times.start);
      if (times.end !== null) timePoints.add(times.end);
    });

    // 4. Ensure a slot exists for every time point on this day so all classes render properly aligned
    Array.from(timePoints).sort((a, b) => a - b).forEach(pt => {
      const hasSlot = baseSlots.some(s => Math.abs(s.startMin - pt) < 15) ||
                      autoSlots.some(s => Math.abs(s.startMin - pt) < 15);

      if (!hasSlot && !currentStartMins.has(pt)) {
        // Look up matching preset in COMMON_PRESET_SLOTS
        const preset = COMMON_PRESET_SLOTS.find(p => Math.abs(p.startMin - pt) < 15);
        if (preset && !currentStartMins.has(preset.startMin) && !autoSlots.some(s => s.id === preset.id)) {
          autoSlots.push(preset);
          currentStartMins.add(preset.startMin);
        } else {
          const time12 = formatMinutesTo12(pt);
          const label = time12.replace(':00 ', ' ');
          const dynamicSlot = {
            id: `auto_slot_${pt}`,
            label,
            timeRange: `${time12} - ${formatMinutesTo12(pt + 120)}`,
            startMin: pt,
            endMin: pt + 120
          };
          autoSlots.push(dynamicSlot);
          currentStartMins.add(pt);
        }
      }
    });

    if (autoSlots.length === 0) {
      return baseSlots;
    }

    const merged = [...baseSlots, ...autoSlots];
    merged.sort((a, b) => (a.startMin || 0) - (b.startMin || 0));
    return merged;
  }, [daySpecificSlots, customSlots, schedules]);

  // Retrieve assigned instructors specifically for a target day
  const getDayAssignedInstructors = useCallback((day) => {
    if (!day || !day.dateString) return [];
    
    const dayExplicitIds = new Set((dayCustomInstructors[day.dateString] || []).map(String));

    const assigned = visibleInstructors.filter(inst => {
      // 1. Explicitly added to this day by user
      if (dayExplicitIds.has(String(inst.id))) return true;

      // 2. Check if instructor has active class on this day
      const hasClass = schedules.some(item => {
        if (!isClassActive(item, day.dateString)) return false;
        if (!classMatchesDay(item, day)) return false;
        const cid = String(item.class_id || item.id);
        const reassignment = scheduleReassignments[`${cid}_${day.dateString}`];
        if (reassignment && String(reassignment.substituteInstructorId) === String(inst.id)) {
          return true;
        }
        if (removedScheduleAssignmentKeys.has(`${String(inst.id)}_${cid}`)) return false;
        const hasTeacher = (item.teachers || []).some(t => String(t.teacher_id || t.admin_id || t.id) === String(inst.id)) ||
          (item.teacher_ids || []).map(String).includes(String(inst.id));
        return hasTeacher;
      });
      if (hasClass) return true;

      // 3. Check if instructor has stamped availability on this day
      const daySlots = getSlotsForDay(day);
      const hasAvail = daySlots.some(slot => {
        const key = `${inst.id}_${day.dateString}_${slot.id}`;
        return Boolean(instructorAvailability[key]);
      });
      return hasAvail;
    });

    // Check if user has explicitly reordered instructors on this specific day via drag & drop
    const dayOrder = dayInstructorOrder[day.dateString];
    if (dayOrder && Array.isArray(dayOrder) && dayOrder.length > 0) {
      const orderMap = new Map();
      dayOrder.forEach((id, idx) => orderMap.set(String(id), idx));
      return [...assigned].sort((a, b) => {
        const idxA = orderMap.has(String(a.id)) ? orderMap.get(String(a.id)) : (dayExplicitIds.has(String(a.id)) ? 9000 : 500);
        const idxB = orderMap.has(String(b.id)) ? orderMap.get(String(b.id)) : (dayExplicitIds.has(String(b.id)) ? 9000 : 500);
        return idxA - idxB;
      });
    }

    // Default sorting: Scheduled instructors appear first, and any explicitly added instructors (dayCustomInstructors) come at the LAST position!
    return [...assigned].sort((a, b) => {
      const aIsExplicit = dayExplicitIds.has(String(a.id));
      const bIsExplicit = dayExplicitIds.has(String(b.id));
      if (!aIsExplicit && bIsExplicit) return -1;
      if (aIsExplicit && !bIsExplicit) return 1;
      if (aIsExplicit && bIsExplicit) {
        const explicitList = (dayCustomInstructors[day.dateString] || []).map(String);
        return explicitList.indexOf(String(a.id)) - explicitList.indexOf(String(b.id));
      }
      return 0;
    });
  }, [visibleInstructors, schedules, scheduleReassignments, removedScheduleAssignmentKeys, getSlotsForDay, instructorAvailability, dayCustomInstructors, dayInstructorOrder]);

  // Handler: Add an instructor to a specific day (from the Open Slot or Add button on that day)
  const handleAddInstructorToDay = useCallback((instructorOrId) => {
    if (isPublishedView) {
      ensureDraftMode();
      return;
    }
    if (!instructorOrId || !targetDayForAddStaff || !targetDayForAddStaff.day) return;
    const instructor = (typeof instructorOrId === 'object' && instructorOrId !== null)
      ? instructorOrId
      : instructorData.find(i => String(i.id) === String(instructorOrId));
    if (!instructor) return;
    const { day, slot } = targetDayForAddStaff;
    const instId = String(instructor.id);

    // 1. Add to dayCustomInstructors for this day
    setDayCustomInstructors(prev => {
      const existing = (prev[day.dateString] || []).map(String);
      if (existing.includes(instId)) return prev;
      const updated = {
        ...prev,
        [day.dateString]: [...existing, instId]
      };
      try {
        localStorage.setItem(`schedule_day_custom_instructors_${activeCampusId || 'default'}`, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });

    // Ensure newly added instructor is appended at the end of custom day instructor order
    setDayInstructorOrder(prev => {
      if (!prev[day.dateString]) return prev;
      const existing = (prev[day.dateString] || []).map(String);
      if (existing.includes(instId)) return prev;
      const updated = {
        ...prev,
        [day.dateString]: [...existing, instId]
      };
      try {
        localStorage.setItem(`schedule_day_instructor_order_${activeCampusId || 'default'}`, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });

    // 2. Ensure instructor is visible on campus (unhide if hidden)
    setCustomSelectedStaffIds(prev => {
      const next = new Set(prev);
      next.add(instId);
      try {
        localStorage.setItem(`schedule_selected_staff_${activeCampusId || 'default'}`, JSON.stringify(Array.from(next)));
      } catch {
        // ignore
      }
      return next;
    });
    setHiddenStaffIds(prev => {
      const next = new Set(prev);
      next.delete(instId);
      try {
        localStorage.setItem(`schedule_hidden_staff_${activeCampusId || 'default'}`, JSON.stringify(Array.from(next)));
      } catch {
        // ignore
      }
      return next;
    });

    // 3. If a slot was targeted on the Open Slot row, mark availability on this day immediately!
    if (slot && slot.id) {
      handleToggleAvailability(instructor.id, day.dateString, slot.id);
    }

    setTargetDayForAddStaff(null);
    showNotification(`Added ${instructor.name || 'Instructor'} to ${day.dayName}.`);
  }, [isPublishedView, ensureDraftMode, activeCampusId, targetDayForAddStaff, instructorData, handleToggleAvailability, showNotification]);

  // Handler: Remove an instructor from a specific day (does not delete their classes on other days)
  const handleRemoveInstructorFromDay = useCallback((instructor, day) => {
    if (isPublishedView) {
      ensureDraftMode();
      return;
    }
    if (!instructor || !day || !day.dateString) return;
    const instId = String(instructor.id);

    // Check if instructor has active scheduled classes on this day
    const hasClassOnDay = schedules.some(item => {
      if (!isClassActive(item, day.dateString)) return false;
      if (!classMatchesDay(item, day)) return false;
      const cid = String(item.class_id || item.id);
      const reassignment = scheduleReassignments[`${cid}_${day.dateString}`];
      if (reassignment && String(reassignment.substituteInstructorId) === instId) return true;
      if (removedScheduleAssignmentKeys.has(`${instId}_${cid}`)) return false;
      return (item.teachers || []).some(t => String(t.teacher_id || t.admin_id || t.id) === instId) ||
        (item.teacher_ids || []).map(String).includes(instId);
    });

    if (hasClassOnDay) {
      alert(`Cannot remove ${instructor.name} from ${day.dayName} because they have scheduled classes on this day. Please reassign or remove their classes first.`);
      return;
    }

    // Remove from dayCustomInstructors
    setDayCustomInstructors(prev => {
      const existing = (prev[day.dateString] || []).map(String);
      const updated = {
        ...prev,
        [day.dateString]: existing.filter(id => id !== instId)
      };
      try {
        localStorage.setItem(`schedule_day_custom_instructors_${activeCampusId || 'default'}`, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });

    // Remove from dayInstructorOrder
    setDayInstructorOrder(prev => {
      if (!prev[day.dateString]) return prev;
      const updated = {
        ...prev,
        [day.dateString]: prev[day.dateString].filter(id => id !== instId)
      };
      try {
        localStorage.setItem(`schedule_day_instructor_order_${activeCampusId || 'default'}`, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });

    // Clear any stamped availability for this instructor on this day
    const daySlots = getSlotsForDay(day);
    daySlots.forEach(slot => {
      const key = `${instId}_${day.dateString}_${slot.id}`;
      if (instructorAvailability[key]) {
        handleToggleAvailability(instructor.id, day.dateString, slot.id);
      }
    });

    showNotification(`Removed ${instructor.name} from ${day.dayName}.`);
  }, [isPublishedView, ensureDraftMode, activeCampusId, schedules, scheduleReassignments, removedScheduleAssignmentKeys, getSlotsForDay, instructorAvailability, handleToggleAvailability, showNotification]);

  // Drag and Drop handler for reordering instructors on a specific day in Day Order view
  const handleDropOnDay = useCallback((e, targetInstId, day) => {
    e.preventDefault();
    if (isPublishedView) {
      ensureDraftMode();
      return;
    }
    const sourceId = draggedInstructorId || e.dataTransfer.getData('text/plain');
    const targetId = String(targetInstId);

    if (!sourceId || sourceId === targetId || !day || !day.dateString) {
      setDraggedInstructorId(null);
      setDragOverInstructorId(null);
      return;
    }

    const currentDayInsts = getDayAssignedInstructors(day);
    const currentIds = currentDayInsts.map(i => String(i.id));
    const fromIndex = currentIds.indexOf(String(sourceId));
    const toIndex = currentIds.indexOf(String(targetId));

    if (fromIndex !== -1 && toIndex !== -1) {
      const newOrder = [...currentIds];
      const [movedItem] = newOrder.splice(fromIndex, 1);
      newOrder.splice(toIndex, 0, movedItem);

      setDayInstructorOrder(prev => {
        const updated = {
          ...prev,
          [day.dateString]: newOrder
        };
        try {
          localStorage.setItem(`schedule_day_instructor_order_${activeCampusId || 'default'}`, JSON.stringify(updated));
        } catch (err) {
          console.warn('Failed to save day instructor order', err);
        }
        return updated;
      });

      showNotification(`Reordered staff on ${day.shortName}.`);
    }

    setDraggedInstructorId(null);
    setDragOverInstructorId(null);
  }, [isPublishedView, ensureDraftMode, draggedInstructorId, getDayAssignedInstructors, activeCampusId, showNotification]);

  // Set of instructor IDs already assigned or added to the day currently targeted in the Add Staff modal
  const targetDayAssignedInstIds = useMemo(() => {
    if (!targetDayForAddStaff || !targetDayForAddStaff.day) return new Set();
    const dayInsts = getDayAssignedInstructors(targetDayForAddStaff.day);
    return new Set(dayInsts.map(i => String(i.id)));
  }, [targetDayForAddStaff, getDayAssignedInstructors]);

  // Resume any pending edit action that initiated the switch from Published to Draft mode
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (isPublishedView) return;

    try {
      const pendingRaw = sessionStorage.getItem('schedule_pending_draft_action');
      if (!pendingRaw) return;
      sessionStorage.removeItem('schedule_pending_draft_action');
      const pending = JSON.parse(pendingRaw);
      if (!pending || !pending.type) return;

      showNotification('Switched to Draft mode. Make changes here, then click Publish when ready.');

      if (pending.type === 'add_staff') {
        const targetDay = weekDays.find(d => d.dateString === pending.dateString) || weekDays[0];
        if (targetDay) {
          setSlotTargetDay(targetDay);
          setTargetDayForAddStaff({ day: targetDay, slot: pending.slot || null });
        }
      } else if (pending.type === 'add_slot') {
        const targetDay = pending.dateString ? weekDays.find(d => d.dateString === pending.dateString) : null;
        if (targetDay) setSlotTargetDay(targetDay);
        setIsAddSlotModalOpen(true);
      } else if (pending.type === 'assign_to_inst') {
        const targetDay = weekDays.find(d => d.dateString === pending.dateString);
        const instructor = instructorData.find(i => String(i.id) === String(pending.instructorId));
        if (targetDay && instructor) {
          setSelectedAssignDay(targetDay.dayName);
          setSelectedAssignDate(targetDay.dateString);
          setSelectedInstructorForAssign(instructor);
        }
      } else if (pending.type === 'edit_class') {
        const classItem = schedules.find(c => String(c.class_id || c.id) === String(pending.classId));
        const targetDay = weekDays.find(d => d.dateString === pending.dateString);
        const instructor = instructorData.find(i => String(i.id) === String(pending.instructorId));
        if (classItem && targetDay && instructor) {
          if (pending.isUnavailableCard) {
            setReassignModalData({
              assignment: classItem,
              day: targetDay,
              daySlots: getSlotsForDay(targetDay),
              originalInstructor: instructor
            });
          } else {
            setSelectedAssignDay(targetDay.dayName);
            setSelectedAssignDate(targetDay.dateString);
            const progKey = (classItem.program_key || classItem.program_type || '').toLowerCase();
            const titleStr = (classItem.name || classItem.title || '').toLowerCase();
            const isPart = progKey.includes('partner') || titleStr.includes('partner') || Boolean(classItem.partner_school_id || classItem.partnership_id || classItem.partnershipId);
            const resolvedCat = (progKey.includes('camp') || titleStr.includes('camp'))
              ? 'camp'
              : (progKey.includes('partner') || titleStr.includes('partner') || isPart)
              ? 'partner'
              : 'belt';
            setSelectedAssignCategory(resolvedCat);
            setHighlightedClassId(String(classItem.class_id || classItem.id));
            setSelectedInstructorForAssign(instructor);
          }
        }
      } else if (pending.type === 'toggle_cell' && pending.instId && pending.dateString && pending.slotId) {
        handleToggleAvailability(pending.instId, pending.dateString, pending.slotId);
      } else if (pending.type === 'open_add_date') {
        setIsAddDateModalOpen(true);
      } else if (pending.type === 'open_staff_modal') {
        setModalRoleTab('all');
        setIsStaffModalOpen(true);
      }
    } catch (err) {
      console.warn('Failed to restore pending draft action:', err);
    }
  }, [isPublishedView, weekDays, schedules, instructorData, getSlotsForDay, handleToggleAvailability, showNotification]);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Multi-lane interval scheduling for an instructor on a specific day
  const getInstructorDayLanes = useCallback((inst, day, daySlots) => {
    if (!day || !day.dateString || !daySlots || daySlots.length === 0) return [[]];

    const dayClasses = schedules.filter(item => {
      if (!isClassActive(item, day.dateString)) return false;
      const cid = String(item.class_id || item.id);
      const reassignmentKey = `${cid}_${day.dateString}`;
      const reassignment = scheduleReassignments[reassignmentKey];

      // If this instructor was substituted IN to cover this class, display it!
      if (reassignment && String(reassignment.substituteInstructorId) === String(inst.id)) {
        return classMatchesDay(item, day);
      }

      if (removedScheduleAssignmentKeys.has(`${String(inst.id)}_${cid}`)) return false;
      const hasTeacher = (item.teachers || []).some(t => String(t.teacher_id || t.admin_id || t.id) === String(inst.id)) ||
        (item.teacher_ids || []).map(String).includes(String(inst.id));
      if (!hasTeacher) return false;
      return classMatchesDay(item, day);
    });

    if (dayClasses.length === 0) return [[]];

    // Compute placement [startSlotIndex, endSlotIndex, colSpan] for each class
    const placedItems = dayClasses.map(item => {
      const times = getTimesForClass(item);
      const sStart = times.start;
      const sEnd = times.end;

      if (sStart === null || sEnd === null) {
        // If time is not mentioned, place in first slot only (taking exactly 1 slot)
        return {
          item,
          startSlotIndex: 0,
          endSlotIndex: 0,
          colSpan: 1
        };
      }

      // Check if class overlaps any active slot on this day
      const overlapsAny = daySlots.some(s => Math.max(sStart, s.startMin) < Math.min(sEnd, s.endMin));
      if (!overlapsAny) {
        return null;
      }

      // Find start slot index: slot whose time window covers sStart, or first overlapping slot
      let startIndex = daySlots.findIndex((s, idx) => {
        const nextSlot = daySlots[idx + 1];
        const effectiveEnd = nextSlot ? nextSlot.startMin : s.endMin;
        return sStart >= s.startMin && sStart < effectiveEnd;
      });
      if (startIndex === -1) {
        startIndex = daySlots.findIndex(s => Math.max(sStart, s.startMin) < Math.min(sEnd, s.endMin));
      }
      if (startIndex === -1) startIndex = 0;

      let colSpan = 1;
      for (let nextIdx = startIndex + 1; nextIdx < daySlots.length; nextIdx++) {
        const nextSlot = daySlots[nextIdx];
        if (sEnd > nextSlot.startMin) {
          colSpan++;
        } else if (sEnd >= nextSlot.startMin && Math.abs(sEnd - nextSlot.startMin) < 15) {
          // Exactly matches the class end time: extend into this slot if this instructor
          // doesn't have another class starting at this slot
          const hasConsecutiveClass = dayClasses.some(c => {
            if (c === item || String(c.class_id || c.id) === String(item.class_id || item.id)) return false;
            const cTimes = getTimesForClass(c);
            return cTimes.start !== null && Math.abs(cTimes.start - nextSlot.startMin) < 15;
          });
          if (!hasConsecutiveClass) {
            colSpan++;
          }
          break;
        } else {
          break;
        }
      }

      return {
        item,
        startSlotIndex: startIndex,
        endSlotIndex: startIndex + colSpan - 1,
        colSpan
      };
    }).filter(Boolean);

    // Sort by startSlotIndex ascending, then by colSpan descending
    placedItems.sort((a, b) => {
      if (a.startSlotIndex !== b.startSlotIndex) return a.startSlotIndex - b.startSlotIndex;
      return b.colSpan - a.colSpan;
    });

    // Greedily distribute to lanes (sub-rows)
    const lanes = [];
    placedItems.forEach(placed => {
      let assignedLane = -1;
      for (let l = 0; l < lanes.length; l++) {
        const conflict = lanes[l].some(existing => {
          return Math.max(existing.startSlotIndex, placed.startSlotIndex) <=
                 Math.min(existing.endSlotIndex, placed.endSlotIndex);
        });
        if (!conflict) {
          assignedLane = l;
          break;
        }
      }

      if (assignedLane === -1) {
        lanes.push([placed]);
      } else {
        lanes[assignedLane].push(placed);
      }
    });

    return lanes.length > 0 ? lanes : [[]];
  }, [schedules, removedScheduleAssignmentKeys, scheduleReassignments]);


  // Derived state for the slot modal (supports targeting a specific day or all days)
  const activeModalSlots = useMemo(() => {
    return slotTargetDay ? getSlotsForDay(slotTargetDay) : customSlots;
  }, [slotTargetDay, getSlotsForDay, customSlots]);

  const isTargetCustomized = useMemo(() => {
    return slotTargetDay ? Boolean(
      daySpecificSlots[slotTargetDay.dateString] &&
      sanitizeDaySpecificSlots({ [slotTargetDay.dateString]: daySpecificSlots[slotTargetDay.dateString] }, customSlots, schedules)[slotTargetDay.dateString]
    ) : false;
  }, [slotTargetDay, daySpecificSlots, customSlots, schedules]);

  // Actions: Column (Time Slot) Management (Global)
  const handleDeleteSlot = (slotId) => {
    const slotToRemove = customSlots.find(s => s.id === slotId);
    if (!slotToRemove) return;
    const prevSlots = [...customSlots];
    const prevDaySlots = { ...daySpecificSlots };
    const nextSlots = customSlots.filter(s => s.id !== slotId);
    setCustomSlots(nextSlots);

    const cleanedDaySpecific = sanitizeDaySpecificSlots(daySpecificSlots, nextSlots, schedules);
    setDaySpecificSlots(cleanedDaySpecific);
    persistSettings(nextSlots, hiddenDateStrings, extraDays, includeSunday, cleanedDaySpecific);
    showNotification(`Removed column "${slotToRemove.label}".`, () => {
      setCustomSlots(prevSlots);
      setDaySpecificSlots(prevDaySlots);
      persistSettings(prevSlots, hiddenDateStrings, extraDays, includeSunday, prevDaySlots);
      showNotification(`Restored column "${slotToRemove.label}".`);
    });
  };

  // Delete a slot for a specific day only
  const handleDeleteSlotForDay = (day, slotId) => {
    if (!day || !day.dateString) {
      handleDeleteSlot(slotId);
      return;
    }
    const dayKey = day.dateString;
    const currentDaySlots = getSlotsForDay(day);
    const slotToRemove = currentDaySlots.find(s => s.id === slotId);
    if (!slotToRemove) return;

    const prevDaySlots = { ...daySpecificSlots };
    const nextDaySlotsList = currentDaySlots.filter(s => s.id !== slotId);
    const nextDaySlotsMap = { ...daySpecificSlots, [dayKey]: nextDaySlotsList };
    setDaySpecificSlots(nextDaySlotsMap);
    persistSettings(customSlots, hiddenDateStrings, extraDays, includeSunday, nextDaySlotsMap);

    showNotification(
      `Removed "${slotToRemove.label}" column from ${day.shortName} (${day.formattedLabel}).`,
      () => {
        setDaySpecificSlots(prevDaySlots);
        persistSettings(customSlots, hiddenDateStrings, extraDays, includeSunday, prevDaySlots);
        showNotification(`Restored "${slotToRemove.label}" on ${day.shortName}.`);
      }
    );
  };

  // Reset a specific day's slots back to matching global slots
  const handleResetDayToGlobal = (day) => {
    if (!day || !day.dateString) return;
    const dayKey = day.dateString;
    const prevDaySlots = { ...daySpecificSlots };
    const nextDaySlotsMap = { ...daySpecificSlots };
    delete nextDaySlotsMap[dayKey];
    setDaySpecificSlots(nextDaySlotsMap);
    persistSettings(customSlots, hiddenDateStrings, extraDays, includeSunday, nextDaySlotsMap);
    showNotification(`Restored standard time slots on ${day.shortName}.`, () => {
      setDaySpecificSlots(prevDaySlots);
      persistSettings(customSlots, hiddenDateStrings, extraDays, includeSunday, prevDaySlots);
      showNotification(`Reverted slot reset on ${day.shortName}.`);
    });
  };

  // Clear all slots for a specific day
  const handleClearDaySlots = (day) => {
    if (!day || !day.dateString) return;
    const dayKey = day.dateString;
    const prevDaySlots = { ...daySpecificSlots };
    const nextDaySlotsMap = { ...daySpecificSlots, [dayKey]: [] };
    setDaySpecificSlots(nextDaySlotsMap);
    persistSettings(customSlots, hiddenDateStrings, extraDays, includeSunday, nextDaySlotsMap);
    showNotification(`Cleared all slot columns on ${day.shortName}.`, () => {
      setDaySpecificSlots(prevDaySlots);
      persistSettings(customSlots, hiddenDateStrings, extraDays, includeSunday, prevDaySlots);
      showNotification(`Restored slots on ${day.shortName}.`);
    });
  };

  // Toggle preset slot (Adds if missing, Undos / Removes if already added, date-aware)
  const handleTogglePresetSlot = (preset) => {
    if (slotTargetDay) {
      const dayKey = slotTargetDay.dateString;
      const currentDaySlots = getSlotsForDay(slotTargetDay);
      const existingSlot = currentDaySlots.find(
        s => s.label.toLowerCase() === preset.label.toLowerCase() || s.id === preset.id
      );
      const prevDaySlots = { ...daySpecificSlots };
      let nextDaySlotsList;

      if (existingSlot) {
        nextDaySlotsList = currentDaySlots.filter(s => s.id !== existingSlot.id);
      } else {
        nextDaySlotsList = [...currentDaySlots, preset];
        nextDaySlotsList.sort((a, b) => (a.startMin || 0) - (b.startMin || 0));
      }

      const nextDaySlotsMap = { ...daySpecificSlots, [dayKey]: nextDaySlotsList };
      setDaySpecificSlots(nextDaySlotsMap);
      persistSettings(customSlots, hiddenDateStrings, extraDays, includeSunday, nextDaySlotsMap);

      showNotification(
        existingSlot 
          ? `Removed "${preset.label}" column from ${slotTargetDay.shortName}.` 
          : `Added "${preset.label}" to ${slotTargetDay.shortName} (${slotTargetDay.formattedLabel}).`,
        () => {
          setDaySpecificSlots(prevDaySlots);
          persistSettings(customSlots, hiddenDateStrings, extraDays, includeSunday, prevDaySlots);
          showNotification(`Reverted slot change on ${slotTargetDay.shortName}.`);
        }
      );
    } else {
      const existingSlot = customSlots.find(
        s => s.label.toLowerCase() === preset.label.toLowerCase() || s.id === preset.id
      );
      const prevSlots = [...customSlots];
      const prevDaySlots = { ...daySpecificSlots };
      let nextSlots;
      if (existingSlot) {
        nextSlots = customSlots.filter(s => s.id !== existingSlot.id);
      } else {
        nextSlots = [...customSlots, preset];
        nextSlots.sort((a, b) => (a.startMin || 0) - (b.startMin || 0));
      }
      setCustomSlots(nextSlots);

      // Clean day-specific slots so that Global changes apply across days and stale slots are removed
      const cleanedDaySpecific = sanitizeDaySpecificSlots(daySpecificSlots, nextSlots, schedules);
      setDaySpecificSlots(cleanedDaySpecific);
      persistSettings(nextSlots, hiddenDateStrings, extraDays, includeSunday, cleanedDaySpecific);
      showNotification(
        existingSlot ? `Removed column "${preset.label}".` : `Added column "${preset.label}".`,
        () => {
          setCustomSlots(prevSlots);
          setDaySpecificSlots(prevDaySlots);
          persistSettings(prevSlots, hiddenDateStrings, extraDays, includeSunday, prevDaySlots);
          showNotification(`Reverted column "${preset.label}".`);
        }
      );
    }
  };

  // Restore the 3 default standard slots (2 PM, 4 PM, 6 PM)
  const handleResetDefaultSlots = () => {
    const prevSlots = [...customSlots];
    const prevDaySlots = { ...daySpecificSlots };
    const nextSlots = timeSlots || DEFAULT_TIME_SLOTS;
    setCustomSlots(nextSlots);
    setDaySpecificSlots({});
    persistSettings(nextSlots, hiddenDateStrings, extraDays, includeSunday, {});
    showNotification(
      'Restored default 3 time slot columns (2 PM, 4 PM, 6 PM).',
      () => {
        setCustomSlots(prevSlots);
        setDaySpecificSlots(prevDaySlots);
        persistSettings(prevSlots, hiddenDateStrings, extraDays, includeSunday, prevDaySlots);
        showNotification('Reverted slot restoration.');
      }
    );
  };

  // Totally remove all time slot columns
  const handleRemoveAllSlots = () => {
    const prevSlots = [...customSlots];
    const prevDaySlots = { ...daySpecificSlots };
    setCustomSlots([]);
    setDaySpecificSlots({});
    persistSettings([], hiddenDateStrings, extraDays, includeSunday, {});
    showNotification(
      'Totally removed all time slot columns. Click "Defaults" anytime to restore.',
      () => {
        setCustomSlots(prevSlots);
        setDaySpecificSlots(prevDaySlots);
        persistSettings(prevSlots, hiddenDateStrings, extraDays, includeSunday, prevDaySlots);
        showNotification('Restored all time slot columns.');
      }
    );
  };

  const handleAddCustomSlotSubmit = (e) => {
    e.preventDefault();
    const label = newSlotLabel.trim() || `${format24to12(newSlotStartTime)}`;
    const start12 = format24to12(newSlotStartTime);
    const end12 = format24to12(newSlotEndTime);
    const startMin = parseTimeToMinutes(start12) || 540;
    const endMin = parseTimeToMinutes(end12) || 720;

    const slotSlug = label.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
    const newSlot = {
      id: `custom_slot_${startMin}_${endMin}_${slotSlug}`,
      label,
      timeRange: `${start12} - ${end12}`,
      startMin,
      endMin
    };

    if (slotTargetDay) {
      const dayKey = slotTargetDay.dateString;
      const currentDaySlots = getSlotsForDay(slotTargetDay);
      if (currentDaySlots.some(s => s.label.toLowerCase() === label.toLowerCase())) {
        showNotification(`Column "${label}" already exists on ${slotTargetDay.shortName}.`);
        return;
      }
      const prevDaySlots = { ...daySpecificSlots };
      const nextDaySlotsList = [...currentDaySlots, newSlot];
      nextDaySlotsList.sort((a, b) => (a.startMin || 0) - (b.startMin || 0));
      const nextDaySlotsMap = { ...daySpecificSlots, [dayKey]: nextDaySlotsList };
      setDaySpecificSlots(nextDaySlotsMap);
      persistSettings(customSlots, hiddenDateStrings, extraDays, includeSunday, nextDaySlotsMap);
      showNotification(`Added column "${label}" to ${slotTargetDay.shortName} (${slotTargetDay.formattedLabel}).`, () => {
        setDaySpecificSlots(prevDaySlots);
        persistSettings(customSlots, hiddenDateStrings, extraDays, includeSunday, prevDaySlots);
        showNotification(`Removed column "${label}" from ${slotTargetDay.shortName}.`);
      });
    } else {
      if (customSlots.some(s => s.label.toLowerCase() === label.toLowerCase())) {
        showNotification(`Column "${label}" already exists.`);
        return;
      }
      const prevSlots = [...customSlots];
      const prevDaySlots = { ...daySpecificSlots };
      const nextSlots = [...customSlots, newSlot];
      nextSlots.sort((a, b) => (a.startMin || 0) - (b.startMin || 0));
      setCustomSlots(nextSlots);

      // Synchronize day-specific slots so that Global changes apply across all customized days too
      const updatedDaySpecificSlots = { ...daySpecificSlots };
      Object.keys(updatedDaySpecificSlots).forEach(dKey => {
        const dSlots = updatedDaySpecificSlots[dKey] || [];
        if (!dSlots.some(s => s.label.toLowerCase() === label.toLowerCase())) {
          const merged = [...dSlots, newSlot].sort((a, b) => (a.startMin || 0) - (b.startMin || 0));
          updatedDaySpecificSlots[dKey] = merged;
        }
      });
      setDaySpecificSlots(updatedDaySpecificSlots);
      persistSettings(nextSlots, hiddenDateStrings, extraDays, includeSunday, updatedDaySpecificSlots);
      showNotification(`Added column "${label}".`, () => {
        setCustomSlots(prevSlots);
        setDaySpecificSlots(prevDaySlots);
        persistSettings(prevSlots, hiddenDateStrings, extraDays, includeSunday, prevDaySlots);
        showNotification(`Removed added column "${label}".`);
      });
    }
    setNewSlotLabel('');
    setIsAddSlotModalOpen(false);
  };

  // When a class is assigned to an instructor, ensure that date only has the required slot column created
  const handleClassAssigned = useCallback((classItem, targetDateStr) => {
    if (!classItem) return;
    const times = getTimesForClass(classItem);
    if (times.start === null) return;

    // Target date(s): either the specific date assigned on, or any matching dates in customDays
    const targetDates = targetDateStr
      ? [targetDateStr]
      : customDays
          .filter(d => classMatchesDay(classItem, d))
          .map(d => d.dateString);

    if (targetDates.length === 0) return;

    let updatedMap = { ...daySpecificSlots };
    let hasChanges = false;

    targetDates.forEach(dateStr => {
      const dayObj = customDays.find(d => d.dateString === dateStr) || { dateString: dateStr };
      const currentDaySlots = getSlotsForDay(dayObj);

      const hasStart = currentDaySlots.some(s => Math.abs(s.startMin - times.start) < 15);
      const neededSlots = [];

      if (!hasStart) {
        const slot = COMMON_PRESET_SLOTS.find(p => Math.abs(p.startMin - times.start) < 15) || {
          id: `slot_${times.start}`,
          label: formatMinutesTo12(times.start).replace(':00 ', ' '),
          timeRange: `${formatMinutesTo12(times.start)} - ${formatMinutesTo12(times.start + 120)}`,
          startMin: times.start,
          endMin: times.start + 120
        };
        neededSlots.push(slot);
      }

      if (times.end !== null) {
        const hasEnd = currentDaySlots.some(s => Math.abs(s.startMin - times.end) < 15) ||
                       neededSlots.some(s => Math.abs(s.startMin - times.end) < 15);
        if (!hasEnd) {
          const slot = COMMON_PRESET_SLOTS.find(p => Math.abs(p.startMin - times.end) < 15) || {
            id: `slot_${times.end}`,
            label: formatMinutesTo12(times.end).replace(':00 ', ' '),
            timeRange: `${formatMinutesTo12(times.end)} - ${formatMinutesTo12(times.end + 120)}`,
            startMin: times.end,
            endMin: times.end + 120
          };
          neededSlots.push(slot);
        }
      }

      if (neededSlots.length > 0) {
        const nextList = [...currentDaySlots, ...neededSlots];
        nextList.sort((a, b) => (a.startMin || 0) - (b.startMin || 0));
        updatedMap[dateStr] = nextList;
        hasChanges = true;
      }
    });

    if (hasChanges) {
      setDaySpecificSlots(updatedMap);
      persistSettings(customSlots, hiddenDateStrings, extraDays, includeSunday, updatedMap);
    }
  }, [customDays, daySpecificSlots, getSlotsForDay, customSlots, hiddenDateStrings, extraDays, includeSunday, persistSettings]);

  // Actions: Date (Day) Management
  const handleDeleteDay = (dateString) => {
    if (customDays.length <= 1) {
      showNotification('Cannot delete: schedule requires at least one date column.');
      return;
    }
    const dayToRemove = customDays.find(d => d.dateString === dateString);
    const prevHidden = new Set(hiddenDateStrings);
    const prevExtra = [...extraDays];
    const prevSunday = includeSunday;

    const nextHidden = new Set([...hiddenDateStrings, dateString]);
    setHiddenDateStrings(nextHidden);
    persistSettings(customSlots, nextHidden, extraDays, includeSunday);
    showNotification(
      `Removed date ${dayToRemove?.shortName || ''} (${dayToRemove?.formattedLabel || ''}).`,
      () => {
        setHiddenDateStrings(prevHidden);
        setExtraDays(prevExtra);
        setIncludeSunday(prevSunday);
        persistSettings(customSlots, prevHidden, prevExtra, prevSunday);
        showNotification(`Restored date ${dayToRemove?.shortName || ''} (${dayToRemove?.formattedLabel || ''}).`);
      }
    );
  };

  const handleToggleDayInModal = (dayObj) => {
    if (isPublishedView) {
      ensureDraftMode();
      return;
    }
    const isCurrentlyActive = customDays.some(d => d.dateString === dayObj.dateString);
    const dateStr = dayObj.dateString;

    const monday = weekDays && weekDays.length > 0 ? new Date(weekDays[0].date) : new Date(dayObj.date);
    const thisWeekSun = new Date(monday);
    thisWeekSun.setDate(monday.getDate() + 6);
    const thisWeekSunStr = formatLocalDateString(thisWeekSun);
    const isSunOfCurrentWeek = dateStr === thisWeekSunStr || (weekDays || []).some(w => w.dateString === dateStr && (w.shortName === 'Sun' || w.dayName === 'Sunday'));

    const prevHidden = new Set(hiddenDateStrings);
    const prevExtra = [...extraDays];
    const prevSunday = includeSunday;

    let nextHidden = new Set(hiddenDateStrings);
    let nextExtra = [...extraDays];
    let nextSunday = includeSunday;

    if (isCurrentlyActive) {
      // Toggle OFF: remove/hide this day
      nextHidden.add(dateStr);
      setHiddenDateStrings(nextHidden);

      if (isSunOfCurrentWeek) {
        nextSunday = false;
        setIncludeSunday(false);
      }
      nextExtra = nextExtra.filter(e => e.dateString !== dateStr);
      setExtraDays(nextExtra);

      persistSettings(customSlots, nextHidden, nextExtra, nextSunday);
      showNotification(`Removed date ${dayObj.shortName || dayObj.dayName} (${dayObj.formattedLabel}).`, () => {
        setHiddenDateStrings(prevHidden);
        setExtraDays(prevExtra);
        setIncludeSunday(prevSunday);
        persistSettings(customSlots, prevHidden, prevExtra, prevSunday);
      });
    } else {
      // Toggle ON: add/unhide this day (e.g. Nov 8, Nov 9, or others)
      nextHidden.delete(dateStr);
      setHiddenDateStrings(nextHidden);

      if (isSunOfCurrentWeek) {
        nextSunday = true;
        setIncludeSunday(true);
      }

      // Always ensure the date object is also in nextExtra if it's not standard Mon-Sat
      const isMonToSat = (weekDays || []).some(w => w.dateString === dateStr && w.shortName !== 'Sun');
      if (!isMonToSat) {
        if (!nextExtra.some(e => e.dateString === dateStr)) {
          nextExtra = [...nextExtra, dayObj];
          setExtraDays(nextExtra);
        }
      }

      persistSettings(customSlots, nextHidden, nextExtra, nextSunday);
      showNotification(`Added date ${dayObj.shortName || dayObj.dayName} (${dayObj.formattedLabel}).`, () => {
        setHiddenDateStrings(prevHidden);
        setExtraDays(prevExtra);
        setIncludeSunday(prevSunday);
        persistSettings(customSlots, prevHidden, prevExtra, prevSunday);
      });
    }
  };

  const handleAddDay = (dayObj) => {
    handleToggleDayInModal(dayObj);
  };

  const handleAddCustomDateSubmit = (e) => {
    e.preventDefault();
    if (!newCustomDate) return;
    const selected = new Date(newCustomDate + 'T00:00:00');
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const dayShort = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const dayIdx = selected.getDay();
    const newDay = {
      date: selected,
      dateString: newCustomDate,
      dayName: dayNames[dayIdx],
      shortName: dayShort[dayIdx],
      dayNumber: selected.getDate(),
      monthShort: selected.toLocaleDateString('en-US', { month: 'short' }),
      formattedLabel: `${selected.toLocaleDateString('en-US', { month: 'short' })} ${selected.getDate()}`
    };
    handleAddDay(newDay);
    setNewCustomDate('');
  };

  const handleResetDefaults = () => {
    const prevHidden = new Set(hiddenDateStrings);
    const prevExtra = [...extraDays];
    const prevSunday = includeSunday;
    const prevSlots = [...customSlots];
    const prevDaySlots = { ...daySpecificSlots };
    const prevColCustomWidths = { ...colCustomWidths };
    const prevBaseSlotWidth = baseSlotWidth;

    setHiddenDateStrings(new Set());
    setExtraDays([]);
    setIncludeSunday(false);
    const nextSlots = timeSlots || DEFAULT_TIME_SLOTS;
    setCustomSlots(nextSlots);
    setDaySpecificSlots({});
    setColCustomWidths({});
    setBaseSlotWidth(185);
    handleSetColWidth(185);
    handleSelectDayOrder();
    try {
      localStorage.removeItem(storageKey);
      localStorage.removeItem(`schedule_custom_col_widths_${activeCampusId || 'default'}`);
      localStorage.removeItem(`schedule_slot_col_width_${activeCampusId || 'default'}`);
      teacherService.resetScheduleSettings({ campus_id: activeCampusId }).catch(() => {});
    } catch {
      // ignore
    }
    showNotification('Restored default date and time columns.', () => {
      setHiddenDateStrings(prevHidden);
      setExtraDays(prevExtra);
      setIncludeSunday(prevSunday);
      setCustomSlots(prevSlots);
      setDaySpecificSlots(prevDaySlots);
      setColCustomWidths(prevColCustomWidths);
      setBaseSlotWidth(prevBaseSlotWidth);
      persistSettings(prevSlots, prevHidden, prevExtra, prevSunday, prevDaySlots);
      showNotification('Reverted reset back to custom layout.');
    });
  };

  // All days to display in the modal's top cards list:
  // Includes standard week days (Mon Nov 2 .. Sun Nov 8) + any custom / extra days added (e.g. Nov 9, 10, etc.)
  const modalDaysList = useMemo(() => {
    const dateMap = new Map();

    const monday = weekDays && weekDays.length > 0 ? new Date(weekDays[0].date) : new Date();
    const precedingSunday = new Date(monday);
    precedingSunday.setDate(monday.getDate() - 1);
    const precedingSundayStr = formatLocalDateString(precedingSunday);

    // 1. Current week days (Monday through Sunday, e.g. Nov 2 to Nov 8)
    (weekDays || []).forEach(d => {
      if (d.dateString !== precedingSundayStr) {
        dateMap.set(d.dateString, {
          ...d,
          isAdded: customDays.some(cd => cd.dateString === d.dateString),
          isStandard: true
        });
      }
    });

    // Ensure Sunday of this week (Nov 8) is ALWAYS in the list
    const thisWeekSun = new Date(monday);
    thisWeekSun.setDate(monday.getDate() + 6);
    const thisWeekSunStr = formatLocalDateString(thisWeekSun);
    if (!dateMap.has(thisWeekSunStr)) {
      dateMap.set(thisWeekSunStr, {
        date: thisWeekSun,
        dateString: thisWeekSunStr,
        dayName: 'Sunday',
        shortName: 'Sun',
        dayNumber: thisWeekSun.getDate(),
        monthShort: thisWeekSun.toLocaleDateString('en-US', { month: 'short' }),
        formattedLabel: `${thisWeekSun.toLocaleDateString('en-US', { month: 'short' })} ${thisWeekSun.getDate()}`,
        isAdded: customDays.some(cd => cd.dateString === thisWeekSunStr),
        isStandard: true
      });
    }

    // 2. Extra days added (e.g. Nov 9, Nov 10, or other picked dates)
    (extraDays || []).forEach(d => {
      if (d.dateString !== precedingSundayStr && !dateMap.has(d.dateString)) {
        dateMap.set(d.dateString, {
          ...d,
          isAdded: customDays.some(cd => cd.dateString === d.dateString),
          isExtra: true
        });
      }
    });

    // Convert map to sorted array chronologically
    return Array.from(dateMap.values()).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [weekDays, extraDays, customDays]);

  // Modal mini calendar computation
  const modalCalendarData = useMemo(() => {
    const year = addDateModalMonth.getFullYear();
    const month = addDateModalMonth.getMonth();
    const firstDayIndex = new Date(year, month, 1).getDay(); // 0 is Sunday
    const totalDaysInMonth = new Date(year, month + 1, 0).getDate();
    const monthLabel = addDateModalMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

    const days = [];
    for (let i = 0; i < firstDayIndex; i++) {
      days.push(null);
    }
    for (let d = 1; d <= totalDaysInMonth; d++) {
      days.push(new Date(year, month, d));
    }
    return { monthLabel, days };
  }, [addDateModalMonth]);

  // Modular helper to render time slot cells for an instructor on a specific day & lane
  const renderDaySlotCellsForInstructor = useCallback(({
    inst,
    day,
    daySlots,
    currentLaneItems,
    laneIdx,
    isLastLane,
    cellPadding,
    cardMinHeight,
    allDayItems
  }) => {
    if (daySlots.length === 0) {
      return (
        <td
          key={`empty_slot_cell_${inst.id}_${day.dateString}_l${laneIdx}`}
          className={`p-2 border-r border-slate-100 ${
            isLastLane ? dividerBorderClass : 'border-b border-slate-100/60 border-dashed'
          } text-center text-slate-300 italic text-[11px] bg-slate-50/20 align-middle`}
        >
          —
        </td>
      );
    }

    const cells = [];
    let skipUntilSlotIdx = -1;

    for (let slotIdx = 0; slotIdx < daySlots.length; slotIdx++) {
      if (slotIdx <= skipUntilSlotIdx) {
        continue;
      }

      const slot = daySlots[slotIdx];
      const slotKey = `${inst.id}-${day.dateString}-${slot.id}-l${laneIdx}`;

      // Check if a placed class starts at this slot in this lane
      const placed = currentLaneItems.find(p => p.startSlotIndex === slotIdx);

      if (placed) {
        const assignment = placed.item;
        const colSpan = placed.colSpan || 1;
        if (colSpan > 1) {
          skipUntilSlotIdx = slotIdx + colSpan - 1;
        }

        const cid = String(assignment.class_id || assignment.id);
        const reassignmentKey = `${cid}_${day.dateString}`;
        const reassignment = scheduleReassignments[reassignmentKey];

        const isSubForThisInst = reassignment && String(reassignment.substituteInstructorId) === String(inst.id);
        const isReassignedFromThisInst = reassignment && String(reassignment.originalInstructorId) === String(inst.id);
        const isInstUnavailable = isInstructorUnavailableForClass(inst.id, assignment, day, daySlots);

        // Unavailable Card: original instructor off, or stamped unavailable (and not substituted in)
        const isUnavailableCard = isReassignedFromThisInst || (isInstUnavailable && !isSubForThisInst);
        // Substitute Card: substitute instructor assigned in
        const isSubstituteCard = isSubForThisInst;

        const theme = isSubstituteCard
          ? { ...getCategoryTheme(assignment, colorThemes), cardBg: 'bg-[#FED7AA]/95 hover:bg-[#FED7AA] text-orange-950 border-[#FDBA74]', key: 'reassigned' }
          : getCategoryTheme(assignment, colorThemes);

        // Check if instructor has a time conflict on this day (to display alert icon only)
        const conflictDetails = (() => {
          const items = allDayItems || [];
          if (items.length <= 1) return null;

          const getItemMinutes = (item) => {
            let s = parseTimeToMinutes(item.start_time);
            let e = parseTimeToMinutes(item.end_time);
            if (s === null || e === null) {
              const disp = item.schedule_display || '';
              const match = disp.match(/(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)\s*[-–]\s*(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)/i);
              if (match) {
                if (s === null) s = parseTimeToMinutes(match[1]);
                if (e === null) e = parseTimeToMinutes(match[2]);
              }
            }
            return { s, e };
          };

          const aTimes = getItemMinutes(assignment);
          if (aTimes.s === null || aTimes.e === null) return null;

          const conflictingItem = items.find(other => {
            if (other === assignment || String(other.class_id || other.id) === String(assignment.class_id || assignment.id)) {
              return false;
            }
            const oTimes = getItemMinutes(other);
            if (oTimes.s === null || oTimes.e === null) return false;

            // Overlaps in time on this day
            return Math.max(aTimes.s, oTimes.s) < Math.min(aTimes.e, oTimes.e);
          });

          if (!conflictingItem) return null;

          const oName = conflictingItem.name || conflictingItem.title || 'another class';
          const oTimes = getItemMinutes(conflictingItem);
          const oTimeStr = oTimes.s !== null && oTimes.e !== null
            ? ` (${formatMinutesTo12(oTimes.s)} - ${formatMinutesTo12(oTimes.e)})`
            : '';

          return {
            otherName: oName,
            otherTime: oTimeStr,
            message: `Double-booking conflict: ${inst.name || 'Instructor'} is simultaneously assigned to "${oName}"${oTimeStr} on ${day.dayName || 'this day'}.`
          };
        })();

        const hasConflict = Boolean(conflictDetails);

        const times = getTimesForClass(assignment);
        let sTime = format24to12(assignment.start_time);
        let eTime = format24to12(assignment.end_time);
        if (!sTime && times.start !== null) sTime = formatMinutesTo12(times.start);
        if (!eTime && times.end !== null) eTime = formatMinutesTo12(times.end);
        const timeLabel = sTime ? `(${sTime}${eTime ? ` - ${eTime}` : ''})` : '';

        const isLastSlot = slotIdx + (colSpan - 1) >= daySlots.length - 1;
        const dayBorder = isLastSlot ? 'border-r-2 border-slate-400' : 'border-r border-slate-200';
        const bottomBorder = isLastLane ? dividerBorderClass : 'border-b border-slate-200 border-dashed';

        const colSpanWidth = getColSpanWidth(day, daySlots, slotIdx, colSpan);

        const beltColor = getBeltAccentColor(assignment);

        // Partnership detection & school name resolution
        const isPartnership = 
          theme.key === 'partner' || 
          (assignment.program_key || '').toLowerCase().includes('partner') || 
          (assignment.program_type || '').toLowerCase().includes('partner') ||
          Boolean(assignment.partner_school_id || assignment.partnership_id || assignment.partnershipId);

        const rawSchool = 
          assignment.school_name || 
          assignment.schoolName || 
          assignment.partner_school_name || 
          assignment.partner_school?.school_name || 
          assignment.partnershipName || 
          assignment.partnership_name || 
          assignment.partner_name || 
          (isPartnership && assignment.details && !assignment.details.includes('Belt') ? assignment.details : null);

        const schoolName = (rawSchool && rawSchool !== 'School Partner' && rawSchool !== 'Unknown Partnership')
          ? rawSchool
          : (isPartnership && rawSchool ? rawSchool : null);

        cells.push(
          <td
            key={slotKey}
            colSpan={colSpan}
            onClick={() => {
              if (isPublishedView) {
                ensureDraftMode({
                  type: 'edit_class',
                  classId: assignment.class_id || assignment.id,
                  dateString: day.dateString,
                  instructorId: inst.id,
                  isUnavailableCard: Boolean(isUnavailableCard && !reassignment)
                });
                return;
              }
              if (isUnavailableCard && !reassignment) {
                setReassignModalData({
                  assignment,
                  day,
                  daySlots,
                  originalInstructor: inst
                });
              } else {
                setSelectedAssignDay(day.dayName);
                setSelectedAssignDate(day.dateString);
                const progKey = (assignment.program_key || assignment.program_type || '').toLowerCase();
                const titleStr = (assignment.name || assignment.title || '').toLowerCase();
                const resolvedCat = (progKey.includes('camp') || titleStr.includes('camp'))
                  ? 'camp'
                  : (progKey.includes('partner') || titleStr.includes('partner') || isPartnership)
                  ? 'partner'
                  : 'belt';
                setSelectedAssignCategory(resolvedCat);
                setHighlightedClassId(String(assignment.class_id || assignment.id));
                setSelectedInstructorForAssign(inst);
              }
            }}
            style={{ width: `${colSpanWidth}px`, minWidth: `${colSpanWidth}px`, maxWidth: `${colSpanWidth}px` }}
            className={`${cellPadding} ${dayBorder} ${bottomBorder} align-middle cursor-pointer overflow-hidden`}
          >
            <div
              title={`${assignment.name || assignment.title} ${timeLabel}${schoolName ? ` • School: ${schoolName}` : ''}${isSubstituteCard ? ` • Sub for ${reassignment.originalInstructorName}` : ''}${isUnavailableCard ? ' • Instructor Unavailable' : ''}`}
              style={!isUnavailableCard && !isSubstituteCard && theme.customStyle ? theme.customStyle : undefined}
              className={`h-full w-full px-2.5 ${cardMinHeight} py-1 rounded-xl border transition-all cursor-pointer shadow-2xs hover:shadow-xs flex flex-col items-center justify-center min-w-0 overflow-hidden relative group/classcard ${
                isSubstituteCard
                  ? 'bg-[#FED7AA]/95 hover:bg-[#FED7AA] text-orange-950 border-[#FDBA74] ring-1 ring-orange-400/50 shadow-xs'
                  : isUnavailableCard
                  ? 'bg-slate-100 hover:bg-slate-200/90 text-slate-700 border-slate-300 ring-1 ring-slate-400/30 shadow-2xs'
                  : `${theme.cardBg}`
              }`}
            >
              {/* Top Line: Belt Indicator Dot + Full Class Title */}
              <div className="flex items-center justify-center gap-1.5 min-w-0 max-w-full text-center px-0.5 overflow-hidden">
                {beltColor && (
                  <span 
                    className="w-2 h-2 rounded-full shrink-0 shadow-2xs ring-1 ring-black/15" 
                    style={{ backgroundColor: beltColor }}
                    title={`Belt: ${assignment.name || assignment.title}`}
                  />
                )}
                <span 
                  className={`font-extrabold text-[11px] leading-tight whitespace-nowrap truncate shrink min-w-0 ${
                    isUnavailableCard ? 'text-slate-500 line-through decoration-slate-400' : 'text-slate-900'
                  }`}
                  title={`${assignment.name || assignment.title} ${timeLabel}${schoolName ? ` • ${schoolName}` : ''}`}
                >
                  {assignment.name || assignment.title}
                </span>

                {/* Substituted in (Orange Card Badge) */}
                {isSubstituteCard && (
                  <span className="px-1.5 py-0.2 text-[8.5px] font-black uppercase tracking-wider bg-orange-600 text-white rounded shrink-0 shadow-2xs">
                    Sub for {reassignment.originalInstructorName}
                  </span>
                )}

                {/* Makeup Badge */}
                {!isSubstituteCard && theme.key === 'makeup' && !((assignment.name || assignment.title || '').toLowerCase().includes('make')) && (
                  <span className="px-1 py-0.2 text-[8.5px] font-black uppercase tracking-wider bg-orange-600/15 text-orange-950 rounded shrink-0">
                    Makeup
                  </span>
                )}

                {/* Overlap Conflict: Just show alert icon with detailed explanatory tooltip */}
                {hasConflict && (
                  <span
                    className="text-rose-600 shrink-0 flex items-center ml-1 cursor-help"
                    title={conflictDetails?.message || `Schedule Conflict: Overlaps with another class assigned to ${inst.name || 'instructor'} at the same time.`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-500 fill-rose-100/80 stroke-[2.2]" />
                  </span>
                )}
              </div>

              {/* Sub-row for Unavailable Status / Reassign Button or Time + School */}
              {isUnavailableCard ? (
                <div className="mt-0.5 flex items-center justify-center gap-1.5 max-w-full overflow-hidden px-0.5 flex-wrap">
                  {isReassignedFromThisInst ? (
                    <div className="inline-flex items-center gap-1 text-[9.5px] font-bold text-slate-500">
                      <span className="px-1.5 py-0.2 bg-slate-200/90 text-slate-700 rounded text-[9px] font-extrabold">
                        Off
                      </span>
                      <span className="text-amber-800 font-extrabold truncate">
                        Covered by {reassignment.substituteInstructorName}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveReassignment(cid, day.dateString);
                        }}
                        title="Undo substitution and return class"
                        className="text-[9px] font-extrabold text-rose-600 hover:text-rose-800 hover:underline cursor-pointer"
                      >
                        Undo
                      </button>
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-1">
                      <span className="px-1.5 py-0.2 bg-slate-200/90 text-slate-700 rounded text-[9px] font-extrabold shrink-0">
                        Off
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isPublishedView) {
                            ensureDraftMode({
                              type: 'edit_class',
                              classId: assignment.class_id || assignment.id,
                              dateString: day.dateString,
                              instructorId: inst.id,
                              isUnavailableCard: true
                            });
                            return;
                          }
                          setReassignModalData({
                            assignment,
                            day,
                            daySlots,
                            originalInstructor: inst
                          });
                        }}
                        title={`Click to reassign ${assignment.name} to an available instructor`}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[9px] tracking-tight shadow-xs transition-all shrink-0 cursor-pointer animate-pulse"
                      >
                        <Plus className="w-2.5 h-2.5 stroke-[3]" />
                        <span>+ Reassign Sub</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                /* Bottom Line: Clean Pill Time Badge + School Name Badge */
                <div className="mt-0.5 inline-flex items-center justify-center gap-1.5 max-w-full overflow-hidden px-0.5">
                  {(sTime || eTime) && (
                    <div className="inline-flex items-center justify-center px-1.5 py-0.2 bg-black/5 hover:bg-black/10 rounded-md text-[9.5px] font-bold text-slate-700/90 whitespace-nowrap tracking-tight leading-tight shadow-2xs transition-colors shrink-0">
                      {sTime}{eTime ? ` - ${eTime}` : ''}
                    </div>
                  )}
                  {schoolName && (
                    <div 
                      className="inline-flex items-center gap-1 px-1.5 py-0.2 bg-teal-800/10 hover:bg-teal-800/15 text-teal-950 border border-teal-700/20 rounded-md text-[9.5px] font-extrabold tracking-tight leading-tight shadow-2xs transition-colors truncate max-w-[190px]"
                      title={`School: ${schoolName}`}
                    >
                      <Building2 className="w-2.5 h-2.5 shrink-0 text-teal-800 opacity-90" />
                      <span className="truncate">{schoolName}</span>
                    </div>
                  )}

                  {/* Quick manual reassign trigger on normal card */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isPublishedView) {
                        ensureDraftMode({
                          type: 'edit_class',
                          classId: assignment.class_id || assignment.id,
                          dateString: day.dateString,
                          instructorId: inst.id,
                          isUnavailableCard: false
                        });
                        return;
                      }
                      setReassignModalData({
                        assignment,
                        day,
                        daySlots,
                        originalInstructor: inst
                      });
                    }}
                    title={`Substitute / Reassign Teacher: Assign a substitute instructor for "${assignment.name}"`}
                    className="opacity-0 group-hover/classcard:opacity-100 hover:opacity-100 inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-md bg-white/95 hover:bg-amber-600 hover:text-white text-slate-700 border border-slate-300/80 shadow-2xs text-[9px] font-extrabold tracking-tight transition-all cursor-pointer shrink-0"
                  >
                    <ArrowLeftRight className="w-2.5 h-2.5" />
                    <span>Sub</span>
                  </button>
                </div>
              )}
            </div>
          </td>
        );
      } else {
        // Empty / Marked status cell
        const colWidth = getColumnWidth(day, slot);
        const availKey = `${inst.id}_${day.dateString}_${slot.id}`;
        const availVal = instructorAvailability[availKey];
        const isMarked = Boolean(availVal);
        
        // What status is stamped on this cell? (if boolean true, default to 'available')
        const markedStatusKey = typeof availVal === 'string' ? availVal : (availVal ? 'available' : null);
        const markedConfig = markedStatusKey ? getStatusConfig(markedStatusKey, colorThemes, customCategories) : null;

        // Shift connection detection (Option 1: Unified Continuous Shift Track)
        const prevSlot = slotIdx > 0 ? daySlots[slotIdx - 1] : null;
        const nextSlot = slotIdx < daySlots.length - 1 ? daySlots[slotIdx + 1] : null;

        const prevAvailVal = prevSlot ? instructorAvailability[`${inst.id}_${day.dateString}_${prevSlot.id}`] : null;
        const nextAvailVal = nextSlot ? instructorAvailability[`${inst.id}_${day.dateString}_${nextSlot.id}`] : null;

        const prevStatusKey = typeof prevAvailVal === 'string' ? prevAvailVal : (prevAvailVal ? 'available' : null);
        const nextStatusKey = typeof nextAvailVal === 'string' ? nextAvailVal : (nextAvailVal ? 'available' : null);

        const isConnectedLeft = isMarked && Boolean(prevStatusKey && prevStatusKey === markedStatusKey);
        const isConnectedRight = isMarked && Boolean(nextStatusKey && nextStatusKey === markedStatusKey);
        const isShiftStart = isMarked && !isConnectedLeft;
        const isShiftEnd = isMarked && !isConnectedRight;
        const isStandalone = isMarked && !isConnectedLeft && !isConnectedRight;

        // Calculate shift run length in slots
        let shiftLength = 1;
        if (isShiftStart && isConnectedRight) {
          for (let s = slotIdx + 1; s < daySlots.length; s++) {
            const sVal = instructorAvailability[`${inst.id}_${day.dateString}_${daySlots[s].id}`];
            const sKey = typeof sVal === 'string' ? sVal : (sVal ? 'available' : null);
            if (sKey === markedStatusKey) {
              shiftLength++;
            } else {
              break;
            }
          }
        }

        const roundedClass = isStandalone
          ? 'rounded-xl'
          : isShiftStart
          ? 'rounded-l-xl rounded-r-none'
          : isShiftEnd
          ? 'rounded-r-xl rounded-l-none'
          : 'rounded-none';

        const borderClass = isStandalone
          ? 'border'
          : isShiftStart
          ? 'border-y border-l border-r-0'
          : isShiftEnd
          ? 'border-y border-r border-l-0'
          : 'border-y border-x-0';

        const effectiveCellPadding = isMarked
          ? `${cellPadding} ${isConnectedLeft ? '!pl-0' : ''} ${isConnectedRight ? '!pr-0' : ''}`
          : cellPadding;

        // Currently active pinned status for stamping & hover preview
        const activePinnedStatus = effectiveActiveStatus;
        const activePinnedConfig = getStatusConfig(activePinnedStatus, colorThemes, customCategories);

        const isLastSlot = slotIdx === daySlots.length - 1;
        const dayBorder = isLastSlot ? 'border-r-2 border-slate-400' : 'border-r border-slate-200';
        const effectiveSlotBorder = (isConnectedRight && !isLastSlot)
          ? 'border-r border-dashed border-slate-200/50'
          : dayBorder;
        const bottomBorder = isLastLane ? dividerBorderClass : 'border-b border-slate-200 border-dashed';

        cells.push(
          <td
            key={slotKey}
            colSpan={1}
            style={{ width: `${colWidth}px`, minWidth: `${colWidth}px`, maxWidth: `${colWidth}px` }}
            className={`${effectiveCellPadding} ${effectiveSlotBorder} ${bottomBorder} align-middle relative group/cell transition-colors overflow-hidden`}
          >
            <div
              onClick={(e) => {
                e.stopPropagation();
                if (isPublishedView) {
                  ensureDraftMode({
                    type: 'toggle_cell',
                    instId: inst.id,
                    dateString: day.dateString,
                    slotId: slot.id
                  });
                  return;
                }
                handleToggleAvailability(inst.id, day.dateString, slot.id);
              }}
              className={`h-full ${cardMinHeight} ${roundedClass} ${borderClass} transition-all flex items-center justify-center cursor-pointer hover:border-slate-300/80 ${
                isMarked && markedConfig
                  ? 'shadow-2xs'
                  : 'border-transparent'
              }`}
              style={{
                backgroundColor: isMarked && markedConfig ? `${markedConfig.dotHex}14` : undefined,
                borderColor: isMarked && markedConfig ? `${markedConfig.dotHex}40` : undefined
              }}
              title={
                isMarked && markedConfig 
                  ? `${markedConfig.label} (${markedConfig.letter}) — Click to remove (${inst.name || 'Instructor'} • ${day.shortName || day.dayName} ${slot.label})`
                  : `Click to set as ${activePinnedConfig.label} (${activePinnedConfig.letter}) (${inst.name || 'Instructor'} • ${day.shortName || day.dayName} ${slot.label})`
              }
            >
              {isMarked && markedConfig ? (
                isShiftStart || isStandalone ? (
                  /* Start of continuous shift OR Standalone slot: Show sleek unified badge */
                  <div 
                    className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/95 shadow-2xs border text-slate-800 font-extrabold text-[10px] select-none group-hover/cell:scale-105 transition-all max-w-[95%]"
                    style={{ borderColor: `${markedConfig.dotHex}60` }}
                  >
                    <div 
                      className="w-4.5 h-4.5 rounded-full flex items-center justify-center font-black text-[10px] text-white shrink-0 shadow-2xs" 
                      style={{ backgroundColor: markedConfig.dotHex }} 
                    >
                      {markedConfig.letter}
                    </div>
                    {colWidth >= 125 && (
                      <span className="whitespace-nowrap font-black truncate text-[10.5px]" style={{ color: markedConfig.dotHex }}>
                        {markedConfig.label}
                      </span>
                    )}
                    {shiftLength > 1 && (
                      <span 
                        className="text-[8.5px] font-bold px-1 rounded shrink-0"
                        style={{ 
                          backgroundColor: `${markedConfig.dotHex}18`, 
                          color: markedConfig.dotHex 
                        }}
                      >
                        {shiftLength}h
                      </span>
                    )}
                  </div>
                ) : (
                  /* Continuous middle / end track: Clean connecting line with subtle node */
                  <div className="flex items-center justify-center w-full h-full relative select-none">
                    {/* Continuous track bar */}
                    <div 
                      className="w-full h-0.5 absolute left-0 right-0 top-1/2 -translate-y-1/2 opacity-35" 
                      style={{ backgroundColor: markedConfig.dotHex }}
                    />
                    {/* Subtle central node */}
                    <div 
                      className="w-1.5 h-1.5 rounded-full transition-transform group-hover/cell:scale-150 relative z-10 opacity-70"
                      style={{ backgroundColor: markedConfig.dotHex }}
                    />
                    {/* Interactive hover tooltip: shows time & click to remove */}
                    <div 
                      className="hidden group-hover/cell:flex items-center gap-1 px-2 py-0.5 rounded-full bg-white shadow-xs border text-[9px] font-black absolute z-20 animate-fadeIn"
                      style={{ borderColor: `${markedConfig.dotHex}80` }}
                    >
                      <span className="text-slate-600">{slot.label}</span>
                      <span className="text-slate-300">•</span>
                      <span className="text-rose-600 hover:underline">Remove</span>
                    </div>
                  </div>
                )
              ) : (
                /* When Empty: Show subtle dot, on hover reveal pinned status letter & color */
                <div className="flex items-center justify-center w-full h-full">
                  <div className="w-1.5 h-1.5 rounded-full bg-slate-200 group-hover/cell:hidden transition-all" />
                  <div 
                    className="hidden group-hover/cell:flex w-6 h-6 rounded-full font-black text-xs items-center justify-center shadow-2xs transition-all transform group-hover/cell:scale-105 active:scale-95 animate-fadeIn border"
                    style={{ 
                      backgroundColor: `${activePinnedConfig.dotHex}22`,
                      borderColor: activePinnedConfig.dotHex,
                      color: activePinnedConfig.dotHex 
                    }}
                  >
                    {activePinnedConfig.letter}
                  </div>
                </div>
              )}
            </div>
          </td>
        );
      }
    }

    return cells;
  }, [
    scheduleReassignments,
    isInstructorUnavailableForClass,
    colorThemes,
    effectiveActiveStatus,
    customCategories,
    instructorAvailability,
    dividerBorderClass,
    handleToggleAvailability,
    handleRemoveReassignment,
    getColumnWidth,
    getColSpanWidth,
    isPublishedView,
    ensureDraftMode
  ]);

  // Day Flow View: Renders each active day vertically or horizontally with ONLY its assigned staff in the left column
  const renderDayStreamView = () => {
    const isHorizontal = scheduleLayoutMode === 'horizontal_stream';
    return (
      <div className={isHorizontal ? "flex items-start gap-4 p-4 min-w-max h-full" : "flex flex-col gap-6 p-4 w-full"}>
        {customDays.map(day => {
          const daySlots = getSlotsForDay(day);
          const dayInstructors = getDayAssignedInstructors(day);
          const dayTotalWidth = instructorColWidth + (daySlots.length === 0 ? 120 : daySlots.reduce((sum, s) => sum + getColumnWidth(day, s), 0));

          const minCardWidth = Math.max(520, dayTotalWidth + 4);

          return (
            <div
              key={`day_stream_${day.dateString}`}
              id={`day_stream_card_${day.dateString}`}
              style={isHorizontal ? { width: `${minCardWidth}px`, minWidth: `${minCardWidth}px` } : undefined}
              className={isHorizontal
                ? "flex flex-col bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md transition-all overflow-hidden shrink-0"
                : "flex flex-col bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md transition-all overflow-hidden w-full"}
            >
              {/* Day Header Bar (Modern SaaS Calendar Style) */}
              <div className="bg-gradient-to-r from-slate-50 via-white to-slate-50/80 px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-3 sticky top-0 z-30 backdrop-blur-sm">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex items-center gap-2.5 shrink-0">
                    {/* Modern Calendar Date Chip */}
                    <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 flex flex-col items-center justify-center text-blue-700 shadow-2xs shrink-0">
                      <span className="text-[9px] font-black uppercase tracking-wider leading-none text-blue-600">{day.shortName}</span>
                      <span className="text-xs font-black leading-none mt-0.5">{day.dayNumber}</span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-extrabold text-sm text-slate-900 tracking-tight whitespace-nowrap">
                          {day.dayName}
                        </span>
                        <span className="text-xs font-semibold text-slate-400 whitespace-nowrap">
                          {day.formattedLabel}
                        </span>
                      </div>
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-extrabold tracking-wide flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                    dayInstructors.length > 0
                      ? 'bg-blue-50 text-blue-700 border border-blue-200/60'
                      : 'bg-slate-100 text-slate-500 border border-slate-200/80'
                  }`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${dayInstructors.length > 0 ? 'bg-blue-600' : 'bg-slate-400'}`} />
                    <span>{dayInstructors.length} Assigned</span>
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                  <button
                    type="button"
                    onClick={() => {
                      if (isPublishedView) {
                        ensureDraftMode({ type: 'add_staff', dateString: day.dateString });
                        return;
                      }
                      setTargetDayForAddStaff({ day, slot: null });
                    }}
                    title={`Add instructor to ${day.dayName}`}
                    className="h-7.5 px-2.5 bg-white hover:bg-slate-50 text-slate-700 hover:text-blue-600 border border-slate-200 font-bold text-xs rounded-lg shadow-2xs transition-all flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <UserPlus className="w-3.5 h-3.5 text-blue-600" />
                    <span>Add Staff</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (isPublishedView) {
                        ensureDraftMode({ type: 'add_slot', dateString: day.dateString });
                        return;
                      }
                      setSlotTargetDay(day);
                      setIsAddSlotModalOpen(true);
                    }}
                    title={`Add new time slot column for ${day.shortName}`}
                    className="h-7.5 px-2.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200/80 font-bold text-xs rounded-lg shadow-2xs transition-all flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>Add Slot</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (isPublishedView) {
                        ensureDraftMode({ type: 'open_add_date' });
                        return;
                      }
                      setIsAddDateModalOpen(true);
                    }}
                    title="Add or restore date / day column"
                    className="h-7.5 px-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/80 font-bold text-xs rounded-lg shadow-2xs transition-all flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Add Date</span>
                  </button>
                  {customDays.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        if (isPublishedView) {
                          ensureDraftMode();
                          return;
                        }
                        handleDeleteDay(day.dateString);
                      }}
                      title={`Delete / Hide ${day.shortName} (${day.formattedLabel})`}
                      className="h-7.5 w-7.5 flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 transition-colors cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Day Table Container with horizontal scroll for wide time slots */}
              <div className="overflow-x-auto custom-scrollbar w-full">
                <table className="w-full border-separate border-spacing-0 text-left table-fixed min-w-max">
                <colgroup>
                  <col style={{ width: `${instructorColWidth}px` }} />
                  {daySlots.length === 0 ? (
                    <col style={{ width: '120px' }} />
                  ) : (
                    daySlots.map(slot => (
                      <col key={`col_${day.dateString}_${slot.id}`} style={{ width: `${getColumnWidth(day, slot)}px` }} />
                    ))
                  )}
                </colgroup>
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 sticky top-0 z-20">
                    {/* Sticky Instructor Header for this day */}
                    <th
                      style={{ width: `${instructorColWidth}px`, minWidth: `${instructorColWidth}px`, maxWidth: `${instructorColWidth}px` }}
                      className="sticky left-0 z-20 bg-slate-50 px-2.5 py-2 border-r-2 border-slate-300 border-b border-slate-200 shadow-[3px_0_6px_-2px_rgba(0,0,0,0.12)] text-[10px] font-black text-slate-700 uppercase tracking-wider"
                    >
                      <div className="flex items-center justify-between">
                        <span>Staff ({dayInstructors.length})</span>
                        <button
                          type="button"
                          onClick={() => {
                            if (isPublishedView) {
                              ensureDraftMode({ type: 'add_staff', dateString: day.dateString });
                              return;
                            }
                            setTargetDayForAddStaff({ day, slot: null });
                          }}
                          title={`Add instructor to ${day.dayName}`}
                          className="text-[9.5px] font-extrabold text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-0.5 cursor-pointer"
                        >
                          <Plus className="w-2.5 h-2.5 stroke-[3]" />
                          <span>Add</span>
                        </button>
                      </div>
                    </th>

                    {/* Time slot headers for this day */}
                    {daySlots.length === 0 ? (
                      <th className="px-2 py-1.5 text-center text-[10px] font-semibold text-slate-400 italic border-b border-slate-200">
                        No active slots
                      </th>
                    ) : (
                      daySlots.map((slot, slotIdx) => {
                        const colWidth = getColumnWidth(day, slot);
                        const isColCustomized = Boolean(colCustomWidths[`${day.dateString}_${slot.id}`] || colCustomWidths[slot.id]);
                        const isLastSlot = slotIdx === daySlots.length - 1;
                        const slotBorder = isLastSlot ? 'border-r-2 border-slate-400' : 'border-r border-slate-200';

                        return (
                          <th
                            key={`day_hdr_${day.dateString}_${slot.id}`}
                            style={{ width: `${colWidth}px`, minWidth: `${colWidth}px`, maxWidth: `${colWidth}px` }}
                            className={`bg-slate-50 py-1.5 px-1.5 text-center text-[10px] font-extrabold uppercase tracking-wider ${slotBorder} border-b border-slate-200 text-slate-700 relative group/slot hover:bg-slate-100/70 transition-colors select-none`}
                          >
                            <div className="flex items-center justify-center relative w-full px-2">
                              <span className="whitespace-nowrap truncate">{format24to12(slot.label)}</span>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteSlotForDay(day, slot.id);
                                }}
                                title={`Delete "${slot.label}" column from ${day.shortName}`}
                                className="absolute right-1 top-1/2 -translate-y-1/2 opacity-0 group-hover/slot:opacity-100 p-0.5 hover:bg-rose-100 hover:text-rose-600 rounded text-slate-400 transition-all cursor-pointer"
                              >
                                <X className="w-2.5 h-2.5" />
                              </button>
                            </div>

                            {/* Drag-to-Resize Handle */}
                            <div
                              onMouseDown={(e) => handleStartSingleColResize(e, day, slot)}
                              onDoubleClick={(e) => handleResetSingleColWidth(e, day, slot)}
                              title={`Drag to resize ${day.shortName} "${slot.label}" (${colWidth}px)`}
                              className={`absolute right-0 top-0 bottom-0 w-2 hover:w-2.5 cursor-col-resize transition-all z-20 ${
                                isColCustomized 
                                  ? 'bg-blue-400/40 hover:bg-blue-600 active:bg-blue-700 opacity-70 group-hover/slot:opacity-100' 
                                  : 'hover:bg-blue-500 active:bg-blue-700 opacity-0 group-hover/slot:opacity-100'
                              }`}
                            />
                          </th>
                        );
                      })
                    )}
                  </tr>
                </thead>
                <tbody className="text-xs">
                  {dayInstructors.length === 0 ? (
                    <tr>
                      <td
                        colSpan={1 + Math.max(1, daySlots.length)}
                        className="py-12 px-6 text-center bg-slate-50/20 border-b border-slate-200"
                      >
                        <div className="flex flex-col items-center justify-center max-w-sm mx-auto">
                          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100/90 flex items-center justify-center text-blue-600 mb-3 shadow-2xs">
                            <Users className="w-5 h-5 text-blue-600" />
                          </div>
                          <p className="font-extrabold text-sm text-slate-900 tracking-tight">
                            No staff assigned for {day.dayName}
                          </p>
                          <p className="text-xs text-slate-500 mt-1 max-w-xs leading-relaxed">
                            Only instructors scheduled for {day.shortName} appear here. Add instructors to manage availability and assign classes.
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              if (isPublishedView) {
                                ensureDraftMode({ type: 'add_staff', dateString: day.dateString });
                                return;
                              }
                              setTargetDayForAddStaff({ day, slot: null });
                            }}
                            className="mt-4 px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 active:scale-95 text-white font-bold text-xs rounded-xl shadow-sm hover:shadow transition-all flex items-center gap-1.5 cursor-pointer"
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>Assign Staff to {day.shortName}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    <>
                      {dayInstructors.map(inst => {
                        const lanes = getInstructorDayLanes(inst, day, daySlots);
                        const instMaxLanes = Math.max(1, lanes.length);
                        const isMultiLane = instMaxLanes > 1;
                        const cardMinHeight = isMultiLane ? 'min-h-[32px]' : 'min-h-[48px]';
                        const cellPadding = isMultiLane ? 'p-0.5' : 'p-1';
                        const allDayItems = lanes.flat().map(p => p.item);

                        return (
                          <Fragment key={`day_${day.dateString}_inst_${inst.id}`}>
                            {Array.from({ length: instMaxLanes }).map((_, laneIdx) => {
                              const isFirstLane = laneIdx === 0;
                              const isLastLane = laneIdx === instMaxLanes - 1;
                              const currentLaneItems = laneIdx < lanes.length ? lanes[laneIdx] : [];

                              return (
                                <tr
                                  key={`day_${day.dateString}_${inst.id}_lane_${laneIdx}`}
                                  className={`hover:bg-slate-50/50 transition-colors group ${
                                    isLastLane ? dividerBorderClass : 'border-b border-slate-200 border-dashed'
                                  }`}
                                >
                                  {isFirstLane && (
                                    <td
                                      rowSpan={instMaxLanes}
                                      style={{ width: `${instructorColWidth}px`, minWidth: `${instructorColWidth}px`, maxWidth: `${instructorColWidth}px` }}
                                      onDragOver={(e) => handleDragOver(e, inst.id)}
                                      onDrop={(e) => handleDropOnDay(e, inst.id, day)}
                                      className={`sticky left-0 z-20 bg-white group-hover:bg-slate-50 px-2 ${isMultiLane ? 'py-1' : 'py-2'} border-r-2 border-slate-300 ${dividerBorderClass} shadow-[3px_0_6px_-2px_rgba(0,0,0,0.12)] align-middle transition-all ${
                                        dragOverInstructorId === String(inst.id) ? 'border-t-2 border-t-blue-500 bg-blue-50/50' : ''
                                      } ${draggedInstructorId === String(inst.id) ? 'opacity-40' : ''}`}
                                    >
                                      <div className="flex items-center justify-between gap-1">
                                        {/* Drag Handle to reorder instructor in this day */}
                                        <div
                                          draggable
                                          onDragStart={(e) => handleDragStart(e, inst.id)}
                                          onDragEnd={handleDragEnd}
                                          title={`Drag and drop to reorder ${inst.name} on ${day.shortName}`}
                                          className="cursor-grab active:cursor-grabbing p-0.5 -ml-1 text-slate-300 hover:text-slate-600 hover:bg-slate-100 rounded transition-colors shrink-0 group-hover:text-slate-400"
                                        >
                                          <GripVertical className="w-3.5 h-3.5" />
                                        </div>

                                        <div
                                          className="flex items-center gap-1 min-w-0 cursor-pointer flex-1"
                                          onClick={() => onSelectTeacher && onSelectTeacher(inst.raw || inst)}
                                        >
                                          <div className="min-w-0 flex-1">
                                            <span className="font-bold text-xs text-slate-900 truncate block hover:text-blue-600 transition-colors">
                                              {inst.name}
                                            </span>
                                            <div className="flex items-center gap-1 mt-0.5 flex-wrap">
                                              {inst.tags.map((t, idx) => (
                                                <span
                                                  key={idx}
                                                  className={`text-[8.5px] font-extrabold px-1 py-0.2 rounded ${t.color}`}
                                                >
                                                  {t.label}
                                                </span>
                                              ))}
                                            </div>
                                          </div>
                                        </div>

                                        <div className="flex items-center gap-1 shrink-0">
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              if (isPublishedView) {
                                                ensureDraftMode({
                                                  type: 'assign_to_inst',
                                                  dateString: day.dateString,
                                                  instructorId: inst.id
                                                });
                                                return;
                                              }
                                              setSelectedAssignDay(day.dayName);
                                              setSelectedAssignDate(day.dateString);
                                              setSelectedInstructorForAssign(inst);
                                            }}
                                            title={`Assign class to ${inst.name} on ${day.shortName}`}
                                            className="w-6 h-6 flex items-center justify-center rounded-lg bg-blue-50 hover:bg-blue-600 text-blue-600 hover:text-white border border-blue-200/80 hover:border-blue-600 transition-all shadow-2xs cursor-pointer group/addbtn"
                                          >
                                            <Plus className="w-3.5 h-3.5 stroke-[2.5] group-hover/addbtn:scale-110 transition-transform" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleRemoveInstructorFromDay(inst, day);
                                            }}
                                            title={`Remove ${inst.name} from ${day.shortName}`}
                                            className="w-6 h-6 flex items-center justify-center rounded-lg bg-slate-50 hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-slate-200/80 hover:border-rose-200 transition-all shadow-2xs cursor-pointer opacity-0 group-hover:opacity-100"
                                          >
                                            <X className="w-3.5 h-3.5 stroke-[2.5]" />
                                          </button>
                                        </div>
                                      </div>
                                    </td>
                                  )}

                                  {renderDaySlotCellsForInstructor({
                                    inst,
                                    day,
                                    daySlots,
                                    currentLaneItems,
                                    laneIdx,
                                    instMaxLanes,
                                    isLastLane,
                                    cellPadding,
                                    cardMinHeight,
                                    allDayItems
                                  })}
                                </tr>
                              );
                            })}
                          </Fragment>
                        );
                      })}

                        {/* Open Slot Row (Image 2 Style) */}
                        <tr className="hover:bg-slate-50/50 transition-colors group">
                          <td
                            onClick={() => {
                              if (isPublishedView) {
                                ensureDraftMode({ type: 'add_staff', dateString: day.dateString });
                                return;
                              }
                              setTargetDayForAddStaff({ day, slot: null });
                            }}
                            style={{ width: `${instructorColWidth}px`, minWidth: `${instructorColWidth}px`, maxWidth: `${instructorColWidth}px` }}
                            title={`Click to add another instructor to ${day.dayName}`}
                            className={`sticky left-0 z-20 bg-white group-hover:bg-emerald-50/40 px-2.5 py-2 border-r-2 border-slate-300 ${dividerBorderClass} shadow-[3px_0_6px_-2px_rgba(0,0,0,0.12)] cursor-pointer transition-colors`}
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <div className="min-w-0 flex-1">
                                <span className="font-semibold text-xs text-slate-600 group-hover:text-emerald-800 block truncate transition-colors">
                                  Instructor {dayInstructors.length + 1}
                                </span>
                                <span className="text-[9px] font-semibold text-slate-400 group-hover:text-emerald-600 block truncate transition-colors">
                                  Open Slot
                                </span>
                              </div>
                              <div className="text-right shrink-0">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (isPublishedView) {
                                      ensureDraftMode({ type: 'add_staff', dateString: day.dateString });
                                      return;
                                    }
                                    setTargetDayForAddStaff({ day, slot: null });
                                  }}
                                  title={`Add instructor to ${day.shortName}`}
                                  className="w-5.5 h-5.5 rounded-lg bg-emerald-50 hover:bg-emerald-600 border border-emerald-300 hover:border-emerald-600 text-emerald-700 hover:text-white flex items-center justify-center transition-all shadow-2xs active:scale-90 cursor-pointer"
                                >
                                  <Plus className="w-3.5 h-3.5 stroke-[3]" />
                                </button>
                              </div>
                            </div>
                          </td>
                          {daySlots.map((slot, sIdx) => {
                            const colWidth = getColumnWidth(day, slot);
                            const isLastSlot = sIdx === daySlots.length - 1;
                            const dayBorder = isLastSlot ? 'border-r-2 border-slate-400' : 'border-r border-slate-200';
                            return (
                              <td
                                key={`day_add_slot_${slot.id}`}
                                style={{ width: `${colWidth}px`, minWidth: `${colWidth}px`, maxWidth: `${colWidth}px` }}
                                onClick={() => {
                                  if (isPublishedView) {
                                    ensureDraftMode({ type: 'add_staff', dateString: day.dateString, slot: { id: slot.id } });
                                    return;
                                  }
                                  setTargetDayForAddStaff({ day, slot });
                                }}
                                title={`Click to add instructor and mark available at ${format24to12(slot.label)} on ${day.shortName}`}
                                className={`p-1 ${dayBorder} ${dividerBorderClass} text-center align-middle cursor-pointer hover:bg-emerald-50/20 transition-colors`}
                              >
                                <span className="text-slate-200 group-hover:text-emerald-500 font-extrabold text-[12px]">+</span>
                              </td>
                            );
                          })}
                        </tr>
                      </>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}

        {/* Add Date Card (Horizontal Card in horizontal mode, Full Width Row in vertical mode) */}
        <div
          onClick={() => {
            if (isPublishedView) {
              ensureDraftMode({ type: 'open_add_date' });
              return;
            }
            setIsAddDateModalOpen(true);
          }}
          className={isHorizontal
            ? "flex flex-col items-center justify-center p-6 bg-slate-50/60 hover:bg-slate-50 border-2 border-dashed border-slate-300 hover:border-blue-400 rounded-2xl text-center transition-all shrink-0 w-52 min-h-[260px] self-stretch cursor-pointer group"
            : "flex items-center justify-center p-4 bg-slate-50/60 hover:bg-slate-50 border-2 border-dashed border-slate-300 hover:border-blue-400 rounded-2xl text-center transition-all w-full cursor-pointer group"}
        >
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2 text-slate-600 group-hover:text-blue-600 font-extrabold text-xs transition-colors py-1">
            <div className="w-7 h-7 rounded-lg bg-white border border-slate-300 group-hover:border-blue-400 flex items-center justify-center shadow-2xs text-blue-600 group-hover:scale-105 transition-transform">
              <Plus className="w-4 h-4 stroke-[3]" />
            </div>
            <span>+ Add Another Date</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden flex flex-col h-[calc(100vh-84px)] lg:h-[calc(100vh-76px)] min-h-[520px] relative">
      {/* Toast Notification Banner (Executive White Theme & Professional Progress Loader) */}
      {gridToast && (
        <div
          onMouseEnter={handleToastMouseEnter}
          onMouseLeave={handleToastMouseLeave}
          className="fixed bottom-6 right-6 z-[9999] max-w-[calc(100vw-2.5rem)] sm:max-w-md bg-white border border-slate-200/90 rounded-2xl shadow-[0_12px_36px_-6px_rgba(16,42,67,0.14),0_4px_14px_-2px_rgba(16,42,67,0.06)] overflow-hidden pointer-events-auto transition-all animate-slide-up group"
          role="status"
          aria-live="polite"
        >
          <div className="px-4 py-3 sm:px-4.5 sm:py-3.5 flex items-center justify-between gap-3.5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100/80 flex items-center justify-center shrink-0 text-blue-600 shadow-2xs">
                {toastIcon}
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-bold text-slate-900 tracking-tight leading-snug truncate">
                  {gridToast.message}
                </p>
                <p className="text-[11px] font-medium text-slate-500 mt-0.5">
                  {isToastPaused ? (
                    <span className="text-amber-600 font-semibold">Paused • Click Undo to restore</span>
                  ) : gridToast.onUndo ? (
                    <span>Saved to backend • Auto-closes in <strong className="text-slate-800 font-bold">{toastSeconds}s</strong></span>
                  ) : (
                    <span>Saved to backend</span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {gridToast.onUndo && (
                <button
                  type="button"
                  onClick={handleToastUndo}
                  className="px-3.5 py-1.5 bg-[#102A43] hover:bg-[#1E3A8A] active:scale-95 text-white font-bold text-xs rounded-xl shadow-2xs hover:shadow transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  <span>Undo</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleDismissToast}
                title="Dismiss"
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Animated Countdown Progress Loader Bar (0% -> 100% -> Auto Close) */}
          <div className="w-full h-1 bg-slate-100 border-t border-slate-100/80 overflow-hidden relative">
            <div
              key={gridToast.id}
              className="h-full bg-gradient-to-r from-blue-600 via-indigo-600 to-[#102A43] rounded-full"
              style={{
                animation: `toastProgressLoading ${gridToast.duration || 5500}ms linear forwards`,
                animationPlayState: isToastPaused ? 'paused' : 'running'
              }}
            />
          </div>
        </div>
      )}

      {/* Live Published Schedule Read-Only Notification Bar */}
      {isPublishedView && (
        <div className="bg-gradient-to-r from-emerald-50 via-teal-50/70 to-emerald-50 border-b border-emerald-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0 select-none shadow-2xs">
          <div className="flex items-center gap-2.5 text-emerald-950 font-bold">
            <div className="w-6 h-6 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
              <Globe className="w-3.5 h-3.5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[12px] font-extrabold tracking-tight">Live Published Schedule</span>
                <span className="px-1.5 py-0.5 rounded-md bg-emerald-200/80 text-emerald-900 text-[9.5px] font-black uppercase tracking-wider border border-emerald-300">
                  Read Only
                </span>
              </div>
              <p className="text-[11px] font-medium text-emerald-800/90 mt-0.5">
                This is the live schedule accessed by instructors. Clicking any class, slot, or edit button will automatically switch you to Draft mode.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (typeof onSwitchToDraft === 'function') onSwitchToDraft();
            }}
            className="px-3 py-1.5 rounded-xl bg-white hover:bg-emerald-100/60 text-emerald-800 border border-emerald-300 hover:border-emerald-400 font-extrabold text-xs shadow-2xs hover:shadow-xs transition-all cursor-pointer flex items-center gap-1.5 shrink-0"
          >
            <FileEdit className="w-3.5 h-3.5 text-blue-600" />
            <span>Switch to Draft to Edit</span>
          </button>
        </div>
      )}

      {/* Empty Slots Warning / Quick Restore Banner */}
      {customSlots.length === 0 && (
        <div className="mx-4 mt-3 mb-1 p-3 bg-amber-50 border border-amber-200/90 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900 shadow-2xs">
          <div className="flex items-center gap-2 font-medium">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>All time slot columns have been removed. The schedule grid has no active columns.</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (isPublishedView) {
                  ensureDraftMode();
                  return;
                }
                handleResetDefaultSlots();
              }}
              className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] rounded-lg shadow-2xs transition-colors flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Restore Default 4 Slots</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (isPublishedView) {
                  ensureDraftMode({ type: 'add_slot' });
                  return;
                }
                setIsAddSlotModalOpen(true);
              }}
              className="px-2.5 py-1 bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-[11px] rounded-lg shadow-2xs transition-colors flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>Add Slot</span>
            </button>
          </div>
        </div>
      )}

      {/* Top Controls & Navigation Bar - ONE CLEAN LINE */}
      <div className="px-4 py-1.5 bg-slate-50 border-b border-slate-200/90 flex items-center justify-between gap-3 shrink-0 select-none min-h-[42px]">
        {/* Left: Availability Stamp Tools Row (Tactile Premium Letter Badges for all Pinned Items) */}
        <div className="flex items-center min-w-0">
          <div className="flex items-center gap-1.5 p-1 bg-white border border-slate-200/90 rounded-xl shadow-xs select-none">
            {(pinnedStatuses && pinnedStatuses.length > 0 ? pinnedStatuses : ['available', 'busy', 'unavailable']).map(key => {
              const cfg = getStatusConfig(key, colorThemes, customCategories);
              const isCurrent = effectiveActiveStatus === key;

              // Color configs for vibrant active vs soft-tint inactive
              let activeClasses = '';
              let inactiveClasses = '';

              if (key === 'available') {
                activeClasses = 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-500/30 ring-2 ring-emerald-400/50';
                inactiveClasses = 'bg-emerald-50/70 text-emerald-700 hover:bg-emerald-100/90 border border-emerald-200/60';
              } else if (key === 'busy') {
                activeClasses = 'bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-sm shadow-orange-500/30 ring-2 ring-orange-400/50';
                inactiveClasses = 'bg-orange-50/70 text-orange-700 hover:bg-orange-100/90 border border-orange-200/60';
              } else if (key === 'unavailable') {
                activeClasses = 'bg-gradient-to-br from-slate-600 to-slate-700 text-white shadow-sm shadow-slate-600/30 ring-2 ring-slate-400/50';
                inactiveClasses = 'bg-slate-100/80 text-slate-600 hover:bg-slate-200/80 border border-slate-200/70';
              } else if (key === 'training') {
                activeClasses = 'bg-gradient-to-br from-lime-500 to-emerald-600 text-white shadow-sm shadow-lime-500/30 ring-2 ring-lime-400/50';
                inactiveClasses = 'bg-lime-50/80 text-lime-700 hover:bg-lime-100/90 border border-lime-200/70';
              } else if (key === 'conflict') {
                activeClasses = 'bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-sm shadow-rose-500/30 ring-2 ring-rose-400/50';
                inactiveClasses = 'bg-rose-50/80 text-rose-700 hover:bg-rose-100/90 border border-rose-200/70';
              } else if (key === 'camp') {
                activeClasses = 'bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-sm shadow-cyan-500/30 ring-2 ring-cyan-400/50';
                inactiveClasses = 'bg-cyan-50/80 text-cyan-700 hover:bg-cyan-100/90 border border-cyan-200/70';
              } else if (key === 'belt') {
                activeClasses = 'bg-gradient-to-br from-amber-500 to-yellow-600 text-white shadow-sm shadow-yellow-500/30 ring-2 ring-yellow-400/50';
                inactiveClasses = 'bg-yellow-50/80 text-yellow-700 hover:bg-yellow-100/90 border border-yellow-200/70';
              } else if (key === 'partner') {
                activeClasses = 'bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-sm shadow-teal-500/30 ring-2 ring-teal-400/50';
                inactiveClasses = 'bg-teal-50/80 text-teal-700 hover:bg-teal-100/90 border border-teal-200/70';
              } else if (key === 'makeup') {
                activeClasses = 'bg-gradient-to-br from-orange-500 to-rose-600 text-white shadow-sm shadow-orange-500/30 ring-2 ring-orange-400/50';
                inactiveClasses = 'bg-orange-50/80 text-orange-700 hover:bg-orange-100/90 border border-orange-200/70';
              }

              const dynamicActiveStyle = !activeClasses ? {
                backgroundColor: cfg.dotHex,
                borderColor: cfg.dotHex
              } : undefined;

              const dynamicInactiveStyle = !inactiveClasses ? {
                backgroundColor: `${cfg.dotHex}18`,
                color: cfg.dotHex,
                borderColor: `${cfg.dotHex}40`
              } : undefined;

              return (
                <div key={`pinned_tool_${key}`} className="relative group">
                  <button
                    type="button"
                    onClick={() => {
                      if (typeof onSelectActiveStamp === 'function') {
                        onSelectActiveStamp(key);
                      } else if (typeof onTogglePinStatus === 'function') {
                        onTogglePinStatus(key);
                      }
                    }}
                    title={`${cfg.label} (${cfg.letter}) • Click to select stamp tool`}
                    style={isCurrent ? dynamicActiveStyle : dynamicInactiveStyle}
                    className={`w-7 h-7 flex items-center justify-center rounded-lg font-black text-xs transition-all duration-200 cursor-pointer active:scale-95 ${
                      isCurrent
                        ? `${activeClasses || 'text-white shadow-sm ring-2'} scale-105 z-10`
                        : `${inactiveClasses || 'border hover:scale-102'}`
                    }`}
                  >
                    <span>{cfg.letter}</span>
                  </button>

                  {/* Instant Floating Hover Tooltip */}
                  <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 px-2.5 py-1 bg-slate-900 text-white text-[11px] font-bold rounded-lg shadow-xl whitespace-nowrap pointer-events-none opacity-0 group-hover:opacity-100 transition-all duration-150 z-50 flex items-center gap-1.5 drop-shadow-md">
                    <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: cfg.dotHex }} />
                    <span>{cfg.label}</span>
                    {isCurrent && <span className="text-[10px] text-emerald-400 font-semibold">(Active)</span>}
                    {/* Arrow Caret */}
                    <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-slate-900 rotate-45" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Add Date, Column Width, Divider Controls & Direction Switcher */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Quick Add Date Button in the primary toolbar */}
          <button
            type="button"
            onClick={() => {
              if (isPublishedView) {
                ensureDraftMode({ type: 'open_add_date' });
                return;
              }
              setIsAddDateModalOpen(true);
            }}
            title="Add or restore date / day column"
            className="h-8 px-2.5 bg-white hover:bg-indigo-50 text-indigo-700 hover:text-indigo-800 border border-slate-200/90 hover:border-indigo-300 font-extrabold text-[11px] rounded-lg shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Calendar className="w-3.5 h-3.5 text-indigo-600" />
            <span>Add Date</span>
          </button>

          {/* Column Width & Divider Controls (Unified Tool Capsule) */}
          <div className="h-8 flex items-center bg-white border border-slate-200/90 rounded-lg p-0.5 shadow-2xs text-xs">
            {/* Width Stepper */}
            <div className="flex items-center" title={`Base Column Width: ${baseSlotWidth}px`}>
              <button
                type="button"
                onClick={() => handleResizeBaseSlotWidth(-20)}
                disabled={baseSlotWidth <= 100}
                className="w-6 h-7 flex items-center justify-center rounded hover:bg-slate-100 text-slate-500 disabled:opacity-30 cursor-pointer transition-colors"
              >
                <Minus className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = baseSlotWidth < 150 ? 185 : baseSlotWidth < 220 ? 250 : 130;
                  handleSetBaseSlotWidth(next);
                }}
                title="Click to cycle base width: Sm -> Md -> Lg"
                className="px-2 h-7 flex items-center justify-center font-extrabold text-slate-700 hover:text-blue-600 cursor-pointer select-none text-[11px]"
              >
                {baseSlotWidth < 150 ? 'Sm' : baseSlotWidth > 220 ? 'Lg' : 'Md'}
              </button>
              <button
                type="button"
                onClick={() => handleResizeBaseSlotWidth(20)}
                disabled={baseSlotWidth >= 280}
                className="w-6 h-7 flex items-center justify-center rounded hover:bg-slate-100 text-slate-500 disabled:opacity-30 cursor-pointer transition-colors"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>

            <div className="w-px h-4 bg-slate-200 mx-1 shrink-0" />

            {/* Divider Brightness */}
            <button
              type="button"
              onClick={() => {
                const next = dividerIntensity === 'subtle' ? 'medium' : dividerIntensity === 'medium' ? 'bold' : 'subtle';
                handleSetDividerIntensity(next);
              }}
              title={`Grid Divider Intensity: ${dividerIntensity.toUpperCase()}. Click to cycle Soft -> Med -> Bold`}
              className="h-7 px-2 flex items-center gap-1.5 rounded hover:bg-slate-100 text-slate-600 hover:text-blue-700 font-bold text-[11px] transition-colors cursor-pointer"
            >
              <span className={`inline-block w-2.5 rounded-full ${
                dividerIntensity === 'bold' ? 'h-[2px] bg-slate-800' : dividerIntensity === 'medium' ? 'h-[1.5px] bg-slate-600' : 'h-[1px] bg-slate-400'
              }`} />
              <span>{dividerIntensity === 'subtle' ? 'Soft' : dividerIntensity === 'medium' ? 'Med' : 'Bold'}</span>
            </button>

            {/* Scroll Direction Icon-Only Switcher (Vertical ⇵ vs Horizontal ⇄) */}
            {scheduleLayoutMode !== 'matrix' && (
              <>
                <div className="w-px h-4 bg-slate-200 mx-1 shrink-0" />
                <div className="flex items-center p-0.5 bg-slate-100/80 rounded-md">
                  <button
                    type="button"
                    onClick={() => {
                      if (propSetLayoutMode) {
                        propSetLayoutMode('vertical_stream');
                      } else {
                        setInternalLayoutMode('vertical_stream');
                      }
                      try {
                        localStorage.setItem('schedule_day_order_scroll_direction', 'vertical_stream');
                        localStorage.setItem('schedule_layout_mode', 'vertical_stream');
                      } catch {
                        // ignore
                      }
                    }}
                    title="Vertical Scroll: Stack days vertically (scroll up & down)"
                    className={`w-6.5 h-6 flex items-center justify-center rounded transition-all cursor-pointer ${
                      scheduleLayoutMode === 'vertical_stream'
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'text-slate-500 hover:text-slate-900 hover:bg-white/60'
                    }`}
                  >
                    <ArrowDownUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (propSetLayoutMode) {
                        propSetLayoutMode('horizontal_stream');
                      } else {
                        setInternalLayoutMode('horizontal_stream');
                      }
                      try {
                        localStorage.setItem('schedule_day_order_scroll_direction', 'horizontal_stream');
                        localStorage.setItem('schedule_layout_mode', 'horizontal_stream');
                      } catch {
                        // ignore
                      }
                    }}
                    title="Horizontal Scroll: Place days side by side (scroll left & right)"
                    className={`w-6.5 h-6 flex items-center justify-center rounded transition-all cursor-pointer ${
                      scheduleLayoutMode === 'horizontal_stream'
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'text-slate-500 hover:text-slate-900 hover:bg-white/60'
                    }`}
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </>
            )}

            {isCustomized && (
              <>
                <div className="w-px h-4 bg-slate-200 mx-1 shrink-0" />
                <button
                  type="button"
                  onClick={handleResetDefaults}
                  title="Reset grid to default dates and time slots"
                  className="w-7 h-7 flex items-center justify-center rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Scrollable Container with sticky headers and sticky left instructor column */}
      <div 
        ref={tableContainerRef}
        onScroll={() => {
          if (hoveredSlot) {
            setHoveredSlot(null);
          }
        }}
        className="overflow-auto custom-scrollbar relative flex-1 min-h-0"
      >
        {scheduleLayoutMode === 'matrix' ? (
        <table className="w-max border-separate border-spacing-0 text-left min-h-full table-fixed">
          <colgroup>
            {/* Sticky Instructor Column */}
            <col style={{ width: `${instructorColWidth}px` }} />

            {/* Time Slot Columns per Day */}
            {customDays.map(day => {
              const daySlots = getSlotsForDay(day);
              if (daySlots.length === 0) {
                return (
                  <col key={`col_${day.dateString}_empty`} style={{ width: '96px' }} />
                );
              }
              return daySlots.map(slot => {
                const w = getColumnWidth(day, slot);
                return (
                  <col key={`col_${day.dateString}_${slot.id}`} style={{ width: `${w}px` }} />
                );
              });
            })}

            {/* + Add Date Column */}
            <col style={{ width: '100px' }} />
          </colgroup>
          {/* Header Row */}
          <thead>
            {/* Top Header Row: Instructors Column + Day Names + Add Date Column */}
            <tr className="bg-slate-50/90 border-b border-slate-200 sticky top-0 z-30 shadow-2xs">
              {/* Sticky Instructor Header with Column Actions & Width Resize Controls */}
              <th 
                style={{ width: `${instructorColWidth}px`, minWidth: `${instructorColWidth}px`, maxWidth: `${instructorColWidth}px` }}
                className="sticky left-0 top-0 z-50 bg-slate-50 px-2.5 py-2 border-r-2 border-slate-300 border-b border-slate-200 shadow-[3px_0_6px_-2px_rgba(0,0,0,0.12)] relative group/colhdr select-none"
              >
                <div className="flex flex-col gap-1.5 justify-center">
                  {/* Top Line: Title & Count Badge */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-[11px] font-black text-slate-800 uppercase tracking-wider">
                        Instructors
                      </span>
                      <span className="text-[9.5px] font-extrabold px-1.5 py-0.2 bg-slate-200/80 text-slate-700 rounded-md shrink-0">
                        {visibleInstructors.length}
                      </span>
                    </div>
                  </div>

                  {/* Bottom Line: Clean Action Buttons Side-by-Side (Zero Overlap) */}
                  <div className="flex items-center gap-1 w-full">
                    <button
                      type="button"
                      onClick={() => {
                        if (isPublishedView) {
                          ensureDraftMode({ type: 'add_slot' });
                          return;
                        }
                        setSlotTargetDay(null);
                        setIsAddSlotModalOpen(true);
                      }}
                      title="Add or manage default time slot columns across all days"
                      className="flex-1 flex items-center justify-center gap-1 py-1 px-1 bg-white hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 hover:border-blue-300 rounded-md text-[9.5px] font-bold shadow-2xs transition-all active:scale-95 cursor-pointer"
                    >
                      <Plus className="w-2.5 h-2.5 text-blue-600 stroke-[3]" />
                      <span>Slot</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (isPublishedView) {
                          ensureDraftMode({ type: 'open_add_date' });
                          return;
                        }
                        setIsAddDateModalOpen(true);
                      }}
                      title="Add or manage day / date columns"
                      className="flex-1 flex items-center justify-center gap-1 py-1 px-1 bg-white hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 hover:border-indigo-300 rounded-md text-[9.5px] font-bold shadow-2xs transition-all active:scale-95 cursor-pointer"
                    >
                      <Plus className="w-2.5 h-2.5 text-indigo-600 stroke-[3]" />
                      <span>Date</span>
                    </button>
                  </div>
                </div>

                {/* Drag-to-Resize Handle on the right edge */}
                <div
                  onMouseDown={handleStartColResize}
                  onDoubleClick={() => handleSetColWidth(185)}
                  title="Drag left/right to resize width (Double-click to reset to 185px)"
                  className="absolute right-0 top-0 bottom-0 w-1.5 hover:w-2 hover:bg-blue-400 active:bg-blue-600 cursor-col-resize transition-all z-50 group-hover/colhdr:opacity-100 opacity-60"
                />
              </th>

              {/* Day Columns */}
              {customDays.map(day => {
                const daySlots = getSlotsForDay(day);
                return (
                  <th
                    key={day.dateString}
                    id={`day_hdr_${day.dateString}`}
                    colSpan={daySlots.length > 0 ? daySlots.length : 1}
                    className="sticky top-0 z-30 px-2 py-2 text-center border-r-2 border-slate-400 border-b border-slate-200 relative group/day bg-slate-50 hover:bg-slate-100/60 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-1 px-1">
                      {/* Day & Date */}
                      <div className="min-w-0 flex-1 text-center">
                        <div className="text-xs font-black text-slate-800 flex items-center justify-center gap-1">
                          <span>{day.shortName}</span>
                        </div>
                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-tight">
                          {day.formattedLabel}
                        </div>
                      </div>

                      {/* Right: + Slot button for this date & Delete Day button */}
                      <div className="flex items-center gap-1 shrink-0 justify-end">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isPublishedView) {
                              ensureDraftMode({ type: 'add_slot', dateString: day.dateString });
                              return;
                            }
                            setSlotTargetDay(day);
                            setIsAddSlotModalOpen(true);
                          }}
                          title={`Add or customize time slot for ${day.shortName} (${day.formattedLabel}) only`}
                          className="flex items-center gap-0.5 py-0.5 px-1.5 bg-white hover:bg-blue-50 text-blue-700 hover:text-blue-800 border border-slate-200 hover:border-blue-300 rounded-md text-[9.5px] font-bold shadow-2xs transition-all active:scale-95 cursor-pointer"
                        >
                          <Plus className="w-2.5 h-2.5 text-blue-600 stroke-[3]" />
                          <span>Slot</span>
                        </button>

                        {customDays.length > 1 && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              if (isPublishedView) {
                                ensureDraftMode();
                                return;
                              }
                              handleDeleteDay(day.dateString);
                            }}
                            title={`Delete / Hide ${day.shortName} (${day.formattedLabel})`}
                            className="opacity-0 group-hover/day:opacity-100 p-0.5 hover:bg-rose-100 hover:text-rose-600 rounded text-slate-400 transition-all shadow-2xs bg-white/90 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </th>
                );
              })}

              {/* + Add Date Header Column */}
              <th
                rowSpan={2}
                className="sticky top-0 z-30 px-3 py-2 text-center bg-slate-50 border-l border-dashed border-slate-300 min-w-[100px] w-[100px] align-middle shadow-2xs border-b border-slate-200"
              >
                <button
                  onClick={() => {
                    if (isPublishedView) {
                      ensureDraftMode({ type: 'open_add_date' });
                      return;
                    }
                    setIsAddDateModalOpen(true);
                  }}
                  className="w-full py-2.5 px-2 bg-white hover:bg-indigo-50 hover:border-indigo-400 text-indigo-700 border border-dashed border-indigo-300 rounded-xl text-xs font-bold transition-all flex flex-col items-center justify-center gap-1 shadow-2xs hover:shadow-xs group/adddate cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-indigo-600 group-hover/adddate:scale-110 transition-transform" />
                  <span className="text-[10px] font-black tracking-tight">Add Date</span>
                </button>
              </th>
            </tr>

            {/* Subheader Row: Time Slots beneath each Day */}
            <tr className="bg-slate-50 border-b border-slate-200">
              {/* Sticky spacer for instructor column with quick role filter & reset link */}
              <th 
                style={{ width: `${instructorColWidth}px`, minWidth: `${instructorColWidth}px`, maxWidth: `${instructorColWidth}px` }}
                className="sticky left-0 top-[53px] z-50 bg-slate-50 border-r-2 border-slate-300 border-b border-slate-200 px-2.5 py-1.5 shadow-[3px_0_6px_-2px_rgba(0,0,0,0.12)]"
              >
                <div className="flex items-center justify-between text-xs text-slate-500 font-bold gap-1">
                  {/* Quick role filter dropdown */}
                  <div className="relative flex items-center gap-1.5" ref={roleDropdownRef}>
                    <button
                      type="button"
                      onClick={() => setIsRoleDropdownOpen(prev => !prev)}
                      className={`flex items-center gap-1.5 transition-all cursor-pointer font-extrabold px-2 py-1 rounded-lg text-xs border shadow-2xs ${
                        staffRoleFilter !== 'all'
                          ? 'bg-amber-50 text-amber-900 border-amber-300 ring-1 ring-amber-200'
                          : 'bg-white hover:bg-emerald-50 hover:border-emerald-300 text-slate-700 border-slate-200'
                      }`}
                      title="Filter schedule by Role or Manage Staff"
                    >
                      <Filter className={`w-3 h-3 ${staffRoleFilter !== 'all' ? 'text-amber-600' : 'text-emerald-600'}`} />
                      <span>
                        {staffRoleFilter === 'all' 
                          ? 'All Staff' 
                          : staffRoleFilter === 'teacher' 
                          ? 'Teachers' 
                          : staffRoleFilter === 'admin' 
                          ? 'Admins' 
                          : 'Directors'}
                      </span>
                      <span className="text-[9px] text-slate-400">▾</span>
                    </button>

                    {staffRoleFilter !== 'all' && (
                      <button
                        type="button"
                        onClick={() => handleSetRoleFilter('all')}
                        className="text-[8.5px] font-bold text-amber-700 bg-amber-100 hover:bg-amber-200 px-1 py-0.5 rounded cursor-pointer transition-colors"
                        title="Clear role filter and show all instructors"
                      >
                        Reset
                      </button>
                    )}

                    {isRoleDropdownOpen && (
                      <div className="absolute left-0 top-full mt-1 w-44 bg-white rounded-xl shadow-xl border border-slate-200 py-1 z-50 text-xs font-medium text-slate-700 animate-in fade-in zoom-in-95 duration-100">
                        <button
                          type="button"
                          onClick={() => {
                            handleSetRoleFilter('all');
                            setIsRoleDropdownOpen(false);
                          }}
                          className={`w-full text-left px-3 py-1.5 flex items-center justify-between hover:bg-slate-50 cursor-pointer ${staffRoleFilter === 'all' ? 'font-bold text-emerald-600 bg-emerald-50/50' : ''}`}
                        >
                          <span>All Staff</span>
                          {staffRoleFilter === 'all' && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            handleSetRoleFilter('director');
                            setIsRoleDropdownOpen(false);
                          }}
                          className={`w-full text-left px-3 py-1.5 flex items-center justify-between hover:bg-slate-50 cursor-pointer ${staffRoleFilter === 'director' || staffRoleFilter === 'group_admin' ? 'font-bold text-purple-600 bg-purple-50/50' : ''}`}
                        >
                          <span>Directors</span>
                          {(staffRoleFilter === 'director' || staffRoleFilter === 'group_admin') && <Check className="w-3.5 h-3.5 text-purple-600" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            handleSetRoleFilter('sub_director');
                            setIsRoleDropdownOpen(false);
                          }}
                          className={`w-full text-left px-3 py-1.5 flex items-center justify-between hover:bg-slate-50 cursor-pointer ${staffRoleFilter === 'sub_director' || staffRoleFilter === 'admin' ? 'font-bold text-blue-600 bg-blue-50/50' : ''}`}
                        >
                          <span>Sub Directors</span>
                          {(staffRoleFilter === 'sub_director' || staffRoleFilter === 'admin') && <Check className="w-3.5 h-3.5 text-blue-600" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            handleSetRoleFilter('teacher');
                            setIsRoleDropdownOpen(false);
                          }}
                          className={`w-full text-left px-3 py-1.5 flex items-center justify-between hover:bg-slate-50 cursor-pointer ${staffRoleFilter === 'teacher' ? 'font-bold text-emerald-600 bg-emerald-50/50' : ''}`}
                        >
                          <span>Teachers Only</span>
                          {staffRoleFilter === 'teacher' && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                        </button>
                        <div className="h-px bg-slate-100 my-1" />
                        <button
                          type="button"
                          onClick={() => {
                            setIsRoleDropdownOpen(false);
                            handleOpenStaffModal();
                          }}
                          className="w-full text-left px-3 py-1.5 flex items-center gap-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-50 cursor-pointer font-bold text-[11px]"
                        >
                          <span>Manage Staff Visibility...</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </th>

              {customDays.map(day => {
                const daySlots = getSlotsForDay(day);
                return daySlots.length === 0 ? (
                  <th
                    key={`empty_slot_hdr_${day.dateString}`}
                    className="sticky top-[53px] z-30 px-2 py-1.5 text-center text-[10px] font-semibold text-slate-400 italic border-r border-slate-200 border-b border-slate-200 min-w-[96px] w-[96px] max-w-[96px] bg-slate-50"
                  >
                    <div className="flex items-center justify-center gap-1">
                      <span>No active slots</span>
                      <button
                        type="button"
                        onClick={() => {
                          if (isPublishedView) {
                            ensureDraftMode({ type: 'add_slot', dateString: day.dateString });
                            return;
                          }
                          setSlotTargetDay(day);
                          setIsAddSlotModalOpen(true);
                        }}
                        className="text-blue-600 hover:text-blue-800 text-[10px] font-bold underline cursor-pointer ml-1"
                      >
                        + Add
                      </button>
                    </div>
                  </th>
                ) : (
                  daySlots.map((slot, slotIdx) => {
                    const colWidth = getColumnWidth(day, slot);
                    const isColCustomized = Boolean(colCustomWidths[`${day.dateString}_${slot.id}`] || colCustomWidths[slot.id]);

                    const isLastSlot = slotIdx === daySlots.length - 1;
                    const slotBorder = isLastSlot ? 'border-r-2 border-slate-400' : 'border-r border-slate-200';

                    return (
                      <th
                        key={`${day.dateString}-${slot.id}`}
                        style={{ width: `${colWidth}px`, minWidth: `${colWidth}px`, maxWidth: `${colWidth}px` }}
                        className={`sticky top-[53px] z-30 bg-slate-50 py-1.5 px-1.5 text-center text-[10px] font-extrabold uppercase tracking-wider ${slotBorder} border-b border-slate-200 text-slate-700 relative group/slot hover:bg-slate-100/70 transition-colors select-none`}
                      >
                        <div className="flex items-center justify-center relative w-full px-2">
                          <span className="whitespace-nowrap truncate">{format24to12(slot.label)}</span>
                          {/* Delete Option for this Time Slot Column on this specific date */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteSlotForDay(day, slot.id);
                            }}
                            title={`Delete / Remove "${slot.label}" column from ${day.shortName}`}
                            className="absolute right-1 top-1/2 -translate-y-1/2 opacity-0 group-hover/slot:opacity-100 p-0.5 hover:bg-rose-100 hover:text-rose-600 rounded text-slate-400 transition-all cursor-pointer"
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>
                        </div>

                        {/* Drag-to-Resize Handle on the right edge of THIS specific column */}
                        <div
                          onMouseDown={(e) => handleStartSingleColResize(e, day, slot)}
                          onDoubleClick={(e) => handleResetSingleColWidth(e, day, slot)}
                          title={`Drag left/right to resize ${day.shortName} "${slot.label}" (${colWidth}px${isColCustomized ? ' • Customized' : ''}) • Double-click to reset`}
                          className={`absolute right-0 top-0 bottom-0 w-2 hover:w-2.5 cursor-col-resize transition-all z-20 ${
                            isColCustomized 
                              ? 'bg-blue-400/40 hover:bg-blue-600 active:bg-blue-700 opacity-70 group-hover/slot:opacity-100' 
                              : 'hover:bg-blue-500 active:bg-blue-700 opacity-0 group-hover/slot:opacity-100'
                          }`}
                        />
                      </th>
                    );
                  })
                );
              })}
            </tr>
          </thead>

          {/* Table Body: Instructor Rows + Empty Sheet Rows */}
          <tbody className="text-xs">
            {/* Real Instructor Rows with Multi-Lane (Sub-Row) Support for Overlapping / Consecutive Classes */}
            {visibleInstructors.map(inst => {
              // Calculate lanes for each day of the week for this instructor
              const dayLanesMap = {};
              let instMaxLanes = 1;

              customDays.forEach(day => {
                const daySlots = getSlotsForDay(day);
                const lanes = getInstructorDayLanes(inst, day, daySlots);
                dayLanesMap[day.dateString] = lanes;
                if (lanes.length > instMaxLanes) {
                  instMaxLanes = lanes.length;
                }
              });

              const isMultiLane = instMaxLanes > 1;
              const cardMinHeight = isMultiLane ? 'min-h-[32px]' : 'min-h-[48px]';
              const cellPadding = isMultiLane ? 'p-0.5' : 'p-1';

              return (
                <Fragment key={inst.id}>
                  {Array.from({ length: instMaxLanes }).map((_, laneIdx) => {
                    const isFirstLane = laneIdx === 0;
                    const isLastLane = laneIdx === instMaxLanes - 1;

                    return (
                      <tr 
                        key={`${inst.id}-lane-${laneIdx}`} 
                        className={`hover:bg-slate-50/50 transition-colors group ${
                          isLastLane ? dividerBorderClass : 'border-b border-slate-200 border-dashed'
                        }`}
                      >
                        {/* Sticky Instructor Info Column - rendered on first lane with rowSpan covering all lanes */}
                        {isFirstLane && (
                          <td 
                            rowSpan={instMaxLanes}
                            style={{ width: `${instructorColWidth}px`, minWidth: `${instructorColWidth}px`, maxWidth: `${instructorColWidth}px` }}
                            onDragOver={(e) => handleDragOver(e, inst.id)}
                            onDrop={(e) => handleDrop(e, inst.id)}
                            className={`sticky left-0 z-20 bg-white group-hover:bg-slate-50 px-2 ${isMultiLane ? 'py-1' : 'py-2'} border-r-2 border-slate-300 ${dividerBorderClass} shadow-[3px_0_6px_-2px_rgba(0,0,0,0.12)] align-middle transition-all ${
                              dragOverInstructorId === String(inst.id) ? 'border-t-2 border-t-blue-500 bg-blue-50/50' : ''
                            } ${draggedInstructorId === String(inst.id) ? 'opacity-40' : ''}`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              {/* Drag Handle to reorder instructor first / last */}
                              <div
                                draggable
                                onDragStart={(e) => handleDragStart(e, inst.id)}
                                onDragEnd={handleDragEnd}
                                title="Drag and drop to reorder which instructor appears first/last"
                                className="cursor-grab active:cursor-grabbing p-0.5 -ml-1 text-slate-300 hover:text-slate-600 hover:bg-slate-100 rounded transition-colors shrink-0 group-hover:text-slate-400"
                              >
                                <GripVertical className="w-3.5 h-3.5" />
                              </div>

                              <div 
                                className="flex items-center gap-1 min-w-0 cursor-pointer flex-1"
                                onClick={() => onSelectTeacher && onSelectTeacher(inst.raw || inst)}
                              >
                                <div className="min-w-0 flex-1">
                                  <span className="font-bold text-xs text-slate-900 truncate block hover:text-blue-600 transition-colors">
                                    {inst.name}
                                  </span>
                                  <div className="flex items-center gap-1 mt-0.5 flex-wrap">
                                    {inst.tags.map((t, idx) => (
                                      <span
                                        key={idx}
                                        className={`text-[8.5px] font-extrabold px-1 py-0.2 rounded ${t.color}`}
                                      >
                                        {t.label}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              </div>

                              {/* Quick Actions: Assign Class & Remove from Grid */}
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedInstructorForAssign(inst);
                                  }}
                                  title={`Assign class to ${inst.name}`}
                                  className="w-6 h-6 flex items-center justify-center rounded-lg bg-blue-50 hover:bg-blue-600 text-blue-600 hover:text-white border border-blue-200/80 hover:border-blue-600 transition-all shadow-2xs cursor-pointer group/addbtn"
                                >
                                  <Plus className="w-3.5 h-3.5 stroke-[2.5] group-hover/addbtn:scale-110 transition-transform" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleHideInstructor(inst.id);
                                  }}
                                  title={`Remove ${inst.name} from schedule view`}
                                  className="w-6 h-6 flex items-center justify-center rounded-lg bg-slate-50 hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-slate-200/80 hover:border-rose-200 transition-all shadow-2xs cursor-pointer opacity-0 group-hover:opacity-100"
                                >
                                  <X className="w-3.5 h-3.5 stroke-[2.5]" />
                                </button>
                              </div>
                            </div>
                          </td>
                        )}

                        {/* Schedule Time Slot Cells for each Day in this Lane */}
                        {customDays.map(day => {
                          const daySlots = getSlotsForDay(day);
                          const lanes = dayLanesMap[day.dateString] || [[]];
                          const currentLaneItems = laneIdx < lanes.length ? lanes[laneIdx] : [];
                          return renderDaySlotCellsForInstructor({
                            inst,
                            day,
                            daySlots,
                            currentLaneItems,
                            laneIdx,
                            instMaxLanes,
                            isLastLane,
                            cellPadding,
                            cardMinHeight,
                            allDayItems: lanes.flat().map(p => p.item)
                          });
                        })}

                        {/* Empty cell for Add Date column */}
                        <td className={`p-1 border-l border-dashed border-slate-200 bg-slate-50/20 text-center align-middle ${
                          isLastLane ? dividerBorderClass : 'border-b border-slate-100/60 border-dashed'
                        }`}>
                          <div className="w-1.5 h-1.5 rounded-full bg-slate-200/50 mx-auto" />
                        </td>
                      </tr>
                    );
                  })}
                </Fragment>
              );
            })}

            {/* Empty Sheet Rows to maintain full spreadsheet height and grid lines */}
            {emptyRows.map(row => (
              <tr key={row.id} className="hover:bg-slate-50/40 transition-colors group">
                {/* Sticky Placeholder Instructor Column */}
                <td 
                  onClick={handleOpenStaffModal}
                  style={{ width: `${instructorColWidth}px`, minWidth: `${instructorColWidth}px`, maxWidth: `${instructorColWidth}px` }}
                  title="Click to assign or choose campus staff (Teachers, Admins, Directors)"
                  className={`sticky left-0 z-20 bg-white group-hover:bg-emerald-50/40 px-2.5 py-2 border-r-2 border-slate-300 ${dividerBorderClass} shadow-[3px_0_6px_-2px_rgba(0,0,0,0.12)] cursor-pointer transition-colors`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="min-w-0 flex-1">
                      <span className="font-semibold text-xs text-slate-500 group-hover:text-emerald-800 block truncate transition-colors">
                        Instructor {row.index}
                      </span>
                      <span className="text-[9px] font-semibold text-slate-400 group-hover:text-emerald-600 block truncate transition-colors">
                        Open Slot
                      </span>
                    </div>
                    <div className="text-right shrink-0">
                      <button
                        type="button"
                        id={`btn-assign-instructor-${row.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenStaffModal();
                        }}
                        title="Add instructor"
                        className="w-5.5 h-5.5 rounded-lg bg-emerald-50 hover:bg-emerald-600 border border-emerald-300 hover:border-emerald-600 text-emerald-700 hover:text-white flex items-center justify-center transition-all shadow-2xs active:scale-90 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 stroke-[3]" />
                      </button>
                    </div>
                  </div>
                </td>

                {/* Empty Schedule Time Slot Cells */}
                {customDays.map(day => {
                  const daySlots = getSlotsForDay(day);
                  if (daySlots.length === 0) {
                    return (
                      <td
                        key={`empty_sheet_td_${row.id}_${day.dateString}`}
                        className={`p-2 border-r border-slate-200 ${dividerBorderClass} text-center text-slate-200 text-[11px]`}
                      >
                        ·
                      </td>
                    );
                  }
                  return daySlots.map((slot, slotIdx) => {
                    const isLastSlot = slotIdx === daySlots.length - 1;
                    const dayBorder = isLastSlot ? 'border-r-2 border-slate-400' : 'border-r border-slate-200';
                    const colWidth = getColumnWidth(day, slot);
                    const slotKey = `${row.id}-${day.dateString}-${slot.id}`;
                    const isHovered = hoveredSlot?.slotKey === slotKey;

                    return (
                      <td
                        key={slotKey}
                        style={{ width: `${colWidth}px`, minWidth: `${colWidth}px`, maxWidth: `${colWidth}px` }}
                        onMouseEnter={() => setHoveredSlot({ slotKey, row, day, slot })}
                        onMouseLeave={() => setHoveredSlot(null)}
                        className={`p-0.5 ${dayBorder} ${dividerBorderClass} align-middle relative group/cell transition-colors overflow-hidden`}
                      >
                        <div
                          className={`h-full min-h-[44px] rounded-xl border border-transparent transition-all flex items-center justify-center ${
                            isHovered
                              ? 'bg-emerald-50/70 border-emerald-300 shadow-xs'
                              : 'hover:bg-slate-50/80'
                          }`}
                        >
                          {isHovered ? (
                            <div className="text-center space-y-0.5 animate-fadeIn">
                              <div className="w-5 h-5 mx-auto rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-xs transition-transform active:scale-95">
                                <Plus className="w-3 h-3 stroke-[3]" />
                              </div>
                              {colWidth >= 90 && (
                                <span className="text-[9px] font-bold text-emerald-700 block">
                                  Available
                                </span>
                              )}
                            </div>
                          ) : (
                            <div className="w-1.5 h-1.5 rounded-full bg-slate-200/60 group-hover/cell:bg-emerald-300 transition-colors" />
                          )}
                        </div>

                      </td>
                    );
                  });
                })}

                {/* Empty cell for Add Date column */}
                <td className={`p-1 border-l border-dashed border-slate-300 bg-slate-50/20 text-center align-middle ${dividerBorderClass}`}>
                  <div className="w-1.5 h-1.5 rounded-full bg-slate-200/40 mx-auto" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        ) : (
          renderDayStreamView()
        )}
      </div>

      {/* MODAL 1: Add Time Slot Column Modal */}
      {isAddSlotModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fadeIn">
            <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
              {/* Modal Header */}
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-900">
                      {slotTargetDay 
                        ? `Manage Slots: ${slotTargetDay.shortName} (${slotTargetDay.formattedLabel})` 
                        : 'Manage Time Slot Columns'}
                    </h3>
                    <p className="text-[11px] font-bold text-slate-500">
                      {slotTargetDay 
                        ? 'Customizing time slots specifically for this date only' 
                        : 'Configure default time slots across all dates'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsAddSlotModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal Content */}
              <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
                {/* Scope Switcher: All Days vs Specific Date */}
                <div className="bg-slate-100/80 p-2 rounded-xl border border-slate-200/60">
                  <div className="flex items-center justify-between mb-1.5 px-0.5">
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                      Apply Slots To:
                    </span>
                    {slotTargetDay && (
                      <button
                        type="button"
                        onClick={() => setSlotTargetDay(null)}
                        className="text-blue-600 hover:text-blue-800 font-bold text-[10.5px] cursor-pointer hover:underline"
                      >
                        Switch to All Days
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-thin">
                    <button
                      type="button"
                      onClick={() => setSlotTargetDay(null)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                        slotTargetDay === null
                          ? 'bg-white text-blue-700 shadow-2xs border border-slate-200 font-black'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                      }`}
                    >
                      🌐 All Days (Global)
                    </button>
                    {customDays.map(d => {
                      const isSelected = slotTargetDay?.dateString === d.dateString;
                      const hasCustom = Boolean(
                        daySpecificSlots[d.dateString] &&
                        sanitizeDaySpecificSlots({ [d.dateString]: daySpecificSlots[d.dateString] }, customSlots, schedules)[d.dateString]
                      );
                      return (
                        <button
                          key={d.dateString}
                          type="button"
                          onClick={() => setSlotTargetDay(d)}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1 cursor-pointer ${
                            isSelected
                              ? 'bg-blue-600 text-white shadow-2xs font-black'
                              : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                          }`}
                        >
                          <span>{d.shortName} {d.formattedLabel}</span>
                          {hasCustom && (
                            <span 
                              className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-amber-300' : 'bg-amber-500'}`} 
                              title="Customized slots for this date"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Quick Presets */}
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <div className="flex items-center gap-2">
                      <label className="text-xs font-black text-slate-800 uppercase tracking-wider">
                        Quick Preset Slots
                      </label>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                        {activeModalSlots.length} active
                      </span>
                    </div>

                    {/* Actions: Defaults / Reset / Clear */}
                    <div className="flex items-center gap-1.5">
                      {slotTargetDay ? (
                        <>
                          {isTargetCustomized && (
                            <button
                              type="button"
                              onClick={() => handleResetDayToGlobal(slotTargetDay)}
                              title={`Restore ${slotTargetDay.shortName} back to match global standard slots`}
                              className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10.5px] font-bold text-amber-700 hover:bg-amber-50 border border-amber-200 transition-all cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3 text-amber-600" />
                              <span>Reset to Default</span>
                            </button>
                          )}
                          {activeModalSlots.length > 0 && (
                            <button
                              type="button"
                              onClick={() => handleClearDaySlots(slotTargetDay)}
                              title={`Remove all time slots on ${slotTargetDay.shortName}`}
                              className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10.5px] font-bold text-rose-600 hover:text-white hover:bg-rose-600 border border-rose-200 hover:border-rose-600 transition-all cursor-pointer shadow-2xs"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Clear</span>
                            </button>
                          )}
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={handleResetDefaultSlots}
                            title="Undo custom slots & restore standard 3 defaults (2 PM, 4 PM, 6 PM)"
                            className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10.5px] font-bold text-slate-600 hover:text-blue-600 hover:bg-blue-50 border border-slate-200 transition-all cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3 text-slate-400" />
                            <span>Defaults</span>
                          </button>

                          {customSlots.length > 0 && (
                            <button
                              type="button"
                              onClick={handleRemoveAllSlots}
                              title="Totally remove all time slot columns"
                              className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10.5px] font-bold text-rose-600 hover:text-white hover:bg-rose-600 border border-rose-200 hover:border-rose-600 transition-all cursor-pointer shadow-2xs"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Remove All</span>
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {COMMON_PRESET_SLOTS.map(preset => {
                      const isAdded = activeModalSlots.some(
                        s => s.label.toLowerCase() === preset.label.toLowerCase() || s.id === preset.id
                      );
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleTogglePresetSlot(preset)}
                          title={isAdded ? `Click to undo / remove "${preset.label}"` : `Click to add "${preset.label}"`}
                          className={`p-2.5 text-left rounded-xl border text-xs transition-all flex items-center justify-between cursor-pointer group/slot ${
                            isAdded
                              ? 'bg-emerald-50/80 border-emerald-300 hover:bg-rose-50 hover:border-rose-300 text-emerald-950 hover:text-rose-700 shadow-2xs'
                              : 'bg-white hover:bg-blue-50/70 border-slate-200 hover:border-blue-300 text-slate-800 shadow-2xs hover:shadow-xs'
                          }`}
                        >
                          <div>
                            <div className="font-extrabold text-xs">{preset.label}</div>
                            <div className={`text-[10px] ${isAdded ? 'text-emerald-700/80 group-hover/slot:text-rose-600/80' : 'text-slate-500'}`}>
                              {preset.timeRange}
                            </div>
                          </div>

                          {isAdded ? (
                            <div className="flex items-center gap-1 text-[10px] font-bold">
                              {/* Normal state: Added checkmark */}
                              <span className="flex items-center gap-0.5 text-emerald-700 group-hover/slot:hidden">
                                <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[2.5]" />
                                <span>Added</span>
                              </span>
                              {/* Hover state: Undo / Remove option */}
                              <span className="hidden group-hover/slot:flex items-center gap-0.5 text-rose-600 font-extrabold">
                                <X className="w-3.5 h-3.5 text-rose-600 stroke-[2.5]" />
                                <span>Undo</span>
                              </span>
                            </div>
                          ) : (
                            <Plus className="w-3.5 h-3.5 text-blue-600 group-hover/slot:scale-110 transition-transform" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Divider */}
                <div className="relative flex py-1 items-center">
                  <div className="flex-grow border-t border-slate-200"></div>
                  <span className="flex-shrink mx-3 text-[10px] font-black uppercase tracking-wider text-slate-400">
                    Or Custom Time Slot
                  </span>
                  <div className="flex-grow border-t border-slate-200"></div>
                </div>

                {/* Custom Slot Form */}
                <form onSubmit={handleAddCustomSlotSubmit} className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Column Label (e.g. 11 AM, 3:30 PM, Lab)
                    </label>
                    <input
                      type="text"
                      value={newSlotLabel}
                      onChange={(e) => setNewSlotLabel(e.target.value)}
                      placeholder="e.g. 11 AM or Evening Lab"
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-semibold"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Start Time
                      </label>
                      <input
                        type="time"
                        value={newSlotStartTime}
                        onChange={(e) => setNewSlotStartTime(e.target.value)}
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        End Time
                      </label>
                      <input
                        type="time"
                        value={newSlotEndTime}
                        onChange={(e) => setNewSlotEndTime(e.target.value)}
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-semibold"
                      />
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>
                        {slotTargetDay 
                          ? `Add Slot to ${slotTargetDay.shortName} (${slotTargetDay.formattedLabel}) Only` 
                          : 'Add Time Slot Column (All Days)'}
                      </span>
                    </button>
                  </div>
                </form>
              </div>

              {/* Modal Footer */}
              <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-500">
                  {activeModalSlots.length === 0 
                    ? `No columns active on ${slotTargetDay ? slotTargetDay.shortName : 'all days'}` 
                    : `${activeModalSlots.length} column${activeModalSlots.length > 1 ? 's' : ''} active on ${slotTargetDay ? slotTargetDay.shortName : 'all days'}`}
                </span>
                <button
                  type="button"
                  onClick={() => setIsAddSlotModalOpen(false)}
                  className="px-4 py-1.5 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        )}

      {/* MODAL 2: Add Date / Day Column Modal */}
      {isAddDateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">Add Date / Day Column</h3>
                  <p className="text-[11px] font-bold text-slate-500">Add weekend day or pick any date</p>
                </div>
              </div>
              <button
                onClick={() => setIsAddDateModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-5 space-y-4 max-h-[calc(85vh-120px)] overflow-y-auto custom-scrollbar">
              {/* Quick Days for Current Week & Extra Added Days */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-black text-slate-800 uppercase tracking-wider block">
                    Schedule Days (Active & Available)
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const prevHidden = new Set(hiddenDateStrings);
                      const prevExtra = [...extraDays];
                      const prevSunday = includeSunday;
                      setHiddenDateStrings(new Set());
                      setExtraDays([]);
                      setIncludeSunday(false);
                      persistSettings(customSlots, new Set(), [], false);
                      showNotification('Restored default Monday to Saturday dates.', () => {
                        setHiddenDateStrings(prevHidden);
                        setExtraDays(prevExtra);
                        setIncludeSunday(prevSunday);
                        persistSettings(customSlots, prevHidden, prevExtra, prevSunday);
                        showNotification('Reverted date restoration.');
                      });
                    }}
                    title="Restore standard Monday - Saturday dates"
                    className="flex items-center gap-1 text-[10.5px] font-bold text-slate-500 hover:text-indigo-600 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset to Mon–Sat</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {modalDaysList.map(day => {
                    const isVisible = day.isAdded;
                    return (
                      <button
                        key={day.dateString}
                        type="button"
                        onClick={() => handleToggleDayInModal(day)}
                        className={`p-2.5 rounded-xl border text-left flex items-center justify-between transition-all shadow-2xs group cursor-pointer ${
                          isVisible
                            ? 'bg-emerald-50/70 border-emerald-200/80 text-emerald-900 hover:bg-emerald-100/80'
                            : 'bg-indigo-50/50 hover:bg-indigo-100/70 border-indigo-200/80 text-indigo-950'
                        }`}
                      >
                        <div className="min-w-0 pr-1">
                          <div className="text-xs font-black flex items-center gap-1.5 truncate">
                            <span>{day.dayName}</span>
                            <span className={`text-[9.5px] font-bold px-1.5 py-0.2 rounded ${
                              isVisible ? 'bg-emerald-200/70 text-emerald-800' : 'bg-indigo-200/60 text-indigo-800'
                            }`}>
                              {day.shortName}
                            </span>
                            {day.isExtra && (
                              <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-purple-100 text-purple-700">
                                Extra
                              </span>
                            )}
                          </div>
                          <div className={`text-[11px] font-semibold mt-0.5 truncate ${
                            isVisible ? 'text-emerald-700/80' : 'text-indigo-700/80'
                          }`}>
                            {day.formattedLabel}
                          </div>
                        </div>

                        {isVisible ? (
                          <div className="flex items-center gap-1 text-[10px] font-extrabold text-emerald-700 shrink-0">
                            <Check className="w-4 h-4 text-emerald-600 stroke-[2.5]" />
                            <span>Active</span>
                          </div>
                        ) : (
                          <div className="w-6.5 h-6.5 rounded-lg bg-indigo-600 text-white flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform shrink-0">
                            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Divider */}
              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-slate-200"></div>
                <span className="flex-shrink mx-3 text-[10px] font-black uppercase tracking-wider text-slate-400">
                  Or Pick from Calendar
                </span>
                <div className="flex-grow border-t border-slate-200"></div>
              </div>

              {/* Interactive Calendar Month Picker */}
              <div className="bg-slate-50/90 border border-slate-200 rounded-xl p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-black text-slate-900 tracking-tight">
                    {modalCalendarData.monthLabel}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setAddDateModalMonth(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1))}
                      className="p-1 text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 rounded transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setAddDateModalMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1))}
                      className="p-1 text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 rounded transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-7 text-center text-[9px] font-bold text-slate-400 mb-1">
                  <span>Sun</span>
                  <span>Mon</span>
                  <span>Tue</span>
                  <span>Wed</span>
                  <span>Thu</span>
                  <span>Fri</span>
                  <span>Sat</span>
                </div>

                <div className="grid grid-cols-7 gap-1 text-center">
                  {modalCalendarData.days.map((dateObj, idx) => {
                    if (!dateObj) {
                      return <div key={`modal-empty-${idx}`} className="h-6" />;
                    }
                    const dStr = formatLocalDateString(dateObj);
                    const isAlreadyActive = customDays.some(d => d.dateString === dStr);
                    const isSelected = selectedDate && formatLocalDateString(selectedDate) === dStr;
                    const dayNum = dateObj.getDate();

                    return (
                      <button
                        key={dateObj.toISOString()}
                        type="button"
                        onClick={() => {
                          const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
                          const dayShort = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
                          const dayIdx = dateObj.getDay();
                          const targetDay = {
                            date: dateObj,
                            dateString: dStr,
                            dayName: dayNames[dayIdx],
                            shortName: dayShort[dayIdx],
                            dayNumber: dateObj.getDate(),
                            monthShort: dateObj.toLocaleDateString('en-US', { month: 'short' }),
                            formattedLabel: `${dateObj.toLocaleDateString('en-US', { month: 'short' })} ${dateObj.getDate()}`
                          };
                          handleToggleDayInModal(targetDay);
                        }}
                        title={isAlreadyActive ? `${dStr} (Active in schedule - click to remove)` : `Click to add ${dStr} to schedule`}
                        className={`h-6 text-[10px] font-semibold rounded-md flex items-center justify-center transition-all cursor-pointer ${
                          isAlreadyActive
                            ? 'bg-emerald-100 text-emerald-900 font-black border border-emerald-300 shadow-2xs'
                            : isSelected
                            ? 'bg-blue-600 text-white font-black shadow-xs'
                            : 'text-slate-700 hover:bg-indigo-100 hover:text-indigo-800'
                        }`}
                      >
                        {dayNum}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Direct Manual Date Input */}
              <form onSubmit={handleAddCustomDateSubmit} className="space-y-2 pt-1">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Or Enter Specific Date
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="date"
                      value={newCustomDate}
                      onChange={(e) => setNewCustomDate(e.target.value)}
                      className="flex-1 px-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500 font-semibold"
                    />
                    <button
                      type="submit"
                      disabled={!newCustomDate}
                      className="py-1.5 px-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  </div>
                </div>
              </form>
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between">
              <span className="text-[11px] font-medium text-slate-500">
                {customDays.length} day{customDays.length > 1 ? 's' : ''} active
              </span>
              <button
                type="button"
                onClick={() => {
                  setIsAddDateModalOpen(false);
                  if (customDays && customDays.length > 0) {
                    const lastDay = customDays[customDays.length - 1];
                    setTimeout(() => {
                      const el = document.getElementById(`day_stream_card_${lastDay.dateString}`) || document.getElementById(`day_hdr_${lastDay.dateString}`);
                      if (el) {
                        el.scrollIntoView({ behavior: 'smooth', block: 'start', inline: 'center' });
                        el.classList.add('ring-2', 'ring-blue-500', 'ring-offset-2');
                        setTimeout(() => el.classList.remove('ring-2', 'ring-blue-500', 'ring-offset-2'), 1800);
                      }
                    }, 150);
                  }
                }}
                className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: Campus Staff & Instructors Management Modal */}
      <Modal
        open={isStaffModalOpen}
        onClose={() => setIsStaffModalOpen(false)}
        title="Campus Staff & Instructors"
        subtitle="Select teachers, campus admins, or group admins to display on the schedule grid."
        icon={Users}
        size="2xl"
        headerRight={
          <div className="flex items-center gap-2">
            {activeCampusName && (
              <span className="text-[10px] font-extrabold px-2.5 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-md">
                {activeCampusName}
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                fetchAllCampusStaff();
                onReloadInstructors?.();
              }}
              title="Refresh staff from server"
              className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${isFetchingStaff ? 'animate-spin' : ''}`} />
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          {/* Full-width Search Bar */}
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="text"
              className="block w-full pl-10 pr-10 py-3 border border-gray-300 rounded-xl leading-5 bg-white placeholder-gray-400 focus:outline-hidden focus:ring-1 focus:ring-[#1865F2] focus:border-[#1865F2] sm:text-sm shadow-xs transition-all font-medium"
              placeholder="Search by staff name, role, email..."
              value={staffSearchQuery}
              onChange={(e) => setStaffSearchQuery(e.target.value)}
            />
            {staffSearchQuery && (
              <button
                type="button"
                onClick={() => setStaffSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Filter Tabs by Role + Selection Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl overflow-x-auto text-[11px] font-bold text-slate-600">
              <button
                type="button"
                onClick={() => setModalRoleTab('all')}
                className={`px-3 py-1.5 rounded-lg transition-all shrink-0 cursor-pointer ${
                  modalRoleTab === 'all' 
                    ? 'bg-white text-slate-900 shadow-xs font-black' 
                    : 'hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                All Staff ({allStaffList.length})
              </button>
              <button
                type="button"
                onClick={() => setModalRoleTab('director')}
                className={`px-3 py-1.5 rounded-lg transition-all shrink-0 cursor-pointer ${
                  modalRoleTab === 'director' || modalRoleTab === 'group_admin'
                    ? 'bg-white text-purple-800 shadow-xs font-black' 
                    : 'hover:text-purple-700 hover:bg-slate-200/60'
                }`}
              >
                Directors ({allStaffList.filter(s => ['director', 'group_admin'].includes((s.role || '').toLowerCase())).length})
              </button>
              <button
                type="button"
                onClick={() => setModalRoleTab('sub_director')}
                className={`px-3 py-1.5 rounded-lg transition-all shrink-0 cursor-pointer ${
                  modalRoleTab === 'sub_director' || modalRoleTab === 'admin' 
                    ? 'bg-white text-blue-800 shadow-xs font-black' 
                    : 'hover:text-blue-700 hover:bg-slate-200/60'
                }`}
              >
                Sub Directors ({allStaffList.filter(s => ['sub_director', 'admin'].includes((s.role || '').toLowerCase())).length})
              </button>
              <button
                type="button"
                onClick={() => setModalRoleTab('teacher')}
                className={`px-3 py-1.5 rounded-lg transition-all shrink-0 cursor-pointer ${
                  modalRoleTab === 'teacher' 
                    ? 'bg-white text-emerald-800 shadow-xs font-black' 
                    : 'hover:text-emerald-700 hover:bg-slate-200/60'
                }`}
              >
                Teachers ({allStaffList.filter(s => (s.role || '').toLowerCase() === 'teacher').length})
              </button>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const allIds = new Set(filteredModalStaff.map(s => String(s.teacher_id || s.admin_id || s.id)));
                  setTempVisibleStaffIds(prev => new Set([...prev, ...allIds]));
                }}
                className="px-2.5 py-1 text-xs font-bold text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
              >
                Select All
              </button>
              <span className="text-slate-300">|</span>
              <button
                type="button"
                onClick={() => {
                  const currentModalIds = new Set(filteredModalStaff.map(s => String(s.teacher_id || s.admin_id || s.id)));
                  setTempVisibleStaffIds(prev => {
                    const next = new Set(prev);
                    currentModalIds.forEach(id => next.delete(id));
                    return next;
                  });
                }}
                className="px-2.5 py-1 text-xs font-bold text-slate-500 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                Deselect
              </button>
            </div>
          </div>

          {/* Results: 3-Column Card Grid (Matching ParentSearchModal) */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl min-h-[300px] max-h-[440px] overflow-y-auto p-2.5 shadow-inner custom-scrollbar">
            {filteredModalStaff.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-gray-500 min-h-[280px]">
                <Users className="w-10 h-10 mb-3 text-slate-300 stroke-[1.5]" />
                <p className="text-sm font-semibold text-slate-600">No staff found</p>
                <p className="text-xs text-slate-400 mt-1 max-w-sm text-center">
                  {staffSearchQuery ? 'Try adjusting your search query.' : 'No users match this role filter in this campus.'}
                </p>
                {isFetchingStaff && (
                  <div className="flex items-center gap-2 text-xs text-emerald-600 font-bold mt-3">
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Checking campus staff...</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 p-1">
                {filteredModalStaff.map(staff => {
                  const sid = String(staff.teacher_id || staff.admin_id || staff.id);
                  const isChecked = tempVisibleStaffIds.has(sid);
                  const name = staff.name || staff.admin_name || 'Staff Member';
                  const email = staff.email || staff.admin_email || '';
                  const role = (staff.role || 'teacher').toLowerCase();
                  const weekAssignedClasses = schedules.filter(item => {
                    if (!isClassActive(item)) return false;
                    const cid = String(item.class_id || item.id);
                    if (removedScheduleAssignmentKeys.has(`${sid}_${cid}`)) return false;
                    const isAssigned = (item.teachers || []).some(t => String(t.teacher_id || t.admin_id || t.id) === sid) ||
                      (item.teacher_ids || []).map(String).includes(sid);
                    return isAssigned && customDays.some(d => classMatchesDay(item, d));
                  });
                  const assignedCount = weekAssignedClasses.length;
                  const assignedClasses = weekAssignedClasses;

                  const phone = staff.phone || staff.admin_phone || staff.mobile || '';

                  return (
                    <div
                      key={sid}
                      onClick={() => {
                        setTempVisibleStaffIds(prev => {
                          const next = new Set(prev);
                          if (next.has(sid)) next.delete(sid);
                          else next.add(sid);
                          return next;
                        });
                      }}
                      className={`group bg-white border p-3.5 rounded-xl shadow-xs hover:shadow-md transition-all flex flex-col justify-between h-full gap-3 relative overflow-hidden cursor-pointer ${
                        isChecked
                          ? 'border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/10'
                          : 'border-slate-200 hover:border-[#1865F2] hover:ring-1 hover:ring-[#1865F2]/20'
                      }`}
                    >
                      {/* Top subtle gradient line on hover / active */}
                      <div className={`absolute top-0 left-0 w-full h-1 bg-gradient-to-r transition-opacity duration-300 ${
                        isChecked
                          ? 'from-emerald-400 via-emerald-500 to-emerald-400 opacity-100'
                          : 'from-[#1865F2]/40 via-[#1865F2] to-[#1865F2]/40 opacity-0 group-hover:opacity-100'
                      }`} />

                      <div className="flex flex-col gap-2.5">
                        {/* Header: Avatar, Name, Role, Email, Phone */}
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-50 to-slate-50 border border-blue-100 flex items-center justify-center shrink-0 shadow-xs relative">
                            <User className="w-5 h-5 text-blue-600" />
                            <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 border-2 border-white rounded-full"></div>
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1.5">
                              <h4 className="text-[13.5px] font-extrabold text-slate-800 truncate leading-snug">
                                {name}
                              </h4>
                              {role === 'teacher' && (
                                <span className="text-[9.5px] font-bold px-1.5 py-0.2 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-md shrink-0">
                                  Teacher
                                </span>
                              )}
                              {(role === 'sub_director' || role === 'admin') && (
                                <span className="text-[9.5px] font-bold px-1.5 py-0.2 bg-blue-50 text-blue-800 border border-blue-200 rounded-md shrink-0">
                                  Sub Director
                                </span>
                              )}
                              {(role === 'director' || role === 'group_admin') && (
                                <span className="text-[9.5px] font-bold px-1.5 py-0.2 bg-purple-50 text-purple-800 border border-purple-200 rounded-md shrink-0">
                                  Director
                                </span>
                              )}
                              {role === 'super_admin' && (
                                <span className="text-[9.5px] font-bold px-1.5 py-0.2 bg-amber-50 text-amber-800 border border-amber-200 rounded-md shrink-0">
                                  Super Admin
                                </span>
                              )}
                            </div>

                            <div className="flex flex-col gap-0.5 mt-1">
                              {email && (
                                <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium group-hover:text-slate-700 transition-colors">
                                  <Mail className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-500 shrink-0 transition-colors" />
                                  <span className="truncate">{email}</span>
                                </div>
                              )}
                              {phone && (
                                <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium group-hover:text-slate-700 transition-colors">
                                  <Phone className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-500 shrink-0 transition-colors" />
                                  <span className="truncate">{phone}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Schedule Coverage Box */}
                        <div className="bg-slate-50/80 px-2.5 py-2 rounded-lg border border-slate-100/90 mt-0.5">
                          <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 pl-0.5 flex items-center justify-between">
                            <span>Assigned This Week</span>
                            <span className={assignedCount > 0 ? 'text-indigo-600 font-black' : 'text-slate-400'}>
                              {assignedCount} class{assignedCount === 1 ? '' : 'es'}
                            </span>
                          </p>
                          <div className="flex flex-wrap gap-1">
                            {assignedCount === 0 ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-white text-slate-500 border border-slate-200 shadow-2xs">
                                <div className="w-1.5 h-1.5 rounded-full bg-slate-300 mr-1.5"></div>
                                Open for assignments
                              </span>
                            ) : (
                              assignedClasses.slice(0, 2).map((cls) => (
                                <span
                                  key={cls.id}
                                  className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-white text-slate-700 border border-slate-200 shadow-2xs truncate max-w-[160px]"
                                >
                                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1.5 shrink-0"></div>
                                  <span className="truncate">{cls.name || cls.title}</span>
                                </span>
                              ))
                            )}
                            {assignedCount > 2 && (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-extrabold bg-slate-200/70 text-slate-600">
                                +{assignedCount - 2} more
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Select / Selected Button (Matches ParentSearchModal) */}
                      <div className="mt-auto pt-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setTempVisibleStaffIds(prev => {
                              const next = new Set(prev);
                              if (next.has(sid)) next.delete(sid);
                              else next.add(sid);
                              return next;
                            });
                          }}
                          className={`w-full flex items-center justify-center gap-2 py-1.5 px-4 rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer ${
                            isChecked
                              ? 'bg-emerald-600 text-white hover:bg-emerald-700 border border-emerald-600 shadow-emerald-200'
                              : 'bg-white border border-slate-200 text-slate-600 hover:bg-[#1865F2] hover:border-[#1865F2] hover:text-white'
                          }`}
                        >
                          {isChecked ? (
                            <>
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                              <span>Selected</span>
                            </>
                          ) : (
                            <span>Select</span>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Modal Footer (matching ParentSearchModal layout) */}
          <div className="flex items-center justify-between pt-4 mt-2 border-t border-slate-100 flex-wrap gap-2">
            <div className="flex items-center gap-3">
              <div>
                <span className="text-xs font-bold text-slate-800">
                  {tempVisibleStaffIds.size} staff
                </span>
                <span className="text-xs text-slate-400 ml-1">selected for schedule grid</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const assignedThisWeekIds = new Set(
                    allStaffList
                      .map(s => String(s.teacher_id || s.admin_id || s.id))
                      .filter(id => {
                        const inst = instructorData.find(i => i.id === id);
                        return (inst?.weekAssignedClasses || []).length > 0;
                      })
                  );
                  setTempVisibleStaffIds(assignedThisWeekIds);
                }}
                className="text-[11px] font-bold text-emerald-700 hover:text-emerald-900 hover:underline cursor-pointer"
                title="Select only instructors with scheduled classes during this active week"
              >
                Reset to Active Week Only
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsStaffModalOpen(false)}
                className="h-9 px-3.5 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApplyStaffSelection}
                className="h-9 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-bold text-xs inline-flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5 stroke-[3] shrink-0" />
                <span>Apply & Show On Grid</span>
              </button>
            </div>
          </div>
        </div>
      </Modal>

      {/* Modal: Add Instructor to Specific Day */}
      {targetDayForAddStaff && (
        <AddInstructorToDayModal
          isOpen={Boolean(targetDayForAddStaff)}
          onClose={() => setTargetDayForAddStaff(null)}
          targetDay={targetDayForAddStaff.day}
          allInstructors={instructorData}
          assignedInstIds={targetDayAssignedInstIds}
          onAddInstructor={handleAddInstructorToDay}
        />
      )}

      {/* Assign Class to Instructor Modal with Camp, Belt, Partnership tabs */}
      {selectedInstructorForAssign && (
        <InstructorClassAssignModal
          isOpen={Boolean(selectedInstructorForAssign)}
          onClose={() => {
            setSelectedInstructorForAssign(null);
            setSelectedAssignDay('all');
            setSelectedAssignDate(null);
            setSelectedAssignCategory('belt');
            setHighlightedClassId(null);
          }}
          instructor={selectedInstructorForAssign}
          schedules={schedules}
          colorThemes={colorThemes}
          initialCategory={selectedAssignCategory}
          highlightedClassId={highlightedClassId}
          initialDay={selectedAssignDay}
          initialDate={selectedAssignDate}
          activeWeekDays={customDays}
          activeCampusId={activeCampusId}
          onAssignmentSaved={(assignedClass, targetDateStr) => {
            if (selectedInstructorForAssign) {
              const sid = String(selectedInstructorForAssign.id);
              setCustomSelectedStaffIds(prev => {
                const next = new Set(prev);
                next.add(sid);
                try {
                  const staffKey = weekStartIso ? `schedule_selected_staff_${activeCampusId || 'default'}_${weekStartIso}` : `schedule_selected_staff_${activeCampusId || 'default'}`;
                  localStorage.setItem(staffKey, JSON.stringify(Array.from(next)));
                } catch {
                  // ignore
                }
                return next;
              });
              setHiddenStaffIds(prev => {
                const next = new Set(prev);
                next.delete(sid);
                try {
                  const staffHiddenKey = weekStartIso ? `schedule_hidden_staff_${activeCampusId || 'default'}_${weekStartIso}` : `schedule_hidden_staff_${activeCampusId || 'default'}`;
                  localStorage.setItem(staffHiddenKey, JSON.stringify(Array.from(next)));
                } catch {
                  // ignore
                }
                return next;
              });
            }
            setScheduleAssignmentsVersion(v => v + 1);
            handleClassAssigned(assignedClass, targetDateStr);
            if (onUpdateScheduleItem) {
              onUpdateScheduleItem(assignedClass);
            }
          }}
        />
      )}

      {/* Reassign to Substitute Instructor Modal */}
      {reassignModalData && (
        <ReassignInstructorModal
          isOpen={Boolean(reassignModalData)}
          onClose={() => setReassignModalData(null)}
          reassignData={reassignModalData}
          visibleInstructors={visibleInstructors}
          allStaffList={allStaffList}
          instructorAvailability={instructorAvailability}
          schedules={schedules}
          onSave={handleSaveReassignment}
          activeCampusName={activeCampusName}
        />
      )}

    </div>
  );
}
