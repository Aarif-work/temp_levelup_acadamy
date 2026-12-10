import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  User,
  BookOpen,
  Settings,
  CheckCircle2,
  Calendar,
  X,
  ArrowRight,
  ShieldCheck,
  Clock,
  MapPin,
  Lock,
  Mail
} from "lucide-react";
import { useDataStore } from "../../../store/useDataStore";
import { useAuthStore } from "../../../store/useAuthStore";
import api from "../../../utils/api";
import { formatAmericanDate } from "../../../utils/date";
import logoImg from "../../../assets/full-logo.png";

export default function SelfCheckIn() {
  const {
    students,
    camps,
    campuses,
    parents,
    attendance,
    fetchStudents,
    fetchCamps,
    fetchCampuses,
    fetchParents,
    fetchAttendance
  } = useDataStore();
  const { user, login } = useAuthStore();

  // Mode: 'settings' or 'portal'
  const [mode, setMode] = useState(() => {
    try {
      const stored = localStorage.getItem("portal_auth");
      if (!stored) return "settings";
      const parsed = JSON.parse(stored);
      const now = Date.now();
      if (now - parsed.timestamp > 24 * 60 * 60 * 1000) {
        localStorage.removeItem("portal_auth");
        localStorage.removeItem("portal_campus_id");
        localStorage.removeItem("portal_mode");
        return "settings";
      }
      return localStorage.getItem("portal_mode") || "settings";
    } catch {
      return "settings";
    }
  });

  const [selectedCampusId, setSelectedCampusId] = useState(() => {
    try {
      const stored = localStorage.getItem("portal_auth");
      if (!stored) return "";
      const parsed = JSON.parse(stored);
      const now = Date.now();
      if (now - parsed.timestamp > 24 * 60 * 60 * 1000) {
        return "";
      }
      return localStorage.getItem("portal_campus_id") || "";
    } catch {
      return "";
    }
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [classFilterId, setClassFilterId] = useState("");
  const [isClassDropdownOpen, setIsClassDropdownOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [selectedClassIds, setSelectedClassIds] = useState([]);


  // Undo check-in state
  const [isCheckingIn, setIsCheckingIn] = useState(false);
  const [undoCountdown, setUndoCountdown] = useState(3);
  const undoTimer = useRef(null);

  // Settings & Login states
  const [isPortalAuthorized, setIsPortalAuthorized] = useState(() => {
    try {
      const stored = localStorage.getItem("portal_auth");
      if (!stored) return false;
      const parsed = JSON.parse(stored);
      const now = Date.now();
      if (now - parsed.timestamp > 24 * 60 * 60 * 1000) {
        return false;
      }
      return parsed.authorized || false;
    } catch {
      return false;
    }
  });

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (isPortalAuthorized) {
      let timestamp = Date.now();
      try {
        const stored = localStorage.getItem("portal_auth");
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed.timestamp) {
            timestamp = parsed.timestamp;
          }
        }
      } catch {
        // Ignore JSON parsing or read errors
      }
      localStorage.setItem("portal_auth", JSON.stringify({ authorized: true, timestamp }));
    } else {
      localStorage.removeItem("portal_auth");
      localStorage.removeItem("portal_campus_id");
      localStorage.removeItem("portal_mode");
    }
  }, [isPortalAuthorized]);

  useEffect(() => {
    if (selectedCampusId) {
      localStorage.setItem("portal_campus_id", selectedCampusId);
    } else {
      localStorage.removeItem("portal_campus_id");
    }
  }, [selectedCampusId]);

  useEffect(() => {
    if (mode) {
      localStorage.setItem("portal_mode", mode);
    } else {
      localStorage.removeItem("portal_mode");
    }
  }, [mode]);

  const handleConfigLogin = async (e) => {
    e.preventDefault();
    setLoginError("");
    setIsLoggingIn(true);
    try {
      const res = await login(email, password);
      if (res.success) {
        // Retrieve fresh state to verify role
        const freshUser = useAuthStore.getState().user;
        if (freshUser && (freshUser.role === "admin" || freshUser.role === "super_admin")) {
          setIsPortalAuthorized(true);
          
          // Calculate allowed campuses to check if we can auto-navigate
          const allowed = campuses.filter((c) => {
            if (freshUser.role === "super_admin") return true;
            const cId = String(c.campus_id || c.id);
            const userCampuses = freshUser.campusIds || freshUser.campus_ids || [];
            return userCampuses.map(String).includes(cId);
          });
          
          if (allowed.length === 1) {
            const singleCampusId = String(allowed[0].campus_id || allowed[0].id);
            setSelectedCampusId(singleCampusId);
            setMode("portal");
          }
        } else {
          setLoginError("Access denied. Admin or Super Admin credentials are required.");
        }
      } else {
        setLoginError(res.error || "Login failed. Please check your credentials.");
      }
    } catch (err) {
      console.error(err);
      setLoginError("An unexpected error occurred.");
    } finally {
      setIsLoggingIn(false);
    }
  };

  const cancelCheckInTimer = () => {
    if (undoTimer.current) {
      clearInterval(undoTimer.current);
      undoTimer.current = null;
    }
    setIsCheckingIn(false);
    setUndoCountdown(3);
  };

  const startCheckInTimer = () => {
    setIsCheckingIn(true);
    setUndoCountdown(3);
    
    undoTimer.current = setInterval(() => {
      setUndoCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(undoTimer.current);
          undoTimer.current = null;
          setIsCheckingIn(false);
          executeMarkPresent();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleSelectStudent = (student) => {
    setSelectedStudent(student);
    const todayClasses = getTodayClasses(student);
    setSelectedClassIds(todayClasses.map((cls) => String(cls.id)));
  };

  const handleResetPortal = () => {
    cancelCheckInTimer();
    setSelectedStudent(null);
    setSelectedClassIds([]);
    setSearchQuery("");
  };

  useEffect(() => {
    return () => {
      if (undoTimer.current) clearInterval(undoTimer.current);
    };
  }, []);

  // Load initial store data
  useEffect(() => {
    fetchCampuses().catch(console.error);
    fetchCamps().catch(console.error);
    fetchStudents().catch(console.error);
    fetchParents().catch(console.error);
    fetchAttendance().catch(console.error);
  }, [fetchCampuses, fetchCamps, fetchStudents, fetchParents, fetchAttendance]);

  // Poll attendance data in portal check-in mode to automatically sync updates from teachers/admins
  useEffect(() => {
    if (mode !== "portal") return;
    const interval = setInterval(() => {
      fetchAttendance().catch(console.error);
    }, 5000);
    return () => clearInterval(interval);
  }, [mode, fetchAttendance]);

  // Auto-launch check-in portal if only one campus is available
  useEffect(() => {
    if (!isPortalAuthorized) return;
    if (user && (user.role === "admin" || user.role === "super_admin" || user.role === "teacher")) {
      const allowed = campuses.filter((c) => {
        if (user.role === "super_admin") return true;
        const cId = String(c.campus_id || c.id);
        const userCampuses = user.campusIds || user.campus_ids || [];
        return userCampuses.map(String).includes(cId);
      });
      if (allowed.length === 1 && !selectedCampusId) {
        const singleCampusId = String(allowed[0].campus_id || allowed[0].id);
        setTimeout(() => {
          setSelectedCampusId(singleCampusId);
          setMode("portal");
        }, 0);
      }
    }
  }, [user, campuses, selectedCampusId, isPortalAuthorized]);

  // Derived default and active campus ID
  const defaultCampusId = user?.campusId
    ? String(user.campusId)
    : (campuses.length > 0 ? String(campuses[0].campus_id || campuses[0].id) : "");
  
  const activeCampusId = selectedCampusId || defaultCampusId;



  const handleLaunchPortal = () => {
    const campusIdToUse = selectedCampusId || defaultCampusId;
    if (!campusIdToUse) {
      setErrorMsg("Please select a campus to launch the check-in portal.");
      return;
    }
    setSelectedCampusId(campusIdToUse);
    setErrorMsg("");
    setMode("portal");
  };

  // Get active campus camps (sorted so camps active today show first)
  const todayStrForSort = new Date().toLocaleDateString('en-CA');
  const activeCampusClasses = camps
    .filter(
      (cls) => String(cls.campusId) === String(activeCampusId) || activeCampusId === "all"
    )
    .sort((a, b) => {
      const aActive = a.startDate && a.endDate && todayStrForSort >= a.startDate && todayStrForSort <= a.endDate;
      const bActive = b.startDate && b.endDate && todayStrForSort >= b.startDate && todayStrForSort <= b.endDate;
      if (aActive && !bActive) return -1;
      if (!aActive && bActive) return 1;
      // Secondary: sort by start date
      if (a.startDate !== b.startDate) {
        return (a.startDate || '').localeCompare(b.startDate || '');
      }
      return (a.name || '').localeCompare(b.name || '');
    });

  // Filter students based on campus and search query
  const filteredStudents = students.filter((student) => {
    // 1. Exclude students already checked in today
    const todayStr = new Date().toLocaleDateString('en-CA');
    const hasCheckedInToday = (attendance || []).some(
      (att) => String(att.studentId) === String(student.id) &&
               String(att.date).startsWith(todayStr) &&
               (String(att.status).toLowerCase() === "present")
    );
    if (hasCheckedInToday) return false;

    // 2. Match campus (retrieve student camps to check their campus)
    const studentClasses = camps.filter(
      (cls) =>
        String(cls.id) === String(student.campId) ||
        student.campIds?.map(String).includes(String(cls.id))
    );
    const hasClassInCampus = studentClasses.some(
      (cls) => String(cls.campusId) === String(activeCampusId)
    );

    if (!hasClassInCampus && activeCampusId !== "all") return false;

    // Filter by selected camp dropdown if any (only when not searching by text query)
    if (classFilterId && !searchQuery.trim()) {
      const isEnrolledInClass = studentClasses.some(
        (cls) => String(cls.id) === String(classFilterId)
      );
      if (!isEnrolledInClass) return false;
    }

    // 3. Match search query (student name, parent email, or parent name)
    if (!searchQuery.trim()) return true;
    
    const parent = parents.find((p) => String(p.id) === String(student.parentId));
    const parentEmail = (parent?.email || "").toLowerCase();
    const parentName = (parent?.name || "").toLowerCase();
    const studentName = student.name.toLowerCase();
    
    const searchTokens = searchQuery.toLowerCase().split(/\s+/).filter(Boolean);
    
    return searchTokens.every(
      (token) =>
        studentName.includes(token) ||
        parentEmail.includes(token) ||
        parentName.includes(token)
    );
  });

  // Get student camps that are scheduled for today
  const getTodayClasses = (student) => {
    const today = new Date();
    const todayStr = today.toLocaleDateString('en-CA');

    const studentClasses = camps.filter(
      (cls) =>
        String(cls.id) === String(student.campId) ||
        student.campIds?.map(String).includes(String(cls.id))
    );

    return studentClasses.filter((cls) => {
      // Check date range
      if (cls.startDate && cls.startDate > todayStr) return false;
      if (cls.endDate && cls.endDate < todayStr) return false;

      // Check weekStartDate or weekly recurrence (default check matches today)
      return true;
    });
  };

  // Mark attendance for the student in today's camps
  const executeMarkPresent = async () => {
    if (!selectedStudent) return;
    
    const todayStr = new Date().toLocaleDateString('en-CA');
    const todayClasses = getTodayClasses(selectedStudent);
    const classesToMark = todayClasses.filter((cls) => selectedClassIds.includes(String(cls.id)));
    
    if (classesToMark.length === 0) {
      handleResetPortal();
      return;
    }
    
    try {
      // Call API to mark attendance for each selected camp the student has today
      for (const cls of classesToMark) {
        const payload = {
          student_id: isNaN(Number(selectedStudent.id)) ? selectedStudent.id : parseInt(selectedStudent.id),
          camp_id: isNaN(Number(cls.id)) ? cls.id : parseInt(cls.id),
          attendance_date: todayStr,
          is_present: true,
          checked_by: user ? parseInt(user.id) : null
        };

        if (user?.role === "teacher") {
          await api.post("/teacher/attendance", payload);
        } else {
          // Standard admin attendance endpoint
          try {
            await api.post("/attendance", payload);
          } catch (err) {
            // If duplicate record error, ignore and treat as success
            if (err.response?.status !== 400) throw err;
          }
        }
      }

      await fetchAttendance().catch(console.error);
      handleResetPortal();
    } catch (err) {
      alert("Check-in failed: " + (err.response?.data?.detail || err.message));
    }
  };

  const handleMarkPresent = () => {
    startCheckInTimer();
  };

  const selectedCampusName =
    campuses.find((c) => String(c.campus_id || c.id) === String(activeCampusId))?.campus_name ||
    "All Campuses";

  // Filter campuses based on user permissions
  const allowedCampuses = campuses.filter((c) => {
    if (!user) return false;
    if (user.role === "super_admin") return true;
    
    const cId = String(c.campus_id || c.id);
    const userCampuses = user.campusIds || user.campus_ids || [];
    return userCampuses.map(String).includes(cId);
  });

  // Find parent details for the student
  const parentDetails = parents.find(
    (p) => String(p.id) === String(selectedStudent?.parentId)
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 flex flex-col font-sans relative overflow-hidden select-none">
      {/* Soft Ambient Background Blobs */}
      <div className="absolute top-[-10%] left-[-10%] w-[50rem] h-[50rem] rounded-full bg-gradient-to-br from-blue-200/35 to-blue-100/30 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50rem] h-[50rem] rounded-full bg-gradient-to-tr from-indigo-100/40 to-purple-100/30 blur-[120px] pointer-events-none" />
      
      {/* Subtle Grid Overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#e2e8f080_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f080_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />

      {/* Header */}
      {mode === "settings" ? (
        <header className="relative z-10 w-full px-6 py-4 flex items-center justify-between border-b border-slate-200 bg-white/60 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <img src={logoImg} alt="LevelUp Academy Logo" className="h-10 w-auto object-contain" />
            <div className="border-l border-slate-250 pl-3">
              <h1 className="text-base font-black tracking-tight text-slate-900 leading-none">
                Self Check-In
              </h1>
              <p className="text-[10px] text-[#1865F2] font-bold uppercase tracking-wider mt-1">
                Configuration Mode
              </p>
            </div>
          </div>
        </header>
      ) : (
        <header className="relative z-10 w-full px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 bg-white/60 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <img src={logoImg} alt="LevelUp Academy Logo" className="h-10 w-auto object-contain" />
            <div className="border-l border-slate-250 pl-3 min-w-0">
              <h2 className="text-base font-black text-slate-900 tracking-tight leading-none truncate">
                {selectedCampusName}
              </h2>
              <p className="text-[10px] text-slate-450 font-bold uppercase tracking-wider mt-1">
                {filteredStudents.length} Students Available
              </p>
            </div>
          </div>



          <div className="flex-1 flex items-center justify-end gap-3 shrink-0">
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-650 shadow-2xs">
              <Calendar className="w-4 h-4 text-slate-400" />
              <span>{new Date().toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })}</span>
            </div>
            
            <button
              onClick={() => setMode("settings")}
              className="p-2 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-350 text-slate-550 hover:text-slate-855 rounded-xl transition-all shadow-2xs"
              title="Configure Settings"
            >
              <Settings className="w-4.5 h-4.5" />
            </button>
          </div>
        </header>
      )}

      {/* Main Content Area */}
      <main className={`flex-1 flex flex-col items-center p-6 relative z-10 ${mode === "settings" || selectedStudent ? "justify-center" : "justify-start pt-6"}`}>
        {mode === "settings" ? (
          !isPortalAuthorized ? (
            /* Inline Admin Login Form for Parent Check-In Setup */
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-md p-8 bg-white/70 backdrop-blur-xl border border-white rounded-3xl shadow-2xl shadow-slate-200/80 space-y-6"
            >
              <div className="text-center space-y-1">
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">Parent Check-In Setup Login</h2>
                <p className="text-xs text-slate-500">Sign in with an Administrator account to configure the device</p>
              </div>

              {loginError && (
                <div className="p-3.5 bg-red-50 border border-red-200 text-red-650 text-xs rounded-xl font-semibold">
                  {loginError}
                </div>
              )}

              <form onSubmit={handleConfigLogin} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Email Address
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Mail className="w-4 h-4" />
                    </div>
                    <input
                      type="email"
                      placeholder="admin@school.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="w-full pl-10 pr-4 py-3 bg-slate-50/50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-450 outline-none text-sm focus:bg-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Password
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type="password"
                      placeholder="********"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="w-full pl-10 pr-4 py-3 bg-slate-50/50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-450 outline-none text-sm focus:bg-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoggingIn}
                  className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-indigo-650 hover:opacity-95 text-white font-black rounded-xl shadow-lg shadow-blue-500/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-60 disabled:pointer-events-none"
                >
                  {isLoggingIn ? (
                    <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                  ) : (
                    <>
                      <span>Verify & Access</span>
                      <ArrowRight className="w-4.5 h-4.5" />
                    </>
                  )}
                </button>
              </form>
            </motion.div>
          ) : (
            /* Setup Campus Device screen */
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-md p-8 bg-white/70 backdrop-blur-xl border border-white rounded-3xl shadow-2xl shadow-slate-200/80 space-y-6"
            >
              <div className="text-center space-y-1">
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">Setup Parent Check-In Device</h2>
                <p className="text-xs text-slate-500">Configure campus details before launching parent check-in screen</p>
                {user && (
                  <p className="text-[11px] text-slate-450 font-bold mt-1">
                    Logged in as: <span className="text-[#1865F2]">{user.name}</span> · 
                    <button 
                      onClick={() => setIsPortalAuthorized(false)} 
                      className="ml-1 text-red-500 hover:text-red-600 underline cursor-pointer"
                    >
                      Lock Settings
                    </button>
                  </p>
                )}
              </div>
              {errorMsg && (
                <div className="p-3.5 bg-red-50 border border-red-200 text-red-650 text-xs rounded-xl font-bold flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="space-y-2.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Select Campus
                </label>
                <div className="grid grid-cols-1 gap-2.5 max-h-[200px] overflow-y-auto pr-1">
                  {/* "All Campuses" Option (super_admin only) */}
                  {user?.role === "super_admin" && (
                    <button
                      type="button"
                      onClick={() => setSelectedCampusId("all")}
                      className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-center justify-between cursor-pointer ${
                        selectedCampusId === "all"
                          ? "bg-blue-50/40 border-blue-500 text-[#1865F2]"
                          : "bg-slate-50/50 border-slate-200 text-slate-700 hover:border-slate-350 hover:bg-slate-50/50"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`p-1.5 rounded-lg transition-colors ${selectedCampusId === 'all' ? 'bg-[#1865F2] text-white' : 'bg-slate-100 text-slate-500'}`}>
                          <MapPin className="w-4 h-4" />
                        </div>
                        <span className="font-extrabold text-sm">All Campuses</span>
                      </div>
                      {selectedCampusId === "all" && (
                        <div className="w-2 h-2 rounded-full bg-[#1865F2] mr-1" />
                      )}
                    </button>
                  )}

                  {/* Campuses List */}
                  {allowedCampuses.map((c) => {
                    const cId = String(c.campus_id || c.id);
                    const isSelected = String(selectedCampusId) === cId;
                    return (
                      <button
                        key={cId}
                        type="button"
                        onClick={() => setSelectedCampusId(cId)}
                        className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-center justify-between cursor-pointer ${
                          isSelected
                            ? "bg-blue-50/40 border-blue-500 text-[#1865F2]"
                            : "bg-slate-50/50 border-slate-200 text-slate-700 hover:border-slate-350 hover:bg-slate-50/50"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`p-1.5 rounded-lg transition-colors ${isSelected ? 'bg-[#1865F2] text-white' : 'bg-slate-100 text-slate-500'}`}>
                            <MapPin className="w-4 h-4" />
                          </div>
                          <span className="font-extrabold text-sm">{c.campus_name}</span>
                        </div>
                        {isSelected && (
                          <div className="w-2 h-2 rounded-full bg-[#1865F2] mr-1" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                onClick={handleLaunchPortal}
                className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-indigo-650 hover:opacity-95 text-white font-black rounded-xl shadow-lg shadow-blue-500/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
              >
                Launch Parent Check-In
                <ArrowRight className="w-4.5 h-4.5" />
              </button>
            </motion.div>
          )
        ) : (
          <div className="w-full max-w-none flex flex-col items-center">
            <motion.div
              key="search-screen"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full space-y-6 flex flex-col"
            >
              {/* Search & Camp Filter Bar */}
              {!selectedStudent && (
                <div className="flex flex-col md:flex-row items-center justify-between gap-4 w-full bg-white/70 backdrop-blur-md p-4 rounded-3xl border border-slate-200/60 shadow-md">
                  {/* Left Side: Search input */}
                  <div className="w-full md:w-[450px] relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Search className="w-4.5 h-4.5" />
                    </div>
                    <input
                      type="text"
                      placeholder="Search students or parent..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-10 pr-10 py-2.5 bg-slate-50/50 border border-slate-200/80 focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 focus:outline-none transition-all text-sm text-slate-900 rounded-2xl placeholder-slate-450 font-semibold"
                      autoFocus
                    />
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery("")}
                        className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 transition-colors"
                      >
                        <X className="w-4.5 h-4.5" />
                      </button>
                    )}
                  </div>

                  {/* Center: Selected Camp Name */}
                  <div className="flex-1 text-center px-4 py-2 bg-blue-50/50 rounded-2xl border border-blue-100/30 max-w-lg truncate">
                    <span className="text-[10px] text-blue-600 font-bold uppercase tracking-wider block">Active Camp Filter</span>
                    <h3 className="text-sm font-extrabold text-slate-900 truncate mt-0.5">
                      {camps.find(c => String(c.id) === String(classFilterId))?.name || "All Camps (Showing All Students)"}
                    </h3>
                  </div>

                  {/* Right Side: Change Camp Dropdown */}
                  <div className="w-full md:w-auto shrink-0 relative">
                    <button
                      onClick={() => setIsClassDropdownOpen(!isClassDropdownOpen)}
                      className="w-full md:w-48 px-5 py-2.5 bg-[#1865F2] hover:bg-blue-600 text-white font-extrabold text-xs rounded-2xl shadow-md shadow-blue-500/15 transition-all flex items-center justify-between gap-2 border border-transparent cursor-pointer"
                    >
                      <span className="flex-1 text-center">Choose Camp</span>
                      <svg className={`w-3.5 h-3.5 transition-transform duration-200 ${isClassDropdownOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                  </div>
                </div>
              )}

              {/* Student list as grid based detailed cards */}
              <AnimatePresence>
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 max-h-[calc(100vh-180px)] overflow-y-auto pr-1 w-full justify-start items-start"
                >
                  {filteredStudents.length > 0 ? (
                    filteredStudents.map((student) => {
                      const todayClassCount = getTodayClasses(student).length;
                      const parent = parents.find((p) => String(p.id) === String(student.parentId));
                      const parentText = parent ? `${parent.name} · ${parent.email}` : "No parent assigned";
                      
                      return (
                        <motion.div
                          key={student.id}
                          whileHover={{ y: -2, scale: 1.01 }}
                          onClick={() => handleSelectStudent(student)}
                          className="bg-white border border-slate-200/80 hover:border-[#1865F2]/40 rounded-2xl p-4 flex flex-col justify-between text-left shadow-2xs transition-all duration-150 cursor-pointer min-h-[110px]"
                        >
                          <div className="space-y-1 min-w-0">
                            <h4 className="font-extrabold text-slate-900 text-base leading-tight truncate">{student.name}</h4>
                            <p className="text-xs text-slate-450 font-semibold truncate">{parentText}</p>
                          </div>

                          <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-50">
                            {todayClassCount > 0 ? (
                              <span className="text-[9px] font-bold text-[#1865F2] bg-blue-50 px-1.5 py-0.5 rounded-md">
                                {todayClassCount} camp{todayClassCount > 1 ? "es" : ""} today
                              </span>
                            ) : (
                              <span className="text-[9px] font-bold text-slate-400 bg-slate-50 px-1.5 py-0.5 rounded-md">
                                No camps today
                              </span>
                            )}
                            <ArrowRight className="w-4.5 h-4.5 text-slate-400" />
                          </div>
                        </motion.div>
                      );
                    })
                  ) : (
                    <div className="col-span-full bg-white border border-slate-200/80 rounded-2xl text-center py-12 text-slate-400 w-full">
                      <User className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                      <p className="text-xs italic font-semibold">No students found matching "{searchQuery}"</p>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </motion.div>

            {/* Popup Modal Overlays */}
            <AnimatePresence>
              {selectedStudent && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 20 }}
                    className="w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col md:flex-row min-h-[480px] relative"
                  >
                    {/* Left Column: Student & Parent Info */}
                    <div className="flex-1 p-8 md:p-10 space-y-8 border-r border-slate-100 flex flex-col justify-between">
                      <div className="space-y-8">
                        <button
                          onClick={() => { cancelCheckInTimer(); setSelectedStudent(null); }}
                          className="flex items-center gap-1.5 text-slate-500 hover:text-slate-800 text-xs font-black transition-colors mb-2"
                        >
                          <X className="w-4 h-4" />
                          Back to Search
                        </button>

                        <div className="flex items-center gap-5">
                          <div>
                            <h3 className="text-3xl font-black text-slate-900 leading-tight">
                              {selectedStudent.name}
                            </h3>
                            <p className="text-xs text-[#1865F2] font-extrabold mt-1.5 px-2.5 py-1 bg-blue-50 border border-blue-100 rounded-lg inline-block">
                              {selectedCampusName}
                            </p>
                          </div>
                        </div>

                        {/* Parent Info block */}
                        {parentDetails ? (
                          <div className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-6 space-y-4">
                            <div className="flex items-center gap-2 text-[#1865F2] border-b border-slate-200/85 pb-3">
                              <ShieldCheck className="w-5 h-5 stroke-[2.5]" />
                              <span className="text-[11px] font-black uppercase tracking-wider">Parent Verification</span>
                            </div>
                            <div className="space-y-4">
                              <div className="flex items-start gap-3">
                                <div className="p-2 bg-white rounded-xl border border-slate-150 text-slate-450 shrink-0 mt-0.5">
                                  <User className="w-4 h-4" />
                                </div>
                                <div>
                                  <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest">Name</span>
                                  <p className="text-base font-extrabold text-slate-800 leading-tight mt-0.5">{parentDetails.name}</p>
                                </div>
                              </div>
                              <div className="flex items-start gap-3 pt-3 border-t border-slate-100">
                                <div className="p-2 bg-white rounded-xl border border-slate-150 text-slate-450 shrink-0 mt-0.5">
                                  <Mail className="w-4 h-4" />
                                </div>
                                <div>
                                  <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest">Email</span>
                                  <p className="text-sm font-bold text-slate-650 mt-0.5 break-all leading-tight">{parentDetails.email}</p>
                                </div>
                              </div>
                              {parentDetails.phone && (
                                <div className="flex items-start gap-3 pt-3 border-t border-slate-100">
                                  <div className="p-2 bg-white rounded-xl border border-slate-150 text-slate-450 shrink-0 mt-0.5">
                                    <Clock className="w-4 h-4" />
                                  </div>
                                  <div>
                                    <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest">Phone</span>
                                    <p className="text-sm font-bold text-slate-650 mt-0.5 leading-tight">{parentDetails.phone}</p>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        ) : (
                          <p className="text-xs text-slate-500 italic">No associated parent details found.</p>
                        )}
                      </div>
                      
                      {/* Cancel Button at bottom left */}
                      <button
                        onClick={() => { cancelCheckInTimer(); setSelectedStudent(null); }}
                        className="w-full py-3.5 text-slate-500 hover:text-slate-800 text-xs font-black transition-all text-center border border-slate-200 rounded-xl hover:bg-slate-50 mt-6 md:mt-0"
                      >
                        Cancel
                      </button>
                    </div>

                    {/* Right Column: Camps & Check-In Action */}
                    <div className="flex-1 p-6 md:p-8 bg-slate-50/20 flex flex-col justify-between space-y-6">
                      <div className="space-y-4">
                        <div className="flex items-center gap-2 text-indigo-650 border-b border-slate-100 pb-2">
                          <BookOpen className="w-4.5 h-4.5" />
                          <span className="text-xs font-black uppercase tracking-wider">Today's Camp Schedule</span>
                        </div>

                        <div className="space-y-3 overflow-y-auto max-h-[220px] pr-1">
                          {getTodayClasses(selectedStudent).length > 0 ? (
                            getTodayClasses(selectedStudent).map((cls) => {
                              const isChecked = selectedClassIds.includes(String(cls.id));
                              return (
                                <div
                                  key={cls.id}
                                  onClick={() => {
                                    const idStr = String(cls.id);
                                    setSelectedClassIds((prev) =>
                                      prev.includes(idStr)
                                        ? prev.filter((id) => id !== idStr)
                                        : [...prev, idStr]
                                    );
                                  }}
                                  className={`p-3.5 border rounded-2xl flex items-center justify-between shadow-sm transition-all cursor-pointer select-none ${
                                    isChecked
                                      ? "bg-blue-50/40 border-blue-200"
                                      : "bg-white border-slate-100 opacity-60"
                                  }`}
                                >
                                  <div className="flex items-center gap-3 min-w-0 flex-1">
                                    <input
                                      type="checkbox"
                                      checked={isChecked}
                                      readOnly
                                      className="w-4 h-4 rounded border-slate-300 text-[#1865F2] focus:ring-[#1865F2] cursor-pointer"
                                    />
                                    <div className="min-w-0 flex-1">
                                      <h4 className="font-bold text-slate-800 text-xs truncate">
                                        {cls.name}
                                      </h4>
                                      <div className="flex items-center gap-1.5 text-slate-500 text-[10px] font-semibold mt-1">
                                        <Clock className="w-3.5 h-3.5" />
                                        <span>
                                          {cls.startTime} - {cls.endTime}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                  <span className={`shrink-0 text-[9px] font-black px-2 py-1 rounded-lg border ${
                                    isChecked
                                      ? "bg-indigo-50 text-indigo-600 border-indigo-150"
                                      : "bg-slate-50 text-slate-400 border-slate-150"
                                  }`}>
                                    Today
                                  </span>
                                </div>
                              );
                            })
                          ) : (
                            <div className="text-center py-6 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                              <Calendar className="w-6 h-6 text-slate-400 mx-auto mb-1.5" />
                              <p className="text-xs text-slate-555 italic">No camps scheduled for today.</p>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Confirm Present Button at bottom right */}
                      {isCheckingIn ? (
                        <div className="space-y-2 w-full">
                          <button
                            onClick={cancelCheckInTimer}
                            className="w-full py-4 bg-amber-500 hover:bg-amber-600 text-white font-black text-sm rounded-xl shadow-lg shadow-amber-500/25 active:scale-[0.98] transition-all flex items-center justify-center gap-2 animate-pulse"
                          >
                            <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                            </svg>
                            Checking In... Tap to Undo ({undoCountdown}s)
                          </button>
                          <div className="w-full bg-amber-100 h-1.5 rounded-full overflow-hidden">
                            <motion.div
                              key={selectedStudent.id}
                              initial={{ width: "100%" }}
                              animate={{ width: "0%" }}
                              transition={{ duration: 3, ease: "linear" }}
                              className="bg-amber-500 h-full"
                            />
                          </div>
                        </div>
                      ) : (
                        <button
                          onClick={handleMarkPresent}
                          disabled={selectedClassIds.length === 0}
                          className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm rounded-xl shadow-lg shadow-emerald-500/25 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none"
                        >
                          <CheckCircle2 className="w-5 h-5" />
                          Confirm Attendance & Check-In
                        </button>
                      )}
                    </div>
                  </motion.div>
                </div>
              )}


            </AnimatePresence>
          </div>
        )}
      </main>

      {/* Footer Info */}
      <footer className="w-full py-4 text-center text-[10px] text-slate-400 font-bold border-t border-slate-200 bg-white/40 relative z-10">
        © 2026 LevelUp Academy Future Innovators. All rights reserved.
      </footer>

      {isClassDropdownOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          {/* Click backdrop to close */}
          <div className="absolute inset-0 cursor-default" onClick={() => setIsClassDropdownOpen(false)} />
          
          {/* Modal Container */}
          <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200/80 overflow-hidden p-6 md:p-8 flex flex-col max-h-[80vh] z-10">
            {/* Close button */}
            <button
              onClick={() => setIsClassDropdownOpen(false)}
              className="absolute top-4 right-4 p-2 bg-slate-50 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-650 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Header */}
            <div className="space-y-1 text-left border-b border-slate-100 pb-4 mb-5">
              <h3 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-[#1865F2]" />
                Choose Camp Filter
              </h3>
              <p className="text-xs text-slate-500 font-semibold">
                Select a camp below to filter the student list.
              </p>
            </div>

            {/* Camps List */}
            <div className="flex-1 overflow-y-auto pr-1 space-y-3">
              {/* "Show All Camps" Option */}
              <button
                onClick={() => {
                  setClassFilterId("");
                  setIsClassDropdownOpen(false);
                }}
                className={`w-full text-left p-4 rounded-2xl border transition-all duration-150 flex items-center justify-between cursor-pointer ${
                  classFilterId === ""
                    ? "bg-blue-50/40 border-blue-200 text-[#1865F2]"
                    : "bg-white border-slate-200/60 text-slate-700 hover:border-slate-350 hover:bg-slate-50/50"
                }`}
              >
                <div>
                  <h4 className="font-extrabold text-sm">Show All Camps</h4>
                  <p className="text-[10px] text-slate-450 font-semibold mt-0.5">Display all students from this campus</p>
                </div>
                <span className={`text-[10px] font-black px-2.5 py-1 rounded-lg border ${
                  classFilterId === ""
                    ? "bg-blue-100/50 border-blue-200 text-blue-600"
                    : "bg-slate-50 border-slate-150 text-slate-400"
                }`}>
                  {classFilterId === "" ? "Active" : "Select"}
                </span>
              </button>

              {/* Campus Camps */}
              {activeCampusClasses.map((cls) => {
                const isActive = String(classFilterId) === String(cls.id);
                return (
                  <button
                    key={cls.id}
                    onClick={() => {
                      setClassFilterId(cls.id);
                      setIsClassDropdownOpen(false);
                    }}
                    className={`w-full text-left p-4 rounded-2xl border transition-all duration-150 flex items-center justify-between cursor-pointer ${
                      isActive
                        ? "bg-blue-50/40 border-blue-200 text-[#1865F2]"
                        : "bg-white border-slate-200/60 text-slate-700 hover:border-slate-350 hover:bg-slate-50/50"
                    }`}
                  >
                    <div className="space-y-1.5 min-w-0 flex-1 pr-4">
                      <h4 className="font-extrabold text-sm text-slate-900 truncate">{cls.name}</h4>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-450 font-semibold">
                        <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" /> {cls.startDate ? formatAmericanDate(cls.startDate) : 'No date'} - {cls.endDate ? formatAmericanDate(cls.endDate) : 'No date'}</span>
                        <span className="text-slate-300">|</span>
                        <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" /> {cls.startTime} - {cls.endTime}</span>
                      </div>
                    </div>
                    <span className={`shrink-0 text-[10px] font-black px-2.5 py-1 rounded-lg border ${
                      isActive
                        ? "bg-blue-100/50 border-blue-200 text-blue-600"
                        : "bg-slate-50 border-slate-150 text-slate-400"
                    }`}>
                      {isActive ? "Active" : "Select"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
