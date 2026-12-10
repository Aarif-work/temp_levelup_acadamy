import { useState, useEffect, useMemo, useRef } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle,
  Copy,
  Send,
  Sparkles,
  Search,
  FileText,
  Plus,
  Trash2,
  X,
  XCircle,
  Image as ImageIcon,
  Upload,
} from "lucide-react";
import { weeklyCampReportCreateService } from "@features/camp-report/weekly-create/services/weeklyReportCreateApi";
import { useDataStore } from "@store/useDataStore";
import api from "@shared/services/api";

const normalizeDate = (dStr) => {
  if (!dStr) return "";
  try {
    const isoDate = dStr.includes("T") ? dStr.split("T")[0] : dStr;
    return isoDate.trim();
  } catch {
    return dStr;
  }
};

export default function WeeklyCampReportCreate() {
  const { campId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const campusId = searchParams.get("campusId") || searchParams.get("campusid") || "";

  const { camps, campuses, fetchCamps, fetchCampuses } = useDataStore();

  useEffect(() => {
    fetchCamps();
    fetchCampuses();
  }, [fetchCamps, fetchCampuses]);

  const activeCamp = camps.find((c) => String(c.id || c.camp_id) === String(campId));
  const activeCampus = campuses.find((c) => String(c.campus_id || c.id) === String(campusId || activeCamp?.campusId || activeCamp?.campus_id));
  const breadcrumbText = activeCampus && activeCamp 
    ? `${activeCampus.name || activeCampus.campus_name} / ${activeCamp.name || activeCamp.camp_name}`
    : activeCampus
      ? activeCampus.name || activeCampus.campus_name
      : "Workspace Console";

  // State Variables
  const [weeklyReport, setWeeklyReport] = useState(null);
  const [weeklySummary, setWeeklySummary] = useState("");
  const [weeklyWhatsComingNext, setWeeklyWhatsComingNext] = useState("");
  const [weeklyNextCampDate, setWeeklyNextCampDate] = useState("");
  const [weeklyPdfFiles, setWeeklyPdfFiles] = useState([]);
  const [weeklyBannerImageUrl, setWeeklyBannerImageUrl] = useState("");
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);

  // Draft Management states
  const [draftId, setDraftId] = useState(null);
  const [draftStatus, setDraftStatus] = useState("Not Saved");
  const [lastSavedTime, setLastSavedTime] = useState("");
  const [offlineQueue, setOfflineQueue] = useState([]);
  const [isDirty, setIsDirty] = useState(false);

  const [weeklyReportStep, setWeeklyReportStep] = useState(1);
  const [isCreatingWeeklyReport, setIsCreatingWeeklyReport] = useState(false);
  const [preparingWeeklyReport, setPreparingWeeklyReport] = useState(true);

  // Selection states for weekly report compilation
  const [availableHighlights, setAvailableHighlights] = useState([]);
  const [selectedHighlights, setSelectedHighlights] = useState([]);
  const [availableMoments, setAvailableMoments] = useState([]);
  const [selectedMoments, setSelectedMoments] = useState([]);
  const [dailySummaries, setDailySummaries] = useState([]);
  const [availableDailyPdfFiles, setAvailableDailyPdfFiles] = useState([]);
  const [students, setStudents] = useState([]);
  const [studentComments, setStudentComments] = useState({});
  const [studentSearchQuery, setStudentSearchQuery] = useState("");

  // Dropdown / Date Filter States
  const [dailySummaryActiveDate, setDailySummaryActiveDate] = useState("All");
  const [dailySummaryDropdownOpen, setDailySummaryDropdownOpen] = useState(false);
  const [weeklyReportStep2ActiveDate, setWeeklyReportStep2ActiveDate] = useState("All");
  const [weeklyReportStep2DropdownOpen, setWeeklyReportStep2DropdownOpen] = useState(false);
  const [weeklyReportStep3ActiveDate, setWeeklyReportStep3ActiveDate] = useState("All");
  const [weeklyReportStep3DropdownOpen, setWeeklyReportStep3DropdownOpen] = useState(false);
  const [previewImageUrl, setPreviewImageUrl] = useState(null);

  // Notification State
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

  const fetchedCampIdRef = useRef(null);

  useEffect(() => {
    if (!campId || fetchedCampIdRef.current === campId) return;
    fetchedCampIdRef.current = campId;

    setPreparingWeeklyReport(true);
    setDraftId(null);
    setDraftStatus("Not Saved");

    const todayDate = new Date().toISOString().split("T")[0];

    Promise.all([
      weeklyCampReportCreateService.checkReportExists(campId, todayDate).catch(() => ({ exists: false })),
      weeklyCampReportCreateService.prepareWeeklyReport(campId).catch(() => ({
        highlights: [],
        moments: [],
        daily_summaries: [],
      })),
      api.get(`/teacher/camps/${campId}/students`).catch(() => ({ data: [] }))
    ])
      .then(async ([checkRes, prepareData, studentsRes]) => {
        const highlights = prepareData?.highlights || [];
        const moments = prepareData?.moments || [];
        const summaries = prepareData?.daily_summaries || [];
        const dailyPdfs = prepareData?.daily_pdf_files || [];
        const studentList = studentsRes.data || [];

        setAvailableHighlights(highlights);
        setAvailableMoments(moments);
        setDailySummaries(summaries);
        setAvailableDailyPdfFiles(dailyPdfs);
        setStudents(studentList);

        if (checkRes && checkRes.exists) {
          // Official report exists, load it
          try {
            const reportData = await weeklyCampReportCreateService.fetchWeeklyReport(campId);
            const wr = reportData || null;
            setWeeklyReport(wr);
            if (wr) {
              setWeeklySummary(wr.summary || "");
              setWeeklyWhatsComingNext(wr.whats_coming_next || "");
              setWeeklyNextCampDate(wr.next_camp_date || "");
              setSelectedHighlights(wr.highlights || []);
              setSelectedMoments(wr.moments || []);
              setWeeklyPdfFiles(wr.pdf_files || []);
              setWeeklyBannerImageUrl(wr.banner_image_url || "");
              triggerNotification("Weekly report already exists. Editing existing report.");
              
              // Load student comments for this report
              try {
                const commentsData = await weeklyCampReportCreateService.fetchWeeklyReportComments(wr.weekly_report_id);
                const mappedComments = {};
                if (Array.isArray(commentsData)) {
                  commentsData.forEach(c => {
                    mappedComments[c.student_id] = {
                      category_1: c.category_1 || "",
                      category_2: c.category_2 || "",
                      category_3: c.category_3 || "",
                      comments: c.comments || "",
                      is_top_student: c.is_top_student || false
                    };
                  });
                }
                setStudentComments(mappedComments);
              } catch (cErr) {
                console.warn("Failed to load weekly report student comments:", cErr);
              }
            }
          } catch {
            console.log("No existing weekly report found, checking for draft...");
          }
        } else {
          // Official report does not exist, check for draft
          try {
            const draftData = await weeklyCampReportCreateService.getDraft(campId, todayDate);
            if (draftData && draftData.draft_id) {
              setDraftId(draftData.draft_id);
              setWeeklySummary(draftData.summary || "");
              setWeeklyWhatsComingNext(draftData.whats_coming_next || "");
              setWeeklyNextCampDate(draftData.next_camp_date || "");
              setSelectedHighlights(draftData.highlights || []);
              setSelectedMoments(draftData.moments || []);
              setWeeklyPdfFiles(draftData.pdf_files || []);
              setWeeklyBannerImageUrl(draftData.banner_image_url || "");
              const rawComments = draftData.student_comments || {};
              const enrolledIds = new Set(studentList.map(s => String(s.student_id || s.id)));
              const cleanedComments = {};
              Object.entries(rawComments).forEach(([sid, val]) => {
                if (enrolledIds.has(String(sid))) {
                  cleanedComments[sid] = val;
                }
              });
              setStudentComments(cleanedComments);
              triggerNotification("Unsaved draft restored.");
            } else {
              // Create empty form or restore from LocalStorage
              const localBackup = localStorage.getItem("levelUp_weekly_draft_" + campId);
              if (localBackup) {
                try {
                  const parsed = JSON.parse(localBackup);
                  if (parsed && (parsed.weeklySummary || parsed.selectedHighlights?.length > 0 || parsed.selectedMoments?.length > 0 || parsed.weeklyPdfFiles?.length > 0 || parsed.weeklyBannerImageUrl)) {
                    setWeeklySummary(parsed.weeklySummary || "");
                    setWeeklyWhatsComingNext(parsed.weeklyWhatsComingNext || "");
                    setWeeklyNextCampDate(parsed.weeklyNextCampDate || "");
                    setSelectedHighlights(parsed.selectedHighlights || []);
                    setSelectedMoments(parsed.selectedMoments || []);
                    setWeeklyPdfFiles(parsed.weeklyPdfFiles || []);
                    setWeeklyBannerImageUrl(parsed.weeklyBannerImageUrl || "");
                    const rawLocal = parsed.studentComments || {};
                    const enrolledIds = new Set(studentList.map(s => String(s.student_id || s.id)));
                    const cleanedLocal = {};
                    Object.entries(rawLocal).forEach(([sid, val]) => {
                      if (enrolledIds.has(String(sid))) {
                        cleanedLocal[sid] = val;
                      }
                    });
                    setStudentComments(cleanedLocal);
                    setDraftStatus("Restored Local Draft");
                    triggerNotification("Restored unsaved weekly report progress from local device storage!");
                  }
                } catch (e) {
                  console.warn("Failed to restore local weekly draft:", e);
                }
              } else {
                setWeeklyReport(null);
                setWeeklySummary("");
                setWeeklyWhatsComingNext("");
                setSelectedHighlights([]);
                setSelectedMoments([]);
                setWeeklyPdfFiles([]);
                setWeeklyBannerImageUrl("");
              }
            }
          } catch (err) {
            console.error("Failed to load weekly draft:", err);
            const localBackup = localStorage.getItem("levelUp_weekly_draft_" + campId);
            if (localBackup) {
              try {
                const parsed = JSON.parse(localBackup);
                if (parsed && (parsed.weeklySummary || parsed.selectedHighlights?.length > 0)) {
                  setWeeklySummary(parsed.weeklySummary || "");
                  setWeeklyWhatsComingNext(parsed.weeklyWhatsComingNext || "");
                  setWeeklyNextCampDate(parsed.weeklyNextCampDate || "");
                  setSelectedHighlights(parsed.selectedHighlights || []);
                  setSelectedMoments(parsed.selectedMoments || []);
                  setWeeklyBannerImageUrl(parsed.weeklyBannerImageUrl || "");
                  setStudentComments(parsed.studentComments || {});
                  setDraftStatus("Restored Local Draft");
                  triggerNotification("Restored unsaved weekly report progress from local device storage!");
                }
              } catch (e) {
                console.warn("Failed to parse local backup:", e);
              }
            }
          }
        }
      })
      .catch((err) => {
        console.error("Failed to load weekly report data:", err);
        triggerNotification("Failed to load weekly report data.", "error");
      })
      .finally(() => {
        setPreparingWeeklyReport(false);
        setIsDirty(false);
      });
  }, [campId]);

  const isInitialMount = useRef(true);
  useEffect(() => {
    if (preparingWeeklyReport) {
      isInitialMount.current = true;
      return;
    }
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    setIsDirty(true);
  }, [weeklySummary, weeklyWhatsComingNext, weeklyNextCampDate, selectedHighlights, selectedMoments, weeklyBannerImageUrl, preparingWeeklyReport]);

  const autoSaveTimerRef = useRef(null);

  // Debounced auto-save draft effect
  useEffect(() => {
    if (!isDirty || preparingWeeklyReport) return;

    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    autoSaveTimerRef.current = setTimeout(() => {
      setDraftStatus("Saving...");
      const payload = {
        camp_id: String(campId),
        report_type: "weekly",
        report_date: new Date().toISOString().split("T")[0],
        summary: weeklySummary || null,
        whats_coming_next: weeklyWhatsComingNext || null,
        next_camp_date: weeklyNextCampDate || null,
        highlights: selectedHighlights,
        moments: selectedMoments,
        pdf_files: weeklyPdfFiles,
        banner_image_url: weeklyBannerImageUrl || null,
        student_comments: studentComments,
      };

      // Always store local device backup synchronously
      try {
        const localKey = `levelUp_weekly_draft_${campId}`;
        localStorage.setItem(localKey, JSON.stringify({
          weeklySummary,
          weeklyWhatsComingNext,
          weeklyNextCampDate,
          selectedHighlights,
          selectedMoments,
          weeklyPdfFiles,
          weeklyBannerImageUrl,
          studentComments,
          timestamp: Date.now(),
        }));
      } catch (e) {
        console.warn("LocalStorage weekly auto-save warning:", e);
      }

      if (!navigator.onLine) {
        setDraftStatus("Offline");
        setOfflineQueue((prev) => [...prev, payload]);
        return;
      }

      const saveDraftCall = async (retryCount = 0) => {
        try {
          if (!draftId) {
            const res = await weeklyCampReportCreateService.createDraft(payload);
            if (res && res.draft_id) {
              setDraftId(res.draft_id);
            }
          } else {
            await weeklyCampReportCreateService.updateDraft(draftId, payload);
          }
          setDraftStatus("Saved");
          setLastSavedTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        } catch (err) {
          console.error("Weekly draft save failed:", err);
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
  }, [weeklySummary, weeklyWhatsComingNext, weeklyNextCampDate, selectedHighlights, selectedMoments, weeklyPdfFiles, weeklyBannerImageUrl, studentComments, isDirty, draftId, campId, preparingWeeklyReport]);

  // Sync offline draft queue when connection returns
  useEffect(() => {
    const handleOnline = async () => {
      if (offlineQueue.length > 0) {
        setDraftStatus("Saving...");
        const latestPayload = offlineQueue[offlineQueue.length - 1];
        try {
          if (!draftId) {
            const res = await weeklyCampReportCreateService.createDraft(latestPayload);
            if (res && res.draft_id) {
              setDraftId(res.draft_id);
            }
          } else {
            await weeklyCampReportCreateService.updateDraft(draftId, latestPayload);
          }
          setDraftStatus("Saved");
          setLastSavedTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
          setOfflineQueue([]);
        } catch (err) {
          console.error("Failed to sync offline weekly draft:", err);
          setDraftStatus("Save Failed");
        }
      }
    };

    window.addEventListener("online", handleOnline);
    return () => window.removeEventListener("online", handleOnline);
  }, [offlineQueue, draftId]);


  // Memoized lists & values
  const dailySummaryUniqueDates = useMemo(() => {
    const dates = new Set();
    dailySummaries.forEach((s) => {
      if (s.date) dates.add(normalizeDate(s.date));
    });
    return Array.from(dates).sort((a, b) => new Date(a) - new Date(b));
  }, [dailySummaries]);

  const filteredDailySummaries = useMemo(() => {
    if (dailySummaryActiveDate === "All") return dailySummaries;
    return dailySummaries.filter(
      (s) => normalizeDate(s.date) === dailySummaryActiveDate
    );
  }, [dailySummaries, dailySummaryActiveDate]);

  const weeklyReportUniqueDates = useMemo(() => {
    const dates = new Set();
    availableHighlights.forEach((h) => {
      if (h.date) dates.add(normalizeDate(h.date));
    });
    availableMoments.forEach((m) => {
      if (m.date) dates.add(normalizeDate(m.date));
    });
    return Array.from(dates).sort((a, b) => new Date(a) - new Date(b));
  }, [availableHighlights, availableMoments]);

  const visibleHighlights = useMemo(() => {
    return availableHighlights.filter(
      (hl) =>
        weeklyReportStep2ActiveDate === "All" ||
        normalizeDate(hl.date) === normalizeDate(weeklyReportStep2ActiveDate)
    );
  }, [availableHighlights, weeklyReportStep2ActiveDate]);

  const areAllHighlightsChecked = useMemo(() => {
    return (
      visibleHighlights.length > 0 &&
      visibleHighlights.every((hl) =>
        selectedHighlights.some(
          (item) =>
            item.date === hl.date &&
            item.time === hl.time &&
            item.subject === hl.subject
        )
      )
    );
  }, [visibleHighlights, selectedHighlights]);

  const handleToggleSelectAllHighlights = () => {
    if (areAllHighlightsChecked) {
      setSelectedHighlights(
        selectedHighlights.filter(
          (item) =>
            !visibleHighlights.some(
              (hl) =>
                hl.date === item.date &&
                hl.time === item.time &&
                hl.subject === item.subject
            )
        )
      );
    } else {
      const newSelections = [...selectedHighlights];
      visibleHighlights.forEach((hl) => {
        const alreadyExists = newSelections.some(
          (item) =>
            item.date === hl.date &&
            item.time === hl.time &&
            item.subject === hl.subject
        );
        if (!alreadyExists) {
          newSelections.push(hl);
        }
      });
      setSelectedHighlights(newSelections);
    }
  };

  const visibleMoments = useMemo(() => {
    return availableMoments.filter(
      (mom) =>
        weeklyReportStep3ActiveDate === "All" ||
        normalizeDate(mom.date) === normalizeDate(weeklyReportStep3ActiveDate)
    );
  }, [availableMoments, weeklyReportStep3ActiveDate]);

  const areAllMomentsChecked = useMemo(() => {
    return (
      visibleMoments.length > 0 &&
      visibleMoments.every((mom) =>
        selectedMoments.some((item) => item && item.image_url === mom.image_url)
      )
    );
  }, [visibleMoments, selectedMoments]);

  const handleToggleSelectAllMoments = () => {
    if (areAllMomentsChecked) {
      setSelectedMoments(
        selectedMoments.filter(
          (item) => item && !visibleMoments.some((mom) => mom.image_url === item.image_url)
        )
      );
    } else {
      const newSelections = [...selectedMoments];
      visibleMoments.forEach((mom) => {
        const alreadyExists = newSelections.some(
          (item) => item && item.image_url === mom.image_url
        );
        if (!alreadyExists) {
          newSelections.push(mom);
        }
      });
      setSelectedMoments(newSelections);
    }
  };

  const isStudentFeedbackValid = useMemo(() => {
    if (!students || students.length === 0) return true;
    return students.every((student) => {
      const sId = student.student_id || student.id;
      const feedback = studentComments[sId] || studentComments[student.id] || studentComments[student.student_id] || {};
      const hasCategory = !!(feedback.category_1 || feedback.category_2 || feedback.category_3);
      const hasComment = !!(feedback.comments && feedback.comments.trim());
      return hasCategory && hasComment;
    });
  }, [students, studentComments]);

  const handleCreateWeeklyReport = async () => {
    if (!weeklySummary.trim()) {
      triggerNotification("Please enter a Weekly Overview Summary before saving.", "error");
      setWeeklyReportStep(1);
      return;
    }
    if (selectedHighlights.length < 5) {
      triggerNotification("Please select at least 5 Weekly Highlights before saving.", "error");
      setWeeklyReportStep(3);
      return;
    }
    if (selectedMoments.length < 5) {
      triggerNotification("Please select at least 5 Class Moments photos before saving.", "error");
      setWeeklyReportStep(4);
      return;
    }
    const enrolledIds = new Set(students.map(s => String(s.student_id || s.id)));
    const hasTopStudent = Object.entries(studentComments).some(([sid, c]) => enrolledIds.has(String(sid)) && c && c.is_top_student);
    if (!hasTopStudent) {
      triggerNotification("Please select at least 1 Top Performer student before saving.", "error");
      setWeeklyReportStep(5);
      return;
    }
    if (!isStudentFeedbackValid) {
      triggerNotification("Please select 1–3 behavioral badges and write a personalized comment for every student before saving.", "error");
      setWeeklyReportStep(6);
      return;
    }

    setIsCreatingWeeklyReport(true);
    try {
      const payload = {
        camp_id: campId,
        summary: weeklySummary || null,
        whats_coming_next: weeklyWhatsComingNext || null,
        next_camp_date: weeklyNextCampDate ? weeklyNextCampDate : null,
        highlights: selectedHighlights,
        moments: selectedMoments,
        pdf_files: weeklyPdfFiles,
        banner_image_url: weeklyBannerImageUrl || null,
      };

      let wReportId = weeklyReport?.weekly_report_id;

      if (weeklyReport && weeklyReport.weekly_report_id) {
        await weeklyCampReportCreateService.updateWeeklyReport(weeklyReport.weekly_report_id, payload);
      } else {
        const createdReport = await weeklyCampReportCreateService.createWeeklyReport(payload);
        wReportId = createdReport?.weekly_report_id;
      }

      // Save student comments & categories if we have a report ID
      if (wReportId) {
        const commentsList = Object.entries(studentComments)
          .filter(([studentId]) => enrolledIds.has(String(studentId)))
          .map(([studentId, feedback]) => ({
            student_id: studentId,
            category_1: feedback.category_1 || null,
            category_2: feedback.category_2 || null,
            category_3: feedback.category_3 || null,
            comments: feedback.comments || null,
            is_top_student: feedback.is_top_student || false
          }));
        await weeklyCampReportCreateService.saveWeeklyReportComments(wReportId, commentsList);
      }

      if (draftId) {
        try {
          await weeklyCampReportCreateService.deleteDraft(draftId);
          setDraftId(null);
          setDraftStatus("Not Saved");
        } catch (err) {
          console.error("Failed to delete draft:", err);
        }
      }

      handleBackClick();
    } catch (error) {
      console.error("Failed to save weekly report:", error);
      alert(
        "Failed to save weekly report: " +
          (error.response?.data?.detail || error.message)
      );
    } finally {
      setIsCreatingWeeklyReport(false);
    }
  };

  const handleBackClick = () => {
    if (campusId && campId) {
      navigate(`/campus/${campusId}/camp/${campId}/reports`);
    } else if (campusId) {
      navigate(`/campus/${campusId}`);
    } else {
      navigate(-1);
    }
  };

  return (
    <div className="relative font-sans antialiased text-[#111827] bg-[#F8FAFC] min-h-screen pb-16">
      {/* Toast Notification */}
      <AnimatePresence>
        {notification.show && (
          <motion.div
            initial={{ opacity: 0, y: -50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-50 bg-[#102A43] text-white px-6 py-4 rounded-2xl shadow-xl flex items-center gap-3 border border-white/10"
          >
            {notification.type === "success" ? (
              <CheckCircle className="w-6 h-6 text-emerald-500 shrink-0" />
            ) : (
              <XCircle className="w-6 h-6 text-rose-500 shrink-0" />
            )}
            <p className="text-sm font-semibold">{notification.message}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="w-full min-h-screen px-2 sm:px-4 lg:px-6 pt-6 pb-20 space-y-4 flex flex-col">
        {/* Title Bar */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-5 gap-4">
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
                <span className="text-[10px] font-black uppercase tracking-widest text-[#1865F2]">
                  {breadcrumbText}
                </span>
              </div>
              <h2 className="text-2xl font-black text-slate-800 tracking-tight mt-0.5">
                Weekly Camp Report
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto mt-2 sm:mt-0">
            {((import.meta.env.DEV || import.meta.env.MODE === 'testing') && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) && (
              <button
                onClick={() => {
                  setWeeklySummary("Weekly summary auto-fill text for testing purposes. Today, we built and coded amazing structures!");
                  setWeeklyWhatsComingNext("Next week we will dive deep into variables and advanced conditionals.");
                }}
                className="text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 font-bold px-4 py-2.5 rounded-xl text-[13px] transition-colors shadow-sm cursor-pointer"
              >
                Auto Fill (Dev)
              </button>
            )}
            <button
              onClick={handleCreateWeeklyReport}
              disabled={isCreatingWeeklyReport}
              className="px-5 py-2.5 rounded-xl text-[13px] font-bold flex flex-row items-center justify-center gap-2 bg-[#1865F2] hover:bg-blue-600 text-white shadow-sm transition-all hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isCreatingWeeklyReport ? (
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              ) : (
                <Send className="w-4 h-4 flex-shrink-0" />
              )}
              <span className="whitespace-nowrap flex items-center gap-1.5">
                <span>{weeklyReport && weeklyReport.weekly_report_id ? "Update Report" : "Save"}</span>
                {draftStatus === "Saved" && lastSavedTime && (
                  <span className="text-[11px] opacity-80 font-normal">
                    (Last: {lastSavedTime})
                  </span>
                )}
                {draftStatus !== "Saved" && draftStatus && (
                  <span className="text-[11px] opacity-80 font-normal">
                    ({draftStatus})
                  </span>
                )}
              </span>
            </button>
          </div>
        </div>

        {/* Top Stepper Navigation & Controls */}
        <div className="flex flex-col md:flex-row items-center justify-between w-full max-w-5xl mx-auto gap-2 md:gap-6 px-2 sm:px-4 pt-2 pb-3 md:pb-6 border-b border-slate-100/60">
          {/* Stepper Numbers */}
          <div className="relative flex items-center justify-between flex-1 max-w-xl w-full mb-4 md:mb-0">
            {/* Connecting Line (Background) */}
            <div className="absolute left-4 right-4 sm:left-6 sm:right-6 top-[14px] sm:top-[16px] -translate-y-1/2 h-[1.5px] bg-slate-100 rounded-full z-0" />
            
            {/* Connecting Line (Active) */}
            <div 
              className="absolute left-4 sm:left-6 top-[14px] sm:top-[16px] -translate-y-1/2 h-[1.5px] bg-gradient-to-r from-[#1865F2] to-[#4F46E5] rounded-full z-0 transition-all duration-500 ease-out pointer-events-none" 
              style={{ width: `calc((100% - 2rem) * ${((weeklyReportStep - 1) / 6)})` }} 
            />
            
            {[
              { label: "Overview", step: 1 },
              { label: "Outlook", step: 2 },
              { label: "Highlights", step: 3 },
              { label: "Moments", step: 4 },
              { label: "Top Student", step: 5 },
              { label: "Feedback", step: 6 },
              { label: "Files", step: 7 },
            ].map((tab) => {
              const isSelected = weeklyReportStep === tab.step;
              const isPassed = tab.step < weeklyReportStep;

              return (
                <div key={tab.step} className="relative z-10 flex flex-col items-center group">
                  <button
                    type="button"
                    disabled={!isPassed && !isSelected}
                    onClick={() => { if (isPassed) setWeeklyReportStep(tab.step); }}
                    className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[10px] sm:text-xs font-black transition-all duration-350 ${
                      isSelected
                        ? "bg-gradient-to-r from-[#1865F2] to-[#4F46E5] text-white shadow-[0_0_0_4px_rgba(24,101,242,0.15)] scale-105"
                        : isPassed
                        ? "bg-[#EFF6FF] text-[#1865F2] border border-blue-150 cursor-pointer hover:bg-[#DBEAFE]"
                        : "bg-slate-50 border border-slate-100 text-slate-250 cursor-not-allowed opacity-50"
                    }`}
                  >
                    {isPassed ? (
                      <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[3]" />
                    ) : (
                      tab.step
                    )}
                  </button>
                  
                  <span className={`absolute top-9 text-[9px] sm:text-[10px] font-black uppercase tracking-wider whitespace-nowrap transition-all duration-300 ${
                    isSelected ? "text-blue-600 translate-y-0.5" : isPassed ? "text-slate-400" : "text-slate-300"
                  }`}>
                    {tab.label}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Stepper buttons (Back / Next Step) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={weeklyReportStep === 1}
              onClick={() => setWeeklyReportStep(prev => prev - 1)}
              className="px-4 py-2 bg-white hover:bg-slate-50 border border-slate-200 disabled:opacity-50 disabled:cursor-not-allowed text-slate-700 font-bold text-[12px] rounded-xl transition-all shadow-3xs cursor-pointer"
            >
              Back
            </button>
            {weeklyReportStep < 7 ? (
              <button
                type="button"
                disabled={
                  (weeklyReportStep === 1 && !weeklySummary.trim()) ||
                  (weeklyReportStep === 3 && selectedHighlights.length < 5) ||
                  (weeklyReportStep === 4 && selectedMoments.length < 5) ||
                  (weeklyReportStep === 5 && !Object.values(studentComments).some(c => c && c.is_top_student))
                }
                onClick={() => setWeeklyReportStep(prev => prev + 1)}
                className="flex items-center gap-1.5 px-4 py-2 bg-[#1865F2] hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-[12px] rounded-xl transition-all shadow-3xs cursor-pointer"
              >
                <span>Next Step</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={isCreatingWeeklyReport}
                onClick={handleCreateWeeklyReport}
                className="flex items-center gap-1.5 px-4 py-2 bg-[#1865F2] hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-[12px] rounded-xl transition-all shadow-3xs cursor-pointer"
              >
                <span>{weeklyReport && weeklyReport.weekly_report_id ? "Finish & Update" : "Finish & Save"}</span>
                <Check className="w-3.5 h-3.5 stroke-[3]" />
              </button>
            )}
          </div>
        </div>

        {/* Content Section */}
        <div className="space-y-5 flex-1 pb-10">
          {preparingWeeklyReport ? (
            <div className="py-24 bg-white border border-slate-150 rounded-3xl shadow-xl flex flex-col items-center justify-center space-y-4">
              <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-sm text-slate-500 font-bold">
                Compiling highlights & moments...
              </p>
            </div>
          ) : (
            <>
              {/* Step 1: Summary */}
              {weeklyReportStep === 1 && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start lg:h-full lg:min-h-0">
                  {/* Left Column - Text Areas */}
                  <div className="lg:col-span-6 space-y-6 lg:h-full lg:min-h-0 flex flex-col">
                    {/* Weekly Summary Card */}
                    <div className="bg-white border border-slate-100 rounded-3xl shadow-xl p-6 space-y-4 relative overflow-hidden group lg:h-full lg:flex lg:flex-col lg:min-h-0">
                      <div className="flex items-center justify-between border-b border-slate-50 pb-3">
                        <div>
                          <label className="block text-xs font-black uppercase tracking-wider text-slate-800">
                            Weekly Summary
                          </label>
                          <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
                            Describe student learning progress and milestones
                          </p>
                        </div>
                        <span
                          className={`text-[10px] font-extrabold px-3 py-1 rounded-xl transition-all duration-300 shadow-3xs ${
                            weeklySummary?.length >= 1150
                              ? "text-red-600 bg-red-50 border border-red-100"
                              : "text-[#1865F2] bg-blue-50 border border-blue-100/50"
                          }`}
                        >
                          {weeklySummary?.length || 0} / 1200 chars
                        </span>
                      </div>
                      <div className="lg:flex-1 lg:min-h-0">
                        <textarea
                          value={weeklySummary}
                          onChange={(e) => setWeeklySummary(e.target.value)}
                          maxLength={1200}
                          className="w-full px-4 py-3 bg-slate-50/40 border border-slate-200/80 focus:border-[#1865F2] focus:bg-white focus:outline-none transition-all text-xs font-semibold rounded-2xl text-slate-800 lg:h-full h-44 resize-none leading-relaxed placeholder-slate-400/85"
                          placeholder="This week, students embarked on an exciting learning journey..."
                        />
                      </div>
                    </div>
                  </div>

                  {/* Right Column - Side Panel (Daily Summaries Copier) */}
                  <div className="lg:col-span-6 space-y-6 lg:h-full lg:min-h-0 flex flex-col">
                    {/* Daily Summaries Card */}
                    {dailySummaries && dailySummaries.length > 0 && (
                      <div className="bg-white border border-slate-100 rounded-3xl shadow-xl p-6 space-y-4 relative lg:h-full lg:flex lg:flex-col lg:min-h-0">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50/20 rounded-full blur-2xl pointer-events-none" />
                        
                        <div className="flex items-center justify-between border-b border-slate-50 pb-3 relative z-20">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-650 shadow-3xs">
                              <Sparkles className="w-5 h-5" />
                            </div>
                            <div>
                              <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">
                                Daily Summaries
                              </h4>
                              <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
                                Quick copy to summary
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {/* Date Filter Dropdown */}
                            {dailySummaryUniqueDates.length > 0 && (
                              <div className="relative inline-flex items-center">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDailySummaryDropdownOpen(
                                      !dailySummaryDropdownOpen
                                    )
                                  }
                                  className="relative pl-3.5 pr-7 py-1 text-[11px] font-black bg-white hover:bg-slate-50 border-2 border-[#1E2A38] text-[#1E2A38] rounded-full focus:outline-none cursor-pointer shadow-3xs text-left transition-all"
                                >
                                  <span>
                                    {dailySummaryActiveDate === "All"
                                      ? "All Days"
                                      : (() => {
                                          try {
                                            const d = new Date(
                                              dailySummaryActiveDate + "T12:00:00"
                                            );
                                            return d.toLocaleDateString("en-US", {
                                              weekday: "short",
                                              month: "short",
                                              day: "numeric",
                                            });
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
                                      onClick={() =>
                                        setDailySummaryDropdownOpen(false)
                                      }
                                    />
                                    <div className="absolute right-0 top-full mt-2 z-50 min-w-[150px] bg-white border border-slate-200 rounded-2xl p-2 shadow-2xl flex flex-col gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setDailySummaryActiveDate("All");
                                          setDailySummaryDropdownOpen(false);
                                        }}
                                        className={`flex items-center justify-start gap-2 px-3 py-2 text-xs font-black rounded-xl text-left transition-all w-full ${
                                          dailySummaryActiveDate === "All"
                                            ? "bg-[#1865F2] text-white shadow-md shadow-blue-500/15"
                                            : "text-slate-700 hover:bg-slate-50"
                                        }`}
                                      >
                                        {dailySummaryActiveDate === "All" ? (
                                          <span className="text-white text-xs w-4 flex items-center justify-center font-black">
                                            ✓
                                          </span>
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
                                              ? "bg-[#1865F2] text-white shadow-md shadow-blue-500/15"
                                              : "text-slate-700 hover:bg-slate-50"
                                          }`}
                                        >
                                          {dailySummaryActiveDate === dStr ? (
                                            <span className="text-white text-xs w-4 flex items-center justify-center font-black">
                                              ✓
                                            </span>
                                          ) : (
                                            <span className="w-4" />
                                          )}
                                          <span>
                                            {(() => {
                                              try {
                                                const d = new Date(
                                                  dStr + "T12:00:00"
                                                );
                                                return d.toLocaleDateString(
                                                  "en-US",
                                                  {
                                                    weekday: "short",
                                                    month: "short",
                                                    day: "numeric",
                                                  }
                                                );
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
                                triggerNotification(
                                  "Copied all daily summaries to clipboard!",
                                  "success"
                                );
                              }}
                              className="flex items-center gap-1.5 px-3 py-2 bg-[#1865F2] hover:bg-[#2563eb] active:scale-95 text-white text-[10.5px] font-black rounded-xl transition-all shadow-md shadow-blue-500/10 cursor-pointer shrink-0"
                            >
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy All</span>
                            </button>
                          </div>
                        </div>

                        <div className="space-y-4 lg:flex-1 lg:h-full lg:max-h-none overflow-y-auto scrollbar-thin relative z-10 pr-1">
                          {filteredDailySummaries.map((s, idx) => {
                            const colors = [
                              {
                                border: "border-l-blue-500",
                                bg: "bg-blue-50/15",
                                text: "text-blue-600",
                                pillBg: "bg-blue-50",
                              },
                              {
                                border: "border-l-emerald-500",
                                bg: "bg-emerald-50/15",
                                text: "text-emerald-600",
                                pillBg: "bg-emerald-50",
                              },
                              {
                                border: "border-l-indigo-500",
                                bg: "bg-indigo-50/15",
                                text: "text-indigo-600",
                                pillBg: "bg-indigo-50",
                              },
                              {
                                border: "border-l-pink-500",
                                bg: "bg-pink-50/15",
                                text: "text-pink-600",
                                pillBg: "bg-pink-50",
                              },
                              {
                                border: "border-l-amber-500",
                                bg: "bg-amber-50/15",
                                text: "text-amber-600",
                                pillBg: "bg-amber-50",
                              },
                            ];
                            const cScheme = colors[idx % colors.length];
                            return (
                              <div
                                key={idx}
                                className={`p-4 ${cScheme.bg} rounded-2xl border border-slate-100 space-y-3.5 text-left hover:border-slate-200 hover:shadow-xs transition-all duration-200 group relative`}
                              >
                                <div className="flex items-center justify-between">
                                  <span
                                    className={`text-[9px] font-black uppercase tracking-wider ${cScheme.text} ${cScheme.pillBg} px-2.5 py-0.5 rounded-lg border border-slate-100/30 shadow-3xs`}
                                  >
                                    {(() => {
                                      try {
                                        const parts = s.date.split("-");
                                        if (parts.length === 3) {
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
                                          return `${
                                            months[parseInt(parts[1], 10) - 1]
                                          } ${parseInt(parts[2], 10)}`;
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
                                      triggerNotification(
                                        `Copied daily summary for ${s.subject} to clipboard!`,
                                        "success"
                                      );
                                    }}
                                    className="flex items-center gap-1 text-[9.5px] font-black text-slate-500 hover:text-[#1865F2] bg-white hover:bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-[#1865F2]/30 shadow-3xs transition-all cursor-pointer"
                                  >
                                    <Copy className="w-3 h-3" />
                                    <span>Copy Text</span>
                                  </button>
                                </div>
                                <div className="space-y-1">
                                  <h5 className="text-[11px] font-black text-slate-800 leading-tight">
                                    {s.subject}
                                  </h5>
                                  <p className="text-[10px] text-slate-500 font-semibold leading-relaxed line-clamp-3 group-hover:line-clamp-none transition-all duration-300">
                                    {s.what_we_learned}
                                  </p>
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

              {/* Step 2: Outlook */}
              {weeklyReportStep === 2 && (
                <div className="max-w-4xl mx-auto space-y-6 text-left">
                  {/* What's Coming Next Week Card */}
                  <div className="bg-white border border-slate-100 rounded-3xl shadow-xl p-6 space-y-4 relative overflow-hidden group">
                    <div className="flex items-center justify-between border-b border-slate-50 pb-3">
                      <div>
                        <label className="block text-xs font-black uppercase tracking-wider text-slate-800">
                          What's Coming Next Week (Optional)
                        </label>
                        <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
                          Outline next topics, logic structures, or projects
                        </p>
                      </div>
                      <span
                        className={`text-[10px] font-extrabold px-3 py-1 rounded-xl transition-all duration-300 shadow-3xs ${
                          weeklyWhatsComingNext?.length >= 470
                            ? "text-red-600 bg-red-50 border border-red-100"
                            : "text-indigo-600 bg-indigo-50 border border-indigo-100/50"
                        }`}
                      >
                        {weeklyWhatsComingNext?.length || 0} / 500 chars
                      </span>
                    </div>
                    <div>
                      <textarea
                        value={weeklyWhatsComingNext}
                        onChange={(e) =>
                          setWeeklyWhatsComingNext(e.target.value)
                        }
                        maxLength={500}
                        className="w-full px-4 py-3 bg-slate-50/40 border border-slate-200/80 focus:border-indigo-500 focus:bg-white focus:outline-none transition-all text-xs font-semibold rounded-2xl text-slate-800 h-20 resize-none leading-relaxed placeholder-slate-400/85"
                        placeholder="We will transition from basic syntax to conditional game logic..."
                      />
                    </div>
                  </div>

                  {/* Next Camp Date Section */}
                  <div className="bg-white border border-slate-100 rounded-3xl shadow-xl p-6 relative overflow-hidden group">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-blue-50 text-[#1865F2] rounded-2xl shadow-3xs">
                          <Calendar className="w-4.5 h-4.5" />
                        </div>
                        <div>
                          <label className="block text-xs font-black uppercase tracking-wider text-slate-800">
                            Next Camp Date (Optional)
                          </label>
                          <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
                            Select the scheduled date for the next camp session.
                            Parents will be automatically notified.
                          </p>
                        </div>
                      </div>
                      <div className="w-full sm:w-48 relative shrink-0">
                        <input
                          type="date"
                          value={weeklyNextCampDate}
                          onChange={(e) => setWeeklyNextCampDate(e.target.value)}
                          className="w-full px-4 py-2.5 bg-slate-50/60 border border-slate-200 focus:border-[#1865F2] focus:bg-white focus:outline-none transition-all text-xs font-bold rounded-xl text-slate-800 h-10 cursor-pointer shadow-3xs"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Custom Promotional Banner / Flyer Upload Section */}
                  <div className="bg-white border border-slate-100 rounded-3xl shadow-xl p-6 space-y-4 relative overflow-hidden group">
                    <div className="flex items-center justify-between border-b border-slate-50 pb-3">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-purple-50 text-purple-600 rounded-2xl shadow-3xs">
                          <ImageIcon className="w-4.5 h-4.5" />
                        </div>
                        <div>
                          <label className="block text-xs font-black uppercase tracking-wider text-slate-800">
                            Weekly STEM Camps Flyer / Banner (Optional)
                          </label>
                          <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
                            Upload a custom promo flyer or poster image for the "Check out here" banner. If empty, the default campus flyer will be shown.
                          </p>
                        </div>
                      </div>
                      {weeklyBannerImageUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setWeeklyBannerImageUrl("");
                            setIsDirty(true);
                          }}
                          className="text-xs font-bold text-rose-500 hover:text-rose-700 hover:bg-rose-50 px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove Custom Flyer</span>
                        </button>
                      )}
                    </div>

                    {weeklyBannerImageUrl ? (
                      <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900/5 max-w-sm mx-auto shadow-sm group/preview">
                        <img
                          src={weeklyBannerImageUrl}
                          alt="Custom Flyer Preview"
                          className="w-full h-auto max-h-72 object-contain rounded-2xl mx-auto"
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/preview:opacity-100 transition-opacity flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => setPreviewImageUrl(weeklyBannerImageUrl)}
                            className="p-2 bg-white text-slate-800 rounded-xl text-xs font-bold shadow-md hover:bg-slate-100"
                          >
                            Preview
                          </button>
                          <label className="p-2 bg-[#1865F2] text-white rounded-xl text-xs font-bold shadow-md hover:bg-blue-600 cursor-pointer">
                            Change
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                setIsUploadingBanner(true);
                                try {
                                  let fileUrl = "";
                                  try {
                                    const fd = new FormData();
                                    fd.append("file", file);
                                    const uploaded = await api.post("/teacher/upload", fd, {
                                      headers: { "Content-Type": "multipart/form-data" },
                                    });
                                    if (uploaded?.data?.url || uploaded?.data?.file_url) {
                                      fileUrl = uploaded.data.url || uploaded.data.file_url;
                                    }
                                  } catch (err) {
                                    console.warn("Banner upload server error, falling back to local reader:", err);
                                  }
                                  if (!fileUrl) {
                                    fileUrl = await new Promise((res) => {
                                      const reader = new FileReader();
                                      reader.onloadend = () => res(reader.result);
                                      reader.readAsDataURL(file);
                                    });
                                  }
                                  setWeeklyBannerImageUrl(fileUrl);
                                  setIsDirty(true);
                                  triggerNotification("Custom flyer image uploaded successfully!");
                                } catch (err) {
                                  console.error("Banner upload error:", err);
                                  triggerNotification("Failed to upload image.", "error");
                                } finally {
                                  setIsUploadingBanner(false);
                                  e.target.value = "";
                                }
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    ) : (
                      <label className="border-2 border-dashed border-slate-200 hover:border-[#1865F2]/50 hover:bg-blue-50/20 rounded-2xl p-6 flex flex-col items-center justify-center cursor-pointer transition-all space-y-2 text-center group/drop">
                        <div className="p-3 bg-purple-50 text-purple-600 rounded-2xl group-hover/drop:scale-110 transition-transform">
                          <Upload className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-700">
                            {isUploadingBanner ? "Uploading flyer..." : "Click to upload custom camp flyer / poster"}
                          </p>
                          <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
                            PNG, JPG, or WebP up to 10MB
                          </p>
                        </div>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          disabled={isUploadingBanner}
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            setIsUploadingBanner(true);
                            try {
                              let fileUrl = "";
                              try {
                                const fd = new FormData();
                                fd.append("file", file);
                                const uploaded = await api.post("/teacher/upload", fd, {
                                  headers: { "Content-Type": "multipart/form-data" },
                                });
                                if (uploaded?.data?.url || uploaded?.data?.file_url) {
                                  fileUrl = uploaded.data.url || uploaded.data.file_url;
                                }
                              } catch (err) {
                                console.warn("Banner upload server error, falling back to local reader:", err);
                              }
                              if (!fileUrl) {
                                fileUrl = await new Promise((res) => {
                                  const reader = new FileReader();
                                  reader.onloadend = () => res(reader.result);
                                  reader.readAsDataURL(file);
                                });
                              }
                              setWeeklyBannerImageUrl(fileUrl);
                              setIsDirty(true);
                              triggerNotification("Custom flyer image uploaded successfully!");
                            } catch (err) {
                              console.error("Banner upload error:", err);
                              triggerNotification("Failed to upload image.", "error");
                            } finally {
                              setIsUploadingBanner(false);
                              e.target.value = "";
                            }
                          }}
                        />
                      </label>
                    )}
                  </div>
                </div>
              )}

              {/* Step 3: Highlights Selector */}
              {weeklyReportStep === 3 && (
                <div className="space-y-3 lg:h-full lg:min-h-0 flex flex-col">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between pb-1 relative z-20">
                    <div className="flex items-center gap-3 flex-wrap">
                      <label className="block text-xs font-black uppercase tracking-wider text-slate-700">
                        Include Daily Highlights (Must choose at least 5)
                      </label>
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
                            onClick={() =>
                              setWeeklyReportStep2DropdownOpen(
                                !weeklyReportStep2DropdownOpen
                              )
                            }
                            className="relative pl-3.5 pr-7 py-1 text-[11px] font-black bg-white hover:bg-slate-50 border-2 border-[#1E2A38] text-[#1E2A38] rounded-full focus:outline-none cursor-pointer shadow-3xs text-left transition-all"
                          >
                            <span>
                              {weeklyReportStep2ActiveDate === "All"
                                ? "All Days"
                                : (() => {
                                    try {
                                      const d = new Date(
                                        weeklyReportStep2ActiveDate + "T12:00:00"
                                      );
                                      return d.toLocaleDateString("en-US", {
                                        weekday: "short",
                                        month: "short",
                                        day: "numeric",
                                      });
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
                                onClick={() =>
                                  setWeeklyReportStep2DropdownOpen(false)
                                }
                              />
                              <div className="absolute right-0 top-full mt-2 z-50 min-w-[160px] bg-white border border-slate-200 rounded-2xl p-2 shadow-2xl flex flex-col gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setWeeklyReportStep2ActiveDate("All");
                                    setWeeklyReportStep2DropdownOpen(false);
                                  }}
                                  className={`flex items-center gap-2 px-3 py-2 text-xs font-black rounded-xl text-left transition-all ${
                                    weeklyReportStep2ActiveDate === "All"
                                      ? "bg-[#1865F2] text-white shadow-md shadow-blue-500/15"
                                      : "text-slate-700 hover:bg-slate-50"
                                  }`}
                                >
                                  {weeklyReportStep2ActiveDate === "All" ? (
                                    <span className="text-white text-xs w-4 flex items-center justify-center font-black">
                                      ✓
                                    </span>
                                  ) : (
                                    <span className="w-4" />
                                  )}
                                  <span>All Days</span>
                                </button>
                                {weeklyReportUniqueDates.map((dateVal) => {
                                  const isSelected =
                                    weeklyReportStep2ActiveDate === dateVal;
                                  const friendly = (() => {
                                    try {
                                      const d = new Date(dateVal + "T12:00:00");
                                      return d.toLocaleDateString("en-US", {
                                        weekday: "short",
                                        month: "short",
                                        day: "numeric",
                                      });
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
                                          ? "bg-[#1865F2] text-white shadow-md shadow-blue-500/15"
                                          : "text-slate-700 hover:bg-slate-50"
                                      }`}
                                    >
                                      {isSelected ? (
                                        <span className="text-white text-xs w-4 flex items-center justify-center font-black">
                                          ✓
                                        </span>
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
                    <p className="text-xs text-slate-400 italic bg-slate-50 border border-slate-150 p-3 rounded-xl">
                      No daily highlights found for this camp.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 lg:flex-1 lg:min-h-0 lg:max-h-none max-h-[60vh] overflow-y-auto border border-slate-150 p-3.5 rounded-xl bg-slate-50/50">
                      {availableHighlights
                        .filter(
                          (hl) =>
                            hl &&
                            hl.date &&
                            (weeklyReportStep2ActiveDate === "All" ||
                              normalizeDate(hl.date) ===
                                normalizeDate(weeklyReportStep2ActiveDate))
                        )
                        .map((hl, index) => {
                          const isChecked = selectedHighlights.some(
                            (item) =>
                              item &&
                              item.date === hl.date &&
                              item.time === hl.time &&
                              item.subject === hl.subject
                          );
                          return (
                            <div
                              key={`${hl.date}-${hl.time || ""}-${hl.subject}-${index}`}
                              onClick={() => {
                                if (isChecked) {
                                  setSelectedHighlights(
                                    selectedHighlights.filter(
                                      (item) =>
                                        !(
                                          item &&
                                          item.date === hl.date &&
                                          item.time === hl.time &&
                                          item.subject === hl.subject
                                        )
                                    )
                                  );
                                } else {
                                  setSelectedHighlights([
                                    ...selectedHighlights,
                                    hl,
                                  ]);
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
                                <div
                                  className={`w-[18px] h-[18px] rounded-md border flex items-center justify-center transition-all ${
                                    isChecked
                                      ? "bg-[#1865F2] border-[#1865F2] text-white"
                                      : "border-slate-300 bg-white"
                                  }`}
                                >
                                  {isChecked && (
                                    <svg
                                      className="w-3.5 h-3.5 text-white stroke-[3.5]"
                                      fill="none"
                                      viewBox="0 0 24 24"
                                      stroke="currentColor"
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M5 13l4 4L19 7"
                                      />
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
                                      {hl.date}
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

                                {/* Educator Insight */}
                                {hl.insight && (
                                  <div className="bg-[#FFFDF5] border-l-3 border-[#F59E0B] p-2.5 rounded-r-xl text-[10.5px]">
                                    <span className="font-black text-[#B45309] block text-[9px] uppercase tracking-wider mb-1">
                                      Insight
                                    </span>
                                    <p className="text-slate-700 font-semibold italic leading-relaxed">
                                      {hl.insight}
                                    </p>
                                  </div>
                                )}

                                {/* What We Learned */}
                                {hl.learned && (
                                  <div className="bg-slate-50/80 px-2.5 py-2 rounded-xl border border-slate-100 text-slate-600 text-[10px] leading-relaxed">
                                    <span className="font-bold text-slate-700 mr-1.5">
                                      What we learned:
                                    </span>
                                    {hl.learned}
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  )}
                </div>
              )}

              {/* Step 4: Moments Selector */}
              {weeklyReportStep === 4 && (
                <div className="space-y-3 lg:h-full lg:min-h-0 flex flex-col">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between pb-1 relative z-20">
                    <div className="flex items-center gap-3 flex-wrap">
                      <label className="block text-xs font-black uppercase tracking-wider text-slate-700">
                        Include Student Moments / Photos (Must choose at least 5)
                      </label>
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
                            onClick={() =>
                              setWeeklyReportStep3DropdownOpen(
                                !weeklyReportStep3DropdownOpen
                              )
                            }
                            className="relative pl-3.5 pr-7 py-1 text-[11px] font-black bg-white hover:bg-slate-50 border-2 border-[#1E2A38] text-[#1E2A38] rounded-full focus:outline-none cursor-pointer shadow-3xs text-left transition-all"
                          >
                            <span>
                              {weeklyReportStep3ActiveDate === "All"
                                ? "All Days"
                                : (() => {
                                    try {
                                      const d = new Date(
                                        weeklyReportStep3ActiveDate + "T12:00:00"
                                      );
                                      return d.toLocaleDateString("en-US", {
                                        weekday: "short",
                                        month: "short",
                                        day: "numeric",
                                      });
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
                                onClick={() =>
                                  setWeeklyReportStep3DropdownOpen(false)
                                }
                              />
                              <div className="absolute right-0 top-full mt-2 z-50 min-w-[160px] bg-white border border-slate-200 rounded-2xl p-2 shadow-2xl flex flex-col gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setWeeklyReportStep3ActiveDate("All");
                                    setWeeklyReportStep3DropdownOpen(false);
                                  }}
                                  className={`flex items-center gap-2 px-3 py-2 text-xs font-black rounded-xl text-left transition-all ${
                                    weeklyReportStep3ActiveDate === "All"
                                      ? "bg-[#1865F2] text-white shadow-md shadow-blue-500/15"
                                      : "text-slate-700 hover:bg-slate-50"
                                  }`}
                                >
                                  {weeklyReportStep3ActiveDate === "All" ? (
                                    <span className="text-white text-xs w-4 flex items-center justify-center font-black">
                                      ✓
                                    </span>
                                  ) : (
                                    <span className="w-4" />
                                  )}
                                  <span>All Days</span>
                                </button>
                                {weeklyReportUniqueDates.map((dateVal) => {
                                  const isSelected =
                                    weeklyReportStep3ActiveDate === dateVal;
                                  const friendly = (() => {
                                    try {
                                      const d = new Date(dateVal + "T12:00:00");
                                      return d.toLocaleDateString("en-US", {
                                        weekday: "short",
                                        month: "short",
                                        day: "numeric",
                                      });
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
                                          ? "bg-[#1865F2] text-white shadow-md shadow-blue-500/15"
                                          : "text-slate-700 hover:bg-slate-50"
                                      }`}
                                    >
                                      {isSelected ? (
                                        <span className="text-white text-xs w-4 flex items-center justify-center font-black">
                                          ✓
                                        </span>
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
                    <p className="text-xs text-slate-400 italic bg-slate-50 border border-slate-150 p-3 rounded-xl">
                      No moments/photos found in this camp's reports.
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 lg:flex-1 lg:min-h-0 lg:max-h-none max-h-[60vh] overflow-y-auto border border-slate-150 p-4 rounded-2xl bg-slate-50/50">
                      {availableMoments
                        .filter(
                          (mom) =>
                            mom &&
                            mom.date &&
                            (weeklyReportStep3ActiveDate === "All" ||
                              normalizeDate(mom.date) ===
                                normalizeDate(weeklyReportStep3ActiveDate))
                        )
                        .map((mom, index) => {
                          const isChecked = selectedMoments.some(
                            (item) => item && item.image_url === mom.image_url
                          );
                          const dateDisplay = (() => {
                            try {
                              const d = new Date(mom.date + "T12:00:00");
                              return d.toLocaleDateString("en-US", {
                                month: "short",
                                day: "numeric",
                              });
                            } catch {
                              return mom.date;
                            }
                          })();

                          return (
                            <div
                              key={index}
                              onClick={() => {
                                if (isChecked) {
                                  setSelectedMoments(
                                    selectedMoments.filter(
                                      (item) => item.image_url !== mom.image_url
                                    )
                                  );
                                } else {
                                  setSelectedMoments([...selectedMoments, mom]);
                                }
                              }}
                              className={`relative group cursor-pointer border rounded-2xl overflow-hidden bg-slate-900 transition-all duration-300 shadow-xs flex flex-col justify-between aspect-[4/3] ${
                                isChecked
                                  ? "border-[#1865F2] ring-3 ring-[#1865F2]/25 shadow-md scale-[1.01]"
                                  : "border-slate-200/80 hover:border-blue-400 hover:shadow-lg hover:-translate-y-0.5"
                              }`}
                            >
                              <img
                                src={mom.image_url}
                                alt={mom.caption || "Student Moment"}
                                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                              />

                              {/* Selection overlay */}
                              <div className={`absolute inset-0 transition-all duration-200 ${
                                isChecked ? "bg-blue-600/10" : "bg-black/15 group-hover:bg-black/25"
                              }`} />

                              {/* Custom Styled Checkbox Tag */}
                              <div className="absolute top-2.5 left-2.5 z-10">
                                <div
                                  className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${
                                    isChecked
                                      ? "bg-[#1865F2] border-[#1865F2] text-white shadow-xs"
                                      : "border-white/70 bg-black/40 backdrop-blur-md text-transparent"
                                  }`}
                                >
                                  {isChecked && (
                                    <svg
                                      className="w-3.5 h-3.5 text-white stroke-[3.5]"
                                      fill="none"
                                      viewBox="0 0 24 24"
                                      stroke="currentColor"
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M5 13l4 4L19 7"
                                      />
                                    </svg>
                                  )}
                                </div>
                              </div>

                              {/* Date Tag */}
                              <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1.5">
                                <span className="bg-black/50 backdrop-blur-md text-white text-[9px] font-black px-2 py-0.5 rounded-md uppercase tracking-wider border border-white/20">
                                  {dateDisplay}
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    setPreviewImageUrl(mom.image_url);
                                  }}
                                  className="w-6 h-6 rounded-full bg-black/50 hover:bg-black/80 text-white flex items-center justify-center backdrop-blur-md opacity-0 group-hover:opacity-100 transition-opacity duration-200 shadow-xs cursor-pointer border border-white/20"
                                  title="Preview Image"
                                >
                                  <svg
                                    className="w-3 h-3"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                    strokeWidth={2.5}
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                                    />
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                                    />
                                  </svg>
                                </button>
                              </div>

                              {/* Caption Title */}
                              {mom.caption && (
                                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent text-[10px] text-white p-2.5 pt-6 truncate text-left font-bold z-10">
                                  {mom.caption}
                                </div>
                              )}
                            </div>
                          );
                        })}
                       {availableMoments.filter(
                        (mom) =>
                          mom &&
                          mom.date &&
                          (weeklyReportStep3ActiveDate === "All" ||
                            normalizeDate(mom.date) ===
                              normalizeDate(weeklyReportStep3ActiveDate))
                      ).length === 0 && (
                        <div className="col-span-3 text-xs text-slate-400 italic text-center p-6 bg-white border border-slate-150 rounded-xl">
                          No moments match the selected date filter.
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Step 5: Top Student Selection */}
              {weeklyReportStep === 5 && (
                <div className="space-y-4 text-left max-w-6xl mx-auto">
                  {(() => {
                    const totalStudents = students.length;
                    const maxTopPerformers = totalStudents > 0 ? Math.ceil(totalStudents / 5) : 1;
                    const enrolledStudentIds = new Set(students.map(s => String(s.student_id || s.id)));
                    const currentTopCount = Object.entries(studentComments).filter(([sId, c]) => enrolledStudentIds.has(String(sId)) && c && c.is_top_student).length;

                    return (
                      <>
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white/80 p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                              <label className="text-xs font-black uppercase tracking-wider text-slate-800">
                                Select Top Performers (Required)
                              </label>
                              <span className="bg-amber-100 text-amber-800 border border-amber-300 text-[10px] font-black px-2 py-0.5 rounded-full ml-1">
                                {currentTopCount} / {maxTopPerformers} Selected
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                              For {totalStudents} total student{totalStudents !== 1 ? "s" : ""}, you can choose up to <strong className="text-slate-800">{maxTopPerformers}</strong> Top Performer{maxTopPerformers !== 1 ? "s" : ""}.
                            </p>
                          </div>
                          <div className="relative w-full sm:w-64">
                            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <input
                              type="text"
                              value={studentSearchQuery}
                              onChange={(e) => setStudentSearchQuery(e.target.value)}
                              placeholder="Search students..."
                              className="w-full pl-10 pr-4 py-2 border border-slate-200 focus:border-[#1865F2] focus:bg-white focus:outline-none transition-all text-xs font-semibold rounded-xl text-slate-800 placeholder-slate-400 bg-slate-50/50"
                            />
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 p-4 rounded-2xl bg-slate-50/70 border border-slate-200/80">
                          {students
                            .filter((student) => {
                              const fn = (student.first_name || "").trim();
                              const ln = (student.last_name || "").trim();
                              const altName = student.student_name || student.full_name || student.name || "";
                              const sNameLower = `${fn} ${ln} ${altName}`.toLowerCase();
                              return sNameLower.includes(studentSearchQuery.toLowerCase());
                            })
                            .map((student) => {
                              const sId = student.student_id || student.id;
                              const fn = (student.first_name || "").trim();
                              const ln = (student.last_name || "").trim();
                              const combined = `${fn} ${ln}`.trim();
                              const sName = combined || student.student_name || student.full_name || student.name || `Student #${sId}`;
                              const sInitial = sName[0]?.toUpperCase() || "S";
                              const currentFeedback = studentComments[sId] || { category_1: "", category_2: "", category_3: "", comments: "", is_top_student: false };
                              const isTop = !!currentFeedback.is_top_student;

                              const toggleTopStudent = () => {
                                if (!isTop && currentTopCount >= maxTopPerformers) {
                                  triggerNotification(
                                    `Maximum ${maxTopPerformers} Top Performer${maxTopPerformers > 1 ? "s" : ""} allowed for ${totalStudents} students.`,
                                    "error"
                                  );
                                  return;
                                }

                                setStudentComments({
                                  ...studentComments,
                                  [sId]: {
                                    ...currentFeedback,
                                    is_top_student: !isTop
                                  }
                                });
                                setIsDirty(true);
                              };

                        return (
                          <div
                            key={sId}
                            onClick={toggleTopStudent}
                            className={`relative group rounded-2xl border transition-all duration-300 cursor-pointer p-5 flex flex-col justify-between items-center text-center space-y-4 min-h-[220px] ${
                              isTop
                                ? "bg-gradient-to-b from-amber-500/10 via-white to-amber-500/5 border-amber-400/90 shadow-[0_8px_30px_rgb(245,158,11,0.2)] ring-2 ring-amber-400/40"
                                : "bg-white border-slate-200/80 hover:border-[#1865F2]/40 hover:shadow-lg hover:-translate-y-0.5"
                            }`}
                          >
                            {/* Top Badge */}
                            {isTop && (
                              <div className="absolute top-3 right-3 bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider flex items-center gap-1 shadow-sm">
                                <Sparkles className="w-3 h-3 fill-slate-950 text-slate-950" />
                                Top
                              </div>
                            )}

                            {/* Avatar */}
                            <div className="relative mt-2">
                              <div className={`w-16 h-16 rounded-full flex items-center justify-center font-black text-xl transition-all duration-300 ${
                                isTop
                                  ? "bg-gradient-to-tr from-amber-400 to-amber-300 text-slate-950 ring-4 ring-amber-400/30 shadow-md scale-105"
                                  : "bg-gradient-to-tr from-blue-50 to-indigo-50 text-[#1865F2] group-hover:scale-105 border border-blue-100"
                              }`}>
                                {sInitial}
                              </div>
                            </div>

                            {/* Info */}
                            <div className="space-y-1">
                              <h4 className="text-sm font-black text-slate-900 tracking-tight">{sName}</h4>
                              <p className="text-[11px] text-slate-400 font-medium">
                                {isTop ? "⭐ Selected Top Performer" : "Click to select as Top Performer"}
                              </p>
                            </div>

                            {/* Action Button */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleTopStudent();
                              }}
                              className={`w-full py-2.5 px-4 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-2 border ${
                                isTop
                                  ? "bg-gradient-to-r from-amber-400 to-amber-500 border-amber-500 text-slate-950 shadow-sm hover:brightness-105"
                                  : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-amber-50/80 hover:border-amber-300 hover:text-amber-700"
                              }`}
                            >
                              <span>{isTop ? "Top Performer" : "Set Top Performer"}</span>
                            </button>
                          </div>
                        );
                      })}
                    {students.length === 0 && (
                      <div className="col-span-full text-center py-16 text-xs text-slate-400 font-bold">
                        No enrolled students found.
                      </div>
                    )}
                  </div>
                      </>
                    );
                  })()}
                </div>
              )}

              {weeklyReportStep === 6 && (
                <div className="space-y-4 text-left max-w-6xl mx-auto">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                      <label className="block text-xs font-black uppercase tracking-wider text-slate-700">
                        Student Feedback & Badges
                      </label>
                      <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
                        Select 1–3 behavioral badges and write a description for every student.
                      </p>
                    </div>
                    <div className="relative w-full sm:w-64">
                      <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="text"
                        value={studentSearchQuery}
                        onChange={(e) => setStudentSearchQuery(e.target.value)}
                        placeholder="Search students..."
                        className="w-full pl-10 pr-4 py-2 border border-slate-200 focus:border-[#1865F2] focus:bg-white focus:outline-none transition-all text-xs font-semibold rounded-xl text-slate-800 placeholder-slate-400 bg-white"
                      />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 p-4 rounded-2xl bg-slate-50/50 border border-slate-200/80">
                    {students
                      .filter((student) => {
                        const fn = (student.first_name || "").trim();
                        const ln = (student.last_name || "").trim();
                        const altName = student.student_name || student.full_name || student.name || "";
                        const sNameLower = `${fn} ${ln} ${altName}`.toLowerCase();
                        return sNameLower.includes(studentSearchQuery.toLowerCase());
                      })
                      .map((student) => {
                        const sId = student.student_id || student.id;
                        const fn = (student.first_name || "").trim();
                        const ln = (student.last_name || "").trim();
                        const combined = `${fn} ${ln}`.trim();
                        const sName = combined || student.student_name || student.full_name || student.name || `Student #${sId}`;
                        const sInitial = sName[0]?.toUpperCase() || "S";
                      const currentFeedback = studentComments[sId] || { category_1: "", category_2: "", category_3: "", comments: "", is_top_student: false };
                      
                      const selectedCategories = [
                        currentFeedback.category_1,
                        currentFeedback.category_2,
                        currentFeedback.category_3
                      ].filter(Boolean);

                      const toggleCategory = (cat) => {
                        const isSelected = selectedCategories.includes(cat);
                        let updated = { ...currentFeedback };
                        if (isSelected) {
                          if (updated.category_1 === cat) updated.category_1 = "";
                          else if (updated.category_2 === cat) updated.category_2 = "";
                          else if (updated.category_3 === cat) updated.category_3 = "";
                        } else {
                          if (selectedCategories.length >= 3) {
                            triggerNotification("Maximum 3 categories allowed", "error");
                            return;
                          }
                          if (!updated.category_1) updated.category_1 = cat;
                          else if (!updated.category_2) updated.category_2 = cat;
                          else if (!updated.category_3) updated.category_3 = cat;
                        }
                        const cats = [updated.category_1, updated.category_2, updated.category_3].filter(Boolean);
                        updated.category_1 = cats[0] || "";
                        updated.category_2 = cats[1] || "";
                        updated.category_3 = cats[2] || "";

                        setStudentComments({
                          ...studentComments,
                          [sId]: updated
                        });
                        setIsDirty(true);
                      };

                      const handleCommentChange = (val) => {
                        setStudentComments({
                          ...studentComments,
                          [sId]: {
                            ...currentFeedback,
                            comments: val
                          }
                        });
                        setIsDirty(true);
                      };

                      const hasBadge = !!(currentFeedback.category_1 || currentFeedback.category_2 || currentFeedback.category_3);
                      const hasCommentFilled = !!(currentFeedback.comments && currentFeedback.comments.trim());
                      const isCardIncomplete = !hasBadge || !hasCommentFilled;
                      return (
                        <div key={sId} className={`bg-white rounded-3xl p-5 shadow-[0_4px_24px_rgba(24,101,242,0.03)] hover:shadow-[0_8px_32px_rgba(24,101,242,0.08)] transition-all duration-300 space-y-4 group flex flex-col justify-between border-2 ${isCardIncomplete ? 'border-red-200 hover:border-red-300' : 'border-emerald-200 hover:border-emerald-300'}`}>
                          <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
                            <div className="flex items-center gap-3">
                              <div className="relative">
                                <div className={`w-9 h-9 rounded-full flex items-center justify-center font-black text-xs transition-all ${
                                  currentFeedback.is_top_student
                                    ? "bg-amber-100 text-amber-950 border-2 border-amber-400 ring-4 ring-amber-400/25 shadow-md scale-105"
                                    : "bg-blue-50 text-[#1865F2]"
                                }`}>
                                  {sInitial}
                                </div>
                                {currentFeedback.is_top_student && (
                                  <div className="absolute -top-1 -right-1 bg-amber-400 text-slate-950 p-0.5 rounded-full border border-white shadow-xs">
                                    <Sparkles className="w-2.5 h-2.5 fill-slate-950 text-slate-950" />
                                  </div>
                                )}
                              </div>
                              <div>
                                <div className="flex items-center gap-1.5">
                                  <h4 className="text-xs font-black text-slate-800">{sName}</h4>
                                  {currentFeedback.is_top_student && (
                                    <span className="bg-amber-100 text-amber-800 border border-amber-300 text-[9px] font-black px-1.5 py-0.5 rounded-md uppercase tracking-wider">
                                      Top Performer
                                    </span>
                                  )}
                                </div>
                                <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Student Feedback Details</p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                const totalStudents = students.length;
                                const maxTopPerformers = totalStudents > 0 ? Math.ceil(totalStudents / 5) : 1;
                                const enrolledStudentIds = new Set(students.map(s => String(s.student_id || s.id)));
                                const currentTopCount = Object.entries(studentComments).filter(([sid, c]) => enrolledStudentIds.has(String(sid)) && c && c.is_top_student).length;
                                if (!currentFeedback.is_top_student && currentTopCount >= maxTopPerformers) {
                                  triggerNotification(
                                    `Maximum ${maxTopPerformers} Top Performer${maxTopPerformers > 1 ? "s" : ""} allowed for ${totalStudents} students.`,
                                    "error"
                                  );
                                  return;
                                }
                                setStudentComments({
                                  ...studentComments,
                                  [sId]: {
                                    ...currentFeedback,
                                    is_top_student: !currentFeedback.is_top_student
                                  }
                                });
                                setIsDirty(true);
                              }}
                              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-black transition-all cursor-pointer border ${
                                currentFeedback.is_top_student
                                  ? "bg-amber-400 border-amber-500 text-slate-950 shadow-sm"
                                  : "bg-slate-50 border-slate-200 text-slate-500 hover:bg-amber-50 hover:border-amber-300 hover:text-amber-700"
                              }`}
                            >
                              <Sparkles className={`w-3.5 h-3.5 ${currentFeedback.is_top_student ? "text-slate-950 fill-slate-950" : "text-amber-500"}`} />
                              <span>{currentFeedback.is_top_student ? "Top Performer" : "Set Top Performer"}</span>
                            </button>
                          </div>

                          {/* Categories Select */}
                          <div className="space-y-1.5">
                            <span className={`block text-[10px] font-black uppercase tracking-wider flex items-center gap-1 ${!hasBadge ? 'text-red-500' : 'text-slate-500'}`}>
                              {!hasBadge && <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-500 shrink-0" />}
                              Choose 1–3 behavioral badges: {!hasBadge && <span className="normal-case font-semibold text-red-400">(required)</span>}
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {["Star Performer", "Rising Star", "Team Player", "Creative Thinker", "Outstanding Effort", "Problem Solver", "Coding Champion", "Confident Communicator", "STEM Explorer", "Future Innovator"].map((cat) => {
                                const isSelected = selectedCategories.includes(cat);
                                return (
                                  <button
                                    key={cat}
                                    type="button"
                                    onClick={() => toggleCategory(cat)}
                                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer border ${
                                      isSelected
                                        ? "bg-[#1865F2] border-[#1865F2] text-white shadow-3xs"
                                        : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                                    }`}
                                  >
                                    {cat}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Personal Comments Input */}
                          <div className="space-y-1.5">
                            <span className={`block text-[10px] font-black uppercase tracking-wider flex items-center gap-1 ${!hasCommentFilled ? 'text-red-500' : 'text-slate-500'}`}>
                              {!hasCommentFilled && <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-500 shrink-0" />}
                              Personalized Comment / Achievements: {!hasCommentFilled && <span className="normal-case font-semibold text-red-400">(required)</span>}
                            </span>
                            <textarea
                              value={currentFeedback.comments}
                              onChange={(e) => handleCommentChange(e.target.value)}
                              rows={2.5}
                              className={`w-full px-4 py-2.5 focus:bg-white focus:outline-none transition-all text-xs font-semibold rounded-xl text-slate-800 resize-none leading-relaxed placeholder-slate-400 ${!hasCommentFilled ? 'bg-red-50/40 border border-red-200 focus:border-red-400' : 'bg-slate-50/50 border border-slate-200 focus:border-[#1865F2]'}`}
                              placeholder={`Explain how ${sName} performed this week...`}
                            />
                          </div>
                        </div>
                      );
                    })}
                    {students.length === 0 && (
                      <div className="text-center py-12 text-xs text-slate-400 font-bold">
                        No students enrolled in this camp.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Step 7: Files (Choose Existing Daily Files or Upload New PDF) */}
              {weeklyReportStep === 7 && (
                <div className="max-w-4xl mx-auto space-y-6 text-left">
                  {/* Top Control Card */}
                  <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 lg:p-8 space-y-6">
                    <div className="flex items-center justify-between flex-wrap gap-4 pb-4 border-b border-slate-100">
                      <div className="flex items-center gap-3">
                        <div className="p-3 bg-[#1865F2]/10 text-[#1865F2] rounded-xl">
                          <FileText className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="text-base font-black text-[#102A43]">
                            Files & Resources
                          </h3>
                          <p className="text-xs text-slate-500 font-semibold mt-0.5">
                            Select files from daily camp reports or upload new weekly files for parents to download.
                          </p>
                        </div>
                      </div>

                      <label className="px-5 py-2.5 bg-[#1865F2] hover:bg-blue-600 text-white font-black text-xs rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-2 active:scale-95">
                        <Plus className="w-4 h-4" />
                        <span>Upload New File</span>
                        <input
                          type="file"
                          onChange={async (e) => {
                            const files = Array.from(e.target.files || []);
                            if (files.length === 0) return;
                            for (const file of files) {
                              try {
                                let fileUrl = '';
                                try {
                                  const uploaded = await api.post('/teacher/upload', (() => {
                                    const fd = new FormData();
                                    fd.append('file', file);
                                    return fd;
                                  })(), { headers: { 'Content-Type': 'multipart/form-data' } });
                                  if (uploaded?.data && (uploaded.data.url || uploaded.data.file_url)) {
                                    fileUrl = uploaded.data.url || uploaded.data.file_url;
                                  }
                                } catch (err) {
                                  console.warn("Weekly PDF upload server error, using local fallback", err);
                                }
                                if (!fileUrl) {
                                  fileUrl = await new Promise((res) => {
                                    const r = new FileReader();
                                    r.onloadend = () => res(r.result);
                                    r.readAsDataURL(file);
                                  });
                                }
                                const newPdf = {
                                  id: 'wpdf_' + Date.now() + Math.random().toString(36).substring(2, 5),
                                  name: file.name,
                                  url: fileUrl,
                                  size: (file.size / 1024).toFixed(1) + ' KB',
                                  type: file.type || 'application/pdf',
                                };
                                setWeeklyPdfFiles((prev) => [...prev, newPdf]);
                                setIsDirty(true);
                              } catch (err) {
                                console.error("Weekly PDF upload error:", err);
                              }
                            }
                            e.target.value = '';
                          }}
                          className="hidden"
                        />
                      </label>
                    </div>

                    {/* Section 1: Choose from Already Uploaded Daily Report Files */}
                    {availableDailyPdfFiles && availableDailyPdfFiles.length > 0 && (
                      <div className="space-y-3 pt-1">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                            Select Files from Daily Reports ({availableDailyPdfFiles.length})
                          </h4>
                          <span className="text-[11px] text-slate-400 font-semibold">
                            Click to toggle inclusion
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {availableDailyPdfFiles.map((df) => {
                            const isSelected = weeklyPdfFiles.some(
                              (f) => (f.url && f.url === df.url) || (f.name && f.name === df.name)
                            );

                            const toggleFile = () => {
                              if (isSelected) {
                                setWeeklyPdfFiles((prev) =>
                                  prev.filter((f) => f.url !== df.url && f.name !== df.name)
                                );
                              } else {
                                setWeeklyPdfFiles((prev) => [...prev, df]);
                              }
                              setIsDirty(true);
                            };

                            return (
                              <div
                                key={df.id || df.url}
                                onClick={toggleFile}
                                className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                                  isSelected
                                    ? "bg-blue-50/70 border-[#1865F2] shadow-xs"
                                    : "bg-slate-50/60 border-slate-200 hover:bg-white hover:border-slate-300"
                                }`}
                              >
                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                  <div
                                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-xs font-black transition-colors ${
                                      isSelected
                                        ? "bg-[#1865F2] text-white"
                                        : "bg-rose-50 border border-rose-100 text-rose-600"
                                    }`}
                                  >
                                    {isSelected ? <Check className="w-4 h-4 stroke-[3]" /> : "FILE"}
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <p className="text-xs font-bold text-slate-800 truncate" title={df.name}>
                                      {df.name}
                                    </p>
                                    <span className="text-[10.5px] font-semibold text-slate-400 block mt-0.5">
                                      {df.report_subject || "Daily Resource"}
                                    </span>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  <a
                                    href={df.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="p-1.5 bg-white text-slate-600 hover:text-blue-600 rounded-lg border border-slate-200 text-xs"
                                    title="View File"
                                  >
                                    <FileText className="w-3.5 h-3.5" />
                                  </a>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      toggleFile();
                                    }}
                                    className={`px-3 py-1.5 rounded-xl text-[11px] font-black transition-all border ${
                                      isSelected
                                        ? "bg-[#1865F2] border-[#1865F2] text-white"
                                        : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"
                                    }`}
                                  >
                                    {isSelected ? "Selected" : "Select"}
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Section 2: Attached Weekly Report Files */}
                    <div className="space-y-3 pt-2">
                      <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">
                        Attached Files to this Weekly Report ({weeklyPdfFiles.length})
                      </h4>

                      {weeklyPdfFiles.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {weeklyPdfFiles.map((fileObj, idx) => (
                            <div
                              key={fileObj.id || idx}
                              className="p-4 bg-white border border-slate-200/90 rounded-2xl flex items-center justify-between gap-3 shadow-3xs group hover:border-[#1865F2]/40 transition-all"
                            >
                              <div className="flex items-center gap-3 min-w-0 flex-1">
                                <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center shrink-0 font-black text-xs shadow-3xs">
                                  FILE
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-bold text-slate-800 truncate" title={fileObj.name}>
                                    {fileObj.name || `Weekly Resource ${idx + 1}`}
                                  </p>
                                  <span className="text-[10px] font-semibold text-slate-400 block mt-0.5">
                                    {fileObj.size || "Weekly Resource"}
                                  </span>
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <a
                                  href={fileObj.url || fileObj}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-2 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-xl transition-colors text-xs font-bold flex items-center gap-1.5"
                                  title="View Document"
                                >
                                  <FileText className="w-4 h-4" />
                                  <span>View</span>
                                </a>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setWeeklyPdfFiles((prev) => prev.filter((_, i) => i !== idx));
                                    setIsDirty(true);
                                  }}
                                  className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                                  title="Remove File"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-8 bg-slate-50/60 border border-dashed border-slate-200 rounded-2xl text-center space-y-2">
                          <FileText className="w-8 h-8 text-slate-300 mx-auto" />
                          <p className="text-xs font-bold text-slate-500">
                            No files attached to this weekly report yet.
                          </p>
                          <p className="text-[11px] text-slate-400 font-semibold">
                            Select daily report files above or click "Upload New File" to attach files.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

        </div>
      </div>

      {/* Image Preview Modal */}
      {previewImageUrl && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs transition-opacity duration-300 animate-in fade-in"
          onClick={() => setPreviewImageUrl(null)}
        >
          <div className="relative max-w-4xl max-h-[85vh] overflow-hidden rounded-2xl bg-slate-900 shadow-2xl flex items-center justify-center">
            <img
              src={previewImageUrl}
              alt="Preview"
              className="max-w-full max-h-[85vh] object-contain"
            />
            <button
              onClick={() => setPreviewImageUrl(null)}
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/90 transition-all border border-white/10 shadow-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
