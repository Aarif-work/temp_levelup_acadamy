import { useState, useMemo, useRef, useEffect } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  ChevronDown, 
  PanelRightClose,
  Palette,
  RotateCcw,
  Check,
  X,
  Plus,
  Trash2,
  Pipette,
  Eraser,
  RefreshCw,
  UploadCloud,
  Pin
} from 'lucide-react';
import { 
  AVAILABLE_COLOR_PALETTES,
  DEFAULT_THEME_SELECTIONS,
  getPaletteById,
  formatLocalDateString
} from '../utils/scheduleUtils';

export default function RightSidebarPanel({
  selectedDate,
  onDateSelect,
  weekDays = [],
  availabilityStats = {
    available: 0,
    busy: 0,
    unavailable: 0,
    training: 0,
    conflict: 0
  },
  programCounts = {
    camp: 0,
    belt: 0,
    partner: 0
  },
  colorThemes = DEFAULT_THEME_SELECTIONS,
  customCategories = [],
  onAddCustomCategory,
  onRemoveCustomCategory,
  onUpdateColorTheme,
  onResetColorThemes,
  onClosePanel,
  onCleanSheet,
  onCleanEntireSheet,
  isSuperAdmin = false,
  onAutoFetch,
  isSheetClean = false,
  isLoading = false,
  onPublishSchedule,
  isPublishing = false,
  scheduleViewMode = 'draft',
  onToggleViewMode,
  publishedMeta = null,
  pinnedStatus = 'available',
  pinnedStatuses = [],
  onTogglePinStatus
}) {
  const [calendarMonth, setCalendarMonth] = useState(() => new Date(selectedDate || new Date()));
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState('#8B5CF6'); // Purple default
  const [customHexInput, setCustomHexInput] = useState('#3B82F6');

  // Track previous selectedDate to detect prop changes and sync calendar month
  const [prevSelectedDate, setPrevSelectedDate] = useState(selectedDate);
  if (prevSelectedDate !== selectedDate) {
    setPrevSelectedDate(selectedDate);
    const d = selectedDate ? new Date(selectedDate) : new Date();
    setCalendarMonth(!isNaN(d.getTime()) ? d : new Date());
  }

  const [activePickerKey, setActivePickerKey] = useState(null);
  const pickerRef = useRef(null);

  // Close picker on click outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (pickerRef.current && !pickerRef.current.contains(event.target)) {
        setActivePickerKey(null);
      }
    }
    if (activePickerKey) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [activePickerKey]);

  // Mini calendar matrix computation
  const calendarData = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();

    const firstDayIndex = new Date(year, month, 1).getDay(); // 0 is Sunday
    const totalDaysInMonth = new Date(year, month + 1, 0).getDate();

    const monthLabel = calendarMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

    // Days grid
    const days = [];
    for (let i = 0; i < firstDayIndex; i++) {
      days.push(null);
    }
    for (let d = 1; d <= totalDaysInMonth; d++) {
      days.push(new Date(year, month, d));
    }

    return { monthLabel, days };
  }, [calendarMonth]);

  const handlePrevMonth = () => {
    setCalendarMonth(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCalendarMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  // Check if a date belongs to currently selected week
  const isDateInActiveWeek = (date) => {
    if (!date) return false;
    const dateStr = formatLocalDateString(date);
    return weekDays.some(w => w.dateString === dateStr);
  };

  const isSelectedDate = (date) => {
    if (!date || !selectedDate) return false;
    return date.toDateString() === selectedDate.toDateString();
  };

  const themeItems = useMemo(() => [
    {
      group: 'Programs',
      items: [
        { key: 'camp', label: 'Camp', count: programCounts?.camp ?? 0, defaultPalette: 'cyan_sky' },
        { key: 'belt', label: 'Belt Program', count: programCounts?.belt ?? 0, defaultPalette: 'yellow_amber' },
        { key: 'new_change', label: 'Instructor Change (Sub)', defaultPalette: 'orange_coral' },
        { key: 'partner', label: 'Partnership', count: programCounts?.partner ?? 0, defaultPalette: 'teal_mint' },
        { key: 'makeup', label: 'Makeup Lesson', count: programCounts?.makeup ?? 0, defaultPalette: 'orange_coral' },
        ...(customCategories || []).map(cat => ({
          key: cat.key,
          label: cat.label,
          count: programCounts?.[cat.key] ?? 0,
          defaultPalette: cat.defaultPalette || cat.colorHex || 'purple_royal',
          isCustom: true
        }))
      ]
    },
    {
      group: 'Instructor Availability',
      items: [
        { key: 'available', label: 'Available', count: availabilityStats?.available ?? 0, defaultPalette: 'emerald_green' },
        { key: 'busy', label: 'Busy / Assigned', count: availabilityStats?.busy ?? 0, defaultPalette: 'orange_coral' },
        { key: 'unavailable', label: 'Unavailable', count: availabilityStats?.unavailable ?? 0, defaultPalette: 'slate_gray' },
        { key: 'training', label: 'Training', count: availabilityStats?.training ?? 0, defaultPalette: 'lime_fresh' },
        { 
          key: 'conflict', 
          label: 'Conflict', 
          count: availabilityStats?.conflict ?? 0, 
          countColor: (availabilityStats?.conflict > 0) ? 'text-rose-600' : 'text-slate-900',
          defaultPalette: 'crimson_red' 
        }
      ]
    }
  ], [programCounts, availabilityStats, customCategories]);

  const handleCreateCategory = (e) => {
    e.preventDefault();
    const trimmed = newCatName.trim();
    if (!trimmed) return;

    const key = trimmed.toLowerCase().replace(/[^a-z0-9]/g, '_');
    const newCategory = {
      id: `custom_cat_${Date.now()}`,
      key,
      label: trimmed,
      defaultPalette: newCatColor,
      colorHex: newCatColor
    };

    if (onAddCustomCategory) {
      onAddCustomCategory(newCategory);
    }
    setNewCatName('');
    setIsAddingCategory(false);
  };

  const activeItemConfig = useMemo(() => {
    if (!activePickerKey) return null;
    for (const group of themeItems) {
      const found = group.items.find(i => i.key === activePickerKey);
      if (found) return found;
    }
    return null;
  }, [activePickerKey, themeItems]);

  const activeCurrentPalette = activeItemConfig 
    ? getPaletteById(colorThemes?.[activePickerKey] || activeItemConfig.defaultPalette)
    : null;

  return (
    <div className="space-y-2.5">
      {/* Top Header Bar with Close / Collapse button */}
      {onClosePanel && (
        <div className="flex items-center justify-between px-1 text-slate-500">
          <span className="text-[10.5px] font-black uppercase tracking-wider text-slate-400">
            Sidebar Tools
          </span>
          <button
            type="button"
            onClick={onClosePanel}
            title="Collapse / Close Sidebar"
            className="flex items-center gap-1 px-1.5 py-0.5 text-[10.5px] font-bold text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 rounded-md transition-colors cursor-pointer"
          >
            <span>Close</span>
            <PanelRightClose className="w-3.5 h-3.5 text-slate-500" />
          </button>
        </div>
      )}

      {/* Schedule Mode & Publish Action */}
      {onPublishSchedule && (
        <div className="space-y-1.5 p-2 bg-slate-50/90 rounded-xl border border-slate-200/80">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">
              Schedule Mode
            </span>
            {onToggleViewMode && (
              <div className="flex items-center p-0.5 bg-slate-200/80 rounded-lg text-[10px] font-bold">
                <button
                  type="button"
                  onClick={() => onToggleViewMode('draft')}
                  className={`px-1.5 py-0.5 rounded-md transition-all cursor-pointer ${
                    scheduleViewMode === 'draft' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Draft
                </button>
                <button
                  type="button"
                  onClick={() => onToggleViewMode('published')}
                  className={`px-1.5 py-0.5 rounded-md transition-all cursor-pointer ${
                    scheduleViewMode === 'published' ? 'bg-emerald-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Published
                </button>
              </div>
            )}
          </div>

          {scheduleViewMode === 'draft' ? (
            <button
              type="button"
              onClick={onPublishSchedule}
              disabled={isPublishing}
              className="w-full py-2 px-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-black transition-all flex items-center justify-center gap-1.5 shadow-xs shadow-emerald-200 active:scale-95 cursor-pointer disabled:opacity-60"
            >
              <UploadCloud className="w-4 h-4 shrink-0" />
              <span>{isPublishing ? 'Publishing...' : 'Publish Schedule'}</span>
            </button>
          ) : (
            <div className="flex items-center justify-between text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1.5 rounded-lg border border-emerald-200">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                Live Published
              </span>
              {publishedMeta?.publishedAt && (
                <span className="text-[9.5px] font-medium text-emerald-600">
                  {new Date(publishedMeta.publishedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Quick Sheet Actions */}
      {(onAutoFetch || onCleanSheet || (isSuperAdmin && onCleanEntireSheet)) && (
        <div className="space-y-1.5">
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100/70 rounded-xl border border-slate-200/80">
            {onCleanSheet && (
              <button
                type="button"
                onClick={onCleanSheet}
                title="Clean Week - Clear all class blocks for this week"
                className={`px-2 py-1.5 rounded-lg border text-[11px] font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-2xs active:scale-95 ${
                  isSheetClean
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-300 ring-1 ring-emerald-400/20'
                    : 'bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-600 border-slate-200/90 hover:border-rose-200'
                }`}
              >
                <Eraser className={`w-3.5 h-3.5 shrink-0 ${isSheetClean ? 'text-emerald-600' : 'text-slate-500'}`} />
                <span className="truncate">{isSheetClean ? 'Week Clean ✨' : 'Clean Week'}</span>
              </button>
            )}

            {onAutoFetch && (
              <button
                type="button"
                onClick={onAutoFetch}
                disabled={isLoading}
                title="Auto Fetch - Automatically fetch and populate active classes for this week"
                className="px-2 py-1.5 rounded-lg border border-blue-600 bg-[#1865F2] hover:bg-blue-700 active:scale-95 text-white text-[11px] font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-xs shadow-blue-200 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${isLoading ? 'animate-spin' : ''}`} />
                <span className="truncate">{isLoading ? 'Fetching...' : 'Auto Fetch'}</span>
              </button>
            )}
          </div>

          {/* Super Admin Only: Clean Entire Sheet (All Weeks) */}
          {isSuperAdmin && onCleanEntireSheet && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Super Admin Action: Are you sure you want to clean the entire schedule sheet across ALL weeks? This clears all cached draft classes.')) {
                  onCleanEntireSheet();
                }
              }}
              title="Super Admin Only: Wipe all class blocks across all weeks for this campus"
              className="w-full py-1.5 px-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[10.5px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-2xs active:scale-95"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-600 shrink-0" />
              <span>Entire Clean (Super Admin)</span>
            </button>
          )}
        </div>
      )}

      {/* SECTION A: MINI CALENDAR */}
      <div className="bg-white rounded-xl p-2.5 border border-slate-200/80 shadow-xs space-y-1.5">
        <div className="flex items-center justify-between pb-1 mb-1 border-b border-slate-100">
          <span className="text-xs font-bold text-slate-900">
            {calendarData.monthLabel}
          </span>
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Previous month"
              className="p-0.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Next month"
              className="p-0.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded transition-colors cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Active Week Range Badge (e.g. Nov 2 – Nov 8) */}
        {weekDays && weekDays.length > 0 && (
          <div className="flex items-center justify-between px-1.5 py-0.5 mb-1.5 bg-blue-50/70 border border-blue-100 rounded-lg text-[9.5px]">
            <span className="font-bold text-slate-500">Week:</span>
            <span className="font-extrabold text-blue-700">
              {weekDays[0].formattedLabel} – {weekDays[weekDays.length - 1].formattedLabel}
            </span>
          </div>
        )}

        {/* Days of Week Header */}
        <div className="grid grid-cols-7 text-center text-[9px] font-bold text-slate-400">
          <span>Sun</span>
          <span>Mon</span>
          <span>Tue</span>
          <span>Wed</span>
          <span>Thu</span>
          <span>Fri</span>
          <span>Sat</span>
        </div>

        {/* Calendar Day Grid */}
        <div className="grid grid-cols-7 gap-0.5 text-center">
          {calendarData.days.map((dateObj, idx) => {
            if (!dateObj) {
              return <div key={`empty-${idx}`} className="h-5" />;
            }
            const inWeek = isDateInActiveWeek(dateObj);
            const isSel = isSelectedDate(dateObj);
            const dayNum = dateObj.getDate();

            return (
              <button
                key={dateObj.toISOString()}
                type="button"
                onClick={() => onDateSelect && onDateSelect(dateObj)}
                className={`h-5 text-[10px] font-semibold rounded flex items-center justify-center transition-all cursor-pointer ${
                  isSel
                    ? 'bg-blue-600 text-white font-black shadow-xs'
                    : inWeek
                    ? 'bg-blue-50 text-blue-800 font-bold'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {dayNum}
              </button>
            );
          })}
        </div>
      </div>

      {/* SECTION B: COLOR THEMES & INSTRUCTOR AVAILABILITY */}
      <div className="bg-white rounded-xl p-2.5 border border-slate-200/80 shadow-xs relative">
        <div className="flex items-center justify-between pb-1.5 border-b border-slate-100 mb-1.5">
          <div className="flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5 text-blue-600" />
            <span className="text-xs font-bold text-slate-900">
              Color Themes & Availability
            </span>
          </div>

          {onResetColorThemes && (
            <button
              type="button"
              onClick={onResetColorThemes}
              title="Reset all color themes to default"
              className="flex items-center gap-1 px-1.5 py-0.5 text-[9.5px] font-bold text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors cursor-pointer"
            >
              <RotateCcw className="w-2.5 h-2.5" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* List of Programs and Instructor Availability with choose option */}
        <div className="space-y-2">
          {themeItems.map(group => (
            <div key={group.group} className="space-y-0.5">
              <div className="flex items-center justify-between px-1 py-0.5">
                <span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400">
                  {group.group}
                </span>
                {group.group === 'Programs' && (
                  <button
                    type="button"
                    onClick={() => setIsAddingCategory(prev => !prev)}
                    className="flex items-center gap-0.5 text-[9px] font-extrabold text-blue-600 hover:text-blue-800 hover:bg-blue-50 px-1 py-0.5 rounded cursor-pointer transition-colors"
                    title="Add new category/thing with custom color"
                  >
                    <Plus className="w-2.5 h-2.5 stroke-[3]" />
                    <span>Add New</span>
                  </button>
                )}
              </div>

              {/* Add New Category Inline Form */}
              {group.group === 'Programs' && isAddingCategory && (
                <form
                  onSubmit={handleCreateCategory}
                  className="p-2 mb-1.5 bg-blue-50/60 border border-blue-200/80 rounded-xl space-y-2 animate-fadeIn"
                >
                  <div className="text-[10px] font-bold text-slate-800 flex items-center justify-between">
                    <span>Create New Category</span>
                    <button
                      type="button"
                      onClick={() => setIsAddingCategory(false)}
                      className="text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>

                  <input
                    type="text"
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="e.g. Roblox, Minecraft, AI..."
                    className="w-full px-2 py-1 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 font-semibold"
                    autoFocus
                  />

                  {/* Pick Color for New Category */}
                  <div className="flex items-center justify-between gap-1.5 pt-0.5">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={newCatColor}
                        onChange={(e) => setNewCatColor(e.target.value)}
                        className="w-6 h-6 rounded-md border border-slate-300 cursor-pointer p-0 bg-transparent shrink-0"
                        title="Pick custom color"
                      />
                      <span className="text-[10px] font-mono font-bold text-slate-600 uppercase">
                        {newCatColor}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setIsAddingCategory(false)}
                        className="px-2 py-0.5 text-[10px] font-bold text-slate-500 hover:bg-slate-200/50 rounded cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={!newCatName.trim()}
                        className="px-2.5 py-0.5 text-[10px] font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-md shadow-2xs disabled:opacity-50 cursor-pointer transition-colors"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                </form>
              )}

              <div className="space-y-0.5 text-[11px] font-semibold text-slate-700">
                {group.items.map(item => {
                  const paletteId = colorThemes?.[item.key] || item.defaultPalette;
                  const palette = getPaletteById(paletteId);
                  const isPinned = Array.isArray(pinnedStatuses) && pinnedStatuses.length > 0
                    ? pinnedStatuses.includes(item.key)
                    : pinnedStatus === item.key;
                  const startingLetter = (item.label || '?')[0].toUpperCase();

                  return (
                    <div
                      key={item.key}
                      className={`flex items-center justify-between py-1 px-1.5 rounded-lg border transition-all group select-none ${
                        isPinned 
                          ? 'bg-blue-50/70 border-blue-200/80 shadow-2xs' 
                          : 'hover:bg-slate-50 border-transparent hover:border-slate-200/60'
                      }`}
                    >
                      <div 
                        onClick={() => {
                          setCustomHexInput(palette.dotHex || '#3B82F6');
                          setActivePickerKey(item.key);
                        }}
                        title={`Click to choose color theme for ${item.label} (Current: ${palette.name})`}
                        className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer"
                      >
                        {/* Interactive Color Swatch with Starting Letter */}
                        <div
                          className="w-5 h-5 rounded-full flex items-center justify-center font-black text-[10px] text-white shrink-0 shadow-2xs border border-white ring-1 ring-slate-200 group-hover:scale-105 group-hover:ring-blue-400 transition-all"
                          style={{ backgroundColor: palette.dotHex }}
                        >
                          {startingLetter}
                        </div>
                        <span className={`truncate transition-colors ${isPinned ? 'text-blue-900 font-bold' : 'group-hover:text-blue-600'}`}>
                          {item.label}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className={`font-extrabold ${item.countColor || (isPinned ? 'text-blue-800' : 'text-slate-900')}`}>
                          {item.count}
                        </span>

                        {/* Pin Button */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onTogglePinStatus?.(item.key);
                          }}
                          title={isPinned ? `Pinned on top right — Click to unpin` : `Pin "${item.label}" to top right as active tool`}
                          className={`p-1 rounded-md transition-all cursor-pointer ${
                            isPinned
                              ? 'bg-blue-600 text-white shadow-2xs scale-105'
                              : 'text-slate-300 hover:text-blue-600 hover:bg-blue-50 opacity-0 group-hover:opacity-100'
                          }`}
                        >
                          <Pin className={`w-3 h-3 ${isPinned ? 'fill-white text-white -rotate-45' : ''}`} />
                        </button>

                        {item.isCustom ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (onRemoveCustomCategory) onRemoveCustomCategory(item.key);
                            }}
                            title={`Delete custom category "${item.label}"`}
                            className="p-0.5 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setCustomHexInput(palette.dotHex || '#3B82F6');
                              setActivePickerKey(item.key);
                            }}
                            className="p-0.5 text-slate-300 hover:text-blue-500 rounded cursor-pointer"
                            title="Change color theme"
                          >
                            <ChevronDown className="w-3 h-3 text-slate-300 group-hover:text-blue-500 transition-colors" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Floating Color Chooser Modal / Popover */}
        {activePickerKey && (
          <div
            ref={pickerRef}
            className="absolute inset-x-1.5 top-1.5 bottom-1.5 z-50 bg-white/98 backdrop-blur-md rounded-xl border border-blue-200 shadow-xl p-2.5 flex flex-col animate-in fade-in zoom-in-95 duration-150"
          >
            {/* Popover Header */}
            <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <span 
                  className="w-3.5 h-3.5 rounded-full shrink-0 shadow-2xs border border-white" 
                  style={{ backgroundColor: activeCurrentPalette?.dotHex }} 
                />
                <div className="truncate">
                  <span className="text-[11px] font-black text-slate-800 block truncate leading-tight">
                    Choose Color Theme
                  </span>
                  <span className="text-[9.5px] font-bold text-blue-600 block truncate">
                    {activeItemConfig?.label}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActivePickerKey(null)}
                className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer shrink-0"
                title="Close color picker"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Custom HEX / Color Picker Input Row */}
            <div className="mb-2 p-1.5 bg-slate-50 border border-slate-200/90 rounded-lg flex items-center justify-between gap-1.5 shrink-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <input
                  type="color"
                  value={customHexInput.startsWith('#') ? customHexInput : activeCurrentPalette?.dotHex || '#3b82f6'}
                  onChange={(e) => {
                    const hex = e.target.value;
                    setCustomHexInput(hex);
                    if (onUpdateColorTheme) onUpdateColorTheme(activePickerKey, hex);
                  }}
                  className="w-6 h-6 rounded-md border border-slate-300 cursor-pointer p-0 bg-transparent shrink-0"
                  title="Choose exact color with color picker"
                />
                <span className="text-[10px] font-extrabold text-slate-600 flex items-center gap-1">
                  <Pipette className="w-3 h-3 text-blue-500" />
                  Custom Pick:
                </span>
                <span className="text-[10px] font-mono font-bold text-slate-800 uppercase">
                  {customHexInput.startsWith('#') ? customHexInput : activeCurrentPalette?.dotHex}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (onUpdateColorTheme) onUpdateColorTheme(activePickerKey, customHexInput);
                  setActivePickerKey(null);
                }}
                className="px-2 py-0.5 text-[9.5px] font-bold bg-blue-600 hover:bg-blue-700 text-white rounded cursor-pointer transition-colors"
              >
                Apply
              </button>
            </div>

            {/* Color Palette Grid */}
            <div className="grid grid-cols-2 gap-1 overflow-y-auto pr-0.5 custom-scrollbar flex-1">
              {AVAILABLE_COLOR_PALETTES.map(palette => {
                const isSelected = (colorThemes?.[activePickerKey] || activeItemConfig?.defaultPalette) === palette.id;
                return (
                  <button
                    key={palette.id}
                    type="button"
                    onClick={() => {
                      onUpdateColorTheme && onUpdateColorTheme(activePickerKey, palette.id);
                      setActivePickerKey(null);
                    }}
                    className={`flex items-center justify-between px-2 py-1.5 rounded-lg border text-left transition-all cursor-pointer ${
                      isSelected 
                        ? 'bg-blue-50/90 border-blue-400 text-blue-950 font-bold shadow-2xs' 
                        : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span 
                        className="w-3 h-3 rounded-full shrink-0 shadow-2xs border border-white" 
                        style={{ backgroundColor: palette.dotHex }} 
                      />
                      <span className="text-[10px] truncate">
                        {palette.name}
                      </span>
                    </div>
                    {isSelected && (
                      <Check className="w-3 h-3 text-blue-600 shrink-0 stroke-[3]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
