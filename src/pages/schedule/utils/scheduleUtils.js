/**
 * Schedule Utilities for LevelUp Academy Admin Portal
 */

export const AVAILABLE_COLOR_PALETTES = [
  {
    id: 'yellow_amber',
    name: 'Amber Gold',
    dotHex: '#F59E0B',
    dotClass: 'bg-amber-400',
    badge: 'bg-amber-100 text-amber-900 border-amber-300',
    cardBg: 'bg-[#FEF08A]/90 hover:bg-[#FEF08A] text-amber-950 border-[#FDE047]',
    border: 'border-l-4 border-l-amber-500',
    ring: 'ring-amber-400'
  },
  {
    id: 'cyan_sky',
    name: 'Cyan Sky',
    dotHex: '#06B6D4',
    dotClass: 'bg-cyan-400',
    badge: 'bg-cyan-100 text-cyan-900 border-cyan-300',
    cardBg: 'bg-[#A5F3FC]/90 hover:bg-[#A5F3FC] text-cyan-950 border-[#67E8F9]',
    border: 'border-l-4 border-l-cyan-500',
    ring: 'ring-cyan-400'
  },
  {
    id: 'teal_mint',
    name: 'Teal Mint',
    dotHex: '#14B8A6',
    dotClass: 'bg-teal-400',
    badge: 'bg-teal-100 text-teal-900 border-teal-300',
    cardBg: 'bg-[#99F6E4]/90 hover:bg-[#99F6E4] text-teal-950 border-[#5EEAD4]',
    border: 'border-l-4 border-l-teal-500',
    ring: 'ring-teal-400'
  },
  {
    id: 'emerald_green',
    name: 'Emerald Green',
    dotHex: '#10B981',
    dotClass: 'bg-emerald-500',
    badge: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    cardBg: 'bg-[#BBF7D0]/90 hover:bg-[#BBF7D0] text-emerald-950 border-[#86EFAC]',
    border: 'border-l-4 border-l-emerald-500',
    ring: 'ring-emerald-400'
  },
  {
    id: 'blue_indigo',
    name: 'Ocean Blue',
    dotHex: '#3B82F6',
    dotClass: 'bg-blue-500',
    badge: 'bg-blue-100 text-blue-900 border-blue-300',
    cardBg: 'bg-[#BFDBFE]/90 hover:bg-[#BFDBFE] text-blue-950 border-[#93C5FD]',
    border: 'border-l-4 border-l-blue-500',
    ring: 'ring-blue-400'
  },
  {
    id: 'indigo_night',
    name: 'Indigo Violet',
    dotHex: '#6366F1',
    dotClass: 'bg-indigo-500',
    badge: 'bg-indigo-100 text-indigo-900 border-indigo-300',
    cardBg: 'bg-[#C7D2FE]/90 hover:bg-[#C7D2FE] text-indigo-950 border-[#818CF8]',
    border: 'border-l-4 border-l-indigo-500',
    ring: 'ring-indigo-400'
  },
  {
    id: 'purple_royal',
    name: 'Royal Purple',
    dotHex: '#A855F7',
    dotClass: 'bg-purple-500',
    badge: 'bg-purple-100 text-purple-900 border-purple-300',
    cardBg: 'bg-[#E9D5FF]/90 hover:bg-[#E9D5FF] text-purple-950 border-[#D8B4FE]',
    border: 'border-l-4 border-l-purple-500',
    ring: 'ring-purple-400'
  },
  {
    id: 'pink_rose',
    name: 'Soft Rose',
    dotHex: '#EC4899',
    dotClass: 'bg-pink-500',
    badge: 'bg-pink-100 text-pink-900 border-pink-300',
    cardBg: 'bg-[#FCE7F3]/90 hover:bg-[#FCE7F3] text-pink-950 border-[#F472B6]',
    border: 'border-l-4 border-l-pink-500',
    ring: 'ring-pink-400'
  },
  {
    id: 'orange_coral',
    name: 'Vibrant Orange',
    dotHex: '#F97316',
    dotClass: 'bg-orange-500',
    badge: 'bg-orange-100 text-orange-950 border-orange-300',
    cardBg: 'bg-[#FED7AA]/90 hover:bg-[#FED7AA] text-orange-950 border-[#FDBA74]',
    border: 'border-l-4 border-l-orange-500',
    ring: 'ring-orange-400'
  },
  {
    id: 'slate_gray',
    name: 'Slate Gray',
    dotHex: '#64748B',
    dotClass: 'bg-slate-400',
    badge: 'bg-slate-100 text-slate-800 border-slate-300',
    cardBg: 'bg-[#E2E8F0]/90 hover:bg-[#E2E8F0] text-slate-900 border-[#CBD5E1]',
    border: 'border-l-4 border-l-slate-500',
    ring: 'ring-slate-400'
  },
  {
    id: 'crimson_red',
    name: 'Crimson Red',
    dotHex: '#EF4444',
    dotClass: 'bg-rose-500',
    badge: 'bg-rose-100 text-rose-900 border-rose-300',
    cardBg: 'bg-[#FFE4E6]/90 hover:bg-[#FFE4E6] text-rose-950 border-[#FDA4AF]',
    border: 'border-l-4 border-l-rose-500',
    ring: 'ring-rose-400'
  },
  {
    id: 'lime_fresh',
    name: 'Lime Fresh',
    dotHex: '#84CC16',
    dotClass: 'bg-lime-500',
    badge: 'bg-lime-100 text-lime-900 border-lime-300',
    cardBg: 'bg-[#D9F99D]/90 hover:bg-[#D9F99D] text-lime-950 border-[#BEF264]',
    border: 'border-l-4 border-l-lime-500',
    ring: 'ring-lime-400'
  }
];

