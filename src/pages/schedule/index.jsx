import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useParams, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { useDataStore } from '../../store/useDataStore';
import { useAuthStore } from '../../store/useAuthStore';
import { teacherService } from '../teachers/services/teachersApi';
import ScheduleHeader from './components/ScheduleHeader';
import WeeklyScheduleGrid from './components/WeeklyScheduleGrid';
import InstructorView from './components/InstructorView';
import ClassListView from './components/ClassListView';
import RightSidebarPanel from './components/RightSidebarPanel';
import ScheduleGridSkeleton from './components/ScheduleGridSkeleton';
import { 
  getWeekDates, 
  findInstructorConflicts,
  DEFAULT_THEME_SELECTIONS,
  isClassActive,
  classMatchesDateRange
} from './utils/scheduleUtils';
import { 
  AlertCircle, 
  PanelRightClose, 
  PanelRightOpen,
  Eraser,
  Sparkles,
  RefreshCw,
  Check,
  X,
  UploadCloud,
  Calendar,
  LayoutGrid,
  Trash2,
  FileEdit,
  Globe
} from 'lucide-react';

export default function Schedule({ defaultMode }) {
  const { campusId: urlCampusId, campusName: urlCampusName } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { campuses, fetchCampuses } = useDataStore();
  const { user } = useAuthStore();

  const userRole = (user?.role || '').toLowerCase();
  const isSuperAdmin = userRole === 'super_admin' || userRole === 'owner' || userRole === 'special_admin';
  const isAllowedAdmin = [
    'admin',
    'sub_director',
    'group_admin',
    'director',
    'super_admin',
    'special_admin',
    'owner'
  ].includes(userRole);

  // Active campus resolution
  const activeCampusId = urlCampusId || sessionStorage.getItem('activeCampusId') || null;

  useEffect(() => {
    if (!campuses || campuses.length === 0) {
      fetchCampuses?.();
    }
  }, [campuses, fetchCampuses]);

  const campusMap = useMemo(() => {
    const map = {};
    (campuses || []).forEach(c => {
      const id = String(c.id || c.campus_id);
      map[id] = c.campus_name || c.name || id;
    });
    return map;
  }, [campuses]);

  const activeCampusName = activeCampusId 
    ? (campusMap[String(activeCampusId)] || sessionStorage.getItem('activeCampusName') || 'Campus')
    : 'All Campuses';

  // Date and Week Navigation (Persisted so chosen week/date range remains selected across reloads and returns)
  const [selectedDate, setSelectedDate] = useState(() => {
    try {
      const savedDate = localStorage.getItem(`schedule_selected_date_${activeCampusId || 'default'}`) 
        || localStorage.getItem('schedule_selected_date');
      if (savedDate) {
        const parsed = new Date(savedDate);
        if (!isNaN(parsed.getTime())) {
          return parsed;
        }
      }
    } catch {
      // ignore
    }
    return new Date();
  });

  const weekData = useMemo(() => getWeekDates(selectedDate), [selectedDate]);

  const handleDateChange = (date) => {
    if (date) {
      const d = date instanceof Date ? date : new Date(date);
      if (!isNaN(d.getTime())) {
        setSelectedDate(d);
        try {
          const iso = d.toISOString();
          localStorage.setItem(`schedule_selected_date_${activeCampusId || 'default'}`, iso);
          localStorage.setItem('schedule_selected_date', iso);
        } catch {
          // ignore
        }
      }
    }
  };

  // Week-Specific Clean State: Keeps track of specific week start ISO dates (e.g. '2026-11-23') cleaned by the user
  const [cleanedWeeks, setCleanedWeeks] = useState(() => {
    try {
      const raw = localStorage.getItem(`schedule_cleaned_weeks_${activeCampusId || 'default'}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return new Set(parsed);
      }
    } catch {
      // ignore
    }
    return new Set();
  });

  const currentWeekStartIso = weekData?.days?.[0]?.dateString;
  const isSheetClean = useMemo(() => {
    if (cleanedWeeks.has('ALL_WEEKS_CLEANED')) return true;
    if (!currentWeekStartIso) return false;
    return cleanedWeeks.has(currentWeekStartIso);
  }, [cleanedWeeks, currentWeekStartIso]);

  // Mode: 'draft' | 'published' derived from URL route (/published vs /schedule)
  const isPublishedPath = location.pathname.endsWith('/published') || location.pathname.includes('/published') || defaultMode === 'published';
  const scheduleViewMode = isPublishedPath ? 'published' : 'draft';

  // Published snapshot of schedules
  const [publishedSchedules, setPublishedSchedules] = useState(() => {
    try {
      const raw = localStorage.getItem(`schedule_published_assignments_${activeCampusId || 'default'}`);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  // Published metadata (publishedAt, publishedBy, count)
  const [publishedMeta, setPublishedMeta] = useState(() => {
    try {
      const raw = localStorage.getItem(`schedule_published_meta_${activeCampusId || 'default'}`);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const [isPublishing, setIsPublishing] = useState(false);

  // Restore saved date, clean state, draft, and published state when campus changes
  const [prevCampusId, setPrevCampusId] = useState(activeCampusId);
  if (prevCampusId !== activeCampusId) {
    setPrevCampusId(activeCampusId);
    try {
      const savedDate = localStorage.getItem(`schedule_selected_date_${activeCampusId || 'default'}`);
      if (savedDate) {
        const parsed = new Date(savedDate);
        if (!isNaN(parsed.getTime())) {
          setSelectedDate(parsed);
        }
      }
      const rawCleaned = localStorage.getItem(`schedule_cleaned_weeks_${activeCampusId || 'default'}`);
      setCleanedWeeks(() => {
        if (rawCleaned) {
          try {
            const parsed = JSON.parse(rawCleaned);
            if (Array.isArray(parsed)) return new Set(parsed);
          } catch {
            // ignore
          }
        }
        return new Set();
      });
      const rawPub = localStorage.getItem(`schedule_published_assignments_${activeCampusId || 'default'}`);
      setPublishedSchedules(rawPub ? JSON.parse(rawPub) : []);
      const rawMeta = localStorage.getItem(`schedule_published_meta_${activeCampusId || 'default'}`);
      setPublishedMeta(rawMeta ? JSON.parse(rawMeta) : null);
    } catch {
      // ignore
    }
  }

  // Derive view mode ('grid' | 'instructor' | 'list') and selected instructor directly from URL search parameters
  const searchParams = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const currentView = searchParams.get('view') === 'instructor' || searchParams.get('view') === 'list' 
    ? searchParams.get('view') 
    : 'grid';
  const selectedInstructorId = searchParams.get('instructorId') || null;

  const [statusFilter] = useState('all'); // 'all' | 'unassigned'

  // Right Sidebar Panel: Collapsible (Expand / Close) - Default is CLOSED
  const [isRightPanelOpen, setIsRightPanelOpen] = useState(false);

  // Clear any legacy persistent open state so it always defaults to closed
  useEffect(() => {
    try {
      localStorage.removeItem('schedule_right_panel_open');
      localStorage.removeItem('schedule_right_panel_open_v2');
    } catch {
      // ignore
    }
  }, []);

  const toggleRightPanel = () => {
    setIsRightPanelOpen(prev => !prev);
  };

  // Color themes state persisted per campus
  const [campusThemesMap, setCampusThemesMap] = useState(() => {
    try {
      const saved = localStorage.getItem('schedule_campus_theme_colors');
      if (saved) return JSON.parse(saved);
    } catch (err) {
      console.warn('Failed to parse saved themes', err);
    }
    return {};
  });

  // Custom added categories per campus (e.g. { id, label, key, defaultPalette })
  const [campusCustomCategoriesMap, setCampusCustomCategoriesMap] = useState(() => {
    try {
      const saved = localStorage.getItem('schedule_campus_custom_categories');
      if (saved) return JSON.parse(saved);
    } catch (err) {
      console.warn('Failed to parse saved custom categories', err);
    }
    return {};
  });

  const activeCampusKey = activeCampusId || 'default';
  const colorThemes = campusThemesMap[activeCampusKey] || DEFAULT_THEME_SELECTIONS;
  const customCategories = useMemo(() => {
    return campusCustomCategoriesMap[activeCampusKey] || [];
  }, [campusCustomCategoriesMap, activeCampusKey]);

  // Multiple Pinned statuses for quick stamping toolbar
  const [pinnedStatuses, setPinnedStatuses] = useState(() => {
    try {
      const stored = localStorage.getItem(`schedule_pinned_statuses_${activeCampusKey}`);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      // Migrate legacy single pinnedStatus if exists
      const legacy = localStorage.getItem(`schedule_pinned_status_${activeCampusKey}`);
      if (legacy) {
        return [legacy];
      }
    } catch {
      // ignore
    }
    return ['available', 'busy', 'unavailable'];
  });

  // Active selected stamp among pinned statuses
  const [pinnedStatus, setPinnedStatus] = useState(() => {
    try {
      return localStorage.getItem(`schedule_active_stamp_${activeCampusKey}`) || 'available';
    } catch {
      return 'available';
    }
  });

  // Toggle pinning an item in or out of the multiple pinned list
  const handleTogglePinStatus = useCallback((key) => {
    setPinnedStatuses(prev => {
      const exists = prev.includes(key);
      const next = exists ? prev.filter(k => k !== key) : [...prev, key];
      try {
        localStorage.setItem(`schedule_pinned_statuses_${activeCampusKey}`, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    // If pinning a new item, also make it active
    setPinnedStatus(key);
    try {
      localStorage.setItem(`schedule_active_stamp_${activeCampusKey}`, key);
    } catch {
      // ignore
    }
  }, [activeCampusKey]);

  // Select which pinned item is active for stamping
  const handleSelectActiveStamp = useCallback((key) => {
    setPinnedStatus(key);
    try {
      localStorage.setItem(`schedule_active_stamp_${activeCampusKey}`, key);
    } catch {
      // ignore
    }
  }, [activeCampusKey]);

  // Debounce ref for backend persistence
  const saveThemesTimeoutRef = useRef(null);

  const persistThemesToBackend = useCallback((themes, categories) => {
    if (!activeCampusId) return;
    if (saveThemesTimeoutRef.current) {
      clearTimeout(saveThemesTimeoutRef.current);
    }
    saveThemesTimeoutRef.current = setTimeout(async () => {
      try {
        await teacherService.saveScheduleSettings({
          campus_id: activeCampusId,
          color_themes: themes,
          custom_categories: categories
        });
      } catch (err) {
        console.warn('Failed to persist themes and categories to backend:', err?.message || err);
      }
    }, 600);
  }, [activeCampusId]);

  // Ref lock to prevent duplicate fetch of campus settings on re-render
  const lastFetchedCampusSettingsRef = useRef(null);
  const [backendScheduleSettings, setBackendScheduleSettings] = useState(null);

  // Load backend schedule settings (including color_themes and custom_categories) when campus changes
  // Load backend schedule settings and live published schedule when campus changes
  useEffect(() => {
    let isMounted = true;
    if (!activeCampusId) return;
    if (lastFetchedCampusSettingsRef.current === activeCampusId) {
      return; // Already loaded settings and published schedule for this campus
    }
    lastFetchedCampusSettingsRef.current = activeCampusId;

    const loadCampusSettings = async () => {
      try {
        const [settingsRes, pubRes] = await Promise.allSettled([
          teacherService.getScheduleSettings({ campus_id: activeCampusId }),
          teacherService.getPublishedSchedule({ campus_id: activeCampusId })
        ]);

        if (!isMounted) return;

        if (settingsRes.status === 'fulfilled' && settingsRes.value?.success) {
          const res = settingsRes.value;
          setBackendScheduleSettings(res);
          if (res.color_themes && typeof res.color_themes === 'object') {
            setCampusThemesMap(prev => {
              const updated = { ...prev, [activeCampusKey]: res.color_themes };
              try {
                localStorage.setItem('schedule_campus_theme_colors', JSON.stringify(updated));
              } catch {
                // ignore
              }
              return updated;
            });
          }
          if (Array.isArray(res.custom_categories)) {
            setCampusCustomCategoriesMap(prev => {
              const updated = { ...prev, [activeCampusKey]: res.custom_categories };
              try {
                localStorage.setItem('schedule_campus_custom_categories', JSON.stringify(updated));
              } catch {
                // ignore
              }
              return updated;
            });
          }
        }

        if (pubRes.status === 'fulfilled' && pubRes.value?.success) {
          const pubData = pubRes.value;
          if (pubData.is_published && Array.isArray(pubData.schedules)) {
            setPublishedSchedules(pubData.schedules);
            setPublishedMeta(pubData.published_meta);
            try {
              localStorage.setItem(`schedule_published_assignments_${activeCampusId || 'default'}`, JSON.stringify(pubData.schedules));
              if (pubData.published_meta) {
                localStorage.setItem(`schedule_published_meta_${activeCampusId || 'default'}`, JSON.stringify(pubData.published_meta));
              }
              if (Array.isArray(pubData.removed_keys)) {
                localStorage.setItem(`schedule_published_removed_assignments_${activeCampusId || 'default'}`, JSON.stringify(pubData.removed_keys));
              }
            } catch {
              // ignore
            }
          }
        }
      } catch (err) {
        console.warn('Failed to load campus schedule settings / published schedule:', err);
      }
    };

    loadCampusSettings();
    return () => {
      isMounted = false;
    };
  }, [activeCampusId, activeCampusKey]);

  const handleUpdateColorTheme = (themeKey, paletteId) => {
    setCampusThemesMap(prev => {
      const current = prev[activeCampusKey] || DEFAULT_THEME_SELECTIONS;
      const updatedCampus = { ...current, [themeKey]: paletteId };
      const updatedMap = { ...prev, [activeCampusKey]: updatedCampus };
      try {
        localStorage.setItem('schedule_campus_theme_colors', JSON.stringify(updatedMap));
      } catch (err) {
        console.warn('Failed to save themes', err);
      }
      persistThemesToBackend(updatedCampus, customCategories);
      return updatedMap;
    });
  };

  const handleAddCustomCategory = (newCat) => {
    const updatedList = [...customCategories, newCat];
    setCampusCustomCategoriesMap(prev => {
      const updatedMap = { ...prev, [activeCampusKey]: updatedList };
      try {
        localStorage.setItem('schedule_campus_custom_categories', JSON.stringify(updatedMap));
      } catch (err) {
        console.warn('Failed to save custom categories', err);
      }
      return updatedMap;
    });

    const currentThemes = campusThemesMap[activeCampusKey] || DEFAULT_THEME_SELECTIONS;
    const updatedThemes = newCat.defaultPalette
      ? { ...currentThemes, [newCat.key]: newCat.defaultPalette }
      : currentThemes;

    if (newCat.defaultPalette) {
      setCampusThemesMap(prev => {
        const updatedMap = { ...prev, [activeCampusKey]: updatedThemes };
        try {
          localStorage.setItem('schedule_campus_theme_colors', JSON.stringify(updatedMap));
        } catch (err) {
          console.warn('Failed to save themes', err);
        }
        return updatedMap;
      });
    }

    persistThemesToBackend(updatedThemes, updatedList);
  };

  const handleRemoveCustomCategory = (categoryKey) => {
    const updatedList = customCategories.filter(c => c.key !== categoryKey);
    setCampusCustomCategoriesMap(prev => {
      const updatedMap = { ...prev, [activeCampusKey]: updatedList };
      try {
        localStorage.setItem('schedule_campus_custom_categories', JSON.stringify(updatedMap));
      } catch (err) {
        console.warn('Failed to remove custom category', err);
      }
      return updatedMap;
    });

    const currentThemes = campusThemesMap[activeCampusKey] || DEFAULT_THEME_SELECTIONS;
    const updatedThemes = { ...currentThemes };
    delete updatedThemes[categoryKey];

    setCampusThemesMap(prev => {
      const updatedMap = { ...prev, [activeCampusKey]: updatedThemes };
      try {
        localStorage.setItem('schedule_campus_theme_colors', JSON.stringify(updatedMap));
      } catch (err) {
        console.warn('Failed to delete custom theme', err);
      }
      return updatedMap;
    });

    persistThemesToBackend(updatedThemes, updatedList);
  };

  const handleResetColorThemes = () => {
    setCampusThemesMap(prev => {
      const updatedMap = { ...prev };
      delete updatedMap[activeCampusKey];
      try {
        localStorage.setItem('schedule_campus_theme_colors', JSON.stringify(updatedMap));
      } catch (err) {
        console.warn('Failed to reset themes', err);
      }
      return updatedMap;
    });
    persistThemesToBackend(DEFAULT_THEME_SELECTIONS, customCategories);
  };

  // Schedule assignments and teachers state (loads saved working draft if available)
  const [schedules, setSchedules] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);

  // Floating executive feedback toast
  const [scheduleToast, setScheduleToast] = useState(null);
  const toastTimeoutRef = useRef(null);

  const showScheduleToast = useCallback((message, type = 'info') => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    setScheduleToast({ message, type, id: Date.now() });
    toastTimeoutRef.current = setTimeout(() => {
      setScheduleToast(null);
    }, 4500);
  }, []);

  // Ref lock to prevent duplicate fetch of schedule assignments on re-render
  const lastScheduleFetchKeyRef = useRef(null);

  // Fetch Schedule Assignments (supports forceFetch to override draft / clean sheet mode)
  const fetchSchedules = useCallback(async (forceFetch = false) => {
    const weekStartIso = weekData?.days?.[0]?.dateString;
    const fetchLockKey = `${activeCampusId}_${weekStartIso}`;
    if (!forceFetch && lastScheduleFetchKeyRef.current === fetchLockKey) {
      return; // Already fetched for this campus and week!
    }
    lastScheduleFetchKeyRef.current = fetchLockKey;

    setIsLoading(true);
    setFetchError(null);
    try {
      const weekEndIso = weekData?.days?.[weekData?.days?.length - 1]?.dateString;
      const weekDraftKey = `schedule_draft_assignments_${activeCampusId || 'default'}_${weekStartIso || 'current'}`;

      let isThisWeekClean = false;
      try {
        const rawCleaned = localStorage.getItem(`schedule_cleaned_weeks_${activeCampusId || 'default'}`);
        if (rawCleaned) {
          const parsed = JSON.parse(rawCleaned);
          if (Array.isArray(parsed) && (parsed.includes('ALL_WEEKS_CLEANED') || (weekStartIso && parsed.includes(weekStartIso)))) {
            isThisWeekClean = true;
          }
        }
      } catch {
        // ignore
      }

      const shouldBeClean = forceFetch ? false : isThisWeekClean;

      // If clean sheet mode is active for this week and not force-fetching, keep sheet clean
      if (shouldBeClean) {
        setSchedules([]);
        setIsLoading(false);
        return;
      }

      // If NOT force-fetching, first attempt to load saved working draft from central database
      if (!forceFetch) {
        if (activeCampusId && weekStartIso) {
          try {
            const draftRes = await teacherService.getDraftSchedule({
              campus_id: activeCampusId,
              week_start: weekStartIso
            });

            if (draftRes?.success && draftRes?.has_draft) {
              if (draftRes.is_cleaned) {
                setSchedules([]);
              } else {
                const draftItems = Array.isArray(draftRes.schedules) ? draftRes.schedules : [];
                const validDraftItems = draftItems.filter(item => 
                  classMatchesDateRange(item, weekStartIso, weekEndIso, weekData?.days)
                );
                setSchedules(validDraftItems);
                try {
                  localStorage.setItem(weekDraftKey, JSON.stringify(validDraftItems));
                  if (Array.isArray(draftRes.removed_keys)) {
                    localStorage.setItem(`schedule_removed_assignments_${activeCampusId || 'default'}_${weekStartIso}`, JSON.stringify(draftRes.removed_keys));
                  }
                } catch {
                  // ignore
                }
              }

              setIsLoading(false);
              return;
            }
          } catch (draftErr) {
            console.warn('Failed to fetch draft from backend database, checking local fallback:', draftErr);
          }
        }

        // Local storage fallback for this specific week
        const savedDraftRaw = localStorage.getItem(weekDraftKey);
        if (savedDraftRaw) {
          try {
            const parsed = JSON.parse(savedDraftRaw);
            if (Array.isArray(parsed) && parsed.length > 0) {
              const validDraftItems = parsed.filter(item => 
                classMatchesDateRange(item, weekStartIso, weekEndIso, weekData?.days)
              );
              setSchedules(validDraftItems);
              setIsLoading(false);
              return;
            }
          } catch {
            // ignore parsing error and proceed with clean sheet
          }
        }

        // If no saved draft exists in DB or localStorage for this week yet and NOT force-fetching:
        // Keep this week clean and empty! Do NOT auto-fetch from database until user explicitly clicks "Auto Fetch".
        setSchedules([]);
        setIsLoading(false);
        return;
      }

      const params = {};
      if (activeCampusId) {
        params.campus_id = activeCampusId;
        params.campus_ids = activeCampusId;
      }
      params.role = 'all';
      params.status = 'active';
      params.active_only = true;
      if (weekStartIso) {
        params.start_date = weekStartIso;
        params.week_start = weekStartIso;
      }
      if (weekEndIso) {
        params.end_date = weekEndIso;
        params.week_end = weekEndIso;
      }

      const res = await teacherService.getScheduleAssignments(params);
      const baseSchedules = Array.isArray(res?.schedules) ? res.schedules : [];

      // Filter classes strictly for the currently selected week date range when auto-fetching
      const filteredForCurrentWeek = baseSchedules.filter(item => {
        return classMatchesDateRange(item, weekStartIso, weekEndIso, weekData?.days);
      });

      setSchedules(filteredForCurrentWeek);
      try {
        const weekDraftKey = `schedule_draft_assignments_${activeCampusId || 'default'}_${weekStartIso || 'current'}`;
        localStorage.setItem(weekDraftKey, JSON.stringify(filteredForCurrentWeek));
      } catch (err) {
        console.warn('Failed to cache draft schedules:', err);
      }

      // Persist auto-fetched working draft to central database
      if (activeCampusId && weekStartIso) {
        teacherService.saveDraftSchedule({
          campus_id: activeCampusId,
          week_start: weekStartIso,
          schedules: filteredForCurrentWeek,
          removed_keys: [],
          is_cleaned: false
        }).catch(err => console.warn('Failed to persist draft to database:', err));
      }

      // Master teacher resolution: extract teachers from schedule assignments response and classes
      const masterTeachersMap = new Map();

      (res?.teachers || []).forEach(t => {
        const id = String(t.teacher_id || t.admin_id || t.id);
        if (id && id !== 'undefined' && id !== 'null') {
          masterTeachersMap.set(id, {
            ...t,
            teacher_id: id,
            admin_id: id,
            id,
            name: t.name || t.admin_name || 'Instructor',
            admin_name: t.admin_name || t.name || 'Instructor',
            role: (t.role || 'teacher').toLowerCase(),
            email: t.email || t.admin_email || ''
          });
        }
      });

      filteredForCurrentWeek.forEach(item => {
        (item.teachers || []).forEach(t => {
          const id = String(t.teacher_id || t.admin_id || t.id);
          if (id && id !== 'undefined' && id !== 'null' && !masterTeachersMap.has(id)) {
            masterTeachersMap.set(id, {
              teacher_id: id,
              admin_id: id,
              id,
              name: t.name || t.admin_name || 'Instructor',
              admin_name: t.admin_name || t.name || 'Instructor',
              role: (t.role || 'teacher').toLowerCase(),
              email: t.email || t.admin_email || ''
            });
          }
        });
      });

      setTeachers(Array.from(masterTeachersMap.values()));
    } catch (err) {
      console.error('Failed to load schedule assignments:', err);
      setFetchError('Unable to load schedule data. Please check your network or try again.');
    } finally {
      setIsLoading(false);
    }
  }, [activeCampusId, weekData]);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!isAllowedAdmin) return;
    fetchSchedules();
  }, [fetchSchedules, isAllowedAdmin]);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Action 1: Clean Schedule Sheet for Current Week Only
  const handleCleanSheet = () => {
    if (scheduleViewMode === 'published') {
      handleSetViewMode('draft');
      showScheduleToast('Switched to Draft mode to clear week schedule.', 'info');
    }
    const weekStartIso = weekData?.days?.[0]?.dateString;
    const rangeLabel = weekData?.formattedRange ? ` for ${weekData.formattedRange}` : '';

    if (weekStartIso) {
      setCleanedWeeks(prev => {
        const next = new Set(prev);
        next.add(weekStartIso);
        try {
          localStorage.setItem(`schedule_cleaned_weeks_${activeCampusId || 'default'}`, JSON.stringify(Array.from(next)));
          localStorage.removeItem(`schedule_draft_assignments_${activeCampusId || 'default'}_${weekStartIso}`);
        } catch {
          // ignore
        }
        return next;
      });

      if (activeCampusId) {
        teacherService.saveDraftSchedule({
          campus_id: activeCampusId,
          week_start: weekStartIso,
          schedules: [],
          removed_keys: [],
          is_cleaned: true
        }).catch(err => console.warn('Failed to save clean week to database:', err));
      }
    }

    setSchedules([]);
    showScheduleToast(`Schedule${rangeLabel} is clean. Click "Auto Fetch" anytime to load active classes.`, 'info');
  };

  // Action 1B: Super Admin Only - Clean Entire Sheet Across All Weeks
  const handleCleanEntireSheet = () => {
    if (!isSuperAdmin) return;
    if (scheduleViewMode === 'published') {
      handleSetViewMode('draft');
      showScheduleToast('Switched to Draft mode to wipe entire schedule.', 'info');
    }
    try {
      localStorage.setItem(`schedule_sheet_is_clean_${activeCampusId || 'default'}`, 'true');
      const campusPrefix = `schedule_draft_assignments_${activeCampusId || 'default'}`;
      Object.keys(localStorage).forEach(k => {
        if (k.startsWith(campusPrefix)) {
          localStorage.removeItem(k);
        }
      });
      localStorage.setItem(`schedule_cleaned_weeks_${activeCampusId || 'default'}`, JSON.stringify(['ALL_WEEKS_CLEANED']));
    } catch {
      // ignore
    }

    if (activeCampusId) {
      teacherService.deleteDraftSchedule({ campus_id: activeCampusId })
        .catch(err => console.warn('Failed to clear drafts on database:', err));
    }

    setCleanedWeeks(new Set(['ALL_WEEKS_CLEANED']));
    setSchedules([]);
    showScheduleToast('Entire campus schedule sheet wiped clean across all weeks. (Super Admin)', 'info');
  };

  // Action 2: Auto Fetch Active Classes for Current Week
  const handleAutoFetch = async () => {
    const weekStartIso = weekData?.days?.[0]?.dateString;
    setCleanedWeeks(prev => {
      const next = new Set(prev);
      next.delete('ALL_WEEKS_CLEANED');
      if (weekStartIso) next.delete(weekStartIso);
      try {
        localStorage.setItem(`schedule_cleaned_weeks_${activeCampusId || 'default'}`, JSON.stringify(Array.from(next)));
        localStorage.setItem(`schedule_sheet_is_clean_${activeCampusId || 'default'}`, 'false');
      } catch {
        // ignore
      }
      return next;
    });

    try {
      if (weekStartIso) {
        localStorage.removeItem(`schedule_removed_assignments_${activeCampusId || 'default'}_${weekStartIso}`);
        localStorage.removeItem(`schedule_hidden_staff_${activeCampusId || 'default'}_${weekStartIso}`);
        localStorage.removeItem(`schedule_selected_staff_${activeCampusId || 'default'}_${weekStartIso}`);
      }
      localStorage.removeItem(`schedule_hidden_staff_${activeCampusId || 'default'}`);
      localStorage.removeItem(`schedule_staff_role_filter_${activeCampusId || 'default'}`);
    } catch {
      // ignore
    }
    handleSetViewMode('draft');
    try {
      localStorage.setItem(`schedule_view_mode_${activeCampusId || 'default'}`, 'draft');
    } catch {
      // ignore
    }
    await fetchSchedules(true);
    const rangeLabel = weekData?.formattedRange ? ` for ${weekData.formattedRange}` : '';
    showScheduleToast(`Active class assignments fetched from database into Draft${rangeLabel}.`, 'success');
  };

  // Action 3: Publish Current Draft Schedule to Database & Live View
  const handlePublishSchedule = async () => {
    try {
      setIsPublishing(true);
      const snapshot = Array.isArray(schedules) ? [...schedules] : [];
      const meta = {
        publishedAt: new Date().toISOString(),
        publishedBy: sessionStorage.getItem('userName') || 'Campus Admin',
        count: snapshot.length
      };

      // Also snapshot removed assignments so published view matches exact current draft removals
      let removedKeysArray = [];
      const removedKeysRaw = localStorage.getItem(`schedule_removed_assignments_${activeCampusId || 'default'}`);
      if (removedKeysRaw) {
        try {
          removedKeysArray = JSON.parse(removedKeysRaw);
          if (!Array.isArray(removedKeysArray)) removedKeysArray = [];
        } catch {
          removedKeysArray = [];
        }
        localStorage.setItem(`schedule_published_removed_assignments_${activeCampusId || 'default'}`, removedKeysRaw);
      } else {
        localStorage.removeItem(`schedule_published_removed_assignments_${activeCampusId || 'default'}`);
      }

      // Snapshot reassignments & instructor availability for published view
      const reassignRaw = localStorage.getItem(`schedule_reassignments_${activeCampusId || 'default'}`);
      if (reassignRaw) {
        localStorage.setItem(`schedule_published_reassignments_${activeCampusId || 'default'}`, reassignRaw);
      }
      const availRaw = localStorage.getItem(`schedule_instructor_availability_${activeCampusId || 'default'}`);
      if (availRaw) {
        localStorage.setItem(`schedule_published_instructor_availability_${activeCampusId || 'default'}`, availRaw);
      }

      localStorage.setItem(`schedule_published_assignments_${activeCampusId || 'default'}`, JSON.stringify(snapshot));
      localStorage.setItem(`schedule_published_meta_${activeCampusId || 'default'}`, JSON.stringify(meta));
      setPublishedSchedules(snapshot);
      setPublishedMeta(meta);

      // Persist to central database so ANY user across any browser / computer can access it
      if (activeCampusId) {
        await teacherService.publishSchedule({
          campus_id: activeCampusId,
          schedules: snapshot,
          removed_keys: removedKeysArray,
          published_meta: meta
        });
      }

      showScheduleToast(`Schedule successfully published! (${snapshot.length} classes live for everyone to access)`, 'success');
      handleSetViewMode('published');
    } catch (err) {
      console.error('Failed to publish schedule to database:', err);
      showScheduleToast('Failed to publish schedule to database. Please try again.', 'error');
    } finally {
      setIsPublishing(false);
    }
  };



  // Mode Switcher: Draft vs Published via separate URL routes (/schedule vs /published)
  const handleSetViewMode = useCallback((mode) => {
    try {
      localStorage.setItem(`schedule_view_mode_${activeCampusId || 'default'}`, mode);
    } catch {
      // ignore
    }

    const subPath = mode === 'published' ? 'published' : 'schedule';
    let targetPath;
    if (urlCampusId) {
      const cName = urlCampusName || 'campus';
      targetPath = `/${cName}/${urlCampusId}/${subPath}`;
    } else {
      targetPath = `/${subPath}`;
    }

    if (location.pathname !== targetPath) {
      navigate(targetPath);
    }
  }, [activeCampusId, urlCampusId, urlCampusName, location.pathname, navigate]);

  // Computed displayed schedules (either published live snapshot or working draft)
  const displayedSchedules = useMemo(() => {
    if (scheduleViewMode === 'published') {
      return publishedSchedules;
    }
    return isSheetClean ? [] : schedules;
  }, [scheduleViewMode, publishedSchedules, isSheetClean, schedules]);

  // Conflict calculation across displayed schedules for the current viewed week
  const conflictIds = useMemo(() => {
    return findInstructorConflicts(displayedSchedules, weekData?.days);
  }, [displayedSchedules, weekData?.days]);

  // Sidebar availability breakdown
  const availabilityStats = useMemo(() => {
    const weekStartIso = weekData?.days?.[0]?.dateString;
    const weekEndIso = weekData?.days?.[weekData?.days?.length - 1]?.dateString;
    const activeWeekClasses = displayedSchedules.filter(s => {
      if (!isClassActive(s)) return false;
      if (weekStartIso && weekEndIso) {
        return classMatchesDateRange(s, weekStartIso, weekEndIso, weekData?.days);
      }
      return true;
    });

    const conflict = conflictIds.size;
    const busy = activeWeekClasses.filter(s => s.is_assigned).length;
    const available = Math.max(0, teachers.length - busy);
    const unavailable = Math.max(0, Math.floor(teachers.length * 0.15));
    const training = activeWeekClasses.filter(s => {
      const title = (s.name || s.title || '').toLowerCase();
      return title.includes('training');
    }).length;

    return {
      available,
      busy,
      unavailable,
      training,
      conflict
    };
  }, [teachers, displayedSchedules, conflictIds, weekData]);

  // Unassigned classes for the right sidebar (active only for this week)
  const unassignedClasses = useMemo(() => {
    const weekStartIso = weekData?.days?.[0]?.dateString;
    const weekEndIso = weekData?.days?.[weekData?.days?.length - 1]?.dateString;
    return displayedSchedules.filter(s => {
      if (!isClassActive(s)) return false;
      if (weekStartIso && weekEndIso && !classMatchesDateRange(s, weekStartIso, weekEndIso, weekData?.days)) {
        return false;
      }
      return !s.is_assigned || (s.teachers || []).length === 0;
    });
  }, [displayedSchedules, weekData]);

  // Program classes counts for sidebar (strictly active for this week)
  const programCounts = useMemo(() => {
    let camp = 0;
    let belt = 0;
    let partner = 0;
    let makeup = 0;
    const customCounts = {};
    (customCategories || []).forEach(cat => {
      customCounts[cat.key] = 0;
    });

    const weekStartIso = weekData?.days?.[0]?.dateString;
    const weekEndIso = weekData?.days?.[weekData?.days?.length - 1]?.dateString;

    (displayedSchedules || []).forEach(s => {
      if (!isClassActive(s)) return;
      if (weekStartIso && weekEndIso && !classMatchesDateRange(s, weekStartIso, weekEndIso, weekData?.days)) {
        return;
      }
      const key = (s.program_key || s.program_type || '').toLowerCase();
      const title = (s.name || s.title || '').toLowerCase();
      const details = (s.details || '').toLowerCase();

      const isMakeup = Boolean(
        s.is_makeup ||
        s.isMakeup ||
        s.makeup_id ||
        s.makeup_date ||
        (s.class_type || '').toLowerCase() === 'makeup' ||
        key === 'makeup' ||
        key.includes('makeup') ||
        key.includes('make-up') ||
        title.includes('makeup') ||
        title.includes('make-up') ||
        details.includes('makeup') ||
        details.includes('make-up')
      );

      // Check if matches custom category
      const matchedCat = (customCategories || []).find(cat => {
        const catKey = cat.key.toLowerCase();
        return key.includes(catKey) || title.includes(catKey);
      });

      if (matchedCat) {
        customCounts[matchedCat.key] = (customCounts[matchedCat.key] || 0) + 1;
      } else if (isMakeup) {
        makeup++;
      } else if (key.includes('camp') || title.includes('camp')) {
        camp++;
      } else if (key.includes('partner') || title.includes('partner')) {
        partner++;
      } else {
        belt++;
      }
    });

    return { camp, belt, partner, makeup, ...customCounts };
  }, [displayedSchedules, customCategories, weekData]);

  // Schedules filtered by status if unassigned view requested (strictly active classes only for currently viewed week)
  const filteredSchedules = useMemo(() => {
    if (isSheetClean && scheduleViewMode !== 'published') return [];
    const weekStartIso = weekData?.days?.[0]?.dateString;
    const weekEndIso = weekData?.days?.[weekData?.days?.length - 1]?.dateString;
    const activeOnly = displayedSchedules.filter(item => {
      if (!isClassActive(item)) return false;
      if (weekStartIso && weekEndIso) {
        return classMatchesDateRange(item, weekStartIso, weekEndIso, weekData?.days);
      }
      return true;
    });
    if (statusFilter === 'unassigned') {
      return activeOnly.filter(item => !item.is_assigned || (item.teachers || []).length === 0);
    }
    return activeOnly;
  }, [displayedSchedules, statusFilter, isSheetClean, scheduleViewMode, weekData]);


  const saveDraftTimeoutRef = useRef(null);

  const persistDraftToBackend = useCallback((weekStart, scheduleItems) => {
    if (!activeCampusId || !weekStart) return;
    if (saveDraftTimeoutRef.current) {
      clearTimeout(saveDraftTimeoutRef.current);
    }
    saveDraftTimeoutRef.current = setTimeout(async () => {
      try {
        let removedKeys = [];
        try {
          const rawRem = localStorage.getItem(`schedule_removed_assignments_${activeCampusId || 'default'}_${weekStart}`);
          if (rawRem) removedKeys = JSON.parse(rawRem) || [];
        } catch {
          removedKeys = [];
        }
        await teacherService.saveDraftSchedule({
          campus_id: activeCampusId,
          week_start: weekStart,
          schedules: scheduleItems,
          removed_keys: removedKeys,
          is_cleaned: false
        });
      } catch (err) {
        console.warn('Failed to persist draft schedule to backend database:', err);
      }
    }, 400);
  }, [activeCampusId]);

  const handleUpdateScheduleItem = useCallback((updatedClass) => {
    if (!updatedClass) return;
    const cid = String(updatedClass.class_id || updatedClass.id);
    const weekStartIso = weekData?.days?.[0]?.dateString;
    const weekDraftKey = `schedule_draft_assignments_${activeCampusId || 'default'}_${weekStartIso || 'current'}`;

    setSchedules(prev => {
      let found = false;
      const next = prev.map(item => {
        if (String(item.class_id || item.id) === cid) {
          found = true;
          return { ...item, ...updatedClass };
        }
        return item;
      });
      if (!found) {
        next.push(updatedClass);
      }
      try {
        localStorage.setItem(weekDraftKey, JSON.stringify(next));
      } catch (err) {
        console.warn('Failed to save updated class to draft:', err);
      }

      if (weekStartIso) {
        persistDraftToBackend(weekStartIso, next);
      }

      return next;
    });
  }, [activeCampusId, weekData, persistDraftToBackend]);

  const handleSelectTeacher = (teacher) => {
    const tid = teacher ? String(teacher.teacher_id || teacher.admin_id || teacher.id) : null;
    const params = new URLSearchParams(location.search);
    params.set('view', 'instructor');
    if (tid) {
      params.set('instructorId', tid);
    }
    navigate({ search: `?${params.toString()}` });
  };

  const handleBackToGrid = () => {
    const params = new URLSearchParams(location.search);
    params.delete('view');
    params.delete('instructorId');
    const searchStr = params.toString();
    navigate({ search: searchStr ? `?${searchStr}` : '' });
  };

  // View Layout Mode: 'vertical_stream' (Vertical Day Order) vs 'horizontal_stream' (Horizontal Day Order) vs 'matrix' (Full Week Grid)
  const [scheduleLayoutMode, setScheduleLayoutMode] = useState(() => {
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

  // Saved preference for Day Order scroll direction ('vertical_stream' or 'horizontal_stream')
  const preferredStreamDirection = useMemo(() => {
    try {
      const saved = localStorage.getItem('schedule_day_order_scroll_direction');
      if (saved === 'horizontal_stream' || saved === 'vertical_stream') {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'vertical_stream';
  }, []);

  const handleSelectDayOrder = () => {
    const targetMode = preferredStreamDirection || 'vertical_stream';
    setScheduleLayoutMode(targetMode);
    try {
      localStorage.setItem('schedule_layout_mode', targetMode);
    } catch {
      // ignore
    }
  };

  const handleSelectFullGrid = () => {
    setScheduleLayoutMode('matrix');
    try {
      localStorage.setItem('schedule_layout_mode', 'matrix');
    } catch {
      // ignore
    }
  };

  if (!isAllowedAdmin) {
    const cName = urlCampusName || 'campus';
    const redirectUrl = urlCampusId ? `/${cName}/${urlCampusId}/dashboard` : '/dashboard';
    return <Navigate to={redirectUrl} replace />;
  }

  return (
    <div className="space-y-2 w-full pb-2 mb-2">
      {/* 1. Page Header with Campus, View Switcher, and Sidebar Toggle */}
      <ScheduleHeader activeCampusName={activeCampusName}>
        <div className="flex flex-wrap items-center gap-2">
          {/* Schedule Mode Switcher: Draft vs Published (Executive Luminous Design) */}
          <div className="h-9.5 inline-flex items-center bg-slate-100/90 p-1 rounded-2xl border border-slate-200/90 shadow-2xs shrink-0 select-none backdrop-blur-sm">
            {/* Draft Mode Button */}
            <button
              type="button"
              onClick={() => handleSetViewMode('draft')}
              title="Draft Mode: Edit schedule, assign instructors, manage working draft"
              className={`h-7.5 flex items-center gap-1.5 px-3 rounded-xl transition-all cursor-pointer text-xs ${
                scheduleViewMode === 'draft'
                  ? 'bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-600 text-white shadow-xs shadow-blue-500/30 font-black ring-1 ring-blue-500/20 active:scale-95'
                  : 'text-slate-600 hover:text-blue-700 hover:bg-white/70 font-bold'
              }`}
            >
              <FileEdit className={`w-3.5 h-3.5 ${scheduleViewMode === 'draft' ? 'text-white' : 'text-slate-400 group-hover:text-blue-600'}`} />
              <span>Draft</span>
              {scheduleViewMode === 'draft' ? (
                <span className="w-1.5 h-1.5 rounded-full bg-white shadow-xs shrink-0 animate-pulse" />
              ) : null}
            </button>

            {/* Published Mode Button */}
            <button
              type="button"
              onClick={() => handleSetViewMode('published')}
              title="Published Mode: View the live snapshot accessed by instructors and parents"
              className={`h-7.5 flex items-center gap-1.5 px-3 rounded-xl transition-all cursor-pointer text-xs ${
                scheduleViewMode === 'published'
                  ? 'bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600 text-white shadow-xs shadow-emerald-500/30 font-black ring-1 ring-emerald-500/20 active:scale-95'
                  : 'text-slate-600 hover:text-emerald-700 hover:bg-white/70 font-bold'
              }`}
            >
              <Globe className={`w-3.5 h-3.5 ${scheduleViewMode === 'published' ? 'text-white' : 'text-slate-400 group-hover:text-emerald-600'}`} />
              <span>Published</span>
              {scheduleViewMode === 'published' ? (
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-200 opacity-80" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-white shadow-xs" />
                </span>
              ) : publishedMeta ? (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-xs shrink-0" title="Live schedule is active" />
              ) : null}
            </button>
          </div>

          {/* Day Order vs Full Grid Switcher */}
          <div className="h-9.5 inline-flex items-center bg-slate-100/90 p-1 rounded-2xl border border-slate-200/90 shadow-2xs shrink-0 select-none backdrop-blur-sm">
            {/* Day Order Button */}
            <button
              type="button"
              onClick={handleSelectDayOrder}
              title="Day Order: View schedule day by day showing only assigned instructors for each day"
              className={`h-7.5 flex items-center gap-1.5 px-3 rounded-xl transition-all cursor-pointer text-xs ${
                scheduleLayoutMode !== 'matrix'
                  ? 'bg-white text-slate-900 shadow-xs font-black ring-1 ring-slate-900/5 active:scale-95'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/70 font-bold'
              }`}
            >
              <Calendar className={`w-3.5 h-3.5 ${scheduleLayoutMode !== 'matrix' ? 'text-blue-600' : 'text-slate-400'}`} />
              <span>Day Order</span>
            </button>

            {/* Full Grid Button */}
            <button
              type="button"
              onClick={handleSelectFullGrid}
              title="Full Grid: Show all campus instructors across all days in one unified matrix"
              className={`h-7.5 flex items-center gap-1.5 px-3 rounded-xl transition-all cursor-pointer text-xs ${
                scheduleLayoutMode === 'matrix'
                  ? 'bg-white text-slate-900 shadow-xs font-black ring-1 ring-slate-900/5 active:scale-95'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/70 font-bold'
              }`}
            >
              <LayoutGrid className={`w-3.5 h-3.5 ${scheduleLayoutMode === 'matrix' ? 'text-blue-600' : 'text-slate-400'}`} />
              <span>Full Grid</span>
            </button>
          </div>

          {/* Right Sidebar Panel Toggle */}
          <button
            type="button"
            onClick={toggleRightPanel}
            title={isRightPanelOpen ? "Close / Collapse Sidebar" : "Open / Expand Sidebar"}
            className={`h-9.5 px-2.5 rounded-2xl border text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs active:scale-95 ${
              isRightPanelOpen 
                ? 'bg-slate-900 text-white border-slate-900 shadow-xs' 
                : 'bg-white hover:bg-slate-50 text-slate-700 hover:text-blue-600 border-slate-200/90'
            }`}
          >
            {isRightPanelOpen ? (
              <PanelRightClose className="w-4 h-4" />
            ) : (
              <PanelRightOpen className="w-4 h-4" />
            )}
          </button>
        </div>
      </ScheduleHeader>

      {/* Error Banner */}
      {fetchError && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center justify-between text-xs text-rose-800">
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{fetchError}</span>
          </div>
          <button
            onClick={() => fetchSchedules(true)}
            className="px-3 py-1 bg-rose-600 text-white font-bold rounded-xl hover:bg-rose-700 transition-colors shadow-xs cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Skeleton Loading State (Screen Load Wireframe Shimmer) */}
      {isLoading ? (
        <ScheduleGridSkeleton isRightPanelOpen={isRightPanelOpen} />
      ) : (
        /* Main Scheduling Workspace + Right Sidebar Panel */
        <div className="flex flex-col lg:flex-row gap-3 items-start">
          {/* Main Scheduling View */}
          <div className="flex-1 min-w-0 space-y-3">
            {currentView === 'grid' && (
              <WeeklyScheduleGrid
                key={`${activeCampusId || 'default'}_${currentWeekStartIso || 'current'}_${scheduleViewMode}`}
                teachers={teachers}
                backendScheduleSettings={backendScheduleSettings}
                schedules={filteredSchedules}
                weekDays={weekData.days}
                activeCampusId={activeCampusId}
                activeCampusName={activeCampusName}
                selectedDate={selectedDate}
                onDateSelect={handleDateChange}
                onSelectTeacher={handleSelectTeacher}
                onUpdateScheduleItem={handleUpdateScheduleItem}
                onReloadInstructors={() => {
                  const weekStartIso = weekData?.days?.[0]?.dateString;
                  if (weekStartIso) {
                    setCleanedWeeks(prev => {
                      const next = new Set(prev);
                      next.delete(weekStartIso);
                      try {
                        localStorage.setItem(`schedule_cleaned_weeks_${activeCampusId || 'default'}`, JSON.stringify(Array.from(next)));
                      } catch {
                        // ignore
                      }
                      return next;
                    });
                  }
                  fetchSchedules(true);
                }}
                colorThemes={colorThemes}
                isPublishedView={scheduleViewMode === 'published'}
                onSwitchToDraft={() => handleSetViewMode('draft')}
                pinnedStatus={pinnedStatus}
                pinnedStatuses={pinnedStatuses}
                onSelectActiveStamp={handleSelectActiveStamp}
                onTogglePinStatus={handleTogglePinStatus}
                customCategories={customCategories}
                scheduleLayoutMode={scheduleLayoutMode}
                setScheduleLayoutMode={setScheduleLayoutMode}
                preferredStreamDirection={preferredStreamDirection}
              />
            )}

            {currentView === 'instructor' && (
              <InstructorView
                teachers={teachers}
                schedules={filteredSchedules}
                colorThemes={colorThemes}
                initialInstructorId={selectedInstructorId}
                onInstructorChange={(id) => {
                  const params = new URLSearchParams(location.search);
                  params.set('view', 'instructor');
                  params.set('instructorId', id);
                  navigate({ search: `?${params.toString()}` }, { replace: true });
                }}
                onBackToGrid={handleBackToGrid}
                activeCampusName={activeCampusName}
              />
            )}

            {currentView === 'list' && (
              <ClassListView
                schedules={filteredSchedules}
                conflictIds={conflictIds}
                colorThemes={colorThemes}
              />
            )}

          </div>

          {/* Right Information Panel (Collapsible: Expand/Collapse) */}
          <div className={`transition-all duration-300 ease-in-out shrink-0 ${
            isRightPanelOpen 
              ? 'w-full lg:w-[260px] xl:w-[270px]' 
              : 'w-auto'
          }`}>
            <div className="sticky top-2 max-h-[calc(100vh-76px)] overflow-y-auto custom-scrollbar pr-0.5">
              {isRightPanelOpen ? (
                <RightSidebarPanel
                  selectedDate={selectedDate}
                  onDateSelect={handleDateChange}
                  weekDays={weekData.days}
                  availabilityStats={availabilityStats}
                  programCounts={programCounts}
                  colorThemes={colorThemes}
                  customCategories={customCategories}
                  onAddCustomCategory={handleAddCustomCategory}
                  onRemoveCustomCategory={handleRemoveCustomCategory}
                  onUpdateColorTheme={handleUpdateColorTheme}
                  onResetColorThemes={handleResetColorThemes}
                  onClosePanel={() => {
                    setIsRightPanelOpen(false);
                  }}
                  onCleanSheet={handleCleanSheet}
                  onCleanEntireSheet={handleCleanEntireSheet}
                  isSuperAdmin={isSuperAdmin}
                  onAutoFetch={handleAutoFetch}
                  isSheetClean={isSheetClean}
                  isLoading={isLoading}
                  onPublishSchedule={handlePublishSchedule}
                  isPublishing={isPublishing}
                  scheduleViewMode={scheduleViewMode}
                  onToggleViewMode={handleSetViewMode}
                  publishedMeta={publishedMeta}
                  pinnedStatus={pinnedStatus}
                  pinnedStatuses={pinnedStatuses}
                  onTogglePinStatus={handleTogglePinStatus}
                />
              ) : (
                /* Collapsed Slim Sidebar Strip - High-End Vertical Command Dock */
                <div className="flex flex-col items-center gap-2 py-2 px-1 bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md transition-all select-none w-[44px]">
                  {/* Action 1: Publish Schedule Button (Vertical) */}
                  <button
                    type="button"
                    onClick={handlePublishSchedule}
                    disabled={isPublishing}
                    title={scheduleViewMode === 'published' ? "Update Published Schedule - Re-save and update live schedule" : "Publish Schedule - Store & set this schedule live for all viewers"}
                    className="w-full flex flex-col items-center gap-1.5 py-3 px-1 rounded-xl bg-gradient-to-b from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-800 text-white shadow-xs shadow-emerald-300/40 active:scale-95 transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed group"
                  >
                    <UploadCloud className="w-3.5 h-3.5 shrink-0 text-white group-hover:scale-110 transition-transform" />
                    <span className="[writing-mode:vertical-lr] rotate-180 text-[9.5px] font-black uppercase tracking-wider text-white whitespace-nowrap">
                      {isPublishing ? 'Publishing' : scheduleViewMode === 'published' ? 'Update' : 'Publish'}
                    </span>
                  </button>

                  {/* Action 2: Auto Fetch Button (Vertical) */}
                  <button
                    type="button"
                    onClick={handleAutoFetch}
                    disabled={isLoading}
                    title="Auto Fetch - Automatically load active classes from database"
                    className="w-full flex flex-col items-center gap-1.5 py-3 px-1 rounded-xl bg-gradient-to-b from-[#1865F2] to-blue-700 hover:from-blue-600 hover:to-blue-800 text-white shadow-xs shadow-blue-300/40 active:scale-95 transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed group"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 shrink-0 text-white ${isLoading ? 'animate-spin' : 'group-hover:rotate-180 transition-transform duration-500'}`} />
                    <span className="[writing-mode:vertical-lr] rotate-180 text-[9.5px] font-black uppercase tracking-wider text-white whitespace-nowrap">
                      {isLoading ? 'Fetching' : 'Auto Fetch'}
                    </span>
                  </button>

                  {/* Action 3: Clean Current Week Button (Vertical) */}
                  <button
                    type="button"
                    onClick={handleCleanSheet}
                    title={isSheetClean ? "Schedule is clean for this week ✨" : `Clean Week - Clear all class blocks for ${weekData.formattedRange || 'this week'}`}
                    className={`w-full flex flex-col items-center gap-1.5 py-3 px-1 rounded-xl border active:scale-95 transition-all cursor-pointer group ${
                      isSheetClean
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300 ring-1 ring-emerald-400/20 shadow-2xs'
                        : 'bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-600 border-slate-200/90 hover:border-rose-200 shadow-2xs'
                    }`}
                  >
                    {isSheetClean ? (
                      <Check className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
                    ) : (
                      <Eraser className="w-3.5 h-3.5 shrink-0 text-slate-500 group-hover:text-rose-500 transition-colors" />
                    )}
                    <span className={`[writing-mode:vertical-lr] rotate-180 text-[9.5px] font-extrabold uppercase tracking-wider whitespace-nowrap ${
                      isSheetClean ? 'text-emerald-700' : 'text-slate-600 group-hover:text-rose-600'
                    }`}>
                      {isSheetClean ? 'Week Clean ✨' : 'Clean Week'}
                    </span>
                  </button>

                  {/* Action 4: Super Admin Only - Entire Clean Across All Weeks */}
                  {isSuperAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm('Super Admin Action: Are you sure you want to clean the entire schedule sheet across ALL weeks? This clears all cached draft classes.')) {
                          handleCleanEntireSheet();
                        }
                      }}
                      title="Super Admin Only: Entire Clean (wipes entire sheet across all weeks)"
                      className="w-full flex flex-col items-center gap-1 py-2.5 px-1 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 shadow-2xs active:scale-95 transition-all cursor-pointer group"
                    >
                      <Trash2 className="w-3.5 h-3.5 shrink-0 text-rose-600 group-hover:scale-110 transition-transform" />
                      <span className="[writing-mode:vertical-lr] rotate-180 text-[8.5px] font-black uppercase tracking-wider text-rose-700 whitespace-nowrap">
                        Entire Clean
                      </span>
                    </button>
                  )}

                  {/* Divider */}
                  <div className="w-5 h-px bg-slate-200/90 my-0.5" />

                  {/* Action 3: Expand Sidebar & Calendar Trigger with Date Range */}
                  <button
                    type="button"
                    onClick={() => {
                      setIsRightPanelOpen(true);
                    }}
                    title={`Expand Sidebar & Tools • ${weekData.formattedRange || 'Week Schedule'}`}
                    className="w-full flex flex-col items-center gap-2 py-2 px-1 text-slate-600 hover:text-blue-600 hover:bg-blue-50/70 rounded-xl transition-all cursor-pointer group"
                  >
                    <PanelRightOpen className="w-4 h-4 text-slate-400 group-hover:text-blue-600 transition-colors" />
                    <span className="text-[9.5px] font-extrabold uppercase tracking-wider [writing-mode:vertical-lr] rotate-180 text-slate-500 group-hover:text-blue-600 whitespace-nowrap select-none transition-colors py-1">
                      {weekData.formattedRange ? weekData.formattedRange.replace(' - ', ' – ') : 'Date Range'}
                    </span>
                    {unassignedClasses.length > 0 && (
                      <span 
                        title={`${unassignedClasses.length} unassigned class${unassignedClasses.length > 1 ? 'es' : ''}`}
                        className="w-4.5 h-4.5 rounded-full bg-amber-500 text-white text-[9px] font-black flex items-center justify-center shadow-2xs shrink-0"
                      >
                        {unassignedClasses.length}
                      </span>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Action Feedback Toast */}
      {scheduleToast && (
        <div className="fixed bottom-6 right-6 z-[9999] max-w-sm bg-white border border-slate-200/90 rounded-2xl shadow-[0_12px_36px_-6px_rgba(16,42,67,0.16)] p-3.5 flex items-center justify-between gap-3 animate-slide-up pointer-events-auto">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 shadow-2xs ${
              scheduleToast.type === 'success' 
                ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' 
                : 'bg-blue-50 text-blue-600 border border-blue-200'
            }`}>
              {scheduleToast.type === 'success' ? <Check className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
            </div>
            <p className="text-xs font-bold text-slate-800 leading-snug truncate">
              {scheduleToast.message}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setScheduleToast(null)}
            title="Dismiss notification"
            className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
