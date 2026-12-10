import { useState, useRef, useEffect, useMemo } from "react";
import { useLocation, useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  Send,
  CheckCircle,
  Sparkles,
  Clipboard,
  Award,
  X,
  Eye,
  EyeOff,
  AlertTriangle,
  Calendar,
  ArrowLeft,
  Mail,
  Lock,
} from "lucide-react";
import { useDataStore } from "@store/useDataStore";
import { useAuthStore } from "@store/auth/useAuthStore";
import { Modal } from "@components/ui/Modal";
import api from "@shared/services/api";
import { campService } from "@features/camp/services/campApi";
import { formatAmericanDate } from "@shared/utils/date";

import logoImg from '../../assets/full-logo.png';

import DailyCampReportView from "@features/camp-report/daily-view";
import DailyCampReportCreate from "@features/camp-report/daily-create";
import { dailyCampReportCreateService } from "@features/camp-report/daily-create/services/dailyReportCreateApi";


// Helper utilities defined outside the component to satisfy purity rules
const generateHighlightId = () => "h_" + Date.now();
const generateImageId = () => "img_" + Date.now();
const getLocalDateString = () => {
  const d = new Date();
  const offset = d.getTimezoneOffset();
  const localDate = new Date(d.getTime() - offset * 60 * 1000);
  return localDate.toISOString().split("T")[0];
};

const getCurrentLocaleTimeString = () =>
  new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

// Default initial state template (empty skeleton)
const defaultReport = {
  campName: "",
  subject: "",
  teacherName: "",
  created_by: null,
  created_by_name: "",
  date: getLocalDateString(),
  timeStart: "09:00 AM",
  timeEnd: "04:00 PM",
  attendancePresent: 0,
  attendanceTotal: 0,
  status: "Draft",
  whatWeLearned: "",
  highlights: [],
  gallery: [],
  homework: {
    title: "",
    dueDate: getLocalDateString(),
    instructions: "",
    attachments: [],
  },
  teacherNotes: {
    behavior: "",
    performance: "",
    achievements: "",
    improvements: "",
  },
  parentCommunication: {
    announcement: "",
    upcomingEvent: "",
    materialsNeeded: "",
    examReminder: "",
    pdf_files: [],
  },
  pdf_files: [],
  analytics: {
    participation: 0,
    completion: 0,
    attendance: 0,
    engagement: 0,
  },
  signature: "",
  submissionTime: "",
  youtubeUrl: "",
  youtubeDescription: "",
  lastUpdated: new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  }),
};