export const DEFAULT_THEME_SELECTIONS = {
  camp: 'cyan_sky',
  belt: 'yellow_amber',
  partner: 'teal_mint',
  makeup: 'orange_coral',
  available: 'emerald_green',
  busy: 'orange_coral',
  unavailable: 'slate_gray',
  training: 'lime_fresh',
  conflict: 'crimson_red'
};

export function getPaletteById(paletteId) {
  if (!paletteId) return AVAILABLE_COLOR_PALETTES[0];
  const found = AVAILABLE_COLOR_PALETTES.find(p => p.id === paletteId);
  if (found) return found;

  // Custom hex color support (e.g. #3b82f6 or custom_#3b82f6)
  if (paletteId.startsWith('#') || paletteId.startsWith('custom_#')) {
    const hex = paletteId.startsWith('custom_#') ? paletteId.replace('custom_', '') : paletteId;
    return {
      id: paletteId,
      name: hex.toUpperCase(),
      dotHex: hex,
      dotClass: '',
      badge: 'bg-white text-slate-900 border-slate-300',
      cardBg: '',
      customHex: hex,
      border: 'border-l-4 border-l-slate-400',
      ring: 'ring-blue-400'
    };
  }

  return AVAILABLE_COLOR_PALETTES[0];
}

export const STATUS_DEFINITIONS = {
  available: { key: 'available', label: 'Available', letter: 'A', defaultPalette: 'emerald_green' },
  busy: { key: 'busy', label: 'Busy / Assigned', letter: 'B', defaultPalette: 'orange_coral' },
  unavailable: { key: 'unavailable', label: 'Unavailable', letter: 'U', defaultPalette: 'slate_gray' },
  training: { key: 'training', label: 'Training', letter: 'T', defaultPalette: 'lime_fresh' },
  conflict: { key: 'conflict', label: 'Conflict', letter: 'C', defaultPalette: 'crimson_red' },
  camp: { key: 'camp', label: 'Camp', letter: 'C', defaultPalette: 'cyan_sky' },
  belt: { key: 'belt', label: 'Belt Program', letter: 'B', defaultPalette: 'yellow_amber' },
  partner: { key: 'partner', label: 'Partnership', letter: 'P', defaultPalette: 'teal_mint' },
  makeup: { key: 'makeup', label: 'Makeup Lesson', letter: 'M', defaultPalette: 'orange_coral' },
};

export function getStatusConfig(key, colorThemes = null, customCategories = []) {
  const normKey = (key || 'available').toLowerCase();
  if (STATUS_DEFINITIONS[normKey]) {
    const def = STATUS_DEFINITIONS[normKey];
    const paletteId = colorThemes?.[normKey] || def.defaultPalette;
    const palette = getPaletteById(paletteId);
    return {
      ...def,
      palette,
      dotHex: palette.dotHex || '#10b981'
    };
  }
  const custom = (customCategories || []).find(c => c.key === normKey);
  if (custom) {
    const paletteId = colorThemes?.[normKey] || custom.defaultPalette || custom.colorHex || 'purple_royal';
    const palette = getPaletteById(paletteId);
    return {
      key: normKey,
      label: custom.label,
      letter: (custom.label || 'C')[0].toUpperCase(),
      palette,
      dotHex: palette.dotHex || custom.colorHex || '#8b5cf6'
    };
  }
  const palette = getPaletteById(colorThemes?.[normKey] || 'emerald_green');
  return {
    key: normKey,
    label: normKey.charAt(0).toUpperCase() + normKey.slice(1),
    letter: normKey[0].toUpperCase(),
    palette,
    dotHex: palette.dotHex || '#10b981'
  };
}

