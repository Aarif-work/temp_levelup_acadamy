import { useState, useRef, useEffect } from "react";
import { useParams, useLocation } from "react-router-dom";
import { useDataStore } from "@store/useDataStore";
import { useAuthStore } from "@store/auth/useAuthStore";
import { weeklyCampReportViewService } from "@features/camp-report/weekly-view/services/weeklyReportViewApi";


import WeeklyCampReportView from "@features/camp-report/weekly-view";
import WeeklyCampReportCreate from "@features/camp-report/weekly-create";

const getWeekRange = (refDate) => {
  if (!refDate) return { monday: "", friday: "", allDays: [] };
  const parts = refDate.split("-");
  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  
  const d = new Date(year, month, day, 12, 0, 0);
  const dayOfWeek = d.getDay();
  
  const diff = d.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
  const monday = new Date(year, month, diff, 12, 0, 0);
  
  const weekDays = [];
  for (let i = -1; i <= 5; i++) {
    const current = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i, 12, 0, 0);
    const yyyy = current.getFullYear();
    const mm = String(current.getMonth() + 1).padStart(2, "0");
    const dd = String(current.getDate()).padStart(2, "0");
    weekDays.push(`${yyyy}-${mm}-${dd}`);
  }
  return {
    monday: weekDays[1],
    friday: weekDays[5],
    allDays: weekDays
  };
};

