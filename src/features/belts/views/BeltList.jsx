/* eslint-disable */
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, GraduationCap, ChevronRight, ChevronLeft, Award, Search, Plus, X, Loader2, Clock, ChevronDown, Filter, LayoutGrid, List, Edit2, Trash2, CalendarDays, Calendar, MoreHorizontal, MoreVertical, Eye, Send, CheckCircle, RotateCcw, BarChart2, BookOpen, Check, AlertCircle } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import noDataImg from '../../../assets/no-data.png';
import api from '../../../utils/api';
import { Select } from '../../../components/ui/Select';
import { Modal } from '../../../components/ui/Modal';
import { Input } from '../../../components/ui/Input';
import { Button } from '../../../components/ui/Button';
import { useDataStore } from '../../../store/useDataStore';
import { AlertConfirmModal } from '../../../components/ui/AlertConfirmModal';
import { useAuthStore } from '../../../store/useAuthStore';
import CampusBadge from '../../../components/ui/CampusBadge';
import fallbackBeltsData from '../../../data/belt-data/belts.json';

// Map actual backend color names to hex codes for UI
const colorMap = {
  'Junior': '#0ea5e9', 'Junior Belt': '#0ea5e9',
  'Foundation': '#8b5cf6', 'Foundation Belt': '#8b5cf6',
  'White': '#cbd5e1', 'White Belt': '#cbd5e1',
  'Gray': '#64748b', 'Gray Belt': '#64748b',
  'Orange': '#f97316', 'Orange Belt': '#f97316',
  'Yellow': '#eab308', 'Yellow Belt': '#eab308',
  'Green': '#22c55e', 'Green Belt': '#22c55e',
  'Blue': '#3b82f6', 'Blue Belt': '#3b82f6',
  'Purple': '#9333ea', 'Purple Belt': '#9333ea',
  'Red': '#ef4444', 'Red Belt': '#ef4444',
  'Black': '#0f172a', 'Black Belt': '#0f172a',
};

const resolveColor = (colorStr) => {
  if (!colorStr) return '#1865F2';
  const str = colorStr.toLowerCase();
  for (const [key, hex] of Object.entries(colorMap)) {
    if (str.includes(key.toLowerCase())) return hex;
  }
  return '#1865F2';
};

const formatTimeAMPM = (time24, forcePM = false) => {
  if (!time24) return '';
  const clean = String(time24).trim();
  if (/(?:AM|PM)/i.test(clean)) {
    const match = clean.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
    if (match) {
      let h = parseInt(match[1], 10);
      let ampm = match[3].toUpperCase();
      if (forcePM && ampm === 'AM' && h >= 1 && h <= 7) {
        ampm = 'PM';
      }
      return `${match[1].padStart(2, '0')}:${match[2]}${ampm}`;
    }
    return clean.replace(/\s+/g, '').toUpperCase();
  }
  const parts = clean.split(':');
  if (parts.length < 2) return clean;
  let h = parseInt(parts[0], 10);
  if (isNaN(h)) return clean;
  if (forcePM && h >= 1 && h <= 7) {
    h += 12;
  }
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  const padH = String(h).padStart(2, '0');
  const m = String(parts[1] || '00').substring(0, 2).padStart(2, '0');
  return `${padH}:${m}${ampm}`;
};

export const formatScheduleTime = (scheduleStr) => {
  if (!scheduleStr) return '';
  let str = String(scheduleStr).trim();

  // Strip parenthetical notes like (Make-up)
  str = str.replace(/\([^)]+\)/g, '').trim();

  // Strip leading day name if present e.g. 'Wed ', 'Tuesday '
  str = str.replace(/^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)[a-z]*\.?,?\s*/i, '').trim();

  // Strip redundant trailing 24h end time if present (e.g. '-18:30', '- 18:30', '-19:00', '-16:00')
  // This occurs when a makeup schedule string contains start and end time (2 times), followed by an extra 3rd raw 24h time.
  str = str.replace(/-\s*\d{1,2}:\d{2}(?::\d{2})?\s*$/, (trailingMatch) => {
    const before = str.slice(0, str.length - trailingMatch.length);
    const timeCount = (before.match(/\d{1,2}:\d{2}/g) || []).length;
    if (timeCount >= 2) {
      return '';
    }
    return trailingMatch;
  }).trim();

  // Strip redundant 3rd time if present (e.g. '-06:30PM' when preceded by start and end time)
  str = str.replace(/-\s*\d{1,2}:\d{2}\s*(?:AM|PM|am|pm)?\s*$/i, (trailingMatch) => {
    const before = str.slice(0, str.length - trailingMatch.length);
    const timeCount = (before.match(/\d{1,2}:\d{2}/g) || []).length;
    if (timeCount >= 2) {
      return '';
    }
    return trailingMatch;
  }).trim();

  // Check if string contains two AM/PM times (e.g. '04:30PM-06:30PM' or '05:00AM - 07:00 PM')
  const ampmMatch = str.match(/(\d{1,2}:\d{2}\s*(?:AM|PM|am|pm))\s*-\s*(\d{1,2}:\d{2}\s*(?:AM|PM|am|pm))/i);
  if (ampmMatch) {
    let t1 = formatTimeAMPM(ampmMatch[1]);
    let t2 = formatTimeAMPM(ampmMatch[2]);
    const m1 = t1.match(/(\d{1,2}):(\d{2})(AM|PM)/i);
    const m2 = t2.match(/(\d{1,2}):(\d{2})(AM|PM)/i);
    if (m1 && m2) {
      const h1 = parseInt(m1[1], 10);
      const ampm1 = m1[3].toUpperCase();
      const ampm2 = m2[3].toUpperCase();
      if (ampm1 === 'AM' && ampm2 === 'PM' && h1 >= 1 && h1 <= 7) {
        t1 = `${String(h1).padStart(2, '0')}:${m1[2]}PM`;
      }
    }
    return `${t1} - ${t2}`;
  }

  // Handle 24-hour range (e.g. '16:30-18:30' or '05:00 - 07:00' or '05:00 - 19:00')
  const range24Match = str.match(/(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/);
  if (range24Match) {
    let [ , start, end ] = range24Match;
    let [ h1 ] = start.split(':').map(Number);
    let [ h2 ] = end.split(':').map(Number);
    const isSchoolAfternoon = (h2 >= 12 || (h2 >= 1 && h2 <= 8)) && (h1 >= 1 && h1 <= 7);
    const t1 = formatTimeAMPM(start, isSchoolAfternoon);
    const t2 = formatTimeAMPM(end, isSchoolAfternoon);
    return `${t1} - ${t2}`;
  }

  // Single AM/PM time
  const singleAmpm = str.match(/\b\d{1,2}:\d{2}\s*(?:AM|PM|am|pm)\b/i);
  if (singleAmpm) {
    return formatTimeAMPM(singleAmpm[0]);
  }

  // Single 24-hour time
  const single24Match = str.match(/\b\d{1,2}:\d{2}\b/);
  if (single24Match) {
    return formatTimeAMPM(single24Match[0]);
  }

  // If string contains no time digits, do not return dangling dashes or text
  if (!/\d{1,2}:\d{2}/.test(str)) {
    return '';
  }

  return str;
};

export const formatClassScheduleDisplay = (cls) => {
  if (!cls) return '';
  const isMakeup = Boolean(
    cls.isMakeup ||
    cls.is_makeup ||
    cls.class_type === 'makeup' ||
    (cls.name && cls.name.toLowerCase().includes('make-up')) ||
    (cls.class_name && cls.class_name.toLowerCase().includes('make-up'))
  );

  const rawTime = cls.makeup_time || cls.schedule || (cls.start_time ? `${cls.start_time}${cls.end_time ? ' - ' + cls.end_time : ''}` : '');
  const formattedTime = formatScheduleTime(rawTime);

  if (isMakeup) {
    const rawDate = cls.makeup_date || cls.start_date || cls.startDate || cls.date || '';
    let dateStr = '';
    if (rawDate) {
      try {
        const d = new Date(rawDate.includes('T') ? rawDate : `${rawDate}T00:00:00`);
        if (!isNaN(d.getTime())) {
          dateStr = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
        }
      } catch {
        dateStr = rawDate;
      }
    }

    if (!formattedTime) {
      // If a make-up class has no specific time slot, display only the date (e.g., Wed, Oct 28)
      return dateStr || cls.class_day || cls.day || 'Make-up Session';
    }

    return formattedTime;
  }

  return formattedTime || rawTime;
};