export const CATEGORY_THEMES = {
  belt: {
    key: 'belt',
    label: 'Belt Program',
    badge: 'bg-amber-100 text-amber-900 border-amber-300',
    cardBg: 'bg-[#FEF08A]/90 hover:bg-[#FEF08A] text-amber-950 border-[#FDE047]',
    dot: 'bg-amber-400',
    border: 'border-l-4 border-l-amber-500',
    tag: 'Belt Class'
  },
  camp: {
    key: 'camp',
    label: 'Camp',
    badge: 'bg-cyan-100 text-cyan-900 border-cyan-300',
    cardBg: 'bg-[#A5F3FC]/90 hover:bg-[#A5F3FC] text-cyan-950 border-[#67E8F9]',
    dot: 'bg-cyan-400',
    border: 'border-l-4 border-l-cyan-500',
    tag: 'Camp'
  },
  partner: {
    key: 'partner',
    label: 'Partnership',
    badge: 'bg-teal-100 text-teal-900 border-teal-300',
    cardBg: 'bg-[#99F6E4]/90 hover:bg-[#99F6E4] text-teal-950 border-[#5EEAD4]',
    dot: 'bg-teal-400',
    border: 'border-l-4 border-l-teal-500',
    tag: 'Partner'
  },
  tech_club: {
    key: 'tech_club',
    label: 'Tech Clubs',
    badge: 'bg-slate-100 text-slate-800 border-slate-300',
    cardBg: 'bg-[#E2E8F0]/90 hover:bg-[#E2E8F0] text-slate-900 border-[#CBD5E1]',
    dot: 'bg-slate-400',
    border: 'border-l-4 border-l-slate-500',
    tag: 'Tech Club'
  },
  event: {
    key: 'event',
    label: 'Event',
    badge: 'bg-pink-100 text-pink-900 border-pink-300',
    cardBg: 'bg-[#FBCFE8]/90 hover:bg-[#FBCFE8] text-pink-950 border-[#F472B6]',
    dot: 'bg-pink-400',
    border: 'border-l-4 border-l-pink-500',
    tag: 'Event'
  },
  makeup: {
    key: 'makeup',
    label: 'Makeup Lesson',
    badge: 'bg-orange-100 text-orange-950 border-orange-300',
    cardBg: 'bg-[#FED7AA]/90 hover:bg-[#FED7AA] text-orange-950 border-[#FDBA74]',
    dot: 'bg-orange-500',
    dotHex: '#F97316',
    border: 'border-l-4 border-l-orange-500',
    tag: 'Makeup'
  },
  training: {
    key: 'training',
    label: 'Training',
    badge: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    cardBg: 'bg-[#BBF7D0]/90 hover:bg-[#BBF7D0] text-emerald-950 border-[#86EFAC]',
    dot: 'bg-emerald-400',
    border: 'border-l-4 border-l-emerald-500',
    tag: 'Training'
  },
  trial: {
    key: 'trial',
    label: 'Trial Class',
    badge: 'bg-purple-100 text-purple-900 border-purple-300',
    cardBg: 'bg-[#E9D5FF]/90 hover:bg-[#E9D5FF] text-purple-950 border-[#D8B4FE]',
    dot: 'bg-purple-400',
    border: 'border-l-4 border-l-purple-500',
    tag: 'Trial'
  },
  new_change: {
    key: 'new_change',
    label: 'Change / New',
    badge: 'bg-orange-100 text-orange-950 border-orange-300',
    cardBg: 'bg-[#FED7AA]/90 hover:bg-[#FED7AA] text-orange-950 border-[#FDBA74]',
    dot: 'bg-orange-400',
    border: 'border-l-4 border-l-orange-500',
    tag: 'New'
  }
};