export default function DailyCampReport({
  isModalMode = false,
  onClose,
  initialClassName = "",
  initialDate = "",
  initialEditMode = true,
  initialCampId = "",
}) {
  const location = useLocation();
  const isPreviewPage = location.pathname.includes("/preview");
  const navigate = useNavigate();

  const {
    camps,
    campuses,
    uploadFile,
    fetchCamps,
    fetchCampuses,
  } = useDataStore();
  const {
    user,
    isAuthenticated,
    directAccessLogin,
    googleDirectAccessLogin,
  } = useAuthStore();

  const currentUserRealName = user?.name || "";

  const [showNotification, setShowNotification] = useState(false);
  const [notificationMsg, setNotificationMsg] = useState("");

  const triggerNotification = (msg) => {
    setNotificationMsg(msg);
    setShowNotification(true);
    setTimeout(() => {
      setShowNotification(false);
    }, 4000);
  };

  const [isEditMode, setIsEditMode] = useState(() => {
    const sp = new URLSearchParams(location.search);
    const qEM = sp.get("editMode") || sp.get("editmode");
    const resolved = location.state?.editMode !== undefined
      ? location.state.editMode
      : qEM !== null
        ? qEM === "true"
        : location.pathname.includes("/preview")
          ? false
          : initialEditMode;
    return resolved;
  });
  const [prevInitialEditMode, setPrevInitialEditMode] = useState(() => {
    const sp = new URLSearchParams(location.search);
    const qEM = sp.get("editMode") || sp.get("editmode");
    const resolved = location.state?.editMode !== undefined
      ? location.state.editMode
      : qEM !== null
        ? qEM === "true"
        : location.pathname.includes("/preview")
          ? false
          : initialEditMode;
    return resolved;
  });

  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isDirectVerified, setIsDirectVerified] = useState(false);

  const [isSavingReport, setIsSavingReport] = useState(false);
  const [showCloneModal, setShowCloneModal] = useState(false);
  const [cloneDate, setCloneDate] = useState("");
  const [isCloning, setIsCloning] = useState(false);
  const [classSearchQuery, setClassSearchQuery] = useState("");
  const [isDirty, setIsDirty] = useState(false);

  // Draft Management states
  const [draftId, setDraftId] = useState(null);
  const [draftStatus, setDraftStatus] = useState("Not Saved");
  const [lastSavedTime, setLastSavedTime] = useState("");
  const [offlineQueue, setOfflineQueue] = useState([]);
  const lastFetchedKeyRef = useRef(null);

  const [directUsername, setDirectUsername] = useState("");
  const [directPassword, setDirectPassword] = useState("");
  const [showDirectPassword, setShowDirectPassword] = useState(false);
  const [isDirectLoggingIn, setIsDirectLoggingIn] = useState(false);
  const [isGoogleLoggingIn, setIsGoogleLoggingIn] = useState(false);
  const [directError, setDirectError] = useState("");
  const [showSaveErrorModal, setShowSaveErrorModal] = useState(false);
  const [saveErrorMessage, setSaveErrorMessage] = useState("");

  const { className: paramClassName, date: paramDate, campId: routeCampId, reportDate: routeReportDate } = useParams();

  const handleImageFileChange = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const currentGalleryLength = report?.gallery?.length || 0;
    if (currentGalleryLength + files.length > 8) {
      triggerNotification(`You can only add up to 8 photos. Current count: ${currentGalleryLength}. Selected: ${files.length}.`);
      e.target.value = "";
      return;
    }

    // Validate size (1MB) and format (PNG, JPG, JPEG, GIF)
    const maxSizeBytes = 1 * 1024 * 1024;
    const allowedTypes = ["image/png", "image/jpeg", "image/jpg", "image/gif"];
    const allowedExtensions = ["png", "jpg", "jpeg", "gif"];
    
    const validFiles = [];
    const errors = [];

    for (const file of files) {
      if (file.size > maxSizeBytes) {
        errors.push(`"${file.name}" exceeds the 1MB limit.`);
        continue;
      }
      const fileExt = file.name.split(".").pop().toLowerCase();
      const isValidFormat = allowedTypes.includes(file.type) || allowedExtensions.includes(fileExt);
      if (!isValidFormat) {
        errors.push(`"${file.name}" has an invalid format.`);
        continue;
      }
      validFiles.push(file);
    }

    if (errors.length > 0) {
      setUploadError(errors.join(" | "));
    }

    if (validFiles.length === 0) {
      e.target.value = "";
      return;
    }

    try {
      setIsUploadingImage(true);
      
      const uploadPromises = validFiles.map(async (file) => {
        try {
          const data = await uploadFile(file);
          if (data && data.url) {
            return data.url;
          }
        } catch (err) {
          console.warn("Server image upload failed, falling back to local preview for " + file.name, err);
        }
        // Base64 local fallback if network / server upload fails
        return new Promise((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result);
          reader.onerror = () => resolve(null);
          reader.readAsDataURL(file);
        });
      });

      const results = await Promise.all(uploadPromises);
      const successfulUrls = results.filter(Boolean);

      if (successfulUrls.length > 0) {
        setModalImageLink(successfulUrls[0]);
        setModalImageCaption("");
        setPendingImages(successfulUrls.slice(1));
        setShowImageModal(true);
        setIsDirty(true);
      } else {
        triggerNotification("Failed to process selected images.");
      }
    } catch (err) {
      triggerNotification("Failed to upload images: " + (err.message || "Unknown error"));
    } finally {
      setIsUploadingImage(false);
      e.target.value = "";
    }
  };

  const [activitiesLoaded, setActivitiesLoaded] = useState(false);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    const isUserParent = user?.role === "parent";
    if (isAuthenticated && !isUserParent && !isPreviewPage) {
      const promises = [];
      if (!camps || camps.length === 0) promises.push(fetchCamps().catch(() => {}));
      if (!campuses || campuses.length === 0) promises.push(fetchCampuses().catch(() => {}));
      
      if (promises.length > 0) {
        Promise.all(promises).finally(() => setActivitiesLoaded(true));
      } else {
        setActivitiesLoaded(true);
      }
    } else {
      setTimeout(() => {
        setActivitiesLoaded(true);
      }, 0);
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [camps, campuses, fetchCamps, fetchCampuses, isAuthenticated, user?.role, isPreviewPage]);

  const searchParams = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const qClass = searchParams.get("className") || searchParams.get("classname") || "";
  const qCampId =
    initialCampId ||
    routeCampId ||
    searchParams.get("campId") ||
    searchParams.get("camp_id") ||
    searchParams.get("campid") ||
    "";
  const qDate = searchParams.get("date") || "";
  const qEditMode = searchParams.get("editMode") || searchParams.get("editmode");
  const qParentId =
    searchParams.get("parent_id") || searchParams.get("parentId") || searchParams.get("parentid") || "";
  const qCampusId = searchParams.get("campusId") || searchParams.get("campusid") || "";

  const activeCamp = camps.find((c) => String(c.id || c.camp_id) === String(qCampId));
  const activeCampus = campuses.find((c) => String(c.campus_id || c.id) === String(qCampusId || activeCamp?.campusId || activeCamp?.campus_id));
  const breadcrumbText = activeCampus && activeCamp 
    ? `${activeCampus.name || activeCampus.campus_name} / ${activeCamp.name || activeCamp.camp_name}`
    : activeCampus
      ? activeCampus.name || activeCampus.campus_name
      : "Workspace Console";

  const resolvedClassName = (() => {
    try {
      return decodeURIComponent(
        initialClassName ||
          location.state?.className ||
          paramClassName ||
          qClass ||
          "",
      ).trim();
    } catch {
      return (
        initialClassName ||
        location.state?.className ||
        paramClassName ||
        qClass ||
        ""
      ).trim();
    }
  })();
  const resolvedDate = (
    initialDate ||
    location.state?.date ||
    paramDate ||
    routeReportDate ||
    qDate ||
    ""
  ).trim();
  const resolvedEditMode =
    location.state?.editMode !== undefined
      ? location.state.editMode
      : qEditMode !== null
        ? qEditMode === "true"
        : isPreviewPage
          ? false
          : initialEditMode;



  const rawTargetClass = (qCampId ? camps.find((c) => String(c.id || c.camp_id) === String(qCampId)) : null) || camps.find(
    (c) => {
      const cName = (c?.name || c?.camp_name || "").trim().toLowerCase();
      const rName = (resolvedClassName || "").trim().toLowerCase();
      if (!rName) return false;
      return (
        String(c?.id || c?.camp_id) === resolvedClassName ||
        cName === rName ||
        cName === rName.replace(/-/g, " ")
      );
    }
  );

  const [fetchedCampDetails, setFetchedCampDetails] = useState(null);

  useEffect(() => {
    const campIdToFetch = qCampId || rawTargetClass?.id;
    if (campIdToFetch && !fetchedCampDetails && user?.role !== "parent") {
      campService.getCamp(campIdToFetch)
        .then((data) => {
          if (data) {
            setFetchedCampDetails({
              startDate: data.start_date || data.startDate || '',
              endDate: data.end_date || data.endDate || '',
              weekStartDate: data.week_start_date || data.weekStartDate || '',
              name: data.camp_name || data.name || '',
            });
          }
        })
        .catch((err) => {
          console.error("Failed to fetch specific camp details in DailyCampReport:", err);
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qCampId, rawTargetClass?.id]);

  const targetClass = useMemo(() => {
    const details = fetchedCampDetails || rawTargetClass;
    if (!details) return null;
    return {
      id: qCampId || rawTargetClass?.id || '',
      name: details.name || details.camp_name || rawTargetClass?.name || '',
      startDate: details.startDate || details.start_date || rawTargetClass?.startDate || rawTargetClass?.start_date || '',
      endDate: details.endDate || details.end_date || rawTargetClass?.endDate || rawTargetClass?.end_date || '',
      weekStartDate: details.weekStartDate || details.week_start_date || rawTargetClass?.weekStartDate || rawTargetClass?.week_start_date || '',
    };
  }, [rawTargetClass, fetchedCampDetails, qCampId]);

  const shouldDisableCampSelection = !!(
    initialClassName ||
    paramClassName ||
    qCampId ||
    qClass ||
    resolvedClassName
  );

  const [report, setReport] = useState(() => {
    const initialDateStr = resolvedDate || getLocalDateString();
    return {
      ...defaultReport,
      className: targetClass?.name || resolvedClassName,
      date: initialDateStr,
    };
  });

  useEffect(() => {
    if (fetchedCampDetails && targetClass?.endDate && report.date > targetClass.endDate) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setReport(prev => ({ ...prev, date: targetClass.endDate }));
    }
  }, [targetClass?.endDate, report.date, fetchedCampDetails]);

  useEffect(() => {
    if (targetClass?.name && report.className !== targetClass.name) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setReport(prev => ({ ...prev, className: targetClass.name }));
    }
  }, [targetClass?.name, report.className]);

  // Track existing report_id to use PUT on updates instead of POST
  const [existingReportId, setExistingReportId] = useState(null);
  const [isClassDropdownOpen, setIsClassDropdownOpen] = useState(false);
  const [isActiveExpanded, setIsActiveExpanded] = useState(true);
  const [isCompletedExpanded, setIsCompletedExpanded] = useState(true);
  const [reportTab, setReportTab] = useState("basic");

  const [prevInitialClassName, setPrevInitialClassName] =
    useState(resolvedClassName);
  const [prevInitialDate, setPrevInitialDate] = useState(resolvedDate);

  if (
    resolvedClassName !== prevInitialClassName ||
    resolvedDate !== prevInitialDate
  ) {
    setPrevInitialClassName(resolvedClassName);
    setPrevInitialDate(resolvedDate);
    setReport((prev) => ({
      ...prev,
      className: targetClass?.name || resolvedClassName || prev.className,
      date: resolvedDate || prev.date,
    }));
  }

  const hasEnoughHighlights = report?.highlights && report.highlights.length >= 3;

  const getMinutesFromTimeString = (timeRangeStr) => {
    if (!timeRangeStr) return 0;
    const startTimePart = timeRangeStr.split("-")[0].trim();
    const match = startTimePart.match(/^(\d{2}):(\d{2})\s*(AM|PM)$/i);
    if (!match) return 0;
    let h = parseInt(match[1], 10);
    const m = parseInt(match[2], 10);
    const period = match[3].toUpperCase();
    if (period === "PM" && h !== 12) h += 12;
    if (period === "AM" && h === 12) h = 0;
    return h * 60 + m;
  };

  const sortedHighlights = useMemo(() => {
    if (!report?.highlights) return [];
    return [...report.highlights].sort((a, b) => {
      return getMinutesFromTimeString(a.time) - getMinutesFromTimeString(b.time);
    });
  }, [report?.highlights]);

  const hasEnoughGallery = report?.gallery && report.gallery.length >= 4;

  const isSaveDisabled =
    !report?.className?.trim() ||
    !report?.subject?.trim() ||
    !report?.date?.trim() ||
    !report?.timeStart?.trim() ||
    !report?.timeEnd?.trim() ||
    !report?.whatWeLearned?.trim() ||
    !hasEnoughHighlights ||
    !hasEnoughGallery ||
    isSavingReport;

  const [isReportLoaded, setIsReportLoaded] = useState(false);
  const isStaffUser = Boolean(
    isAuthenticated &&
    user?.role &&
    ["super_admin", "special_admin", "group_admin", "admin", "teacher"].includes(user.role)
  );
  const isUserParent = !isStaffUser && (user?.role === "parent" || isDirectVerified);

  const [attendanceStatus, setAttendanceStatus] = useState({
    loaded: false,
    isComplete: false,
    markedCount: 0,
    totalEnrolled: 0,
  });

  const isEditRoute = location.pathname.includes("Dailyreport-create") || (isEditMode && !isPreviewPage);
  const needsLogin = !isStaffUser && !isEditRoute && !isDirectVerified;

  useEffect(() => {
    if (user?.role === "parent") return;
    const activeCampId = qCampId || targetClass?.id;
    if (activeCampId && report.date) {
      const parseDateToYMD = (val) => {
        if (!val) return '';
        const s = String(val).trim();
        
        // 1. YYYY-MM-DD format (e.g. "2026-08-08")
        const ymdMatch = s.match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
        if (ymdMatch) {
          return `${ymdMatch[1]}-${ymdMatch[2].padStart(2, '0')}-${ymdMatch[3].padStart(2, '0')}`;
        }

        // 2. Month Day Year format (e.g. "Sat, Aug 08, 2026" or "Aug 8, 2026")
        const monthMap = { jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06', jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12' };
        const mdyMatch = s.match(/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{1,2}),?\s+(\d{4})/i);
        if (mdyMatch) {
          const mStr = monthMap[mdyMatch[1].toLowerCase()];
          const dStr = mdyMatch[2].padStart(2, '0');
          const yStr = mdyMatch[3];
          return `${yStr}-${mStr}-${dStr}`;
        }

        // 3. Fallback to JS Date object using local getters
        try {
          const dt = new Date(s);
          if (isNaN(dt.getTime())) return '';
          const y = dt.getFullYear();
          const m = String(dt.getMonth() + 1).padStart(2, '0');
          const d = String(dt.getDate()).padStart(2, '0');
          return `${y}-${m}-${d}`;
        } catch {
          return '';
        }
      };

      const reportYmd = parseDateToYMD(report.date);
      const targetDateStr = reportYmd || report.date;

      const applyDirectAttendance = (attList, totalEnrolledFallback) => {
        const list = Array.isArray(attList) ? attList : [];
        const marked = list.filter((a) => {
          if (typeof a.is_present === "boolean") return true;
          if (typeof a.isPresent === "boolean") return true;
          if (typeof a.status === "string" && a.status.trim() !== "" && a.status.toLowerCase() !== "unmarked") return true;
          return false;
        });
        const expectedTotal = list.length || totalEnrolledFallback;
        const isDirectComp = expectedTotal === 0 || (marked.length > 0 && marked.length >= expectedTotal);
        setAttendanceStatus({
          loaded: true,
          isComplete: isDirectComp,
          hasStudents: expectedTotal > 0,
          markedCount: marked.length,
          totalEnrolled: expectedTotal,
        });
      };

      dailyCampReportCreateService
        .getReportInit(activeCampId, targetDateStr, "daily")
        .then((initData) => {
          const enrolledList = Array.isArray(initData?.students) ? initData.students : [];
          const totalEnrolled = enrolledList.length;
          if (totalEnrolled === 0) {
            setAttendanceStatus({
              loaded: true,
              isComplete: true,
              hasStudents: false,
              markedCount: 0,
              totalEnrolled: 0,
            });
            return;
          }
          applyDirectAttendance(initData?.attendance, totalEnrolled);
        })
        .catch(() => {
          // Fallback to legacy separate calls if /report-init is unavailable
          const fetchStudentsPromise = api
            .get(`/teacher/camps/${activeCampId}/students`)
            .catch(() => api.get(`/camps/${activeCampId}/students`))
            .catch(() => ({ data: [] }));

          const fetchHistoryPromise = api
            .get(`/teacher/camps/${activeCampId}/attendance-history`)
            .catch(() => ({ data: [] }));

          Promise.all([fetchStudentsPromise, fetchHistoryPromise])
            .then(([studentsRes, historyRes]) => {
              const enrolledList = Array.isArray(studentsRes.data) ? studentsRes.data : [];
              const totalEnrolled = enrolledList.length;

              if (totalEnrolled === 0) {
                setAttendanceStatus({
                  loaded: true,
                  isComplete: true,
                  hasStudents: false,
                  markedCount: 0,
                  totalEnrolled: 0,
                });
                return;
              }

              const list = Array.isArray(historyRes.data) ? historyRes.data : (historyRes.data?.records || historyRes.data?.history || []);
              const dateMatch = list.find((item) => {
                if (!item) return false;
                const itemDate = item.date || item.attendance_date || item.formatted_date;
                if (!itemDate) return false;
                const itemYmd = parseDateToYMD(itemDate);
                if (itemYmd && reportYmd && itemYmd === reportYmd) return true;
                if (report.date && String(itemDate).includes(report.date)) return true;
                return false;
              });

              const statusStr = String(dateMatch?.status || '').toLowerCase();
              const markedCount = Number(dateMatch?.marked_count) || ((Number(dateMatch?.present_count) || 0) + (Number(dateMatch?.absent_count) || 0)) || 0;
              const enrolledOnDate = Number(dateMatch?.total_enrolled) || totalEnrolled;
              const isComp = markedCount > 0 && (
                statusStr === 'complete' ||
                dateMatch?.is_complete === true ||
                dateMatch?.isComplete === true ||
                (enrolledOnDate > 0 && markedCount >= enrolledOnDate)
              );

              if (dateMatch && isComp) {
                setAttendanceStatus({
                  loaded: true,
                  isComplete: true,
                  hasStudents: true,
                  markedCount: markedCount,
                  totalEnrolled: enrolledOnDate,
                });
              } else {
                api.get(`/teacher/camps/${activeCampId}/attendance?attendance_date=${report.date}`)
                  .catch(() => api.get(`/attendance/camp/${activeCampId}?attendance_date=${report.date}`))
                  .then((attRes) => applyDirectAttendance(attRes.data, enrolledOnDate || totalEnrolled))
                  .catch(() => {
                    setAttendanceStatus({
                      loaded: true,
                      isComplete: isComp,
                      hasStudents: true,
                      markedCount: markedCount,
                      totalEnrolled: enrolledOnDate,
                    });
                  });
              }
            })
            .catch(() => {
              setAttendanceStatus({ loaded: true, isComplete: true, hasStudents: false, markedCount: 0, totalEnrolled: 0 });
            });
        });
    }
  }, [qCampId, targetClass?.id, report.date, user?.role]);

  useEffect(() => {
    const currentCamp = qCampId
      ? camps.find((c) => String(c.id) === String(qCampId))
      : (() => {
          const targetCampusId = searchParams.get("campusId") || searchParams.get("campusid") || sessionStorage.getItem("activeCampusId") || "";
          const nameToMatch = (report.className || "").trim().toLowerCase();
          const matchWithCampus = camps.find(
            (c) =>
              c.name.trim().toLowerCase() === nameToMatch &&
              (!targetCampusId || String(c.campusId || c.campus_id) === String(targetCampusId))
          );
          return matchWithCampus || camps.find(
            (c) => c.name.trim().toLowerCase() === nameToMatch
          );
        })();
    const campIdToFetch =
      currentCamp?.id ||
      qCampId ||
      (user?.role === "parent" ? user.verifiedClassId : null);
      
    /* eslint-disable react-hooks/set-state-in-effect */
    if (!campIdToFetch) {
      setIsReportLoaded(true);
      return;
    }
    if (needsLogin) return;
    if (user?.role !== "parent" && !activitiesLoaded) return;

    const fetchKey = `${campIdToFetch}_${report.date}_${isDirectVerified}_${user?.id || ''}`;
    if (lastFetchedKeyRef.current === fetchKey) return;
    lastFetchedKeyRef.current = fetchKey;

    setIsReportLoaded(false);
    setExistingReportId(null);
    setDraftId(null);
    setDraftStatus("Not Saved");
    /* eslint-enable react-hooks/set-state-in-effect */

    // Resolve assigned teacher name
    const resolvedTeacherName = currentUserRealName || "Mrs. Sarah Jenkins";

    const cleanString = (val) =>
      typeof val === "string" && val.trim().toLowerCase() === "string"
        ? ""
        : val || "";

    const loadReportData = (reportId = null, preloadedData = null) => {
      const activePreload = preloadedData || (user?.role === "parent" ? user?.currentReport : null);
      const fetchPromise = activePreload && (activePreload.subject || activePreload.what_we_learned || activePreload.report_id)
        ? Promise.resolve(activePreload)
        : dailyCampReportCreateService.getDailyReport(campIdToFetch, report.date);

      fetchPromise
        .then((data) => {
          if (data) {
            setExistingReportId(data.report_id || user?.currentReportId || reportId || null);
            setReport((prev) => ({
              className: data.camp_name || data.campName || targetClass?.name || report.className || prev.className,
              subject: cleanString(data.subject),
              teacherName: data.created_by_name || currentUserRealName || resolvedTeacherName,
              googleReviewUrl: data.google_review_url || data.googleReviewUrl || "",
              created_by: user?.id ? String(user.id) : (data.created_by || null),
              created_by_name: data.created_by_name || currentUserRealName || "",
              date: data.report_date ? String(data.report_date).split('T')[0] : prev.date,
              timeStart: data.start_time || "09:00 AM",
              timeEnd: data.end_time || "04:00 PM",
              attendancePresent: prev.attendancePresent,
              attendanceTotal: prev.attendanceTotal,
              status: "Submitted",
              whatWeLearned: cleanString(data.what_we_learned),
              highlights: (Array.isArray(data.timeline_moments)
                ? data.timeline_moments
                : []
              ).map((m, i) => ({
                id: m.id || `h_${i}`,
                title: cleanString(m.title || m.moment_title),
                description: cleanString(m.description || m.moment_description),
                iconType: m.icon_type || m.iconType || "sparkles",
                time: m.moment_time || m.time || "",
              })),
              gallery: (Array.isArray(data.gallery_photos)
                ? data.gallery_photos
                : []
              ).map((g, i) => ({
                id: g.image_url || g.photo_url || g.url || `img_${i}`,
                url: g.image_url || g.photo_url || g.url || "",
                caption: cleanString(g.caption) || "Classroom activity",
              })),
              homework: {
                title: cleanString(data.homework_title),
                dueDate: data.homework_due_date || prev.date,
                instructions: cleanString(data.homework_instructions),
                attachments: (Array.isArray(data.attachments)
                  ? data.attachments
                  : []
                ).map(
                  (a) =>
                    a.file_path || a.attachment_url || a.file_url || a.url || a,
                ),
              },
              teacherNotes: {
                behavior: cleanString(data.behavior_observations),
                performance: cleanString(data.learning_insights),
                achievements: cleanString(data.special_achievements),
                improvements: cleanString(data.areas_for_improvement),
              },
              parentCommunication: {
                announcement: cleanString(data.announcements),
                upcomingEvent: cleanString(data.upcoming_events),
                materialsNeeded: cleanString(data.materials_to_bring),
                examReminder: cleanString(data.test_reminders),
                pdf_files: (Array.isArray(data.pdf_files) ? data.pdf_files : Array.isArray(data.attachments) ? data.attachments : []).map(f => {
                  if (typeof f === 'string') {
                    return { name: f.split('/').pop() || 'Resource Document.pdf', url: f, type: f.endsWith('.pdf') ? 'pdf' : 'doc' };
                  }
                  return {
                    name: f.name || f.file_name || f.title || 'Resource Document.pdf',
                    url: f.url || f.file_url || f.file_path || '',
                    size: f.size || '',
                    type: f.type || 'pdf'
                  };
                }),
              },
              pdf_files: (Array.isArray(data.pdf_files) ? data.pdf_files : Array.isArray(data.attachments) ? data.attachments : []).map(f => {
                if (typeof f === 'string') {
                  return { name: f.split('/').pop() || 'Resource Document.pdf', url: f, type: f.endsWith('.pdf') ? 'pdf' : 'doc' };
                }
                return {
                  name: f.name || f.file_name || f.title || 'Resource Document.pdf',
                  url: f.url || f.file_url || f.file_path || '',
                  size: f.size || '',
                  type: f.type || 'pdf'
                };
              }),
              analytics: prev.analytics,
              signature: data.signature || resolvedTeacherName,
              submissionTime: data.start_time || "",
              youtubeUrl: data.youtube_url || "",
              youtubeDescription: data.youtube_description || "",
              lastUpdated: new Date().toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              }),
            }));
            setIsDirty(false);
            setIsReportLoaded(true);
            if (!isPreviewPage) {
              setIsEditMode(true);
              if (user?.role !== "parent") {
                triggerNotification("Daily report already exists. Editing existing report.");
              }
            }
          }
        })
        .catch(() => {});
    };

    if (isUserParent) {
      loadReportData();
      return;
    }

    // Single bootstrap call (report_check + draft), falling back to separate calls if unavailable
    dailyCampReportCreateService
      .getReportInit(campIdToFetch, report.date, "daily")
      .then((initData) => {
        const checkRes = initData?.report_check;
        if (checkRes && checkRes.exists) {
          const embeddedData = checkRes.report || checkRes.data || (checkRes.subject ? checkRes : null);
          loadReportData(checkRes.report_id, embeddedData);
          return Promise.resolve(null);
        }
        return initData?.draft || {};
      })
      .catch(() =>
        dailyCampReportCreateService.checkReportExists(campIdToFetch, report.date).then((checkRes) => {
          if (checkRes && checkRes.exists) {
            const embeddedData = checkRes.report || checkRes.data || (checkRes.subject ? checkRes : null);
            loadReportData(checkRes.report_id, embeddedData);
            return null;
          }
          return dailyCampReportCreateService.getDraft(campIdToFetch, report.date);
        })
      )
      .then((draftData) => {
        if (!draftData) return;
              if (draftData && draftData.draft_id) {
                setDraftId(draftData.draft_id);
                setReport((prev) => ({
                  className: report.className,
                  subject: cleanString(draftData.subject),
                  teacherName: draftData.created_by_name || currentUserRealName || resolvedTeacherName,
                  googleReviewUrl: draftData.google_review_url || draftData.googleReviewUrl || "",
                  created_by: user?.id ? String(user.id) : (draftData.created_by || null),
                  created_by_name: draftData.created_by_name || currentUserRealName || "",
                  date: draftData.report_date ? String(draftData.report_date).split('T')[0] : prev.date,
                  timeStart: draftData.start_time || "09:00 AM",
                  timeEnd: draftData.end_time || "04:00 PM",
                  attendancePresent: prev.attendancePresent,
                  attendanceTotal: prev.attendanceTotal,
                  status: "Draft",
                  whatWeLearned: cleanString(draftData.what_we_learned),
                  highlights: (Array.isArray(draftData.timeline_moments)
                    ? draftData.timeline_moments
                    : []
                  ).map((m, i) => ({
                    id: m.id || `h_${i}`,
                    title: cleanString(m.title || m.moment_title || m.title),
                    description: cleanString(m.description || m.moment_description || m.description),
                    iconType: m.icon_type || m.iconType || "sparkles",
                    time: m.moment_time || m.time || "",
                  })),
                  gallery: (Array.isArray(draftData.gallery_photos)
                    ? draftData.gallery_photos
                    : []
                  ).map((g, i) => ({
                    id: g.image_url || g.photo_url || g.url || `img_${i}`,
                    url: g.image_url || g.photo_url || g.url || "",
                    caption: cleanString(g.caption) || "Classroom activity",
                  })),
                  homework: {
                    title: cleanString(draftData.homework_title),
                    dueDate: draftData.homework_due_date || prev.date,
                    instructions: cleanString(draftData.homework_instructions),
                    attachments: (Array.isArray(draftData.attachments)
                      ? draftData.attachments
                      : []
                    ).map(
                      (a) =>
                        a.file_path || a.attachment_url || a.file_url || a.url || a,
                    ),
                  },
                  teacherNotes: {
                    behavior: cleanString(draftData.behavior_observations),
                    performance: cleanString(draftData.learning_insights),
                    achievements: cleanString(draftData.special_achievements),
                    improvements: cleanString(draftData.areas_for_improvement),
                  },
                  parentCommunication: {
                    announcement: cleanString(draftData.announcements),
                    upcomingEvent: cleanString(draftData.upcoming_events),
                    materialsNeeded: cleanString(draftData.materials_to_bring),
                    examReminder: cleanString(draftData.test_reminders),
                    pdf_files: draftData.pdf_files || draftData.attachments || [],
                  },
                  pdf_files: draftData.pdf_files || draftData.attachments || [],
                  analytics: prev.analytics,
                  signature: draftData.signature || resolvedTeacherName,
                  submissionTime: "",
                  youtubeUrl: draftData.youtube_url || "",
                  youtubeDescription: draftData.youtube_description || "",
                  lastUpdated: new Date().toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  }),
                }));
                setIsDirty(false);
                setIsReportLoaded(true);
                triggerNotification("Unsaved draft restored.");
              } else {
                // Draft does not exist: keep current report state
                setExistingReportId(null);
                setDraftId(null);
                setIsDirty(false);
                setIsReportLoaded(true);
              }
      })
      .catch((err) => {
        console.error("Error checking report existence:", err);
        setExistingReportId(null);
        setDraftId(null);
        setIsDirty(false);
        setIsReportLoaded(true);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    report.date,
    qCampId,
    resolvedClassName,
    user?.role,
    user?.id,
    user?.verifiedClassId,
    needsLogin,
    activitiesLoaded,
    isPreviewPage,
    isUserParent,
  ]);

  if (resolvedEditMode !== prevInitialEditMode) {
    setPrevInitialEditMode(resolvedEditMode);
    setIsEditMode(resolvedEditMode);
  }

  // Ref to hold the auto-save timer
  const autoSaveTimerRef = useRef(null);

  // Debounced auto-save draft effect
  useEffect(() => {
    if (!isDirty || isPreviewPage || user?.role === "parent") return;
    const campIdToFetch = targetClass?.id || qCampId;
    if (!campIdToFetch) return;

    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    autoSaveTimerRef.current = setTimeout(() => {
      setDraftStatus("Saving...");
      const payload = {
        camp_id: String(campIdToFetch),
        report_type: "daily",
        report_date: report.date ? String(report.date).split('T')[0] : report.date,
        subject: report.subject,
        start_time: report.timeStart,
        end_time: report.timeEnd,
        what_we_learned: report.whatWeLearned,
        homework_title: report.homework.title,
        homework_due_date: report.homework.dueDate,
        homework_instructions: report.homework.instructions,
        behavior_observations: report.teacherNotes.behavior,
        learning_insights: report.teacherNotes.performance,
        special_achievements: report.teacherNotes.achievements,
        areas_for_improvement: report.teacherNotes.improvements,
        announcements: report.parentCommunication.announcement,
        upcoming_events: report.parentCommunication.upcomingEvent,
        materials_to_bring: report.parentCommunication.materialsNeeded,
        timeline_moments: (report.highlights || []).map((h) => ({
          moment_time: h.time,
          title: h.title,
          description: h.description,
          icon_type: h.iconType,
        })),
        gallery_photos: (report.gallery || []).map((img) => ({
          image_url: img.url,
          caption: img.caption || "Classroom activity",
        })),
        attachments: (report.homework?.attachments || []).map((att) => ({
          file_path: typeof att === 'string' ? att : (att.file_path || att.file_url || att.url || ''),
          file_name: typeof att === 'string' ? (att.split("/").pop() || "attachment") : (att.file_name || att.name || "attachment"),
        })),
        pdf_files: report.parentCommunication?.pdf_files || report.pdf_files || [],
        google_review_url: report.googleReviewUrl || "",
        youtube_url: report.youtubeUrl || "",
        youtube_description: report.youtubeDescription || "",
      };

      // Always store local device backup synchronously
      try {
        const localKey = `levelUp_daily_draft_${campIdToFetch}_${report.date}`;
        localStorage.setItem(localKey, JSON.stringify({
          report,
          teacherName: currentUserRealName || user?.name || report.teacherName,
          timestamp: Date.now(),
        }));
      } catch (e) {
        console.warn("LocalStorage auto-save warning:", e);
      }

      if (!navigator.onLine) {
        setDraftStatus("Offline");
        setOfflineQueue((prev) => [...prev, payload]);
        return;
      }

      const saveDraftCall = async (retryCount = 0) => {
        try {
          if (!draftId) {
            const res = await dailyCampReportCreateService.createDraft(payload);
            if (res && res.draft_id) {
              setDraftId(res.draft_id);
            }
          } else {
            await dailyCampReportCreateService.updateDraft(draftId, payload);
          }
          setDraftStatus("Saved");
          setLastSavedTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        } catch (err) {
          console.error("Draft save failed:", err);
          if (retryCount < 2) {
            setDraftStatus("Retrying...");
            setTimeout(() => saveDraftCall(retryCount + 1), 1000);
          } else {
            setDraftStatus("Save Failed");
          }
        }
      };

      saveDraftCall();
    }, 500);

    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, [report, isDirty, draftId, targetClass?.id, qCampId, isPreviewPage, user?.role, currentUserRealName, user?.name]);

  // Sync offline draft queue when connection returns
  useEffect(() => {
    const handleOnline = async () => {
      if (offlineQueue.length > 0) {
        setDraftStatus("Saving...");
        const latestPayload = offlineQueue[offlineQueue.length - 1];
        try {
          if (!draftId) {
            const res = await dailyCampReportCreateService.createDraft(latestPayload);
            if (res && res.draft_id) {
              setDraftId(res.draft_id);
            }
          } else {
            await dailyCampReportCreateService.updateDraft(draftId, latestPayload);
          }
          setDraftStatus("Saved");
          setLastSavedTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
          setOfflineQueue([]);
        } catch (err) {
          console.error("Failed to sync offline draft:", err);
          setDraftStatus("Save Failed");
        }
      }
    };

    window.addEventListener("online", handleOnline);
    return () => window.removeEventListener("online", handleOnline);
  }, [offlineQueue, draftId]);


  const activeEditMode = isPreviewPage ? false : isEditMode;
  const [previewImage, setPreviewImage] = useState(null);
  const [newHighlight, setNewHighlight] = useState({
    title: "",
    description: "",
    iconType: "sparkles",
    startHour: "",
    startMinute: "",
    startPeriod: "",
    endHour: "",
    endMinute: "",
    endPeriod: "",
  });

  const startMins = useMemo(() => {
    if (!newHighlight.startHour || !newHighlight.startMinute || !newHighlight.startPeriod) return null;
    let h = parseInt(newHighlight.startHour, 10);
    const m = parseInt(newHighlight.startMinute, 10);
    if (newHighlight.startPeriod === "PM" && h !== 12) h += 12;
    if (newHighlight.startPeriod === "AM" && h === 12) h = 0;
    return h * 60 + m;
  }, [newHighlight.startHour, newHighlight.startMinute, newHighlight.startPeriod]);

  const endMins = useMemo(() => {
    if (!newHighlight.endHour || !newHighlight.endMinute || !newHighlight.endPeriod) return null;
    let h = parseInt(newHighlight.endHour, 10);
    const m = parseInt(newHighlight.endMinute, 10);
    if (newHighlight.endPeriod === "PM" && h !== 12) h += 12;
    if (newHighlight.endPeriod === "AM" && h === 12) h = 0;
    return h * 60 + m;
  }, [newHighlight.endHour, newHighlight.endMinute, newHighlight.endPeriod]);

  const isTimeRangeValid = startMins !== null && endMins !== null ? startMins < endMins : true;

  const isHighlightFormValid = !!(
    newHighlight.title?.trim() &&
    newHighlight.startHour &&
    newHighlight.startMinute &&
    newHighlight.startPeriod &&
    newHighlight.endHour &&
    newHighlight.endMinute &&
    newHighlight.endPeriod &&
    isTimeRangeValid &&
    newHighlight.description?.trim() &&
    newHighlight.description.trim().split(/\s+/).filter(Boolean).length > 10
  );
  const [openTimeDropdown, setOpenTimeDropdown] = useState(null);
  const [editingHighlightId, setEditingHighlightId] = useState(null);
  const [newImageLink, setNewImageLink] = useState("");

  // Ref for print content
  const printRef = useRef();

  // Parent Feedback states
  const [ratings, setRatings] = useState({
    curriculum: 0,
    activities: 0,
    teacher: 0,
    updates: 0,
  });
  const [suggestion, setSuggestion] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [showCloseConfirmModal, setShowCloseConfirmModal] = useState(false);
  const [showAttendanceConfirmModal, setShowAttendanceConfirmModal] = useState(false);
  const [showImageModal, setShowImageModal] = useState(false);
  const [modalImageLink, setModalImageLink] = useState("");
  const [modalImageCaption, setModalImageCaption] = useState("");
  const [pendingImages, setPendingImages] = useState([]);
  const [uploadError, setUploadError] = useState("");

  const handleRatingChange = async (category, value) => {
    setIsDirty(true);
    const updatedRatings = { ...ratings, [category]: value };
    setRatings(updatedRatings);

    if (existingReportId) {
      try {
        const payload = {
          learning_curriculum: Number(updatedRatings.curriculum),
          classroom_activities: Number(updatedRatings.activities),
          teacher_engagement: Number(updatedRatings.teacher),
          communication_updates: Number(updatedRatings.updates),
          comments: suggestion,
        };
        const activeParentId = user?.role === "parent" ? user?.id : qParentId;
        if (
          (user?.role === "admin" ||
            user?.role === "teacher" ||
            user?.role === "super_admin" ||
            user?.role === "special_admin" ||
            user?.role === "group_admin") &&
          !qParentId
        ) {
          return;
        }
        const queryParam = activeParentId ? `?parent_id=${activeParentId}` : "";
        await api.post(
          `/parent-portal/reports/${existingReportId}/feedback${queryParam}`,
          payload,
        );
      } catch (err) {
        console.error("Failed to save rating change:", err);
      }
    }
  };

  useEffect(() => {
    if (existingReportId) {
      const activeParentId = user?.role === "parent" ? user?.id : qParentId;
      if (
        (user?.role === "admin" ||
          user?.role === "teacher" ||
          user?.role === "super_admin" ||
          user?.role === "special_admin" ||
          user?.role === "group_admin") &&
        !qParentId
      ) {
        /* eslint-disable react-hooks/set-state-in-effect */
        setRatings({ curriculum: 0, activities: 0, teacher: 0, updates: 0 });
        setSuggestion("");
        setIsSubmitted(false);
        /* eslint-enable react-hooks/set-state-in-effect */
        return;
      }
      const queryParam = activeParentId ? `?parent_id=${activeParentId}` : "";
      api
        .get(`/parent-portal/reports/${existingReportId}/feedback${queryParam}`)
        .then((res) => {
          if (res.data) {
            setRatings({
              curriculum: res.data.learning_curriculum || 0,
              activities: res.data.classroom_activities || 0,
              teacher: res.data.teacher_engagement || 0,
              updates: res.data.communication_updates || 0,
            });
            setSuggestion(res.data.comments || "");
            setIsSubmitted(true);
          } else {
            setRatings({
              curriculum: 0,
              activities: 0,
              teacher: 0,
              updates: 0,
            });
            setSuggestion("");
            setIsSubmitted(false);
          }
        })
        .catch((err) => {
          setRatings({ curriculum: 0, activities: 0, teacher: 0, updates: 0 });
          setSuggestion("");
          setIsSubmitted(false);
          if (err.response?.status !== 404) {
            console.error("Failed to fetch report feedback:", err);
          }
        });
    } else {
      setTimeout(() => {
        setRatings({ curriculum: 0, activities: 0, teacher: 0, updates: 0 });
        setSuggestion("");
        setIsSubmitted(false);
      }, 0);
    }
  }, [existingReportId, user?.role, user?.id, qParentId]);

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    if (!existingReportId) {
      triggerNotification("Cannot submit feedback: Report ID not found.");
      return;
    }

    const hasAtLeastOneRating =
      ratings.curriculum > 0 ||
      ratings.activities > 0 ||
      ratings.teacher > 0 ||
      ratings.updates > 0;

    if (!hasAtLeastOneRating) {
      triggerNotification("Please rate at least one category before submitting.");
      return;
    }

    try {
      const payload = {
        learning_curriculum: Number(ratings.curriculum),
        classroom_activities: Number(ratings.activities),
        teacher_engagement: Number(ratings.teacher),
        communication_updates: Number(ratings.updates),
        comments: suggestion,
      };

      const activeParentId = (user?.role === "parent" || isDirectVerified) ? (user?.id || qParentId) : qParentId;
      const queryParam = activeParentId ? `?parent_id=${activeParentId}` : "";

      await api.post(
        `/parent-portal/reports/${existingReportId}/feedback${queryParam}`,
        payload,
      );
      setIsSubmitted(true);
      triggerNotification("Parent feedback has been successfully submitted!");
    } catch (err) {
      console.error("Failed to submit feedback:", err);
      triggerNotification(
        "Failed to submit feedback: " +
          (err.response?.data?.detail || err.message),
      );
    }
  };

  if (needsLogin) {
    const handleDirectLogin = async (e) => {
      e.preventDefault();
      setDirectError("");
      setIsDirectLoggingIn(true);

      const resolvedClass =
        targetClass ||
        (qCampId ? camps.find((c) => String(c.id) === String(qCampId)) : null) ||
        camps.find(
          (c) =>
            String(c.id) === resolvedClassName ||
            c.name.toLowerCase() === resolvedClassName.toLowerCase() ||
            c.name.replace(/-/g, " ").toLowerCase() ===
              resolvedClassName.replace(/-/g, " ").toLowerCase(),
        );
      let resolvedClassId = resolvedClass
        ? resolvedClass.id
        : qCampId ||
          (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            resolvedClassName,
          )
            ? resolvedClassName
            : "1");

      // Parse camp ID from username if present (e.g. email_classId)
      const parts = directUsername.split("_");
      if (parts.length > 1 && parts[parts.length - 1].includes("-")) {
        resolvedClassId = parts[parts.length - 1];
      }

      let finalClassId = resolvedClassId;

      // Dynamic camp resolution fallback for parents visiting old URLs
      if (finalClassId === "1") {
        try {
          const loginRes = await api.post("/auth/parent/login-json", {
            username: directUsername,
            password: directPassword,
          });

          if (loginRes.data && loginRes.data.access_token) {
            const dashRes = await api.get("/parent-portal/dashboard", {
              headers: {
                Authorization: `Bearer ${loginRes.data.access_token}`,
              },
            });

            let matchedClassId = null;
            if (dashRes.data && Array.isArray(dashRes.data.children)) {
              for (const child of dashRes.data.children) {
                if (Array.isArray(child.camps)) {
                  const found = child.camps.find(
                    (c) =>
                      c.camp_name.toLowerCase() ===
                        resolvedClassName.toLowerCase() ||
                      c.camp_name.replace(/-/g, " ").toLowerCase() ===
                        resolvedClassName.replace(/-/g, " ").toLowerCase(),
                  );
                  if (found) {
                    matchedClassId = found.camp_id;
                    break;
                  }
                }
              }
            }

            if (matchedClassId) {
              finalClassId = matchedClassId;
            }
          }
        } catch (err) {
          console.warn(
            "Dynamic parent dashboard camp resolution fallback failed",
            err,
          );
        }
      }

      const qLogId = searchParams.get('logId') || searchParams.get('log_id');
      const result = await directAccessLogin(
        directUsername,
        directPassword,
        finalClassId,
        report.date,
        resolvedClassName,
        qLogId
      );

      if (!result.success) {
        setDirectError(result.error);
      } else {
        setIsDirectVerified(true);
        setIsReportLoaded(true);
        if (result.reportId || (result.report && result.report.report_id)) {
          setExistingReportId(result.reportId || result.report.report_id);
        }
        if (result.report) {
          // Map report details directly to setReport to update preview instantly
          const data = result.report;
           const resolvedTeacherName =
            data.created_by_name || data.teacherName || currentUserRealName || "Mrs. Sarah Jenkins";
          setReport((prev) => ({
            className: resolvedClassName,
            subject: data.subject || "",
            teacherName: resolvedTeacherName,
            googleReviewUrl: data.google_review_url || data.googleReviewUrl || "",
            date: data.report_date ? String(data.report_date).split('T')[0] : prev.date,
            timeStart: data.start_time || "09:00 AM",
            timeEnd: data.end_time || "04:00 PM",
            attendancePresent: prev.attendancePresent,
            attendanceTotal: prev.attendanceTotal,
            status: "Submitted",
            whatWeLearned: data.what_we_learned || "",
            highlights: (Array.isArray(data.timeline_moments)
              ? data.timeline_moments
              : []
            ).map((m, i) => ({
              id: m.id || `h_${i}`,
              title: m.title || m.moment_title || "",
              description: m.description || m.moment_description || "",
              iconType: m.icon_type || m.iconType || "sparkles",
              time: m.moment_time || m.time || "",
            })),
            gallery: (Array.isArray(data.gallery_photos)
              ? data.gallery_photos
              : []
            ).map((g, i) => ({
              id: g.image_url || g.photo_url || g.url || `img_${i}`,
              url: g.image_url || g.photo_url || g.url || "",
              caption: g.caption || "Classroom activity",
            })),
            homework: {
              title: data.homework_title || "",
              dueDate: data.homework_due_date || prev.date,
              instructions: data.homework_instructions || "",
              attachments: (Array.isArray(data.attachments)
                ? data.attachments
                : []
              ).map(
                (a) =>
                  a.file_path || a.attachment_url || a.file_url || a.url || a,
              ),
            },
            teacherNotes: {
              behavior: data.behavior_observations || "",
              performance: data.learning_insights || "",
              achievements: data.special_achievements || "",
              improvements: data.areas_for_improvement || "",
            },
            parentCommunication: {
              announcement: data.announcements || "",
              upcomingEvent: data.upcoming_events || "",
              materialsNeeded: data.materials_to_bring || "",
              examReminder: data.test_reminders || "",
            },
            analytics: prev.analytics,
            signature: prev.signature || resolvedTeacherName,
            submissionTime: data.start_time || "",
            lastUpdated: new Date().toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            }),
          }));
        }
      }
      setIsDirectLoggingIn(false);
    };

    const handleGoogleDirectLogin = async () => {
      try {
        setDirectError("");
        setIsGoogleLoggingIn(true);
        const result = await signInWithPopup(auth, googleProvider);
        const googleUser = result.user;
        if (googleUser && googleUser.email) {
          if (googleUser.photoURL || googleUser.displayName || googleUser.email) {
            const accountInfo = {
              displayName: googleUser.displayName || '',
              email: googleUser.email,
              photoURL: googleUser.photoURL || '',
            };
            try {
              localStorage.setItem('last_google_account', JSON.stringify(accountInfo));
            } catch {
              // Ignore
            }
          }
        }
        
        let resolvedClassId = qCampId || "1";
        const parts = directUsername.split("_");
        if (parts.length > 1 && parts[parts.length - 1].includes("-")) {
          resolvedClassId = parts[parts.length - 1];
        }

        const resolvedClassName = paramClassName || "";
        const qLogId = searchParams.get('logId') || searchParams.get('log_id');
        const loginResult = await googleDirectAccessLogin(
          result.user,
          resolvedClassId,
          report.date,
          resolvedClassName,
          qLogId
        );

        if (!loginResult.success) {
          setDirectError(loginResult.error);
        } else {
          setIsDirectVerified(true);
          setIsReportLoaded(true);
          if (loginResult.reportId || (loginResult.report && loginResult.report.report_id)) {
            setExistingReportId(loginResult.reportId || loginResult.report.report_id);
          }
          if (loginResult.report) {
            const data = loginResult.report;
            const resolvedTeacherName = data.created_by_name || data.teacherName || currentUserRealName || "Mrs. Sarah Jenkins";
            setReport((prev) => ({
              ...prev,
              className: resolvedClassName,
              subject: data.subject || "",
              teacherName: resolvedTeacherName,
              googleReviewUrl: data.google_review_url || data.googleReviewUrl || "",
              date: data.report_date ? String(data.report_date).split('T')[0] : prev.date,
              timeStart: data.start_time || "09:00 AM",
              timeEnd: data.end_time || "04:00 PM",
              whatWeLearned: data.what_we_learned || "",
              highlights: (Array.isArray(data.timeline_moments) ? data.timeline_moments : []).map((m, i) => ({
                id: m.id || `h_${i}`,
                title: m.title || m.moment_title || "",
                description: m.description || m.moment_description || "",
                iconType: m.icon_type || m.iconType || "sparkles",
                time: m.moment_time || m.time || "",
              })),
              gallery: (Array.isArray(data.gallery_photos) ? data.gallery_photos : []).map((g, i) => ({
                id: g.image_url || g.photo_url || g.url || `img_${i}`,
                url: g.image_url || g.photo_url || g.url || "",
                caption: g.caption || "Classroom activity",
              })),
              homework: {
                title: data.homework_title || "",
                dueDate: data.homework_due_date || prev.date,
                instructions: data.homework_instructions || "",
                attachments: (Array.isArray(data.attachments) ? data.attachments : []).map(
                  (a) => a.file_path || a.attachment_url || a.file_url || a.url || a
                ),
              },
              teacherNotes: {
                behavior: data.behavior_observations || "",
                performance: data.learning_insights || "",
                achievements: data.special_achievements || "",
                improvements: data.areas_for_improvement || "",
              },
              parentCommunication: {
                announcement: data.announcements || "",
                upcomingEvent: data.upcoming_events || "",
                materialsNeeded: data.materials_to_bring || "",
                examReminder: data.test_reminders || "",
              },
            }));
          }
        }
      } catch (err) {
        setIsGoogleLoggingIn(false);
        console.error('Google Sign-In Error:', err);
        if (err.code === 'auth/popup-closed-by-user') return;
        setDirectError(err.message || 'Failed to authenticate with Google.');
      } finally {
        setIsGoogleLoggingIn(false);
      }
    };

    const savedGoogleAccount = (() => {
      try {
        const stored = localStorage.getItem('last_google_account');
        return stored ? JSON.parse(stored) : null;
      } catch {
        return null;
      }
    })();

    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center items-center p-6 relative overflow-hidden font-sans text-slate-800">
        {/* Soft Ambient Background Blobs */}
        <div className="absolute top-[-10%] left-[-10%] w-[40rem] h-[40rem] rounded-full bg-gradient-to-br from-blue-200/35 to-indigo-100/20 blur-[120px] pointer-events-none" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40rem] h-[40rem] rounded-full bg-gradient-to-tr from-indigo-100/40 to-blue-50/30 blur-[120px] pointer-events-none" />

        {/* Subtle Grid Overlay */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#e2e8f080_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f080_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />

        <motion.div 
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-md z-10"
        >
          {/* Premium Card Container matching Admin Login */}
          <div className="relative group">
            {/* Glow Aura Behind Card */}
            <div className="absolute -inset-1 bg-gradient-to-r from-blue-500/20 via-indigo-500/20 to-[#1865F2]/20 rounded-3xl blur-xl opacity-75 group-hover:opacity-100 transition duration-500" />

            <div className="relative bg-white/85 backdrop-blur-2xl border border-white/80 rounded-3xl p-8 sm:p-10 shadow-[0_20px_50px_rgba(15,23,42,0.08)]">
              {/* LevelUp Academy Full Logo */}
              <div className="flex items-center justify-center mb-6">
                <img src={logoImg} alt="LevelUp Academy Logo" className="h-12 sm:h-14 w-auto object-contain" />
              </div>

              {/* Header */}
              <div className="mb-5 text-center">
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mb-1.5">
                  Parent Verification
                </h2>
                <p className="text-slate-500 text-xs font-medium leading-relaxed max-w-sm mx-auto">
                  Verify your credentials to view the daily report for{" "}
                  <span className="font-bold text-[#1865F2]">
                    {decodeURIComponent(paramClassName || "")}
                  </span>{" "}
                  on <span className="font-bold text-slate-700">{formatAmericanDate(paramDate)}</span>.
                </p>
              </div>

              {/* Quick Google One-Click Card if account remembered */}
              {savedGoogleAccount?.email && (
                <div className="mb-6">
                  <div className="p-3 bg-gradient-to-br from-blue-50/70 via-indigo-50/40 to-slate-50 border border-blue-100/80 rounded-2xl shadow-xs transition-all hover:border-blue-200">
                    <div className="flex items-center justify-between mb-2.5">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700/80">
                        Quick Account Access
                      </span>
                      <span className="flex h-2 w-2 relative">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500" />
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={handleGoogleDirectLogin}
                      disabled={isDirectLoggingIn || isGoogleLoggingIn}
                      className="w-full bg-white hover:bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 flex items-center justify-between gap-3 shadow-2xs hover:shadow-xs transition-all duration-200 group/btn cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 text-left">
                        {savedGoogleAccount.photoURL ? (
                          <img
                            src={savedGoogleAccount.photoURL}
                            alt="Google Profile"
                            className="w-8 h-8 rounded-full object-cover ring-2 ring-blue-500/20 shadow-2xs shrink-0"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-black text-xs flex items-center justify-center shrink-0 shadow-2xs">
                            {(savedGoogleAccount.displayName || savedGoogleAccount.email || 'G').charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-black text-slate-800 truncate leading-tight group-hover/btn:text-blue-600 transition-colors">
                            {savedGoogleAccount.displayName || 'Continue with Google'}
                          </p>
                          <p className="text-[10px] text-slate-400 font-semibold truncate leading-tight">
                            {savedGoogleAccount.email}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                          <path fill="#FBBC05" d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.62z" />
                          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                        </svg>
                        <div className="w-6 h-6 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center group-hover/btn:bg-blue-600 group-hover/btn:text-white transition-colors">
                          <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform" />
                        </div>
                      </div>
                    </button>
                  </div>

                  <div className="relative my-6">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-slate-200/80" />
                    </div>
                    <div className="relative flex justify-center text-[10px] uppercase">
                      <span className="bg-white px-3 font-black tracking-wider text-slate-400">
                        Or Sign In With Password
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <form onSubmit={handleDirectLogin} className="space-y-4">
                {/* Username / Email Input */}
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
                    Email Address
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Mail className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      required
                      placeholder="name@example.com"
                      value={directUsername}
                      onChange={(e) => setDirectUsername(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50/70 border border-slate-200/90 rounded-xl text-slate-900 placeholder-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none text-sm font-medium transition-all"
                    />
                  </div>
                </div>

                {/* Password Input */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
                      Password
                    </label>
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type={showDirectPassword ? "text" : "password"}
                      required
                      placeholder="********"
                      value={directPassword}
                      onChange={(e) => setDirectPassword(e.target.value)}
                      className="w-full pl-10 pr-12 py-2.5 bg-slate-50/70 border border-slate-200/90 rounded-xl text-slate-900 placeholder-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none text-sm font-medium transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowDirectPassword((prev) => !prev)}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      {showDirectPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Error Display */}
                <AnimatePresence mode="wait">
                  {directError && (
                    <motion.div
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-xs font-semibold"
                    >
                      {directError}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Submit button */}
                <button
                  type="submit"
                  disabled={isDirectLoggingIn || isGoogleLoggingIn}
                  className="w-full mt-2 bg-[#1865F2] hover:bg-blue-700 text-white font-extrabold py-3 px-6 rounded-xl transition-all duration-200 text-sm flex items-center justify-center gap-2 shadow-md shadow-blue-500/25 hover:shadow-lg hover:shadow-blue-500/35 disabled:opacity-50 disabled:cursor-not-allowed group cursor-pointer"
                >
                  {isDirectLoggingIn ? (
                    <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                  ) : (
                    <>
                      <span>Sign In with Email</span>
                      <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                    </>
                  )}
                </button>

                {/* Standard Google Sign-In Button if no account remembered */}
                {!savedGoogleAccount?.email && (
                  <>
                    {/* Divider */}
                    <div className="relative pt-3 pb-1">
                      <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-slate-200" />
                      </div>
                      <div className="relative flex justify-center text-[10px] uppercase">
                        <span className="bg-white/90 px-3 font-extrabold text-slate-400">
                          Or continue with
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleGoogleDirectLogin}
                      disabled={isDirectLoggingIn || isGoogleLoggingIn}
                      className="w-full bg-white hover:bg-slate-50 border border-slate-200/90 text-slate-700 font-bold py-2.5 px-4 rounded-xl transition-all text-sm flex items-center justify-center gap-3 shadow-2xs hover:shadow-xs disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                      {isGoogleLoggingIn ? (
                        <div className="flex items-center justify-center gap-2">
                          <svg className="animate-spin h-4.5 w-4.5 text-slate-500" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                          </svg>
                          <span className="text-xs font-semibold text-slate-500">Signing in...</span>
                        </div>
                      ) : (
                        <>
                          <svg className="w-4.5 h-4.5 shrink-0" viewBox="0 0 24 24">
                            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                            <path fill="#FBBC05" d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.62z" />
                            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                          </svg>
                          <span className="text-xs">Sign in with Google</span>
                        </>
                      )}
                    </button>
                  </>
                )}
              </form>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  const isReportDataEmpty = !report?.subject && !report?.whatWeLearned;
  if (!isReportLoaded || (isDirectVerified && isReportDataEmpty && !isSavingReport)) {
    return (
      <div className="relative overflow-hidden font-sans antialiased text-[#111827] bg-[#F8FAFC] min-h-screen pb-16">
        {/* Decorative Glow Elements */}
        <div className="absolute top-0 right-0 w-[40rem] h-[40rem] bg-gradient-to-br from-[#1E3A8A]/5 to-[#1865F2]/5 rounded-full blur-3xl pointer-events-none -z-10" />
        <div className="absolute bottom-10 left-0 w-[30rem] h-[30rem] bg-gradient-to-tr from-[#102A43]/5 to-[#1E3A8A]/5 rounded-full blur-3xl pointer-events-none -z-10" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 lg:pt-8 space-y-6 animate-pulse">
          {/* Title Bar Skeleton */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-5 border-b border-slate-100/80 gap-4">
            <div className="flex items-center gap-4 text-left w-full sm:w-auto">
              <div className="w-10 h-10 bg-slate-200 rounded-xl shrink-0" />
              <div className="space-y-2 w-full">
                <div className="h-3 bg-slate-200 rounded-md w-28" />
                <div className="h-7 bg-slate-200 rounded-lg w-48 sm:w-64" />
              </div>
            </div>
            <div className="flex items-center gap-2.5 w-full sm:w-auto justify-start sm:justify-end">
              <div className="h-10 bg-slate-200 rounded-xl w-24 sm:w-28" />
              <div className="h-10 bg-slate-200 rounded-xl w-32 sm:w-36" />
            </div>
          </div>

          {/* Top Cards Grid Skeleton */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="p-4 bg-white border border-slate-200/50 rounded-2xl flex items-center gap-4 shadow-sm">
                <div className="w-12 h-12 bg-slate-200 rounded-2xl shrink-0" />
                <div className="space-y-2 w-full min-w-0">
                  <div className="h-3 bg-slate-200 rounded-md w-1/3" />
                  <div className="h-4 bg-slate-200 rounded-md w-2/3" />
                </div>
              </div>
            ))}
          </div>

          {/* Overview Section Skeleton */}
          <div className="p-6 sm:p-8 bg-white/70 backdrop-blur-md border border-slate-200/50 rounded-3xl space-y-4 shadow-sm">
            <div className="h-6 bg-slate-200 rounded-lg w-32" />
            <div className="h-1 w-20 bg-slate-200 rounded-full" />
            <div className="space-y-3 pt-2">
              <div className="h-4 bg-slate-200 rounded-md w-full" />
              <div className="h-4 bg-slate-200 rounded-md w-11/12" />
              <div className="h-4 bg-slate-200 rounded-md w-4/5" />
            </div>
          </div>

          {/* Two-Column Section Skeleton */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
            {/* Left Column: Timeline Moments */}
            <div className="lg:col-span-7 p-6 sm:p-8 bg-white/70 backdrop-blur-md border border-slate-200/50 rounded-3xl space-y-6 shadow-sm">
              <div className="pb-3 border-b border-slate-100">
                <div className="h-6 bg-slate-200 rounded-lg w-40" />
              </div>
              <div className="relative pl-6 border-l-2 border-slate-150 space-y-8 ml-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="relative space-y-3">
                    <span className="absolute -left-[2.15rem] top-1 bg-white border-2 border-slate-200 w-5 h-5 rounded-full" />
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="h-5 bg-slate-200 rounded-md w-16" />
                      <div className="h-5 bg-slate-200 rounded-md w-20" />
                      <div className="h-4 bg-slate-200 rounded-md w-24" />
                    </div>
                    <div className="h-5 bg-slate-200 rounded-md w-2/3" />
                    <div className="h-3.5 bg-slate-200 rounded-md w-full" />
                    <div className="h-3.5 bg-slate-200 rounded-md w-11/12" />
                  </div>
                ))}
              </div>
            </div>

            {/* Right Column: Gallery Grid */}
            <div className="lg:col-span-5 p-6 sm:p-8 bg-white/70 backdrop-blur-md border border-slate-200/50 rounded-3xl space-y-6 shadow-sm">
              <div className="pb-3 border-b border-slate-100">
                <div className="h-6 bg-slate-200 rounded-lg w-32" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="space-y-2">
                    <div className="aspect-video bg-slate-200 rounded-2xl w-full" />
                    <div className="h-3 bg-slate-200 rounded-md w-2/3" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const handleInputChange = (section, field, value) => {
    setIsDirty(true);
    if (section) {
      setReport((prev) => ({
        ...prev,
        [section]: {
          ...prev[section],
          [field]: value,
        },
      }));
    } else {
      setReport((prev) => ({
        ...prev,
        [field]: value,
      }));
    }
  };
  const handleDirectChange = (field, value, campIdVal) => {
    setIsDirty(true);
    setReport((prev) => ({
      ...prev,
      [field]: value,
    }));
    if (field === "className" && !isModalMode && campIdVal) {
      navigate(
        `/teacher/camp-report/${encodeURIComponent(value)}/${report.date}/Dailyreport-create?campId=${campIdVal}&campusId=${qCampusId || ""}&editMode=true`,
        { 
          replace: true,
          state: { ...location.state, className: value }
        }
      );
    } else if (field === "date" && !isModalMode && report.className) {
      navigate(
        `/teacher/camp-report/${encodeURIComponent(report.className)}/${value}/Dailyreport-create?campId=${qCampId || (targetClass && targetClass.id) || ""}&campusId=${qCampusId || ""}&editMode=true`,
        { 
          replace: true,
          state: { ...location.state, date: value }
        }
      );
    }
  };
  const handleAddHighlight = () => {
    if (
      !newHighlight.title?.trim() ||
      !newHighlight.startHour ||
      !newHighlight.startMinute ||
      !newHighlight.startPeriod ||
      !newHighlight.endHour ||
      !newHighlight.endMinute ||
      !newHighlight.endPeriod ||
      !newHighlight.description?.trim()
    ) {
      triggerNotification("Please fill in all 4 fields (Title, Start Time, End Time, and Description) to insert a moment.");
      return;
    }
    if (newHighlight.description.trim().split(/\s+/).filter(Boolean).length <= 10) {
      triggerNotification("Description must be more than 10 words.");
      return;
    }
    setIsDirty(true);
    const combinedTime = `${newHighlight.startHour}:${newHighlight.startMinute} ${newHighlight.startPeriod} - ${newHighlight.endHour}:${newHighlight.endMinute} ${newHighlight.endPeriod}`;
    
    if (editingHighlightId) {
      setReport((prev) => ({
        ...prev,
        highlights: prev.highlights.map((h) =>
          h.id === editingHighlightId
            ? {
                ...h,
                title: newHighlight.title,
                description: newHighlight.description,
                iconType: newHighlight.iconType,
                time: combinedTime,
              }
            : h
        ),
      }));
      setEditingHighlightId(null);
    } else {
      const highlight = {
        id: generateHighlightId(),
        title: newHighlight.title,
        description: newHighlight.description,
        iconType: newHighlight.iconType,
        time: combinedTime,
      };
      setReport((prev) => ({
        ...prev,
        highlights: [...prev.highlights, highlight],
      }));
    }

    setNewHighlight({
      title: "",
      description: "",
      iconType: "sparkles",
      startHour: "",
      startMinute: "",
      startPeriod: "",
      endHour: "",
      endMinute: "",
      endPeriod: "",
    });
  };

  const handleEditHighlight = (highlight) => {
    const times = highlight.time.split(" - ");
    const startPart = times[0]?.trim() || "";
    const endPart = times[1]?.trim() || "";

    const startMatch = startPart.match(/^(\d{2}):(\d{2})\s*(AM|PM)$/i);
    const endMatch = endPart.match(/^(\d{2}):(\d{2})\s*(AM|PM)$/i);

    setNewHighlight({
      title: highlight.title,
      description: highlight.description,
      iconType: highlight.iconType || "sparkles",
      startHour: startMatch ? startMatch[1] : "",
      startMinute: startMatch ? startMatch[2] : "",
      startPeriod: startMatch ? startMatch[3].toUpperCase() : "",
      endHour: endMatch ? endMatch[1] : "",
      endMinute: endMatch ? endMatch[2] : "",
      endPeriod: endMatch ? endMatch[3].toUpperCase() : "",
    });
    setEditingHighlightId(highlight.id);
  };

  const handleDeleteHighlight = (id) => {
    setIsDirty(true);
    setReport((prev) => ({
      ...prev,
      highlights: prev.highlights.filter((h) => h.id !== id),
    }));
  };

  const handleBackClick = () => {
    if (isDirty) {
      setShowCloseConfirmModal(true);
    } else {
      if (onClose) onClose();
      else navigate(-1);
    }
  };

  const handleSaveModalImage = () => {
    if (!modalImageLink) return;
    if (report.gallery && report.gallery.length >= 8) {
      triggerNotification("You can only add up to 8 photos.");
      setPendingImages([]);
      setShowImageModal(false);
      return;
    }
    setIsDirty(true);
    const newImg = {
      id: generateImageId() + "_" + Math.random().toString(36).substr(2, 9),
      url: modalImageLink,
      caption: modalImageCaption.trim() || "Classroom activity",
    };
    setReport((prev) => ({
      ...prev,
      gallery: [...(prev.gallery || []), newImg],
    }));

    if (pendingImages.length > 0) {
      const nextUrl = pendingImages[0];
      setModalImageLink(nextUrl);
      setModalImageCaption("");
      setPendingImages(pendingImages.slice(1));
    } else {
      setNewImageLink("");
      setModalImageLink("");
      setModalImageCaption("");
      setShowImageModal(false);
      triggerNotification("Photo(s) added to gallery!");
    }
  };

  const handleDeleteImage = (id) => {
    setIsDirty(true);
    setReport((prev) => ({
      ...prev,
      gallery: prev.gallery.filter((img) => img.id !== id),
    }));
  };

  const handleCloneReport = () => {
    if (!cloneDate) {
      triggerNotification("Please select a date first.");
      return;
    }

    if (!targetClass) {
      triggerNotification("The selected camp is invalid or not found.");
      return;
    }

    if (targetClass.startDate && cloneDate < targetClass.startDate) {
      triggerNotification(`Report date cannot be earlier than camp start date (${targetClass.startDate}).`);
      return;
    }

    if (targetClass.endDate && cloneDate > targetClass.endDate) {
      triggerNotification(`Report date cannot be later than camp end date (${targetClass.endDate}).`);
      return;
    }

    setIsCloning(true);

    const apiPayload = {
      camp_id: targetClass ? String(targetClass.id) : "1",
      report_date: cloneDate ? String(cloneDate).split('T')[0] : cloneDate,
      created_by: user?.id ? String(user.id) : (report.created_by || null),
      created_by_name: currentUserRealName || report.created_by_name || report.teacherName || "",
      subject: report.subject,
      start_time: report.timeStart,
      end_time: report.timeEnd,
      what_we_learned: report.whatWeLearned,
      homework_title: report.homework.title,
      homework_due_date: report.homework.dueDate,
      homework_instructions: report.homework.instructions,
      behavior_observations: report.teacherNotes.behavior,
      learning_insights: report.teacherNotes.performance,
      special_achievements: report.teacherNotes.achievements,
      areas_for_improvement: report.teacherNotes.improvements,
      announcements: report.parentCommunication.announcement,
      upcoming_events: report.parentCommunication.upcomingEvent,
      materials_to_bring: report.parentCommunication.materialsNeeded,
      test_reminders: report.parentCommunication.examReminder,
      timeline_moments: report.highlights.map((h) => ({
        moment_time: h.time,
        title: h.title,
        description: h.description,
        icon_type: h.iconType,
      })),
      gallery_photos: report.gallery.map((img) => ({
        image_url: img.url,
        caption: img.caption || "Classroom activity",
      })),
      attachments: report.homework.attachments.map((att) => ({
        file_path: att,
        file_name: att.split("/").pop() || "attachment",
      })),
      youtube_url: report.youtubeUrl || "",
      youtube_description: report.youtubeDescription || "",
    };

    dailyCampReportCreateService.upsertDailyReport(apiPayload)
      .then(() => {
        triggerNotification("Report successfully copied to new date!");
        setShowCloneModal(false);
        setIsDirty(false);
        setTimeout(() => {
          const classNameParam = encodeURIComponent(report.className || targetClass?.camp_name || "report");
          const targetCampId = qCampId || (targetClass && targetClass.id) || "";
          navigate(`/teacher/camp-report/${classNameParam}/${cloneDate}/Dailyreport-create?campId=${targetCampId}&editMode=true`, { replace: true });
          window.location.reload();
        }, 1000);
      })
      .catch((err) => {
        console.error("Failed to clone report:", err);
        triggerNotification("Failed to copy report. Please verify details.");
      })
      .finally(() => {
        setIsCloning(false);
      });
  };

  const handleTakeAttendanceNavigation = async () => {
    try {
      if (targetClass?.id && report.date) {
        const payload = {
          camp_id: String(targetClass.id),
          report_date: report.date ? String(report.date).split('T')[0] : report.date,
          created_by: user?.id ? String(user.id) : (report.created_by || null),
          created_by_name: currentUserRealName || report.created_by_name || report.teacherName || "",
          subject: report.subject || "",
          start_time: report.timeStart || "09:00 AM",
          end_time: report.timeEnd || "04:00 PM",
          what_we_learned: report.whatWeLearned || "",
          homework_title: report.homework?.title || "",
          homework_due_date: report.homework?.dueDate || "",
          homework_instructions: report.homework?.instructions || "",
          behavior_observations: report.teacherNotes?.behavior || "",
          learning_insights: report.teacherNotes?.performance || "",
          special_achievements: report.teacherNotes?.achievements || "",
          areas_for_improvement: report.teacherNotes?.improvements || "",
          announcements: report.parentCommunication?.announcement || "",
          upcoming_events: report.parentCommunication?.upcomingEvent || "",
          materials_to_bring: report.parentCommunication?.materialsNeeded || "",
          test_reminders: report.parentCommunication?.examReminder || "",
          timeline_moments: (report.highlights || []).map((h) => ({
            moment_time: h.time,
            title: h.title,
            description: h.description,
            icon_type: h.iconType,
          })),
          gallery_photos: (report.gallery || []).map((img) => ({
            image_url: img.url,
            caption: img.caption || "Classroom activity",
          })),
          attachments: (report.homework?.attachments || []).map((att) => ({
            file_url: att,
            file_name: att.split("/").pop() || "attachment",
          })),
          google_review_url: report.googleReviewUrl || "",
          youtube_url: report.youtubeUrl || "",
          youtube_description: report.youtubeDescription || "",
        };
        if (!draftId) {
          const res = await dailyCampReportCreateService.createDraft(payload);
          if (res && res.draft_id) setDraftId(res.draft_id);
        } else {
          await dailyCampReportCreateService.updateDraft(draftId, payload);
        }
      }
    } catch (e) {
      console.warn("Auto-save draft before attendance navigation failed:", e);
    }
    const activeCampId = targetClass?.id || sessionStorage.getItem('activeCampId');
    const campusId = targetClass?.campusId || targetClass?.campus_id || sessionStorage.getItem('activeCampusId');
    const dateParam = report.date ? `?date=${report.date}` : '';
    const targetUrl = (campusId && activeCampId)
      ? `/teacher/attendance/campus/${campusId}/camp/${activeCampId}${dateParam}`
      : activeCampId
      ? `/teacher/attendance?campId=${activeCampId}${report.date ? `&date=${report.date}` : ''}`
      : `/teacher/attendance${dateParam}`;
    window.location.href = targetUrl;
  };

  const handleSubmitReport = () => {
    if (isSavingReport) return;

    if (!report.className) {
      triggerNotification("Please select a camp before saving the report.");
      return;
    }

    if (!targetClass) {
      triggerNotification("The selected camp is invalid or not found.");
      return;
    }

    if (targetClass.startDate && report.date < targetClass.startDate) {
      triggerNotification(`Report date cannot be earlier than camp start date (${targetClass.startDate}).`);
      return;
    }

    if (targetClass.endDate && report.date > targetClass.endDate) {
      triggerNotification(`Report date cannot be later than camp end date (${targetClass.endDate}).`);
      return;
    }

    if (!report.highlights || report.highlights.length < 3) {
      triggerNotification("Please create at least 3 Timeline Moments before saving.");
      return;
    }

    if (!report.gallery || report.gallery.length < 4) {
      triggerNotification("Please add at least 4 photos to the gallery before saving.");
      return;
    }

    if (attendanceStatus?.loaded && attendanceStatus?.hasStudents && !attendanceStatus?.isComplete) {
      setShowAttendanceConfirmModal(true);
      return;
    }

    executeSaveReport();
  };

  const executeSaveReport = () => {
    setIsSavingReport(true);

    const timeNow = getCurrentLocaleTimeString();
    setReport((prev) => ({
      ...prev,
      status: "Submitted",
      submissionTime: timeNow,
      lastUpdated: timeNow,
    }));

    // Call Upsert API
    const apiPayload = {
      camp_id: targetClass ? String(targetClass.id) : "1",
      report_date: report.date ? String(report.date).split('T')[0] : report.date,
      created_by: user?.id ? String(user.id) : (report.created_by || null),
      created_by_name: currentUserRealName || report.created_by_name || report.teacherName || "",
      subject: report.subject,
      start_time: report.timeStart,
      end_time: report.timeEnd,
      what_we_learned: report.whatWeLearned,
      homework_title: report.homework.title,
      homework_due_date: report.homework.dueDate,
      homework_instructions: report.homework.instructions,
      behavior_observations: report.teacherNotes.behavior,
      learning_insights: report.teacherNotes.performance,
      special_achievements: report.teacherNotes.achievements,
      areas_for_improvement: report.teacherNotes.improvements,
      announcements: report.parentCommunication.announcement,
      upcoming_events: report.parentCommunication.upcomingEvent,
      materials_to_bring: report.parentCommunication.materialsNeeded,
      test_reminders: report.parentCommunication.examReminder,
      timeline_moments: report.highlights.map((h) => ({
        moment_time: h.time,
        title: h.title,
        description: h.description,
        icon_type: h.iconType,
      })),
      gallery_photos: report.gallery.map((img) => ({
        image_url: img.url,
        caption: img.caption || "Classroom activity",
      })),
      attachments: report.homework.attachments.map((att) => ({
        file_path: att,
        file_name: att.split("/").pop() || "attachment",
      })),
      pdf_files: report.parentCommunication?.pdf_files || report.pdf_files || [],
      youtube_url: report.youtubeUrl || "",
      youtube_description: report.youtubeDescription || "",
    };

    const savePromise = existingReportId
      ? dailyCampReportCreateService.updateDailyReport(existingReportId, apiPayload)
      : dailyCampReportCreateService.upsertDailyReport(apiPayload);

    savePromise
      .then((res) => {
        if (!existingReportId && res?.report_id) {
          setExistingReportId(res.report_id);
        }
        if (draftId) {
          dailyCampReportCreateService.deleteDraft(draftId)
            .then(() => {
              setDraftId(null);
              setDraftStatus("Not Saved");
            })
            .catch((err) => console.error("Failed to delete draft:", err));
        }
        try {
          const campIdToFetch = targetClass?.id || qCampId;
          const localKey = `levelUp_daily_draft_${campIdToFetch}_${report.date}`;
          localStorage.removeItem(localKey);
          localStorage.removeItem("levelUp_daily_emergency_backup");
        } catch (e) {
          console.warn("Failed to clear local draft key:", e);
        }
        setIsDirty(false);
        triggerNotification("Daily Camp Report has been successfully saved!");
        if (onClose) {
          onClose();
        } else if (qCampusId && qCampId) {
          navigate(`/campus/${qCampusId}/camp/${qCampId}/reports`);
        } else if (qCampusId) {
          navigate(`/campus/${qCampusId}`);
        } else {
          navigate(-1);
        }
      })
      .catch((err) => {
        console.error("Failed to save daily report:", err);
        const errMsg = err.response?.data?.detail || err.message || "Failed to save daily report due to session or network error.";
        setSaveErrorMessage(typeof errMsg === "string" ? errMsg : JSON.stringify(errMsg));

        // Save Emergency Local Backup so teacher work is NEVER lost
        try {
          localStorage.setItem(
            "levelUp_daily_emergency_backup",
            JSON.stringify({
              payload: apiPayload,
              report,
              teacherName: currentUserRealName || report.teacherName,
              timestamp: Date.now(),
            })
          );
        } catch (e) {
          console.warn("Failed to store emergency backup:", e);
        }

        setShowSaveErrorModal(true);
        triggerNotification("Report save failed — your progress has been securely saved locally on your computer.");
      })
      .finally(() => {
        setIsSavingReport(false);
      });
  };

  const handleAutoFillReport = () => {
    setReport((prev) => ({
      ...prev,
      subject: "Science - Solar System Discovery Lab",
      whatWeLearned: "Today, we explored the inner and outer planets of our Solar System. The students built scaled models of Earth, Mars, and Jupiter, and discussed the atmospheric conditions of Venus.",
      highlights: [
        {
          id: "h_1",
          title: "Scale Modeling Activity",
          description: "Students collaborated in small groups to build 3D clay models of their assigned planets, ensuring relative sizing was accurate.",
          iconType: "sparkles",
          time: "10:30 AM - 11:30 AM",
        },
        {
          id: "h_2",
          title: "Atmosphere Q&A",
          description: "An engaging trivia session comparing greenhouse effects on Venus vs. Earth.",
          iconType: "award",
          time: "02:00 PM - 02:30 PM",
        },
        {
          id: "h_3",
          title: "Virtual Reality Tour",
          description: "Using VR headsets to fly through Saturn's rings and land on Mars.",
          iconType: "clipboard",
          time: "03:15 PM - 03:45 PM",
        }
      ],
      gallery: [
        {
          id: "img_1",
          url: "https://images.unsplash.com/photo-1576086213369-97a306d36557?w=800&auto=format&fit=crop&q=60",
          caption: "Students preparing their scaled clay planet models in groups.",
        },
        {
          id: "img_2",
          url: "https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=800&auto=format&fit=crop&q=60",
          caption: "Exploring planetary gravity simulations on tablets.",
        },
        {
          id: "img_3",
          url: "https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=800&auto=format&fit=crop&q=60",
          caption: "Q&A session about the atmospheric conditions of Venus.",
        },
        {
          id: "img_4",
          url: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&auto=format&fit=crop&q=60",
          caption: "Interactive digital board detailing Saturn's ring structure.",
        }
      ],
      homework: {
        title: "Solar System Fact Sheet",
        dueDate: prev.date,
        instructions: "Complete page 42 of the workbook and write 3 interesting facts about Saturn's rings.",
        attachments: [],
      },
      teacherNotes: {
        behavior: "Excellent participation and teamwork observed from all students during the modeling phase.",
        performance: "A strong grasp of the planet ordering and relative scales was demonstrated during the review.",
        achievements: "Special shoutout to Team Jupiter for completing their project ahead of schedule with perfect annotations.",
        improvements: "Encourage students to refine their clean-up habits after messy clay activities.",
      },
      parentCommunication: {
        announcement: "Please note that the upcoming science fair is scheduled for next Friday. Projects should be brought to school by Thursday morning.",
        upcomingEvent: "Science Fair Project Display (Friday, June 26)",
        materialsNeeded: "A standard shoebox is needed for next week's diorama project.",
        examReminder: "No upcoming exams this week.",
      },
      analytics: {
        participation: 95,
        completion: 90,
        attendance: 100,
        engagement: 92,
      },
    }));
    setIsDirty(true);
    triggerNotification("Auto-filled the report with mock test data.");
  };

  const getHighlightIcon = (type) => {
    switch (type) {
      case "sparkles":
        return <Sparkles className="w-5 h-5 text-amber-500" />;
      case "award":
        return <Award className="w-5 h-5 text-indigo-500" />;
      case "clipboard":
        return <Clipboard className="w-5 h-5 text-emerald-500" />;
      default:
        return <CheckCircle className="w-5 h-5 text-blue-500" />;
    }
  };

  const isStepIdValid = (stepId) => {
    if (stepId === "basic") {
      return !!(
        report.className &&
        report.className.trim() !== "" &&
        report.subject &&
        report.subject.trim() !== "" &&
        report.date &&
        report.date.trim() !== "" &&
        report.timeStart &&
        report.timeStart.trim() !== "" &&
        report.timeEnd &&
        report.timeEnd.trim() !== ""
      );
    }
    if (stepId === "learned") {
      return !!(report.whatWeLearned && report.whatWeLearned.trim() !== "");
    }
    if (stepId === "timeline") {
      return !!(report.highlights && report.highlights.length >= 3);
    }
    if (stepId === "gallery") {
      return !!(report.gallery && report.gallery.length >= 4);
    }
    return true;
  };

  const isStepValid = () => {
    return isStepIdValid(reportTab);
  };

  return (
    <div className={`relative overflow-hidden font-sans antialiased text-[#111827] bg-[#F8FAFC] ${isModalMode ? 'h-screen max-h-screen flex flex-col' : 'min-h-screen pb-16'}`}>
      {/* Toast Notification */}
      <AnimatePresence>
        {showNotification && (
          <motion.div
            initial={{ opacity: 0, y: -50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-50 bg-[#102A43] text-white px-6 py-4 rounded-2xl shadow-xl flex items-center gap-3 border border-white/10"
          >
            <CheckCircle className="w-6 h-6 text-[#1865F2] shrink-0" />
            <p className="text-sm font-semibold">{notificationMsg}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Decorative Glow Elements */}
      <>
        <div className="absolute top-0 right-0 w-[40rem] h-[40rem] bg-gradient-to-br from-[#1E3A8A]/5 to-[#1865F2]/5 rounded-full blur-3xl pointer-events-none -z-10" />
        <div className="absolute bottom-10 left-0 w-[30rem] h-[30rem] bg-gradient-to-tr from-[#102A43]/5 to-[#1E3A8A]/5 rounded-full blur-3xl pointer-events-none -z-10" />
      </>

      <div
        ref={printRef}
        className={`w-full px-2 sm:px-4 lg:px-6 pt-16 lg:pt-4 print:p-0 print:m-0 ${isModalMode ? 'flex-1 flex flex-col min-h-0 overflow-hidden' : 'space-y-3 sm:space-y-6'}`}
      >
        {/* Title Bar */}
        {!isPreviewPage && (
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-5 gap-4 animate-in fade-in duration-200">
            <div className="flex items-center gap-4 text-left">
              <button
                type="button"
                onClick={handleBackClick}
                className="flex p-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-slate-500 hover:text-slate-800 transition-all hover:scale-105 active:scale-95 shadow-3xs cursor-pointer shrink-0"
                title="Go Back"
              >
                <ArrowLeft className="w-5 h-5 stroke-[2.5]" />
              </button>
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 animate-pulse" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#1865F2]">{breadcrumbText}</span>
                </div>
                <h2 className="text-2xl font-black text-slate-800 tracking-tight mt-0.5">
                  Daily Camp Report
                </h2>
              </div>
            </div>
            
            <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto mt-4 sm:mt-0 justify-start sm:justify-end">
              {((import.meta.env.DEV || import.meta.env.MODE === 'testing') && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) && (
                <button
                  onClick={handleAutoFillReport}
                  className="text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 font-bold px-4 py-2.5 rounded-xl text-[13px] transition-colors shadow-sm"
                >
                  Auto Fill (Dev)
                </button>
              )}

              <button
                onClick={handleSubmitReport}
                disabled={isSaveDisabled || isSavingReport}
                className="px-5 py-2.5 rounded-xl text-[13px] font-bold flex flex-row items-center justify-center gap-2 bg-[#1865F2]/8 text-[#1865F2] hover:bg-[#1865F2]/12 border border-[#1865F2]/20 shadow-sm shadow-[#1865F2]/10 transition-all hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSavingReport ? (
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                ) : (
                  <Send className="w-4 h-4 flex-shrink-0" />
                )}
                <span className="whitespace-nowrap flex items-center gap-1.5">
                  <span>{existingReportId ? "Update Report" : "Save"}</span>
                  {activeEditMode && draftStatus === "Saved" && lastSavedTime && (
                    <span className="text-[11px] opacity-80 font-normal">
                      (Last: {lastSavedTime})
                    </span>
                  )}
                  {activeEditMode && draftStatus !== "Saved" && draftStatus && (
                    <span className="text-[11px] opacity-80 font-normal">
                      ({draftStatus})
                    </span>
                  )}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* EDIT MODE SCREEN                                               */}
        {/* ============================================================== */}
        {activeEditMode ? (
          <DailyCampReportCreate
            isModalMode={isModalMode}
            reportTab={reportTab}
            setReportTab={setReportTab}
            isStepIdValid={isStepIdValid}
            isStepValid={isStepValid}
            setIsEditMode={setIsEditMode}
            shouldDisableCampSelection={shouldDisableCampSelection}
            isClassDropdownOpen={isClassDropdownOpen}
            setIsClassDropdownOpen={setIsClassDropdownOpen}
            classSearchQuery={classSearchQuery}
            setClassSearchQuery={setClassSearchQuery}
            isActiveExpanded={isActiveExpanded}
            setIsActiveExpanded={setIsActiveExpanded}
            isCompletedExpanded={isCompletedExpanded}
            setIsCompletedExpanded={setIsCompletedExpanded}
            camps={camps}
            report={report}
            targetClass={targetClass}
            handleDirectChange={handleDirectChange}
            getLocalDateString={getLocalDateString}
            newHighlight={newHighlight}
            setNewHighlight={setNewHighlight}
            openTimeDropdown={openTimeDropdown}
            setOpenTimeDropdown={setOpenTimeDropdown}
            isTimeRangeValid={isTimeRangeValid}
            isHighlightFormValid={isHighlightFormValid}
            handleAddHighlight={handleAddHighlight}
            editingHighlightId={editingHighlightId}
            setEditingHighlightId={setEditingHighlightId}
            sortedHighlights={sortedHighlights}
            getHighlightIcon={getHighlightIcon}
            handleEditHighlight={handleEditHighlight}
            handleDeleteHighlight={handleDeleteHighlight}
            hasEnoughHighlights={hasEnoughHighlights}
            hasEnoughGallery={hasEnoughGallery}
            isUploadingImage={isUploadingImage}
            handleImageFileChange={handleImageFileChange}
            newImageLink={newImageLink}
            setNewImageLink={setNewImageLink}
            setModalImageLink={setModalImageLink}
            setModalImageCaption={setModalImageCaption}
            setShowImageModal={setShowImageModal}
            handleDeleteImage={handleDeleteImage}
            setIsDirty={setIsDirty}
            setReport={setReport}
            triggerNotification={triggerNotification}
            handleInputChange={handleInputChange}
            attendanceStatus={attendanceStatus}
            onTakeAttendance={handleTakeAttendanceNavigation}
          />
        ) : (
          <DailyCampReportView
            report={report}
            isUserParent={isUserParent}
            isSubmitted={isSubmitted}
            setIsSubmitted={setIsSubmitted}
            ratings={ratings}
            suggestion={suggestion}
            setSuggestion={setSuggestion}
            handleFeedbackSubmit={handleFeedbackSubmit}
            handleRatingChange={handleRatingChange}
            existingReportId={existingReportId}
            setPreviewImage={setPreviewImage}
            sortedHighlights={sortedHighlights}
          />
        )}
      </div>

      {/* Full screen preview modal */}
      {previewImage && (
        <div
          className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4 backdrop-blur-xs"
          onClick={() => setPreviewImage(null)}
        >
          <div className="relative max-w-4xl max-h-[85vh] w-full flex items-center justify-center">
            <button
              className="absolute -top-12 right-0 p-2 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors"
              onClick={() => setPreviewImage(null)}
            >
              <X className="w-6 h-6" />
            </button>
            <img
              src={previewImage}
              alt="Preview"
              className="max-w-full max-h-[85vh] object-contain rounded-2xl shadow-2xl border border-white/10"
            />
          </div>
        </div>
      )}

      {/* Custom Close Confirmation Modal */}
      <Modal
        open={showCloseConfirmModal}
        onClose={() => setShowCloseConfirmModal(false)}
        size="sm"
        closable={false}
      >
        <div className="text-center p-5 space-y-5">
          <div className="w-12 h-12 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto border border-red-100 shadow-inner">
            <X className="w-6 h-6 text-red-500" />
          </div>

          <div className="space-y-1.5">
            <h3 className="text-lg font-black text-slate-800">
              Discard Changes?
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Are you sure you want to close? Any unsaved edits will be
              permanently lost.
            </p>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => setShowCloseConfirmModal(false)}
              className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 rounded-xl text-xs transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                setShowCloseConfirmModal(false);
                if (onClose) onClose();
                else navigate(-1);
              }}
              className="flex-1 bg-red-600 hover:bg-red-700 text-white font-black py-2.5 rounded-xl text-xs transition-all shadow-sm shadow-red-500/10"
            >
              Discard
            </button>
          </div>
        </div>
      </Modal>

      {/* Attendance Pending Confirmation Modal */}
      <Modal
        open={showAttendanceConfirmModal}
        onClose={() => setShowAttendanceConfirmModal(false)}
        size="sm"
        closable={true}
      >
        <div className="text-center p-5 space-y-5">
          <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto border border-amber-100 shadow-inner">
            <AlertTriangle className="w-6 h-6 text-amber-600" />
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-black text-slate-800">
              Attendance Pending
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed max-w-xs mx-auto font-medium">
              Attendance for this date has not been recorded yet. Would you like to save the report without attendance, or take attendance first?
            </p>
          </div>

          <div className="flex flex-col gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                setShowAttendanceConfirmModal(false);
                handleTakeAttendanceNavigation();
              }}
              className="w-full py-2.5 px-4 bg-[#1865F2] hover:bg-blue-600 text-white rounded-xl text-xs font-black transition-all shadow-sm shadow-blue-500/20 active:scale-98 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>Take Attendance First</span>
              <span>→</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowAttendanceConfirmModal(false);
                executeSaveReport();
              }}
              className="w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all active:scale-98 cursor-pointer"
            >
              Save Without Attendance
            </button>
          </div>
        </div>
      </Modal>

      {/* Image Upload/Caption Confirmation Modal */}
      <Modal
        open={showImageModal}
        onClose={() => {
          setShowImageModal(false);
          setModalImageLink("");
          setModalImageCaption("");
          setPendingImages([]);
        }}
        size="md"
        title={pendingImages.length > 0 ? `Add Photo to Gallery (${pendingImages.length + 1} remaining)` : "Add Photo to Gallery"}
      >
        <div className="space-y-5">
          {modalImageLink && (
            <div className="relative aspect-video rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 flex items-center justify-center">
              <img
                src={modalImageLink}
                alt="Upload preview"
                className="max-h-full max-w-full object-contain"
              />
            </div>
          )}

          <div className="space-y-1.5 text-left">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wide flex items-center gap-0.5">
              <span>Photo Caption / Description</span>
              <span className="text-red-500 font-black">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Students working on science experiment"
              value={modalImageCaption}
              onChange={(e) => setModalImageCaption(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-4 focus:ring-blue-500/10 focus:border-[#1865F2] focus:outline-none transition-all"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              onClick={() => {
                setShowImageModal(false);
                setModalImageLink("");
                setModalImageCaption("");
                setPendingImages([]);
              }}
              className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-3 rounded-xl text-sm transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSaveModalImage}
              disabled={!modalImageCaption.trim()}
              className="flex-1 bg-[#1865F2] hover:bg-[#2563eb] text-white font-black py-3 rounded-xl text-sm transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Save to Gallery
            </button>
          </div>
        </div>
      </Modal>

      {/* Upload Error Modal */}
      <Modal
        open={!!uploadError}
        onClose={() => setUploadError("")}
        size="md"
        title="Image Optimization Required"
      >
        <div className="space-y-4 text-center py-2">
          <div className="w-12 h-12 bg-amber-50 text-amber-500 rounded-full flex items-center justify-center mx-auto mb-2 border border-amber-100">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <p className="text-sm font-semibold text-slate-700 leading-relaxed">
            {uploadError}
          </p>
          
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-left space-y-2 mt-4 shadow-sm">
            <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest">How to fix this:</h4>
            {uploadError?.includes("format") ? (
              <ol className="text-xs font-semibold text-slate-600 space-y-2 list-decimal list-inside ml-1">
                <li>Click to open <a href="https://www.freeconvert.com/image-converter/download" target="_blank" rel="noreferrer" className="text-blue-600 hover:text-blue-700 hover:underline font-black bg-blue-50 px-1 py-0.5 rounded">freeconvert.com</a></li>
                <li>Upload your original image and convert it to JPG or PNG.</li>
                <li>Download the new converted image to your device.</li>
                <li>Return here and upload the new image!</li>
              </ol>
            ) : (
              <ol className="text-xs font-semibold text-slate-600 space-y-2 list-decimal list-inside ml-1">
                <li>Click to open <a href="https://www.iloveimg.com/compress-image" target="_blank" rel="noreferrer" className="text-blue-600 hover:text-blue-700 hover:underline font-black bg-blue-50 px-1 py-0.5 rounded">iloveimg.com/compress-image</a></li>
                <li>Upload your original image to their site and compress it.</li>
                <li>Download the new compressed image to your device.</li>
                <li>Return here and upload the compressed image!</li>
              </ol>
            )}
          </div>

          <div className="pt-2">
            <button
              onClick={() => setUploadError("")}
              className="w-full bg-[#1865F2] hover:bg-[#2563eb] text-white font-bold py-3 rounded-xl text-sm transition-all shadow-md active:translate-y-0.5"
            >
              Got it!
            </button>
          </div>
        </div>
      </Modal>

      {/* Copy Report / Clone Modal */}
      <Modal
        open={showCloneModal}
        onClose={() => {
          if (!isCloning) {
            setShowCloneModal(false);
            setCloneDate("");
          }
        }}
        size="md"
        title="Copy Daily Report to Another Date"
      >
        <div className="space-y-5 text-left">
          <div className="p-4 bg-blue-50/50 border border-blue-100 rounded-2xl flex items-start gap-3">
            <Calendar className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-black text-blue-800 uppercase tracking-wide">New Feature</p>
              <p className="text-[11px] text-blue-600 leading-relaxed font-semibold mt-0.5">
                This option duplicates all the current report highlights, learning details, parent notifications, homework, and gallery photos directly to the chosen new date.
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wide flex items-center gap-0.5">
              <span>Select New Report Date</span>
              <span className="text-red-500 font-black">*</span>
            </label>
            <input
              type="date"
              value={cloneDate}
              onChange={(e) => setCloneDate(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-4 focus:ring-blue-500/10 focus:border-[#1865F2] focus:outline-none transition-all font-semibold"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              disabled={isCloning}
              onClick={() => {
                setShowCloneModal(false);
                setCloneDate("");
              }}
              className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-3 rounded-xl text-sm transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCloneReport}
              disabled={!cloneDate || isCloning}
              className="flex-1 bg-[#1865F2] hover:bg-[#2563eb] text-white font-black py-3 rounded-xl text-sm transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
            >
              {isCloning ? (
                <>
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  <span>Copying...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Copy Report</span>
                </>
              )}
            </button>
          </div>
        </div>
      </Modal>

      {/* Emergency Save Error & Local Recovery Modal */}
      <Modal
        open={showSaveErrorModal}
        onClose={() => setShowSaveErrorModal(false)}
        size="lg"
        title="Report Save Issue — Work Preserved!"
      >
        <div className="space-y-5 text-left">
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-3">
            <div className="p-2 bg-amber-100 rounded-xl text-amber-700 shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-black text-amber-900 uppercase tracking-wide">Work Automatically Saved Locally</p>
              <p className="text-xs text-amber-800 leading-relaxed font-semibold mt-1">
                A session or network error occurred while submitting to the server ({saveErrorMessage || "Session expired or connection interrupted"}).
              </p>
              <p className="text-xs font-extrabold text-amber-900 mt-2">
                🔒 Don't worry! All your typed content, highlights, and notes have been securely saved to your computer's local device storage.
              </p>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
            <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">Recommended Options:</p>
            <ol className="list-decimal list-inside text-xs text-slate-600 space-y-1 font-medium">
              <li>Click <strong>Retry Save</strong> below to attempt submitting again immediately.</li>
              <li>Or click <strong>Copy Text Content</strong> to back up your text before logging out & back in.</li>
            </ol>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                const textSummary = `[DAILY CAMP REPORT]\nCamp: ${report.className}\nDate: ${report.date}\nTeacher: ${report.teacherName}\n\nWHAT WE LEARNED:\n${report.whatWeLearned}\n\nHIGHLIGHTS:\n${(report.highlights || []).map((h) => `- ${h.time}: ${h.title}\n  ${h.description}`).join("\n")}\n\nTEACHER NOTES:\nBehavior: ${report.teacherNotes?.behavior}\nPerformance: ${report.teacherNotes?.performance}\nAchievements: ${report.teacherNotes?.achievements}\nImprovements: ${report.teacherNotes?.improvements}\n\nANNOUNCEMENTS:\n${report.parentCommunication?.announcement}`;
                navigator.clipboard.writeText(textSummary);
                triggerNotification("Full report text copied to clipboard!");
              }}
              className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold py-3 px-4 rounded-xl text-xs transition-colors flex items-center justify-center gap-2"
            >
              <Clipboard className="w-4 h-4 text-slate-600" />
              <span>Copy Text Content</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowSaveErrorModal(false);
                executeSaveReport();
              }}
              className="flex-1 bg-[#1865F2] hover:bg-blue-600 text-white font-black py-3 px-4 rounded-xl text-xs transition-all shadow-md flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              <span>Retry Save Now</span>
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
