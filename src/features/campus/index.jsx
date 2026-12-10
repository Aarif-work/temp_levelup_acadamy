import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useParams, useNavigate, useLocation, Navigate } from "react-router-dom";
import {
  Calendar,
  Plus,
  Check,
  Search,
  Image,
  Edit,
  Trash2,
  Send,
  Share2,
  Eye,
  CheckCircle,
  XCircle,
  BookOpen,
  GraduationCap,
  ChevronRight,
  Users,
  Sparkles,
  Clock,
  Copy,
  UserCheck,
  Download,
  FileText,
  X,
  ArrowRight,
  ArrowRightLeft,
  ChevronDown,
  RotateCcw,
  AlertTriangle,
  Loader2,
  AlertCircle,
} from "lucide-react";
import StudentEnrollModal from "../../pages/students/components/StudentEnrollModal";
import { Card } from "@components/ui/Card";
import { Button } from "@components/ui/Button";
import { downloadReportPdf, downloadSingleImage } from "@shared/utils/pdfDownload";

import { useDataStore } from "@store/useDataStore";
import { useCampusStore } from "@store/campus/useCampusStore";
import { useAuthStore } from "@store/auth/useAuthStore";
import { ACTIVITY_TYPES } from "@shared/types";
import api from "@shared/services/api";
import { campService } from "@features/camp/services/campApi";
import { weeklyCampReportViewService } from "@features/camp-report/weekly-view/services/weeklyReportViewApi";
import { formatAmericanDate, getLocalDateString } from "@shared/utils/date";
import Feedback from "@features/feedback";
import EngagementSummary from "@features/engagement";
import CsvValidation from "@features/csv-validation";
import { AlertConfirmModal } from "@components/ui/AlertConfirmModal";
import { Modal } from "@components/ui/Modal";
import { Input } from "@components/ui/Input";
import CampusBadge from "@components/ui/CampusBadge";


import CampusModal from "@features/campus/components/CampusModal";
import CampusFolders from "@features/campus/components/CampusFolders";
import CampModal from "@components/modals/CampModal";
import CampList from "@features/camp";
import AssignStudentModal from "@features/campus/components/AssignStudentModal";
import ShareActivityModal from "@components/modals/ShareActivityModal";
import ShareWeeklyReportModal from "@components/modals/ShareWeeklyReportModal";
import StudentAddModal from "@components/modals/StudentAddModal";
import TapTimeReport from "./components/TapTimeReport";

const MONTH_MAP = {
  jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
  jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12'
};

const parseDateStrToIso = (str, fallbackYear = new Date().getFullYear()) => {
  if (!str) return null;
  const s = String(str).trim();
  if (!s) return null;
  // Match YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
    return s.split(/[T ]/)[0];
  }
  // Match MM/DD/YYYY or M/D/YYYY
  if (/^\d{1,2}\/\d{1,2}\/\d{4}/.test(s)) {
    const [m, d, y] = s.split('/');
    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }
  // Match MM-DD-YYYY or M-D-YYYY
  if (/^\d{1,2}-\d{1,2}-\d{4}/.test(s)) {
    const [m, d, y] = s.split('-');
    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }
  // Try "Aug 17" or "Aug 17, 2026" or "August 17"
  const mMatch = s.match(/([a-zA-Z]{3,9})\s*(\d{1,2})(?:,?\s*(\d{4}))?/i);
  if (mMatch) {
    const monStr = mMatch[1].slice(0, 3).toLowerCase();
    const mon = MONTH_MAP[monStr];
    const day = String(mMatch[2]).padStart(2, '0');
    const yr = mMatch[3] || String(fallbackYear);
    if (mon) return `${yr}-${mon}-${day}`;
  }
  const d = new Date(s);
  if (!isNaN(d.getTime())) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  return null;
};

const extractDatesFromCampObj = (camp) => {
  if (!camp) return { start: null, end: null };
  const rawStart = camp.startDate || camp.start_date || camp.weekStartDate || camp.week_start_date;
  const rawEnd = camp.endDate || camp.end_date;
  let start = parseDateStrToIso(rawStart);
  let end = parseDateStrToIso(rawEnd);

  if (!start || !end) {
    // Try parsing from camp name / title / breadcrumbs, e.g. "YOUTUBE CREATOR (AUG 17 - 21)" or "AUG 17 - 21"
    const name = `${camp.name || ''} ${camp.camp_name || ''} ${camp.title || ''}`;
    // Pattern: "(Aug 17 - 21)" or "Aug 17 - 21" or "Aug 17 - Aug 21"
    const titleMatch = name.match(/([a-zA-Z]{3,9})\s+(\d{1,2})\s*[-–to]+\s*(?:([a-zA-Z]{3,9})\s+)?(\d{1,2})(?:,?\s*(\d{4}))?/i);
    if (titleMatch) {
      const startMonStr = titleMatch[1].slice(0, 3).toLowerCase();
      const startMon = MONTH_MAP[startMonStr];
      const startDay = String(titleMatch[2]).padStart(2, '0');
      const endMonStr = (titleMatch[3] || titleMatch[1]).slice(0, 3).toLowerCase();
      const endMon = MONTH_MAP[endMonStr] || startMon;
      const endDay = String(titleMatch[4]).padStart(2, '0');
      const yr = titleMatch[5] || String(new Date().getFullYear());
      if (startMon && !start) start = `${yr}-${startMon}-${startDay}`;
      if (endMon && !end) end = `${yr}-${endMon}-${endDay}`;
    }
  }
  return { start, end };
};

const getDatesInRange = (startDateStr, endDateStr, campFallback = null) => {
  let cleanStart = parseDateStrToIso(startDateStr);
  let cleanEnd = parseDateStrToIso(endDateStr);

  if ((!cleanStart || !cleanEnd) && campFallback) {
    const extracted = extractDatesFromCampObj(campFallback);
    if (!cleanStart) cleanStart = extracted.start;
    if (!cleanEnd) cleanEnd = extracted.end;
  }

  // If still not resolved, check sessionStorage active camp details
  if (!cleanStart || !cleanEnd) {
    const storedStart = sessionStorage.getItem("activeCampStartDate");
    const storedEnd = sessionStorage.getItem("activeCampEndDate");
    if (!cleanStart && storedStart) cleanStart = parseDateStrToIso(storedStart);
    if (!cleanEnd && storedEnd) cleanEnd = parseDateStrToIso(storedEnd);
  }

  if (!cleanStart && cleanEnd) cleanStart = cleanEnd;
  if (cleanStart && !cleanEnd) cleanEnd = cleanStart;
  if (!cleanStart || !cleanEnd) return [];

  const start = new Date(cleanStart + "T00:00:00");
  const end = new Date(cleanEnd + "T00:00:00");
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return [];
  const dates = [];
  const curr = new Date(start);
  let limit = 0;
  while (curr <= end && limit < 31) {
    const year = curr.getFullYear();
    const month = String(curr.getMonth() + 1).padStart(2, '0');
    const day = String(curr.getDate()).padStart(2, '0');
    dates.push(`${year}-${month}-${day}`);
    curr.setDate(curr.getDate() + 1);
    limit++;
  }
  return dates;
};

const activityTypeLabels = {
  [ACTIVITY_TYPES.DRAWING]: "Drawing",
  [ACTIVITY_TYPES.STORY_READING]: "Story Reading",
  [ACTIVITY_TYPES.SCIENCE_EXPERIMENT]: "Science Experiment",
  [ACTIVITY_TYPES.OUTDOOR_ACTIVITIES]: "Outdoor Activities",
  [ACTIVITY_TYPES.GROUP_DISCUSSION]: "Group Discussion",
};



const normalizeDate = (dStr) => {
  if (!dStr) return "";
  try {
    const isoDate = dStr.includes("T") ? dStr.split("T")[0] : dStr;
    return isoDate.trim();
  } catch {
    return dStr;
  }
};

let globalActiveCampId = null;
let globalActiveStudentsCampId = null;

const formatDateRange = (startDateStr, endDateStr) => {
  if (!startDateStr) return "";
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];

  const parseDate = (dStr) => {
    const parts = dStr.split("-");
    if (parts.length === 3) {
      const monthIndex = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      return { month: months[monthIndex], day };
    }
    const d = new Date(dStr);
    return { month: months[d.getMonth()], day: d.getDate() };
  };

  try {
    const startObj = parseDate(startDateStr);
    if (endDateStr) {
      const endObj = parseDate(endDateStr);
      if (startObj.month === endObj.month) {
        return `${startObj.month} ${startObj.day} - ${endObj.day}`;
      } else {
        return `${startObj.month} ${startObj.day} - ${endObj.month} ${endObj.day}`;
      }
    }
    return `${startObj.month} ${startObj.day}`;
  } catch {
    return startDateStr;
  }
};

const formatDateToMdY = (dateStr) => {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    const [y, m, d] = parts;
    return `${m}-${d}-${y}`;
  }
  return dateStr;
};

const globalInFlightRequests = new Map();
let globalLastCampusId = null;
let globalLastRefreshTrigger = null;