export function getCategoryTheme(item, customThemes = null) {
  if (!item) return CATEGORY_THEMES.belt;
  const key = (item.program_key || item.program_type || '').toLowerCase();
  const title = (item.name || item.title || '').toLowerCase();
  const details = (item.details || '').toLowerCase();

  // Detect if item is a makeup class (including Belt Makeup class)
  const isMakeup = Boolean(
    item.is_makeup ||
    item.isMakeup ||
    item.makeup_id ||
    item.makeup_date ||
    (item.class_type || '').toLowerCase() === 'makeup' ||
    key === 'makeup' ||
    key.includes('makeup') ||
    key.includes('make-up') ||
    title.includes('makeup') ||
    title.includes('make-up') ||
    details.includes('makeup') ||
    details.includes('make-up')
  );

  let baseTheme = CATEGORY_THEMES.belt;
  let themeKey = 'belt';

  if (isMakeup) {
    baseTheme = CATEGORY_THEMES.makeup;
    themeKey = 'makeup';
  } else {
    // Check if item matches any custom program key defined in customThemes
    if (customThemes) {
      const customKeys = Object.keys(customThemes);
      const matchedCustom = customKeys.find(ck => {
        const cleanCk = ck.toLowerCase();
        return (cleanCk && !['belt', 'camp', 'partner', 'makeup'].includes(cleanCk) && (key.includes(cleanCk) || title.includes(cleanCk)));
      });
      if (matchedCustom) {
        themeKey = matchedCustom;
      }
    }

    if (themeKey === 'belt') {
      if (title.includes('trial')) {
        baseTheme = CATEGORY_THEMES.trial;
        themeKey = 'trial';
      } else if (title.includes('training')) {
        baseTheme = CATEGORY_THEMES.training;
        themeKey = 'training';
      } else if (title.includes('tech club') || title.includes('techclub')) {
        baseTheme = CATEGORY_THEMES.tech_club;
        themeKey = 'tech_club';
      } else if (title.includes('event')) {
        baseTheme = CATEGORY_THEMES.event;
        themeKey = 'event';
      } else if (key.includes('camp') || title.includes('camp')) {
        baseTheme = CATEGORY_THEMES.camp;
        themeKey = 'camp';
      } else if (key.includes('partner') || title.includes('partner')) {
        baseTheme = CATEGORY_THEMES.partner;
        themeKey = 'partner';
      } else if (key.includes('belt') || title.includes('belt')) {
        baseTheme = CATEGORY_THEMES.belt;
        themeKey = 'belt';
      }
    }
  }

  // Custom themes or default fallback for makeup (default orange)
  const selectedPaletteId = customThemes?.[themeKey] || (themeKey === 'makeup' ? 'orange_coral' : null);
  if (selectedPaletteId) {
    const palette = getPaletteById(selectedPaletteId);
    if (palette) {
      return {
        ...baseTheme,
        dot: palette.dotClass || baseTheme.dot,
        dotHex: palette.dotHex,
        badge: palette.badge || baseTheme.badge,
        cardBg: palette.cardBg || (palette.customHex ? '' : baseTheme.cardBg),
        customStyle: palette.customHex ? {
          backgroundColor: `${palette.customHex}26`,
          borderColor: `${palette.customHex}80`,
          color: '#0f172a'
        } : undefined,
        border: palette.border || baseTheme.border,
        ring: palette.ring || baseTheme.ring
      };
    }
  }

  return baseTheme;
}

/**
 * Detects specific belt level color from class name/program to render a clean accent indicator dot
 */
export function getBeltAccentColor(item) {
  if (!item) return null;
  const str = `${item.name || ''} ${item.title || ''} ${item.program_key || ''}`.toLowerCase();
  if (str.includes('white belt')) return '#94A3B8';
  if (str.includes('yellow belt')) return '#EAB308';
  if (str.includes('orange belt')) return '#F97316';
  if (str.includes('green belt')) return '#16A34A';
  if (str.includes('blue belt')) return '#2563EB';
  if (str.includes('purple belt')) return '#9333EA';
  if (str.includes('red belt')) return '#DC2626';
  if (str.includes('brown belt')) return '#854D0E';
  if (str.includes('black belt')) return '#0F172A';
  if (str.includes('gray belt') || str.includes('grey belt')) return '#475569';
  if (str.includes('foundation')) return '#0D9488';
  return null;
}

/**
 * Standard weekly time slots
 */
export const DEFAULT_TIME_SLOTS = [
  { id: 'afternoon_1', label: '2 PM', timeRange: '2:00 PM - 4:00 PM', startMin: 840, endMin: 960 },
  { id: 'afternoon_2', label: '4 PM', timeRange: '4:00 PM - 6:00 PM', startMin: 960, endMin: 1080 },
  { id: 'evening', label: '6 PM', timeRange: '6:00 PM - 8:00 PM', startMin: 1080, endMin: 1200 }
];