export default function WeeklyCampReport({ isEditMode: initialEditMode = false }) {
  const { campId } = useParams();
  const location = useLocation();

  const isEditMode =
    initialEditMode ||
    location.pathname.includes("/edit/") ||
    location.pathname.includes("weeklyreport-create");

  // State & Data hooks for WeeklyCampReportView
  const { camps, activities, teachers, fetchTeachers, fetchCamps } = useDataStore();
  const { isAuthenticated, user, weeklyReportDirectAccessLogin, googleWeeklyReportDirectAccess } = useAuthStore();
  const printRef = useRef(null);

  useEffect(() => {
    if (isEditMode) return;
    fetchCamps().catch((err) => console.error("Failed to fetch camps:", err));
  }, [fetchCamps, isEditMode]);

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isGoogleLoggingIn, setIsGoogleLoggingIn] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [hasVerifiedSession, setHasVerifiedSession] = useState(false);

  const handleInlineLogin = async (e) => {
    e.preventDefault();
    setLoginError("");
    setIsLoggingIn(true);

    const searchParams = new URLSearchParams(location.search);
    const qLogId = searchParams.get('logId') || searchParams.get('log_id');

    const result = await weeklyReportDirectAccessLogin(
      loginEmail,
      loginPassword,
      campId,
      qLogId
    );

    setIsLoggingIn(false);
    if (!result.success) {
      setLoginError(result.error);
    } else {
      if (result.weeklyReport) {
        setCompiledWeeklyReport(result.weeklyReport);
      }
      setHasVerifiedSession(true);
    }
  };

  const handleGoogleInlineLogin = async () => {
    setIsGoogleLoggingIn(true);
    setLoginError("");
    try {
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
      const searchParams = new URLSearchParams(location.search);
      const qLogId = searchParams.get('logId') || searchParams.get('log_id');
      const loginResult = await googleWeeklyReportDirectAccess(googleUser, campId, qLogId);
      if (!loginResult.success) {
        setLoginError(loginResult.error);
      } else {
        if (loginResult.weeklyReport) {
          setCompiledWeeklyReport(loginResult.weeklyReport);
        }
        setHasVerifiedSession(true);
      }
    } catch (err) {
      console.error("Google login error:", err);
      if (err.code === 'auth/popup-closed-by-user') return;
      setLoginError(err.message || "Google authentication failed. Please try again.");
    } finally {
      setIsGoogleLoggingIn(false);
    }
  };

  const [currentRefDate, setCurrentRefDate] = useState(() => {
    const d = new Date();
    return d.toISOString().split("T")[0];
  });

  const [isLoading, setIsLoading] = useState(true);
  const [weeklyReports, setWeeklyReports] = useState([]);
  const [activePhoto, setActivePhoto] = useState(null);
  const targetClass = camps.find((c) => String(c.id) === String(campId));
  const weekRange = getWeekRange(currentRefDate);
  const classTeacher = teachers.find(
    (t) => String(t.id) === String(targetClass?.teacherId)
  );
  const teacherName = classTeacher ? classTeacher.name : "";
  const [compiledWeeklyReport, setCompiledWeeklyReport] = useState(null);

  const resolveInstructorNames = () => {
    if (compiledWeeklyReport?.teacher_names && Array.isArray(compiledWeeklyReport.teacher_names) && compiledWeeklyReport.teacher_names.length > 0) {
      return compiledWeeklyReport.teacher_names.join(", ");
    }
    if (targetClass?.teachers && Array.isArray(targetClass.teachers) && targetClass.teachers.length > 0) {
      const names = targetClass.teachers
        .map((t) => (typeof t === "string" ? t : t.name || t.admin_name || t.teacher_name))
        .filter(Boolean);
      if (names.length > 0) return names.join(", ");
    }
    return (
      (compiledWeeklyReport?.created_by_name && compiledWeeklyReport.created_by_name.trim()) ||
      teacherName ||
      targetClass?.teacher_name ||
      targetClass?.teacherName ||
      "Instructor"
    );
  };

  useEffect(() => {
    if (isEditMode) return; // Only fetch view data if not editing

    // Only fetch from weekly-reports endpoint for teachers/admins, not parents.
    // Parents receive the weekly report data directly from the login API response.
    if (!campId || !isAuthenticated || user?.role === "parent") {
      /* eslint-disable react-hooks/set-state-in-effect */
      setIsLoading(false);
      /* eslint-enable react-hooks/set-state-in-effect */
      return;
    }
    setIsLoading(true);
    weeklyCampReportViewService
      .fetchWeeklyReport(campId)
      .then((data) => {
        const reportObj = data && data.weekly_report ? data.weekly_report : data;
        setCompiledWeeklyReport(reportObj || null);
        if (reportObj && reportObj.created_at) {
          setCurrentRefDate(reportObj.created_at.split("T")[0]);
        }
      })
      .catch((err) => {
        console.warn("No compiled weekly report found or error:", err);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [campId, isAuthenticated, user, isEditMode]);

  const userRole = user?.role;

  useEffect(() => {
    if (isEditMode) return; // Only fetch view data if not editing
    if (!campId || !isAuthenticated) return;

    if (userRole === "parent") {
      // Parents view pre-compiled highlights from compiledWeeklyReport directly,
      // so we do not query individual daily reports to avoid 403 errors.
    } else {
      fetchTeachers().catch((err) =>
        console.error("Failed to fetch teachers:", err)
      );

      const loadClassReports = async () => {
        setIsLoading(true);
        try {
          const response = await weeklyCampReportViewService.fetchTeacherReports(campId);
          setWeeklyReports(response || []);
        } catch (error) {
          console.error("Failed to fetch camp reports:", error);
          const filtered = activities.filter(
            (act) => String(act.campId) === String(campId)
          );
          const mapped = filtered.map((act) => ({
            report_date: act.date,
            subject: act.title || "Camp Report",
            what_we_learned: act.description,
            gallery_photos: act.images
              ? act.images.map((img) => ({ image_url: img, caption: "" }))
              : [],
            behavior_observations: act.teacherNotes || "",
            special_achievements: "Excellent learning pace.",
            timeline_moments: [],
          }));
          setWeeklyReports(mapped);
        } finally {
          setIsLoading(false);
        }
      };

      loadClassReports();
    }
  }, [campId, isAuthenticated, userRole, currentRefDate, isEditMode, activities, fetchTeachers]);

  // Only include actual reports that fall within the active week
  const activeWeekReports = (() => {
    if (compiledWeeklyReport && compiledWeeklyReport.daily_report_stats && compiledWeeklyReport.daily_report_stats.length > 0) {
      const stats = compiledWeeklyReport.daily_report_stats || [];
      const highlights = compiledWeeklyReport.highlights || [];
      return stats.map((stat) => {
        const statDate = String(stat.report_date);
        const matchingHighlight = highlights.find(
          (h) => String(h.date) === statDate
        );
        return {
          id: stat.report_id || statDate,
          report_id: stat.report_id || statDate,
          report_date: statDate,
          date: statDate,
          watched_count: stat.watched_count ?? 0,
          total_members: stat.total_members || compiledWeeklyReport?.total_members_count || 0,
          subject:
            matchingHighlight?.subject ||
            matchingHighlight?.title ||
            "Daily Camp Report",
          what_we_learned: matchingHighlight?.learned || "",
        };
      }).sort((a, b) => b.date.localeCompare(a.date));
    }

    if (weeklyReports && weeklyReports.length > 0) {
      return [...weeklyReports].map((r) => {
        const rDate = String(r.report_date || r.date || "");
        const stat = compiledWeeklyReport?.daily_report_stats?.find(s => String(s.report_date) === rDate);
        return {
          ...r,
          report_date: rDate,
          date: rDate,
          watched_count: r.watched_count ?? r.views ?? stat?.watched_count ?? 0,
          total_members: r.total_members ?? stat?.total_members ?? compiledWeeklyReport?.total_members_count ?? 0,
        };
      }).sort((a, b) => b.date.localeCompare(a.date));
    }

    if (compiledWeeklyReport && compiledWeeklyReport.highlights && compiledWeeklyReport.highlights.length > 0) {
      const uniqueMap = new Map();
      compiledWeeklyReport.highlights.forEach((hl) => {
        const hlDate = String(hl.date);
        if (hl.date && !uniqueMap.has(hlDate)) {
          const stat = compiledWeeklyReport.daily_report_stats?.find(s => String(s.report_date) === hlDate);
          uniqueMap.set(hlDate, {
            id: hlDate,
            report_id: hlDate,
            report_date: hlDate,
            date: hlDate,
            watched_count: stat ? stat.watched_count : 0,
            total_members: stat ? stat.total_members : (compiledWeeklyReport?.total_members_count || 0),
            subject: hl.subject || hl.title || "Daily Camp Report",
            what_we_learned: hl.learned || "",
          });
        }
      });
      return Array.from(uniqueMap.values()).sort((a, b) => b.date.localeCompare(a.date));
    }

    return [];
  })();

  const parseTimeToMinutes = (timeStr) => {
    if (!timeStr) return 0;
    const startPart = timeStr.split("-")[0].trim();
    const match = startPart.match(/(\d+):(\d+)\s*(AM|PM)/i);
    if (!match) {
      const simpleMatch = startPart.match(/(\d+)\s*(AM|PM)/i);
      if (simpleMatch) {
        let hours = parseInt(simpleMatch[1], 10);
        const ampm = simpleMatch[2].toUpperCase();
        if (ampm === "PM" && hours < 12) hours += 12;
        if (ampm === "AM" && hours === 12) hours = 0;
        return hours * 60;
      }
      return 0;
    }
    let hours = parseInt(match[1], 10);
    const minutes = parseInt(match[2], 10);
    const ampm = match[3].toUpperCase();
    if (ampm === "PM" && hours < 12) hours += 12;
    if (ampm === "AM" && hours === 12) hours = 0;
    return hours * 60 + minutes;
  };

  const weeklyHighlights = (() => {
    let list = [];
    if (compiledWeeklyReport && compiledWeeklyReport.highlights) {
      list = compiledWeeklyReport.highlights.map(hl => ({
        date: hl.date,
        time: hl.time || "09:00 AM",
        subject: hl.subject || "",
        learned: hl.learned || "",
        achievement: hl.insight || hl.achievement || "",
      }));
    } else if (activeWeekReports.length > 0) {
      list = activeWeekReports.map(r => {
        return {
          date: r.report_date || r.date,
          time: r.start_time || r.timeStart || "09:00 AM",
          subject: r.subject || "",
          learned: r.what_we_learned || "",
          achievement: r.special_achievements || r.behavior_observations || ""
        };
      });
    }

    return list.sort((a, b) => {
      const dateCompare = (a.date || "").localeCompare(b.date || "");
      if (dateCompare !== 0) return dateCompare;
      return parseTimeToMinutes(a.time) - parseTimeToMinutes(b.time);
    });
  })();

  const displayPhotos = (() => {
    if (compiledWeeklyReport && compiledWeeklyReport.moments) {
      return compiledWeeklyReport.moments.map((m) => ({
        url: m.image_url || m.photo_url || m,
        caption: m.caption || "Classroom highlight",
      }));
    }
    const rawPhotos = activeWeekReports.flatMap((r) =>
      (r.gallery_photos || []).map((p) => ({
        url: p.image_url || p.photo_url || p,
        caption: p.caption || "Classroom highlight",
      }))
    );
    return rawPhotos;
  })();

  const spotlightPhotos = displayPhotos;

  const isStaffUser = Boolean(
    isAuthenticated &&
    user?.role &&
    ["super_admin", "special_admin", "group_admin", "admin", "teacher"].includes(user.role)
  );
  const needsVerification = !isStaffUser && !hasVerifiedSession;

  if (isEditMode) {
    return <WeeklyCampReportCreate />;
  }

  return (
    <WeeklyCampReportView
      campId={campId}
      targetClass={targetClass}
      weekRange={weekRange}
      instructorNames={resolveInstructorNames()}
      compiledWeeklyReport={compiledWeeklyReport}
      weeklyHighlights={weeklyHighlights}
      spotlightPhotos={spotlightPhotos}
      activeWeekReports={weeklyReports}
      activePhoto={activePhoto}
      setActivePhoto={setActivePhoto}
      isLoading={isLoading}
      needsVerification={needsVerification}
      loginEmail={loginEmail}
      setLoginEmail={setLoginEmail}
      loginPassword={loginPassword}
      setLoginPassword={setLoginPassword}
      loginError={loginError}
      isLoggingIn={isLoggingIn}
      isGoogleLoggingIn={isGoogleLoggingIn}
      showPassword={showPassword}
      setShowPassword={setShowPassword}
      handleInlineLogin={handleInlineLogin}
      handleGoogleInlineLogin={handleGoogleInlineLogin}
      printRef={printRef}
    />
  );
}