const DayGroup = ({ day, dateString, classes, campusId, campusName, beltsData, colorMap, onEdit, onDelete, onComplete, isTeacher, resolveTeacherNames }) => {
  const [isExpanded, setIsExpanded] = React.useState(true);
  const navigate = useNavigate();
  const campusPrefix = campusName ? `/${campusName}/${campusId}` : `/campus/${campusId}`;

  return (
    <div className="mb-8">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center gap-2 mb-4 group cursor-pointer w-full text-left outline-none"
      >
        <div className="w-6 h-6 rounded bg-slate-100 flex items-center justify-center text-slate-400 group-hover:text-[#1865F2] transition-colors">
          <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${isExpanded ? '' : '-rotate-90'}`} />
        </div>
        <h2 className="text-xl font-black text-slate-800">
          {day}
          {dateString && <span className="text-base text-slate-400 font-medium ml-2">({dateString})</span>}
        </h2>
        <div className="flex-1 h-px bg-slate-100 ml-4"></div>
      </button>

      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 pb-4">
              {classes.map((cls, index) => {
                const hex = resolveColor(cls.beltColor);

                return (
                  <motion.div
                    key={cls.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: index * 0.04 }}
                    onClick={(e) => {
                      if (cls.isMakeup) {
                        const targetId = cls.parentClassId || (classes.find(c => !c.isMakeup && c.name === cls.name)?.id) || cls.id || 'unknown';
                        const targetBeltId = cls.beltId || (classes.find(c => c.id === targetId)?.beltId) || beltsData.find(b => b.name === cls.beltName || `${b.name} Belt` === cls.beltName)?.id || beltId || beltsData[0]?.id || 'unknown';

                        sessionStorage.setItem('activeCampName', cls.name);
                        const makeupContext = {
                          isMakeup: true,
                          makeupDate: cls.makeup_date,
                          makeupId: cls.id,
                          makeupIds: cls.makeupIds || (cls.id ? [cls.id] : []),
                          studentIds: cls.studentIds || [],
                          student_ids: cls.studentIds || [],
                          studentNames: cls.studentNames || [],
                          student_names: cls.studentNames || [],
                          students: cls.studentsList && cls.studentsList.length > 0 ? cls.studentsList : cls.students,
                          className: cls.name,
                          makeupClass: cls,
                          sprintId: cls.sprint_id || cls.sprintId,
                          lessonIds: cls.lesson_ids || cls.lessonIds,
                          lessonId: cls.lesson_id || cls.lessonId,
                          notes: cls.notes
                        };
                        sessionStorage.setItem(`activeMakeup_${targetId}`, JSON.stringify(makeupContext));
                        if (cls.id && String(cls.id) !== String(targetId)) {
                          sessionStorage.setItem(`activeMakeup_${cls.id}`, JSON.stringify(makeupContext));
                        }

                        const qParams = new URLSearchParams();
                        qParams.set('is_makeup', 'true');
                        if (cls.makeup_date) qParams.set('makeup_date', cls.makeup_date);
                        if (cls.id) qParams.set('makeup_id', cls.id);
                        navigate(`${campusPrefix}/belts/${targetBeltId}/classes/${targetId}/reports?${qParams.toString()}`, {
                          state: makeupContext
                        });
                      } else {
                        sessionStorage.setItem('activeCampName', cls.name);
                        sessionStorage.removeItem(`activeMakeup_${cls.id}`);
                        navigate(`${campusPrefix}/belts/${cls.beltId}/classes/${cls.id}/reports`);
                      }
                    }}
                    className={`relative w-full bg-white border border-slate-200 rounded-2xl shadow-sm hover:shadow-md hover:border-[#1865F2]/30 transition-all duration-300 cursor-pointer group flex flex-col justify-between overflow-visible ${cls.isMakeup ? 'pt-10 pb-5 px-5' : 'p-5'}`}
                  >
                    {/* Make-up Top Banner */}
                    {cls.isMakeup && (
                      <div className={`absolute top-0 left-0 right-0 border-b text-[10px] font-black uppercase tracking-widest py-1.5 px-5 rounded-t-2xl flex items-center justify-between z-10 ${cls.isReplacement ? 'bg-gradient-to-r from-purple-50 to-fuchsia-50 border-purple-100/50 text-purple-600' : 'bg-gradient-to-r from-orange-50 to-amber-50 border-orange-100/50 text-orange-600'}`}>
                        <div className="flex items-center gap-1.5">
                          <CalendarDays className="w-3.5 h-3.5" />
                          {cls.badgeLabel || 'Make-up Session'}
                        </div>
                      </div>
                    )}

                    <div>
                      <div className={`absolute right-4 flex flex-col gap-1.5 items-center ${cls.isMakeup ? 'top-10' : 'top-5'} transition-transform group-hover:scale-110`}>
                        <div className="w-1.5 h-1.5 rounded-full opacity-60" style={{ backgroundColor: hex }} />
                        <div className="w-1 h-1 rounded-full opacity-40" style={{ backgroundColor: hex }} />
                        <div className="w-0.5 h-0.5 rounded-full opacity-20" style={{ backgroundColor: hex }} />
                      </div>

                      {/* Header */}
                      <div className="flex items-center gap-3 mb-2 pr-6 flex-wrap">
                        <div className="flex items-center gap-2">
                          <div className="w-2.5 h-2.5 rounded-full shadow-sm" style={{ backgroundColor: hex }} />
                          <span className="text-[9px] font-black uppercase tracking-widest" style={{ color: hex }}>{cls.beltName}</span>
                        </div>
                      </div>

                      {/* Title */}
                      <div className="flex items-start justify-between gap-1.5 mb-1">
                        <h4 className="text-[15px] font-black text-slate-800 group-hover:text-[#1865F2] transition-colors leading-tight line-clamp-2 pr-6">
                          {cls.name}
                        </h4>
                        {campusName && <div className="text-xs text-slate-500 mt-1" title={campusName}>{campusName}</div>}
                      </div>

                      {/* Schedule */}
                      <p className="text-[10px] text-[#1865F2] font-bold mt-2">
                        {formatClassScheduleDisplay(cls)}
                      </p>

                      {/* Date Range - avoid duplicate date if make-up has no time slot */}
                      {(!cls.isMakeup || formatScheduleTime(cls.schedule || cls.makeup_time)) && (cls.start_date || cls.startDate) && (
                        <p className="text-[9px] text-slate-400 mt-0.5">
                          {new Date(cls.start_date || cls.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                          {(cls.end_date || cls.endDate) && (cls.start_date || cls.startDate) !== (cls.end_date || cls.endDate) ? ` - ${new Date(cls.end_date || cls.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}` : ''}
                        </p>
                      )}

                      {/* Assigned Teacher */}
                      <div className="mt-1 text-[10px] flex items-start gap-1">
                        <span className="font-semibold text-slate-400 mt-0.5">Teacher(s):</span>
                        <div className="flex flex-col gap-0.5">
                          {(() => {
                            const resolved = resolveTeacherNames(cls.teacherIds);
                            const names = resolved.length > 0 
                              ? resolved 
                              : (Array.isArray(cls.teacherNames) && cls.teacherNames.length > 0 
                                  ? cls.teacherNames 
                                  : (cls.teacher && cls.teacher !== 'Unassigned' ? [cls.teacher] : (cls.teacher_name ? [cls.teacher_name] : [])));
                            return names.length > 0 ? (
                              names.map((name, i) => (
                                <span key={i} className="font-bold text-[#1865F2] truncate max-w-[180px]">
                                  {name}
                                </span>
                              ))
                            ) : (
                              <span className="font-bold text-red-500 truncate max-w-[180px]">
                                Unassigned
                              </span>
                            );
                          })()}
                        </div>
                      </div>

                      {/* Students */}
                      <p className="text-[10px] text-slate-500 mt-2.5 leading-relaxed">
                        <span className="font-bold">{cls.students}</span> {Number(cls.students) === 1 ? 'active student' : 'active students'}
                      </p>
                    </div>

                    {/* Actions Row */}
                    {!isTeacher && (
                      <div className="mt-3 flex items-center justify-start gap-1">
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); onEdit(cls); }}
                          className="p-1 px-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all cursor-pointer flex items-center gap-1 text-[9px] font-bold"
                          title="Edit Class"
                        >
                          <Edit2 className="w-3 h-3" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); onComplete(cls); }}
                          className="p-1 px-1.5 rounded-md text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 transition-all cursor-pointer flex items-center gap-1 text-[9px] font-bold"
                          title="Complete Class"
                        >
                          <CheckCircle className="w-3 h-3" /> Complete
                        </button>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); onDelete(cls); }}
                          className="p-1 px-1.5 rounded-md text-slate-300 hover:text-red-500 hover:bg-red-50 transition-all cursor-pointer flex items-center gap-1 text-[9px] font-bold"
                          title="Delete Class"
                        >
                          <Trash2 className="w-3 h-3" /> Delete
                        </button>
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default function BeltList() {
  const navigate = useNavigate();
  const { user, fetchUsers } = useAuthStore();

  const userRole = user?.role?.toLowerCase() || '';
  const isSuperOrSpecial = userRole === 'super_admin' || userRole === 'special_admin';
  const eligibleTabs = isSuperOrSpecial
    ? ["teacher", "director", "admin", "special_admin", "super_admin"]
    : ["teacher", "director", "admin"];

  const isTeacher = user?.role === 'teacher';
  const [viewMode, setViewMode] = useState('grid');
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState({ open: false, classObj: null });
  const [statusDialog, setStatusDialog] = useState({ open: false, classObj: null, action: 'complete' });
  const [validationErrors, setValidationErrors] = useState({});
  const { campusId, beltId, campusName } = useParams();
  const _campusName = campusName || sessionStorage.getItem('activeCampusNameSlug') || 'campus';
  const campusPrefix = `/${_campusName}/${campusId}`;

  const {
    campuses, fetchCampuses,
    belts: storeBeltsData, fetchBelts,
    teachers, fetchTeachers,
    students: storeStudents, fetchStudents,
    camps, fetchCamps,
    beltClasses, fetchBeltClasses,
    addTeacher, updateTeacher
  } = useDataStore();

  const storeUsers = useAuthStore.getState().users || [];
  const allStaffRaw = [...(teachers || []), ...storeUsers];
  const allStaff = Array.from(new Map(allStaffRaw.map(item => {
    let role = item.role || item.admin_role || 'Teacher';
    return [
      item.id || item.admin_id,
      {
        id: item.id || item.admin_id,
        name: item.name || item.admin_name || item.email,
        role: String(role).replace(/_/g, ' '),
        rawRole: String(role).toLowerCase()
      }
    ];
  })).values());

  const resolveTeacherNames = (teacherIds) => {
    if (!teacherIds || teacherIds.length === 0) return [];
    return teacherIds.map(id => {
      const staff = allStaff.find(s => String(s.id) === String(id));
      return staff ? staff.name : null;
    }).filter(n => n);
  };

  const actualCampusId = useMemo(() => {
    if (!campusId && !campusName) return '9d52c632-c4f7-4205-9d3f-e02c0a70d810';
    const found = campuses.find(c => {
      const slug = (c.name || '').toLowerCase().replace(/\s+/g, '-');
      return (
        String(c.id) === String(campusId) ||
        slug === campusId ||
        slug === campusName ||
        (c.name || '').toLowerCase() === (campusName || '').toLowerCase()
      );
    });
    return found ? String(found.id) : (campusId || '9d52c632-c4f7-4205-9d3f-e02c0a70d810');
  }, [campusId, campusName, campuses]);

  const beltsData = storeBeltsData && storeBeltsData.length > 0 && storeBeltsData[0].name
    ? storeBeltsData
    : fallbackBeltsData;

  const getClassStatusOverrides = useCallback(() => {
    try {
      const raw = localStorage.getItem(`class_status_overrides_${actualCampusId}`);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }, [actualCampusId]);

  const updateClassStatusOverride = useCallback((id, status) => {
    try {
      const raw = localStorage.getItem(`class_status_overrides_${actualCampusId}`);
      const current = raw ? JSON.parse(raw) : {};
      current[String(id)] = status;
      localStorage.setItem(`class_status_overrides_${actualCampusId}`, JSON.stringify(current));
    } catch (e) {
      console.error("Failed to update class status override in localStorage", e);
    }
  }, [actualCampusId]);

  const removeClassStatusOverride = useCallback((id) => {
    try {
      const raw = localStorage.getItem(`class_status_overrides_${actualCampusId}`);
      if (!raw) return;
      const current = JSON.parse(raw);
      delete current[String(id)];
      localStorage.setItem(`class_status_overrides_${actualCampusId}`, JSON.stringify(current));
    } catch (e) {
      console.error("Failed to remove class status override from localStorage", e);
    }
  }, [actualCampusId]);

  const loadClassesOverview = async () => {
    setLoading(true);
    try {
      // Fetch regular belt classes and makeup classes in parallel via the 2 dedicated endpoints
      const [regularClassesRes, makeupClassesRes] = await Promise.all([
        api.get('/belts/classes', { params: { campus_id: actualCampusId }, skipGlobalErrorLogging: true }).catch(() => null),
        api.get('/makeup', { params: { campus_id: actualCampusId }, skipGlobalErrorLogging: true }).catch(() => null)
      ]);

      let nonMakeupItems = Array.isArray(regularClassesRes?.data) ? regularClassesRes.data : [];
      let rawMakeupItems = Array.isArray(makeupClassesRes?.data) ? makeupClassesRes.data.map(m => ({ ...m, is_makeup: true, isMakeup: true })) : [];

      // Fallback to /belts/classes/overview if the new endpoints are not yet available
      if (regularClassesRes === null && makeupClassesRes === null) {
        const response = await api.get('/belts/classes/overview', { params: { campus_id: actualCampusId }, skipGlobalErrorLogging: true }).catch(() => ({ data: [] }));
        const rawData = Array.isArray(response.data) ? response.data : [];
        nonMakeupItems = [];
        rawMakeupItems = [];
        rawData.forEach(c => {
          const isMakeup = Boolean(
            c.is_makeup ||
            c.class_type === 'makeup' ||
            c.makeup_id ||
            c.makeup_date ||
            (c.badge_label && c.badge_label.toLowerCase().includes('make-up')) ||
            (c.class_name && c.class_name.toLowerCase().includes('make-up'))
          );
          if (isMakeup) {
            rawMakeupItems.push(c);
          } else {
            nonMakeupItems.push(c);
          }
        });
      }

      const statusOverrides = getClassStatusOverrides();

      // Consolidate make-up class records that belong to the same session
      const makeupGroups = new Map();

      rawMakeupItems.forEach(c => {
        const campusKey = String(c.campus_id || actualCampusId || '').trim();
        const resolvedClassName = (c.class_name || c.course_name || c.name || '').trim();

        // Match parent class from nonMakeupItems by ID or Name
        const matchingParent = nonMakeupItems.find(p => {
          const pId = String(p.class_id || p.id || '');
          const pName = (p.class_name || p.name || '').trim().toLowerCase();
          const cParentId = String(c.parent_class_id || c.parentClassId || '').trim();
          if (cParentId && pId === cParentId) return true;
          if (resolvedClassName && pName && (pName === resolvedClassName.toLowerCase())) return true;
          return false;
        });

        const parentClassId = c.parent_class_id || c.parentClassId || matchingParent?.class_id || matchingParent?.id || (c.is_makeup || c.class_type === 'makeup' || c.makeup_id ? (c.class_id || c.camp_id) : '') || '';
        const classKey = String(parentClassId || resolvedClassName || c.belt_name || c.belt_id || '').toLowerCase().trim();
        const rawDate = c.makeup_date || c.start_date || c.startDate || '';
        const dateKey = String(rawDate).split('T')[0].split(' ')[0].trim();
        const rawTime = String(c.makeup_time || c.schedule || `${c.start_time || ''}-${c.end_time || ''}`);
        const normalizedTime = formatScheduleTime(rawTime);
        const timeKey = normalizedTime.replace(/\s+/g, '').toLowerCase();

        const rawTeacherName = c.teacher_name || (Array.isArray(c.teacher_names) ? c.teacher_names.join(', ') : '');
        const rawTeacherId = c.teacher_id || (Array.isArray(c.teacher_ids) ? c.teacher_ids[0] : '');
        const matchedTeacher = (Array.isArray(allStaff) ? allStaff : []).find(t =>
          (rawTeacherId && String(t.id) === String(rawTeacherId)) ||
          (rawTeacherName && String(t.name).toLowerCase() === String(rawTeacherName).toLowerCase())
        );
        const teacherKey = String(matchedTeacher?.id || rawTeacherId || rawTeacherName || '').toLowerCase().trim();

        const groupKey = `${campusKey}__${classKey}__${dateKey}__${timeKey}__${teacherKey}`;

        // 1. Gather all student IDs from all possible representations
        const initialStudentIds = [];
        if (Array.isArray(c.student_ids)) {
          c.student_ids.forEach(id => {
            const s = String(id).trim();
            if (s && !initialStudentIds.includes(s)) initialStudentIds.push(s);
          });
        } else if (typeof c.student_ids === 'string' && c.student_ids.trim()) {
          try {
            const parsed = JSON.parse(c.student_ids);
            if (Array.isArray(parsed)) {
              parsed.forEach(id => {
                const s = String(id).trim();
                if (s && !initialStudentIds.includes(s)) initialStudentIds.push(s);
              });
            }
          } catch {
            c.student_ids.split(',').forEach(id => {
              const s = id.trim();
              if (s && !initialStudentIds.includes(s)) initialStudentIds.push(s);
            });
          }
        }

        if (Array.isArray(c.students)) {
          c.students.forEach(st => {
            const id = st.id || st.student_id;
            if (id && !initialStudentIds.includes(String(id))) {
              initialStudentIds.push(String(id));
            }
          });
        }

        if (Array.isArray(c.enrollments)) {
          c.enrollments.forEach(en => {
            const id = en.student_id || en.id;
            if (id && !initialStudentIds.includes(String(id))) {
              initialStudentIds.push(String(id));
            }
          });
        }

        const rawStudentId = c.student_id || c.studentId;
        if (rawStudentId && !initialStudentIds.includes(String(rawStudentId))) {
          initialStudentIds.push(String(rawStudentId));
        }

        // Check if session student IDs were stored during creation
        try {
          const sessionMap = JSON.parse(localStorage.getItem(`makeup_session_students_${actualCampusId}`) || '{}');
          const storedIds = sessionMap[`${parentClassId}__${dateKey}`] ||
            (c.parent_class_id ? sessionMap[`${c.parent_class_id}__${dateKey}`] : null) ||
            (c.class_id ? sessionMap[`${c.class_id}__${dateKey}`] : null) ||
            (resolvedClassName ? sessionMap[`${resolvedClassName.toLowerCase().trim()}__${dateKey}`] : null) ||
            (c.class_name ? sessionMap[`${c.class_name.toLowerCase().trim()}__${dateKey}`] : null);
          if (Array.isArray(storedIds) && storedIds.length > 0) {
            storedIds.forEach(id => {
              const s = String(id).trim();
              if (s && !initialStudentIds.includes(s)) initialStudentIds.push(s);
            });
          }
        } catch {
          // ignore
        }

        // 2. Gather / resolve student names
        const initialStudentNames = [];
        if (Array.isArray(c.student_names)) {
          c.student_names.forEach(n => {
            if (n && !initialStudentNames.includes(n)) initialStudentNames.push(n);
          });
        } else if (typeof c.student_names === 'string' && c.student_names.trim()) {
          try {
            const parsed = JSON.parse(c.student_names);
            if (Array.isArray(parsed)) {
              parsed.forEach(n => {
                if (n && !initialStudentNames.includes(n)) initialStudentNames.push(n);
              });
            }
          } catch {
            c.student_names.split(',').forEach(n => {
              const name = n.trim();
              if (name && !initialStudentNames.includes(name)) initialStudentNames.push(name);
            });
          }
        }

        if (Array.isArray(c.students)) {
          c.students.forEach(st => {
            const name = st.name || (st.first_name ? `${st.first_name} ${st.last_name || ''}`.trim() : null);
            if (name && !initialStudentNames.includes(name)) {
              initialStudentNames.push(name);
            }
          });
        }

        const rawStudentName = c.student_name || c.studentName || (c.first_name ? `${c.first_name} ${c.last_name || ''}`.trim() : null);
        if (rawStudentName && !initialStudentNames.includes(rawStudentName)) {
          initialStudentNames.push(rawStudentName);
        }

        // Resolve missing names via storeStudents
        initialStudentIds.forEach((sId, idx) => {
          if (!initialStudentNames[idx]) {
            const found = (Array.isArray(storeStudents) ? storeStudents : []).find(st => String(st.id || st.student_id) === String(sId));
            if (found) {
              const name = found.name || `${found.first_name || ''} ${found.last_name || ''}`.trim();
              if (name) initialStudentNames[idx] = name;
            }
          }
        });

        // 3. Construct studentList objects
        const studentList = [];
        initialStudentIds.forEach((sId, idx) => {
          studentList.push({
            id: sId,
            name: initialStudentNames[idx] || undefined,
            attendance_id: c.attendance_id
          });
        });
        if (Array.isArray(c.students)) {
          c.students.forEach(st => {
            const stId = st.id || st.student_id;
            if (!studentList.some(s => String(s.id) === String(stId))) {
              studentList.push(st);
            }
          });
        }
        if (studentList.length === 0 && (rawStudentId || rawStudentName)) {
          studentList.push({
            id: rawStudentId,
            name: rawStudentName || undefined,
            attendance_id: c.attendance_id
          });
        }

        const declaredCount = Number(c.students_count) || Number(c.student_count) || Number(c.students) || 0;
        const totalCount = Math.max(
          declaredCount,
          initialStudentIds.length,
          initialStudentNames.length,
          studentList.length,
          rawStudentId ? 1 : 0
        );

        const mId = c.makeup_id || c.class_id || c.id;
        if (!makeupGroups.has(groupKey)) {
          makeupGroups.set(groupKey, {
            ...c,
            makeup_ids: mId ? [mId] : [],
            student_ids: [...initialStudentIds],
            student_names: [...initialStudentNames],
            studentsList: [...studentList],
            total_students_count: totalCount,
            raw_items: [c]
          });
        } else {
          const group = makeupGroups.get(groupKey);
          group.raw_items.push(c);

          if (mId && !group.makeup_ids.includes(mId)) {
            group.makeup_ids.push(mId);
          }

          initialStudentIds.forEach(sId => {
            if (!group.student_ids.includes(sId)) {
              group.student_ids.push(sId);
            }
          });

          initialStudentNames.forEach(sName => {
            if (sName && !group.student_names.includes(sName)) {
              group.student_names.push(sName);
            }
          });

          studentList.forEach(st => {
            const stId = st.id || st.student_id;
            const exists = group.studentsList.some(s =>
              (s.id && stId && String(s.id) === String(stId)) ||
              (s.name && st.name && s.name === st.name)
            );
            if (!exists) {
              group.studentsList.push(st);
            }
          });

          group.total_students_count = Math.max(
            group.total_students_count,
            declaredCount,
            group.student_ids.length,
            group.student_names.length,
            group.studentsList.length
          );

          if (c.status === 'completed' || c.is_completed) {
            group.is_completed = true;
          }
          if (c.is_replacement) {
            group.is_replacement = true;
          }
        }
      });

      const consolidatedMakeupList = Array.from(makeupGroups.values()).map(g => {
        const finalStudentCount = Math.max(
          g.student_ids.length,
          g.student_names.length,
          g.studentsList.length,
          g.total_students_count,
          1
        );
        return {
          ...g,
          students_count: finalStudentCount,
          id: g.makeup_ids[0] || g.id,
          makeup_id: g.makeup_ids[0] || g.makeup_id
        };
      });



      const processedRawData = [...nonMakeupItems, ...consolidatedMakeupList];

      const mapped = processedRawData.map(c => {
        const id = c.makeup_id || c.id || c.class_id;
        const makeupIds = Array.isArray(c.makeup_ids) && c.makeup_ids.length > 0 ? c.makeup_ids : (c.makeup_id ? [c.makeup_id] : (c.id ? [c.id] : []));
        const overriddenStatus = makeupIds.map(mId => statusOverrides[String(mId)]).find(Boolean) || statusOverrides[String(id)];
        const status = overriddenStatus || c.status || (c.is_completed ? 'completed' : 'active');
        const isCompleted = status === 'completed';
        const isActive = isCompleted ? false : (c.is_active !== undefined ? c.is_active : true);

        // Resolve student names if missing
        let resolvedStudentNames = Array.isArray(c.student_names) ? [...c.student_names] : (c.student_name ? [c.student_name] : []);
        const sIds = Array.isArray(c.student_ids) ? c.student_ids : (c.student_id ? [c.student_id] : []);
        if (resolvedStudentNames.length < sIds.length && sIds.length > 0) {
          resolvedStudentNames = sIds.map((sId, idx) => {
            if (resolvedStudentNames[idx]) return resolvedStudentNames[idx];
            const found = (Array.isArray(storeStudents) ? storeStudents : []).find(st => String(st.id || st.student_id) === String(sId));
            return found ? (found.name || `${found.first_name || ''} ${found.last_name || ''}`.trim()) : 'Student';
          });
        }

        const mappedStudentsList = (c.studentsList && c.studentsList.length > 0)
          ? c.studentsList.map((st, idx) => ({
              ...st,
              id: st.id || sIds[idx],
              name: st.name || resolvedStudentNames[idx] || 'Student'
            }))
          : sIds.map((sId, idx) => ({ id: sId, name: resolvedStudentNames[idx] || 'Student' }));

        const finalComputedCount = Math.max(
          Number(c.students_count) || 0,
          Number(c.student_count) || 0,
          Number(c.total_students_count) || 0,
          mappedStudentsList.length,
          sIds.length,
          resolvedStudentNames.length
        );

        return {
          ...c,
          id,
          makeupIds,
          studentIds: sIds,
          student_ids: sIds,
          studentNames: resolvedStudentNames,
          student_names: resolvedStudentNames,
          studentsList: mappedStudentsList,
          status,
          is_completed: isCompleted,
          is_active: isActive,
          beltId: c.belt_id,
          campusId: c.campus_id,
          name: c.class_name || c.course_name,
          beltName: c.belt_name || 'Unknown Belt',
          beltColor: c.belt_color || c.beltColor || 'Blue',
          isMakeup: Boolean(c.isMakeup || c.is_makeup || c.class_type === 'makeup' || c.makeup_id || c.makeup_date),
          isReplacement: c.is_replacement || false,
          badgeLabel: c.badge_label || (Boolean(c.isMakeup || c.is_makeup || c.class_type === 'makeup' || c.makeup_id || c.makeup_date) ? 'Make-up Session' : null),
          makeup_date: c.makeup_date || c.start_date || null,
          start_date: c.start_date || c.makeup_date || null,
          end_date: c.end_date || c.makeup_date || null,
          originalClassDate: c.original_class_date || null,
          parentClassId: c.parent_class_id || (c.is_makeup ? c.class_id : null),
          teacherIds: c.teacher_ids || (c.teacher_id ? [c.teacher_id] : []),
          teacherNames: c.teacher_names || (c.teacher_name ? [c.teacher_name] : []),
          teacher: (c.teacher_names && c.teacher_names.length > 0) ? c.teacher_names.join(', ') : (c.teacher_name || 'Unassigned'),
          currentSprintId: c.current_sprint_id,
          currentLessonId: c.current_lesson_id,
          students: finalComputedCount
        };
      });



      // Filter out regular classes that have been replaced by a make-up class this week
      const replacementMakeupParentIds = mapped
        .filter(c => c.isMakeup && c.isReplacement && c.parentClassId)
        .map(c => String(c.parentClassId));

      const finalClasses = mapped.filter(c =>
        (c.isMakeup || !replacementMakeupParentIds.includes(String(c.id)))
      );

      setClasses(finalClasses);
    } catch (err) {
      console.error("Failed to load classes overview:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClassesOverview();
    // Store the campusName slug so navigations always use the correct prefixed URL
    if (campusName) sessionStorage.setItem('activeCampusNameSlug', campusName);
  }, [campusId, actualCampusId]);

  const campusDisplayName = campuses.find(c => String(c.id) === String(campusId))?.name || `CAMPUS ${campusId || '1'}`;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [teacherSearch, setTeacherSearch] = useState('');
  const [showTeacherPopover, setShowTeacherPopover] = useState(false);
  const [tempSelectedTeacherIds, setTempSelectedTeacherIds] = useState([]);
  const [showMakeupTeacherPopover, setShowMakeupTeacherPopover] = useState(false);
  const [tempSelectedMakeupTeacherId, setTempSelectedMakeupTeacherId] = useState(null);
  const [activeRoleTab, setActiveRoleTab] = useState('teacher');

  useEffect(() => {
    if (isModalOpen) {
      if (fetchBelts) fetchBelts().catch(() => {});
      if (campuses.length === 0 && fetchCampuses) fetchCampuses().catch(() => {});
      if (fetchTeachers) fetchTeachers(actualCampusId, true).catch(() => {});
      if (fetchStudents && (!storeStudents || storeStudents.length === 0)) {
        fetchStudents('all', actualCampusId, 1, 1000).catch(() => {});
      }
      if (fetchUsers) fetchUsers().catch(() => {});
    }
  }, [isModalOpen, campuses.length, fetchCampuses, fetchTeachers, fetchStudents, fetchBelts, fetchUsers, actualCampusId, storeStudents]);
  const [editingClassId, setEditingClassId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isNameEdited, setIsNameEdited] = useState(false);
  const [sprints, setSprints] = useState([]);

  // Make-up class state
  const [classTypeFilter, setClassTypeFilter] = useState('All'); // 'All', 'Regular', 'Makeup'
  const [classStatusFilter, setClassStatusFilterState] = useState(() => {
    return sessionStorage.getItem('belt_class_status_filter') || 'Active';
  });
  const setClassStatusFilter = (val) => {
    sessionStorage.setItem('belt_class_status_filter', val);
    setClassStatusFilterState(val);
  };
  const [makeupCategory, setMakeupCategory] = useState('upcoming'); // 'upcoming', 'completed', 'needs-makeup'
  const [isMakeupClass, setIsMakeupClass] = useState(false);
  const [isReplacementToggle, setIsReplacementToggle] = useState(false);
  const [pendingMakeups, setPendingMakeups] = useState([]);

  useEffect(() => {
    if (classTypeFilter === 'Makeup' && makeupCategory === 'needs-makeup' && actualCampusId) {
      api.get(`/attendance/pending-makeups/${actualCampusId}`)
        .then(res => {
          if (Array.isArray(res.data)) {
            const groupedMap = new Map();
            res.data.forEach(pending => {
              const key = `${pending.camp_id}-${pending.attendance_date}`;
              if (!groupedMap.has(key)) {
                groupedMap.set(key, {
                  ...pending,
                  students: [{ id: pending.student_id, name: pending.student_name, attendance_id: pending.attendance_id }]
                });
              } else {
                const group = groupedMap.get(key);
                group.students.push({ id: pending.student_id, name: pending.student_name, attendance_id: pending.attendance_id });
              }
            });
            setPendingMakeups(Array.from(groupedMap.values()));
          }
        })
        .catch(err => console.error("Failed to load pending makeups:", err));
    }
  }, [classTypeFilter, makeupCategory, actualCampusId]);
  const [makeupDetails, setMakeupDetails] = useState({ parent_class_id: '', teacher_id: '', date: '', day: '', start_time: '17:00', end_time: '19:00', lessons: '', attendance_id: '' });
  const [makeupSprints, setMakeupSprints] = useState([]);
  const [loadingMakeupSprints, setLoadingMakeupSprints] = useState(false);
  const [selectedMakeupSprintId, setSelectedMakeupSprintId] = useState(null);
  const [selectedMakeupLessonIds, setSelectedMakeupLessonIds] = useState([]);
  const [activeActionMenuId, setActiveActionMenuId] = useState(null);
  const [makeupStep, setMakeupStep] = useState(1);
  const [dynamicStudents, setDynamicStudents] = useState([]);
  const [selectedStudents, setSelectedStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [showMakeupSuccess, setShowMakeupSuccess] = useState(false);
  const [makeupSuccessMessage, setMakeupSuccessMessage] = useState('');
  const [newClass, setNewClass] = useState({
    class_name: '',
    belt_id: '',
    current_sprint_id: '',
    current_lesson_id: '',
    teacher_ids: [],
    class_day: '',
    start_time: '17:00',
    end_time: '19:00',
    start_date: '',
    end_date: ''
  });

  const formatTimeForInput = (t) => {
    if (!t) return '';
    try {
      if (t.toUpperCase().includes('M')) {
        const d = new Date('1970-01-01 ' + t);
        return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
      }
      return t;
    } catch { return t; }
  };

  const formatTimeForAPI = (t) => {
    if (!t) return null;
    try {
      if (!t.toUpperCase().includes('M')) {
        const [hours, minutes] = t.split(':');
        let h = parseInt(hours, 10);
        if (h >= 1 && h <= 7) h += 12;
        const d = new Date();
        d.setHours(h);
        d.setMinutes(parseInt(minutes, 10));
        return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
      }
      return t;
    } catch { return t; }
  };

  useEffect(() => {
    if (newClass.belt_id) {
      api.get('/belts/sprints/list', { params: { belt_id: newClass.belt_id } })
        .then(res => setSprints(Array.isArray(res.data) ? res.data : []))
        .catch(() => setSprints([]));
    } else {
      setSprints([]);
    }
  }, [newClass.belt_id]);

  useEffect(() => {
    if (!isMakeupClass && !isNameEdited && isModalOpen) {
      const beltName = beltsData.find(b => String(b.id) === String(newClass.belt_id))?.name || '';
      const day = newClass.class_day || '';

      let generatedName = '';
      if (beltName && day) {
        generatedName = `${beltName} - ${day}`;
      } else if (day) {
        generatedName = `${day} Class`;
      } else if (beltName) {
        generatedName = `${beltName} Class`;
      }

      if (generatedName && newClass.class_name !== generatedName) {
        setNewClass(prev => ({ ...prev, class_name: generatedName }));
      }
    }
  }, [newClass.belt_id, newClass.class_day, newClass.start_time, isMakeupClass, isNameEdited, editingClassId, beltsData, isModalOpen]);

  const handleCreateClass = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setValidationErrors({});

    // Validate make-up class or regular class
    if (isMakeupClass) {
      if (!makeupDetails.parent_class_id) {
        setValidationErrors({ general: "Please select a class to make up for." });
        setIsSubmitting(false);
        return;
      }
      if (selectedStudents.length === 0) {
        setValidationErrors({ general: "Please select at least one student for the make-up class." });
        setIsSubmitting(false);
        return;
      }
      if (!makeupDetails.date) {
        setValidationErrors({ general: "Please select a date for the make-up class." });
        setIsSubmitting(false);
        return;
      }
      if (!makeupDetails.teacher_id) {
        setValidationErrors({ general: "Please assign a teacher for the make-up class." });
        setIsSubmitting(false);
        return;
      }
      if (makeupDetails.start_time && makeupDetails.end_time && makeupDetails.start_time >= makeupDetails.end_time) {
        setValidationErrors({ end_time: "End time must be after the start time." });
        setIsSubmitting(false);
        return;
      }
    } else {
      if (newClass.start_time && newClass.end_time && newClass.start_time >= newClass.end_time) {
        setValidationErrors({ end_time: "End time must be after the start time." });
        setIsSubmitting(false);
        return;
      }
      if (newClass.start_date && newClass.end_date && newClass.start_date > newClass.end_date) {
        setValidationErrors({ end_date: "End date must be after or equal to the start date." });
        setIsSubmitting(false);
        return;
      }
      if (newClass.start_date && newClass.end_date && newClass.class_day) {
        const startDate = new Date(newClass.start_date + 'T00:00:00');
        const endDate = new Date(newClass.end_date + 'T00:00:00');
        const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
        const targetDay = days.indexOf(newClass.class_day.toLowerCase());

        if (targetDay !== -1) {
          const diffDays = Math.floor((endDate - startDate) / (1000 * 60 * 60 * 24));
          if (diffDays < 7) {
            let hasTargetDay = false;
            for (let i = 0; i <= diffDays; i++) {
              const checkDate = new Date(startDate);
              checkDate.setDate(startDate.getDate() + i);
              if (checkDate.getDay() === targetDay) {
                hasTargetDay = true;
                break;
              }
            }
            if (!hasTargetDay) {
              setValidationErrors({ end_date: `The selected date range does not contain any ${newClass.class_day}s.` });
              setIsSubmitting(false);
              return;
            }
          }
        }
      }
    }

    if (!isMakeupClass) {
      if (!newClass.belt_id) {
        setValidationErrors({ belt_id: "Please select a belt level." });
        setIsSubmitting(false);
        return;
      }
      if (!newClass.class_name?.trim()) {
        setValidationErrors({ class_name: "Class name is required." });
        setIsSubmitting(false);
        return;
      }
    }

    try {
      if (isMakeupClass) {
        const parentClass = classes.find(c => String(c.id) === String(makeupDetails.parent_class_id));
        if (!parentClass && !editingClassId) {
          setValidationErrors({ parent_class_id: "Parent class not found." });
          setIsSubmitting(false);
          return;
        }

        // Parse date for class_day
        const [year, month, day] = makeupDetails.date.split('-');
        const dateObj = new Date(year, month - 1, day);
        const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'long' });

        if (editingClassId) {
          await api.delete(`/makeup/${editingClassId}`).catch(() => { });
        }

        // Calculate time and selection variables before constructing payloads
        const isAllSelected = dynamicStudents.length > 0 && selectedStudents.length === dynamicStudents.length;
        const formattedStartTime = makeupDetails.start_time ? formatTimeForAPI(makeupDetails.start_time) : null;
        const formattedEndTime = makeupDetails.end_time ? formatTimeForAPI(makeupDetails.end_time) : null;
        const formattedMakeupTime = formattedStartTime
          ? `${formattedStartTime}${formattedEndTime ? ' - ' + formattedEndTime : ''}`
          : null;

        // Persist session student list locally so that even if backend returns incomplete records, the full list is retained
        try {
          const sessionKey = `${makeupDetails.parent_class_id}__${makeupDetails.date}`;
          const currentMap = JSON.parse(localStorage.getItem(`makeup_session_students_${actualCampusId}`) || '{}');
          currentMap[sessionKey] = selectedStudents;
          if (parentClass?.name) {
            currentMap[`${parentClass.name.toLowerCase().trim()}__${makeupDetails.date}`] = selectedStudents;
          }
          localStorage.setItem(`makeup_session_students_${actualCampusId}`, JSON.stringify(currentMap));
        } catch (e) {
          console.warn("Could not save makeup session students locally", e);
        }

        // 1. Create real make-up belt class entity and enroll all selected students
        try {
          const classPayload = {
            class_name: parentClass ? parentClass.name : (classes.find(c => c.id === makeupDetails.parent_class_id)?.name || 'Makeup Class'),
            campus_id: actualCampusId,
            belt_id: parentClass?.beltId || classes.find(c => c.id === makeupDetails.parent_class_id)?.beltId || beltId,
            class_type: "makeup",
            parent_class_id: makeupDetails.parent_class_id,
            makeup_date: makeupDetails.date,
            class_day: dayName,
            start_time: formattedStartTime,
            end_time: formattedEndTime,
            student_ids: selectedStudents,
            students_count: selectedStudents.length,
            is_active: true,
            status: "active",
            ...(isAllSelected ? { is_replacement: true } : (isReplacementToggle ? { is_replacement: true } : {})),
            ...(selectedMakeupSprintId ? { sprint_id: selectedMakeupSprintId } : {}),
            ...(selectedMakeupLessonIds.length > 0 ? {
              lesson_ids: selectedMakeupLessonIds,
              lesson_id: selectedMakeupLessonIds[0]
            } : {})
          };

          const classRes = await api.post('/belt-classes', classPayload).catch(() => null);
          const newClassId = classRes?.data?.class_id || classRes?.data?.id;

          if (newClassId) {
            if (makeupDetails.teacher_id) {
              await api.post('/belt-teachers', {
                class_id: newClassId,
                teacher_id: makeupDetails.teacher_id,
                is_primary: true
              }).catch(() => {});
            }

            for (const sId of selectedStudents) {
              await api.post('/belt-enrollments', {
                class_id: newClassId,
                student_id: sId,
                status: 'active',
                start_date: makeupDetails.date || new Date().toISOString().split('T')[0],
                enrollment_date: makeupDetails.date || new Date().toISOString().split('T')[0],
              }, { skipGlobalErrorLogging: true }).catch(() => {});
            }
          }
        } catch (err) {
          console.warn("Could not create belt class for makeup:", err);
        }

        // 2. Also save to /makeup for legacy / attendance support
        for (const sId of selectedStudents) {
          try {
            const payload = {
              student_id: sId,
              student_ids: selectedStudents,
              students_count: selectedStudents.length,
              students: selectedStudents,
              campus_id: actualCampusId,
              makeup_date: makeupDetails.date,
              makeup_time: formattedMakeupTime,
              teacher_id: makeupDetails.teacher_id,
              course_name: parentClass ? parentClass.name : (classes.find(c => c.id === makeupDetails.parent_class_id)?.name || 'Makeup Class'),
              belt_color: parentClass ? parentClass.beltColor : 'Orange',
              notes: makeupDetails.lessons ? `Missed: ${makeupDetails.lessons}` : 'Scheduled from UI',
              attendance_id: makeupDetails.studentAttendanceMap ? makeupDetails.studentAttendanceMap[sId] : null,
              is_replacement: isAllSelected ? isReplacementToggle : false,
              parent_class_id: makeupDetails.parent_class_id,
              class_id: makeupDetails.parent_class_id,
              ...(selectedMakeupSprintId ? { sprint_id: selectedMakeupSprintId } : {}),
              ...(selectedMakeupLessonIds.length > 0 ? {
                lesson_ids: selectedMakeupLessonIds,
                lesson_id: selectedMakeupLessonIds[0]
              } : {})
            };
            await api.post('/makeup', payload);
          } catch (e) {
            console.error(`Failed to schedule makeup for student ${sId}`, e);
          }
        }

        setMakeupSuccessMessage(`Successfully scheduled a makeup class for ${selectedStudents.length} student(s) on ${makeupDetails.date}.`);
        setShowMakeupSuccess(true);

        await loadClassesOverview();

        setIsModalOpen(false);
        setIsMakeupClass(false);
        setIsReplacementToggle(false);
        setMakeupStep(1);
        setSelectedMakeupSprintId(null);
        setSelectedMakeupLessonIds([]);
        setMakeupDetails({ parent_class_id: '', teacher_id: '', date: '', day: '', start_time: '17:00', end_time: '19:00', lessons: '', attendance_id: '', studentAttendanceMap: {} });
        setSelectedStudents([]);
        setIsSubmitting(false);
        return;
      }

      const existingClass = editingClassId ? classes.find(c => c.id === editingClassId) : null;

      const payload = {
        class_name: newClass.class_name,
        campus_id: actualCampusId,
        belt_id: newClass.belt_id,
        current_sprint_id: newClass.current_sprint_id || null,
        current_lesson_id: newClass.current_lesson_id || null,
        teacher_id: newClass.teacher_id || null,
        class_day: newClass.class_day || null,
        start_time: newClass.start_time || null,
        end_time: newClass.end_time || null,
        start_date: newClass.start_date || null,
        end_date: newClass.end_date || null,
        is_active: true,
        status: existingClass ? existingClass.status : 'active'
      };

      if (editingClassId) {
        await api.put(`/belt-classes/${editingClassId}`, payload);

        // Handle teacher assignment explicitly since PUT /belt-classes ignores it
        const oldTeacherIds = classes.find(c => c.id === editingClassId)?.teacherIds || [];

        // Unassign old teachers
        if (oldTeacherIds.length > 0) {
          for (const oldT of oldTeacherIds) {
            try {
              await api.delete('/belt-teachers', { data: { class_id: editingClassId, teacher_id: oldT } });
            } catch (e) {
              console.error('Failed to unassign old teacher:', e);
            }
          }
        }

        // Assign new teachers
        if (newClass.teacher_ids && newClass.teacher_ids.length > 0) {
          for (const newT of newClass.teacher_ids) {
            try {
              await api.post('/belt-teachers', { class_id: editingClassId, teacher_id: newT });
            } catch (e) {
              console.error('Failed to assign new teacher:', e);
            }
          }
        }

        await loadClassesOverview(); // Force refetch classes
      } else {
        const response = await api.post('/belt-classes', payload);

        // Handle initial teacher assignment
        if (newClass.teacher_ids && newClass.teacher_ids.length > 0 && response.data) {
          const newClassId = response.data.class_id || response.data.id;
          if (newClassId) {
            for (const newT of newClass.teacher_ids) {
              try {
                await api.post('/belt-teachers', { class_id: newClassId, teacher_id: newT });
              } catch (e) {
                console.error('Failed to assign teacher:', e);
              }
            }
          }
        }

        await loadClassesOverview(); // Force refetch classes
      }

      setIsModalOpen(false);
      setEditingClassId(null);
      setNewClass({ class_name: '', belt_id: '', current_sprint_id: '', current_lesson_id: '', teacher_ids: [], class_day: '', start_time: '17:00', end_time: '19:00', start_date: '', end_date: '' });
      setIsSubmitting(false);
    } catch (err) {
      console.error(err);
      const detail = err.response?.data?.detail;
      const errorMsg = typeof detail === 'string'
        ? detail
        : (Array.isArray(detail) ? detail.map(d => d.msg || d.detail).join(', ') : (err.message || 'Failed to save belt class.'));
      setValidationErrors(prev => ({ ...prev, general: errorMsg }));
      setIsSubmitting(false);
    }
  };

  // Fetch students when a parent class is selected for make-up
  useEffect(() => {
    const fetchStudentsForClass = async () => {
      if (makeupDetails.parent_class_id && campusId) {
        setLoadingStudents(true);
        try {
          // 1. Try class-specific endpoint first (returns only the students of THIS class)
          const classStudentsRes = await api.get(`/teacher/belt-classes/${makeupDetails.parent_class_id}/students`, { skipGlobalErrorLogging: true }).catch(() => null)
            || await api.get(`/belt-classes/${makeupDetails.parent_class_id}/students`, { skipGlobalErrorLogging: true }).catch(() => null);

          if (Array.isArray(classStudentsRes?.data) && classStudentsRes.data.length > 0) {
            const mapped = classStudentsRes.data.map(s => ({
              id: s.student_id || s.id,
              name: `${s.first_name || ''} ${s.last_name || ''}`.trim() || s.name || 'Unknown Student',
            }));
            setDynamicStudents(mapped);
            setSelectedStudents(mapped.map(s => s.id));
            return;
          }

          // 2. Fetch class enrollments for this class
          const response = await api.get('/belt-enrollments', { params: { class_id: makeupDetails.parent_class_id } });
          const enrollData = Array.isArray(response.data) ? response.data : [];
          const filteredEnrollData = enrollData.filter(e => String(e.class_id) === String(makeupDetails.parent_class_id));
          const enrolledIds = new Set(filteredEnrollData.map(e => e.student_id));

          // 3. Resolve student names using in-memory store if available (no campus-wide network query)
          const cachedStudents = (Array.isArray(storeStudents) && storeStudents.length > 0)
            ? storeStudents
            : (useDataStore.getState().students || []);

          if (cachedStudents.length > 0) {
            const mapped = [];
            enrolledIds.forEach(id => {
              const s = cachedStudents.find(st => String(st.id || st.student_id) === String(id));
              mapped.push({
                id,
                name: s ? (`${s.first_name || ''} ${s.last_name || ''}`.trim() || s.name) : 'Unknown Student',
              });
            });
            if (mapped.length > 0) {
              setDynamicStudents(mapped);
              setSelectedStudents(mapped.map(s => s.id));
              return;
            }
          }

          // 4. Query only this class's students or fetch individual enrolled students (no whole-campus fetch)
          const classStudentsQuery = await api.get('/students/by-campuses', {
            params: { campus_ids: campusId, class_id: makeupDetails.parent_class_id },
            skipGlobalErrorLogging: true
          }).catch(() => null);

          const campusStudents = classStudentsQuery?.data?.students || (Array.isArray(classStudentsQuery?.data) ? classStudentsQuery.data : []);

          let mapped = [];
          if (campusStudents.length > 0) {
            campusStudents.forEach(s => {
              const sid = s.student_id || s.id;
              if (enrolledIds.size === 0 || enrolledIds.has(sid)) {
                mapped.push({
                  id: sid,
                  name: `${s.first_name || ''} ${s.last_name || ''}`.trim() || s.name || 'Unknown Student',
                });
              }
            });
          }

          // If still missing names and we have enrolledIds, fetch individual enrolled students directly without querying all campus students
          if (mapped.length === 0 && enrolledIds.size > 0) {
            const studentFetches = await Promise.allSettled(
              Array.from(enrolledIds).map(id => api.get(`/students/${id}`, { skipGlobalErrorLogging: true }))
            );
            mapped = studentFetches
              .filter(r => r.status === 'fulfilled' && r.value?.data)
              .map(r => {
                const s = r.value.data;
                return {
                  id: s.id || s.student_id,
                  name: `${s.first_name || ''} ${s.last_name || ''}`.trim() || s.name || 'Unknown Student',
                };
              });
          }

          setDynamicStudents(mapped);
          setSelectedStudents(mapped.map(s => s.id));
        } catch (e) {
          console.error("Failed to fetch students", e);
        } finally {
          setLoadingStudents(false);
        }
      } else {
        setDynamicStudents([]);
        setSelectedStudents([]);
      }
    };

    if (isModalOpen && isMakeupClass) {
      fetchStudentsForClass();
    }
  }, [makeupDetails.parent_class_id, campusId, isModalOpen, isMakeupClass, storeStudents]);

  useEffect(() => {
    if (makeupDetails.parent_class_id && isModalOpen && isMakeupClass) {
      setLoadingMakeupSprints(true);
      api.get(`/belt-classes/${makeupDetails.parent_class_id}/sprints`, { skipGlobalErrorLogging: true })
        .then(async response => {
          let data = Array.isArray(response.data) ? response.data : [];
          if (data.length === 0) {
            const parentCls = classes.find(c => String(c.id) === String(makeupDetails.parent_class_id));
            const bId = parentCls?.belt_id || parentCls?.beltId;
            if (bId) {
              const bRes = await api.get('/belts/sprints/list', { params: { belt_id: bId }, skipGlobalErrorLogging: true }).catch(() => ({ data: [] }));
              if (Array.isArray(bRes.data) && bRes.data.length > 0) {
                data = bRes.data;
              }
            }
          }
          setMakeupSprints(data);
        })
        .catch(() => setMakeupSprints([]))
        .finally(() => setLoadingMakeupSprints(false));
    } else {
      setMakeupSprints([]);
      setSelectedMakeupSprintId(null);
      setSelectedMakeupLessonIds([]);
    }
  }, [makeupDetails.parent_class_id, isModalOpen, isMakeupClass, classes]);

  useEffect(() => {
    if (selectedMakeupSprintId && makeupSprints.length > 0) {
      const sprint = makeupSprints.find(s => String(s.sprint_id) === String(selectedMakeupSprintId));
      if (sprint) {
        const sprintSeq = sprint.sequence || sprint.sprint_number || '';
        const sprintBase = `Sprint ${sprintSeq}: ${sprint.sprint_name || sprint.title || sprint.sprint_title || 'Unnamed Sprint'}`;
        if (selectedMakeupLessonIds.length > 0) {
          const lessonNames = selectedMakeupLessonIds.map(lid => {
            const l = (sprint.lessons || []).find(x => String(x.lesson_id) === String(lid));
            if (!l) return null;
            return `L${l.sequence || ''}: ${l.title || l.lesson_title || 'Lesson'}`;
          }).filter(Boolean);
          setMakeupDetails(prev => ({ ...prev, lessons: lessonNames.length > 0 ? `${sprintBase} — ${lessonNames.join(', ')}` : sprintBase }));
        } else {
          setMakeupDetails(prev => ({ ...prev, lessons: sprintBase }));
        }
      }
    } else if (selectedMakeupLessonIds.length > 0 && makeupSprints.length > 0) {
      const allSelectedLessons = [];
      makeupSprints.forEach(s => {
        (s.lessons || []).forEach(l => {
          if (selectedMakeupLessonIds.includes(l.lesson_id)) {
            allSelectedLessons.push(`L${l.sequence || ''}: ${l.title || l.lesson_title || 'Lesson'}`);
          }
        });
      });
      setMakeupDetails(prev => ({ ...prev, lessons: allSelectedLessons.join(', ') }));
    } else {
      setMakeupDetails(prev => ({ ...prev, lessons: '' }));
    }
  }, [selectedMakeupSprintId, selectedMakeupLessonIds, makeupSprints]);

  const toggleStudent = (id) => {
    setSelectedStudents(prev =>
      prev.includes(id) ? prev.filter(sId => sId !== id) : [...prev, id]
    );
  };

  const openEditModal = (cls = null, attendanceObj = null) => {
    if (cls) {
      setIsMakeupClass(cls.isMakeup);
      setEditingClassId(cls.id);

      let matchingParentId = '';
      if (cls.isMakeup) {
        const match = classes.find(c => !c.isMakeup && c.name === cls.name);
        matchingParentId = match ? match.id : '';
      }

      // Auto-fill teacher for make-up class from any available property or parent class
      let resolvedTeacherId = cls.teacherId || cls.teacher_id || '';
      if (!resolvedTeacherId && cls.teacherIds && cls.teacherIds.length > 0) {
        resolvedTeacherId = cls.teacherIds[0];
      }
      if (!resolvedTeacherId && cls.teacher_ids && cls.teacher_ids.length > 0) {
        resolvedTeacherId = cls.teacher_ids[0];
      }
      if (!resolvedTeacherId && (cls.teacher_name || cls.teacher)) {
        const tName = String(cls.teacher_name || cls.teacher).trim().toLowerCase();
        const matchedStaff = allStaff.find(s => s.name && s.name.trim().toLowerCase() === tName);
        if (matchedStaff) resolvedTeacherId = matchedStaff.id;
      }
      if (!resolvedTeacherId && (cls.parent_class_id || matchingParentId)) {
        const pClass = classes.find(c => String(c.id) === String(cls.parent_class_id || matchingParentId));
        if (pClass) {
          resolvedTeacherId = (pClass.teacherIds && pClass.teacherIds.length > 0) ? pClass.teacherIds[0] : (pClass.teacherId || pClass.teacher_id || '');
        }
      }

      setSelectedMakeupSprintId(null);
      setSelectedMakeupLessonIds([]);
      setMakeupStep(1);
      setMakeupDetails({
        parent_class_id: cls.parent_class_id || matchingParentId,
        teacher_id: resolvedTeacherId,
        date: cls.makeup_date || '',
        day: cls.class_day || '',
        start_time: cls.start_time ? cls.start_time.substring(0, 5) : '',
        end_time: cls.end_time ? cls.end_time.substring(0, 5) : '',
        lessons: '',
        attendance_id: ''
      });
      setNewClass({
        class_name: cls.name,
        belt_id: cls.beltId,
        current_sprint_id: cls.currentSprintId || '',
        current_lesson_id: cls.currentLessonId || '',
        teacher_ids: cls.teacherIds || [],
        class_day: cls.class_day || '',
        start_time: cls.start_time ? cls.start_time.substring(0, 5) : '',
        end_time: cls.end_time ? cls.end_time.substring(0, 5) : '',
        start_date: cls.start_date || '',
        end_date: cls.end_date || ''
      });
    } else if (attendanceObj) {
      setIsMakeupClass(true);
      setEditingClassId(null);
      setSelectedMakeupSprintId(null);
      setSelectedMakeupLessonIds([]);
      setMakeupStep(1);
      setSelectedStudents(attendanceObj.students ? attendanceObj.students.map(s => s.id) : [attendanceObj.student_id]);
      const parentClass = classes.find(c => String(c.id) === String(attendanceObj.camp_id));
      setMakeupDetails({
        parent_class_id: attendanceObj.camp_id,
        teacher_id: (parentClass && parentClass.teacherIds && parentClass.teacherIds.length > 0) ? parentClass.teacherIds[0] : '',
        date: '',
        day: '',
        start_time: parentClass && parentClass.start_time ? parentClass.start_time.substring(0, 5) : '',
        end_time: parentClass && parentClass.end_time ? parentClass.end_time.substring(0, 5) : '',
        lessons: '',
        attendance_id: attendanceObj.attendance_id || '',
        studentAttendanceMap: attendanceObj.students ? attendanceObj.students.reduce((acc, s) => { acc[s.id] = s.attendance_id; return acc; }, {}) : {}
      });
    } else {
      setEditingClassId(null);
      setIsMakeupClass(false);
      setSelectedMakeupSprintId(null);
      setSelectedMakeupLessonIds([]);
      setMakeupStep(1);
      setMakeupDetails({ parent_class_id: '', teacher_id: '', date: '', day: '', start_time: '17:00', end_time: '19:00', lessons: '', attendance_id: '' });
      setNewClass({ class_name: '', belt_id: '', current_sprint_id: '', current_lesson_id: '', teacher_ids: [], class_day: '', start_time: '17:00', end_time: '19:00', start_date: '', end_date: '' });
    }
    setIsModalOpen(true);
  };

  const handleDeleteClass = (cls) => {
    setDeleteDialog({ open: true, classObj: cls });
  };

  const executeDelete = async () => {
    const cls = deleteDialog.classObj;
    if (!cls) return;

    try {
      let linkedMakeups = [];
      if (cls.isMakeup) {
        const makeupIdsToDelete = Array.isArray(cls.makeupIds) && cls.makeupIds.length > 0
          ? cls.makeupIds
          : [cls.id];
        for (const mId of makeupIdsToDelete) {
          await api.delete(`/makeup/${mId}`).catch(console.error);
        }
      } else {
        linkedMakeups = classes.filter(c => c.parent_class_id === cls.id);
        for (const makeup of linkedMakeups) {
          await api.delete(`/belt-classes/${makeup.id}`).catch(console.error);
        }
        await api.delete(`/belt-classes/${cls.id}`);
      }

      const deletedIds = [cls.id, ...(cls.makeupIds || []), ...linkedMakeups.map(m => m.id)];
      deletedIds.forEach(id => removeClassStatusOverride(id));
      setClasses(classes.filter(c => !deletedIds.includes(c.id)));
      setDeleteDialog({ open: false, classObj: null });
    } catch (err) {
      console.error("Failed to delete class:", err);
      alert("Failed to delete class.");
    }
  };

  const openStatusDialog = (cls, action) => {
    setStatusDialog({ open: true, classObj: cls, action });
  };

  const executeStatusChange = async () => {
    const { classObj, action } = statusDialog;
    if (!classObj) return;

    const newStatus = action === 'complete' ? 'completed' : 'active';
    const isCompleted = newStatus === 'completed';
    
    try {
      if (classObj.isMakeup && !classObj.isReplacement) {
        const makeupIdsToUpdate = Array.isArray(classObj.makeupIds) && classObj.makeupIds.length > 0 
          ? classObj.makeupIds 
          : [classObj.id];

        for (const mId of makeupIdsToUpdate) {
          try {
            await api.patch(`/makeup/${mId}/status`, { status: newStatus, is_completed: isCompleted });
          } catch {
            await api.patch(`/belt-classes/${mId}/status`, { status: newStatus, is_completed: isCompleted });
          }
          updateClassStatusOverride(mId, newStatus);
        }
      } else {
        await api.patch(`/belt-classes/${classObj.id}/status`, { status: newStatus, is_completed: isCompleted });
      }
    } catch (err) {
      console.warn(`Failed to update status for ${classObj.name} on remote backend, applying local override:`, err);
    }
    
    // Always persist status override locally so page reloads are completely rock solid
    updateClassStatusOverride(classObj.id, newStatus);
    if (Array.isArray(classObj.makeupIds)) {
      classObj.makeupIds.forEach(mId => updateClassStatusOverride(mId, newStatus));
    }

    setClasses(prev => prev.map(c => {
      const isTarget = c.id === classObj.id || (Array.isArray(classObj.makeupIds) && classObj.makeupIds.includes(c.id));
      return isTarget ? {
        ...c,
        status: newStatus,
        is_completed: isCompleted,
        is_active: !isCompleted
      } : c;
    }));

    setStatusDialog({ open: false, classObj: null, action: 'complete' });
  };



  const campusClasses = useMemo(() => {
    if (!classes || classes.length === 0) return [];
    const filtered = classes.filter(c => {
      const cId = c.campusId !== undefined && c.campusId !== null ? String(c.campusId) : (c.campus_id ? String(c.campus_id) : '');
      const targetActual = actualCampusId ? String(actualCampusId) : '';
      const targetRoute = campusId ? String(campusId) : '';
      if (!cId || !targetActual) return true;
      return cId === targetActual || cId === targetRoute || cId === 'c1' || cId === '1';
    });
    return filtered.length > 0 ? filtered : classes;
  }, [classes, actualCampusId, campusId]);

  const getDynamicDayOrder = (isFull) => {
    const today = new Date();
    const todayIndex = today.getDay(); // 0 is Sun, 1 is Mon...
    const jsDayMap = { 1: 'Mon', 2: 'Tue', 3: 'Wed', 4: 'Thu', 5: 'Fri', 6: 'Sat', 0: 'Sun' };
    const fullJsDayMap = { 1: 'Monday', 2: 'Tuesday', 3: 'Wednesday', 4: 'Thursday', 5: 'Friday', 6: 'Saturday', 0: 'Sunday' };

    const order = {};
    const dates = {};
    const validDates = [];
    for (let i = 0; i < 7; i++) {
      const targetDate = new Date(today);
      targetDate.setDate(today.getDate() + i);
      const currentDay = targetDate.getDay();

      const key = isFull ? fullJsDayMap[currentDay] : jsDayMap[currentDay];
      order[key] = i + 1;

      const month = targetDate.toLocaleString('default', { month: 'short' });
      const dateNum = targetDate.getDate();
      dates[key] = `${month} ${dateNum}`;

      const y = targetDate.getFullYear();
      const m = String(targetDate.getMonth() + 1).padStart(2, '0');
      const d = String(targetDate.getDate()).padStart(2, '0');
      validDates.push(`${y}-${m}-${d}`);
    }
    return { order, dates, validDates };
  };

  const { order: dynamicDayOrder, dates: dynamicDayDates, validDates } = getDynamicDayOrder(false);
  const { order: dynamicFullDayOrder, dates: dynamicFullDayDates } = getDynamicDayOrder(true);

  let filteredClasses = campusClasses.filter(cls => {

    // Search query matches class name or teacher
    const matchesSearch = cls.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cls.teacher.toLowerCase().includes(searchQuery.toLowerCase());

    // Filter matches belt
    let matchesFilter = true;
    if (selectedFilter !== 'All') {
      const belt = beltsData.find(b => b.id === cls.beltId);
      if (belt) {
        matchesFilter = belt.name === selectedFilter || belt.color === selectedFilter;
      } else {
        matchesFilter = false;
      }
    }

    let matchesType = true;
    if (classTypeFilter === 'Regular') {
      matchesType = !cls.isMakeup;
    } else if (classTypeFilter === 'Makeup') {
      if (cls.isMakeup) {
        const todayObj = new Date();
        todayObj.setHours(0, 0, 0, 0);

        let isPast = false;
        if (cls.makeup_date) {
          const makeupDateObj = new Date(cls.makeup_date.includes('T') ? cls.makeup_date : cls.makeup_date + 'T00:00:00');
          makeupDateObj.setHours(0, 0, 0, 0);
          isPast = makeupDateObj < todayObj;
        }

        if (makeupCategory === 'upcoming') {
          matchesType = !isPast && cls.status !== 'completed';
        } else if (makeupCategory === 'pending') {
          matchesType = isPast && cls.status !== 'completed';
        } else if (makeupCategory === 'completed') {
          matchesType = cls.status === 'completed';
        }
      } else {
        matchesType = false;
      }
    } else {
      // classTypeFilter === 'All'
      matchesType = true;
    }

    let matchesDate = true;
    if (cls.isMakeup && cls.makeup_date && classTypeFilter !== 'Makeup') {
      // Always show uncompleted makeup classes on their day.
      if (cls.status === 'completed') {
        matchesDate = validDates.includes(cls.makeup_date);
      } else {
        matchesDate = true;
      }
    }

    let matchesStatus = true;
    if (classStatusFilter === 'Active') {
      matchesStatus = cls.status !== 'completed';
    } else if (classStatusFilter === 'Completed') {
      matchesStatus = cls.status === 'completed';
    }

    return matchesSearch && matchesFilter && matchesType && matchesDate && matchesStatus;
  });

  filteredClasses.sort((a, b) => {
    const dayA = (a.schedule || '').split(' ')[0];
    const dayB = (b.schedule || '').split(' ')[0];
    return (dynamicDayOrder[dayA] || 8) - (dynamicDayOrder[dayB] || 8);
  });

  const groupedClasses = filteredClasses.reduce((acc, cls) => {
    let key = '';
    if (cls.isMakeup && cls.makeup_date) {
      key = cls.makeup_date;
    } else {
      const dayAbbrev = (cls.schedule || '').split(' ')[0];
      const fullDays = { 'Mon': 'Monday', 'Tue': 'Tuesday', 'Wed': 'Wednesday', 'Thu': 'Thursday', 'Fri': 'Friday', 'Sat': 'Saturday', 'Sun': 'Sunday' };
      key = fullDays[dayAbbrev] || dayAbbrev;
    }
    if (!acc[key]) acc[key] = [];
    acc[key].push(cls);
    return acc;
  }, {});

  const dayKeys = Object.keys(groupedClasses).sort((a, b) => {
    if (classTypeFilter === 'Makeup') {
      if (a === 'Unknown') return 1;
      if (b === 'Unknown') return -1;
      if (makeupCategory === 'upcoming') {
        return a.localeCompare(b);
      } else {
        return b.localeCompare(a);
      }
    }
    const isDateA = /^\d{4}-\d{2}-\d{2}$/.test(a);
    const isDateB = /^\d{4}-\d{2}-\d{2}$/.test(b);
    if (isDateA && isDateB) return a.localeCompare(b);
    if (isDateA) return 1;
    if (isDateB) return -1;
    return (dynamicFullDayOrder[a] || 8) - (dynamicFullDayOrder[b] || 8);
  });

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-4 relative flex flex-col flex-1 p-1 font-sans"
    >
      <div className="w-full">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100/60 w-full mb-3">
          <div>
            <CampusBadge />
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Active Classes</h1>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0 w-full md:w-auto">
            <div className="relative w-full sm:w-[280px]">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1865F2]/60" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search classes..."
                className="w-full pl-9 pr-3 py-1.5 h-11 bg-[#1865F2]/5 hover:bg-[#1865F2]/8 border border-[#1865F2]/15 focus:bg-white focus:border-[#1865F2]/40 focus:ring-2 focus:ring-[#1865F2]/5 focus:outline-none transition-all text-xs text-slate-700 rounded-xl placeholder-gray-400 font-medium"
              />
            </div>
            {!isTeacher && (
              <div className="flex items-center gap-2.5 shrink-0">
                <Button
                  variant="accent"
                  icon={Plus}
                  onClick={() => {
                    setIsNameEdited(false);
                    setIsModalOpen(true);
                  }}
                  className="h-11 px-4 text-xs font-bold rounded-xl shadow-xs shrink-0"
                >
                  Create Class
                </Button>
              </div>
            )}
          </div>
        </div>

        <div className="mb-6 flex flex-col items-start gap-4">
          <div className="flex flex-wrap items-center gap-4 w-full">
            <div className="flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200/50 w-fit shrink-0">
              <button
                onClick={() => setClassTypeFilter('All')}
                className={`px-4 py-1.5 rounded-lg text-xs font-black transition-all ${classTypeFilter === 'All' ? 'bg-white text-[#1865F2] shadow-2xs' : 'text-slate-500 hover:text-slate-800'}`}
              >
                All
              </button>
              <button
                onClick={() => setClassTypeFilter('Regular')}
                className={`px-4 py-1.5 rounded-lg text-xs font-black transition-all ${classTypeFilter === 'Regular' ? 'bg-white text-[#1865F2] shadow-2xs' : 'text-slate-500 hover:text-slate-800'}`}
              >
                Regular
              </button>
              <button
                onClick={() => setClassTypeFilter('Makeup')}
                className={`px-4 py-1.5 rounded-lg text-xs font-black transition-all ${classTypeFilter === 'Makeup' ? 'bg-white text-[#1865F2] shadow-2xs' : 'text-slate-500 hover:text-slate-800'}`}
              >
                Make-up
              </button>
            </div>



            {/* Filter Dropdown */}
            <div className="relative shrink-0 z-20">
              <button
                onClick={() => setIsFilterOpen(!isFilterOpen)}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-black text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-all shadow-sm"
              >
                <Filter className="w-4 h-4 text-slate-400" />
                {selectedFilter === 'All' ? 'All Belts' : selectedFilter}
                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isFilterOpen ? 'rotate-180' : ''}`} />
              </button>

              <AnimatePresence>
                {isFilterOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setIsFilterOpen(false)}
                    />
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      transition={{ duration: 0.15 }}
                      className="absolute left-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-slate-100 py-2 z-20"
                    >
                      <button
                        onClick={() => {
                          setSelectedFilter('All');
                          setIsFilterOpen(false);
                        }}
                        className={`w-full text-left px-4 py-2.5 text-sm font-bold flex items-center gap-3 hover:bg-slate-50 transition-colors ${selectedFilter === 'All' ? 'text-[#1865F2] bg-[#1865F2]/5' : 'text-slate-700'}`}
                      >
                        <div className="w-2.5 h-2.5 rounded-full border border-slate-300" />
                        All Belts
                      </button>

                      {beltsData.map(belt => {
                        const hex = resolveColor(belt.color);
                        const isSelected = selectedFilter === belt.name || selectedFilter === belt.color;
                        return (
                          <button
                            key={belt.id}
                            onClick={() => {
                              setSelectedFilter(belt.name);
                              setIsFilterOpen(false);
                            }}
                            className={`w-full text-left px-4 py-2.5 text-sm font-bold flex items-center gap-3 hover:bg-slate-50 transition-colors ${isSelected ? 'text-slate-900 bg-slate-50' : 'text-slate-600'}`}
                          >
                            <div className="w-2.5 h-2.5 rounded-full shadow-sm" style={{ backgroundColor: hex }} />
                            {belt.name}
                          </button>
                        );
                      })}
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            <div className="flex flex-wrap items-center gap-3 ml-auto justify-end shrink-0">
              {/* Grid / List View Toggle */}
              <div className="flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200/50 shrink-0">
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`p-1.5 rounded-lg transition-all ${
                    viewMode === 'list'
                      ? 'bg-white text-[#1865F2] shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                  title="List View (by Day sections)"
                >
                  <List className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`p-1.5 rounded-lg transition-all ${
                    viewMode === 'grid'
                      ? 'bg-white text-[#1865F2] shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                  title="Grid View (Week calendar columns)"
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
              </div>

            </div>
          </div>

          {/* Makeup secondary tabs */}
          {classTypeFilter === 'Makeup' && (
            <div className="flex items-center gap-6 border-b border-slate-200/80 w-fit relative mt-2 pl-2">
              <button
                onClick={() => setMakeupCategory('upcoming')}
                className={`pb-2.5 px-1 text-[11px] font-black uppercase tracking-widest relative transition-colors ${makeupCategory === 'upcoming' ? 'text-[#1865F2]' : 'text-slate-400 hover:text-slate-600'}`}
              >
                Upcoming
                {makeupCategory === 'upcoming' && (
                  <motion.div layoutId="makeupTabIndicator" className="absolute -bottom-[1px] left-0 right-0 h-[3px] bg-[#1865F2] rounded-t-full z-10" />
                )}
              </button>
              <button
                onClick={() => setMakeupCategory('pending')}
                className={`pb-2.5 px-1 text-[11px] font-black uppercase tracking-widest relative transition-colors ${makeupCategory === 'pending' ? 'text-[#1865F2]' : 'text-slate-400 hover:text-slate-600'}`}
              >
                Pending Report
                {makeupCategory === 'pending' && (
                  <motion.div layoutId="makeupTabIndicator" className="absolute -bottom-[1px] left-0 right-0 h-[3px] bg-[#1865F2] rounded-t-full z-10" />
                )}
              </button>
              <button
                onClick={() => setMakeupCategory('completed')}
                className={`pb-2.5 px-1 text-[11px] font-black uppercase tracking-widest relative transition-colors ${makeupCategory === 'completed' ? 'text-[#1865F2]' : 'text-slate-400 hover:text-slate-600'}`}
              >
                Completed
                {makeupCategory === 'completed' && (
                  <motion.div layoutId="makeupTabIndicator" className="absolute -bottom-[1px] left-0 right-0 h-[3px] bg-[#1865F2] rounded-t-full z-10" />
                )}
              </button>
              <button
                onClick={() => setMakeupCategory('needs-makeup')}
                className={`pb-2.5 px-1 text-[11px] font-black uppercase tracking-widest relative transition-colors ${makeupCategory === 'needs-makeup' ? 'text-red-500' : 'text-slate-400 hover:text-red-400'}`}
              >
                Needs Make-up
                {makeupCategory === 'needs-makeup' && (
                  <motion.div layoutId="makeupTabIndicator" className="absolute -bottom-[1px] left-0 right-0 h-[3px] bg-red-500 rounded-t-full z-10" />
                )}
              </button>
            </div>
          )}
        </div>

        <div>
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-6 animate-pulse">
              {[1, 2, 3, 4, 5].map(day => (
                <div key={day} className="flex flex-col border border-slate-200 rounded-2xl bg-white overflow-hidden shadow-sm">
                  <div className="bg-slate-50 py-3 border-b border-slate-200 flex flex-col items-center justify-center gap-1.5 min-h-[48px]">
                    <div className="h-3 w-20 bg-slate-300 rounded-full" />
                    <div className="h-2 w-16 bg-slate-200 rounded-full" />
                  </div>
                  <div className="p-4 space-y-4 bg-slate-50/30">
                    {[1, 2].map(card => (
                      <div key={card} className="bg-white border border-slate-200/80 rounded-xl p-4 min-h-[140px] flex flex-col justify-between shadow-sm">
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <div className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                            <div className="h-2 w-16 bg-slate-300 rounded-full" />
                          </div>
                          <div className="h-4 w-3/4 bg-slate-300 rounded mt-1" />
                        </div>
                        <div className="mt-4">
                          <div className="h-3 w-1/2 bg-[#1865F2]/30 rounded" />
                          <div className="flex justify-between items-center mt-3">
                            <div className="h-2 w-1/3 bg-slate-200 rounded-full" />
                            <div className="h-2 w-1/4 bg-slate-200 rounded-full" />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : classTypeFilter === 'Makeup' && makeupCategory === 'needs-makeup' ? (
            pendingMakeups.length === 0 ? (
              <div className="py-16 text-center text-slate-400 font-medium text-sm bg-white rounded-2xl border border-slate-200/70 shadow-xs">
                No students currently need a make-up class.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-5">
                {pendingMakeups.map(pending => {
                  const studentCount = pending.students ? pending.students.length : 1;
                  const studentName = pending.students
                    ? (pending.students.length > 1 ? `${pending.students[0].name} +${pending.students.length - 1} more` : pending.students[0].name)
                    : pending.student_name;
                  const missedDate = pending.attendance_date
                    ? new Date(pending.attendance_date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
                    : 'Unknown Date';

                  return (
                    <div
                      key={pending.attendance_id || `${pending.camp_id}-${pending.attendance_date}`}
                      onClick={(e) => { e.preventDefault(); e.stopPropagation(); openEditModal(null, pending); }}
                      className="group cursor-pointer flex flex-col justify-between bg-white border border-slate-200/80 hover:border-blue-400/80 rounded-2xl p-4 shadow-xs hover:shadow-lg hover:shadow-blue-500/5 transition-all duration-200 relative overflow-hidden"
                    >
                      {/* Top Accent Pill & Student Count */}
                      <div className="flex items-center justify-between mb-3">
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-amber-50 text-amber-700 border border-amber-200/60">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                          Needs Make-up
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 bg-slate-50 px-2 py-0.5 rounded-full border border-slate-100">
                          <Users className="w-3 h-3 text-slate-400" />
                          {studentCount}
                        </span>
                      </div>

                      {/* Class Name */}
                      <h4 className="text-[14px] font-bold text-slate-900 group-hover:text-[#1865F2] transition-colors leading-snug line-clamp-1 mb-2">
                        {pending.camp_name || 'Belt Class'}
                      </h4>

                      {/* Student & Attendance Info */}
                      <div className="space-y-1.5 py-2.5 my-1 border-t border-slate-100 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-400 text-[11px] font-medium">Missed by</span>
                          <span className="font-semibold text-slate-700 text-[11px] truncate max-w-[130px] text-right" title={studentName}>
                            {studentName}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-400 text-[11px] font-medium">Date</span>
                          <span className="font-medium text-slate-500 text-[11px]">
                            {missedDate}
                          </span>
                        </div>
                      </div>

                      {/* Schedule Button */}
                      <div className="mt-2 pt-2 border-t border-slate-100">
                        <div
                          className="w-full flex items-center justify-center gap-1.5 py-2 px-3 bg-blue-50/70 group-hover:bg-[#1865F2] text-[#1865F2] group-hover:text-white text-xs font-bold rounded-xl transition-all duration-200 shadow-2xs group-hover:shadow-md group-hover:shadow-blue-500/20"
                        >
                          <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                          <span>Schedule Make-up</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : filteredClasses.length === 0 ? (
            <div className="w-full min-h-[calc(100vh-185px)] bg-white rounded-3xl sm:rounded-[36px] border border-slate-200/80 shadow-xs flex flex-col items-center justify-between p-6 sm:p-8 lg:p-9 text-center relative overflow-hidden animate-in fade-in duration-200 mb-2">
              {/* Ambient background decoration */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] bg-gradient-to-tr from-[#1865F2]/5 via-indigo-400/5 to-cyan-300/5 rounded-full blur-3xl pointer-events-none" />

              {/* Center Main Content */}
              <div className="relative z-10 w-full flex flex-col items-center justify-center my-auto py-2">
                {/* Illustration Image */}
                <div className="w-full max-w-[320px] sm:max-w-[380px] mb-4 sm:mb-5 flex items-center justify-center">
                  <img 
                    src={noDataImg} 
                    alt="No belt classes" 
                    className="w-full h-auto max-h-[160px] sm:max-h-[185px] lg:max-h-[210px] object-contain pointer-events-none select-none drop-shadow-xs transition-transform duration-300 hover:scale-[1.02]"
                  />
                </div>

                {/* Title */}
                <h3 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-slate-900 mb-2 tracking-tight">
                  {searchQuery || selectedFilter !== 'All' || classTypeFilter !== 'All'
                    ? (searchQuery ? `No Classes Matching "${searchQuery}"` : "No Classes Matching Filters")
                    : classStatusFilter === 'Completed'
                      ? "No Completed Belt Classes Yet"
                      : "No Active Belt Classes Yet"}
                </h3>

                {/* Subtitle / Description */}
                <p className="text-xs sm:text-sm text-slate-500 max-w-lg mx-auto mb-6 leading-relaxed font-normal">
                  {searchQuery || selectedFilter !== 'All' || classTypeFilter !== 'All' ? (
                    "We couldn't find any belt classes matching your filters. Try a different keyword or reset filters."
                  ) : (
                    <>
                      There are currently no {classStatusFilter === 'Completed' ? 'completed' : 'active'} belt classes running in this campus.<br className="hidden sm:inline" />
                      Get started by creating your first belt class to manage students, curriculum and ranks.
                    </>
                  )}
                </p>

                {/* Action button */}
                {!isTeacher && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsNameEdited(false);
                      setIsModalOpen(true);
                    }}
                    className="inline-flex items-center gap-2 px-6 sm:px-7 py-3 rounded-2xl bg-[#1865F2] hover:bg-blue-600 active:scale-[0.98] text-white font-bold text-xs sm:text-sm shadow-lg shadow-blue-500/25 hover:shadow-blue-500/35 transition-all cursor-pointer"
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                    Create Belt Class
                  </button>
                )}
              </div>

              {/* Bottom Feature Highlights Section */}
              <div className="relative z-10 w-full flex flex-col items-center shrink-0">
                <div className="w-full max-w-3xl border-t border-slate-100/90 mb-4 sm:mb-5" />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-8 w-full max-w-3xl text-left">
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-blue-50/80 border border-blue-100 flex items-center justify-center text-[#1865F2] shrink-0 shadow-2xs">
                      <Calendar className="w-5 h-5 text-[#1865F2]" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug truncate">Set Schedule</h4>
                      <p className="text-[11px] sm:text-xs text-slate-400 font-medium truncate">Configure dates and timings</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-blue-50/80 border border-blue-100 flex items-center justify-center text-[#1865F2] shrink-0 shadow-2xs">
                      <Users className="w-5 h-5 text-[#1865F2]" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug truncate">Add Students</h4>
                      <p className="text-[11px] sm:text-xs text-slate-400 font-medium truncate">Enroll and manage participants</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-blue-50/80 border border-blue-100 flex items-center justify-center text-[#1865F2] shrink-0 shadow-2xs">
                      <BarChart2 className="w-5 h-5 text-[#1865F2]" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug truncate">Track Progress</h4>
                      <p className="text-[11px] sm:text-xs text-slate-400 font-medium truncate">Monitor attendance & belt ranks</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : viewMode === 'list' ? (
            dayKeys.map(dayKey => {
              let displayDate = dynamicFullDayDates[dayKey];
              let displayDay = dayKey;
              if (/^\d{4}-\d{2}-\d{2}$/.test(dayKey)) {
                const [y, m, d] = dayKey.split('-');
                const dateObj = new Date(y, m - 1, d);
                displayDay = dateObj.toLocaleDateString('en-US', { weekday: 'long' });
                displayDate = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
              }
              return (
                <div key={dayKey}>
                  <DayGroup
                    day={displayDay}
                    dateString={displayDate}
                    classes={groupedClasses[dayKey]}
                    campusId={campusId}
                    campusName={_campusName}
                    beltsData={beltsData}
                    colorMap={colorMap}
                    onEdit={openEditModal}
                    onComplete={(cls) => openStatusDialog(cls, cls.status === 'completed' ? 'reactivate' : 'complete')}
                    onDelete={handleDeleteClass}
                    isTeacher={isTeacher}
                    resolveTeacherNames={resolveTeacherNames}
                  />
                </div>)
            })
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-6">
              {dayKeys.map(dayKey => {
                const classesForDay = groupedClasses[dayKey];
                let displayDay = dayKey;
                let displayDate = dynamicFullDayDates[dayKey];

                if (/^\d{4}-\d{2}-\d{2}$/.test(dayKey)) {
                  const [y, m, d] = dayKey.split('-');
                  const dateObj = new Date(y, m - 1, d);
                  displayDay = dateObj.toLocaleDateString('en-US', { weekday: 'long' });
                  displayDate = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                }

                return (
                  <div key={dayKey} className="flex flex-col border border-slate-200 rounded-2xl bg-white shadow-sm">
                    <div className="bg-slate-50 py-3 border-b border-slate-200 text-center flex flex-col items-center justify-center gap-0.5 rounded-t-2xl">
                      <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest">{displayDay}</h3>
                      {displayDate && <span className="text-[10px] font-bold text-slate-400">({displayDate})</span>}
                    </div>
                    <div className="p-4 space-y-4 min-h-[120px] bg-slate-50/30 rounded-b-2xl">
                      {classesForDay.map(cls => {
                        const hex = resolveColor(cls.beltColor);

                        return (
                          <div
                            key={cls.id}
                            onClick={(e) => {
                              if (cls.isMakeup) {
                                const targetId = cls.parentClassId || (classes.find(c => !c.isMakeup && c.name === cls.name)?.id) || cls.id || 'unknown';
                                const targetBeltId = cls.beltId || (classes.find(c => c.id === targetId)?.beltId) || beltsData.find(b => b.name === cls.beltName || `${b.name} Belt` === cls.beltName)?.id || beltId || beltsData[0]?.id || 'unknown';

                                sessionStorage.setItem('activeCampName', cls.name);
                                const makeupContext = {
                                  isMakeup: true,
                                  makeupDate: cls.makeup_date,
                                  makeupId: cls.id,
                                  makeupIds: cls.makeupIds || (cls.id ? [cls.id] : []),
                                  studentIds: cls.studentIds || [],
                                  student_ids: cls.studentIds || [],
                                  studentNames: cls.studentNames || [],
                                  student_names: cls.studentNames || [],
                                  students: cls.studentsList && cls.studentsList.length > 0 ? cls.studentsList : cls.students,
                                  className: cls.name,
                                  makeupClass: cls,
                                  sprintId: cls.sprint_id || cls.sprintId,
                                  lessonIds: cls.lesson_ids || cls.lessonIds,
                                  lessonId: cls.lesson_id || cls.lessonId,
                                  notes: cls.notes
                                };
                                sessionStorage.setItem(`activeMakeup_${targetId}`, JSON.stringify(makeupContext));
                                if (cls.id && String(cls.id) !== String(targetId)) {
                                  sessionStorage.setItem(`activeMakeup_${cls.id}`, JSON.stringify(makeupContext));
                                }

                                const qParams = new URLSearchParams();
                                qParams.set('is_makeup', 'true');
                                if (cls.makeup_date) qParams.set('makeup_date', cls.makeup_date);
                                if (cls.id) qParams.set('makeup_id', cls.id);
                                navigate(`${campusPrefix}/belts/${targetBeltId}/classes/${targetId}/reports?${qParams.toString()}`, {
                                  state: makeupContext
                                });
                              } else {
                                sessionStorage.setItem('activeCampName', cls.name);
                                sessionStorage.removeItem(`activeMakeup_${cls.id}`);
                                navigate(`${campusPrefix}/belts/${cls.beltId}/classes/${cls.id}/reports`);
                              }
                            }}
                            className={`group border border-slate-200/60 rounded-xl shadow-[0_1px_3px_rgba(0,0,0,0.03)] hover:shadow-md hover:border-blue-200 cursor-pointer transition-all relative flex flex-col justify-between ${cls.isMakeup || cls.status === 'completed' ? 'pt-11 pb-5 px-4' : 'py-5 px-4 min-h-[140px]'} ${cls.status === 'completed' ? 'bg-slate-50 opacity-80' : 'bg-white'} ${activeActionMenuId === cls.id ? 'z-30' : 'z-10'}`}
                          >
                            {/* Top Banner */}
                            {cls.status === 'completed' ? (
                              <div className="absolute top-0 left-0 right-0 rounded-t-xl border-b text-[10px] font-black uppercase tracking-widest py-1.5 px-4 flex items-center justify-between z-10 bg-slate-100 border-slate-200 text-slate-500">
                                <div className="flex items-center gap-1.5">
                                  <CheckCircle className="w-3.5 h-3.5" />
                                  Completed Class
                                </div>
                              </div>
                            ) : cls.isMakeup && (
                              <div className={`absolute top-0 left-0 right-0 rounded-t-xl border-b text-[10px] font-black uppercase tracking-widest py-1.5 px-4 flex items-center justify-between z-10 ${cls.isReplacement ? 'bg-gradient-to-r from-purple-50 to-fuchsia-50 border-purple-100/50 text-purple-600' : 'bg-gradient-to-r from-orange-50 to-amber-50 border-orange-100/50 text-orange-600'}`}>
                                <div className="flex items-center gap-1.5">
                                  <CalendarDays className="w-3.5 h-3.5" />
                                  {cls.badgeLabel || 'Make-up Session'}
                                </div>
                              </div>
                            )}
                            <div className="absolute right-4 flex flex-col gap-1.5 items-center top-5 transition-opacity duration-200 group-hover:opacity-0">
                              <div className="w-1.5 h-1.5 rounded-full opacity-60" style={{ backgroundColor: hex }} />
                              <div className="w-1 h-1 rounded-full opacity-40" style={{ backgroundColor: hex }} />
                              <div className="w-0.5 h-0.5 rounded-full opacity-20" style={{ backgroundColor: hex }} />
                            </div>
                            <div className="flex items-center gap-3 mb-2 pr-6 flex-wrap items-start">
                              <div className="flex items-center gap-2">
                                <div className="w-2.5 h-2.5 rounded-full shadow-sm shrink-0" style={{ backgroundColor: hex }} />
                                <span className="text-[10px] font-black uppercase tracking-widest" style={{ color: hex }}>
                                  {cls.beltName.replace(' Belt', '')}
                                </span>
                              </div>
                            </div>
                            <p className="text-[15px] font-black text-slate-900 leading-tight mb-2 pr-6">{cls.name}</p>
                            <div className="flex flex-col gap-1 mt-3">
                              <p className="text-[11px] font-bold text-[#1865F2]">
                                {formatClassScheduleDisplay(cls)}
                              </p>
                              {(!cls.isMakeup || formatScheduleTime(cls.schedule || cls.makeup_time)) && (cls.start_date || cls.startDate) && (
                                <p className="text-[9px] text-slate-400 leading-tight">
                                  {new Date(cls.start_date || cls.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                  {(cls.end_date || cls.endDate) && (cls.start_date || cls.startDate) !== (cls.end_date || cls.endDate) ? ` - ${new Date(cls.end_date || cls.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}` : ''}
                                </p>
                              )}
                              <div className="flex items-start justify-between mt-1">
                                <div className="flex flex-col gap-0.5 max-w-[130px]">
                                  {(() => {
                                    const resolved = resolveTeacherNames(cls.teacherIds);
                                    const names = resolved.length > 0 
                                      ? resolved 
                                      : (Array.isArray(cls.teacherNames) && cls.teacherNames.length > 0 
                                          ? cls.teacherNames 
                                          : (cls.teacher && cls.teacher !== 'Unassigned' ? [cls.teacher] : (cls.teacher_name ? [cls.teacher_name] : [])));
                                    return names.length > 0 ? (
                                      names.map((name, i) => (
                                        <p key={i} className="text-[11px] font-semibold tracking-tight truncate text-slate-500">
                                          {name}
                                        </p>
                                      ))
                                    ) : (
                                      <p className="text-[11px] font-semibold tracking-tight truncate text-red-500">
                                        Unassigned
                                      </p>
                                    );
                                  })()}
                                </div>
                                <p className="text-[10px] text-slate-500 font-medium mt-0.5 shrink-0">
                                  <span className="font-bold">{cls.students}</span> {Number(cls.students) === 1 ? 'student' : 'students'}
                                </p>
                              </div>

                              {/* Make-up Quick Complete Button */}
                              {cls.isMakeup && !isTeacher && (
                                <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between">
                                  {cls.status === 'completed' ? (
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-bold text-slate-500 bg-slate-100 border border-slate-200">
                                      <CheckCircle className="w-3 h-3 text-slate-400" />
                                      Completed
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        openStatusDialog(cls, 'complete');
                                      }}
                                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 shadow-xs transition-all hover:shadow-sm active:scale-95 cursor-pointer"
                                      title="Mark Make-up Class as Completed"
                                    >
                                      <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                                      Complete Make-up
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>

                            {/* Actions Menu */}
                            {!isTeacher && (
                              <div className="absolute right-3 top-3 z-30">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    setActiveActionMenuId(prev => prev === cls.id ? null : cls.id);
                                  }}
                                  className={`p-1 rounded-lg transition-all ${activeActionMenuId === cls.id ? 'opacity-100 bg-slate-100 shadow-sm' : 'opacity-0 group-hover:opacity-100 focus:opacity-100 hover:bg-slate-100'} cursor-pointer`}
                                  style={{ color: hex }}
                                  title="Class options"
                                >
                                  <MoreVertical className="w-5 h-5" />
                                </button>

                                {activeActionMenuId === cls.id && (
                                  <>
                                    <div
                                      className="fixed inset-0 z-40 cursor-default"
                                      onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        setActiveActionMenuId(null);
                                      }}
                                    />
                                    <div className="absolute top-full right-0 mt-1 z-50 flex flex-col bg-white rounded-xl shadow-[0_10px_35px_-4px_rgba(0,0,0,0.15),0_0_1px_1px_rgba(0,0,0,0.05)] border border-slate-200/80 p-1.5 min-w-[170px] origin-top-right">
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.preventDefault();
                                          e.stopPropagation();
                                          setActiveActionMenuId(null);
                                          openEditModal(cls);
                                        }}
                                        className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-700 hover:text-[#1865F2] hover:bg-blue-50/80 rounded-lg transition-colors w-full text-left whitespace-nowrap cursor-pointer"
                                      >
                                        <Edit2 className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                                        <span>Edit Class</span>
                                      </button>
                                      {/* Status toggle for regular and makeup classes */}
                                      {cls.status === 'completed' ? (
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            setActiveActionMenuId(null);
                                            openStatusDialog(cls, 'reactivate');
                                          }}
                                          className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-blue-600 hover:bg-blue-50/80 rounded-lg transition-colors w-full text-left whitespace-nowrap cursor-pointer"
                                        >
                                          <RotateCcw className="w-3.5 h-3.5 shrink-0 text-blue-500" />
                                          <span>Mark Active</span>
                                        </button>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            setActiveActionMenuId(null);
                                            openStatusDialog(cls, 'complete');
                                          }}
                                          className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-emerald-600 hover:bg-emerald-50/80 rounded-lg transition-colors w-full text-left whitespace-nowrap cursor-pointer"
                                        >
                                          <CheckCircle className="w-3.5 h-3.5 shrink-0 text-emerald-500" />
                                          <span>Complete {cls.isMakeup ? 'Make-up' : 'Class'}</span>
                                        </button>
                                      )}
                                      <div className="my-1 border-t border-slate-100" />
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.preventDefault();
                                          e.stopPropagation();
                                          setActiveActionMenuId(null);
                                          handleDeleteClass(cls);
                                        }}
                                        className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50/80 rounded-lg transition-colors w-full text-left whitespace-nowrap cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5 shrink-0 text-red-500" />
                                        <span>Delete</span>
                                      </button>
                                    </div>
                                  </>
                                )}
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <Modal
          open={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setEditingClassId(null);
            setIsMakeupClass(false);
            setIsNameEdited(false);
            setSelectedMakeupSprintId(null);
            setSelectedMakeupLessonIds([]);
            setMakeupStep(1);
            setMakeupDetails({ parent_class_id: '', teacher_id: '', date: '', day: '', start_time: '17:00', end_time: '19:00', lessons: '', studentAttendanceMap: {} });
            setNewClass({ class_name: '', belt_id: '', current_sprint_id: '', current_lesson_id: '', teacher_ids: [], class_day: '', start_time: '17:00', end_time: '19:00', start_date: '', end_date: '' });
            setValidationErrors({});
          }}
          title={editingClassId ? 'Edit Class' : (isMakeupClass ? 'Schedule Make-up Class' : 'Create New Class')}
          icon={CalendarDays}
          size={isMakeupClass ? "2xl" : "xl"}
        >
          <form onSubmit={handleCreateClass} className="space-y-6">
            {validationErrors.general && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
                <span>{validationErrors.general}</span>
              </div>
            )}

            {isMakeupClass ? (
              <div className="space-y-5">
                {!editingClassId && (
                  <div className="inline-flex items-center gap-4 bg-orange-50/50 border border-orange-100 p-2.5 rounded-xl">
                    <div className="flex flex-col">
                      <span className="text-[13px] font-bold text-orange-900">Make-up Class</span>
                      <span className="text-[10px] font-medium text-orange-700">Schedule a temporary recovery class</span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        className="sr-only peer"
                        checked={isMakeupClass}
                        onChange={(e) => setIsMakeupClass(e.target.checked)}
                      />
                      <div className="w-9 h-5 bg-orange-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-orange-500"></div>
                    </label>
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  {/* Left Column (6 Cols): Parent Class Selection, Enrolled Students, Make-up Type */}
                  <div className="lg:col-span-6 space-y-5">
                    {/* Parent Class Selection */}
                    <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-4 sm:p-5 space-y-4 shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]">
                      <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                        <div className="w-8 h-8 rounded-lg bg-orange-50 flex items-center justify-center shrink-0">
                          <BookOpen className="w-4.5 h-4.5 text-orange-600" />
                        </div>
                        <div>
                          <h4 className="text-xs sm:text-sm font-bold text-slate-800">
                            Parent Class
                          </h4>
                          <p className="text-[10px] sm:text-[11px] text-slate-400">
                            Select class to make up for (ordered Monday to Sunday)
                          </p>
                        </div>
                      </div>
                      {(() => {
                        const dayOrderMap = {
                          monday: 1, mon: 1,
                          tuesday: 2, tue: 2,
                          wednesday: 3, wed: 3,
                          thursday: 4, thu: 4,
                          friday: 5, fri: 5,
                          saturday: 6, sat: 6,
                          sunday: 7, sun: 7
                        };
                        const getClassDayOrder = (cls) => {
                          const text = `${cls.day || ''} ${cls.class_day || ''} ${(cls.schedule || '').split(' ')[0] || ''} ${cls.name || ''}`.toLowerCase();
                          for (const [dayKey, score] of Object.entries(dayOrderMap)) {
                            if (text.includes(dayKey)) return score;
                          }
                          return 8;
                        };
                        const pool = (campusClasses && campusClasses.length > 0) ? campusClasses : (classes || []);
                        const nonMakeup = pool.filter(c => !c.isMakeup && !c.is_makeup);
                        const finalPool = nonMakeup.length > 0 ? nonMakeup : pool;

                        const sorted = [...finalPool].sort((a, b) => {
                          const orderA = getClassDayOrder(a);
                          const orderB = getClassDayOrder(b);
                          if (orderA !== orderB) return orderA - orderB;
                          return (a.name || '').localeCompare(b.name || '');
                        });

                        const handleSelectClass = (val) => {
                          const parent = pool.find(c => String(c.id) === String(val));
                          let tId = makeupDetails.teacher_id;
                          if (parent) {
                            tId = parent.teacherIds && parent.teacherIds.length > 0 ? parent.teacherIds[0] : (parent.teacherId || '');
                          }
                          setSelectedMakeupSprintId(null);
                          setSelectedMakeupLessonIds([]);
                          setMakeupDetails({
                            ...makeupDetails,
                            parent_class_id: val,
                            teacher_id: tId
                          });
                        };

                        return (
                          <div className="space-y-2.5">
                            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                              Available Classes ({sorted.length})
                            </label>

                            {/* Interactive Class Tiles */}
                            <div className="grid grid-cols-1 gap-2 max-h-56 overflow-y-auto custom-scrollbar pr-1">
                              {sorted.map(cls => {
                                const isSelected = String(makeupDetails.parent_class_id) === String(cls.id);
                                const dayName = cls.day || cls.class_day || ((cls.schedule || '').split(' ')[0]) || 'Class';
                                const enrolledCount = cls.students?.length || cls.student_ids?.length || cls.students_count || 0;
                                const scheduleText = (cls.schedule || '').replace(/^[A-Za-z]+\s*/, '').trim();

                                return (
                                  <button
                                    type="button"
                                    key={cls.id}
                                    onClick={() => handleSelectClass(cls.id)}
                                    className={`
                                      flex items-center justify-between p-3 rounded-xl border text-left transition-all duration-150 cursor-pointer
                                      ${isSelected
                                        ? 'bg-blue-50/70 border-[#1865F2] ring-2 ring-[#1865F2]/20 shadow-xs'
                                        : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/60'
                                      }
                                    `}
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <span className={`
                                        text-[10px] font-black uppercase px-2 py-0.5 rounded-md tracking-wider shrink-0
                                        ${isSelected ? 'bg-[#1865F2] text-white' : 'bg-slate-100 text-slate-600'}
                                      `}>
                                        {dayName}
                                      </span>
                                      <div className="min-w-0">
                                        <div className={`text-xs font-bold truncate ${isSelected ? 'text-[#1865F2]' : 'text-slate-800'}`}>
                                          {cls.name}
                                        </div>
                                        {scheduleText && (
                                          <div className="text-[10px] text-slate-400 font-medium truncate">
                                            {scheduleText}
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0 ml-2">
                                      <span className="text-[10px] font-semibold text-slate-400">
                                        {enrolledCount} {Number(enrolledCount) === 1 ? 'student' : 'students'}
                                      </span>
                                      <div className={`w-5 h-5 rounded-full flex items-center justify-center border transition-all ${
                                        isSelected ? 'bg-[#1865F2] border-[#1865F2] text-white' : 'border-slate-300 bg-white'
                                      }`}>
                                        {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                                      </div>
                                    </div>
                                  </button>
                                );
                              })}
                            </div>

                            {/* Fallback Select Dropdown for quick alternative */}
                            {sorted.length > 5 && (
                              <div className="pt-2 border-t border-slate-200/60">
                                <Select
                                  placeholder="Or choose from full dropdown..."
                                  value={makeupDetails.parent_class_id || ''}
                                  onChange={(e) => handleSelectClass(e.target.value)}
                                  options={[
                                    { value: '', label: 'Select class to make up for...' },
                                    ...sorted.map(c => {
                                      const dayName = c.day || c.class_day || ((c.schedule || '').split(' ')[0]);
                                      const label = dayName && !c.name.toLowerCase().includes(dayName.toLowerCase())
                                        ? `${c.name} (${dayName})`
                                        : c.name;
                                      return { value: c.id, label };
                                    })
                                  ]}
                                />
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </div>

                    {/* Enrolled Students (Bellow Class Selection) */}
                    <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-4 sm:p-5 space-y-4 shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]">
                      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center shrink-0">
                            <Users className="w-4.5 h-4.5 text-indigo-600" />
                          </div>
                          <div>
                            <h4 className="text-xs sm:text-sm font-bold text-slate-800">
                              Enrolled Students
                            </h4>
                            <p className="text-[10px] sm:text-[11px] text-slate-400">
                              Choose attending students
                            </p>
                          </div>
                        </div>

                        {dynamicStudents.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              if (selectedStudents.length === dynamicStudents.length) {
                                setSelectedStudents([]);
                                setIsReplacementToggle(false);
                              } else {
                                setSelectedStudents(dynamicStudents.map(s => s.id));
                              }
                            }}
                            className="text-xs font-bold text-[#1865F2] hover:underline px-2.5 py-1 bg-blue-50 rounded-lg cursor-pointer"
                          >
                            {selectedStudents.length === dynamicStudents.length ? 'Deselect All' : 'Select All'}
                          </button>
                        )}
                      </div>

                      <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                        <span>Selected Students</span>
                        <span className="text-[#1865F2] font-bold bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-100 text-[11px]">
                          {selectedStudents.length} / {dynamicStudents.length}
                        </span>
                      </div>

                      <div className="bg-white border border-slate-200 rounded-xl p-2.5 max-h-[220px] overflow-y-auto space-y-2">
                        {loadingStudents ? (
                          <div className="flex justify-center py-6"><Loader2 className="w-5 h-5 animate-spin text-[#1865F2]" /></div>
                        ) : dynamicStudents.length === 0 ? (
                          <p className="text-xs text-slate-500 text-center py-6">
                            {makeupDetails.parent_class_id ? 'No students enrolled in this parent class.' : 'Select a class above to load students.'}
                          </p>
                        ) : (
                          dynamicStudents.map(student => {
                            const isSelected = selectedStudents.includes(student.id);
                            return (
                              <label
                                key={student.id}
                                className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer transition-all ${
                                  isSelected
                                    ? 'bg-blue-50/50 border-[#1865F2]/40 shadow-xs'
                                    : 'bg-white border-slate-150 hover:border-slate-300'
                                }`}
                              >
                                <div className="flex items-center gap-2.5">
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={() => {
                                      const next = isSelected
                                        ? selectedStudents.filter(id => id !== student.id)
                                        : [...selectedStudents, student.id];
                                      setSelectedStudents(next);
                                      if (next.length !== dynamicStudents.length) {
                                        setIsReplacementToggle(false);
                                      }
                                    }}
                                    className="w-4 h-4 text-[#1865F2] border-slate-300 rounded focus:ring-[#1865F2]"
                                  />
                                  <div className="w-6 h-6 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-[11px] text-slate-600">
                                    {student.name.charAt(0).toUpperCase()}
                                  </div>
                                  <span className="text-xs font-bold text-slate-800">{student.name}</span>
                                </div>
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${isSelected ? 'bg-blue-100 text-[#1865F2]' : 'text-slate-400'}`}>
                                  {isSelected ? 'Attending' : 'Excluded'}
                                </span>
                              </label>
                            );
                          })
                        )}
                      </div>
                    </div>

                    {/* Make-up Type toggle */}
                    {(() => {
                      const isAllStudentsSelected = dynamicStudents.length > 0 && selectedStudents.length === dynamicStudents.length;
                      return (
                        <div className="p-4 bg-white border border-slate-200 rounded-2xl flex flex-col gap-2.5 shadow-xs">
                          <div className="flex flex-col">
                            <span className="text-xs sm:text-sm font-bold text-slate-800">Make-up Type</span>
                            <span className="text-[10px] sm:text-[11px] font-medium text-slate-500">
                              Is this replacing this week's class, or making up for a past week?
                            </span>
                          </div>
                          <div className="flex bg-slate-100 p-1 rounded-lg">
                            <button
                              type="button"
                              onClick={() => setIsReplacementToggle(false)}
                              className={`flex-1 py-1.5 text-[11px] font-bold rounded-md transition-all ${!isReplacementToggle ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                            >
                              Past Week
                            </button>
                            <button
                              type="button"
                              disabled={!isAllStudentsSelected}
                              onClick={() => {
                                if (isAllStudentsSelected) {
                                  setIsReplacementToggle(true);
                                }
                              }}
                              title={!isAllStudentsSelected ? 'Only available when all students in this class are selected' : ''}
                              className={`flex-1 py-1.5 text-[11px] font-bold rounded-md transition-all ${
                                !isAllStudentsSelected
                                  ? 'opacity-40 text-slate-400 cursor-not-allowed select-none bg-slate-200/50'
                                  : isReplacementToggle
                                  ? 'bg-[#1865F2] text-white shadow-sm cursor-pointer'
                                  : 'text-slate-700 hover:text-slate-900 cursor-pointer font-extrabold'
                              }`}
                            >
                              Current Week (Replace)
                            </button>
                          </div>
                          {isReplacementToggle && isAllStudentsSelected && (
                            <div className="text-[10px] sm:text-[11px] font-bold text-[#1865F2] bg-blue-50 px-3 py-1.5 rounded-xl border border-blue-100">
                              The original class for this week will be completely hidden from the schedule.
                            </div>
                          )}
                          {!isAllStudentsSelected && (
                            <div className="text-[10px] sm:text-[11px] font-medium text-slate-500 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200/60">
                              <span className="font-semibold text-slate-700">Note:</span> "Current Week (Replace)" is only available when all students are attending this make-up session.
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>

                  {/* Right Column (6 Cols): Lessons/Sprints Missed, Schedule & Teacher, Summary Review */}
                  <div className="lg:col-span-6 space-y-5">
                    {/* Lessons / Sprints Missed * (Right Side) */}
                    <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-4 sm:p-5 space-y-4 shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]">
                      <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                        <div className="w-8 h-8 rounded-lg bg-orange-50 flex items-center justify-center shrink-0">
                          <BookOpen className="w-4.5 h-4.5 text-orange-600" />
                        </div>
                        <div>
                          <h4 className="text-xs sm:text-sm font-bold text-slate-800">
                            Lessons / Sprints Missed <span className="text-red-500">*</span>
                          </h4>
                          <p className="text-[10px] sm:text-[11px] text-slate-400">
                            Select missed sprints and lessons
                          </p>
                        </div>
                      </div>

                      <div className="space-y-2">
                        {!makeupDetails.parent_class_id ? (
                          <div className="bg-white border border-dashed border-slate-200 rounded-xl py-6 px-4 text-center">
                            <p className="text-xs text-slate-400 font-medium">
                              Select a class on the left to view missed sprints and lessons.
                            </p>
                          </div>
                        ) : loadingMakeupSprints ? (
                          <div className="flex justify-center py-6 bg-white rounded-xl border border-slate-100">
                            <div className="w-5 h-5 border-2 border-[#1865F2]/20 border-t-[#1865F2] rounded-full animate-spin" />
                          </div>
                        ) : makeupSprints.length === 0 ? (
                          <p className="text-xs text-slate-400 text-center py-5 bg-white rounded-xl border border-slate-100">
                            No curriculum found for this class.
                          </p>
                        ) : (
                          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden max-h-[220px] overflow-y-auto p-2.5 space-y-2">
                            {makeupSprints.map((sprint, i) => {
                              const sprintSeq = sprint.sequence || sprint.sprint_number || i + 1;
                              const sprintBase = `Sprint ${sprintSeq}: ${sprint.sprint_name || sprint.title || sprint.sprint_title || 'Unnamed Sprint'}`;
                              const hasLessons = sprint.lessons && sprint.lessons.length > 0;
                              const isSprintSelected = hasLessons
                                ? sprint.lessons.length > 0 && sprint.lessons.every(l => selectedMakeupLessonIds.includes(l.lesson_id))
                                : String(selectedMakeupSprintId) === String(sprint.sprint_id);

                              return (
                                <div key={sprint.sprint_id || sprintBase} className="mb-2">
                                  <div
                                    onClick={() => {
                                      if (hasLessons) {
                                        const allSelected = sprint.lessons.every(l => selectedMakeupLessonIds.includes(l.lesson_id));
                                        if (allSelected) {
                                          setSelectedMakeupLessonIds(prev => prev.filter(id => !sprint.lessons.some(l => l.lesson_id === id)));
                                          if (String(selectedMakeupSprintId) === String(sprint.sprint_id)) {
                                            setSelectedMakeupSprintId(null);
                                          }
                                        } else {
                                          setSelectedMakeupSprintId(sprint.sprint_id);
                                          const sprintLessonIds = sprint.lessons.map(l => l.lesson_id);
                                          setSelectedMakeupLessonIds(prev => Array.from(new Set([...prev, ...sprintLessonIds])));
                                        }
                                      } else {
                                        if (String(selectedMakeupSprintId) === String(sprint.sprint_id)) {
                                          setSelectedMakeupSprintId(null);
                                        } else {
                                          setSelectedMakeupSprintId(sprint.sprint_id);
                                        }
                                      }
                                    }}
                                    className={`px-3 py-2 rounded-lg flex items-center justify-between border bg-white border-slate-200 hover:border-[#1865F2] hover:bg-blue-50/30 cursor-pointer transition-colors`}
                                  >
                                    <div className="flex items-center gap-3">
                                      <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                                        isSprintSelected ? 'bg-[#1865F2] border-[#1865F2]' : 'bg-white border-slate-300'
                                      }`}>
                                        {isSprintSelected && <Check className="w-3 h-3 text-white stroke-[3px]" />}
                                      </div>
                                      <div className="flex flex-col">
                                        <span className={`text-xs font-bold ${isSprintSelected ? 'text-slate-900' : 'text-slate-700'}`}>
                                          {sprintBase}
                                        </span>
                                        {sprint.description && (
                                          <span className="text-[10px] text-slate-500 font-medium truncate max-w-[200px]">
                                            {sprint.description}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>

                                  {hasLessons && (
                                    <div className="ml-5 mt-1.5 pl-4 border-l-2 border-slate-200 flex flex-col gap-1 pb-1 relative">
                                      {sprint.lessons.map((lesson, idx) => {
                                        const isLessonSelected = selectedMakeupLessonIds.includes(lesson.lesson_id);
                                        const lessonLabel = `Lesson ${lesson.sequence || idx + 1}: ${lesson.title || lesson.lesson_title || 'Unnamed Lesson'}`;
                                        return (
                                          <div
                                            key={lesson.lesson_id}
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              setSelectedMakeupSprintId(sprint.sprint_id);
                                              setSelectedMakeupLessonIds(prev =>
                                                prev.includes(lesson.lesson_id)
                                                  ? prev.filter(id => id !== lesson.lesson_id)
                                                  : [...prev, lesson.lesson_id]
                                              );
                                            }}
                                            className={`px-3 py-1.5 rounded-lg flex items-center gap-3 border relative ${
                                              isLessonSelected ? 'bg-blue-50/50 border-blue-200 cursor-pointer' : 'bg-white border-slate-200 hover:bg-slate-50 cursor-pointer'
                                            } transition-colors`}
                                          >
                                            <div className="absolute -left-[18px] top-1/2 w-[18px] border-t-2 border-slate-200 pointer-events-none" />
                                            {idx === sprint.lessons.length - 1 && (
                                              <div className="absolute -left-[20px] top-1/2 bottom-0 w-[4px] bg-white pointer-events-none" />
                                            )}
                                            <div className={`w-3.5 h-3.5 rounded flex items-center justify-center shrink-0 transition-colors z-10 ${
                                              isLessonSelected ? 'bg-[#1865F2] text-white' : 'border border-slate-300 bg-white'
                                            }`}>
                                              {isLessonSelected && <Check className="w-2.5 h-2.5 stroke-[3px]" />}
                                            </div>
                                            <span className={`text-xs font-semibold ${isLessonSelected ? 'text-[#1865F2]' : 'text-slate-600'}`}>
                                              {lessonLabel}
                                            </span>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {makeupDetails.lessons && (
                          <p className="text-[11px] text-[#1865F2] mt-1.5 font-bold flex items-center gap-1.5 bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-100">
                            <span>✓ Selected:</span> <span className="font-semibold text-slate-700 truncate">{makeupDetails.lessons}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Schedule & Teacher */}
                    <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-4 sm:p-5 space-y-4 shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]">
                      <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                        <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
                          <Clock className="w-4.5 h-4.5 text-[#1865F2]" />
                        </div>
                        <div>
                          <h4 className="text-xs sm:text-sm font-bold text-slate-800">
                            Schedule Details & Teacher
                          </h4>
                          <p className="text-[10px] sm:text-[11px] text-slate-400">
                            Choose the date, day, time and assigned instructor
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <Input
                          label="Date"
                          type="date"
                          required
                          value={makeupDetails.date}
                          onChange={(e) => {
                            const newDate = e.target.value;
                            let newDay = makeupDetails.day || '';
                            if (newDate) {
                              newDay = new Date(newDate + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long' });
                            }
                            setMakeupDetails({ ...makeupDetails, date: newDate, day: newDay });
                          }}
                        />
                        <Select
                          label={<span className="flex items-center text-[12px] font-semibold text-slate-600 tracking-tight">Day <span className="text-red-500 ml-0.5 font-bold">*</span></span>}
                          value={makeupDetails.day || ''}
                          onChange={(e) => setMakeupDetails({ ...makeupDetails, day: e.target.value })}
                          options={[
                            { value: '', label: 'Select Day' },
                            ...['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(d => ({ value: d, label: d }))
                          ]}
                          disabled={true}
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-[12px] font-semibold text-slate-600 tracking-tight mb-1.5">
                          Teacher <span className="text-red-500 ml-0.5 font-bold">*</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setTempSelectedMakeupTeacherId(makeupDetails.teacher_id || null);
                            setShowMakeupTeacherPopover(true);
                          }}
                          className="w-full flex items-center justify-between px-3.5 py-2.5 bg-white border border-slate-200 hover:border-slate-300 rounded-xl text-left transition-colors focus:outline-none focus:ring-2 focus:ring-[#1865F2]/20 focus:border-[#1865F2]"
                        >
                          <span className={makeupDetails.teacher_id ? 'text-slate-700 font-semibold text-xs' : 'text-slate-400 font-semibold text-xs'}>
                            {makeupDetails.teacher_id
                              ? allStaff.find((t) => String(t.id) === String(makeupDetails.teacher_id))?.name || 'Unknown Teacher'
                              : 'Select a teacher...'}
                          </span>
                          <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                        </button>

                        <Modal
                          open={showMakeupTeacherPopover}
                          onClose={() => setShowMakeupTeacherPopover(false)}
                          title="Assign Teacher"
                          subtitle="Search and select a teacher for this make-up class."
                          size="md"
                        >
                          <div className="space-y-4">
                            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                              <span className="text-xs font-black text-slate-800 uppercase tracking-wider">
                                Available Teachers
                              </span>
                              <button
                                type="button"
                                onClick={() => { setShowMakeupTeacherPopover(false); navigate('/teachers?action=create'); }}
                                className="text-[10px] font-black text-[#1865F2] hover:text-[#1865F2]/80 uppercase tracking-wider cursor-pointer"
                              >
                                + Create New Teacher
                              </button>
                            </div>

                            <div className="relative">
                              <Search className="w-4 h-4 text-slate-450 absolute left-3 top-3" />
                              <input
                                type="text"
                                placeholder="Search teachers by name..."
                                value={teacherSearch}
                                onChange={(e) => setTeacherSearch(e.target.value)}
                                className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-150 rounded-xl text-xs font-semibold placeholder-slate-450 focus:outline-none focus:bg-white focus:border-[#1865F2] transition-all"
                              />
                            </div>

                            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar">
                              {eligibleTabs.map((roleKey) => {
                                const label = {
                                  teacher: "Teachers",
                                  director: "Directors",
                                  group_admin: "Directors",
                                  sub_director: "Sub Directors",
                                  admin: "Sub Directors",
                                  special_admin: "Special Admins",
                                  super_admin: "Super Admins",
                                }[roleKey] || roleKey;
                                const isActive = activeRoleTab === roleKey;
                                return (
                                  <button
                                    key={roleKey}
                                    type="button"
                                    onClick={() => setActiveRoleTab(roleKey)}
                                    className={`px-2.5 py-1 text-[10px] font-bold rounded-lg transition-all shrink-0 cursor-pointer ${isActive
                                      ? "bg-[#1865F2] text-white"
                                      : "bg-slate-100 hover:bg-slate-200 text-slate-600"
                                      }`}
                                  >
                                    {label}
                                  </button>
                                );
                              })}
                            </div>

                            <div className="max-h-[220px] overflow-y-auto space-y-1.5 pr-1 text-left border border-slate-100 rounded-xl p-2.5 bg-slate-50/50">
                              {(() => {
                                const filtered = allStaff.filter((t) =>
                                  t.name.toLowerCase().includes(teacherSearch.toLowerCase()) &&
                                  (activeRoleTab === 'director' ? (t.rawRole === 'director' || t.rawRole === 'group_admin') : t.rawRole === activeRoleTab)
                                );
                                if (filtered.length === 0) {
                                  return (
                                    <p className="text-center py-6 text-xs text-slate-400 font-semibold italic">
                                      No users found in this category
                                    </p>
                                  );
                                }
                                return filtered.map((t) => {
                                  const isChecked = String(tempSelectedMakeupTeacherId) === String(t.id);
                                  return (
                                    <label
                                      key={t.id}
                                      className="flex items-center justify-between gap-3 px-3 py-2 hover:bg-white border border-transparent hover:border-slate-150 rounded-xl cursor-pointer text-xs font-semibold text-slate-700 transition-all"
                                    >
                                      <div className="flex items-center gap-3">
                                        <input
                                          type="radio"
                                          name="makeupTeacherSelect"
                                          checked={isChecked}
                                          onChange={() => setTempSelectedMakeupTeacherId(t.id)}
                                          className="w-4 h-4 text-[#1865F2] border-slate-300 focus:ring-[#1865F2]"
                                        />
                                        <span>{t.name}</span>
                                      </div>
                                      <span className="text-[9px] font-extrabold text-slate-400 bg-slate-200/80 px-1.5 py-0.5 rounded uppercase tracking-wide">
                                        {t.role}
                                      </span>
                                    </label>
                                  );
                                });
                              })()}
                            </div>

                            <div className="flex gap-3 border-t border-slate-100 pt-3">
                              <Button
                                type="button"
                                size="md"
                                variant="ghost"
                                className="flex-1 text-xs h-10 rounded-xl font-bold text-slate-500"
                                onClick={() => {
                                  setTeacherSearch('');
                                  setShowMakeupTeacherPopover(false);
                                }}
                              >
                                Cancel
                              </Button>
                              <Button
                                type="button"
                                size="md"
                                variant="primary"
                                className="flex-1 text-xs h-10 rounded-full font-bold"
                                onClick={() => {
                                  setMakeupDetails({ ...makeupDetails, teacher_id: tempSelectedMakeupTeacherId });
                                  setTeacherSearch('');
                                  setShowMakeupTeacherPopover(false);
                                }}
                              >
                                Save Assignment
                              </Button>
                            </div>
                          </div>
                        </Modal>
                      </div>

                      <div className="grid grid-cols-2 gap-3.5">
                        <Input
                          label="Start Time"
                          type="time"
                          required
                          value={makeupDetails.start_time}
                          onChange={(e) => setMakeupDetails({ ...makeupDetails, start_time: e.target.value })}
                        />
                        <Input
                          label="End Time"
                          type="time"
                          required
                          value={makeupDetails.end_time}
                          onChange={(e) => {
                            setValidationErrors(prev => ({ ...prev, end_time: null }));
                            setMakeupDetails({ ...makeupDetails, end_time: e.target.value });
                          }}
                          error={validationErrors.end_time}
                        />
                      </div>
                    </div>

                    {/* Summary Review Card */}
                    <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5 shadow-xs">
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                        Summary Review
                      </span>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-slate-400 text-[11px] block">Class:</span>
                          <span className="font-bold text-slate-800">
                            {campusClasses.find(c => String(c.id) === String(makeupDetails.parent_class_id))?.name || 'None selected'}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 text-[11px] block">Attending:</span>
                          <span className="font-bold text-slate-800">
                            {selectedStudents.length} student(s)
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 text-[11px] block">Date & Day:</span>
                          <span className="font-bold text-slate-800">
                            {makeupDetails.date ? `${makeupDetails.date} (${makeupDetails.day || ''})` : 'Not set'}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 text-[11px] block">Time:</span>
                          <span className="font-bold text-slate-800">
                            {makeupDetails.start_time && makeupDetails.end_time ? `${makeupDetails.start_time} - ${makeupDetails.end_time}` : 'Not set'}
                          </span>
                        </div>
                        <div className="col-span-2 pt-1 border-t border-slate-100">
                          <span className="text-slate-400 text-[11px] block">Curriculum Missed:</span>
                          <span className="font-bold text-[#1865F2] truncate block">
                            {makeupDetails.lessons || 'None selected'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                {/* Left Column */}
                <div className="flex flex-col gap-6">
                  {!editingClassId && (
                    <div className="inline-flex items-center gap-4 bg-orange-50/50 border border-orange-100 p-2.5 rounded-xl self-start">
                      <div className="flex flex-col">
                        <span className="text-[13px] font-bold text-orange-900">Make-up Class</span>
                        <span className="text-[10px] font-medium text-orange-700">Schedule a temporary recovery class</span>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          className="sr-only peer"
                          checked={isMakeupClass}
                          onChange={(e) => setIsMakeupClass(e.target.checked)}
                        />
                        <div className="w-9 h-5 bg-orange-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-orange-500"></div>
                      </label>
                    </div>
                  )}
                  <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-5 space-y-5 shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]">
                    <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                      <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center">
                        <GraduationCap className="w-4.5 h-4.5 text-indigo-600" />
                      </div>
                      <div>
                        <h4 className="text-xs sm:text-sm font-bold text-slate-800">
                          Class Information
                        </h4>
                        <p className="text-[10px] sm:text-[11px] text-slate-400">
                          Specify name, belt, and teacher
                        </p>
                      </div>
                    </div>

                    <Input
                      label="Class Name"
                      type="text"
                      required
                      placeholder="e.g. Monday Evening Group"
                      value={newClass.class_name}
                      onChange={(e) => {
                        setIsNameEdited(true);
                        setNewClass({ ...newClass, class_name: e.target.value });
                      }}
                    />

                    <div className="relative">
                      <span className="block text-[12px] font-semibold text-slate-600 mb-1.5 tracking-tight">
                        Teacher Choose / Create
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setTempSelectedTeacherIds([...(newClass.teacher_ids || [])]);
                          setShowTeacherPopover(true);
                        }}
                        className="w-full flex items-center justify-between px-3.5 py-2.5 h-11 bg-[#1865F2]/5 hover:bg-[#1865F2]/8 border border-[#1865F2]/15 focus:border-[#1865F2]/40 rounded-xl focus:outline-none transition-all text-xs text-slate-700 text-left font-semibold"
                      >
                        <span className="truncate pr-4">
                          {newClass.teacher_ids && newClass.teacher_ids.length > 0
                            ? allStaff
                              .filter((t) => newClass.teacher_ids.includes(t.id))
                              .map((t) => t.name)
                              .join(', ')
                            : 'Choose or Create Teacher'}
                        </span>
                        <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                      </button>

                      <Modal
                        open={showTeacherPopover}
                        onClose={() => setShowTeacherPopover(false)}
                        title="Assign Teachers"
                        subtitle="Search and select one or more teachers to assign to this class."
                        size="md"
                      >
                        <div className="space-y-4">
                          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                            <span className="text-xs font-black text-slate-800 uppercase tracking-wider">
                              Available Teachers
                            </span>
                            <button
                              type="button"
                              onClick={() => { setShowTeacherPopover(false); navigate('/teachers?action=create'); }}
                              className="text-[10px] font-black text-[#1865F2] hover:text-[#1865F2]/80 uppercase tracking-wider cursor-pointer"
                            >
                              + Create New Teacher
                            </button>
                          </div>

                          <div className="relative">
                            <Search className="w-4 h-4 text-slate-450 absolute left-3 top-3" />
                            <input
                              type="text"
                              placeholder="Search teachers by name..."
                              value={teacherSearch}
                              onChange={(e) => setTeacherSearch(e.target.value)}
                              className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-150 rounded-xl text-xs font-semibold placeholder-slate-450 focus:outline-none focus:bg-white focus:border-[#1865F2] transition-all"
                            />
                          </div>

                          {/* Role tabs */}
                          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar">
                            {eligibleTabs.map((roleKey) => {
                              const label = {
                                teacher: "Teachers",
                                director: "Directors",
                                group_admin: "Directors",
                                sub_director: "Sub Directors",
                                admin: "Sub Directors",
                                special_admin: "Special Admins",
                                super_admin: "Super Admins",
                              }[roleKey] || roleKey;
                              const isActive = activeRoleTab === roleKey;
                              return (
                                <button
                                  key={roleKey}
                                  type="button"
                                  onClick={() => setActiveRoleTab(roleKey)}
                                  className={`px-2.5 py-1 text-[10px] font-bold rounded-lg transition-all shrink-0 cursor-pointer ${isActive
                                    ? "bg-[#1865F2] text-white"
                                    : "bg-slate-100 hover:bg-slate-200 text-slate-600"
                                    }`}
                                >
                                  {label}
                                </button>
                              );
                            })}
                          </div>

                          <div className="max-h-[220px] overflow-y-auto space-y-1.5 pr-1 text-left border border-slate-100 rounded-xl p-2.5 bg-slate-50/50">
                            {(() => {
                              const filtered = allStaff.filter((t) =>
                                t.name.toLowerCase().includes(teacherSearch.toLowerCase()) &&
                                (activeRoleTab === 'director' ? (t.rawRole === 'director' || t.rawRole === 'group_admin') : t.rawRole === activeRoleTab)
                              );
                              if (filtered.length === 0) {
                                return (
                                  <p className="text-center py-6 text-xs text-slate-400 font-semibold italic">
                                    No users found in this category
                                  </p>
                                );
                              }
                              return filtered.map((t) => {
                                const isChecked = tempSelectedTeacherIds.includes(t.id);
                                return (
                                  <label
                                    key={t.id}
                                    className="flex items-center justify-between gap-3 px-3 py-2 hover:bg-white border border-transparent hover:border-slate-150 rounded-xl cursor-pointer text-xs font-semibold text-slate-700 transition-all"
                                  >
                                    <div className="flex items-center gap-3">
                                      <input
                                        type="checkbox"
                                        checked={isChecked}
                                        onChange={() => {
                                          setTempSelectedTeacherIds((prev) =>
                                            isChecked
                                              ? prev.filter((id) => id !== t.id)
                                              : [...prev, t.id]
                                          );
                                        }}
                                        className="w-4 h-4 text-[#1865F2] border-slate-300 rounded focus:ring-[#1865F2]"
                                      />
                                      <span>{t.name}</span>
                                    </div>
                                    <span className="text-[9px] font-extrabold text-slate-400 bg-slate-200/80 px-1.5 py-0.5 rounded uppercase tracking-wide">
                                      {t.role}
                                    </span>
                                  </label>
                                );
                              });
                            })()}
                          </div>

                          <div className="flex gap-3 border-t border-slate-100 pt-3">
                            <Button
                              type="button"
                              size="md"
                              variant="ghost"
                              className="flex-1 text-xs h-10 rounded-xl font-bold text-slate-500"
                              onClick={() => {
                                setTeacherSearch('');
                                setShowTeacherPopover(false);
                              }}
                            >
                              Cancel
                            </Button>
                            <Button
                              type="button"
                              size="md"
                              variant="primary"
                              className="flex-1 text-xs h-10 rounded-full font-bold"
                              onClick={() => {
                                setNewClass({ ...newClass, teacher_ids: tempSelectedTeacherIds });
                                setTeacherSearch('');
                                setShowTeacherPopover(false);
                              }}
                            >
                              Save Assignments
                            </Button>
                          </div>
                        </div>
                      </Modal>
                    </div>
                  </div>
                </div>

                {/* Right Column (Classes for makeup) */}
                <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-5 space-y-5 shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]">
                  <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                    <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
                      <Clock className="w-4.5 h-4.5 text-[#1865F2]" />
                    </div>
                    <div>
                      <h4 className="text-xs sm:text-sm font-bold text-slate-800">
                        Schedule Details
                      </h4>
                      <p className="text-[10px] sm:text-[11px] text-slate-400">
                        Day, times and optional dates
                      </p>
                    </div>
                  </div>

                  <Select
                    label={<span className="flex items-center text-[12px] font-semibold text-slate-600 tracking-tight">Belt Level <span className="text-red-500 ml-0.5 font-bold">*</span></span>}
                    name="belt_id"
                    value={newClass.belt_id || ''}
                    onChange={(e) => {
                      setIsNameEdited(false);
                      setNewClass({ ...newClass, belt_id: e.target.value });
                    }}
                    options={[
                      { value: '', label: 'Select a belt...' },
                      ...beltsData.map(b => ({ value: b.id, label: b.name }))
                    ]}
                    required
                  />

                  <Select
                    label={<span className="flex items-center text-[12px] font-semibold text-slate-600 tracking-tight">Day <span className="text-red-500 ml-0.5 font-bold">*</span></span>}
                    name="class_day"
                    value={newClass.class_day || ''}
                    onChange={(e) => {
                      setIsNameEdited(false);
                      setNewClass({ ...newClass, class_day: e.target.value });
                    }}
                    options={[
                      { value: '', label: 'Select Day' },
                      ...['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(d => ({ value: d, label: d }))
                    ]}
                    required
                  />

                  <div className="grid grid-cols-2 gap-4">
                    <Input
                      label="Start Time"
                      type="time"
                      value={newClass.start_time}
                      onChange={(e) => setNewClass({ ...newClass, start_time: e.target.value })}
                      required
                    />
                    <Input
                      label="End Time"
                      type="time"
                      value={newClass.end_time}
                      onChange={(e) => {
                        setValidationErrors(prev => ({ ...prev, end_time: null }));
                        setNewClass({ ...newClass, end_time: e.target.value });
                      }}
                      error={validationErrors.end_time}
                      required
                    />
                  </div>

                  <div className="pt-4 border-t border-slate-100">
                    <span className="flex items-center text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3">
                      Class Dates (Optional)
                    </span>
                    <div className="grid grid-cols-1 gap-4">
                      <Input
                        label="Start Date"
                        type="date"
                        value={newClass.start_date || ''}
                        onChange={(e) => setNewClass({ ...newClass, start_date: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Modal Sticky/Static Footer */}
            <div className="sticky bottom-0 -mx-5 sm:-mx-7 px-5 sm:px-7 py-4 bg-white/95 backdrop-blur-md border-t border-slate-200/80 z-20 flex items-center justify-between rounded-b-[24px]">
              {isMakeupClass ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setIsModalOpen(false);
                      setEditingClassId(null);
                      setIsMakeupClass(false);
                      setIsReplacementToggle(false);
                      setSelectedMakeupSprintId(null);
                      setSelectedMakeupLessonIds([]);
                      setMakeupStep(1);
                      setMakeupDetails({ parent_class_id: '', teacher_id: '', date: '', day: '', start_time: '17:00', end_time: '19:00', lessons: '', studentAttendanceMap: {} });
                      setNewClass({ class_name: '', belt_id: '', current_sprint_id: '', current_lesson_id: '', teacher_ids: [], class_day: '', start_time: '17:00', end_time: '19:00', start_date: '', end_date: '' });
                    }}
                    className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-all cursor-pointer whitespace-nowrap active:scale-95"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={
                      isSubmitting ||
                      !makeupDetails.parent_class_id ||
                      selectedStudents.length === 0 ||
                      !makeupDetails.date ||
                      !makeupDetails.start_time ||
                      !makeupDetails.end_time ||
                      !makeupDetails.day ||
                      !makeupDetails.teacher_id
                    }
                    className="flex items-center gap-2 px-7 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-[#1865F2] to-[#1251c4] hover:from-[#1557d0] hover:to-[#0f44a8] shadow-md shadow-blue-500/25 hover:shadow-lg hover:shadow-blue-500/35 transition-all cursor-pointer whitespace-nowrap active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <>
                        {editingClassId ? <Edit2 className="w-4 h-4 shrink-0" /> : <Plus className="w-4 h-4 shrink-0" />}
                        <span>Schedule Make-up</span>
                      </>
                    )}
                  </button>
                </>
              ) : (
                <div className="flex items-center justify-end gap-3 w-full">
                  <button
                    type="button"
                    onClick={() => {
                      setIsModalOpen(false);
                      setEditingClassId(null);
                      setIsMakeupClass(false);
                      setNewClass({ class_name: '', belt_id: '', current_sprint_id: '', current_lesson_id: '', teacher_ids: [], class_day: '', start_time: '17:00', end_time: '19:00', start_date: '', end_date: '' });
                    }}
                    className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-all cursor-pointer whitespace-nowrap active:scale-95"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || (!newClass.belt_id || !newClass.class_name || !newClass.class_day || !newClass.start_time || !newClass.end_time)}
                    className="flex items-center gap-2 px-7 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-[#1865F2] to-[#1251c4] hover:from-[#1557d0] hover:to-[#0f44a8] shadow-md shadow-blue-500/25 hover:shadow-lg hover:shadow-blue-500/35 transition-all cursor-pointer whitespace-nowrap active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <>
                        {editingClassId ? <Edit2 className="w-4 h-4 shrink-0" /> : <Plus className="w-4 h-4 shrink-0" />}
                        <span>{editingClassId ? 'Save Changes' : 'Create Class'}</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </form>
        </Modal>

        <AlertConfirmModal
          open={showMakeupSuccess}
          title="Make-up Class Scheduled!"
          message={makeupSuccessMessage}
          type="success"
          onConfirm={() => setShowMakeupSuccess(false)}
          onCancel={() => setShowMakeupSuccess(false)}
        />

        <AlertConfirmModal
          open={statusDialog.open}
          title={statusDialog.action === 'complete' ? "Complete Class" : "Reactivate Class"}
          message={statusDialog.action === 'complete' 
            ? `Are you sure you want to mark "${statusDialog.classObj?.name}" as completed? It will be moved to the Completed tab.`
            : `Are you sure you want to mark "${statusDialog.classObj?.name}" as active again?`}
          type="confirm"
          confirmText={statusDialog.action === 'complete' ? "Mark Completed" : "Mark Active"}
          cancelText="Cancel"
          isDanger={false}
          onConfirm={executeStatusChange}
          onCancel={() => setStatusDialog({ open: false, classObj: null, action: 'complete' })}
        />

        <AlertConfirmModal
          open={deleteDialog.open}
          title="Delete Class"
          message={`Are you sure you want to delete the class "${deleteDialog.classObj?.name}"? This action cannot be undone and will also delete any linked Make-up classes.`}
          type="confirm"
          confirmText="Delete Class"
          cancelText="Cancel"
          isDanger={true}
          onConfirm={executeDelete}
          onCancel={() => setDeleteDialog({ open: false, classObj: null })}
        />
      </div>
    </motion.div>
  );
} 