/**
 * Parses time strings (e.g. "9:00 AM", "4:30 PM", "17:00") into minutes from midnight
 */
export function parseTimeToMinutes(timeStr) {
  if (!timeStr) return null;
  const clean = timeStr.trim().toLowerCase();
  const isPM = clean.includes('pm');
  const isAM = clean.includes('am');
  const parts = clean.replace(/[apm\s]/g, '').split(':');
  if (parts.length === 0) return null;
  let hours = parseInt(parts[0], 10);
  const minutes = parts.length > 1 ? parseInt(parts[1], 10) : 0;
  if (isNaN(hours)) return null;
  if (isPM && hours < 12) hours += 12;
  if (isAM && hours === 12) hours = 0;
  // If no AM/PM marker and hours are in afternoon/evening school range (1-7), interpret as PM (13:00-19:00)
  if (!isPM && !isAM && hours >= 1 && hours <= 7) {
    hours += 12;
  }
  return hours * 60 + (isNaN(minutes) ? 0 : minutes);
}

/**
 * Checks if two time intervals overlap
 */
export function checkTimeOverlap(startA, endA, startB, endB) {
  const sA = parseTimeToMinutes(startA);
  const eA = parseTimeToMinutes(endA);
  const sB = parseTimeToMinutes(startB);
  const eB = parseTimeToMinutes(endB);
  if (sA === null || eA === null || sB === null || eB === null) return false;
  return Math.max(sA, sB) < Math.min(eA, eB);
}

/**
 * Formats a Date object or date-like string into local 'YYYY-MM-DD' without UTC shift.
 */
export function formatLocalDateString(d) {
  if (!d) return '';
  if (typeof d === 'string') {
    if (/^\d{4}-\d{2}-\d{2}/.test(d)) return d.slice(0, 10);
    const parsed = new Date(d);
    if (!isNaN(parsed.getTime())) d = parsed;
    else return d;
  }
  if (d instanceof Date && !isNaN(d.getTime())) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  return '';
}

/**
 * Normalizes any date representation (Date object, ISO YYYY-MM-DD, MM/DD/YYYY, or timestamp)
 * into a standard 'YYYY-MM-DD' string for reliable lexicographical comparison.
 */
export function normalizeToIsoDate(val) {
  if (!val) return null;
  if (val instanceof Date && !isNaN(val.getTime())) {
    return formatLocalDateString(val);
  }
  const str = String(val).trim();
  if (!str) return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    return str.slice(0, 10);
  }
  const mdy = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (mdy) {
    const [, m, d, y] = mdy;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    return formatLocalDateString(parsed);
  }
  return null;
}

/**
 * Calculates days of the week starting Monday
 */
export function getWeekDates(referenceDate = new Date()) {
  const d = new Date(referenceDate);
  const day = d.getDay();
  // Monday is index 1; if Sunday (0), go back 6 days
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(d);
  monday.setDate(d.getDate() + diffToMonday);
  monday.setHours(0, 0, 0, 0);

  const days = [];
  const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const dayShort = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  for (let i = 0; i < 7; i++) {
    const cur = new Date(monday);
    cur.setDate(monday.getDate() + i);
    days.push({
      date: cur,
      dateString: formatLocalDateString(cur),
      dayName: dayNames[i],
      shortName: dayShort[i],
      dayNumber: cur.getDate(),
      monthShort: cur.toLocaleDateString('en-US', { month: 'short' }),
      formattedLabel: `${cur.toLocaleDateString('en-US', { month: 'short' })} ${cur.getDate()}`
    });
  }

  const sunday = days[6].date;
  const formattedRange = `${monday.toLocaleDateString('en-US', { month: 'short' })} ${monday.getDate()} – ${sunday.toLocaleDateString('en-US', { month: 'short' })} ${sunday.getDate()}, ${sunday.getFullYear()}`;

  return {
    monday,
    sunday,
    days,
    formattedRange
  };
}

/**
 * Extracts normalized weekday names (e.g. ['Monday', 'Tuesday']) from a schedule item.
 * Robustly inspects class_day, schedule_display, name, and title.
 */