const slugify = (text) => {
  return text
    ? text.toString().toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[^\w-]+/g, '')
        .replace(/--+/g, '-')
        .replace(/^-+/, '')
        .replace(/-+$/, '')
    : 'campus';
};
export default function Campus() {
  const {
    activities = [],
    students,
    parents,
    teachers,
    camps,
    deleteCampus,
    deleteCamp,
    fetchTeachers,
    publishActivity,
    fetchParents,
    fetchStudents,
    fetchCampuses,
    campusDetails,
    bouncedEmails: rawBouncedEmails,
    sendReportEmail,
    sendWeeklyReportEmail,
  } = useDataStore();
  const campuses = useCampusStore((state) => state.campuses);
  const isFetchingCampuses = useCampusStore((state) => state.isFetchingCampuses);
  const bouncedEmails = Array.isArray(rawBouncedEmails) ? rawBouncedEmails : [];
  const { user: currentUser, users, fetchUsers, updateUser, deleteUser } = useAuthStore();

  const [notification, setNotification] = useState({
    show: false,
    message: "",
    type: "success",
  });

  const triggerNotification = (message, type = "success") => {
    setNotification({ show: true, message, type });
    setTimeout(() => {
      setNotification((prev) => ({ ...prev, show: false }));
    }, 4000);
  };


  const [showClassModal, setShowClassModal] = useState(false);
  const [editingCamp, setEditingClass] = useState(null);
  const [showCampusModal, setShowCampusModal] = useState(false);
  const [editingCampus, setEditingCampus] = useState(null);
  const [campusModalSuccessCallback, setCampusModalSuccessCallback] = useState(null);
  const [autoOpenTeacherSelect, setAutoOpenTeacherSelect] = useState(false);
  const [allCampStudents, setAllClassStudents] = useState([]);
  const [modalStudentsLoading, setModalStudentsLoading] = useState(false);
  const [currentCampStudents, setCurrentClassStudents] = useState([]);
  const [modalParents, setModalParents] = useState([]);
  const [dashboardParents, setDashboardParents] = useState([]);
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [activeCampDetails, setActiveCampDetails] = useState(null);
  const [svRefreshTrigger, setSvRefreshTrigger] = useState(0);
  const [showAdminsModal, setShowAdminsModal] = useState(false);
  const [showAssignDateModal, setShowAssignDateModal] = useState(false);
  const [assignDateOption, setAssignDateOption] = useState("today");
  const [assignCustomDate, setAssignCustomDate] = useState(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  });
  const [scheduleOption, setScheduleOption] = useState("all"); // "all" | "custom"
  const [selectedSpecificDates, setSelectedSpecificDates] = useState([]);
  const [editingEnrollment, setEditingEnrollment] = useState(null);
  const handleOpenCampusModal = (callback) => {
    setEditingCampus(null);
    setShowCampusModal(true);
    if (typeof callback === "function") {
      setCampusModalSuccessCallback(() => callback);
    } else {
      setCampusModalSuccessCallback(null);
    }
  };

  const handleOpenClassModal = () => {
    setEditingClass(null);
    setShowClassModal(true);
  };
  // Custom dialog/alert state
  const [downloadModalActivity, setDownloadModalActivity] = useState(null);
  const [dialogState, setDialogState] = useState({
    open: false,
    title: "",
    message: "",
    type: "confirm",
    confirmText: "Confirm",
    cancelText: "Cancel",
    onConfirm: null,
    isDanger: false,
    isLoading: false,
  });

  const [showShareModal, setShowShareModal] = useState(false);
  const [sharingActivity, setSharingActivity] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const handleDatePresetChange = useCallback((preset) => {
    const now = new Date();
    const formatYMD = (d) => {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    if (preset === "all") {
      setFromDate("");
      setToDate("");
    } else if (preset === "today") {
      const today = formatYMD(now);
      setFromDate(today);
      setToDate(today);
    } else if (preset === "this_week") {
      const firstDay = new Date(now);
      const dayOfWeek = now.getDay();
      firstDay.setDate(now.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1));
      const lastDay = new Date(firstDay);
      lastDay.setDate(firstDay.getDate() + 6);
      setFromDate(formatYMD(firstDay));
      setToDate(formatYMD(lastDay));
    } else if (preset === "this_month") {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      setFromDate(formatYMD(start));
      setToDate(formatYMD(end));
    } else if (preset === "next_30") {
      const start = new Date(now);
      const end = new Date(now);
      end.setDate(now.getDate() + 30);
      setFromDate(formatYMD(start));
      setToDate(formatYMD(end));
    } else if (preset === "past_30") {
      const start = new Date(now);
      start.setDate(now.getDate() - 30);
      const end = new Date(now);
      setFromDate(formatYMD(start));
      setToDate(formatYMD(end));
    } else if (preset === "this_year") {
      const start = new Date(now.getFullYear(), 0, 1);
      const end = new Date(now.getFullYear(), 11, 31);
      setFromDate(formatYMD(start));
      setToDate(formatYMD(end));
    }
  }, []);

  const currentCampDatePreset = useMemo(() => {
    if (!fromDate && !toDate) return "all";
    const now = new Date();
    const formatYMD = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    const todayStr = formatYMD(now);
    if (fromDate === todayStr && toDate === todayStr) return "today";

    const monthStart = formatYMD(new Date(now.getFullYear(), now.getMonth(), 1));
    const monthEnd = formatYMD(new Date(now.getFullYear(), now.getMonth() + 1, 0));
    if (fromDate === monthStart && toDate === monthEnd) return "this_month";

    const next30End = new Date(now);
    next30End.setDate(now.getDate() + 30);
    if (fromDate === todayStr && toDate === formatYMD(next30End)) return "next_30";

    const past30Start = new Date(now);
    past30Start.setDate(now.getDate() - 30);
    if (fromDate === formatYMD(past30Start) && toDate === todayStr) return "past_30";

    const yearStart = `${now.getFullYear()}-01-01`;
    const yearEnd = `${now.getFullYear()}-12-31`;
    if (fromDate === yearStart && toDate === yearEnd) return "this_year";

    return "custom";
  }, [fromDate, toDate]);

  const [isPresetOpen, setIsPresetOpen] = useState(false);
  const presetDropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (presetDropdownRef.current && !presetDropdownRef.current.contains(event.target)) {
        setIsPresetOpen(false);
      }
    };
    if (isPresetOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isPresetOpen]);

  const PRESET_OPTIONS = useMemo(() => [
    { value: "all", label: "All Dates" },
    { value: "today", label: "Today" },
    { value: "this_week", label: "This Week" },
    { value: "this_month", label: "This Month" },
    { value: "next_30", label: "Next 30 Days" },
    { value: "past_30", label: "Past 30 Days" },
    { value: "this_year", label: "This Year" },
    { value: "custom", label: "Custom Range" },
  ], []);

  const presetLabels = useMemo(() => ({
    all: "All Dates",
    today: "Today",
    this_week: "This Week",
    this_month: "This Month",
    next_30: "Next 30 Days",
    past_30: "Past 30 Days",
    this_year: "This Year",
    custom: "Custom Range",
  }), []);

  const [tapTimeStartDate, setTapTimeStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().split('T')[0];
  });
  const [tapTimeEndDate, setTapTimeEndDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [tapTimeSelectedWeek, setTapTimeSelectedWeek] = useState('all');

  const handleTapTimePeriodMetaChange = useCallback((meta) => {
    if (meta?.activeStartDate) {
      setTapTimeStartDate(meta.activeStartDate);
    }
    if (meta?.activeEndDate) {
      setTapTimeEndDate(meta.activeEndDate);
    }
  }, []);
  const selectedCamp = "all";
  const viewMode = "camp";
  const { campusName, campusId, campId, selectedCampId: routeSelectedCampId, tab } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const selectedCampusId = campusId || null;
  const queryParams = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const qCampId = queryParams.get("camp_id") || queryParams.get("campId");
  const selectedCampId = routeSelectedCampId || campId || qCampId || null;

  const lastParentsFetchCampIdRef = useRef(null);
  const setSelectedClassId = (id) => {
    const name = sessionStorage.getItem("activeCampusName") || "campus";
    const slug = slugify(name);
    const savedTab = sessionStorage.getItem("activeCampTab");
    const targetTabPath = savedTab === "finished" ? "completed" : "active";
    if (id === null) {
      if (selectedCampusId) {
        navigate(`/${slug}/${selectedCampusId}/campus/${targetTabPath}`);
      } else {
        navigate("/campus");
      }
    } else {
      navigate(`/${slug}/${selectedCampusId}/camp/${id}/reports`);
    }
  };
  const classSubView = location.pathname.endsWith("/reports")
    ? "reports"
    : location.pathname.endsWith("/students")
      ? "students"
      : location.pathname.endsWith("/feedback")
        ? "feedback"
        : location.pathname.endsWith("/engagement")
          ? "engagement"
          : location.pathname.endsWith("/taptime")
            ? "taptime"
            : location.pathname.endsWith("/validation")
              ? "validation"
              : null;
  const [reportsRefreshTrigger, setReportsRefreshTrigger] = useState(0);
  const [emailStatuses, setEmailStatuses] = useState({});
  const [bgSendingTasks, setBgSendingTasks] = useState({});


  const [weeklyReport, setWeeklyReport] = useState(null);
  const [weeklyReportStatus, setWeeklyReportStatus] = useState(null);
  const [weeklyReportLoading, setWeeklyReportLoading] = useState(!!(classSubView === "reports" && selectedCampId));

  const [showWeeklyReportModal, setShowWeeklyReportModal] = useState(false);
  const [showShareWeeklyModal, setShowShareWeeklyModal] = useState(false);
  const [weeklySummary, setWeeklySummary] = useState("");
  const [weeklyWhatsComingNext, setWeeklyWhatsComingNext] = useState("");
  const [weeklyNextCampDate, setWeeklyNextCampDate] = useState(() => {
    const today = new Date();
    const resultDate = new Date(today.setDate(today.getDate() + ((1 + 7 - today.getDay()) % 7 || 7)));
    return resultDate.toISOString().split("T")[0];
  });
  const [isCreatingWeeklyReport, setIsCreatingWeeklyReport] = useState(false);
  const [weeklyReportStep, setWeeklyReportStep] = useState(1);

  // Selection states for weekly report compilation
  const [availableHighlights, setAvailableHighlights] = useState([]);
  const [selectedHighlights, setSelectedHighlights] = useState([]);
  const [availableMoments, setAvailableMoments] = useState([]);
  const [selectedMoments, setSelectedMoments] = useState([]);
  const [preparingWeeklyReport, setPreparingWeeklyReport] = useState(false);
  const [dailySummaries, setDailySummaries] = useState([]);
  const [dailySummaryActiveDate, setDailySummaryActiveDate] = useState("All");
  const [dailySummaryDropdownOpen, setDailySummaryDropdownOpen] = useState(false);
  const [weeklyReportStep2ActiveDate, setWeeklyReportStep2ActiveDate] = useState("All");
  const [weeklyReportStep2DropdownOpen, setWeeklyReportStep2DropdownOpen] = useState(false);
  const [weeklyReportStep3ActiveDate, setWeeklyReportStep3ActiveDate] = useState("All");
  const [weeklyReportStep3DropdownOpen, setWeeklyReportStep3DropdownOpen] = useState(false);
  const [previewImageUrl, setPreviewImageUrl] = useState(null);

  const dailySummaryUniqueDates = useMemo(() => {
    const dates = new Set();
    dailySummaries.forEach(s => { if (s.date) dates.add(normalizeDate(s.date)); });
    return Array.from(dates).sort((a, b) => new Date(a) - new Date(b));
  }, [dailySummaries]);

  const filteredDailySummaries = useMemo(() => {
    if (dailySummaryActiveDate === "All") return dailySummaries;
    return dailySummaries.filter(s => normalizeDate(s.date) === dailySummaryActiveDate);
  }, [dailySummaries, dailySummaryActiveDate]);

  const weeklyReportUniqueDates = useMemo(() => {
    const dates = new Set();
    availableHighlights.forEach(h => { if (h.date) dates.add(normalizeDate(h.date)); });
    availableMoments.forEach(m => { if (m.date) dates.add(normalizeDate(m.date)); });
    return Array.from(dates).sort((a, b) => new Date(a) - new Date(b));
  }, [availableHighlights, availableMoments]);

  const visibleHighlights = useMemo(() => {
    return availableHighlights.filter(
      hl => weeklyReportStep2ActiveDate === "All" || normalizeDate(hl.date) === normalizeDate(weeklyReportStep2ActiveDate)
    );
  }, [availableHighlights, weeklyReportStep2ActiveDate]);

  const areAllHighlightsChecked = useMemo(() => {
    return visibleHighlights.length > 0 && visibleHighlights.every(
      hl => selectedHighlights.some(item => item.date === hl.date && item.time === hl.time && item.subject === hl.subject)
    );
  }, [visibleHighlights, selectedHighlights]);

  const handleToggleSelectAllHighlights = () => {
    if (areAllHighlightsChecked) {
      setSelectedHighlights(selectedHighlights.filter(
        item => !visibleHighlights.some(hl => hl.date === item.date && hl.time === item.time && hl.subject === item.subject)
      ));
    } else {
      const newSelections = [...selectedHighlights];
      visibleHighlights.forEach(hl => {
        const alreadyExists = newSelections.some(item => item.date === hl.date && item.time === hl.time && item.subject === hl.subject);
        if (!alreadyExists) {
          newSelections.push(hl);
        }
      });
      setSelectedHighlights(newSelections);
    }
  };

  const visibleMoments = useMemo(() => {
    return availableMoments.filter(
      mom => weeklyReportStep3ActiveDate === "All" || normalizeDate(mom.date) === normalizeDate(weeklyReportStep3ActiveDate)
    );
  }, [availableMoments, weeklyReportStep3ActiveDate]);

  const areAllMomentsChecked = useMemo(() => {
    return visibleMoments.length > 0 && visibleMoments.every(
      mom => selectedMoments.some(item => item.image_url === mom.image_url)
    );
  }, [visibleMoments, selectedMoments]);

  const handleToggleSelectAllMoments = () => {
    if (areAllMomentsChecked) {
      setSelectedMoments(selectedMoments.filter(
        item => !visibleMoments.some(mom => mom.image_url === item.image_url)
      ));
    } else {
      const newSelections = [...selectedMoments];
      visibleMoments.forEach(mom => {
        const alreadyExists = newSelections.some(item => item.image_url === mom.image_url);
        if (!alreadyExists) {
          newSelections.push(mom);
        }
      });
      setSelectedMoments(newSelections);
    }
  };

  // Fetch prepared highlights and moments when modal opens
  useEffect(() => {
    if (showWeeklyReportModal && selectedCampId) {
      api.get(`/weekly-reports/camp/${selectedCampId}/prepare`)
        .then(res => {
          const highlights = res.data.highlights || [];
          const moments = res.data.moments || [];
          const summaries = res.data.daily_summaries || [];
          setAvailableHighlights(highlights);
          setAvailableMoments(moments);
          setDailySummaries(summaries);
          
          if (weeklyReport) {
            setWeeklySummary(weeklyReport.summary || "");
            setWeeklyWhatsComingNext(weeklyReport.whats_coming_next || "");
            setWeeklyNextCampDate(weeklyReport.next_camp_date || "");
            setSelectedHighlights(weeklyReport.highlights || []);
            setSelectedMoments(weeklyReport.moments || []);
          } else {
            setWeeklySummary("");
            setWeeklyWhatsComingNext("");
            setWeeklyNextCampDate("");
            setSelectedHighlights([]);
            setSelectedMoments([]);
          }
        })
        .catch(err => {
          console.error("Failed to prepare weekly report:", err);
          triggerNotification("Failed to prepare weekly report contents.", "error");
        })
        .finally(() => {
          setPreparingWeeklyReport(false);
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showWeeklyReportModal, selectedCampId]);

  const handleCreateWeeklyReport = async () => {
    setIsCreatingWeeklyReport(true);
    try {
      const payload = {
        camp_id: selectedCampId,
        summary: weeklySummary || null,
        whats_coming_next: weeklyWhatsComingNext || null,
        next_camp_date: weeklyNextCampDate ? weeklyNextCampDate : null,
        highlights: selectedHighlights,
        moments: selectedMoments
      };

      if (weeklyReport && weeklyReport.weekly_report_id) {
        await api.put(`/weekly-reports/${weeklyReport.weekly_report_id}`, payload);
      } else {
        await api.post('/weekly-reports', payload);
      }

      // Fetch newly created/updated weekly report to update UI
      try {
        const wrRes = await api.get(`/weekly-reports/camp/${selectedCampId}`);
        setWeeklyReport(wrRes.data || null);
      } catch (err) {
        console.warn("Failed to fetch newly updated weekly report:", err);
      }

      triggerNotification(`Weekly report ${weeklyReport ? "updated" : "created"} successfully!`, "success");
      setShowWeeklyReportModal(false);
    } catch (error) {
      console.error("Failed to save weekly report:", error);
      alert("Failed to save weekly report: " + (error.response?.data?.detail || error.message));
    } finally {
      setIsCreatingWeeklyReport(false);
    }
  };

  const handleDeleteWeeklyReport = async () => {
    if (!weeklyReport?.weekly_report_id) return;
    setDialogState({
      open: true,
      title: "Delete Weekly Report",
      message: "Are you sure you want to delete this weekly report? This action cannot be undone.",
      type: "confirm",
      confirmText: "Delete",
      cancelText: "Cancel",
      isDanger: true,
      isLoading: false,
      onConfirm: async () => {
        setDialogState((prev) => ({ ...prev, isLoading: true }));
        try {
          await api.delete(`/weekly-reports/${weeklyReport.weekly_report_id}`);
          setWeeklyReport(null);
          triggerNotification("Weekly report deleted successfully!", "success");
        } catch (error) {
          console.error("Failed to delete weekly report:", error);
          alert("Failed to delete weekly report: " + (error.response?.data?.detail || error.message));
        } finally {
          setDialogState((prev) => ({ ...prev, open: false, isLoading: false }));
        }
      },
    });
  };


  const fetchEmailStatus = useCallback(async (reportId) => {
    if (!reportId) return;
    try {
      const res = await api.get(`/admin/reports/${reportId}/send-status`);
      setEmailStatuses((prev) => ({
        ...prev,
        [reportId]: {
          is_sent: res.data.is_sent,
          sent_date: res.data.sent_date,
          loading: false,
          error: false,
          sending: res.data.is_sent ? false : prev[reportId]?.sending,
        },
      }));
    } catch (err) {
      console.error(`Failed to fetch email status for report ${reportId}:`, err);
      setEmailStatuses((prev) => ({
        ...prev,
        [reportId]: {
          is_sent: false,
          sent_date: null,
          loading: false,
          error: true,
          sending: prev[reportId]?.sending,
        },
      }));
    }
  }, []);

  const isReportSending = useCallback(
    (activity) => {
      if (!activity) return false;
      const actId = String(activity.id || "");
      const dateStr = activity.date ? String(activity.date).split("T")[0] : "";
      const campId = String(activity.campId || selectedCampId || "");

      if (actId && emailStatuses[actId]?.sending) return true;
      if (actId && bgSendingTasks[actId]?.status === "sending") return true;

      return Object.values(bgSendingTasks).some(
        (task) =>
          task.status === "sending" &&
          task.type === "daily" &&
          ((actId && String(task.id) === actId) ||
            (actId && String(task.reportId) === actId) ||
            (String(task.campId) === campId && task.date === dateStr))
      );
    },
    [emailStatuses, bgSendingTasks, selectedCampId]
  );

  const isWeeklyReportSending = useCallback(
    (weeklyReportId) => {
      const id = String(weeklyReportId || "");
      if (weeklyReportStatus?.sending) return true;
      if (bgSendingTasks[`weekly_${id}`]?.status === "sending") return true;
      return Object.values(bgSendingTasks).some(
        (task) =>
          task.status === "sending" &&
          task.type === "weekly" &&
          String(task.weeklyReportId) === id
      );
    },
    [weeklyReportStatus, bgSendingTasks]
  );

  const handleSendDailyReportInBackground = useCallback(
    async ({ activity, subject, body, studentsCount }) => {
      if (!activity) return;
      const reportId = String(activity.id || "");
      const campId = String(activity.campId || selectedCampId || "");
      const dateStr = activity.date ? String(activity.date).split("T")[0] : "";
      const targetCamp = camps.find((c) => String(c.id) === campId);
      const campName = targetCamp?.name || "Camp";
      const taskKey = reportId || `${campId}_${dateStr}`;

      // 1. Immediately block the Publish button on this card
      setEmailStatuses((prev) => ({
        ...prev,
        [taskKey]: {
          ...(prev[taskKey] || {}),
          sending: true,
          loading: false,
          is_sent: false,
        },
        ...(reportId
          ? {
              [reportId]: {
                ...(prev[reportId] || {}),
                sending: true,
                loading: false,
                is_sent: false,
              },
            }
          : {}),
      }));

      // 2. Register active background task for the bottom-right spinning indicator
      setBgSendingTasks((prev) => ({
        ...prev,
        [taskKey]: {
          id: taskKey,
          reportId,
          type: "daily",
          title: activity.title || "Daily Camp Report",
          campId,
          campName,
          date: dateStr,
          studentsCount: studentsCount || 0,
          status: "sending",
          startTime: Date.now(),
        },
      }));

      try {
        await sendReportEmail(activity.campId, activity.date, {
          subject,
          body,
        });

        // 3. On success, mark as sent so the Publish button stays permanently blocked/removed
        setEmailStatuses((prev) => ({
          ...prev,
          [taskKey]: {
            ...prev[taskKey],
            sending: false,
            is_sent: true,
            sent_date: new Date().toISOString(),
            loading: false,
          },
          ...(reportId
            ? {
                [reportId]: {
                  ...prev[reportId],
                  sending: false,
                  is_sent: true,
                  sent_date: new Date().toISOString(),
                  loading: false,
                },
              }
            : {}),
        }));

        // 4. Update the bottom-right indicator to success
        setBgSendingTasks((prev) => ({
          ...prev,
          [taskKey]: {
            ...prev[taskKey],
            status: "success",
          },
        }));

        // Refresh status from backend & re-trigger list
        if (reportId) {
          fetchEmailStatus(reportId);
        }
        setReportsRefreshTrigger((prev) => prev + 1);

        // Auto remove success card after 4.5s
        setTimeout(() => {
          setBgSendingTasks((prev) => {
            const next = { ...prev };
            delete next[taskKey];
            return next;
          });
        }, 4500);
      } catch (err) {
        console.error("Failed to send report email in background:", err);
        const errMsg = err?.response?.data?.detail || err?.message || "Failed to send emails";

        // Re-enable on error so user can retry
        setEmailStatuses((prev) => ({
          ...prev,
          [taskKey]: {
            ...prev[taskKey],
            sending: false,
            is_sent: false,
            error: true,
          },
          ...(reportId
            ? {
                [reportId]: {
                  ...prev[reportId],
                  sending: false,
                  is_sent: false,
                  error: true,
                },
              }
            : {}),
        }));

        setBgSendingTasks((prev) => ({
          ...prev,
          [taskKey]: {
            ...prev[taskKey],
            status: "error",
            errorMsg: errMsg,
          },
        }));
      }
    },
    [camps, selectedCampId, sendReportEmail, fetchEmailStatus]
  );

  const handleSendWeeklyReportInBackground = useCallback(
    async ({ weeklyReportId, subject, body, studentsCount }) => {
      if (!weeklyReportId) return;
      const targetCamp = camps.find((c) => String(c.id) === String(selectedCampId));
      const campName = targetCamp?.name || "Weekly Camp";
      const taskId = `weekly_${weeklyReportId}`;

      setWeeklyReportStatus((prev) => ({
        ...(prev || {}),
        sending: true,
        is_sent: false,
      }));

      setBgSendingTasks((prev) => ({
        ...prev,
        [taskId]: {
          id: taskId,
          weeklyReportId,
          type: "weekly",
          title: "Weekly Camp Report",
          campName,
          studentsCount: studentsCount || 0,
          status: "sending",
          startTime: Date.now(),
        },
      }));

      try {
        await sendWeeklyReportEmail(weeklyReportId, {
          subject,
          body,
        });

        setWeeklyReportStatus((prev) => ({
          ...(prev || {}),
          sending: false,
          is_sent: true,
          sent_date: new Date().toISOString(),
        }));

        setBgSendingTasks((prev) => ({
          ...prev,
          [taskId]: {
            ...prev[taskId],
            status: "success",
          },
        }));

        setReportsRefreshTrigger((prev) => prev + 1);

        setTimeout(() => {
          setBgSendingTasks((prev) => {
            const next = { ...prev };
            delete next[taskId];
            return next;
          });
        }, 4500);
      } catch (err) {
        console.error("Failed to send weekly report email in background:", err);
        const errMsg = err?.response?.data?.detail || err?.message || "Failed to send weekly report email";

        setWeeklyReportStatus((prev) => ({
          ...(prev || {}),
          sending: false,
          error: true,
        }));

        setBgSendingTasks((prev) => ({
          ...prev,
          [taskId]: {
            ...prev[taskId],
            status: "error",
            errorMsg: errMsg,
          },
        }));
      }
    },
    [camps, selectedCampId, sendWeeklyReportEmail]
  );

  // Student management sub-view state
  const [svEnrolled, setSvEnrolled] = useState([]);
  const [svLoading, setSvLoading] = useState(false);
  const [svAssignableStudents, setSvAssignableStudents] = useState([]);
  const [svAssignableLoading, setSvAssignableLoading] = useState(false);
  const [svSearch, setSvSearch] = useState("");
  const [svAssignSearch, setSvAssignSearch] = useState("");
  const [assignCampusFilter] = useState(campusId || sessionStorage.getItem('activeCampusId') || "all");
  const [svAssignSelected, setSvAssignSelected] = useState([]);
  const [svAssigning, setSvAssigning] = useState(false);
  const [svRemoving, setSvRemoving] = useState(null); // studentId being removed
  const [studentViewMode, setStudentViewMode] = useState("table"); // "table" or "grid"
  const [showStudentEditModal, setShowStudentEditModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [transferStudentState, setTransferStudentState] = useState({
    show: false,
    student: null,
    camp: null,
    enrollmentId: null
  });


  const [groupedClasses, setGroupedClasses] = useState([]);
  const [loadingGrouped, setLoadingGrouped] = useState(true);
  const [activeCampTab, setActiveClassTab] = useState(() => {
    const saved = sessionStorage.getItem("activeCampTab");
    if (tab === "completed" || location.pathname.endsWith("/completed")) return "finished";
    if (tab === "active" || location.pathname.endsWith("/active")) return "live";
    if (saved === "finished") return "finished";
    return "live";
  });
  const [classReports, setClassReports] = useState([]);
  const [classReportsLoading, setClassReportsLoading] = useState(!!(classSubView === "reports" && selectedCampId));
  const [campsRefreshTrigger, setCampsRefreshTrigger] = useState(0);

  const mappedCamps = useMemo(() => {
    return (groupedClasses || []).flatMap(g => {
      const groupStart = g.start_date || g.startDate || '';
      const groupEnd = g.end_date || g.endDate || '';
      const groupWeekStart = g.week_start_date || g.weekStartDate || '';
      return (g.camps || []).map((cls) => ({
        id: String(cls.camp_id || cls.id),
        name: cls.camp_name || cls.name || '',
        description: cls.camp_description || cls.description || '',
        startTime: cls.start_time || '09:00',
        endTime: cls.end_time || '16:00',
        color: '#1865F2',
        teacherIds: cls.teacher_ids || [],
        teachers: cls.teachers || [],
        startDate: cls.start_date || cls.startDate || groupStart,
        endDate: cls.end_date || cls.endDate || groupEnd,
        weekStartDate: cls.week_start_date || cls.weekStartDate || groupWeekStart,
        campusId: (cls.campus_id || cls.campusId) ? String(cls.campus_id || cls.campusId) : '',
      }));
    });
  }, [groupedClasses]);

  const allowedCampuses = useMemo(() => {
    const allCampuses = Array.isArray(campuses) ? campuses : [];
    const role = currentUser?.role;
    if (!currentUser || role === "super_admin" || role === "special_admin") {
      return allCampuses;
    }
    if (role === "group_admin" || role === "director" || role === "sub_director" || role === "admin") {
      // fetchCampuses already requests /campuses/summary?admin_id=<id>, returning the exact campuses assigned to this user
      return allCampuses;
    }
    if (role === "teacher") {
      const rawUserCampusIds = [
        ...(currentUser?.campusIds || []),
        ...(currentUser?.campus_ids || []),
        ...(currentUser?.campusId ? [currentUser.campusId] : []),
        ...(currentUser?.campus_id ? [currentUser.campus_id] : []),
      ].map(String);

      const teacherClassCampuses = new Set(rawUserCampusIds);

      const storeCamps = camps || [];
      storeCamps.forEach((c) => {
        const teacherIds = (c.teacher_ids || c.teacherIds || []).map(String);
        if (
          String(c.teacher_id || c.teacherId) === String(currentUser.id) ||
          teacherIds.includes(String(currentUser.id))
        ) {
          if (c.campus_id || c.campusId) {
            teacherClassCampuses.add(String(c.campus_id || c.campusId));
          }
        }
      });

      if (teacherClassCampuses.has("all")) {
        return allCampuses;
      }

      if (teacherClassCampuses.size > 0) {
        return allCampuses.filter((camp) =>
          teacherClassCampuses.has(String(camp.campus_id || camp.id))
        ).map((camp) => {
          const cId = String(camp.campus_id || camp.id);
          const campCount = storeCamps.filter(c => {
            const teacherIds = (c.teacher_ids || c.teacherIds || []).map(String);
            const isTeacher = String(c.teacher_id || c.teacherId) === String(currentUser.id) || teacherIds.includes(String(currentUser.id));
            return String(c.campus_id || c.campusId) === cId && isTeacher;
          }).length;
          
          const beltClasses = useDataStore.getState().beltClasses || [];
          const beltCount = beltClasses.filter(b => {
             const isTeacher = String(b.teacher_id || b.teacherId) === String(currentUser.id);
             return String(b.campus_id || b.campusId) === cId && isTeacher;
          }).length;

          const partnershipClasses = useDataStore.getState().partnerships || [];
          const partnerCount = partnershipClasses.filter(p => {
             const isTeacher = String(p.teacher_id || p.teacherId) === String(currentUser.id);
             return String(p.campus_id || p.campusId) === cId && isTeacher;
          }).length;

          return {
            ...camp,
            camp_count: campCount,
            belt_count: beltCount,
            partnership_class_count: camp.partnership_class_count !== undefined ? camp.partnership_class_count : (camp.partnership_count !== undefined ? camp.partnership_count : (camp.partner_count !== undefined ? camp.partner_count : partnerCount)),
            partner_count: camp.partnership_class_count !== undefined ? camp.partnership_class_count : (camp.partnership_count !== undefined ? camp.partnership_count : (camp.partner_count !== undefined ? camp.partner_count : partnerCount)),
          };
        });
      }

      return allCampuses;
    }
    const campusIds =
      currentUser?.campusIds ||
      currentUser?.campus_ids ||
      (currentUser?.campusId || currentUser?.campus_id
        ? [String(currentUser.campusId || currentUser.campus_id)]
        : []);
    if (campusIds.length === 0 || campusIds.map(String).includes("all")) return allCampuses;
    return allCampuses.filter((camp) =>
      campusIds.map(String).includes(String(camp.campus_id || camp.id))
    );
  }, [campuses, currentUser, camps]);


  const activeCamp = useMemo(() => {
    const found = mappedCamps.find((c) => String(c.id) === String(selectedCampId)) ||
      camps.find((c) => String(c.id) === String(selectedCampId));
    if (found) {
      return {
        ...found,
        startDate: found.startDate || found.start_date || activeCampDetails?.startDate || '',
        endDate: found.endDate || found.end_date || activeCampDetails?.endDate || '',
        weekStartDate: found.weekStartDate || found.week_start_date || activeCampDetails?.weekStartDate || '',
      };
    }
    return activeCampDetails;
  }, [mappedCamps, camps, selectedCampId, activeCampDetails]);

  const lastCampDetailsCampIdRef = useRef(null);

  useEffect(() => {
    if (selectedCampId) {
      // Already have details for this camp in this component instance - skip
      if (lastCampDetailsCampIdRef.current === String(selectedCampId)) {
        return;
      }

      // Check if activeCamp already resolved from mappedCamps, camps, or sessionStorage
      if (activeCamp && (activeCamp.name || activeCamp.camp_name)) {
        lastCampDetailsCampIdRef.current = String(selectedCampId);
        return;
      }

      // First check if details exist in mappedCamps, camps, or groupedClasses
      const inStore = mappedCamps.find((c) => String(c.id || c.camp_id) === String(selectedCampId)) ||
        camps.find((c) => String(c.id || c.camp_id) === String(selectedCampId)) ||
        groupedClasses.flatMap(g => g.camps || []).find((c) => String(c.id || c.camp_id) === String(selectedCampId));

      if (inStore && (inStore.name || inStore.camp_name)) {
        lastCampDetailsCampIdRef.current = String(selectedCampId);
        /* eslint-disable react-hooks/set-state-in-effect */
        setActiveCampDetails({
          id: String(inStore.id || inStore.camp_id),
          name: inStore.name || inStore.camp_name || '',
          startDate: inStore.startDate || inStore.start_date || '',
          endDate: inStore.endDate || inStore.end_date || '',
          weekStartDate: inStore.weekStartDate || inStore.week_start_date || '',
          campusId: inStore.campusId || inStore.campus_id ? String(inStore.campusId || inStore.campus_id) : '',
        });
        /* eslint-enable react-hooks/set-state-in-effect */
        return;
      }

      // Check sessionStorage fallback before calling API
      const storedCampName = sessionStorage.getItem("activeCampName");
      if (storedCampName) {
        lastCampDetailsCampIdRef.current = String(selectedCampId);
        setActiveCampDetails({
          id: String(selectedCampId),
          name: storedCampName,
          startDate: sessionStorage.getItem("activeCampStartDate") || '',
          endDate: sessionStorage.getItem("activeCampEndDate") || '',
        });
        return;
      }

      // If not available in store, fetch from API
      // Skip fetching if this is a belt class context (belt class IDs don't exist in /camps/ endpoint)
      const storedBeltId = sessionStorage.getItem("activeBeltId");
      const isBeltClassContext = !!storedBeltId || location.pathname.includes('/belts/');
      lastCampDetailsCampIdRef.current = String(selectedCampId);
      if (!isBeltClassContext) {
        campService.getCamp(selectedCampId)
          .then((data) => {
            if (String(data.camp_id || data.id) === String(selectedCampId)) {
              setActiveCampDetails({
                id: String(data.camp_id || data.id),
                name: data.camp_name || data.name || '',
                startDate: data.start_date || data.startDate || '',
                endDate: data.end_date || data.endDate || '',
                weekStartDate: data.week_start_date || data.weekStartDate || '',
                campusId: data.campus_id ? String(data.campus_id) : '',
              });
            }
          })
          .catch((err) => {
            console.error("Failed to fetch active camp details:", err);
            // Fall back to sessionStorage if API fails
            const storedName = sessionStorage.getItem("activeCampName");
            if (storedName) {
              setActiveCampDetails({
                id: String(selectedCampId),
                name: storedName,
                startDate: sessionStorage.getItem("activeCampStartDate") || '',
                endDate: sessionStorage.getItem("activeCampEndDate") || '',
              });
            }
          });
      }
    } else {
      lastCampDetailsCampIdRef.current = null;
      Promise.resolve().then(() => setActiveCampDetails(null));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCampId, mappedCamps, groupedClasses, activeCamp]);

  const selectedCampusClassesCount = useMemo(() => {
    if (selectedCampusId === null) return 0;
    if (selectedCampusId === "unassigned") {
      return mappedCamps.filter((c) => !c.campusId && !c.campus_id).length;
    }
    return mappedCamps.filter((c) => String(c.campusId || c.campus_id) === String(selectedCampusId)).length;
  }, [mappedCamps, selectedCampusId]);

  const campusMap = useMemo(() => {
    const map = {};
    (Array.isArray(campuses) ? campuses : []).forEach((c) => {
      map[String(c.campus_id || c.id)] = c;
    });
    return map;
  }, [campuses]);

  useEffect(() => {
    if (showAssignDateModal && activeCamp) {
      const today = new Date().toISOString().split("T")[0];
      let defaultDay = today;
      if (activeCamp.startDate && today < activeCamp.startDate) {
        defaultDay = activeCamp.startDate;
      } else if (activeCamp.endDate && today > activeCamp.endDate) {
        defaultDay = activeCamp.endDate;
      }
      Promise.resolve().then(() => {
        setAssignCustomDate(`${defaultDay}T09:00`);
      });
    }
  }, [showAssignDateModal, activeCamp]);

  const fetchedCampusDetailsRef = useRef(null);

  useEffect(() => {
    if (tab === "completed" || location.pathname.endsWith("/completed")) {
      sessionStorage.setItem("activeCampTab", "finished");
      if (activeCampTab !== "finished") {
        Promise.resolve().then(() => setActiveClassTab("finished"));
      }
    } else if (tab === "active" || location.pathname.endsWith("/active")) {
      sessionStorage.setItem("activeCampTab", "live");
      if (activeCampTab !== "live") {
        Promise.resolve().then(() => setActiveClassTab("live"));
      }
    } else if (selectedCampusId !== null && selectedCampId === null && !location.pathname.includes("/camp/") && !location.pathname.endsWith("/students") && !location.pathname.endsWith("/attendance") && !location.pathname.endsWith("/engagement") && !location.pathname.endsWith("/taptime") && !location.pathname.endsWith("/validation")) {
      const name = sessionStorage.getItem("activeCampusName") || "campus";
      const slug = slugify(name);
      const savedTab = sessionStorage.getItem("activeCampTab");
      const targetTab = savedTab === "finished" ? "completed" : "active";
      navigate(`/${slug}/${selectedCampusId}/campus/${targetTab}`, { replace: true });
    }
  }, [tab, location.pathname, selectedCampusId, selectedCampId, navigate, activeCampTab]);

  useEffect(() => {
    if (selectedCampusId !== globalLastCampusId || campsRefreshTrigger !== globalLastRefreshTrigger) {
      globalInFlightRequests.clear();
      /* eslint-disable react-hooks/set-state-in-effect */
      setGroupedClasses([]);
      setLoadingGrouped(true);
      /* eslint-enable react-hooks/set-state-in-effect */
      globalLastCampusId = selectedCampusId;
      globalLastRefreshTrigger = campsRefreshTrigger;
      fetchedCampusDetailsRef.current = null;
    }
  }, [selectedCampusId, campsRefreshTrigger]);

  useEffect(() => {
    if (selectedCampusId !== null && tab) {
      const isFinishedTab = location.pathname.endsWith("/completed");
      const statusParam = isFinishedTab ? "completed" : "active";

      Promise.resolve().then(() => {
        setLoadingGrouped(true);
      });
      const isTeacher = currentUser?.role === "teacher";
      const params = { status: statusParam };
      if (selectedCampusId && selectedCampusId !== "unassigned") {
        params.campus_id = selectedCampusId;
      }
      if (isTeacher && currentUser?.id) {
        params.teacher_id = currentUser.id;
      }
      if (fromDate) {
        params.from_date = fromDate;
      }
      if (toDate) {
        params.to_date = toDate;
      }

      campService.getGroupedCamps(params)
        .then((data) => {
          const sorted = data || [];
          const firstCamp = sorted.flatMap(g => g.camps || []).find(c => c.campus_name || c.campusName);
          if (firstCamp) {
            const name = firstCamp.campus_name || firstCamp.campusName;
            sessionStorage.setItem('activeCampusName', name);
          }
          setGroupedClasses(sorted);
          setLoadingGrouped(false);
          return sorted;
        })
        .catch((err) => {
          console.error("Failed to fetch grouped camps:", err);
          setLoadingGrouped(false);
        });
    }
  }, [selectedCampusId, currentUser?.role, currentUser?.id, location.pathname, tab, campsRefreshTrigger, fromDate, toDate]);

  useEffect(() => {
    if (!selectedCampusId) {
      fetchCampuses();
    }
  }, [fetchCampuses, selectedCampusId]);



  // Fetch active campus details when a specific campus folder is active
  useEffect(() => {
    if (selectedCampusId && tab && !sessionStorage.getItem('activeCampusName') && !useCampusStore.getState().currentCampus) {
      useDataStore.getState().fetchCampusDetails(selectedCampusId);
    }
  }, [selectedCampusId, tab]);



  // Lazy-load collections on demand when their respective modals open
  useEffect(() => {
    if (showClassModal) {
      fetchTeachers();
      if (!useCampusStore.getState().campuses.length) {
        fetchCampuses();
      }
    }
  }, [showClassModal, fetchTeachers, fetchCampuses]);

  useEffect(() => {
    if (showStudentModal) {
      fetchStudents();
    }
  }, [showStudentModal, fetchStudents]);

  useEffect(() => {
    if (showAdminsModal) {
      if (fetchUsers) fetchUsers('admin');
      fetchCampuses();
    }
  }, [showAdminsModal, fetchUsers, fetchCampuses]);


  useEffect(() => {
    // Skip redirect if this is a belt class context — belt pages have their own routes
    const storedBeltId = sessionStorage.getItem("activeBeltId");
    const isBeltClassContext = !!storedBeltId || location.pathname.includes('/belts/');
    if (
      !isBeltClassContext &&
      selectedCampusId !== null &&
      selectedCampId !== null &&
      classSubView === null &&
      !location.pathname.includes("/access-logs") &&
      !location.pathname.includes("/bounced-emails") &&
      !location.pathname.includes("/login-logs") &&
      !location.pathname.includes("/teacher/attendance") &&
      !location.pathname.includes("/consolidation") &&
      !location.pathname.endsWith("/reports") &&
      !location.pathname.endsWith("/students")
    ) {
      const name = sessionStorage.getItem("activeCampusName") || "campus";
      const slug = slugify(name);
      navigate(`/${slug}/${selectedCampusId}/camp/${selectedCampId}/reports`, { replace: true });
    }
  }, [selectedCampusId, selectedCampId, classSubView, navigate, location.pathname]);

  // Fetch reports from API when reports sub-view is opened for a camp
  useEffect(() => {
    if (classSubView === "reports" && selectedCampId) {
      globalActiveCampId = selectedCampId;

      /* eslint-disable react-hooks/set-state-in-effect */
      setClassReportsLoading(true);
      setWeeklyReportLoading(true);
      /* eslint-enable react-hooks/set-state-in-effect */
      campService
        .getCampReports(selectedCampId, true)
        .then((data) => {
          if (globalActiveCampId !== selectedCampId) return;
          const reportsList = Array.isArray(data) ? data : (data?.reports || data?.data || []);
          const filteredReports = reportsList.filter(r => !r.is_deleted && !r.isDeleted && !r.is_delete && !r.isDelete && r.status !== 'deleted' && r.status !== 'Deleted');
          const mapped = filteredReports.map((report) => ({
            ...report,
            id: String(
              report.report_id ||
                report.id ||
                report.activity_id ||
                report.activityId ||
                "",
            ),
            campId: report.camp_id || report.campId || selectedCampId,
            title: report.subject || report.topic_name || report.title || report.topic || "",
            description: report.what_we_learned || report.summary || report.description || report.report_summary || report.content || "",
            date: report.report_date || report.date || report.created_at || "",
            published: report.published !== false && report.status !== 'draft' && report.status !== 'Draft',
            is_sent: Boolean(report.is_sent),
            createdByName: report.created_by_name || report.createdByName || "",
            images: report.gallery_photos || report.images || [],
            has_pending_alerts: Boolean(report.has_pending_alerts),
            pending_alerts_count: report.pending_alerts_count || 0,
            pending_alert_notes: report.pending_alert_notes || [],
          }));
          setClassReports(mapped);

          const initialStatuses = {};
          mapped.forEach((r) => {
            if (r.id) {
              initialStatuses[r.id] = {
                is_sent: Boolean(r.is_sent ?? r.email_sent ?? false),
                sent_date: r.sent_at || r.email_sent_date || null,
                loading: false,
                error: false,
              };
            }
          });
          setEmailStatuses((prev) => {
            const merged = { ...prev };
            Object.keys(initialStatuses).forEach((id) => {
              merged[id] = {
                ...initialStatuses[id],
                sending: initialStatuses[id].is_sent ? false : prev[id]?.sending,
              };
            });
            return merged;
          });
        })
        .catch((err) => {
          console.error("Failed to fetch class reports:", err);
          setClassReports([]);
        })
        .finally(() => {
          if (globalActiveCampId === selectedCampId) {
            setClassReportsLoading(false);
          }
        });

      weeklyCampReportViewService
        .fetchWeeklyReport(selectedCampId)
        .then((data) => {
          if (globalActiveCampId !== selectedCampId) return;
          const wReport = data || null;
          setWeeklyReport(wReport);

          if (wReport && wReport.weekly_report_id) {
            return api
              .get(`/weekly-reports/${wReport.weekly_report_id}/send-status`, { skipGlobalErrorLogging: true })
              .then((statusRes) => {
                if (globalActiveCampId !== selectedCampId) return;
                setWeeklyReportStatus(statusRes.data || null);
              })
              .catch((err) => {
                if (err.response?.status !== 404) {
                  console.error("Failed to fetch weekly report send-status:", err);
                }
                setWeeklyReportStatus(null);
              });
          } else {
            setWeeklyReportStatus(null);
          }
        })
        .catch((err) => {
          if (err.response?.status !== 404) {
            console.error("Failed to fetch weekly report:", err);
          }
          setWeeklyReport(null);
          setWeeklyReportStatus(null);
        })
        .finally(() => {
          if (globalActiveCampId === selectedCampId) {
            setWeeklyReportLoading(false);
          }
        });
    }
  }, [classSubView, selectedCampId, reportsRefreshTrigger]);


  // Fetch parent credentials for teacher role
  useEffect(() => {
    if (selectedCampId && currentUser?.role === "teacher") {
      if (lastParentsFetchCampIdRef.current === selectedCampId) {
        return;
      }
      lastParentsFetchCampIdRef.current = selectedCampId;

      api
        .get(`/teacher/camps/${selectedCampId}/parent-credentials`)
        .then((res) => {
          const mappedParents = (res.data || []).map((c) => ({
            id: String(c.parent_id || c.id || c.parentId || ""),
            name: c.parent_name || c.name || "",
            email: c.parent_email || c.email || "",
          }));
          setDashboardParents(mappedParents);
        })
        .catch((err) => {
          console.error("Teacher parent-credentials fetch failed:", err);
          setDashboardParents([]);
        });

    } else {
      setTimeout(() => {
        setDashboardParents([]);
      }, 0);
    }
  }, [selectedCampId, currentUser?.role]);

  const fetchCampWorkspaceStudents = useCallback(() => {
    if (!selectedCampId) return;
    const campusIdToUse = assignCampusFilter && assignCampusFilter !== "all" && assignCampusFilter !== "unassigned"
      ? assignCampusFilter
      : selectedCampusId;
    const isTeacher = currentUser?.role === "teacher";
    const fetchUrl = isTeacher
      ? `/teacher/camps/${selectedCampId}/students`
      : `/camps/${selectedCampId}/students-workspace?campus_id=${campusIdToUse}`;

    api.get(fetchUrl).then((res) => {
      const rawEnrolled = isTeacher ? (res.data || []) : (res.data.enrolled_students || []);
      const enrolledMapped = rawEnrolled.map((s) => ({
        ...s,
        id: String(s.student_id || s.id),
        name: s.name || `${s.first_name || ''} ${s.last_name || ''}`.trim(),
        age: s.age !== undefined && s.age !== null ? s.age : undefined,
        parentId: String(s.parent_id || s.parentId || ""),
        parentEmail: s.parent_email || s.parentEmail || "",
        campusId: s.campus_id ? String(s.campus_id) : "",
        enrollmentDate: s.enrollment_date || s.enrolled_at || "",
        scheduled_days: s.scheduled_days || s.scheduledDays || null,
      }));
      setSvEnrolled(enrolledMapped);
      setCurrentClassStudents(enrolledMapped);

      const rawAssignable = isTeacher ? [] : (res.data.assignable_students || []);
      const assignableMapped = rawAssignable.map((s) => ({
        id: String(s.student_id || s.id),
        name: s.name || `${s.first_name || ''} ${s.last_name || ''}`.trim(),
        age: s.age !== undefined && s.age !== null ? s.age : undefined,
        parentId: String(s.parent_id || s.parentId || ""),
        parentEmail: s.parent_email || s.parentEmail || "",
        campusId: s.campus_id ? String(s.campus_id) : "",
      }));
      setSvAssignableStudents(assignableMapped);
    }).catch((err) => console.error("Error reloading camp workspace students:", err));
  }, [selectedCampId, assignCampusFilter, selectedCampusId, currentUser?.role]);

  // Fetch camp students and assignable students for the workspace
  useEffect(() => {
    if (selectedCampId) {
      const isStudentsView = classSubView === "students" || location.pathname.endsWith("/students");
      const isDashboardView = location.pathname.includes("/dashboard");
      
      if (isStudentsView || isDashboardView) {
        const isTeacher = currentUser?.role === "teacher";
        const campusIdToUse = assignCampusFilter && assignCampusFilter !== "all" && assignCampusFilter !== "unassigned"
          ? assignCampusFilter
          : selectedCampusId;

        globalActiveStudentsCampId = selectedCampId;

        if (isStudentsView) {
          /* eslint-disable react-hooks/set-state-in-effect */
          setSvLoading(true);
          setSvAssignableLoading(true);
          /* eslint-enable react-hooks/set-state-in-effect */
        }
        
        const fetchUrl = isTeacher
          ? `/teacher/camps/${selectedCampId}/students`
          : `/camps/${selectedCampId}/students-workspace?campus_id=${campusIdToUse}`;

        api
          .get(fetchUrl)
          .then((res) => {
            if (globalActiveStudentsCampId !== selectedCampId) return;
            const rawEnrolled = isTeacher ? (res.data || []) : (res.data.enrolled_students || []);
            const enrolledMapped = rawEnrolled.map((s) => ({
              ...s,
              id: String(s.student_id || s.id),
              name: s.name || `${s.first_name || ''} ${s.last_name || ''}`.trim(),
              age: s.age !== undefined && s.age !== null ? s.age : undefined,
              parentId: String(s.parent_id || s.parentId || ""),
              parentEmail: s.parent_email || s.parentEmail || "",
              campusId: s.campus_id ? String(s.campus_id) : "",
              enrollmentDate: s.enrollment_date || s.enrolled_at || "",
              scheduled_days: s.scheduled_days || s.scheduledDays || null,
            }));
            setSvEnrolled(enrolledMapped);
            setCurrentClassStudents(enrolledMapped);

            const rawAssignable = isTeacher ? [] : (res.data.assignable_students || []);
            const assignableMapped = rawAssignable.map((s) => ({
              id: String(s.student_id || s.id),
              name: s.name || `${s.first_name || ''} ${s.last_name || ''}`.trim(),
              age: s.age !== undefined && s.age !== null ? s.age : undefined,
              parentId: String(s.parent_id || s.parentId || ""),
              parentEmail: s.parent_email || s.parentEmail || "",
              campusId: s.campus_id ? String(s.campus_id) : "",
            }));
            setSvAssignableStudents(assignableMapped);
            
            if (isStudentsView) {
              setSvSearch("");
              setSvAssignSearch("");
              setSvAssignSelected([]);
            }
          })
          .catch((err) => {
            if (globalActiveStudentsCampId !== selectedCampId) return;
            console.error("Failed to fetch camp students:", err);
            setSvEnrolled([]);
            setCurrentClassStudents([]);
            setSvAssignableStudents([]);
          })
          .finally(() => {
            if (globalActiveStudentsCampId === selectedCampId && isStudentsView) {
              setSvLoading(false);
              setSvAssignableLoading(false);
            }
          });
      }
    } else {
      setTimeout(() => {
        setSvEnrolled([]);
        setCurrentClassStudents([]);
        setSvAssignableStudents([]);
      }, 0);
    }
  }, [selectedCampId, classSubView, location.pathname, svRefreshTrigger, assignCampusFilter, selectedCampusId, currentUser?.role, currentUser?.id]);

  useEffect(() => {
    if (showShareModal && sharingActivity?.campId && sharingActivity?.date) {
      const isTeacher = currentUser?.role === "teacher";
      const fetchStudents = api.get(`/camps/${sharingActivity.campId}/students`)
        .catch(() => api.get(`/teacher/camps/${sharingActivity.campId}/students`))
        .catch(() => ({ data: [] }));

      const fetchAttendance = isTeacher
        ? api.get(`/teacher/camps/${sharingActivity.campId}/attendance?attendance_date=${sharingActivity.date}`).catch(() => ({ data: [] }))
        : api.get(`/attendance/camp/${sharingActivity.campId}?attendance_date=${sharingActivity.date}`).catch(() => ({ data: [] }));

      const fetchCredentials = api.get(`/teacher/camps/${sharingActivity.campId}/parent-credentials`).catch(() => ({ data: [] }));
      const fetchParentsList = api.get('/parents').catch(() => ({ data: [] }));

      Promise.all([fetchStudents, fetchAttendance, fetchCredentials, fetchParentsList])
        .then(([studentsRes, attendanceRes, credentialsRes, parentsRes]) => {
          const rawStudents = studentsRes.data || [];
          const rawAttendance = attendanceRes.data || [];
          const rawCredentials = credentialsRes.data || [];
          const rawParents = parentsRes.data || [];

          const parentsMap = {};
          rawParents.forEach(p => {
            parentsMap[String(p.parent_id || p.id)] = p;
          });

          // Build mappedParents
          const mappedParents = [];
          const addedParentIds = new Set();

          rawCredentials.forEach(c => {
            const pId = String(c.parent_id || '');
            if (pId && !addedParentIds.has(pId)) {
              addedParentIds.add(pId);
              mappedParents.push({
                id: pId,
                name: c.parent_name || parentsMap[pId]?.parent_name || 'Parent',
                email: c.parent_email || parentsMap[pId]?.parent_email || ''
              });
            }
          });

          rawParents.forEach(p => {
            const pId = String(p.parent_id || p.id || '');
            if (pId && !addedParentIds.has(pId)) {
              addedParentIds.add(pId);
              mappedParents.push({
                id: pId,
                name: p.parent_name || p.name || 'Parent',
                email: p.parent_email || p.email || p.parent_email_2 || p.parent_work_email || ''
              });
            }
          });

          setModalParents(mappedParents);

          const attendanceMap = {};
          rawAttendance.forEach(r => {
            const recDate = r.attendance_date ? String(r.attendance_date).split('T')[0] : '';
            const targetDate = sharingActivity.date ? String(sharingActivity.date).split('T')[0] : '';
            if (recDate === targetDate || !r.attendance_date) {
              attendanceMap[String(r.student_id)] = {
                isPresent: r.is_present === null || r.is_present === undefined ? undefined : (r.is_present === true),
                attendanceId: r.attendance_id,
                checkinTime: r.checkin_time,
              };
            }
          });

          const mappedAll = rawStudents.map((s) => {
            const sId = String(s.student_id || s.id);
            const att = attendanceMap[sId] || {
              isPresent: undefined,
              attendanceId: undefined,
              checkinTime: new Date().toISOString(),
            };
            const pId = String(s.parent_id || s.parentId || '');
            const matchedParent = parentsMap[pId] || mappedParents.find(p => String(p.id) === pId);
            const pEmail = s.parent_email || s.parentEmail || matchedParent?.email || matchedParent?.parent_email || matchedParent?.parentEmail || '';
            const pName = s.parent_name || s.parentName || matchedParent?.name || matchedParent?.parent_name || matchedParent?.parentName || '';

            return {
              id: sId,
              name: `${s.first_name || ""} ${s.last_name || ""}`.trim() || s.name || "Student",
              photo: s.photo || `https://api.dicebear.com/7.x/avataaars/svg?seed=${s.first_name || "student"}`,
              parentId: pId,
              parentEmail: pEmail,
              parent_email: pEmail,
              parentName: pName,
              parent_name: pName,
              enrollmentDate: s.created_at?.split("T")[0] || new Date().toISOString().split("T")[0],
              isPresent: att.isPresent,
              attendanceId: att.attendanceId,
              checkinTime: att.checkinTime,
            };
          });

          setAllClassStudents(mappedAll);
        })
        .catch((err) => {
          console.error("Failed to fetch modal students and parents:", err);
        })
        .finally(() => {
          setModalStudentsLoading(false);
        });
    } else {
      setTimeout(() => {
        setAllClassStudents([]);
        setModalStudentsLoading(false);
      }, 0);
    }
  }, [
    showShareModal,
    sharingActivity?.campId,
    sharingActivity?.date,
    students,
    currentUser?.role,
  ]);


  const handleShareClick = (activity) => {
    if (!activity || isReportSending(activity)) return;
    setModalStudentsLoading(true);
    setSharingActivity(activity);
    setShowShareModal(true);
  };

  const filteredActivities = activities.filter((activity) => {
    const matchesSearch = activity.title
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    const matchesClass =
      selectedCamp === "all" || activity.campId === selectedCamp;
    return matchesSearch && matchesClass;
  });



  const [resolvingAlertId, setResolvingAlertId] = useState(null);

  const handleDismissAlert = async (activity) => {
    const activeCampId = activity.campId || selectedCampId;
    const alertDate = activity.date;
    if (!activeCampId || !alertDate) return;

    setResolvingAlertId(activity.id);
    try {
      const isTeacher = currentUser?.role === 'teacher';
      if (isTeacher) {
        await api.post(`/teacher/camps/${activeCampId}/alerts/dismiss?date=${alertDate}`);
      } else {
        await api.post(`/admin/transfer-alerts/dismiss-by-camp-date?camp_id=${activeCampId}&alert_date=${alertDate}`);
      }
      
      campService.campReportsCache.clear();
      campService.campReportsPromises.clear();

      setClassReports((prev) =>
        prev.map((r) =>
          r.id === activity.id || (r.campId === activeCampId && r.date === alertDate)
            ? { ...r, has_pending_alerts: false, pending_alerts_count: 0, pending_alert_notes: [] }
            : r
        )
      );
      if (triggerNotification) {
        triggerNotification("Alert marked as resolved / done!", "success");
      }
    } catch (err) {
      console.error("Failed to dismiss alert:", err);
      if (triggerNotification) {
        triggerNotification(err.response?.data?.detail || "Failed to resolve alert", "error");
      }
    } finally {
      setResolvingAlertId(null);
    }
  };

  // eslint-disable-next-line no-unused-vars
  const handlePublish = (id) => {
    if (typeof publishActivity === 'function') {
      publishActivity(id);
    }
    setClassReports((prev) =>
      prev.map((r) => (r.id === id ? { ...r, published: true } : r))
    );
  };

  if (currentUser?.role === "teacher" && allowedCampuses.length > 0) {
    if (selectedCampusId === null) {
      if (allowedCampuses.length === 1) {
        const firstCampus = allowedCampuses[0];
        const targetId = firstCampus.campus_id || firstCampus.id;
        if (targetId) {
          return <Navigate to={`/campus/${targetId}/active`} replace />;
        }
      }
    } else {
      const hasAccess = allowedCampuses.some(
        (c) => String(c.campus_id || c.id) === String(selectedCampusId)
      );
      if (!hasAccess) {
        const fallbackCampus = allowedCampuses[0];
        const targetId = fallbackCampus.campus_id || fallbackCampus.id;
        if (targetId) {
          return <Navigate to={`/campus/${targetId}/active`} replace />;
        }
      }
    }
  } else if (["group_admin", "director", "sub_director", "admin"].includes((currentUser?.role || "").toLowerCase()) && allowedCampuses.length > 0) {
    const userAssignedCampusIds = [...new Set([
      ...(currentUser?.campusIds || []),
      ...(currentUser?.campus_ids || []),
      ...(currentUser?.campusId ? [currentUser.campusId] : []),
      ...(currentUser?.campus_id ? [currentUser.campus_id] : []),
    ].map(String).filter(Boolean))];
    const userHasMultipleCampuses = userAssignedCampusIds.includes("all") || userAssignedCampusIds.length > 1;

    if (selectedCampusId === null) {
      if (!isFetchingCampuses && allowedCampuses.length === 1 && !userHasMultipleCampuses) {
        const singleCampus = allowedCampuses[0];
        const targetId = singleCampus.campus_id || singleCampus.id;
        if (targetId) {
          const name = singleCampus.campus_name || singleCampus.name || "";
          if (name) sessionStorage.setItem("activeCampusName", name);
          sessionStorage.setItem("activeCampusId", String(targetId));
          return <Navigate to={`/campus/${targetId}/active`} replace />;
        }
      }
    } else {
      const hasAccess = allowedCampuses.some(
        (c) => String(c.campus_id || c.id) === String(selectedCampusId)
      );
      if (!hasAccess) {
        const fallbackCampus = allowedCampuses[0];
        const targetId = fallbackCampus.campus_id || fallbackCampus.id;
        if (targetId) {
          const name = fallbackCampus.campus_name || fallbackCampus.name || "";
          if (name) sessionStorage.setItem("activeCampusName", name);
          sessionStorage.setItem("activeCampusId", String(targetId));
          return <Navigate to={`/campus/${targetId}/active`} replace />;
        }
      }
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-2 relative flex flex-col flex-1 p-1"
    >


      {/* Toast Notification */}
      <AnimatePresence>
        {notification.show && (
          <motion.div
            initial={{ opacity: 0, y: -50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-[9999] bg-[#102A43] text-white px-6 py-4 rounded-2xl shadow-xl flex items-center gap-3 border border-white/10 max-w-md"
          >
            {notification.type === "success" ? (
              <CheckCircle className="w-6 h-6 text-emerald-500 shrink-0" />
            ) : (
              <XCircle className="w-6 h-6 text-red-500 shrink-0" />
            )}
            <p className="text-sm font-semibold">{notification.message}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {(selectedCampId !== null || classSubView === "engagement" || classSubView === "taptime" || currentUser?.role === "special_admin" || currentUser?.role === "group_admin" || currentUser?.role === "director" || currentUser?.role === "sub_director" || currentUser?.role === "admin" || currentUser?.role === "teacher") ? (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-100/60 w-full mb-1 shrink-0">
          <div>
            {selectedCampusId !== null && (
              <CampusBadge
                name={(() => {
                  const urlCampusName = campusName && campusName !== "campus"
                    ? campusName.split("-").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")
                    : "";
                  const resolvedCampusName = campusMap[String(selectedCampusId)]?.campus_name ||
                    campusMap[String(selectedCampusId)]?.name ||
                    urlCampusName ||
                    sessionStorage.getItem("activeCampusName") ||
                    campusDetails?.campus_name ||
                    campusDetails?.name ||
                    (groupedClasses || []).flatMap(g => g.camps || []).find(c => String(c.campus_id || c.campusId) === String(selectedCampusId))?.campus_name ||
                    (groupedClasses || []).flatMap(g => g.camps || []).find(c => String(c.id) === String(selectedCampId))?.campus_name;

                  if (!resolvedCampusName && selectedCampId && !activeCamp) {
                    return undefined;
                  }
                  const finalCampus = resolvedCampusName || "Campus";
                  if (selectedCampId !== null) {
                    const campName = activeCamp?.name || activeCamp?.camp_name || "Camp";
                    const dateRange = formatDateRange(activeCamp?.startDate || activeCamp?.start_date, activeCamp?.endDate || activeCamp?.end_date);
                    const dateSuffix = dateRange ? ` (${dateRange})` : "";
                    return `${finalCampus} / ${campName}${dateSuffix}`;
                  }
                  return finalCampus;
                })()}
              />
            )}
            <div className="flex items-center gap-3">
              <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">
                {(() => {
                  if (classSubView === "engagement") return "Engagement Summary";
                  if (classSubView === "taptime") return "TapTime Time Logs";
                  if (selectedCampId !== null) {
                    if (classSubView === "reports") return "Reports";
                    if (classSubView === "students") return "Students";
                    if (classSubView === "attendance") return "Attendance";
                    if (classSubView === "feedback") return "Feedbacks";
                    if (classSubView === "validation") return "CSV Validation";
                    return activeCamp?.name || activeCamp?.camp_name || "Camp";
                  }
                  if (selectedCampusId === null) return "Campuses";
                  return (selectedCampusClassesCount === 1 ? "Camp" : "Camps");
                })()}
              </h2>
            </div>
            <p className="text-gray-400 text-xs mt-0.5 font-medium">
              {classSubView === "reports" ? "View daily activity reports and weekly summary for this camp" : ""}
            </p>
            

          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0 w-full md:w-auto">
            {classSubView === "engagement" ? (
              <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3.5 h-11 hover:border-slate-350 transition-all shadow-3xs text-left">
                <Calendar className="w-4 h-4 text-[#1865F2] shrink-0" />
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest whitespace-nowrap">
                  DATE RANGE:
                </span>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFromDate(val);
                    if (val && !toDate) {
                      const today = new Date().toISOString().split('T')[0];
                      setToDate(today);
                    }
                  }}
                  className="text-xs font-bold text-slate-700 bg-transparent border-none outline-none focus:border-none focus:outline-none focus:ring-0 shadow-none appearance-none cursor-pointer p-0 w-[110px]"
                />
                <span className="text-xs font-bold text-slate-400 mx-1">—</span>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="text-xs font-bold text-slate-700 bg-transparent border-none outline-none focus:border-none focus:outline-none focus:ring-0 shadow-none appearance-none cursor-pointer p-0 w-[110px]"
                />
              </div>
            ) : classSubView === "taptime" ? (
              <div className="flex items-center gap-2 flex-wrap">
                {/* Date Range Inputs */}
                <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3.5 h-11 hover:border-slate-350 transition-all shadow-3xs text-left">
                  <Calendar className="w-4 h-4 text-[#1865F2] shrink-0" />
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest whitespace-nowrap">
                    DATE RANGE:
                  </span>
                  <input
                    type="date"
                    value={tapTimeStartDate}
                    onChange={(e) => setTapTimeStartDate(e.target.value)}
                    className="text-xs font-bold text-slate-700 bg-transparent border-none outline-none focus:border-none focus:outline-none focus:ring-0 shadow-none appearance-none cursor-pointer p-0 w-[110px]"
                  />
                  <span className="text-xs font-bold text-slate-400 mx-1">—</span>
                  <input
                    type="date"
                    value={tapTimeEndDate}
                    onChange={(e) => setTapTimeEndDate(e.target.value)}
                    className="text-xs font-bold text-slate-700 bg-transparent border-none outline-none focus:border-none focus:outline-none focus:ring-0 shadow-none appearance-none cursor-pointer p-0 w-[110px]"
                  />
                </div>
              </div>
            ) : selectedCampId !== null ? (
              classSubView === "reports" && (
                <div className="flex items-center gap-2.5 flex-wrap">
                  <Button
                    variant="accent"
                    size="sm"
                    icon={Plus}
                    disabled={!selectedCampId || (activeCamp?.startDate && getLocalDateString() < activeCamp.startDate)}
                    onClick={() => {
                      const today = getLocalDateString();
                      const defaultDate = (activeCamp?.startDate && today < activeCamp.startDate)
                        ? activeCamp.startDate
                        : (activeCamp?.endDate && today > activeCamp.endDate)
                          ? activeCamp.endDate
                          : today;

                      navigate(`/teacher/camp-report/${encodeURIComponent(activeCamp?.name || activeCamp?.camp_name || "report")}/${defaultDate}/Dailyreport-create?campId=${selectedCampId || activeCamp?.id || ""}&campusId=${selectedCampusId}&editMode=true`);
                    }}
                    className="!rounded-xl h-11 px-4 text-xs font-bold shadow-sm shadow-[#1865F2]/20 hover:scale-[1.02]"
                    title={activeCamp?.startDate && getLocalDateString() < activeCamp.startDate ? "Cannot create reports before the camp starts" : ""}
                  >
                    New Report
                  </Button>
                  <Button
                    variant="accent"
                    size="sm"
                    icon={weeklyReport ? Edit : Plus}
                    disabled={!selectedCampId || (activeCamp?.startDate && getLocalDateString() < activeCamp.startDate)}
                    onClick={() => {
                      navigate(`/teacher/weekly-report/edit/${selectedCampId || activeCamp?.id || ""}/weeklyreport-create?campusId=${selectedCampusId}`);
                    }}
                    className="!rounded-xl h-11 px-4 text-xs font-bold shadow-sm shadow-[#1865F2]/20 hover:scale-[1.02]"
                    title={activeCamp?.startDate && getLocalDateString() < activeCamp.startDate ? "Cannot create reports before the camp starts" : ""}
                  >
                    {weeklyReport ? "Update Weekly Report" : "New Weekly Report"}
                  </Button>
                </div>
              )
            ) : (
              <>
                {classSubView !== "engagement" && classSubView !== "taptime" && (
                  <div className="relative w-full sm:w-[280px]">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1865F2]/60" />
                    <input
                      type="text"
                      placeholder={classSubView === "taptime" ? "Search by name, PIN, or type..." : selectedCampusId === null ? "Search campuses..." : (selectedCampusClassesCount === 1 ? "Search camp..." : "Search camps...")}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-3 py-1.5 h-11 bg-[#1865F2]/5 hover:bg-[#1865F2]/8 border border-[#1865F2]/15 focus:bg-white focus:border-[#1865F2]/40 focus:ring-2 focus:ring-[#1865F2]/5 focus:outline-none transition-all text-xs text-slate-700 rounded-xl placeholder-gray-400 font-medium"
                    />
                  </div>

                )}
                {selectedCampusId === null ? (
                  (currentUser?.role === "super_admin" || currentUser?.role === "special_admin") && (
                    <Button
                      variant="accent"
                      icon={Plus}
                      onClick={() => handleOpenCampusModal()}
                      className="h-11 px-4 text-xs font-bold rounded-xl shadow-xs shrink-0"
                    >
                      New Campus
                    </Button>
                  )
                ) : (
                  classSubView !== "engagement" && classSubView !== "taptime" && currentUser?.role !== "teacher" && (
                    <Button
                      variant="accent"
                      icon={Plus}
                      onClick={handleOpenClassModal}
                      className="h-11 px-4 text-xs font-bold rounded-xl shadow-xs shrink-0"
                    >
                      New Camp
                    </Button>
                  )
                )}
              </>
            )}

          </div>
        </div>
      ) : (
        /* Premium Header */
        (
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-100 mb-1">
          <div className="flex items-center gap-4">
            <div>
              {selectedCampusId !== null && <CampusBadge />}
              <div className="flex items-center gap-2">
                 <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">
                  {classSubView === "students"
                    ? "Students"
                    : classSubView === "reports"
                      ? "Reports"
                      : classSubView === "feedback"
                        ? "Parent Feedbacks"
                        : classSubView === "engagement"
                          ? "Engagement Summary"
                          : classSubView === "taptime"
                            ? "TapTime Staff Time Logs"
                          : classSubView === "validation"
                            ? "CSV Validation"
                            : "Campuses & Reports"}
                </h2>
              </div>
              <p className="text-xs font-medium text-slate-400 mt-1">
                {classSubView === "students"
                  ? "View students enrolled in this camp"
                  : classSubView === "feedback"
                    ? "Review comments and ratings submitted by parents for this camp"
                    : classSubView === "engagement"
                      ? "Track parent email delivery, open rates, and feedback metrics"
                      : classSubView === "validation"
                        ? "Validate roster and registration CSV files against student enrollment data"
                        : ""}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            {classSubView === "engagement" ? (
              <div className="flex items-center gap-2 bg-gradient-to-r from-blue-50/60 to-[#1865F2]/5 border border-[#1865F2]/20 rounded-2xl px-4 py-2 hover:border-[#1865F2]/40 transition-all shadow-xs text-left">
                <div className="w-7 h-7 rounded-xl bg-[#1865F2]/10 flex items-center justify-center text-[#1865F2] shrink-0">
                  <Calendar className="w-3.5 h-3.5" />
                </div>
                <span className="text-[10px] font-black text-[#1865F2] uppercase tracking-wider whitespace-nowrap hidden md:inline-block">
                  Date Range
                </span>
                <div className="flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-xl border border-[#1865F2]/15 shadow-2xs">
                  <input
                    type="date"
                    value={fromDate}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFromDate(val);
                      if (val && !toDate) {
                        const today = new Date().toISOString().split('T')[0];
                        setToDate(today);
                      }
                    }}
                    className="text-xs font-extrabold text-slate-800 bg-transparent border-none outline-none focus:ring-0 appearance-none cursor-pointer p-0 w-[105px]"
                  />
                  <span className="text-xs font-bold text-slate-350">—</span>
                  <input
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="text-xs font-extrabold text-slate-800 bg-transparent border-none outline-none focus:ring-0 appearance-none cursor-pointer p-0 w-[105px]"
                  />
                </div>
              </div>
            ) : selectedCampId !== null ? (
              classSubView === "reports" && (
                <div className="flex items-center gap-2.5 flex-wrap">
                  <Button
                    variant="accent"
                    size="sm"
                    icon={Plus}
                    disabled={!selectedCampId || (activeCamp?.startDate && getLocalDateString() < activeCamp.startDate)}
                    onClick={() => {
                      const today = getLocalDateString();
                      const defaultDate = (activeCamp?.startDate && today < activeCamp.startDate)
                        ? activeCamp.startDate
                        : (activeCamp?.endDate && today > activeCamp.endDate)
                          ? activeCamp.endDate
                          : today;

                      navigate(`/teacher/camp-report/${encodeURIComponent(activeCamp?.name || activeCamp?.camp_name || "report")}/${defaultDate}/Dailyreport-create?campId=${selectedCampId || activeCamp?.id || ""}&campusId=${selectedCampusId}&editMode=true`);
                    }}
                    className="!rounded-xl h-11 px-4 text-xs font-bold shadow-sm shadow-[#1865F2]/20 hover:scale-[1.02]"
                    title={activeCamp?.startDate && getLocalDateString() < activeCamp.startDate ? "Cannot create reports before the camp starts" : ""}
                  >
                    New Report
                  </Button>
                  <Button
                    variant="accent"
                    size="sm"
                    icon={weeklyReport ? Edit : Plus}
                    disabled={!selectedCampId || (activeCamp?.startDate && getLocalDateString() < activeCamp.startDate)}
                    onClick={() => {
                      navigate(`/teacher/weekly-report/edit/${selectedCampId || activeCamp?.id || ""}/weeklyreport-create?campusId=${selectedCampusId}`);
                    }}
                    className="!rounded-xl h-11 px-4 text-xs font-bold shadow-sm shadow-[#1865F2]/20 hover:scale-[1.02]"
                    title={activeCamp?.startDate && getLocalDateString() < activeCamp.startDate ? "Cannot create reports before the camp starts" : ""}
                  >
                    {weeklyReport ? "Update Weekly Report" : "New Weekly Report"}
                  </Button>
                </div>
              )
            ) : (
              <>
                {/* Search Input */}
                {classSubView !== "students" && classSubView !== "feedback" && classSubView !== "engagement" && (
                  <div className="relative w-full sm:w-[280px]">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1865F2]/60" />
                    <input
                      type="text"
                      placeholder={selectedCampusId === null ? "Search campuses..." : "Search reports..."}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-3 py-1.5 h-11 bg-[#1865F2]/5 hover:bg-[#1865F2]/8 border border-[#1865F2]/15 focus:bg-white focus:border-[#1865F2]/40 focus:ring-2 focus:ring-[#1865F2]/5 focus:outline-none transition-all text-xs text-slate-700 rounded-xl placeholder-gray-400"
                    />
                  </div>
                )}

                {selectedCampusId === null ? (
                  (currentUser?.role === "super_admin" || currentUser?.role === "special_admin") && (
                    <Button
                      variant="accent"
                      icon={Plus}
                      onClick={() => handleOpenCampusModal()}
                      className="shadow-sm shadow-[#1865F2]/20 hover:scale-[1.02]"
                    >
                      New Campus
                    </Button>
                  )
                ) : selectedCampId === null ? (
                  currentUser?.role !== "teacher" && (
                    <Button
                      variant="accent"
                      icon={Plus}
                      onClick={handleOpenClassModal}
                      className="shadow-sm shadow-[#1865F2]/20 hover:scale-[1.02]"
                    >
                      New Camp
                    </Button>
                  )
                ) : null}
              </>
            )}
          </div>
        </div>
      )
    )}

      {/* Activity Cards / Grouped Listings */}
      <div className="space-y-6 !mt-2">
        {(() => {
          // Helper to render a card
          const renderActivityCard = (activity) => {
            const activeId = activity.campId && activity.campId !== "undefined" && activity.campId !== "null" ? activity.campId : "";
            const activityClass = mappedCamps.find(
              (c) => String(c.id) === String(activeId),
            );
            const isSending = isReportSending(activity);
            const isSent = Boolean(
              emailStatuses[activity.id]?.is_sent !== undefined
                ? emailStatuses[activity.id].is_sent
                : activity.is_sent
            );
            return (
              <motion.div
                key={activity.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="relative bg-white rounded-xl border border-[#1865F2]/10 shadow-[0_8px_32px_rgba(24,101,242,0.08)] hover:shadow-[0_12px_40px_rgba(24,101,242,0.15)] hover:border-[#1865F2]/20 transition-all duration-300 overflow-hidden group hover:-translate-y-0.5 flex flex-col justify-between"
              >
                 <div
                  className={`absolute left-0 top-0 bottom-0 w-[3px] ${
                    isSending
                      ? "bg-[#1865F2] animate-pulse"
                      : activity.published === false || activity.status === "draft" || activity.status === "Draft"
                        ? "bg-red-500"
                        : isSent
                          ? "bg-emerald-500"
                          : "bg-amber-500"
                  }`}
                />

                <div className="p-3.5 pl-4 flex-1 flex flex-col">
                  <div>
                    {/* Title & Status */}
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <div className="min-w-0">
                        <h3 className="font-extrabold text-slate-800 text-xs leading-snug line-clamp-1 group-hover:text-[#1865F2] transition-colors">
                          {activity.title}
                        </h3>
                        <p className="text-[10px] text-slate-400 mt-0.5 font-bold">
                          {activityClass?.name} · {formatDateToMdY(activity.date)}{activity.createdByName && ` · By ${activity.createdByName}`}
                        </p>
                      </div>
                      {(() => {
                        if (activity.published === false || activity.status === "draft" || activity.status === "Draft") {
                          return (
                            <span className="shrink-0 text-[8px] font-black px-1.5 py-0.5 rounded-md bg-red-50 text-red-600">
                              Draft
                            </span>
                          );
                        }
                        if (isSending) {
                          return (
                            <span className="shrink-0 text-[8px] font-black px-2 py-0.5 rounded-md bg-blue-50 text-[#1865F2] border border-blue-200/70 flex items-center gap-1.5 animate-pulse">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#1865F2] animate-ping shrink-0" />
                              Sending in background...
                            </span>
                          );
                        }
                        const status = emailStatuses[activity.id];
                        if (status?.loading) {
                          return (
                            <span className="shrink-0 text-[8px] font-black px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-400 animate-pulse">
                              Loading...
                            </span>
                          );
                        }
                        const isSent = Boolean(status?.is_sent !== undefined ? status.is_sent : activity.is_sent);
                        if (isSent) {
                          return (
                            <span
                              className="shrink-0 text-[8px] font-black px-1.5 py-0.5 rounded-md badge badge-success text-green-700 bg-green-100 cursor-help"
                              title={status?.sent_date ? `Sent on ${formatDateToMdY(status.sent_date.split('T')[0])}` : "Sent to Parents"}
                            >
                              Sent to Parents
                            </span>
                          );
                        }
                        return (
                          <span className="shrink-0 text-[8px] font-black px-1.5 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200/60">
                            Not Published
                          </span>
                        );
                      })()}
                    </div>

                    {/* Description */}
                    <p className="text-[11px] text-slate-500 line-clamp-3 leading-relaxed mb-1.5">
                      {activity.description}
                    </p>

                    {/* Meta Tags */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {activity.type && (
                        <span className="inline-block bg-indigo-50/75 text-indigo-600 text-[9px] font-extrabold px-2 py-0.5 rounded-md border border-indigo-100/40">
                          {activityTypeLabels[activity.type] || activity.type}
                        </span>
                      )}
                      {activity.images?.length > 0 && (
                        <span className="inline-flex items-center gap-1 text-[9px] text-slate-450 font-extrabold">
                          <Image className="w-3 h-3 text-slate-400" />
                          {activity.images.length} photo
                          {activity.images.length > 1 ? "s" : ""}
                        </span>
                      )}
                    </div>

                    {/* Teacher Notes */}
                    {activity.teacherNotes && (
                      <div className="px-2 py-1.5 bg-slate-50/80 rounded-xl border border-slate-100 mt-1.5">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-wide">
                          Teacher Notes
                        </p>
                        <p className="text-[10px] text-slate-655 line-clamp-1 mt-0.5">
                          {activity.teacherNotes}
                        </p>
                      </div>
                    )}

                    {/* Unresolved Student Alert Warning */}
                    {activity.has_pending_alerts && (
                      <div className="p-2.5 rounded-xl bg-amber-50/95 border border-amber-200/90 text-amber-950 text-[11px] font-medium mt-2 space-y-2 shadow-2xs">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-1.5 font-bold text-amber-900">
                            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                            <span>Unresolved Student Alert ({activity.pending_alerts_count || 1})</span>
                          </div>
                          {currentUser?.role !== "teacher" && (
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                disabled={resolvingAlertId === activity.id}
                                onClick={() => handleDismissAlert(activity)}
                                className="flex items-center gap-1 text-[10px] font-black text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50 px-2.5 py-1 rounded-md transition-all shadow-xs cursor-pointer active:scale-95"
                              >
                                {resolvingAlertId === activity.id ? (
                                  <span>Resolving...</span>
                                ) : (
                                  <>
                                    <Check className="w-3 h-3 stroke-[3]" />
                                    <span>Resolve</span>
                                  </>
                                )}
                              </button>
                            </div>
                          )}
                        </div>
                        {activity.pending_alert_notes && activity.pending_alert_notes.length > 0 ? (
                          <div className="space-y-1.5 pt-1.5 border-t border-amber-200/60">
                            {activity.pending_alert_notes.map((note, nIdx) => {
                              const cleanNote = typeof note === 'string' ? note.replace(/^\(\d{1,2}\/\d{1,2}\)\s*/, '') : String(note || '');
                              const match = cleanNote.match(/^\[(.*?)\]\s*(.*)$/);
                              const studentTag = match ? match[1] : null;
                              const messageText = match ? match[2] : cleanNote;

                              return (
                                <div
                                  key={nIdx}
                                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-amber-100/70 border border-amber-200/80 text-amber-950 shadow-2xs flex-wrap"
                                >
                                  <span className="w-1.5 h-1.5 rounded-full bg-amber-600 shrink-0" />
                                  {studentTag && (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-white border border-amber-300 text-amber-900 font-black text-[10.5px] shadow-2xs shrink-0">
                                      {studentTag}
                                    </span>
                                  )}
                                  <span className="text-[11px] font-medium leading-normal text-amber-950">
                                    {messageText}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="text-[10.5px] font-semibold text-amber-800">
                            Please review and confirm missing or switched students before publishing this report.
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5 border-t border-slate-50 pt-2 mt-2">
                    <button
                      title="View Report"
                      onClick={() => {
                        const activeId = activity.campId && activity.campId !== "undefined" && activity.campId !== "null" ? activity.campId : "";
                        window.open(
                          `/teacher/camp-report/preview/camp/${activity.date}?campId=${activeId}&preview=true`,
                          "_blank",
                        );
                      }}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[10px] font-bold text-[#1865F2] bg-[#1865F2]/8 hover:bg-[#1865F2] hover:text-white transition-all duration-300 border border-[#1865F2]/10 hover:border-transparent hover:shadow-sm hover:shadow-[#1865F2]/20 active:scale-95 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      View
                    </button>
                    {!isSent && currentUser?.role !== "teacher" && (
                      <button
                        title={
                          isSending
                            ? "Report is currently sending in the background..."
                            : activity.has_pending_alerts
                              ? "Resolve student alerts for this date in Attendance before publishing"
                              : "Publish"
                        }
                        disabled={activity.has_pending_alerts || isSending}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (activity.has_pending_alerts || isSending) return;
                          handleShareClick(activity);
                        }}
                        className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[10px] font-bold transition-all duration-300 border ${
                          isSending
                            ? "bg-blue-50/80 text-[#1865F2] border-blue-200 cursor-not-allowed opacity-90 shadow-none pointer-events-none select-none"
                            : activity.has_pending_alerts
                              ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed opacity-60"
                              : "text-emerald-600 bg-emerald-50 hover:bg-emerald-600 hover:text-white border-emerald-100 hover:border-transparent hover:shadow-sm hover:shadow-emerald-600/20 active:scale-95 cursor-pointer"
                        }`}
                      >
                        {isSending ? (
                          <>
                            <div className="w-3 h-3 border-2 border-[#1865F2]/25 border-t-[#1865F2] rounded-full animate-spin shrink-0" />
                            <span>Sending...</span>
                          </>
                        ) : (
                          <>
                            <Send className="w-3.5 h-3.5" />
                            <span>Publish</span>
                          </>
                        )}
                      </button>
                    )}
                    <div className="flex-1" />
                    <button
                      title="Download Options"
                      onClick={() => setDownloadModalActivity(activity)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-[#1865F2] hover:bg-blue-50 transition-all duration-150 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                    <button
                      title="Edit"
                      disabled={isSending}
                      onClick={() => {
                        if (isSending) return;
                        const cls = mappedCamps.find((c) => c.id === activity.campId);
                        const dateToUse = activity.date;
                        const campIdToUse = activity.campId || (cls ? cls.id : "");
                        const clsNameToUse = cls ? cls.name : "report";
                        navigate(`/teacher/camp-report/${encodeURIComponent(clsNameToUse)}/${dateToUse}/Dailyreport-create?campId=${campIdToUse}&campusId=${selectedCampusId}&editMode=true`);
                      }}
                      className={`p-1 rounded-lg transition-all duration-150 ${
                        isSending
                          ? "text-slate-200 cursor-not-allowed pointer-events-none"
                          : "text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                      }`}
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    {(!activity.published || (emailStatuses[activity.id] && !emailStatuses[activity.id].loading && !isSent)) && !isSending && (
                      <button
                        title="Delete"
                        onClick={() => {
                          setDialogState({
                            open: true,
                            title: "Delete Activity",
                            message:
                              "Are you sure you want to delete this activity? This action cannot be undone.",
                            type: "confirm",
                            confirmText: "Delete",
                            cancelText: "Cancel",
                            isDanger: true,
                            onConfirm: async () => {
                              setDialogState((prev) => ({ ...prev, isLoading: true }));
                              try {
                                await api.delete(`/teacher/reports/${activity.id}`);
                                triggerNotification("Report deleted successfully!", "success");
                                setReportsRefreshTrigger((prev) => prev + 1);
                              } catch (err) {
                                console.error("Failed to delete report:", err);
                                alert("Failed to delete report: " + (err.response?.data?.detail || err.message));
                              }
                              setDialogState((prev) => ({
                                ...prev,
                                isLoading: false,
                                open: false,
                              }));
                            },
                          });
                        }}
                        className="p-1 rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 transition-all duration-150"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          };

          if (viewMode === "camp") {
            // Level 3: Camp selected -> show sub-view chooser OR the chosen sub-view
            if (selectedCampusId !== null && selectedCampId !== null) {

              const _foundCamp = mappedCamps.find(
                (c) => String(c.id) === String(selectedCampId),
              );
              const activeCamp = _foundCamp
                ? {
                    ..._foundCamp,
                    startDate: _foundCamp.startDate || activeCampDetails?.startDate || '',
                    endDate: _foundCamp.endDate || activeCampDetails?.endDate || '',
                    weekStartDate: _foundCamp.weekStartDate || activeCampDetails?.weekStartDate || '',
                  }
                : activeCampDetails;
              const classActs = filteredActivities.filter(
                (a) => String(a.campId) === String(selectedCampId),
              );

              // --- Sub-view chooser (no sub-view selected yet) ---
              if (!classSubView) {
                return (
                  <div className="space-y-2 animate-in fade-in duration-200 relative z-10">
                    {/* Breadcrumbs + Back Button */}
                    <div className="flex items-center justify-between w-full gap-2">

                      {currentUser?.role !== "teacher" && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingClass(activeCamp);
                            setShowClassModal(true);
                          }}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 text-slate-600 hover:text-[#1865F2] hover:border-[#1865F2]/30 hover:bg-blue-50/20 text-xs font-bold rounded-xl transition-all duration-200 shadow-2xs cursor-pointer shrink-0"
                          title="Edit Camp Details"
                        >
                          <Edit className="w-3.5 h-3.5" />
                          <span>Edit Camp</span>
                        </button>
                      )}
                    </div>

                    {/* Camp header */}
                    {/* Camp Details Banner with Teacher Selection */}
                    <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center shrink-0">
                          <BookOpen className="w-5 h-5 text-[#1865F2]" />
                        </div>
                        <div className="relative">
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            Camp Teacher
                          </p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-sm font-bold text-slate-800">
                              {(() => {
                                const assignedTeachers = activeCamp?.teachers && activeCamp.teachers.length > 0
                                  ? activeCamp.teachers.map((t) => ({ id: t.admin_id, name: t.admin_name }))
                                  : teachers.filter(
                                      (t) =>
                                        activeCamp?.teacherIds?.includes(
                                          String(t.id),
                                        ),
                                    );
                                if (assignedTeachers.length > 0) {
                                  return assignedTeachers
                                    .map((t) => t.name)
                                    .join(", ");
                                }
                                if (
                                  currentUser?.role === "teacher" &&
                                  activeCamp?.teacherIds?.includes(
                                    String(currentUser.id),
                                  )
                                ) {
                                  return (
                                    currentUser.name || "Current Teacher"
                                  );
                                }
                                return "No teachers assigned";
                              })()}
                            </span>
                            {currentUser?.role !== "teacher" && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingClass(activeCamp);
                                  setAutoOpenTeacherSelect(true);
                                  setShowClassModal(true);
                                }}
                                className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 text-slate-600 hover:text-[#1865F2] hover:border-[#1865F2]/30 hover:bg-blue-50/20 text-xs font-bold rounded-xl transition-all duration-200 shadow-2xs cursor-pointer ml-3 shrink-0"
                                title="Change or Add Camp Teacher"
                              >
                                <Edit className="w-3 h-3" />
                                <span>( Change / Add )</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-5 text-xs text-slate-500 pr-2">
                        {activeCamp?.startTime && (
                          <div>
                            <p className="font-semibold text-slate-400">
                              Timings
                            </p>
                            <p className="font-bold text-slate-700 mt-0.5">
                              {activeCamp.startTime} - {activeCamp.endTime}
                            </p>
                          </div>
                        )}
                        {activeCamp?.startDate && (
                          <div>
                            <p className="font-semibold text-slate-400">
                              Term Dates
                            </p>
                            <p className="font-bold text-slate-700 mt-0.5">
                              {formatDateToMdY(activeCamp.startDate)} -{" "}
                              {formatDateToMdY(activeCamp.endDate || "Ongoing")}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Two option cards */}
                    {(() => {
                      const classStudents =
                        currentCampStudents.length > 0
                          ? currentCampStudents
                          : students.filter(
                              (s) =>
                                (s.campId &&
                                  String(s.campId) ===
                                    String(selectedCampId)) ||
                                s.campIds?.includes(String(selectedCampId)),
                            );
                      const previewStudents = classStudents.slice(0, 4);
                      const recentReports = classActs.slice(0, 3);
                      return (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {/* Students Card */}
                          <button
                            type="button"
                            onClick={() => {
                              navigate(
                                `/campus/${selectedCampusId}/camp/${selectedCampId}/students`,
                              );
                            }}
                            className="group relative flex flex-col gap-4 p-5 rounded-2xl bg-gradient-to-br from-white to-blue-50/40 border border-[#1865F2]/12 shadow-[0_4px_24px_rgba(24,101,242,0.06)] hover:shadow-[0_8px_32px_rgba(24,101,242,0.14)] hover:border-[#1865F2]/30 cursor-pointer transition-all duration-300 w-full text-left overflow-hidden"
                          >
                            {/* Header */}
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2.5">
                                <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-[#1865F2]/15 to-[#1865F2]/25 text-[#1865F2] shadow-[0_2px_8px_rgba(24,101,242,0.12)]">
                                  <BookOpen className="w-4.5 h-4.5" />
                                </div>
                                <div>
                                  <p className="text-sm font-extrabold text-slate-800 group-hover:text-[#1865F2] transition-colors">
                                    Students
                                  </p>
                                  <p className="text-[10px] text-slate-400">
                                    {classStudents.length} Joined
                                  </p>
                                </div>
                              </div>
                              <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-[#1865F2] group-hover:translate-x-0.5 transition-all duration-200" />
                            </div>
                            {classStudents.length > 0 ? (
                              <div className="space-y-2">
                                {previewStudents.map((s, i) => {
                                  const parentObj = (currentUser?.role === "teacher" ? dashboardParents : parents).find(
                                    (p) =>
                                      String(p.id) ===
                                      String(s.parentId || s.parent_id),
                                  );
                                  const emailText =
                                    s.parentEmail ||
                                    s.parent_email ||
                                    s.email ||
                                    parentObj?.email ||
                                    "No email";
                                  return (
                                    <div
                                      key={s.id || i}
                                      className="flex items-center gap-2.5 p-2 rounded-xl bg-white/70 border border-[#1865F2]/6"
                                    >
                                      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#1865F2]/20 to-[#1865F2]/35 flex items-center justify-center text-[#1865F2] text-[10px] font-black shrink-0">
                                        {s.name?.charAt(0)?.toUpperCase() ||
                                          "?"}
                                      </div>
                                        <div className="flex items-center justify-between flex-1 min-w-0 gap-2">
                                          <span className="text-[11px] font-semibold text-slate-700 truncate">
                                            {s.name}
                                          </span>
                                          {currentUser?.role !== "teacher" && (
                                            <span className="text-[9px] text-slate-400 truncate max-w-[150px] shrink-0 text-right">
                                              {emailText}
                                            </span>
                                          )}
                                        </div>
                                    </div>
                                  );
                                })}
                                {classStudents.length > 4 && (
                                  <p className="text-[10px] text-slate-400 font-semibold text-center pt-0.5">
                                    +{classStudents.length - 4} more students
                                  </p>
                                )}
                              </div>
                            ) : (
                              <div className="flex flex-col items-center justify-center py-4 rounded-xl bg-white/50 border border-dashed border-[#1865F2]/15">
                                <BookOpen className="w-5 h-5 text-slate-300 mb-1" />
                                <p className="text-[10px] text-slate-400">
                                  No students yet
                                </p>
                              </div>
                            )}
                          </button>

                          {/* Reports Card */}
                          <button
                            type="button"
                            onClick={() => {
                              navigate(
                                `/campus/${selectedCampusId}/camp/${selectedCampId}/reports`,
                              );
                            }}
                            className="group relative flex flex-col gap-4 p-5 rounded-2xl bg-gradient-to-br from-white to-emerald-50/40 border border-emerald-500/12 shadow-[0_4px_24px_rgba(16,185,129,0.06)] hover:shadow-[0_8px_32px_rgba(16,185,129,0.14)] hover:border-emerald-500/30 cursor-pointer transition-all duration-300 w-full text-left overflow-hidden"
                          >
                            {/* Header */}
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2.5">
                                <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500/15 to-emerald-500/25 text-emerald-600 shadow-[0_2px_8px_rgba(16,185,129,0.12)]">
                                  <Calendar className="w-4.5 h-4.5" />
                                </div>
                                <div>
                                  <p className="text-sm font-extrabold text-slate-800 group-hover:text-emerald-600 transition-colors">
                                    Reports
                                  </p>
                                  <p className="text-[10px] text-slate-400">
                                    {classActs.length} total report
                                    {classActs.length !== 1 ? "s" : ""}
                                  </p>
                                </div>
                              </div>
                              <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all duration-200" />
                            </div>
                            {/* Recent reports preview */}
                            {recentReports.length > 0 ? (
                              <div className="space-y-2">
                                {recentReports.map((act, i) => (
                                  <div
                                    key={act.id || i}
                                    className="flex items-center gap-2.5 p-2 rounded-xl bg-white/70 border border-emerald-500/8"
                                  >
                                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-emerald-500/15 to-emerald-500/30 flex items-center justify-center text-emerald-600 shrink-0">
                                      <Calendar className="w-3.5 h-3.5" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <p className="text-[11px] font-semibold text-slate-700 truncate">
                                        {activityTypeLabels[act.type] ||
                                          act.type ||
                                          "Report"}
                                      </p>
                                      <p className="text-[9px] text-slate-400">
                                        {act.date || "—"}
                                      </p>
                                    </div>
                                    {(() => {
                                      if (!act.published) {
                                        return (
                                          <span className="text-[9px] font-black px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-400">
                                            Draft
                                          </span>
                                        );
                                      }
                                      const status = emailStatuses[act.id];
                                      if (status?.loading) {
                                        return (
                                          <span className="text-[9px] font-black px-1.5 py-0.5 rounded-full bg-slate-50 text-slate-350 animate-pulse">
                                            Checking...
                                          </span>
                                        );
                                      }
                                      if (status?.is_sent) {
                                        return (
                                          <span className="text-[9px] font-black px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-600">
                                            Live
                                          </span>
                                        );
                                      }
                                      return (
                                        <span className="text-[9px] font-black px-1.5 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-100">
                                          Unsent
                                        </span>
                                      );
                                    })()}
                                  </div>
                                ))}
                                {classActs.length > 3 && (
                                  <p className="text-[10px] text-slate-400 font-semibold text-center pt-0.5">
                                    +{classActs.length - 3} more reports
                                  </p>
                                )}
                              </div>
                            ) : (
                              <div className="flex flex-col items-center justify-center py-4 rounded-xl bg-white/50 border border-dashed border-emerald-500/15">
                                <Calendar className="w-5 h-5 text-slate-300 mb-1" />
                                <p className="text-[10px] text-slate-400">
                                  No reports yet
                                </p>
                              </div>
                            )}
                          </button>
                        </div>
                      );
                    })()}
                  </div>
                );
              }

              // --- Students sub-view ---
              if (classSubView === "students") {
                const isStudentsLoading = svLoading;
                const isAssignableLoading = svAssignableLoading;

                const searchClean = svSearch.toLowerCase().replace(/\s+/g, ' ').trim();
                const filteredEnrolled = svEnrolled.filter((s) => {
                  const studentEmail = (s.parentEmail || s.email || "").toLowerCase();
                  const studentNameClean = (s.name || "").toLowerCase().replace(/\s+/g, ' ');
                  return studentNameClean.includes(searchClean) || studentEmail.includes(searchClean);
                });
                const unassigned = svAssignableStudents;
                const assignSearchClean = svAssignSearch.toLowerCase().replace(/\s+/g, ' ').trim();
                const filteredUnassigned = unassigned.filter((s) => {
                  const parentObj = parents.find(p => String(p.id) === String(s.parentId || s.parent_id));
                  const studentEmail = (s.parentEmail || s.email || parentObj?.email || "").toLowerCase();
                  const studentNameClean = (s.name || "").toLowerCase().replace(/\s+/g, ' ');
                  return studentNameClean.includes(assignSearchClean) || studentEmail.includes(assignSearchClean);
                });

                 const performRemove = async (student) => {
                  setSvRemoving(student.id);
                  const enrollmentsUrl = "/enrollments";
                  try {
                    let enrollmentId = student.enrollmentId || student.enrollment_id;
                    if (!enrollmentId) {
                      const enRes = await api.get("/enrollments");
                      const enroll = enRes.data.find(
                        (e) =>
                          String(e.student_id) === String(student.id) &&
                          String(e.camp_id) === String(selectedCampId),
                      );
                      enrollmentId = enroll?.enrollment_id;
                    }
                    if (enrollmentId)
                      await api.delete(`${enrollmentsUrl}/${enrollmentId}`);
                    // Immediate optimistic update
                    setSvEnrolled((prev) =>
                      prev.filter((s) => s.id !== student.id),
                    );
                    setCurrentClassStudents((prev) =>
                      prev.filter((s) => s.id !== student.id),
                    );
                    setSvAssignableStudents((prev) => [
                      ...prev,
                      { id: student.id, name: student.name, parentEmail: student.parentEmail || '', campusId: student.campusId || '' },
                    ]);
                    // Re-fetch fresh data after backend processes the delete
                    await new Promise((r) => setTimeout(r, 500));
                    const isTeacher = currentUser?.role === "teacher";
                    const campusIdToUse = assignCampusFilter && assignCampusFilter !== "all" && assignCampusFilter !== "unassigned"
                      ? assignCampusFilter
                      : selectedCampusId;
                    const freshUrl = isTeacher
                      ? `/teacher/camps/${selectedCampId}/students`
                      : `/camps/${selectedCampId}/students-workspace?campus_id=${campusIdToUse}`;
                    const freshRes = await api.get(freshUrl);
                    const rawEnrolled = isTeacher ? (freshRes.data || []) : (freshRes.data.enrolled_students || []);
                    const enrolledMapped = rawEnrolled.map((s) => ({
                      ...s,
                      id: String(s.student_id || s.id),
                      name: s.name || `${s.first_name || ''} ${s.last_name || ''}`.trim(),
                      age: s.age !== undefined && s.age !== null ? s.age : undefined,
                      parentId: String(s.parent_id || s.parentId || ""),
                      parentEmail: s.parent_email || s.parentEmail || "",
                      campusId: s.campus_id ? String(s.campus_id) : "",
                      enrollmentDate: s.enrollment_date || s.enrolled_at || "",
                      scheduled_days: s.scheduled_days || s.scheduledDays || null,
                    }));
                    setSvEnrolled(enrolledMapped);
                    setCurrentClassStudents(enrolledMapped);
                    const rawAssignable = isTeacher ? [] : (freshRes.data.assignable_students || []);
                    const assignableMapped = rawAssignable.map((s) => ({
                      id: String(s.student_id || s.id),
                      name: s.name || `${s.first_name || ''} ${s.last_name || ''}`.trim(),
                      age: s.age !== undefined && s.age !== null ? s.age : undefined,
                      parentId: String(s.parent_id || s.parentId || ""),
                      parentEmail: s.parent_email || s.parentEmail || "",
                      campusId: s.campus_id ? String(s.campus_id) : "",
                    }));
                    setSvAssignableStudents(assignableMapped);
                  } catch (err) {
                    console.error(err);
                    setDialogState({
                      open: true,
                      title: "Removal Failed",
                      message: "Failed to remove student. Please try again.",
                      type: "error",
                      onConfirm: () =>
                        setDialogState((prev) => ({ ...prev, open: false })),
                    });
                  } finally {
                    setSvRemoving(null);
                  }
                };

                const handleRemove = (student) => {
                  setDialogState({
                    open: true,
                    title: "Remove Student",
                    message: `Are you sure you want to remove ${student.name} from this camp?`,
                    type: "confirm",
                    confirmText: "Remove",
                    cancelText: "Cancel",
                    isDanger: true,
                    onConfirm: () => {
                      setDialogState((prev) => ({ ...prev, open: false }));
                      performRemove(student);
                    },
                  });
                };

                const handleOpenScheduleEdit = (student) => {
                  setEditingEnrollment(student);
                  if (student.enrollmentDate) {
                    const existingDate = student.enrollmentDate.split(".")[0];
                    if (existingDate.includes("T")) {
                      setAssignCustomDate(existingDate.substring(0, 16));
                    } else {
                      setAssignCustomDate(`${existingDate}T09:00`);
                    }
                    setAssignDateOption("custom");
                  } else {
                    setAssignDateOption("today");
                  }

                  const sched = student.scheduled_days || student.scheduledDays || null;
                  const campDates = getDatesInRange(activeCamp?.startDate || activeCamp?.weekStartDate, activeCamp?.endDate, activeCamp);
                  const isAllDays = !sched || (sched.length > 0 && campDates.length > 0 && campDates.every(d => sched.includes(d)));

                  if (isAllDays) {
                    setScheduleOption("all");
                    setSelectedSpecificDates(campDates);
                  } else if (sched && sched.length > 0) {
                    setScheduleOption("custom");
                    setSelectedSpecificDates(sched);
                  } else {
                    setScheduleOption("all");
                    setSelectedSpecificDates(campDates);
                  }
                  setShowAssignDateModal(true);
                };

                const handleAssign = async () => {
                  setSvAssigning(true);
                  try {
                    if (editingEnrollment) {
                      let enrollmentId = editingEnrollment.enrollmentId || editingEnrollment.enrollment_id;
                      if (!enrollmentId) {
                        const enRes = await api.get("/enrollments");
                        const enroll = enRes.data.find(
                          (e) =>
                            String(e.student_id) === String(editingEnrollment.student_id || editingEnrollment.id) &&
                            String(e.camp_id) === String(selectedCampId)
                        );
                        enrollmentId = enroll?.enrollment_id;
                      }
                      if (!enrollmentId) throw new Error("Enrollment ID not found");

                      const payload = {
                        camp_id: selectedCampId,
                        scheduled_days: scheduleOption === "custom" 
                          ? selectedSpecificDates 
                          : getDatesInRange(activeCamp?.startDate || activeCamp?.weekStartDate, activeCamp?.endDate, activeCamp)
                      };
                      if (assignDateOption === "today") {
                        payload.enrolled_at = new Date().toISOString();
                      } else if (assignDateOption === "custom" && assignCustomDate) {
                        payload.enrolled_at = `${assignCustomDate}:00`;
                      }

                      await api.put(`/enrollments/${enrollmentId}`, payload);
                      triggerNotification("Student schedule updated successfully", "success");
                    } else {
                      const enrollmentsUrl = "/enrollments";
                      for (const sid of svAssignSelected) {
                        const payload = {
                          student_id: String(sid),
                          camp_id: String(selectedCampId),
                          scheduled_days: scheduleOption === "custom" 
                            ? selectedSpecificDates 
                            : getDatesInRange(activeCamp?.startDate || activeCamp?.weekStartDate, activeCamp?.endDate, activeCamp)
                        };
                        if (assignDateOption === "today") {
                          payload.enrolled_at = new Date().toISOString();
                        } else if (assignDateOption === "custom" && assignCustomDate) {
                          payload.enrolled_at = `${assignCustomDate}:00`;
                        }
                        await api.post(enrollmentsUrl, payload);
                      }
                      setSvAssignSelected([]);
                      setSvAssignSearch("");
                    }
                    setEditingEnrollment(null);
                    // Re-fetch fresh data after backend processes
                    await new Promise((r) => setTimeout(r, 500));
                    const isTeacher = currentUser?.role === "teacher";
                    const campusIdToUse = assignCampusFilter && assignCampusFilter !== "all" && assignCampusFilter !== "unassigned"
                      ? assignCampusFilter
                      : selectedCampusId;
                    const freshUrl = isTeacher
                      ? `/teacher/camps/${selectedCampId}/students`
                      : `/camps/${selectedCampId}/students-workspace?campus_id=${campusIdToUse}`;
                    const freshRes = await api.get(freshUrl);
                    const rawEnrolled = isTeacher ? (freshRes.data || []) : (freshRes.data.enrolled_students || []);
                    const enrolledMapped = rawEnrolled.map((s) => ({
                      ...s,
                      id: String(s.student_id || s.id),
                      name: s.name || `${s.first_name || ''} ${s.last_name || ''}`.trim(),
                      age: s.age !== undefined && s.age !== null ? s.age : undefined,
                      parentId: String(s.parent_id || s.parentId || ""),
                      parentEmail: s.parent_email || s.parentEmail || "",
                      campusId: s.campus_id ? String(s.campus_id) : "",
                      enrollmentDate: s.enrollment_date || s.enrolled_at || "",
                      scheduled_days: s.scheduled_days || s.scheduledDays || null,
                    }));
                    setSvEnrolled(enrolledMapped);
                    setCurrentClassStudents(enrolledMapped);
                    const rawAssignable = isTeacher ? [] : (freshRes.data.assignable_students || []);
                    const assignableMapped = rawAssignable.map((s) => ({
                      id: String(s.student_id || s.id),
                      name: s.name || `${s.first_name || ''} ${s.last_name || ''}`.trim(),
                      age: s.age !== undefined && s.age !== null ? s.age : undefined,
                      parentId: String(s.parent_id || s.parentId || ""),
                      parentEmail: s.parent_email || s.parentEmail || "",
                      campusId: s.campus_id ? String(s.campus_id) : "",
                    }));
                    setSvAssignableStudents(assignableMapped);
                    if (fetchParents) fetchParents().catch(() => {});
                  } catch (err) {
                    console.error(err);
                    const detail =
                      err.response?.data?.detail ||
                      err.response?.data?.message ||
                      err.message;
                      
                    let displayMessage = typeof detail === "object" ? JSON.stringify(detail) : detail;
                    if (typeof displayMessage === "string" && displayMessage.includes("Student already enrolled in a camp in the week of")) {
                      displayMessage = "This student is already active in another camp for this week. Please remove them from the other camp first.";
                    } else {
                      displayMessage = `Failed to assign students. Details: ${displayMessage}`;
                    }
                    
                    setDialogState({
                      open: true,
                      title: "Assignment Failed",
                      message: displayMessage,
                      type: "error",
                      onConfirm: () =>
                        setDialogState((prev) => ({ ...prev, open: false })),
                    });
                  } finally {
                    setSvAssigning(false);
                  }
                };

                return (
                  <div className="space-y-3 pt-2 animate-in fade-in duration-200 relative z-10">
                    {/* Breadcrumbs + Back Button */}


                    {/* Two columns: Enrolled + Assign */}
                    <div
                      className={`grid grid-cols-1 ${currentUser?.role === "teacher" ? "" : "sm:grid-cols-2"} gap-2 mb-4`}
                    >
                      {/* Left: Enrolled Students */}
                      <div className="flex flex-col gap-3 bg-white/60 backdrop-blur-xl border border-[#1865F2]/10 rounded-2xl p-4 shadow-[0_4px_24px_rgba(24,101,242,0.05)]">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm font-extrabold text-slate-800">
                              Enrolled Students
                            </p>
                            <p className="text-[10px] text-slate-400">
                              {svEnrolled.length} in camp
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            {currentUser?.role !== "teacher" && (
                              <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200/50">
                                <button
                                  type="button"
                                  onClick={() => setStudentViewMode("table")}
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-black transition-all ${
                                    studentViewMode === "table"
                                      ? "bg-white text-[#1865F2] shadow-2xs"
                                      : "text-slate-450 hover:text-slate-700"
                                  }`}
                                  title="Table View"
                                >
                                  Table
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setStudentViewMode("grid")}
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-black transition-all ${
                                    studentViewMode === "grid"
                                      ? "bg-white text-[#1865F2] shadow-2xs"
                                      : "text-slate-450 hover:text-slate-700"
                                  }`}
                                  title="Grid View"
                                >
                                  Grid
                                </button>
                              </div>
                            )}
                            <div className="w-7 h-7 rounded-xl bg-[#1865F2]/10 flex items-center justify-center text-[#1865F2]">
                              <BookOpen className="w-3.5 h-3.5" />
                            </div>
                          </div>
                        </div>
                        {/* Search */}
                        <div className="relative">
                          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                          <input
                            type="text"
                            placeholder="Search enrolled..."
                            value={svSearch}
                            onChange={(e) => setSvSearch(e.target.value)}
                            className="w-full pl-8 pr-3 py-2 text-[11px] bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-[#1865F2]/40 focus:bg-white transition-all"
                          />
                        </div>
                        {/* List */}
                        <div className="overflow-y-auto h-[calc(100vh-300px)] min-h-[250px] pr-0.5 pb-4">
                          {isStudentsLoading ? (
                            <div className="space-y-2.5 py-2 animate-pulse">
                              {[1, 2, 3, 4, 5].map((i) => (
                                <div key={i} className="flex items-center justify-between p-3 bg-white border border-slate-100 rounded-xl shadow-3xs">
                                  <div className="flex items-center gap-3 w-full">
                                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-slate-100 to-slate-200 shrink-0" />
                                    <div className="space-y-2 flex-1 min-w-0">
                                      <div className="w-24 h-3 bg-slate-200 rounded-md" />
                                      <div className="w-40 h-2.5 bg-slate-100 rounded-md" />
                                    </div>
                                  </div>
                                  <div className="w-14 h-6 bg-slate-100 rounded-lg shrink-0" />
                                </div>
                              ))}
                            </div>
                          ) : filteredEnrolled.length === 0 ? (
                            svSearch.trim() ? (
                              <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center p-6 rounded-2xl border border-dashed border-slate-200/90 bg-slate-50/50 my-auto">
                                <div className="w-11 h-11 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mb-2.5 shadow-inner">
                                  <Search className="w-5 h-5" />
                                </div>
                                <p className="text-xs font-bold text-slate-700 mb-0.5">No matching students</p>
                                <p className="text-[11px] text-slate-400 max-w-[210px] mb-3.5">
                                  No enrolled students match &quot;{svSearch}&quot;
                                </p>
                                <button
                                  type="button"
                                  onClick={() => setSvSearch("")}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-slate-300 text-slate-600 text-[10.5px] font-bold shadow-2xs transition-all active:scale-95 cursor-pointer"
                                >
                                  <RotateCcw className="w-3 h-3" />
                                  <span>Clear filter</span>
                                </button>
                              </div>
                            ) : (
                              <div className="h-full min-h-[280px] flex flex-col items-center justify-center text-center p-6 rounded-2xl border-2 border-dashed border-blue-200/60 bg-gradient-to-b from-blue-50/40 via-white to-slate-50/30 relative overflow-hidden group my-auto">
                                <div className="absolute w-36 h-36 bg-blue-400/10 rounded-full blur-2xl pointer-events-none" />
                                <div className="relative mb-3.5">
                                  <div className="absolute -inset-2 bg-blue-500/15 rounded-3xl blur-md group-hover:bg-blue-500/20 transition-all" />
                                  <div className="relative w-12 h-12 rounded-2xl bg-gradient-to-br from-[#1865F2] to-blue-700 text-white flex items-center justify-center shadow-lg shadow-blue-500/25 ring-4 ring-blue-50">
                                    <GraduationCap className="w-6 h-6" />
                                  </div>
                                </div>
                                <p className="text-xs sm:text-sm font-extrabold text-slate-800 mb-1 tracking-tight">
                                  No Students Enrolled Yet
                                </p>
                                <p className="text-[11px] text-slate-400 max-w-[230px] leading-relaxed mb-4 font-normal">
                                  This camp has no students on its roster. Assign available students from the right panel to begin.
                                </p>
                                {currentUser?.role !== "teacher" && (
                                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-50/90 border border-blue-100 text-blue-700 text-[10px] font-bold shadow-2xs">
                                    <span>Select from available list</span>
                                    <ArrowRight className="w-3 h-3 text-[#1865F2]" />
                                  </div>
                                )}
                              </div>
                            )
                          ) : currentUser?.role === "teacher" ? (
                            /* Teacher Grid View */
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 items-start">
                              {filteredEnrolled.map((s) => (
                                <div
                                  key={s.id}
                                  className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white border border-slate-100 hover:border-blue-200 transition-all"
                                >
                                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#1865F2]/20 to-[#1865F2]/35 flex items-center justify-center text-[#1865F2] text-[11px] font-black shrink-0">
                                    {s.name?.charAt(0)?.toUpperCase() || "?"}
                                  </div>
                                  <p className="text-[12px] font-bold text-slate-800 truncate flex items-center gap-1">
                                    <span>{s.name}</span>
                                    {s.age !== undefined && s.age !== null && (
                                      <span className="text-[10px] text-slate-500 font-normal">({s.age} yrs)</span>
                                    )}
                                  </p>
                                </div>
                              ))}
                            </div>
                          ) : studentViewMode === "grid" ? (
                            /* Admin Grid View */
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
                              {filteredEnrolled.map((s) => {
                                const parentObj = [...dashboardParents, ...parents].find(
                                  (p) =>
                                    String(p.id) ===
                                    String(s.parentId || s.parent_id),
                                );
                                const emailText = s.parentEmail || s.parent_email || s.email || parentObj?.email || "No email";
                                const campDates = getDatesInRange(activeCamp?.startDate || activeCamp?.weekStartDate, activeCamp?.endDate, activeCamp);
                                const schedDays = s.scheduled_days || s.scheduledDays || null;
                                const isAllDays = !schedDays || (campDates.length > 0 && campDates.every(d => schedDays.includes(d)));

                                return (
                                  <div
                                    key={s.id}
                                    className="flex flex-col justify-between p-3.5 rounded-2xl bg-white border border-slate-150 hover:border-blue-200 hover:shadow-2xs transition-all relative group"
                                  >
                                    <div className="flex items-center gap-3">
                                      <div className="min-w-0 flex-1">
                                        <p className="text-xs font-black text-slate-800 truncate flex items-center justify-between">
                                          <span>{s.name}</span>
                                          <span className={`inline-block px-1.5 py-0.5 rounded-full text-[8px] font-bold ${
                                            isAllDays 
                                              ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' 
                                              : 'bg-blue-50 text-[#1865F2] border border-blue-100'
                                          }`}>
                                            {isAllDays ? 'All Days Attended' : `${(schedDays || []).length} Custom Days`}
                                          </span>
                                        </p>
                                        <p className="text-[10px] font-semibold text-slate-500 truncate mt-0.5">
                                          {emailText}
                                        </p>
                                        <p className="text-[9px] text-slate-400 font-semibold mt-1 flex items-center gap-1">
                                           <span>Joined: {s.enrollmentDate ? formatAmericanDate(s.enrollmentDate) : "N/A"}</span>
                                           <button
                                             type="button"
                                             onClick={() => handleOpenScheduleEdit(s)}
                                             className="inline-flex items-center justify-center p-0.5 rounded-md text-slate-400 hover:bg-slate-100 hover:text-[#1865F2] transition-colors cursor-pointer"
                                             title="Edit Schedule"
                                           >
                                             <Calendar className="w-2.5 h-2.5" />
                                           </button>
                                         </p>
                                      </div>
                                    </div>
                                    <div className="flex items-center justify-end gap-2 mt-3.5 pt-2.5 border-t border-slate-50">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setTransferStudentState({
                                            show: true,
                                            student: s,
                                            camp: activeCamp,
                                            enrollmentId: s.enrollmentId || s.enrollment_id || null,
                                          });
                                        }}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-600 hover:bg-indigo-600 hover:text-white text-[9.5px] font-bold transition-all duration-150 cursor-pointer border border-indigo-100"
                                        title="Change Camp / Transfer Student"
                                      >
                                        <ArrowRightLeft className="w-3 h-3" /> Transfer
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingStudent({
                                            ...s,
                                            parentName: parentObj?.name || s.parentName || s.parent_name,
                                            parentPhone: parentObj?.phone || s.parentPhone || s.parent_phone,
                                            parentEmail: parentObj?.email || s.parentEmail || s.parent_email || s.email,
                                            parentFirstName2: parentObj?.parentFirstName2,
                                            parentLastName2: parentObj?.parentLastName2,
                                            parentEmail2: parentObj?.parentEmail2,
                                            parentPhone2: parentObj?.parentPhone2,
                                            parentWorkEmail: parentObj?.parentWorkEmail,
                                            parentWorkEmail2: parentObj?.parentWorkEmail2,
                                          });
                                          setShowStudentEditModal(true);
                                        }}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-[#1865F2] hover:bg-[#1865F2] hover:text-white text-[9.5px] font-bold transition-all duration-150 cursor-pointer"
                                      >
                                        <Edit className="w-3 h-3" /> Edit
                                      </button>
                                      <button
                                        type="button"
                                        disabled={svRemoving === s.id}
                                        onClick={() => handleRemove(s)}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-50 text-red-500 hover:bg-red-500 hover:text-white text-[9.5px] font-bold transition-all duration-150 cursor-pointer disabled:opacity-50"
                                      >
                                        {svRemoving === s.id ? (
                                          "..."
                                        ) : (
                                          <>
                                            <Trash2 className="w-3 h-3" /> Remove
                                          </>
                                        )}
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            /* Admin View: List layout showing student detail row and scheduled dates row */
                            <div className="space-y-2">
                              {filteredEnrolled.map((s) => {
                                const parentObj = [...dashboardParents, ...parents].find(
                                  (p) =>
                                    String(p.id) ===
                                    String(s.parentId || s.parent_id),
                                );
                                const emailText = s.parentEmail || s.parent_email || s.email || parentObj?.email || "No email";
                                
                                const campDates = getDatesInRange(activeCamp?.startDate || activeCamp?.weekStartDate, activeCamp?.endDate, activeCamp);
                                const schedDays = s.scheduled_days || s.scheduledDays || null;
                                const isAllDays = !schedDays || (campDates.length > 0 && campDates.every(d => schedDays.includes(d)));

                                return (
                                  <div key={s.id} className="p-3.5 rounded-2xl bg-white border border-slate-150 hover:border-blue-200 transition-all flex flex-col gap-2.5">
                                    {/* Row 1: Student Detail & Actions */}
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                      <div className="flex items-center gap-3 min-w-[200px] flex-1">
                                        <div className="min-w-0 flex-1">
                                          <div className="flex flex-wrap items-center gap-2">
                                            <span className="text-[12px] font-bold text-slate-800">
                                              {s.name}
                                            </span>
                                            <span className={`inline-block px-2 py-0.5 rounded-full text-[8.5px] font-bold ${
                                              isAllDays 
                                                ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' 
                                                : 'bg-blue-50 text-[#1865F2] border border-blue-100'
                                            }`}>
                                              {isAllDays ? 'All Days Attended' : `${(schedDays || []).length} Custom Days`}
                                            </span>
                                          </div>
                                          <span className="text-[10px] font-semibold text-slate-500 block mt-0.5 break-words">
                                            {emailText}
                                          </span>
                                        </div>
                                      </div>
                                      
                                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                        <button
                                          type="button"
                                          onClick={() => handleOpenScheduleEdit(s)}
                                          className="inline-flex justify-center items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white text-[9.5px] font-bold transition-all duration-150 cursor-pointer border border-emerald-100"
                                        >
                                          <Calendar className="w-3 h-3" /> Schedule
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setTransferStudentState({
                                              show: true,
                                              student: s,
                                              camp: activeCamp,
                                              enrollmentId: s.enrollmentId || s.enrollment_id || null,
                                            });
                                          }}
                                          className="inline-flex justify-center items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-600 hover:bg-indigo-600 hover:text-white text-[9.5px] font-bold transition-all duration-150 cursor-pointer border border-indigo-100"
                                          title="Change Camp / Transfer Student"
                                        >
                                          <ArrowRightLeft className="w-3 h-3" /> Transfer
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setEditingStudent({
                                              ...s,
                                              parentName: parentObj?.name || s.parentName || s.parent_name,
                                              parentPhone: parentObj?.phone || s.parentPhone || s.parent_phone,
                                              parentEmail: parentObj?.email || s.parentEmail || s.parent_email || s.email,
                                              parentFirstName2: parentObj?.parentFirstName2,
                                              parentLastName2: parentObj?.parentLastName2,
                                              parentEmail2: parentObj?.parentEmail2,
                                              parentPhone2: parentObj?.parentPhone2,
                                              parentWorkEmail: parentObj?.parentWorkEmail,
                                              parentWorkEmail2: parentObj?.parentWorkEmail2,
                                            });
                                            setShowStudentEditModal(true);
                                          }}
                                          className="inline-flex justify-center items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 text-[#1865F2] hover:bg-[#1865F2] hover:text-white text-[9.5px] font-bold transition-all duration-150 cursor-pointer border border-blue-100"
                                        >
                                          <Edit className="w-3 h-3" /> Edit
                                        </button>
                                        <button
                                          type="button"
                                          disabled={svRemoving === s.id}
                                          onClick={() => handleRemove(s)}
                                          className="inline-flex justify-center items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 text-red-500 hover:bg-red-500 hover:text-white text-[9.5px] font-bold transition-all duration-150 cursor-pointer disabled:opacity-50 border border-red-100"
                                        >
                                          {svRemoving === s.id ? (
                                            "..."
                                          ) : (
                                            <>
                                              <Trash2 className="w-3 h-3" /> Remove
                                            </>
                                          )}
                                        </button>
                                      </div>
                                    </div>

                                    {/* Row 2: Scheduled dates */}
                                    {(() => {
                                      const displayDays = schedDays || campDates;
                                      if (!displayDays || displayDays.length === 0) return null;
                                      return (
                                        <div className="flex flex-wrap gap-1 items-center pt-1 border-t border-slate-100/60">
                                          <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider mr-1.5">Scheduled Dates:</span>
                                          {[...displayDays].sort((a, b) => new Date(a + "T00:00:00") - new Date(b + "T00:00:00")).map((dStr) => {
                                            const dateObj = new Date(dStr + "T00:00:00");
                                            const formatted = dateObj.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
                                            return (
                                              <span key={dStr} className="px-1.5 py-0.5 text-[8.5px] font-extrabold bg-slate-50 border border-slate-200 text-slate-600 rounded-md">
                                                {formatted}
                                              </span>
                                            );
                                          })}
                                        </div>
                                      );
                                    })()}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Right: Assign New Students */}
                      {currentUser?.role !== "teacher" && (
                        <div className="flex flex-col gap-3 bg-white/60 backdrop-blur-xl border border-emerald-500/15 rounded-2xl p-4 shadow-[0_4px_24px_rgba(16,185,129,0.05)]">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-sm font-extrabold text-slate-800">
                                Assign Students
                              </p>
                              <p className="text-[10px] text-slate-400">
                                {unassigned.length} available
                              </p>
                            </div>
                            <Button
                              variant="accent"
                              size="sm"
                              icon={Plus}
                              onClick={() => {
                                setShowStudentModal(true);
                              }}
                              className="!rounded-xl h-8 text-[11px] font-extrabold shadow-sm shadow-[#1865F2]/20 hover:scale-[1.02]"
                            >
                              New Student
                            </Button>
                          </div>
                          {/* Search */}
                          <div className="relative w-full">
                            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                            <input
                              type="text"
                              placeholder="Search students..."
                              value={svAssignSearch}
                              onChange={(e) =>
                                setSvAssignSearch(e.target.value)
                              }
                              className="w-full pl-8 pr-3 py-2 text-[11px] bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-emerald-400 focus:bg-white transition-all"
                            />
                          </div>
                          {/* List */}
                          <div className="flex flex-col gap-1 overflow-y-auto h-[calc(100vh-300px)] min-h-[250px] pr-0.5 pb-4">
                            {isAssignableLoading ? (
                              <div className="space-y-1 py-1 animate-pulse">
                                {[1, 2, 3, 4, 5, 6].map((i) => (
                                  <div key={i} className="flex items-center gap-3 p-2 bg-white border border-slate-100 rounded-xl shadow-3xs">
                                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-slate-100 to-slate-200 shrink-0" />
                                    <div className="space-y-1.5 flex-1 min-w-0">
                                      <div className="w-28 h-3 bg-slate-200 rounded-md" />
                                      <div className="w-40 h-2.5 bg-slate-100 rounded-md" />
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : filteredUnassigned.length === 0 ? (
                              svAssignSearch.trim() ? (
                                <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center p-6 rounded-2xl border border-dashed border-slate-200/90 bg-slate-50/50 my-auto">
                                  <div className="w-11 h-11 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mb-2.5 shadow-inner">
                                    <Search className="w-5 h-5" />
                                  </div>
                                  <p className="text-xs font-bold text-slate-700 mb-0.5">No matching students</p>
                                  <p className="text-[11px] text-slate-400 max-w-[210px] mb-3.5">
                                    No available students match &quot;{svAssignSearch}&quot;
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() => setSvAssignSearch("")}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-slate-300 text-slate-600 text-[10.5px] font-bold shadow-2xs transition-all active:scale-95 cursor-pointer"
                                  >
                                    <RotateCcw className="w-3 h-3" />
                                    <span>Clear filter</span>
                                  </button>
                                </div>
                              ) : (
                                <div className="h-full min-h-[280px] flex flex-col items-center justify-center text-center p-6 rounded-2xl border-2 border-dashed border-emerald-200/60 bg-gradient-to-b from-emerald-50/40 via-white to-slate-50/30 relative overflow-hidden group my-auto">
                                  <div className="absolute w-36 h-36 bg-emerald-400/10 rounded-full blur-2xl pointer-events-none" />
                                  <div className="relative mb-3.5">
                                    <div className="absolute -inset-2 bg-emerald-500/15 rounded-3xl blur-md group-hover:bg-emerald-500/20 transition-all" />
                                    <div className="relative w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-lg shadow-emerald-500/25 ring-4 ring-emerald-50">
                                      <UserCheck className="w-6 h-6" />
                                    </div>
                                  </div>
                                  <p className="text-xs sm:text-sm font-extrabold text-slate-800 mb-1 tracking-tight">
                                    {svEnrolled.length > 0 ? "All Students Assigned" : "No Unassigned Students"}
                                  </p>
                                  <p className="text-[11px] text-slate-400 max-w-[230px] leading-relaxed mb-4 font-normal">
                                    {svEnrolled.length > 0
                                      ? "All active students in this campus are assigned to classes. Add new students to enroll more."
                                      : "There are currently no unassigned students in this campus. Add new students to enroll them."}
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() => setShowStudentModal(true)}
                                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-[11px] font-extrabold shadow-md shadow-emerald-500/25 hover:shadow-lg hover:shadow-emerald-500/35 transition-all duration-200 cursor-pointer active:scale-95"
                                  >
                                    <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                                    <span>Add New Student</span>
                                  </button>
                                </div>
                              )
                            ) : (
                              filteredUnassigned.map((s) => {
                                const sel = svAssignSelected.includes(
                                  String(s.id),
                                );
                                return (
                                  <button
                                    key={s.id}
                                    type="button"
                                    onClick={() =>
                                      setSvAssignSelected((prev) =>
                                        sel
                                          ? prev.filter(
                                              (x) => x !== String(s.id),
                                            )
                                          : [...prev, String(s.id)],
                                      )
                                    }
                                    className={`flex items-center gap-2 p-1.5 sm:p-2 rounded-lg border text-left transition-all duration-150 ${sel ? "bg-emerald-50 border-emerald-300 shadow-[0_2px_8px_rgba(16,185,129,0.15)]" : "bg-white border-slate-100 hover:border-emerald-200"}`}
                                  >
                                    <span className="text-[12px] font-bold text-slate-800 truncate flex-1">
                                      {s.name} {currentUser?.role !== "teacher" && (s.parentEmail || parents.find(p => String(p.id) === String(s.parentId || s.parent_id))?.email) ? `(${s.parentEmail || parents.find(p => String(p.id) === String(s.parentId || s.parent_id))?.email})` : ''}
                                    </span>
                                    {sel && (
                                      <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                                    )}
                                  </button>
                                );
                              })
                            )}
                          </div>
                          {/* Assign button */}
                          {svAssignSelected.length > 0 && (
                            <button
                              type="button"
                              disabled={svAssigning}
                              onClick={() => {
                                const now = new Date();
                                const year = now.getFullYear();
                                const month = String(now.getMonth() + 1).padStart(2, '0');
                                const day = String(now.getDate()).padStart(2, '0');
                                const hours = String(now.getHours()).padStart(2, '0');
                                const minutes = String(now.getMinutes()).padStart(2, '0');
                                setAssignCustomDate(`${year}-${month}-${day}T${hours}:${minutes}`);
                                setSelectedSpecificDates([]);
                                setScheduleOption("all");
                                setAssignDateOption("today");
                                setShowAssignDateModal(true);
                              }}
                              className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 text-white text-[12px] font-extrabold shadow-[0_4px_16px_rgba(16,185,129,0.3)] hover:shadow-[0_6px_20px_rgba(16,185,129,0.4)] hover:from-emerald-600 hover:to-emerald-700 transition-all duration-200 disabled:opacity-60"
                            >
                              <Users className="w-3.5 h-3.5" />
                              {svAssigning
                                ? "Assigning..."
                                : `Assign ${svAssignSelected.length} Student${svAssignSelected.length !== 1 ? "s" : ""}`}
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Assign Date Selection Modal */}
                    <Modal
                      open={showAssignDateModal}
                      onClose={() => setShowAssignDateModal(false)}
                      title="Enroll Student in Camp"
                      subtitle="Assign selected student(s) to the camp class and define the start date."
                      size="md"
                    >
                      <div className="space-y-6 pt-2">
                        {/* Date Option Selection */}
                        <div className="space-y-3">
                          <label className="block text-xs font-bold text-slate-700 tracking-tight uppercase">
                            Enrollment Start Date
                          </label>
                          <div className="flex items-center gap-6 bg-slate-50 border border-slate-150 p-2.5 rounded-2xl">
                            <button
                              type="button"
                              onClick={() => setAssignDateOption("today")}
                              className={`flex items-center gap-2 cursor-pointer select-none py-2 px-3 rounded-xl flex-1 justify-center transition-all ${
                                assignDateOption === "today" ? "bg-white shadow-sm border border-slate-200/50" : "border border-transparent"
                              }`}
                            >
                              <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-all ${
                                assignDateOption === "today" ? "border-blue-600" : "border-slate-350"
                              }`}>
                                {assignDateOption === "today" && <div className="w-2 h-2 rounded-full bg-blue-600" />}
                              </div>
                              <span className={`text-xs font-semibold ${assignDateOption === "today" ? "text-slate-800 font-bold" : "text-slate-500"}`}>
                                Today (Default)
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setAssignDateOption("custom")}
                              className={`flex items-center gap-2 cursor-pointer select-none py-2 px-3 rounded-xl flex-1 justify-center transition-all ${
                                assignDateOption === "custom" ? "bg-white shadow-sm border border-slate-200/50" : "border border-transparent"
                              }`}
                            >
                              <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-all ${
                                assignDateOption === "custom" ? "border-blue-600" : "border-slate-350"
                              }`}>
                                {assignDateOption === "custom" && <div className="w-2 h-2 rounded-full bg-blue-600" />}
                              </div>
                              <span className={`text-xs font-semibold ${assignDateOption === "custom" ? "text-slate-800 font-bold" : "text-slate-500"}`}>
                                Custom Date
                              </span>
                            </button>
                          </div>
                        </div>

                        {/* Date picker field with slide transition */}
                        <AnimatePresence initial={false}>
                          {assignDateOption === "custom" && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.2, ease: "easeInOut" }}
                              className="overflow-hidden"
                            >
                              <div className="relative pt-1">
                                <Input
                                  type="datetime-local"
                                  value={assignCustomDate}
                                  onChange={(e) => setAssignCustomDate(e.target.value)}
                                  min={activeCamp?.startDate ? `${activeCamp.startDate}T00:00` : undefined}
                                  max={activeCamp?.endDate ? `${activeCamp.endDate}T23:59` : undefined}
                                />
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>

                        {/* Schedule Options Section */}
                        <div className="space-y-3">
                          <label className="block text-xs font-bold text-slate-700 tracking-tight uppercase">
                            Schedule Options
                          </label>
                          <div className="flex gap-4">
                            <button
                              type="button"
                              onClick={() => {
                                setScheduleOption("all");
                                const allDates = getDatesInRange(activeCamp?.startDate || activeCamp?.weekStartDate, activeCamp?.endDate, activeCamp);
                                setSelectedSpecificDates(allDates);
                              }}
                              className={`flex items-center gap-2 cursor-pointer select-none py-2.5 px-4 rounded-xl flex-1 justify-center border transition-all text-xs font-bold ${
                                scheduleOption === "all"
                                  ? "bg-blue-50 border-blue-200 text-blue-700"
                                  : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                              }`}
                            >
                              Attend All Days
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setScheduleOption("custom");
                                if (selectedSpecificDates.length === 0) {
                                  const allDates = getDatesInRange(activeCamp?.startDate || activeCamp?.weekStartDate, activeCamp?.endDate, activeCamp);
                                  setSelectedSpecificDates(allDates);
                                }
                              }}
                              className={`flex items-center gap-2 cursor-pointer select-none py-2.5 px-4 rounded-xl flex-1 justify-center border transition-all text-xs font-bold ${
                                scheduleOption === "custom"
                                  ? "bg-blue-50 border-blue-200 text-blue-700"
                                  : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                              }`}
                            >
                              Custom Schedule
                            </button>
                          </div>
                        </div>

                        {/* Custom Schedule Details */}
                        <AnimatePresence initial={false}>
                          {scheduleOption === "custom" && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.2, ease: "easeInOut" }}
                              className="overflow-hidden space-y-4"
                            >
                              <div className="border border-slate-150 p-4 rounded-2xl bg-slate-50/50 space-y-4">
                                <div className="space-y-3">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Select Camp Dates</span>
                                    {selectedSpecificDates.length > 0 && (
                                      <span className="text-[10px] font-bold text-[#1865F2]">
                                        {selectedSpecificDates.length} selected
                                      </span>
                                    )}
                                  </div>
                                  {(() => {
                                    const availableDates = getDatesInRange(activeCamp?.startDate || activeCamp?.weekStartDate, activeCamp?.endDate, activeCamp);
                                    // Merge any existing selected dates with available camp dates
                                    const combinedDates = Array.from(new Set([...availableDates, ...selectedSpecificDates])).sort();
                                    
                                    if (combinedDates.length === 0) {
                                      return (
                                        <div className="text-center py-3 bg-white rounded-xl border border-dashed border-slate-200">
                                          <p className="text-[11px] text-slate-500 font-medium">No pre-set camp dates found. Pick a custom date below:</p>
                                        </div>
                                      );
                                    }
                                    
                                    return (
                                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                        {combinedDates.map((dateStr) => {
                                          const isSelected = selectedSpecificDates.includes(dateStr);
                                          const dateObj = new Date(dateStr + "T00:00:00");
                                          const formatted = !isNaN(dateObj.getTime())
                                            ? dateObj.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
                                            : dateStr;
                                          return (
                                            <button
                                              key={dateStr}
                                              type="button"
                                              onClick={() => {
                                                setSelectedSpecificDates(prev =>
                                                  prev.includes(dateStr)
                                                    ? prev.filter(d => d !== dateStr)
                                                    : [...prev, dateStr]
                                                );
                                              }}
                                              className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition-all text-center ${
                                                isSelected
                                                  ? "bg-blue-600 border-blue-600 text-white shadow-sm"
                                                  : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                                              }`}
                                            >
                                              {formatted}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    );
                                  })()}
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>



                        {/* Modal Actions */}
                        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                          <Button
                            variant="ghost"
                            onClick={() => setShowAssignDateModal(false)}
                            className="px-6 rounded-2xl border border-slate-200/95"
                            disabled={svAssigning}
                          >
                            Cancel
                          </Button>
                          <Button
                            variant="accent"
                            icon={UserCheck}
                            onClick={async () => {
                              setShowAssignDateModal(false);
                              await handleAssign();
                            }}
                            className="px-6 rounded-2xl"
                            disabled={svAssigning}
                          >
                            {svAssigning ? "Assigning..." : "Assign & Enroll"}
                          </Button>
                        </div>
                      </div>
                     </Modal>
                   </div>
                );
              }

              // --- Feedback sub-view ---
              if (classSubView === "feedback") {
                return (
                  <div className="space-y-2 animate-in fade-in duration-200 relative z-10">
                    <Feedback campId={selectedCampId} />
                  </div>
                );
              }

              // --- Engagement sub-view ---
              if (classSubView === "engagement") {
                return (
                  <div className="space-y-2 pt-1 animate-in fade-in duration-200 relative z-10">
                    <EngagementSummary
                      campId={selectedCampId}
                      campusId={selectedCampusId}
                      fromDate={fromDate}
                      toDate={toDate}
                    />
                  </div>
                );
              }

              // --- CSV Validation sub-view ---
              if (classSubView === "validation") {
                return (
                  <div className="space-y-2 animate-in fade-in duration-200 relative z-10">
                    <CsvValidation
                      campId={selectedCampId}
                      campusId={selectedCampusId}
                    />
                  </div>
                );
              }

              // --- TapTime sub-view ---
              if (classSubView === "taptime") {
                const currentCampusObj = (allowedCampuses || []).find(c => String(c.campus_id || c.id || c._id) === String(selectedCampusId)) || (campuses || []).find(c => String(c.campus_id || c.id || c._id) === String(selectedCampusId));
                const activeCampusName = currentCampusObj?.campus_name || currentCampusObj?.name || sessionStorage.getItem("activeCampusName") || "sammamish";
                return (
                  <div className="space-y-2 animate-in fade-in duration-200 relative z-10">
                    <TapTimeReport
                      activeCampusName={activeCampusName}
                      campusId={selectedCampusId}
                      startDate={tapTimeStartDate}
                      endDate={tapTimeEndDate}
                      externalSearchQuery={searchQuery}
                      selectedWeek={tapTimeSelectedWeek}
                      onSelectWeek={setTapTimeSelectedWeek}
                      onPeriodMetaChange={handleTapTimePeriodMetaChange}
                    />

                  </div>
                );
              }

              return (
                <div className="space-y-2 animate-in fade-in duration-200 relative z-10">
                  {/* Breadcrumbs + Back Button */}



                  {/* Weekly Report Section */}
                  {(weeklyReportLoading || (weeklyReport && weeklyReport.weekly_report_id)) && (
                    <div className="space-y-3 pb-4">
                      <div className="text-left pb-1.5 border-b border-slate-100/80">
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Weekly Camp Report</h4>
                      </div>
                      {weeklyReportLoading ? (
                        <div className="p-5 bg-white border border-[#1865F2]/10 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 text-left shadow-[0_8px_32px_rgba(24,101,242,0.08)] animate-pulse">
                          <div className="space-y-2.5 max-w-2xl w-full">
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 bg-slate-200 rounded-lg shrink-0" />
                              <div className="h-4 bg-slate-200 rounded-full w-28" />
                              <div className="h-4 bg-slate-200 rounded-full w-16" />
                            </div>
                            <div className="h-4 bg-slate-200 rounded-md w-48" />
                            <div className="space-y-1.5 pt-1">
                              <div className="h-3 bg-slate-200 rounded-md w-full" />
                              <div className="h-3 bg-slate-200 rounded-md w-11/12" />
                            </div>
                            <div className="flex items-center gap-3 pt-1">
                              <div className="h-3 bg-slate-200 rounded-md w-20" />
                              <div className="h-3 bg-slate-200 rounded-md w-24" />
                              <div className="h-3 bg-slate-200 rounded-md w-16" />
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0 self-start md:self-center w-full md:w-auto">
                            <div className="h-9 bg-slate-200 rounded-xl w-32" />
                            <div className="h-9 bg-slate-200 rounded-xl w-16" />
                          </div>
                        </div>
                      ) : (
                        <Card className="p-5 bg-gradient-to-br from-blue-50/20 to-white border border-blue-150 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 text-left shadow-sm">
                          <div className="space-y-2 max-w-2xl">
                            <div className="flex items-center gap-2">
                              <span className="p-1.5 bg-blue-500/10 text-blue-600 rounded-xl flex-shrink-0">
                                <Sparkles className="w-4 h-4" />
                              </span>
                              <span className="text-[10px] font-black text-blue-600 uppercase tracking-wider bg-blue-50 px-2 py-0.5 rounded-full flex-shrink-0">
                                Active Weekly Report
                              </span>
                              {weeklyReportStatus ? (
                                weeklyReportStatus.is_sent ? (
                                  <span className="text-[10px] font-black text-emerald-600 uppercase tracking-wider bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-full flex items-center gap-1 shadow-xs flex-shrink-0">
                                    <CheckCircle className="w-3 h-3" />
                                    Published
                                  </span>
                                ) : (
                                  <span className="text-[10px] font-black text-amber-600 uppercase tracking-wider bg-amber-50 border border-amber-100 px-2 py-0.5 rounded-full flex items-center gap-1 shadow-xs flex-shrink-0">
                                    <Clock className="w-3 h-3" />
                                    Draft
                                  </span>
                                )
                              ) : null}
                            </div>
                            <h5 className="text-sm font-black text-slate-800">
                              Weekly Summary & Outlook
                            </h5>
                            <p className="text-xs text-slate-500 leading-relaxed font-semibold line-clamp-2">
                              {weeklyReport.summary}
                            </p>
                            <div className="flex flex-wrap items-center gap-2.5 text-[10px] font-extrabold text-slate-400 pt-1">
                              <span className="flex items-center gap-1">
                                <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                                {weeklyReport.highlights?.length || 0} Highlights
                              </span>
                              <span>•</span>
                              <span className="flex items-center gap-1">
                                <Image className="w-3.5 h-3.5 text-indigo-500" />
                                {weeklyReport.moments?.length || 0} Gallery Moments
                              </span>
                              {weeklyReport.total_members_count > 0 && (
                                <>
                                  <span>•</span>
                                  <span className="flex items-center gap-1">
                                    <Users className="w-3.5 h-3.5 text-violet-500" />
                                    {weeklyReport.total_members_count} Enrolled
                                  </span>
                                </>
                              )}
                              {weeklyReport.created_by_name && (
                                <>
                                  <span>•</span>
                                  <span className="text-slate-500">
                                    By {weeklyReport.created_by_name}
                                  </span>
                                </>
                              )}
                            </div>

                          </div>
                          <div className="flex items-center gap-2 shrink-0 self-start md:self-center">
                            <Button
                              variant="accent"
                              size="sm"
                              onClick={() => window.open(`/teacher/weekly-report/${selectedCampId}?preview=true`, '_blank')}
                              className="!rounded-xl px-4 font-bold"
                            >
                              View Weekly Report
                            </Button>
                            <button
                              type="button"
                              onClick={() => downloadReportPdf({
                                type: "weekly",
                                campId: selectedCampId
                              })}
                              className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-xl text-[11px] font-bold border border-slate-200/80 bg-white text-slate-700 hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-all duration-200 cursor-pointer shadow-3xs"
                              title="Download Weekly Report PDF"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>PDF</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                navigate(`/teacher/weekly-report/edit/${selectedCampId || activeCamp?.id || ""}/weeklyreport-create?campusId=${selectedCampusId}`);
                              }}
                              className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-xl text-[11px] font-bold border border-slate-200/80 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-all duration-200 cursor-pointer shadow-3xs"
                              title="Edit Weekly Report"
                            >
                              <Edit className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            {weeklyReport && currentUser?.role !== 'teacher' && !weeklyReportStatus?.is_sent && (() => {
                              const isWeeklySending = isWeeklyReportSending(weeklyReport?.weekly_report_id || weeklyReport?.id);
                              return (
                                <button
                                  type="button"
                                  disabled={isWeeklySending}
                                  onClick={() => !isWeeklySending && setShowShareWeeklyModal(true)}
                                  className={`inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-xl text-[11px] font-bold border transition-all duration-200 shadow-3xs ${
                                    isWeeklySending
                                      ? "border-violet-200 bg-violet-50/80 text-violet-600 cursor-not-allowed opacity-90 pointer-events-none"
                                      : "border-violet-300/80 bg-violet-50/60 text-violet-700 hover:bg-violet-600 hover:text-white hover:border-violet-600 cursor-pointer"
                                  }`}
                                >
                                  {isWeeklySending ? (
                                    <>
                                      <div className="w-3.5 h-3.5 border-2 border-violet-600/25 border-t-violet-600 rounded-full animate-spin shrink-0" />
                                      <span>Sending...</span>
                                    </>
                                  ) : (
                                    <>
                                      <Share2 className="w-3.5 h-3.5" />
                                      <span>Share</span>
                                    </>
                                  )}
                                </button>
                              );
                            })()}
                            {!weeklyReportStatus?.is_sent && (
                              <button
                                type="button"
                                onClick={handleDeleteWeeklyReport}
                                className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-rose-200 bg-rose-50/50 text-rose-600 hover:bg-rose-600 hover:text-white hover:border-rose-600 transition-all duration-200 cursor-pointer shadow-3xs shrink-0"
                                title="Delete Weekly Report"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </Card>
                      )}
                    </div>
                  )}

                  {/* Daily Reports Section */}
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between text-left pb-1.5 border-b border-slate-100/80">
                      <div className="flex items-center gap-2">
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Daily Reports</h4>
                        {classReports.length > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-blue-50 text-[#1865F2] border border-blue-100/60">
                            {classReports.length}
                          </span>
                        )}
                      </div>
                    </div>
                    {classReportsLoading ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
                        {[1, 2, 3].map((i) => (
                          <div key={i} className="relative bg-white rounded-2xl border border-[#1865F2]/10 shadow-[0_8px_32px_rgba(24,101,242,0.08)] overflow-hidden flex flex-col justify-between min-h-[200px]">
                            {/* Status bar skeleton */}
                            <div className="absolute left-0 top-0 bottom-0 w-[3px] bg-slate-200" />
                            
                            <div className="p-3.5 pl-4 flex-1 flex flex-col justify-between space-y-3">
                              <div className="space-y-2">
                                {/* Title & Status */}
                                <div className="flex items-start justify-between gap-2">
                                  <div className="h-4 bg-slate-200 rounded-md w-2/3" />
                                  <div className="h-3.5 bg-slate-200 rounded-md w-10 shrink-0" />
                                </div>
                                {/* Subtitle metadata */}
                                <div className="h-3 bg-slate-200 rounded-md w-1/2" />
                              </div>

                              {/* Description */}
                              <div className="space-y-1.5">
                                <div className="h-3 bg-slate-200 rounded-md w-full" />
                                <div className="h-3 bg-slate-200 rounded-md w-11/12" />
                              </div>

                              {/* Tags */}
                              <div className="flex items-center gap-1.5 pt-0.5">
                                <div className="h-4 bg-slate-200 rounded-md w-14" />
                                <div className="h-4 bg-slate-200 rounded-md w-12" />
                              </div>

                              {/* Teacher Notes box */}
                              <div className="p-2 bg-slate-50 rounded-xl border border-slate-100/50 space-y-1">
                                <div className="h-2 bg-slate-200 rounded w-16" />
                                <div className="h-3 bg-slate-200 rounded w-5/6" />
                              </div>

                              {/* Actions divider & buttons */}
                              <div className="flex items-center gap-1.5 border-t border-slate-50 pt-2.5">
                                <div className="h-7 bg-slate-200 rounded-full w-20" />
                                <div className="h-7 bg-slate-200 rounded-full w-14" />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : classReports.length === 0 ? (
                      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_4px_30px_-4px_rgba(0,0,0,0.03)] p-8 sm:p-12 md:p-14 flex flex-col items-center justify-center text-center relative overflow-hidden">
                        {/* Ambient decorative background glow */}
                        <div className="absolute top-0 right-1/4 w-72 h-72 bg-blue-50/50 rounded-full blur-3xl pointer-events-none -z-0" />
                        <div className="absolute bottom-0 left-1/4 w-72 h-72 bg-indigo-50/40 rounded-full blur-3xl pointer-events-none -z-0" />

                        {/* Modern code-crafted icon badge without raster illustrations */}
                        <div className="relative mb-5 flex justify-center items-center">
                          <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-gradient-to-tr from-blue-50 to-indigo-50 border border-blue-100/80 flex items-center justify-center shadow-inner group">
                            <div className="absolute inset-0 rounded-3xl bg-blue-500/5 group-hover:scale-105 transition-transform duration-300" />
                            <FileText className="w-8 h-8 sm:w-9 sm:h-9 text-[#1865F2] stroke-[1.8]" />
                            <div className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-gradient-to-br from-amber-400 to-amber-500 text-white flex items-center justify-center shadow-md shadow-amber-500/20 ring-2 ring-white">
                              <Sparkles className="w-3.5 h-3.5 fill-white" />
                            </div>
                          </div>
                        </div>

                        {/* Heading */}
                        <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mb-2">
                          No daily reports created yet
                        </h3>

                        {/* Subtitle */}
                        <p className="text-slate-500 text-xs sm:text-sm max-w-md mx-auto mb-6 leading-relaxed font-normal">
                          Daily reports capture curriculum milestones, key learnings, and photo moments for parents. Create today&apos;s report to keep families updated on student progress.
                        </p>

                        {/* Action buttons */}
                        <div className="flex flex-wrap items-center justify-center gap-3 mb-8 relative z-10">
                          <button
                            type="button"
                            disabled={!selectedCampId || (activeCamp?.startDate && getLocalDateString() < activeCamp.startDate)}
                            onClick={() => {
                              const today = getLocalDateString();
                              const defaultDate = (activeCamp?.startDate && today < activeCamp.startDate)
                                ? activeCamp.startDate
                                : (activeCamp?.endDate && today > activeCamp.endDate)
                                  ? activeCamp.endDate
                                  : today;

                              navigate(`/teacher/camp-report/${encodeURIComponent(activeCamp?.name || activeCamp?.camp_name || "report")}/${defaultDate}/Dailyreport-create?campId=${selectedCampId || activeCamp?.id || ""}&campusId=${selectedCampusId}&editMode=true`);
                            }}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1865F2] hover:bg-blue-600 active:scale-[0.98] text-white font-bold text-xs sm:text-sm shadow-md shadow-blue-500/20 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                            title={activeCamp?.startDate && getLocalDateString() < activeCamp.startDate ? "Cannot create reports before the camp starts" : ""}
                          >
                            <Plus className="w-4 h-4 stroke-[2.5]" />
                            <span>Create Daily Report</span>
                          </button>

                          {!weeklyReport && (
                            <button
                              type="button"
                              disabled={!selectedCampId || (activeCamp?.startDate && getLocalDateString() < activeCamp.startDate)}
                              onClick={() => {
                                navigate(`/teacher/weekly-report/edit/${selectedCampId || activeCamp?.id || ""}/weeklyreport-create?campusId=${selectedCampusId}`);
                              }}
                              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 active:scale-[0.98] text-slate-700 font-bold text-xs sm:text-sm border border-slate-200/90 shadow-2xs transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                              title={activeCamp?.startDate && getLocalDateString() < activeCamp.startDate ? "Cannot create reports before the camp starts" : ""}
                            >
                              <Sparkles className="w-4 h-4 text-violet-500" />
                              <span>Create Weekly Report</span>
                            </button>
                          )}
                        </div>

                        {/* Date Notice if camp is in future */}
                        {activeCamp?.startDate && getLocalDateString() < activeCamp.startDate && (
                          <div className="mb-6 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-700 text-xs font-semibold">
                            <Clock className="w-4 h-4 text-amber-500 shrink-0" />
                            <span>Camp starts on {formatAmericanDate(activeCamp.startDate)}. Report creation will unlock once camp begins.</span>
                          </div>
                        )}

                        {/* 3 Quick-Guide Feature Cards */}
                        <div className="w-full max-w-3xl pt-8 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-4 text-left">
                          <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50/60 border border-slate-100/90 hover:bg-slate-50 transition-colors">
                            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1865F2] flex items-center justify-center shrink-0">
                              <BookOpen className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                              <h5 className="text-xs font-bold text-slate-900">Curriculum & Topics</h5>
                              <p className="text-[11px] text-slate-500 leading-snug mt-0.5">Log daily lessons, coding projects, and skills practiced.</p>
                            </div>
                          </div>

                          <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50/60 border border-slate-100/90 hover:bg-slate-50 transition-colors">
                            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                              <Image className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                              <h5 className="text-xs font-bold text-slate-900">Photo Moments</h5>
                              <p className="text-[11px] text-slate-500 leading-snug mt-0.5">Attach classroom photos to highlight student engagement.</p>
                            </div>
                          </div>

                          <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50/60 border border-slate-100/90 hover:bg-slate-50 transition-colors">
                            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                              <Send className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                              <h5 className="text-xs font-bold text-slate-900">Parent Updates</h5>
                              <p className="text-[11px] text-slate-500 leading-snug mt-0.5">Publish reports for parents and monitor email read receipts.</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                        {classReports.map((act) => renderActivityCard(act))}
                      </div>
                    )}
                  </div>
                </div>
              );
            }

            // Level 2: Campus selected -> show camps
            if (selectedCampusId !== null) {
              if (classSubView === "taptime") {
                const currentCampusObj = (allowedCampuses || []).find(c => String(c.campus_id || c.id || c._id) === String(selectedCampusId)) || (campuses || []).find(c => String(c.campus_id || c.id || c._id) === String(selectedCampusId));
                const activeCampusName = currentCampusObj?.campus_name || currentCampusObj?.name || sessionStorage.getItem("activeCampusName") || "sammamish";
                return (
                  <div className="space-y-2 animate-in fade-in duration-200 relative z-10">
                    <TapTimeReport
                      activeCampusName={activeCampusName}
                      campusId={selectedCampusId}
                      startDate={tapTimeStartDate}
                      endDate={tapTimeEndDate}
                      externalSearchQuery={searchQuery}
                      selectedWeek={tapTimeSelectedWeek}
                      onSelectWeek={setTapTimeSelectedWeek}
                      onPeriodMetaChange={handleTapTimePeriodMetaChange}
                    />
                  </div>
                );
              }

              if (classSubView === "engagement") {
                return (
                  <div className="space-y-2 animate-in fade-in duration-200 relative z-10">
                    <EngagementSummary
                      campId={undefined}
                      campusId={selectedCampusId}
                      fromDate={fromDate}
                      toDate={toDate}
                    />
                  </div>
                );
              }
              return (
                <div className="space-y-3 animate-in fade-in duration-200 relative z-10 flex flex-col flex-1 min-h-0">
                  {/* Header: Tab Switcher & Date Range Picker */}
                  <div className="flex flex-wrap items-center justify-between gap-3 shrink-0 relative z-20">
                    {/* Tab Switcher (Active / Completed) */}
                    <div className="flex items-center bg-slate-100/90 p-1 rounded-2xl border border-slate-200/60 w-fit h-11 shadow-inner">
                      <button
                        type="button"
                        onClick={() => {
                          sessionStorage.setItem("activeCampTab", "live");
                          if (selectedCampusId) {
                            const name = sessionStorage.getItem("activeCampusName") || "campus";
                            const slug = slugify(name);
                            navigate(`/${slug}/${selectedCampusId}/campus/active`);
                          }
                        }}
                        className={`px-4.5 h-9 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                          activeCampTab === "live"
                            ? "bg-white text-[#1865F2] shadow-sm shadow-blue-500/10"
                            : "text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        Active
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          sessionStorage.setItem("activeCampTab", "finished");
                          if (selectedCampusId) {
                            const name = sessionStorage.getItem("activeCampusName") || "campus";
                            const slug = slugify(name);
                            navigate(`/${slug}/${selectedCampusId}/campus/completed`);
                          }
                        }}
                        className={`px-4.5 h-9 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                          activeCampTab === "finished"
                            ? "bg-white text-[#1865F2] shadow-sm shadow-blue-500/10"
                            : "text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        Completed
                      </button>
                    </div>

                    {/* Premium Date Range Picker with Quick Presets */}
                    <div className="flex flex-wrap items-center gap-2 bg-white border border-slate-200/90 rounded-2xl px-3 h-11 shadow-2xs hover:border-[#1865F2]/40 transition-all">
                      {/* Custom Presets Dropdown */}
                      <div className="relative pr-2 border-r border-slate-200/80" ref={presetDropdownRef}>
                        <button
                          type="button"
                          onClick={() => setIsPresetOpen((prev) => !prev)}
                          className={`flex items-center gap-2 px-2 py-1 rounded-xl transition-all cursor-pointer text-xs font-bold ${
                            isPresetOpen ? "bg-[#1865F2]/10 text-[#1865F2]" : "text-slate-700 hover:bg-slate-100/80 hover:text-[#1865F2]"
                          }`}
                          title="Choose date preset"
                        >
                          <div className="w-6.5 h-6.5 rounded-lg bg-[#1865F2]/10 text-[#1865F2] flex items-center justify-center shrink-0">
                            <Calendar className="w-3.5 h-3.5" />
                          </div>
                          <span className="font-extrabold whitespace-nowrap">
                            {presetLabels[currentCampDatePreset] || "Custom Range"}
                          </span>
                          <ChevronDown
                            className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
                              isPresetOpen ? "rotate-180 text-[#1865F2]" : ""
                            }`}
                          />
                        </button>

                        <AnimatePresence>
                          {isPresetOpen && (
                            <motion.div
                              initial={{ opacity: 0, y: 6, scale: 0.96 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={{ opacity: 0, y: 4, scale: 0.96 }}
                              transition={{ duration: 0.14, ease: "easeOut" }}
                              className="absolute left-0 top-full mt-2 w-48 bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200/90 shadow-xl shadow-slate-900/10 p-1.5 z-50 overflow-hidden"
                            >
                              <div className="px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-slate-400 select-none">
                                Quick Presets
                              </div>
                              <div className="space-y-0.5">
                                {PRESET_OPTIONS.map((opt) => {
                                  const isSelected = currentCampDatePreset === opt.value;
                                  return (
                                    <button
                                      key={opt.value}
                                      type="button"
                                      onClick={() => {
                                        handleDatePresetChange(opt.value);
                                        setIsPresetOpen(false);
                                      }}
                                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                                        isSelected
                                          ? "bg-[#1865F2]/10 text-[#1865F2] font-black"
                                          : "text-slate-700 hover:bg-slate-100/80 hover:text-slate-900"
                                      }`}
                                    >
                                      <div className="flex items-center gap-2">
                                        <span
                                          className={`w-1.5 h-1.5 rounded-full ${
                                            isSelected ? "bg-[#1865F2]" : "bg-transparent"
                                          }`}
                                        />
                                        <span>{opt.label}</span>
                                      </div>
                                      {isSelected && <Check className="w-3.5 h-3.5 text-[#1865F2] stroke-[2.5]" />}
                                    </button>
                                  );
                                })}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>

                      {/* Start Date Capsule */}
                      <div className="flex items-center gap-1.5 bg-slate-50/90 hover:bg-slate-100/80 focus-within:bg-white focus-within:ring-2 focus-within:ring-[#1865F2]/20 focus-within:border-[#1865F2]/50 border border-slate-200/80 rounded-xl px-2.5 h-8 transition-all">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 select-none">
                          From
                        </span>
                        <input
                          type="date"
                          value={fromDate}
                          onChange={(e) => setFromDate(e.target.value)}
                          className="text-xs font-bold text-slate-800 bg-transparent border-none outline-none focus:ring-0 p-0 cursor-pointer w-[110px]"
                          title="Start Date"
                        />
                      </div>

                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />

                      {/* End Date Capsule */}
                      <div className="flex items-center gap-1.5 bg-slate-50/90 hover:bg-slate-100/80 focus-within:bg-white focus-within:ring-2 focus-within:ring-[#1865F2]/20 focus-within:border-[#1865F2]/50 border border-slate-200/80 rounded-xl px-2.5 h-8 transition-all">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 select-none">
                          To
                        </span>
                        <input
                          type="date"
                          value={toDate}
                          min={fromDate || undefined}
                          onChange={(e) => setToDate(e.target.value)}
                          className="text-xs font-bold text-slate-800 bg-transparent border-none outline-none focus:ring-0 p-0 cursor-pointer w-[110px]"
                          title="End Date"
                        />
                      </div>

                      {/* Clear / Reset Button */}
                      {(fromDate || toDate) && (
                        <button
                          type="button"
                          onClick={() => {
                            setFromDate("");
                            setToDate("");
                          }}
                          className="text-xs font-bold text-slate-500 hover:text-rose-600 bg-slate-100 hover:bg-rose-50 px-2.5 h-8 rounded-xl transition-all cursor-pointer flex items-center gap-1 shrink-0 ml-0.5"
                          title="Clear Date Filter"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Reset</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Dedicated scrollable camps grid section */}
                  <div className="flex-1 overflow-y-auto max-h-[calc(100vh-175px)] pr-1.5 pb-2 mb-2 custom-scrollbar">
                    <CampList
                      selectedCampusId={selectedCampusId}
                      groupedClasses={groupedClasses}
                      searchQuery={searchQuery}
                      camps={camps}
                      activeCampTab={activeCampTab}
                      loadingGrouped={loadingGrouped}
                      currentUser={currentUser}
                      teachers={teachers}
                      bouncedEmails={bouncedEmails}
                      mappedCamps={mappedCamps}
                      fromDate={fromDate}
                      toDate={toDate}
                      setFromDate={setFromDate}
                      setToDate={setToDate}
                      navigate={navigate}
                      setSelectedClassId={setSelectedClassId}
                      setEditingClass={setEditingClass}
                      setShowClassModal={setShowClassModal}
                      setDialogState={setDialogState}
                      deleteCamp={deleteCamp}
                      setCampsRefreshTrigger={setCampsRefreshTrigger}
                      setAutoOpenTeacherSelect={setAutoOpenTeacherSelect}
                      formatDateRange={formatDateRange}
                    />
                  </div>
                </div>
              );
            }

            if (classSubView === "taptime") {
              const currentCampusObj = (allowedCampuses || []).find(c => String(c.campus_id || c.id || c._id) === String(selectedCampusId)) || (campuses || []).find(c => String(c.campus_id || c.id || c._id) === String(selectedCampusId));
              const activeCampusName = currentCampusObj?.campus_name || currentCampusObj?.name || sessionStorage.getItem("activeCampusName") || "sammamish";
              return (
                <div className="animate-in fade-in duration-200 relative z-10">
                  <TapTimeReport
                    activeCampusName={activeCampusName}
                    campusId={selectedCampusId}
                    startDate={tapTimeStartDate}
                    endDate={tapTimeEndDate}
                    externalSearchQuery={searchQuery}
                    selectedWeek={tapTimeSelectedWeek}
                    onSelectWeek={setTapTimeSelectedWeek}
                    onPeriodMetaChange={handleTapTimePeriodMetaChange}
                  />
                </div>
              );
            }

            if (classSubView === "engagement") {
              return (
                <div className="space-y-2 animate-in fade-in duration-200 relative z-10">
                  <EngagementSummary
                    campId={undefined}
                    campusId={undefined}
                    fromDate={fromDate}
                    toDate={toDate}
                  />
                </div>
              );
            }
            return (
              <CampusFolders
                allowedCampuses={allowedCampuses}
                searchQuery={searchQuery}
                storeLoading={isFetchingCampuses}
                currentUser={currentUser}
                users={users}
                mappedCamps={mappedCamps}
                bouncedEmails={bouncedEmails}
                navigate={navigate}
                setEditingCampus={setEditingCampus}
                setShowCampusModal={setShowCampusModal}
                setDialogState={setDialogState}
                deleteCampus={deleteCampus}
                handleOpenCampusModal={handleOpenCampusModal}
              />
            );
          }
          // Fallback default report listing if not viewMode === 'camp'
          if (filteredActivities.length === 0) {
            return (
              <Card className="text-center py-16 bg-white border border-slate-100 rounded-3xl shadow-sm shadow-slate-100/50">
                <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <h3 className="text-lg font-bold text-gray-900 mb-1">
                  No reports found
                </h3>
                <p className="text-xs text-gray-500 mb-5 max-w-xs mx-auto">
                  Create your first daily report to share classroom updates with
                  parents.
                </p>
                {selectedCampusId === null ? (
                  (currentUser?.role === "super_admin" || currentUser?.role === "special_admin") && (
                    <Button
                      variant="accent"
                      icon={Plus}
                      onClick={() => handleOpenCampusModal()}
                      className="mx-auto shadow-sm shadow-[#1865F2]/20 hover:scale-[1.02]"
                    >
                      New Campus
                    </Button>
                  )
                ) : (
                  currentUser?.role !== "teacher" && (
                    <Button
                      variant="accent"
                      icon={Plus}
                      onClick={handleOpenClassModal}
                      className="mx-auto shadow-sm shadow-[#1865F2]/20 hover:scale-[1.02]"
                    >
                      New Camp
                    </Button>
                  )
                )}
              </Card>
            );
          }

          return (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
              {filteredActivities.map((act) => renderActivityCard(act))}
            </div>
          );
        })()}
      </div>

      {/* Share Activity Modal */}
      <ShareActivityModal
        open={showShareModal}
        onClose={() => {
          setShowShareModal(false);
          setSharingActivity(null);
        }}
        sharingActivity={sharingActivity}
        allCampStudents={allCampStudents}
        modalParents={modalParents}
        triggerNotification={triggerNotification}
        setAllClassStudents={setAllClassStudents}
        isLoadingStudents={modalStudentsLoading}
        isSending={isReportSending(sharingActivity)}
        onSendInBackground={handleSendDailyReportInBackground}
        onSuccess={() => {
          if (sharingActivity) {
            fetchEmailStatus(sharingActivity.id);
          }
          setReportsRefreshTrigger((prev) => prev + 1);
        }}
      />

      <ShareWeeklyReportModal
        open={showShareWeeklyModal}
        onClose={() => {
          setShowShareWeeklyModal(false);
          setReportsRefreshTrigger((prev) => prev + 1);
        }}
        isSending={isWeeklyReportSending(weeklyReport?.weekly_report_id || weeklyReport?.id)}
        onSendInBackground={handleSendWeeklyReportInBackground}
        onSuccess={() => {
          setReportsRefreshTrigger((prev) => prev + 1);
        }}
        campId={selectedCampId}
        weeklyReportId={weeklyReport?.weekly_report_id || weeklyReport?.id}
        weeklyReport={weeklyReport}
        targetClass={camps.find((c) => String(c.id) === String(selectedCampId))}
        triggerNotification={triggerNotification}
      />



      {/* Custom Alert/Confirmation Modal */}
      <AlertConfirmModal
        open={dialogState.open}
        title={dialogState.title}
        message={dialogState.message}
        type={dialogState.type}
        confirmText={dialogState.confirmText}
        cancelText={dialogState.cancelText}
        onConfirm={dialogState.onConfirm}
        onCancel={() => setDialogState((prev) => ({ ...prev, open: false }))}
        isDanger={dialogState.isDanger}
        isLoading={dialogState.isLoading}
      />

      <Modal
        open={showWeeklyReportModal}
        onClose={() => setShowWeeklyReportModal(false)}
        title="Create Weekly Camp Report"
        subtitle={`Generate a weekly progress report for ${activeCamp?.name || "this camp"}.`}
        icon={Sparkles}
        size="full"
        headerRight={
          <div className="hidden sm:flex items-center gap-5 mr-3 bg-slate-50 border border-slate-150 p-1.5 px-3.5 rounded-xl">
            {/* Step 1: Overview */}
            <div className="flex items-center gap-2">
              <div className={`w-5.5 h-5.5 rounded-full flex items-center justify-center font-extrabold text-[9px] transition-all duration-300 ${
                weeklyReportStep === 1 
                  ? 'bg-blue-600 text-white shadow-sm' 
                  : weeklyReportStep > 1 
                    ? 'bg-emerald-500 text-white shadow-sm' 
                    : 'bg-white text-slate-400 border border-slate-200'
              }`}>
                {weeklyReportStep > 1 ? <Check className="w-3 h-3 stroke-[3.5]" /> : "1"}
              </div>
              <span className={`text-[9px] font-black uppercase tracking-wider transition-colors duration-300 ${weeklyReportStep === 1 ? 'text-blue-600' : weeklyReportStep > 1 ? 'text-emerald-600' : 'text-slate-400'}`}>Overview</span>
            </div>

            {/* Arrow */}
            <div className="w-1 h-1 border-t border-r border-slate-350 transform rotate-45" />

            {/* Step 2: Highlights */}
            <div className="flex items-center gap-2">
              <div className={`w-5.5 h-5.5 rounded-full flex items-center justify-center font-extrabold text-[9px] transition-all duration-300 ${
                weeklyReportStep === 2 
                  ? 'bg-blue-600 text-white shadow-sm' 
                  : weeklyReportStep > 2 
                    ? 'bg-emerald-500 text-white shadow-sm' 
                    : 'bg-white text-slate-400 border border-slate-200'
              }`}>
                {weeklyReportStep > 2 ? <Check className="w-3 h-3 stroke-[3.5]" /> : "2"}
              </div>
              <span className={`text-[9px] font-black uppercase tracking-wider transition-colors duration-300 ${weeklyReportStep === 2 ? 'text-blue-600' : weeklyReportStep > 2 ? 'text-emerald-600' : 'text-slate-400'}`}>Highlights</span>
            </div>

            {/* Arrow */}
            <div className="w-1 h-1 border-t border-r border-slate-350 transform rotate-45" />

            {/* Step 3: Moments */}
            <div className="flex items-center gap-2">
              <div className={`w-5.5 h-5.5 rounded-full flex items-center justify-center font-extrabold text-[9px] transition-all duration-300 ${
                weeklyReportStep === 3 
                  ? 'bg-blue-600 text-white shadow-sm' 
                  : 'bg-white text-slate-400 border border-slate-200'
              }`}>
                3
              </div>
              <span className={`text-[9px] font-black uppercase tracking-wider transition-colors duration-300 ${weeklyReportStep === 3 ? 'text-blue-600' : 'text-slate-400'}`}>Moments</span>
            </div>
          </div>
        }
      >
        <div className="space-y-5 text-left">
          {preparingWeeklyReport ? (
            <div className="py-6 space-y-4 animate-pulse">
              <div className="h-6 bg-slate-200 rounded w-1/3"></div>
              <div className="h-24 bg-slate-100 rounded-xl"></div>
              <div className="h-24 bg-slate-100 rounded-xl"></div>
            </div>
          ) : (
            <>
              {/* Step 1: Summary & Outlook */}
              {weeklyReportStep === 1 && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                  {/* Left Column - Text Areas */}
                  <div className="lg:col-span-2 space-y-6">
                    {/* Weekly Summary Card */}
                    <div className="bg-white border border-slate-100 rounded-3xl shadow-xl shadow-slate-100/40 p-6 space-y-4 relative overflow-hidden group">
                      
                      <div className="flex items-center justify-between border-b border-slate-50 pb-3">
                        <div>
                          <label className="block text-xs font-black uppercase tracking-wider text-slate-800">Weekly Summary</label>
                          <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Describe student learning progress and milestones</p>
                        </div>
                        <span className={`text-[10px] font-extrabold px-3 py-1 rounded-xl transition-all duration-300 shadow-3xs ${
                          weeklySummary?.length >= 1150 
                            ? 'text-red-600 bg-red-50 border border-red-100' 
                            : 'text-[#1865F2] bg-blue-50 border border-blue-100/50'
                        }`}>
                          {weeklySummary?.length || 0} / 1200 chars
                        </span>
                      </div>
                      <div>
                        <textarea
                          value={weeklySummary}
                          onChange={(e) => setWeeklySummary(e.target.value)}
                          maxLength={1200}
                          className="w-full px-4 py-3 bg-slate-50/40 border border-slate-200/80 focus:border-[#1865F2] focus:bg-white focus:outline-none transition-all text-xs font-semibold rounded-2xl text-slate-800 focus:ring-4 focus:ring-[#1865F2]/10 h-36 resize-none leading-relaxed placeholder-slate-400/80 shadow-3xs"
                          placeholder="This week, students embarked on an exciting learning journey..."
                        />
                      </div>
                    </div>

                    {/* What's Coming Next Week Card */}
                    <div className="bg-white border border-slate-100 rounded-3xl shadow-xl shadow-slate-100/40 p-6 space-y-4 relative overflow-hidden group">
                      
                      <div className="flex items-center justify-between border-b border-slate-50 pb-3">
                        <div>
                          <label className="block text-xs font-black uppercase tracking-wider text-slate-800">What's Coming Next Week (Optional)</label>
                          <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Outline next topics, logic structures, or projects</p>
                        </div>
                        <span className={`text-[10px] font-extrabold px-3 py-1 rounded-xl transition-all duration-300 shadow-3xs ${
                          weeklyWhatsComingNext?.length >= 470 
                            ? 'text-red-600 bg-red-50 border border-red-100' 
                            : 'text-indigo-600 bg-indigo-50 border border-indigo-100/50'
                        }`}>
                          {weeklyWhatsComingNext?.length || 0} / 500 chars
                        </span>
                      </div>
                      <div>
                        <textarea
                          value={weeklyWhatsComingNext}
                          onChange={(e) => setWeeklyWhatsComingNext(e.target.value)}
                          maxLength={500}
                          className="w-full px-4 py-3 bg-slate-50/40 border border-slate-200/80 focus:border-indigo-500 focus:bg-white focus:outline-none transition-all text-xs font-semibold rounded-2xl text-slate-800 focus:ring-4 focus:ring-indigo-500/10 h-20 resize-none leading-relaxed placeholder-slate-400/80 shadow-3xs"
                          placeholder="We will transition from basic syntax to conditional game logic..."
                        />
                      </div>
                    </div>

                    {/* Next Camp Date Section */}
                    <div className="bg-white border border-slate-100 rounded-3xl shadow-xl shadow-slate-100/40 p-6 relative overflow-hidden group">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <div className="p-2.5 bg-blue-50 text-[#1865F2] rounded-2xl shadow-3xs">
                            <Calendar className="w-4.5 h-4.5" />
                          </div>
                          <div>
                            <label className="block text-xs font-black uppercase tracking-wider text-slate-800">Next Camp Date (Optional)</label>
                            <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Select the scheduled date for the next camp session. Parents will be automatically notified.</p>
                          </div>
                        </div>
                        <div className="w-full sm:w-48 relative shrink-0">
                          <input
                            type="date"
                            value={weeklyNextCampDate}
                            onChange={(e) => setWeeklyNextCampDate(e.target.value)}
                            className="w-full px-4 py-2.5 bg-slate-50/60 border border-slate-200 focus:border-[#1865F2] focus:bg-white focus:outline-none transition-all text-xs font-bold rounded-xl text-slate-800 focus:ring-4 focus:ring-blue-500/10 h-10 cursor-pointer shadow-3xs"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Column - Side Panel (Daily Summaries Copier) */}
                  <div className="lg:col-span-1 space-y-6 h-fit">
                    {/* Daily Summaries Card */}
                    {dailySummaries && dailySummaries.length > 0 && (
                      <div className="bg-white border border-slate-100 rounded-3xl shadow-xl shadow-slate-100/40 p-6 space-y-4 relative">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50/20 rounded-full blur-2xl pointer-events-none" />
                        
                        <div className="flex items-center justify-between border-b border-slate-50 pb-3 relative z-20">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-650 shadow-3xs">
                              <Sparkles className="w-5 h-5" />
                            </div>
                            <div>
                              <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">Daily Summaries</h4>
                              <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Quick copy to summary</p>
                            </div>
                          </div>
                           <div className="flex items-center gap-2">
                            {/* Date Filter Dropdown */}
                            {dailySummaryUniqueDates.length > 0 && (
                              <div className="relative inline-flex items-center">
                                <button
                                   type="button"
                                   onClick={() => setDailySummaryDropdownOpen(!dailySummaryDropdownOpen)}
                                   className="relative pl-3.5 pr-7 py-1 text-[11px] font-black bg-white hover:bg-slate-50 border-2 border-[#1E2A38] text-[#1E2A38] rounded-full focus:outline-none cursor-pointer shadow-3xs text-left transition-all"
                                 >
                                  <span>
                                    {dailySummaryActiveDate === "All"
                                      ? "All Days"
                                      : (() => {
                                          try {
                                            const d = new Date(dailySummaryActiveDate + "T12:00:00");
                                            return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
                                          } catch {
                                            return dailySummaryActiveDate;
                                          }
                                        })()}
                                  </span>
                                  <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-[#1E2A38] text-[8px] font-black">
                                    ▼
                                  </div>
                                </button>

                                {dailySummaryDropdownOpen && (
                                  <>
                                    <div 
                                      className="fixed inset-0 z-40" 
                                      onClick={() => setDailySummaryDropdownOpen(false)}
                                    />
                                    <div className="absolute right-0 top-full mt-2 z-50 min-w-[150px] bg-[#1E2229] border border-slate-800 rounded-2xl p-2 shadow-2xl flex flex-col gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setDailySummaryActiveDate("All");
                                          setDailySummaryDropdownOpen(false);
                                        }}
                                        className={`flex items-center justify-start gap-2 px-3 py-2 text-xs font-black rounded-xl text-left transition-all w-full ${
                                          dailySummaryActiveDate === "All"
                                            ? "bg-[#D946EF] text-white shadow-md shadow-pink-500/20"
                                            : "text-white hover:bg-white/10"
                                        }`}
                                      >
                                        {dailySummaryActiveDate === "All" ? (
                                          <span className="text-white text-xs w-4 flex items-center justify-center font-black">✓</span>
                                        ) : (
                                          <span className="w-4" />
                                        )}
                                        <span>All Days</span>
                                      </button>
                                      {dailySummaryUniqueDates.map((dStr) => (
                                        <button
                                          key={dStr}
                                          type="button"
                                          onClick={() => {
                                            setDailySummaryActiveDate(dStr);
                                            setDailySummaryDropdownOpen(false);
                                          }}
                                          className={`flex items-center justify-start gap-2 px-3 py-2 text-xs font-black rounded-xl text-left transition-all w-full ${
                                            dailySummaryActiveDate === dStr
                                              ? "bg-[#D946EF] text-white shadow-md shadow-pink-500/20"
                                              : "text-white hover:bg-white/10"
                                          }`}
                                        >
                                          {dailySummaryActiveDate === dStr ? (
                                            <span className="text-white text-xs w-4 flex items-center justify-center font-black">✓</span>
                                          ) : (
                                            <span className="w-4" />
                                          )}
                                          <span>
                                            {(() => {
                                              try {
                                                const d = new Date(dStr + "T12:00:00");
                                                return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
                                              } catch {
                                                return dStr;
                                              }
                                            })()}
                                          </span>
                                        </button>
                                      ))}
                                    </div>
                                  </>
                                )}
                              </div>
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                const allText = filteredDailySummaries
                                  .map((s) => `• ${s.subject}: ${s.what_we_learned}`)
                                  .join("\n\n");
                                navigator.clipboard.writeText(allText);
                                triggerNotification("Copied all daily summaries to clipboard!", "success");
                              }}
                              className="flex items-center gap-1.5 px-3 py-2 bg-[#1865F2] hover:bg-[#2563eb] active:scale-95 text-white text-[10.5px] font-black rounded-xl transition-all shadow-md shadow-blue-500/10 cursor-pointer shrink-0"
                            >
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy All</span>
                            </button>
                          </div>
                        </div>
                        
                        <div className="space-y-4 max-h-[380px] overflow-y-auto scrollbar-thin relative z-10 pr-1">
                          {filteredDailySummaries.map((s, idx) => {
                            const colors = [
                              { border: "border-l-blue-500", bg: "bg-blue-50/15", text: "text-blue-600", pillBg: "bg-blue-50" },
                              { border: "border-l-emerald-500", bg: "bg-emerald-50/15", text: "text-emerald-600", pillBg: "bg-emerald-50" },
                              { border: "border-l-indigo-500", bg: "bg-indigo-50/15", text: "text-indigo-600", pillBg: "bg-indigo-50" },
                              { border: "border-l-pink-500", bg: "bg-pink-50/15", text: "text-pink-600", pillBg: "bg-pink-50" },
                              { border: "border-l-amber-500", bg: "bg-amber-50/15", text: "text-amber-600", pillBg: "bg-amber-50" }
                            ];
                            const cScheme = colors[idx % colors.length];
                            return (
                              <div key={idx} className={`p-4 ${cScheme.bg} rounded-2xl border border-slate-100 space-y-3.5 text-left hover:border-slate-200 hover:shadow-xs transition-all duration-200 group relative`}>
                                <div className="flex items-center justify-between">
                                  <span className={`text-[9px] font-black uppercase tracking-wider ${cScheme.text} ${cScheme.pillBg} px-2.5 py-0.5 rounded-lg border border-slate-100/30 shadow-3xs`}>
                                    {(() => {
                                      try {
                                        const parts = s.date.split("-");
                                        if (parts.length === 3) {
                                          const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
                                          return `${months[parseInt(parts[1], 10) - 1]} ${parseInt(parts[2], 10)}`;
                                        }
                                      } catch {
                                        // Fallback
                                      }
                                      return s.date;
                                    })()}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const dayText = `• ${s.subject}: ${s.what_we_learned}`;
                                      navigator.clipboard.writeText(dayText);
                                      triggerNotification(`Copied daily summary for ${s.subject} to clipboard!`, "success");
                                    }}
                                    className="flex items-center gap-1 text-[9.5px] font-black text-slate-500 hover:text-[#1865F2] bg-white hover:bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-[#1865F2]/30 shadow-3xs transition-all cursor-pointer"
                                  >
                                    <Copy className="w-3 h-3" />
                                    <span>Copy Text</span>
                                  </button>
                                </div>
                                <div className="space-y-1">
                                  <h5 className="text-[11px] font-black text-slate-800 leading-tight">{s.subject}</h5>
                                  <p className="text-[10px] text-slate-500 font-semibold leading-relaxed line-clamp-3 group-hover:line-clamp-none transition-all duration-300">{s.what_we_learned}</p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Step 2: Highlights Selector */}
              {weeklyReportStep === 2 && (
                <div className="space-y-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between pb-1 relative z-20">
                    <div className="flex items-center gap-3 flex-wrap">
                      <label className="block text-xs font-black uppercase tracking-wider text-slate-700">Include Daily Highlights (Must choose at least {Math.min(3, availableHighlights.length)})</label>
                      <span className="text-[10px] font-bold text-slate-400 mr-2">
                        ({selectedHighlights.length} selected)
                      </span>
                      {visibleHighlights.length > 0 && (
                        <button
                          type="button"
                          onClick={handleToggleSelectAllHighlights}
                          className="px-2.5 py-1 text-[10px] font-extrabold text-[#1865F2] hover:bg-[#1865F2]/5 rounded-lg border border-[#1865F2]/25 transition-all cursor-pointer"
                        >
                          {areAllHighlightsChecked ? "Deselect All" : "Select All"}
                        </button>
                      )}
                      {/* Date Filter Dropdown */}
                      {weeklyReportUniqueDates.length > 0 && (
                        <div className="relative inline-flex items-center">
                          <button
                            type="button"
                            onClick={() => setWeeklyReportStep2DropdownOpen(!weeklyReportStep2DropdownOpen)}
                            className="relative pl-3.5 pr-7 py-1 text-[11px] font-black bg-white hover:bg-slate-50 border-2 border-[#1E2A38] text-[#1E2A38] rounded-full focus:outline-none cursor-pointer shadow-3xs text-left transition-all"
                          >
                            <span>
                              {weeklyReportStep2ActiveDate === "All"
                                ? "All Days"
                                : (() => {
                                    try {
                                      const d = new Date(weeklyReportStep2ActiveDate + "T12:00:00");
                                      return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
                                    } catch {
                                      return weeklyReportStep2ActiveDate;
                                    }
                                  })()}
                            </span>
                            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-[#1E2A38] text-[8px] font-black">
                              ▼
                            </div>
                          </button>

                          {weeklyReportStep2DropdownOpen && (
                            <>
                              <div 
                                className="fixed inset-0 z-40" 
                                onClick={() => setWeeklyReportStep2DropdownOpen(false)}
                              />
                              <div className="absolute right-0 top-full mt-2 z-50 min-w-[160px] bg-[#1E2229] border border-slate-800 rounded-2xl p-2 shadow-2xl flex flex-col gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setWeeklyReportStep2ActiveDate("All");
                                    setWeeklyReportStep2DropdownOpen(false);
                                  }}
                                  className={`flex items-center gap-2 px-3 py-2 text-xs font-black rounded-xl text-left transition-all ${
                                    weeklyReportStep2ActiveDate === "All"
                                      ? "bg-[#D946EF] text-white shadow-md shadow-pink-500/20"
                                      : "text-white hover:bg-white/10"
                                  }`}
                                >
                                  {weeklyReportStep2ActiveDate === "All" ? (
                                    <span className="text-white text-xs w-4 flex items-center justify-center font-black">✓</span>
                                  ) : (
                                    <span className="w-4" />
                                  )}
                                  <span>All Days</span>
                                </button>
                                {weeklyReportUniqueDates.map((dateVal) => {
                                  const isSelected = weeklyReportStep2ActiveDate === dateVal;
                                  const friendly = (() => {
                                    try {
                                      const d = new Date(dateVal + "T12:00:00");
                                      return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
                                    } catch {
                                      return dateVal;
                                    }
                                  })();
                                  return (
                                    <button
                                      key={dateVal}
                                      type="button"
                                      onClick={() => {
                                        setWeeklyReportStep2ActiveDate(dateVal);
                                        setWeeklyReportStep2DropdownOpen(false);
                                      }}
                                      className={`flex items-center gap-2 px-3 py-2 text-xs font-black rounded-xl text-left transition-all ${
                                        isSelected
                                          ? "bg-[#D946EF] text-white shadow-md shadow-pink-500/20"
                                          : "text-white hover:bg-white/10"
                                      }`}
                                    >
                                      {isSelected ? (
                                        <span className="text-white text-xs w-4 flex items-center justify-center font-black">✓</span>
                                      ) : (
                                        <span className="w-4" />
                                      )}
                                      <span>{friendly}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {availableHighlights.length === 0 ? (
                    <p className="text-xs text-slate-400 italic bg-slate-50 border border-slate-150 p-3 rounded-xl">No daily highlights found for this camp.</p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 max-h-[60vh] overflow-y-auto border border-slate-150 p-3.5 rounded-xl bg-slate-50/50">
                      {availableHighlights
                        .filter(hl => hl && (weeklyReportStep2ActiveDate === "All" || (hl.date && normalizeDate(hl.date) === normalizeDate(weeklyReportStep2ActiveDate))))
                        .map((hl, index) => {
                          const isChecked = selectedHighlights.some(
                            item => item && item.date === hl.date && item.time === hl.time && item.subject === hl.subject
                          );
                          return (
                            <div
                              key={`${hl.date}-${hl.time || ""}-${hl.subject}-${index}`}
                              onClick={() => {
                                if (isChecked) {
                                  setSelectedHighlights(
                                    selectedHighlights.filter(
                                      item => !(item && item.date === hl.date && item.time === hl.time && item.subject === hl.subject)
                                    )
                                  );
                                } else {
                                  setSelectedHighlights([...selectedHighlights, hl]);
                                }
                              }}
                              className={`flex items-start gap-3.5 p-4 rounded-2xl border transition-all duration-200 cursor-pointer ${
                                isChecked
                                  ? "bg-[#1865F2]/[0.02] border-[#1865F2] ring-1 ring-[#1865F2]/20 shadow-md shadow-[#1865F2]/5"
                                  : "bg-white border-slate-200 hover:border-slate-350 hover:shadow-sm"
                              }`}
                            >
                              {/* Custom Checkbox */}
                              <div className="flex items-center justify-center mt-1 shrink-0">
                                <div className={`w-[18px] h-[18px] rounded-md border flex items-center justify-center transition-all ${
                                  isChecked 
                                    ? "bg-[#1865F2] border-[#1865F2] text-white" 
                                    : "border-slate-300 bg-white"
                                }`}>
                                  {isChecked && (
                                    <svg className="w-3.5 h-3.5 text-white stroke-[3.5]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                    </svg>
                                  )}
                                </div>
                              </div>

                              {/* Content Area */}
                              <div className="flex-1 min-w-0 space-y-3">
                                {/* Header: Date / Time & Subject */}
                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-100 pb-2">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-extrabold text-[#1865F2] text-[10.5px] bg-[#1865F2]/6 px-2 py-0.5 rounded-md tracking-tight">
                                      {hl.date && hl.date.includes("-") ? `${hl.date.split("-")[1]}-${hl.date.split("-")[2]}-${hl.date.split("-")[0]}` : hl.date}
                                    </span>
                                    {hl.time && (
                                      <span className="text-slate-450 text-[10px] font-bold bg-slate-100 px-2 py-0.5 rounded-md">
                                        {hl.time}
                                      </span>
                                    )}
                                  </div>
                                  <h4 className="font-black text-slate-800 text-[12px] truncate max-w-[200px]">
                                    {hl.subject}
                                  </h4>
                                </div>

                                {/* Educator Insight (Highest priority in content body) */}
                                {hl.insight && (
                                  <div className="bg-[#FFFDF5] border-l-3 border-[#F59E0B] p-2.5 rounded-r-xl text-[10.5px]">
                                    <span className="font-black text-[#B45309] block text-[9px] uppercase tracking-wider mb-1">Insight</span>
                                    <p className="text-slate-700 font-semibold italic leading-relaxed">
                                      {hl.insight}
                                    </p>
                                  </div>
                                )}

                                {/* What We Learned (Secondary details, smaller font) */}
                                {hl.learned && (
                                  <div className="bg-slate-50/80 px-2.5 py-2 rounded-xl border border-slate-100 text-slate-600 text-[10px] leading-relaxed">
                                    <span className="font-bold text-slate-700 mr-1.5">What we learned:</span>
                                    {hl.learned}
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      {availableHighlights.filter(hl => hl && hl.date && (weeklyReportStep2ActiveDate === "All" || normalizeDate(hl.date) === normalizeDate(weeklyReportStep2ActiveDate))).length === 0 && (
                        <p className="md:col-span-2 text-xs text-slate-400 italic text-center p-6 bg-white border border-slate-150 rounded-xl">No highlights match the selected date filter.</p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Step 3: Photo Gallery Selector */}
              {weeklyReportStep === 3 && (
                <div className="space-y-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between pb-1">
                    <div className="flex items-center gap-3 flex-wrap">
                      <label className="block text-xs font-black uppercase tracking-wider text-slate-700">Select Gallery Moments (Must choose at least {Math.min(3, availableMoments.length)})</label>
                      <span className="text-[10px] font-bold text-slate-400 mr-2">
                        ({selectedMoments.length} selected)
                      </span>
                      {visibleMoments.length > 0 && (
                        <button
                          type="button"
                          onClick={handleToggleSelectAllMoments}
                          className="px-2.5 py-1 text-[10px] font-extrabold text-[#1865F2] hover:bg-[#1865F2]/5 rounded-lg border border-[#1865F2]/25 transition-all cursor-pointer"
                        >
                          {areAllMomentsChecked ? "Deselect All" : "Select All"}
                        </button>
                      )}
                      {/* Date Filter Dropdown */}
                      {weeklyReportUniqueDates.length > 0 && (
                        <div className="relative inline-flex items-center">
                          <button
                            type="button"
                            onClick={() => setWeeklyReportStep3DropdownOpen(!weeklyReportStep3DropdownOpen)}
                            className="relative pl-3.5 pr-7 py-1 text-[11px] font-black bg-white hover:bg-slate-50 border-2 border-[#1E2A38] text-[#1E2A38] rounded-full focus:outline-none cursor-pointer shadow-3xs text-left transition-all"
                          >
                            <span>
                              {weeklyReportStep3ActiveDate === "All"
                                ? "All Days"
                                : (() => {
                                    try {
                                      const d = new Date(weeklyReportStep3ActiveDate + "T12:00:00");
                                      return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
                                    } catch {
                                      return weeklyReportStep3ActiveDate;
                                    }
                                  })()}
                            </span>
                            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-[#1E2A38] text-[8px] font-black">
                              ▼
                            </div>
                          </button>

                          {weeklyReportStep3DropdownOpen && (
                            <>
                              <div 
                                className="fixed inset-0 z-40" 
                                onClick={() => setWeeklyReportStep3DropdownOpen(false)}
                              />
                              <div className="absolute right-0 top-full mt-2 z-50 min-w-[160px] bg-[#1E2229] border border-slate-800 rounded-2xl p-2 shadow-2xl flex flex-col gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setWeeklyReportStep3ActiveDate("All");
                                    setWeeklyReportStep3DropdownOpen(false);
                                  }}
                                  className={`flex items-center gap-2 px-3 py-2 text-xs font-black rounded-xl text-left transition-all ${
                                    weeklyReportStep3ActiveDate === "All"
                                      ? "bg-[#D946EF] text-white shadow-md shadow-pink-500/20"
                                      : "text-white hover:bg-white/10"
                                  }`}
                                >
                                  {weeklyReportStep3ActiveDate === "All" ? (
                                    <span className="text-white text-xs w-4 flex items-center justify-center font-black">✓</span>
                                  ) : (
                                    <span className="w-4" />
                                  )}
                                  <span>All Days</span>
                                </button>
                                {weeklyReportUniqueDates.map((dateVal) => {
                                  const isSelected = weeklyReportStep3ActiveDate === dateVal;
                                  const friendly = (() => {
                                    try {
                                      const d = new Date(dateVal + "T12:00:00");
                                      return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
                                    } catch {
                                      return dateVal;
                                    }
                                  })();
                                  return (
                                    <button
                                      key={dateVal}
                                      type="button"
                                      onClick={() => {
                                        setWeeklyReportStep3ActiveDate(dateVal);
                                        setWeeklyReportStep3DropdownOpen(false);
                                      }}
                                      className={`flex items-center gap-2 px-3 py-2 text-xs font-black rounded-xl text-left transition-all ${
                                        isSelected
                                          ? "bg-[#D946EF] text-white shadow-md shadow-pink-500/20"
                                          : "text-white hover:bg-white/10"
                                      }`}
                                    >
                                      {isSelected ? (
                                        <span className="text-white text-xs w-4 flex items-center justify-center font-black">✓</span>
                                      ) : (
                                        <span className="w-4" />
                                      )}
                                      <span>{friendly}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {availableMoments.length === 0 ? (
                    <p className="text-xs text-slate-400 italic bg-slate-50 border border-slate-150 p-3 rounded-xl">No moments/photos found in this camp's reports.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-h-[60vh] overflow-y-auto border border-slate-150 p-3 rounded-xl bg-slate-50/50">
                      {availableMoments
                        .filter(mom => mom && mom.date && (weeklyReportStep3ActiveDate === "All" || normalizeDate(mom.date) === normalizeDate(weeklyReportStep3ActiveDate)))
                        .map((mom, index) => {
                          const isChecked = selectedMoments.some(item => item.image_url === mom.image_url);
                          return (
                            <div 
                              key={index} 
                              onClick={() => {
                                if (isChecked) {
                                  setSelectedMoments(selectedMoments.filter(item => item.image_url !== mom.image_url));
                                } else {
                                  setSelectedMoments([...selectedMoments, mom]);
                                }
                              }}
                              className={`relative group cursor-pointer border rounded-2xl overflow-hidden aspect-video transition-all duration-200 shadow-sm ${
                                isChecked
                                  ? "border-[#1865F2] ring-2 ring-[#1865F2]/20"
                                  : "border-slate-200 hover:border-slate-350 hover:shadow-md"
                              }`}
                            >
                              <img src={mom.image_url} alt={mom.caption} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
                              
                              {/* Selection overlay (dimmer on hover if unchecked, solid checkmark) */}
                              <div className="absolute inset-0 bg-black/10 group-hover:bg-black/25 transition-all duration-200" />

                              {/* Custom Styled Checkbox Tag */}
                              <div className="absolute top-3 left-3 z-10">
                                <div className={`w-[18px] h-[18px] rounded-md border flex items-center justify-center transition-all ${
                                  isChecked 
                                    ? "bg-[#1865F2] border-[#1865F2] text-white" 
                                    : "border-white/50 bg-black/30 backdrop-blur-[2px] text-transparent"
                                }`}>
                                  {isChecked && (
                                    <svg className="w-3 h-3 text-white stroke-[3.5]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                    </svg>
                                  )}
                                </div>
                              </div>

                              {/* Preview Action Button */}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  setPreviewImageUrl(mom.image_url);
                                }}
                                className="absolute top-2.5 right-2.5 z-20 w-7 h-7 rounded-full bg-black/40 hover:bg-black/70 text-white flex items-center justify-center backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity duration-200 shadow-sm"
                                title="Preview Image"
                              >
                                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                              </button>

                              {/* Caption Title */}
                              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent text-[10px] text-white p-3 pt-7 truncate text-left font-bold transition-all duration-200">
                                {mom.caption}
                              </div>
                            </div>
                          );
                        })}
                      {availableMoments.filter(mom => mom && mom.date && (weeklyReportStep3ActiveDate === "All" || normalizeDate(mom.date) === normalizeDate(weeklyReportStep3ActiveDate))).length === 0 && (
                        <div className="col-span-3 text-xs text-slate-400 italic text-center p-6 bg-white border border-slate-150 rounded-xl">No moments match the selected date filter.</div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* Navigation Controls / Actions */}
          <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100">
            <div>
              {weeklyReportStep > 1 && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setWeeklyReportStep(prev => prev - 1)}
                  className="!rounded-xl px-4 font-bold text-slate-655"
                  disabled={preparingWeeklyReport}
                >
                  Back
                </Button>
              )}
            </div>

            <div className="flex items-center gap-3">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setShowWeeklyReportModal(false)}
                className="!rounded-xl px-4 font-bold text-slate-500 hover:bg-slate-50"
                disabled={isCreatingWeeklyReport}
              >
                Cancel
              </Button>

              {weeklyReportStep < 3 ? (
                <Button
                  variant="accent"
                  size="sm"
                  onClick={() => setWeeklyReportStep(prev => prev + 1)}
                  className="!rounded-xl px-5 font-black"
                  disabled={
                    preparingWeeklyReport || 
                    (weeklyReportStep === 1 && !weeklySummary.trim()) ||
                    (weeklyReportStep === 2 && selectedHighlights.length < Math.min(3, availableHighlights.length))
                  }
                >
                  Next
                </Button>
              ) : (
                <Button
                  variant="accent"
                  size="sm"
                  onClick={handleCreateWeeklyReport}
                  className="!rounded-xl px-4 font-black shadow-md shadow-[#1865F2]/10"
                  isLoading={isCreatingWeeklyReport}
                  disabled={preparingWeeklyReport || selectedMoments.length < Math.min(3, availableMoments.length)}
                >
                  {weeklyReport ? "Update Weekly Report" : "Generate Weekly Report"}
                </Button>
              )}
            </div>
          </div>
        </div>
      </Modal>



      {/* Admins List Modal */}
      <Modal
        open={showAdminsModal}
        onClose={() => setShowAdminsModal(false)}
        title="Campus Administrators"
        subtitle="Overview of all registered administrators and their current campus assignments."
        icon={Users}
        size="2xl"
      >
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-2xl border border-slate-150 shadow-3xs bg-white/70 backdrop-blur-md">
            <table className="w-full text-left border-collapse border border-gray-200">
              <thead>
                <tr className="bg-slate-50/75 border-b border-slate-150 text-[10px] font-black text-slate-400 uppercase tracking-wider">
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Assigned Campus</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {(users || [])
                  .filter(u => u.role === "admin" || u.role === "sub_director" || u.role === "special_admin" || u.role === "director" || u.role === "group_admin")
                  .map((u) => {
                    const cids = u.campusIds || u.campus_ids || (u.campusId || u.campus_id ? [String(u.campusId || u.campus_id)] : []);
                    const assignedCampName = cids.includes('all')
                      ? 'All Campuses'
                      : cids.map(id => campuses.find(c => String(c.id || c.campus_id) === String(id))?.campus_name || campuses.find(c => String(c.id || c.campus_id) === String(id))?.name).filter(Boolean).join(', ') || 'Not Assigned';
                    
                    const roleLabel = u.role === 'super_admin' ? 'Super Admin' :
                                      u.role === 'special_admin' ? 'Special Admin' :
                                      u.role === 'director' || u.role === 'group_admin' ? 'Director' :
                                      u.role === 'sub_director' || u.role === 'admin' ? 'Sub Director' : 'Admin';
                    
                    const roleBadgeClass = u.role === 'super_admin' ? 'bg-indigo-50 border-indigo-100/80 text-indigo-750' :
                                           u.role === 'special_admin' ? 'bg-indigo-50 border-indigo-100/80 text-indigo-750' :
                                           u.role === 'director' || u.role === 'group_admin' ? 'bg-teal-50 border-teal-100/80 text-teal-750' :
                                           'bg-blue-50 border-blue-100/80 text-blue-750';

                    return (
                      <tr key={u.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="py-3.5 px-4 font-bold text-slate-800">{u.name}</td>
                        <td className="py-3.5 px-4 font-semibold text-slate-500">{u.email}</td>
                        <td className="py-3.5 px-4">
                          <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-black border uppercase tracking-wider ${roleBadgeClass}`}>
                            {roleLabel}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`text-[12px] font-bold ${assignedCampName === 'Not Assigned' ? 'text-slate-400' : 'text-slate-700'}`}>
                            {assignedCampName}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {assignedCampName !== 'Not Assigned' && assignedCampName !== 'All Campuses' && (
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    await updateUser(u.id, {
                                      ...u,
                                      campusIds: []
                                    });
                                    triggerNotification("Campus unassigned successfully", "success");
                                  } catch (err) {
                                    alert(err.message || "Failed to unassign campus");
                                  }
                                }}
                                className="text-[10px] font-black text-blue-600 hover:text-blue-800 hover:bg-blue-50 px-2.5 py-1.5 rounded-lg border border-blue-100/40 cursor-pointer transition-colors"
                              >
                                Unassign
                              </button>
                            )}
                            {String(u.id) !== String(currentUser?.id) && (
                              <button
                                type="button"
                                onClick={async () => {
                                  if (window.confirm(`Are you sure you want to delete admin "${u.name}"?`)) {
                                    try {
                                      await deleteUser(u.id);
                                      triggerNotification("Administrator deleted successfully", "success");
                                    } catch (err) {
                                      alert(err.message || "Failed to delete administrator");
                                    }
                                  }
                                }}
                                className="text-[10px] font-black text-red-500 hover:text-red-750 hover:bg-red-50/50 px-2.5 py-1.5 rounded-lg border border-red-100/40 cursor-pointer transition-colors"
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
          <div className="flex justify-end pt-3">
            <Button
              type="button"
              onClick={() => setShowAdminsModal(false)}
              className="px-6 h-10 font-bold rounded-xl"
            >
              Close
            </Button>
          </div>
        </div>
      </Modal>

      {/* Create Camp Modal */}
      <CampModal
        open={showClassModal}
        onClose={() => {
          setShowClassModal(false);
          setEditingClass(null);
          setAutoOpenTeacherSelect(false);
        }}
        editingCamp={editingCamp}
        defaultCampusId={selectedCampusId}
        onOpenCampusModal={handleOpenCampusModal}
        autoOpenTeacherSelect={autoOpenTeacherSelect}
        onSuccess={() => {
          setCampsRefreshTrigger((prev) => prev + 1);
          useDataStore.getState().fetchCamps();
        }}
      />

      {/* Create/Edit Campus Modal */}
      <CampusModal
        open={showCampusModal}
        onClose={() => {
          setShowCampusModal(false);
          setEditingCampus(null);
          setCampusModalSuccessCallback(null);
        }}
        editingCampus={editingCampus}
        setCampCampusId={(id) => {
          if (campusModalSuccessCallback) {
            campusModalSuccessCallback(id);
          }
        }}
      />

      <AssignStudentModal
        open={showStudentModal}
        onClose={() => {
          setShowStudentModal(false);
          setSvRefreshTrigger((prev) => prev + 1);
        }}
        selectedCampId={selectedCampId}
        sharingActivity={sharingActivity}
        campusId={selectedCampusId}
      />

      <StudentAddModal
        showModal={showStudentEditModal}
        setShowModal={(val) => {
          setShowStudentEditModal(val);
          if (!val) {
            setSvRefreshTrigger((prev) => prev + 1);
          }
        }}
        editingStudent={editingStudent}
        setEditingStudent={setEditingStudent}
        formatDateRange={formatDateRange}
        campusId={selectedCampusId}
      />

      {previewImageUrl && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 backdrop-blur-md transition-opacity animate-fade-in">
          <button
            type="button"
            onClick={() => setPreviewImageUrl(null)}
            className="absolute top-4 right-4 z-[110] p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-all cursor-pointer border border-white/20"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          <div 
            className="fixed inset-0 cursor-zoom-out" 
            onClick={() => setPreviewImageUrl(null)}
          />
          <div className="relative max-w-[90vw] max-h-[90vh] z-[105] rounded-2xl overflow-hidden shadow-2xl">
            <img src={previewImageUrl} alt="Preview" className="max-w-[90vw] max-h-[85vh] object-contain rounded-2xl" />
          </div>
        </div>
      )}

      {/* Download Options Modal */}
      {downloadModalActivity && (
        <DownloadReportModal
          activity={downloadModalActivity}
          onClose={() => setDownloadModalActivity(null)}
        />
      )}

      {/* Student Transfer / Camp Change Modal */}
      <StudentEnrollModal
        showModal={transferStudentState.show}
        setShowModal={(val) => {
          if (!val) setTransferStudentState({ show: false, student: null, camp: null, enrollmentId: null });
        }}
        triggerNotification={(msg, type) => triggerNotification && triggerNotification(msg, type)}
        initialStudent={transferStudentState.student}
        initialCamp={transferStudentState.camp}
        initialEnrollmentId={transferStudentState.enrollmentId}
        campusId={campusId || selectedCampusId || activeCamp?.campus_id || activeCamp?.campusId}
        campusName={sessionStorage.getItem('activeCampusName') || ''}
        mode="transfer"
        fetchStudents={async () => {
          fetchCampWorkspaceStudents();
          await useDataStore.getState().fetchCamps();
        }}
      />

      {/* Bottom Right Floating Background Email Sending Widget */}
      <div className="fixed bottom-5 right-5 z-[9999] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)] sm:w-96 pointer-events-none select-none">
        <AnimatePresence>
          {Object.values(bgSendingTasks).map((task) => {
            const isSending = task.status === "sending";
            const isSuccess = task.status === "success";
            const isError = task.status === "error";

            return (
              <motion.div
                key={task.id}
                initial={{ opacity: 0, y: 30, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 20, scale: 0.9 }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                className={`pointer-events-auto relative overflow-hidden rounded-2xl border p-4 shadow-xl backdrop-blur-md transition-all ${
                  isSending
                    ? "bg-white/95 border-blue-200 shadow-blue-500/10 text-slate-800"
                    : isSuccess
                      ? "bg-white/95 border-emerald-200 shadow-emerald-500/10 text-slate-800"
                      : "bg-white/95 border-rose-200 shadow-rose-500/10 text-slate-800"
                }`}
              >
                {/* Top accent line */}
                <div
                  className={`absolute top-0 left-0 right-0 h-1 ${
                    isSending
                      ? "bg-gradient-to-r from-[#1865F2] via-blue-400 to-[#1865F2] animate-pulse"
                      : isSuccess
                        ? "bg-emerald-500"
                        : "bg-rose-500"
                  }`}
                />

                <div className="flex items-start gap-3">
                  {/* Status Icon */}
                  <div className="shrink-0 mt-0.5">
                    {isSending && (
                      <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 text-[#1865F2]">
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
                          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#1865F2]" />
                        </span>
                      </div>
                    )}
                    {isSuccess && (
                      <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600">
                        <CheckCircle className="w-5 h-5" />
                      </div>
                    )}
                    {isError && (
                      <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-rose-50 border border-rose-100 text-rose-600">
                        <AlertCircle className="w-5 h-5" />
                      </div>
                    )}
                  </div>

                  {/* Body Content */}
                  <div className="flex-1 min-w-0 pr-2">
                    <div className="flex items-center justify-between gap-1">
                      <h4 className="text-xs font-black tracking-tight text-slate-900 truncate">
                        {isSending
                          ? "Sending Report in Background"
                          : isSuccess
                            ? "Report Sent Successfully!"
                            : "Failed to Send Report"}
                      </h4>
                      <button
                        type="button"
                        onClick={() => {
                          setBgSendingTasks((prev) => {
                            const next = { ...prev };
                            delete next[task.id];
                            return next;
                          });
                        }}
                        className="text-slate-400 hover:text-slate-600 p-0.5 rounded transition-colors cursor-pointer"
                        title="Dismiss"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <p className="text-[11px] font-semibold text-slate-700 truncate mt-0.5">
                      {task.title}
                    </p>

                    <div className="flex items-center gap-1.5 flex-wrap mt-1.5 text-[10px] text-slate-500 font-bold">
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                        {task.campName}
                      </span>
                      {task.date && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                          {formatDateToMdY(task.date)}
                        </span>
                      )}
                      {task.studentsCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-blue-50 text-[#1865F2] font-black">
                          {task.studentsCount} {task.studentsCount === 1 ? "Parent" : "Parents"}
                        </span>
                      )}
                    </div>

                    {isSending && (
                      <div className="mt-2.5 space-y-1">
                        <div className="relative w-full h-1 bg-slate-100 rounded-full overflow-hidden">
                          <motion.div
                            animate={{ x: ["-100%", "200%"] }}
                            transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
                            className="w-1/2 h-full bg-gradient-to-r from-blue-400 via-[#1865F2] to-cyan-400 rounded-full"
                          />
                        </div>
                        <p className="text-[9.5px] font-medium text-slate-400">
                          Emails are delivering. You can continue working freely.
                        </p>
                      </div>
                    )}

                    {isSuccess && (
                      <p className="text-[10px] font-medium text-emerald-600 mt-1">
                        All parent notifications delivered to inboxes.
                      </p>
                    )}

                    {isError && (
                      <p className="text-[10px] font-medium text-rose-600 mt-1">
                        {task.errorMsg || "An error occurred while sending. Please try again."}
                      </p>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

function DownloadReportModal({ activity, onClose }) {
  if (!activity) return null;

  const images = activity.images || (activity.gallery_photos ? activity.gallery_photos.map((p) => p.image_url || p.url || p) : []);
  const campIdToUse = activity.campId || activity.camp_id || "";
  const reportDate = activity.date || activity.report_date;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-slate-955/80 backdrop-blur-sm flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, y: 15 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.95, y: 15 }}
          className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-6 text-left border border-slate-100"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-xl font-black text-[#102A43]">Download Options</h3>
              <p className="text-xs font-semibold text-slate-400 mt-0.5 truncate max-w-sm">
                {activity.title || activity.subject || "Daily Camp Report"} • {reportDate}
              </p>
            </div>
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center border-0 cursor-pointer transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Download Options Grid */}
          <div className="grid grid-cols-1 gap-4">
            {/* PDF Download */}
            <div className="p-5 bg-blue-50/60 border border-blue-150 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 hover:border-blue-300 transition-all">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#1865F2] text-white flex items-center justify-center shrink-0 shadow-sm">
                  <FileText className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-sm font-extrabold text-[#102A43]">PDF Report</h4>
                  <p className="text-[11px] text-slate-500 font-medium">Download full daily report document</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  downloadReportPdf({
                    type: "daily",
                    campId: campIdToUse,
                    reportDate: reportDate,
                  });
                }}
                className="w-full sm:w-auto py-2.5 px-5 rounded-xl bg-[#1865F2] hover:bg-blue-600 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 transition-all border-0 cursor-pointer shadow-sm shrink-0"
              >
                <Download className="w-4 h-4" />
                Download PDF
              </button>
            </div>
          </div>

          {/* Photo Thumbnails Preview */}
          {images.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <p className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">
                Select Photo to Download
              </p>
              <div className="grid grid-cols-4 gap-2.5 max-h-36 overflow-y-auto p-1">
                {images.map((imgUrl, i) => {
                  const url = typeof imgUrl === "string" ? imgUrl : (imgUrl.image_url || imgUrl.url);
                  return (
                    <div
                      key={i}
                      className="relative aspect-square rounded-xl overflow-hidden group border border-slate-200 bg-slate-100"
                    >
                      <img src={url} alt={`Photo ${i + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => downloadSingleImage(url, `photo_${reportDate}_${i + 1}.jpg`)}
                        className="absolute inset-0 bg-black/50 text-white opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity border-0 cursor-pointer"
                        title="Download Photo"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}