export function getDaysForClass(item) {
  if (!item) return [];
  const text = `${item.class_day || ''} ${item.schedule_display || ''} ${item.name || ''} ${item.title || ''}`.toLowerCase();
  
  if (text.includes('mon - fri') || text.includes('daily') || text.includes('monday - friday') || text.includes('mon-fri')) {
    return ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  }
  if (text.includes('weekend')) {
    return ['Saturday', 'Sunday'];
  }
  
  const matched = [];
  const daysList = [
    { full: 'monday', short: 'mon', name: 'Monday' },
    { full: 'tuesday', short: 'tue', name: 'Tuesday' },
    { full: 'wednesday', short: 'wed', name: 'Wednesday' },
    { full: 'thursday', short: 'thu', name: 'Thursday' },
    { full: 'friday', short: 'fri', name: 'Friday' },
    { full: 'saturday', short: 'sat', name: 'Saturday' },
    { full: 'sunday', short: 'sun', name: 'Sunday' }
  ];
  
  daysList.forEach(d => {
    const reg = new RegExp(`\\b(${d.full}|${d.short})\\b`, 'i');
    if (reg.test(text) || text.includes(d.full)) {
      if (!matched.includes(d.name)) matched.push(d.name);
    }
  });
  
  return matched;
}

/**
 * Extracts start and end time in minutes from a schedule item.
 * Supports direct start_time/end_time as well as parsing schedule_display, name, or title.
 */
export function getTimesForClass(item) {
  if (!item) return { start: null, end: null };
  let start = parseTimeToMinutes(item.start_time);
  let end = parseTimeToMinutes(item.end_time);

  if (start === null || end === null) {
    const disp = `${item.schedule_display || ''} ${item.name || ''} ${item.title || ''}`;
    const match = disp.match(/(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)\s*[-–]\s*(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)/i);
    if (match) {
      const part1 = match[1];
      const part2 = match[2];
      let p1Min = parseTimeToMinutes(part1);
      let p2Min = parseTimeToMinutes(part2);

      // If start time had no AM/PM suffix but end is PM, and start < 12h:
      // e.g. "6:00 - 8:00 PM" -> start is 6:00 PM (1080)
      if (!/am|pm/i.test(part1) && /pm/i.test(part2) && p1Min !== null && p1Min < 720) {
        p1Min += 720;
      }

      if (start === null) start = p1Min;
      if (end === null) end = p2Min;
    }
  }

  return { start, end };
}

/**
 * Determines whether a class item is currently active (not completed, inactive, cancelled, or past its end date)
 * Optionally takes targetDateStr (YYYY-MM-DD) to check active status as of that specific date.
 */
export function isClassActive(item, targetDateStr = null) {
  if (!item) return false;
  if (item.is_deleted) return false;

  // 1. Strict completion checks (boolean, string, or number)
  if (
    item.is_completed === true || 
    item.is_completed === 1 || 
    String(item.is_completed).toLowerCase() === 'true' || 
    String(item.is_completed) === '1'
  ) {
    return false;
  }

  // 2. Strict active checks (boolean, string, or number)
  if (
    item.is_active === false || 
    item.is_active === 0 || 
    String(item.is_active).toLowerCase() === 'false' || 
    String(item.is_active) === '0'
  ) {
    return false;
  }

  // 3. Status checks
  const status = (item.status || '').toLowerCase().trim();
  if (
    status === 'completed' || 
    status === 'cancelled' || 
    status === 'inactive' || 
    status.includes('complete') || 
    status.includes('cancel') || 
    status.includes('inactive') || 
    status.includes('ended') ||
    status.includes('closed') ||
    status.includes('archive')
  ) {
    return false;
  }

  // 4. Progress checks (classes with completed status or explicitly completed with 100% progress)
  if (item.is_completed && Number(item.current_lesson_progress ?? 0) >= 100) {
    return false;
  }

  // 5. Date checks
  const todayStr = formatLocalDateString(new Date());
  const refDateStr = normalizeToIsoDate(targetDateStr) || todayStr;

  const isCamp = (item.program_key || item.program_type || '').toLowerCase().includes('camp');
  const campWeekStart = normalizeToIsoDate(item.week_start_date || item.weekStartDate);
  const sDate = (isCamp && campWeekStart) ? campWeekStart : normalizeToIsoDate(item.start_date || campWeekStart || item.startDate);
  let eDate = normalizeToIsoDate(item.end_date || item.endDate);
  if (isCamp && campWeekStart) {
    const parts = campWeekStart.split('-');
    if (parts.length === 3) {
      const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]) + 4);
      eDate = formatLocalDateString(d);
    }
  } else if (!eDate && isCamp && sDate) {
    const parts = sDate.split('-');
    if (parts.length === 3) {
      const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]) + 4);
      eDate = formatLocalDateString(d);
    }
  }

  // If a targetDateStr is specified, class must have started on or before that date
  if (targetDateStr && sDate && refDateStr < sDate) {
    return false;
  }

  // If targetDateStr is specified, class must NOT have ended before that date
  if (targetDateStr && eDate && refDateStr > eDate) {
    return false;
  }

  // General check when no specific targetDateStr is passed:
  // If camp or class has an end_date strictly in the past compared to today, it is completed/inactive
  if (isCamp && eDate && refDateStr > eDate) {
    return false;
  }

  return true;
}

/**
 * Normalizes weekday and calendar date matching.
 * Checks that the class is ACTIVE and runs on the target day and date.
 */
export function classMatchesDay(scheduleItem, targetDay) {
  if (!scheduleItem || !targetDay) return false;

  // 1. Strict Active & Completion Check
  const targetDateStr = targetDay.dateString || (targetDay.date ? formatLocalDateString(targetDay.date) : null);
  if (!isClassActive(scheduleItem, targetDateStr)) {
    return false;
  }

  // 1.5. If this is a dedicated one-time makeup class with a specific scheduled date, match directly against that calendar date
  const isOneTimeMakeup = Boolean(
    (scheduleItem.is_makeup || scheduleItem.isMakeup || scheduleItem.class_type === 'makeup') &&
    scheduleItem.makeup_date &&
    ((scheduleItem.name || scheduleItem.title || '').toLowerCase().includes('make') || scheduleItem.parent_class_id)
  );
  if (isOneTimeMakeup && targetDateStr) {
    const mDate = String(scheduleItem.makeup_date).slice(0, 10);
    return targetDateStr === mDate;
  }

  // 2. Derive day names safely if only dateString is supplied
  let dayName = (targetDay.dayName || '').toLowerCase().trim();
  let shortName = (targetDay.shortName || '').toLowerCase().trim();

  if (!dayName && targetDateStr) {
    const parts = targetDateStr.split('-');
    if (parts.length === 3) {
      const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      if (!isNaN(d.getTime())) {
        dayName = d.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
        shortName = d.toLocaleDateString('en-US', { weekday: 'short' }).toLowerCase();
      }
    }
  }

  // 3. Weekday matching
  const matchingDays = getDaysForClass(scheduleItem);
  if (matchingDays.length > 0) {
    return matchingDays.some(d => {
      const dl = d.toLowerCase().trim();
      if (dayName && dl === dayName) return true;
      if (shortName && (dl.startsWith(shortName) || dl === shortName)) return true;
      return false;
    });
  }

  // Fallback: check class_day directly if getDaysForClass didn't find specific day
  const classDay = (scheduleItem.class_day || '').toLowerCase();
  if (classDay.includes('mon - fri') || classDay.includes('daily')) {
    return shortName ? (shortName !== 'sat' && shortName !== 'sun') : true;
  }
  if (classDay.includes('weekend')) {
    return shortName ? (shortName === 'sat' || shortName === 'sun') : false;
  }
  if (dayName && classDay.includes(dayName)) return true;
  if (shortName && classDay.includes(shortName)) return true;
  return false;
}

/**
 * Checks if a class item runs or overlaps within a given date range (or weekData days).
 * - start_date cannot be strictly after the range end
 * - end_date cannot be strictly before the range start
 * - If weekDays is provided, the class must match at least one active day in the week
 */
export function classMatchesDateRange(scheduleItem, startIso, endIso, weekDays = null) {
  if (!scheduleItem) return false;
  if (!isClassActive(scheduleItem)) return false;

  const isCamp = (scheduleItem.program_key || scheduleItem.program_type || '').toLowerCase().includes('camp');
  const campWeekStart = normalizeToIsoDate(scheduleItem.week_start_date || scheduleItem.weekStartDate);
  const sDate = (isCamp && campWeekStart) ? campWeekStart : normalizeToIsoDate(scheduleItem.start_date || campWeekStart || scheduleItem.startDate);
  let eDate = normalizeToIsoDate(scheduleItem.end_date || scheduleItem.endDate);
  if (isCamp && campWeekStart) {
    const parts = campWeekStart.split('-');
    if (parts.length === 3) {
      const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]) + 4);
      eDate = formatLocalDateString(d);
    }
  } else if (!eDate && isCamp && sDate) {
    const parts = sDate.split('-');
    if (parts.length === 3) {
      const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]) + 4);
      eDate = formatLocalDateString(d);
    }
  }

  // If class has a start_date and it's after the range end, it hasn't started yet in this range
  if (endIso && sDate && sDate > endIso) {
    return false;
  }

  // If class has an end_date and it's before the range start, it already ended
  if (startIso && eDate && eDate < startIso) {
    return false;
  }

  // If specific days of the week are provided, ensure class runs on at least one day in the range
  if (Array.isArray(weekDays) && weekDays.length > 0) {
    return weekDays.some(day => classMatchesDay(scheduleItem, day));
  }

  return true;
}

/**
 * Matches a class to a time slot
 */
export function classMatchesTimeSlot(scheduleItem, slot) {
  if (!scheduleItem || !slot) return false;
  const times = getTimesForClass(scheduleItem);
  const sStart = times.start;
  const sEnd = times.end;

  if (sStart === null || sEnd === null) return true;

  // Multi-hour / Full-day span check
  return Math.max(sStart, slot.startMin) < Math.min(sEnd, slot.endMin);
}

/**
 * Detects instructor scheduling conflicts
 * Optionally takes activeWeekDays to only check conflicts within the currently viewed week.
 */
export function findInstructorConflicts(schedules, activeWeekDays = null) {
  const conflicts = new Set();
  const teacherDayMap = {};

  (schedules || []).forEach(item => {
    // Skip deleted, inactive or completed items
    if (!isClassActive(item)) return;

    // If activeWeekDays is provided, verify this class actually runs in this week
    if (activeWeekDays && Array.isArray(activeWeekDays) && activeWeekDays.length > 0) {
      const runsInWeek = activeWeekDays.some(day => classMatchesDay(item, day));
      if (!runsInWeek) return;
    }

    const isCamp = (item.program_key || item.program_type || '').toLowerCase().includes('camp');
    const sDateA = item.start_date ? String(item.start_date).slice(0, 10) : null;
    const eDateA = item.end_date ? String(item.end_date).slice(0, 10) : (isCamp ? (sDateA || null) : null);

    const timesA = getTimesForClass(item);
    const itemDays = getDaysForClass(item);

    const teachers = item.teachers || [];
    teachers.forEach(t => {
      const tid = String(t.teacher_id || t.admin_id || t.id);

      if (!teacherDayMap[tid]) {
        teacherDayMap[tid] = [];
      }

      teacherDayMap[tid].forEach(existing => {
        // Date overlap check: If both have dates, their calendar periods must overlap
        if (sDateA && eDateA && existing.sDate && existing.eDate) {
          if (sDateA > existing.eDate || eDateA < existing.sDate) {
            return; // Completely different calendar periods, cannot conflict!
          }
        }

        // Check weekday overlap
        const daysOverlap = (itemDays.length > 0 && existing.days.length > 0)
          ? itemDays.some(d => existing.days.includes(d))
          : (() => {
              const dayA = (item.class_day || 'daily').toLowerCase();
              const dayB = (existing.day || 'daily').toLowerCase();
              return dayA.includes(dayB) || dayB.includes(dayA) || dayA.includes('mon - fri') || dayB.includes('mon - fri');
            })();

        if (daysOverlap) {
          // Check time overlap
          if (timesA.start !== null && timesA.end !== null && existing.times.start !== null && existing.times.end !== null) {
            if (Math.max(timesA.start, existing.times.start) < Math.min(timesA.end, existing.times.end)) {
              conflicts.add(item.id);
              conflicts.add(existing.id);
            }
          } else if (checkTimeOverlap(item.start_time, item.end_time, existing.start_time, existing.end_time)) {
            conflicts.add(item.id);
            conflicts.add(existing.id);
          }
        }
      });

      teacherDayMap[tid].push({
        id: item.id,
        day: (item.class_day || 'daily').toLowerCase(),
        days: itemDays,
        sDate: sDateA,
        eDate: eDateA,
        times: timesA,
        start_time: item.start_time,
        end_time: item.end_time,
        name: item.name
      });
    });
  });

  return conflicts;
}

export function format24to12(timeStr) {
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

export function formatMinutesTo12(mins) {
  if (mins === null || isNaN(mins)) return '';
  let h = Math.floor(mins / 60);
  const m = String(mins % 60).padStart(2, '0');
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${m} ${ampm}`;
}
