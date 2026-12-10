import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, CalendarClock, MessageSquare, Send, Check, Star, Palette, Lock, Loader2, X, Sparkles, Eye, Image as ImageIcon, CheckCircle2, ArrowRight } from 'lucide-react';
import codieHighLogo from '../../assets/Codie-High-logo.webp';
import lynwoodImg from '../../assets/Lynwood.png';
import bothellImg from '../../assets/Bothell.png';
import sammaishImg from '../../assets/sammaish.png';
import api, { API_BASE_URL } from '../../utils/api';
import { useAuthStore } from '../../store/useAuthStore';

export default function ParentPartnershipReport() {
  const { classId, weeklyReportId, reportId } = useParams();
  const storeToken = useAuthStore(state => state.accessToken);
  
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loginCreds, setLoginCreds] = useState({ username: '', password: '' });
  const [reportData, setReportData] = useState(null);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isAdminView, setIsAdminView] = useState(false);
  const [activeImage, setActiveImage] = useState(null);
  const report = reportData || {};
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [ratings, setRatings] = useState({
    curriculum: 0,
    activities: 0,
    teacher: 0,
    updates: 0,
  });
  const [showPromoModal, setShowPromoModal] = useState(false);

  const handleRatingChange = (category, value) => {
    setRatings(prev => ({ ...prev, [category]: value }));
  };

  const checkExistingFeedback = async (token, wId) => {
    try {
      const res = await api.get(`/partner/reports/${wId}/feedback`, {
        headers: { Authorization: `Bearer ${token}` },
        skipGlobalErrorLogging: true
      });
      if (res.data) setFeedbackSent(true);
    } catch {
      // Ignored
    }
  };

  useEffect(() => {
    const fetchReport = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      const adminTokenParam = urlParams.get('adminToken');
      const teacherTokenParam = urlParams.get('teacherToken');
      let urlToken = adminTokenParam || teacherTokenParam;
      if (urlToken === 'null' || urlToken === 'undefined') urlToken = null;

      const isExplicitPreview = window.location.pathname.includes('/preview') || 
                                window.location.pathname.includes('/teacher/') || 
                                window.location.pathname.includes('/admin/');

      // Auto-navigate as admin/teacher ONLY when urlToken is explicitly in URL query or on a preview route
      if (!urlToken && isExplicitPreview && storeToken) {
        urlToken = storeToken;
      }

      if (urlToken) {
        setIsLoading(true);
        try {
          const endpoint = `/partner/reports/${weeklyReportId || reportId}`;
          const res = await api.get(endpoint, {
            headers: { Authorization: `Bearer ${urlToken}` }
          });
          setReportData(res.data);
          setIsAdminView(true);
          setIsAuthenticated(true);
          return;
        } catch {
          setIsAdminView(false);
          if (isExplicitPreview || adminTokenParam || teacherTokenParam) {
            setError("Failed to load report as admin/teacher.");
            setIsLoading(false);
            return;
          }
        } finally {
          setIsLoading(false);
        }
      }

      const token = sessionStorage.getItem('partnership_report_token');
      if (token) {
        setIsLoading(true);
        try {
          const res = await api.get(`/partner/reports/${weeklyReportId || reportId}`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          setReportData(res.data);
          setIsAuthenticated(true);
          await checkExistingFeedback(token, weeklyReportId || reportId);
        } catch {
          sessionStorage.removeItem('partnership_report_token');
        } finally {
          setIsLoading(false);
        }
      }
    };
    fetchReport();
  }, [classId, weeklyReportId, reportId, storeToken]);

  const ensureArray = (val) => {
    if (Array.isArray(val)) return val;
    if (typeof val === 'string') {
      try {
        const parsed = JSON.parse(val);
        return Array.isArray(parsed) ? parsed : [val];
      } catch {
        return val.split('\n').map(s => s.trim()).filter(Boolean);
      }
    }
    return [];
  };



  const renderLessonsList = (report) => {
    try {
      let lessons = [];
      const selectedLessons = report.selectedLessons || report.selected_lessons;
      if (typeof selectedLessons === 'string') {
        try { lessons = JSON.parse(selectedLessons); } catch { /* ignore */ }
      } else if (Array.isArray(selectedLessons)) {
        lessons = selectedLessons;
      }
      
      if (lessons.length === 0) return <span className="text-slate-500">Lessons Taught</span>;

      const grouped = lessons.reduce((acc, curr) => {
        const sprint = curr.sprint || 'Other';
        if (!acc[sprint]) acc[sprint] = [];
        const lessonName = (curr.lessonText || '').replace(/lesson\s+/i, '').trim();
        if (lessonName && lessonName !== sprint) {
          acc[sprint].push(lessonName);
        }
        return acc;
      }, {});

      const sortedSprints = Object.entries(grouped).sort(([sprintA], [sprintB]) => {
        const numA = parseInt(sprintA.match(/\d+/)?.[0] || '0', 10);
        const numB = parseInt(sprintB.match(/\d+/)?.[0] || '0', 10);
        return numA - numB;
      });

      return (
        <div className="flex flex-col gap-4 mt-2">
          {sortedSprints.map(([sprint, sortedLessons], idx) => {
            return (
              <div key={idx} className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="text-slate-800 font-bold text-sm">{sprint}</span>
                </div>
                {sortedLessons.length > 0 && (
                  <div className="flex flex-col ml-1 mt-1 border-l-2 border-slate-100 pl-3 gap-1">
                    {sortedLessons.map((l, i) => {
                      let desc = l.replace(/^lesson\s*\d*:?\s*/i, '').trim();
                      if (/^lesson$/i.test(desc)) desc = '';
                      return desc ? (
                        <span key={i} className="text-slate-600 text-xs font-medium leading-relaxed">
                          {desc}
                        </span>
                      ) : null;
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      );
    } catch {
      return <span className="text-slate-500">Lessons Taught</span>;
    }
  };





  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      const loginRes = await api.post('/auth/parent/login-json', {
        username: loginCreds.username,
        password: loginCreds.password,
      });

      if (loginRes.data && loginRes.data.access_token) {
        const token = loginRes.data.access_token;
        sessionStorage.setItem('partnership_report_token', token);

        const repRes = await api.get(`/partner/reports/${weeklyReportId || reportId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        setReportData(repRes.data);
        setIsAuthenticated(true);
        try {
          const feedbackRes = await api.get(`/partner/reports/${weeklyReportId || reportId}/feedback`, {
            headers: { Authorization: `Bearer ${token}` },
            skipGlobalErrorLogging: true
          });
          if (feedbackRes.data) setFeedbackSent(true);
        } catch { /* ignore */ }
      } else {
        setError("Invalid response from server.");
      }
    } catch (err) {
      if (err.response && err.response.data && err.response.data.detail) {
        setError(typeof err.response.data.detail === 'string' ? err.response.data.detail : JSON.stringify(err.response.data.detail));
      } else {
        setError("Login failed. Please check your credentials.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    if (isAdminView) return; // Only parents can submit feedback
    if (!feedbackText.trim() && Object.values(ratings).every(r => r === 0)) return;
    
    try {
      const token = sessionStorage.getItem('partnership_report_token');
      await api.post(`/partner/reports/${weeklyReportId || reportId}/feedback`, {
        learning_curriculum: ratings.curriculum || 0,
        classroom_activities: ratings.activities || 0,
        teacher_engagement: ratings.teacher || 0,
        communication_updates: ratings.updates || 0,
        rating: Math.max(1, Math.round((ratings.curriculum + ratings.activities + ratings.teacher + ratings.updates) / 4)) || 5,
        comments: feedbackText
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setFeedbackSent(true);
    } catch (err) {
      console.error("Feedback error:", err.response?.data);
      alert("Failed to submit feedback: " + (err.response?.data?.detail || JSON.stringify(err.response?.data) || err.message));
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] py-10 px-4 sm:px-6 lg:px-8 font-sans flex items-center justify-center">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white rounded-3xl p-8 shadow-sm border border-slate-100 max-w-md w-full"
        >
          <div className="text-center mb-8">
             <div className="w-16 h-16 bg-[#1865F2]/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Lock className="w-8 h-8 text-[#1865F2]" />
             </div>
             <h1 className="text-2xl font-black text-slate-900 tracking-tight">Parent Portal</h1>
             <p className="text-slate-500 font-medium text-sm mt-2">Enter the credentials from your email to view the weekly report.</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            {error && (
              <div className="p-3 bg-red-50 text-red-600 rounded-xl text-sm font-bold text-center">
                {error}
              </div>
            )}
            <div>
              <label className="block text-xs font-black text-slate-700 uppercase tracking-widest mb-1.5">Username or Email</label>
              <input
                type="text"
                required
                value={loginCreds.username}
                onChange={e => setLoginCreds({ ...loginCreds, username: e.target.value })}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-[#1865F2] focus:ring-1 focus:ring-[#1865F2] transition-all outline-none font-medium text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-black text-slate-700 uppercase tracking-widest mb-1.5">Password</label>
              <input
                type="password"
                required
                value={loginCreds.password}
                onChange={e => setLoginCreds({ ...loginCreds, password: e.target.value })}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-[#1865F2] focus:ring-1 focus:ring-[#1865F2] transition-all outline-none font-medium text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-4 flex items-center justify-center gap-2 px-8 py-3 bg-[#1865F2] text-white font-black rounded-xl shadow-md hover:bg-blue-700 transition-all text-sm disabled:opacity-50"
            >
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'View Report'}
            </button>
          </form>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100/70 py-6 px-2 sm:px-4 lg:px-6 font-sans text-slate-800">
      <motion.div 
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-7xl mx-auto space-y-6"
      >
        {/* Full-Width Academic Banner */}
        <div className="bg-white text-slate-900 rounded-2xl p-6 sm:p-8 lg:p-10 shadow-sm border border-slate-200 relative overflow-hidden">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
            <div className="space-y-3 max-w-3xl">
              <div className="inline-flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-100 text-xs font-black uppercase tracking-wider shadow-sm">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 inline-block mr-1.5" />
                  {report.className || report.class_name || 'Class Name'}
                </span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight">
                Academic Progress Report
              </h1>

              <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-600 pt-1">
                <span className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
                  <CalendarClock className="w-4 h-4 text-indigo-600" />
                  Date of Session: <span className="font-bold text-slate-800">{report.weekDate || report.report_date || report.session_date || report.attendance_date || 'Current Session'}</span>
                </span>
              </div>

              <div className="pt-2 text-slate-700">
                {renderLessonsList(report)}
              </div>


            </div>

            {/* Right Side: Logos stacked vertically before Instructor Box */}
            <div className="flex flex-col sm:flex-row lg:flex-col items-center lg:items-end justify-center gap-4 shrink-0 lg:max-w-xs">
              <div className="flex flex-col items-center lg:items-end gap-3 max-w-full">
                {/* LevelUp Academy Logo Top */}
                <div className="flex items-center gap-2.5 max-w-full justify-center lg:justify-end">
                  <img src="/favicon.png" alt="LevelUp Academy Logo" className="w-10 h-10 object-contain shrink-0" />
                  <span className="text-xs sm:text-sm font-black text-slate-800 tracking-wide uppercase max-w-[200px] sm:max-w-[220px] truncate text-center lg:text-right" title={`LevelUp Academy ${report.campus_name || report.campusName || 'Campus'}`}>
                    LevelUp Academy {report.campus_name || report.campusName || 'Campus'}
                  </span>
                </div>

                {/* School Logo Bottom */}
                <div className="flex items-center gap-2.5 max-w-full justify-center lg:justify-end">
                  {(report.schoolLogo || report.school_logo || report.logo_url) ? (
                    <img src={report.schoolLogo || report.school_logo || report.logo_url} alt="School Logo" className="w-10 h-10 rounded-full object-cover border border-slate-200 shadow-sm shrink-0" />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center border border-slate-300 shrink-0">
                      <BookOpen className="w-5 h-5 text-slate-500" />
                    </div>
                  )}
                  <span className="text-xs sm:text-sm font-black text-slate-800 tracking-wide uppercase max-w-[200px] sm:max-w-[220px] truncate text-center lg:text-right" title={report.schoolName || report.school_name || report.partnershipName || report.partnership_name || 'Partnership School'}>
                    {report.schoolName || report.school_name || report.partnershipName || report.partnership_name || 'Partnership School'}
                  </span>
                </div>
              </div>

              {/* Instructor Box */}
              <div className="w-full sm:w-auto lg:w-72">
                <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 flex items-center gap-4 shadow-xs">
                  <div className="w-12 h-12 rounded-xl bg-blue-600 text-white flex items-center justify-center font-black text-xl shadow-md shrink-0">
                    {(report.teacherName || report.teacher_name || report.instructorName || report.instructor_name || report.instructor || report.teacher || 'I').charAt(0)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-0.5">Lead Instructor</span>
                    <span className="text-slate-900 font-extrabold text-base truncate block">
                      {report.teacherName || report.teacher_name || report.instructorName || report.instructor_name || report.instructor || report.teacher || (report.created_by && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(report.created_by) ? report.created_by : 'Instructor')}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Continuous Flowing Academic Canvas (No Separated Boxes) */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200/90 overflow-hidden divide-y divide-slate-100">
          
          {/* Section 1: Lesson Overview */}
          <div className="p-6 sm:p-8 lg:p-10 space-y-4">
            <div className="flex items-center gap-3 text-teal-800">
              <BookOpen className="w-6 h-6" />
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">Lesson Summary & Objectives</h2>
            </div>
            <div 
              className="text-slate-700 text-base leading-relaxed pl-9 space-y-3 font-normal break-words"
              dangerouslySetInnerHTML={{ __html: report.lessonSummary || report.lesson_summary || report.body_content || report.summary || 'No lesson summary provided.' }}
            />
          </div>

          {/* Section 2: Classroom Project & Activity Showcase */}
          {(report.projectCompleted || report.project_completed || report.instructorNotes || report.instructor_notes || ensureArray(report.mediaFiles || report.media_files).length > 0) && (
            <div className="p-6 sm:p-8 lg:p-10 space-y-6 bg-gradient-to-b from-slate-50/70 via-white to-slate-50/40 relative overflow-hidden">
              {/* Subtle background decorative blur */}
              <div className="absolute top-0 right-0 w-72 h-72 bg-gradient-to-br from-amber-400/5 to-emerald-400/5 rounded-full blur-3xl pointer-events-none" />

              <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-100/70 text-emerald-700 flex items-center justify-center shadow-xs border border-emerald-200/50 shrink-0">
                    <Palette className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                      Classroom Activity & Project Work
                    </h2>
                    <p className="text-xs text-slate-500 font-medium">Hands-on projects, teacher observations & session highlights</p>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/60 text-xs font-bold shadow-2xs">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Project Activity
                </span>
              </div>

              <div className="space-y-6 pt-1">
                {/* Project Title Header */}
                <div className="flex items-center gap-3 bg-white p-4 rounded-2xl border border-slate-200/70 shadow-xs">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">Project Title / Topic</span>
                    <h3 className="text-lg sm:text-xl font-black text-slate-900 leading-snug">
                      {report.projectCompleted || report.project_completed || "Hands-on Exercise Completed"}
                    </h3>
                  </div>
                </div>

                {/* Content Layout: Left Box (Instructor Observations) & Right Grid (Photos) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  {(report.instructorNotes || report.instructor_notes) ? (
                    <div className={`${ensureArray(report.mediaFiles || report.media_files).length > 0 ? 'lg:col-span-7' : 'lg:col-span-12'} relative group rounded-2xl p-6 bg-amber-50/50 border border-amber-200/80 shadow-sm flex flex-col h-fit overflow-hidden transition-all duration-300 hover:shadow-md hover:border-amber-300`}>
                      <div className="space-y-3 relative z-10">
                        <div className="flex items-center gap-2">
                          <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-800 border border-amber-300/40">
                            <Sparkles className="w-4 h-4 text-amber-600" />
                          </div>
                          <span className="font-extrabold text-amber-900 text-sm tracking-wide uppercase">Instructor Observations</span>
                        </div>
                        <p className="text-amber-950 font-medium leading-relaxed text-sm sm:text-base whitespace-pre-wrap">
                          {report.instructorNotes || report.instructor_notes}
                        </p>
                      </div>

                      <div className="pt-3 mt-3 border-t border-amber-200/50 flex items-center justify-between text-xs text-amber-800/80 font-bold">
                        <span className="flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-amber-600" /> Verified Assessment
                        </span>
                        <span className="text-[11px] font-semibold text-amber-700/70">Session Notes</span>
                      </div>
                    </div>
                  ) : null}

                  {ensureArray(report.mediaFiles || report.media_files).length > 0 && (
                    <div className={`${!(report.instructorNotes || report.instructor_notes) ? 'lg:col-span-12' : 'lg:col-span-5'} flex flex-col justify-center space-y-3`}>
                      <div className="flex items-center justify-between px-1">
                        <span className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                          <ImageIcon className="w-3.5 h-3.5 text-slate-500" /> Activity Gallery ({ensureArray(report.mediaFiles || report.media_files).length})
                        </span>
                        <span className="text-[11px] font-semibold text-indigo-600">Click to enlarge</span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-4">
                        {ensureArray(report.mediaFiles || report.media_files).map((media, idx) => {
                          const fullUrl = media.url?.startsWith('http') || media.url?.startsWith('blob:') || media.url?.startsWith('data:') ? media.url : `${API_BASE_URL}/${media.url?.startsWith('/') ? media.url.substring(1) : media.url}`;
                          return (
                            <div 
                              key={idx} 
                              onClick={() => setActiveImage(fullUrl)}
                              className="group relative h-40 sm:h-44 rounded-2xl overflow-hidden shadow-md hover:shadow-2xl transition-all duration-300 cursor-pointer"
                            >
                              <img src={fullUrl} alt={`Class activity photo ${idx + 1}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 rounded-2xl" />
                              
                              {/* Hover Overlay */}
                              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-between p-3">
                                <span className="text-white text-xs font-bold">Photo {idx + 1}</span>
                                <div className="w-7 h-7 rounded-full bg-white/95 text-slate-900 flex items-center justify-center shadow-md">
                                  <Eye className="w-3.5 h-3.5 text-indigo-600" />
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* YouTube Video Embeds */}
                {(() => {
                  const getYouTubeEmbedUrl = (url) => {
                    if (!url || typeof url !== 'string') return null;
                    const match = url.match(/(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?|shorts)\/|.*[?&]v=)|youtu\.be\/)([^"&?/ ]{11})/);
                    return match ? `https://www.youtube.com/embed/${match[1]}` : null;
                  };

                  const videos = [
                    { url: report.youtubeUrl || report.youtube_url, desc: report.youtubeDescription || report.youtube_description, label: 'Video 1' },
                    { url: report.youtubeUrl2 || report.youtube_url_2, desc: report.youtubeDescription2 || report.youtube_description_2, label: 'Video 2' },
                    { url: report.youtubeUrl3 || report.youtube_url_3, desc: report.youtubeDescription3 || report.youtube_description_3, label: 'Video 3' }
                  ].filter(v => v.url && getYouTubeEmbedUrl(v.url));

                  if (videos.length === 0) return null;

                  return (
                    <div className="pt-6 border-t border-slate-100 space-y-5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-rose-50 border border-rose-200/80 text-rose-600 flex items-center justify-center shadow-xs">
                            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                            </svg>
                          </div>
                          <div>
                            <h3 className="text-lg font-black text-slate-900 tracking-tight">Classroom Video Demonstrations</h3>
                            <p className="text-xs font-semibold text-slate-400">Watch student project recordings and lab highlights</p>
                          </div>
                        </div>

                        <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 bg-slate-100/80 px-3 py-1 rounded-full border border-slate-200/60 hidden sm:inline-block">
                          {videos.length} {videos.length === 1 ? 'Video' : 'Videos'}
                        </span>
                      </div>

                      <div className={`grid grid-cols-1 ${videos.length === 1 ? 'max-w-xl mx-auto' : videos.length === 2 ? 'md:grid-cols-2 max-w-4xl mx-auto' : 'md:grid-cols-2 lg:grid-cols-3'} gap-6 items-start justify-items-center`}>
                        {videos.map((vid, i) => {
                          const embedUrl = getYouTubeEmbedUrl(vid.url);
                          const isShort = vid.url?.includes('/shorts/');
                          return (
                            <div key={i} className={`flex flex-col gap-2 w-full ${isShort ? 'max-w-[215px]' : 'max-w-full'}`}>
                              {/* Header Badge */}
                              <div className="flex items-center justify-between px-0.5">
                                <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-md ${isShort ? 'bg-rose-50 text-rose-600 border border-rose-200/70' : 'bg-slate-100 text-slate-700 border border-slate-200'}`}>
                                  {isShort ? '⚡ YouTube Short' : `Video ${i + 1}`}
                                </span>
                              </div>

                              {/* Clean Frameless Video Player */}
                              <div className={`relative w-full ${isShort ? 'aspect-[9/16]' : 'aspect-video'} rounded-2xl overflow-hidden bg-black shadow-md border border-slate-200/80 group`}>
                                <iframe
                                  src={embedUrl}
                                  title={vid.desc || `Classroom Video ${i + 1}`}
                                  className="w-full h-full border-0 rounded-2xl"
                                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                  allowFullScreen
                                />
                              </div>

                              {/* Description Text Below Player */}
                              {vid.desc ? (
                                <p className="text-xs font-bold text-slate-700 px-1 pt-0.5 leading-snug">
                                  {vid.desc}
                                </p>
                              ) : null}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          )}

          {/* Section 3: Takeaways & Home Study Flow */}
          <div className="p-6 sm:p-8 lg:p-10 grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Key Takeaways */}
            <div className="space-y-3">
              <div className="flex items-center gap-2.5 text-indigo-700">
                <Star className="w-5 h-5" />
                <h3 className="text-lg font-bold text-slate-900">Key Concepts Learned</h3>
              </div>
              <div className="relative space-y-6 mt-4">
                {/* Vertical line connecting the timeline items */}
                {ensureArray(report.key_concepts || report.keyConcepts).length > 1 && (
                  <div className="absolute left-[11px] top-3 bottom-3 w-0.5 bg-slate-200/80 rounded-full" />
                )}
                
                {ensureArray(report.key_concepts || report.keyConcepts).length > 0 ? (
                  ensureArray(report.key_concepts || report.keyConcepts)
                    .map((hl) => {
                      let parsedHl = hl;
                      if (typeof hl === 'string') {
                        try {
                          const fixedJson = hl.replace(/'/g, '"');
                          parsedHl = JSON.parse(fixedJson);
                        } catch {
                          parsedHl = { title: hl, description: '' };
                        }
                      }
                      if (typeof parsedHl === 'string') {
                        parsedHl = { title: parsedHl, description: '' };
                      }
                      return parsedHl;
                    })
                    .filter(hl => hl && (hl.title || hl.subject || hl.description || hl.learned || hl.insight))
                    .map((parsedHl, idx) => (
                      <div key={idx} className="relative flex items-start group pl-10">
                        {/* Timeline Node */}
                        <div className="absolute left-0 top-1">
                          <div className="w-6 h-6 rounded-full bg-white border-2 border-indigo-500 flex items-center justify-center shadow-sm z-10 relative">
                            <div className="w-2 h-2 rounded-full bg-indigo-500" />
                          </div>
                        </div>

                        <div className="flex-1">
                          {(parsedHl.title || parsedHl.subject) && (
                            <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-1.5">
                              <h3 className="font-extrabold text-slate-800 text-base">
                                {parsedHl.title || parsedHl.subject}
                              </h3>
                            </div>
                          )}
                          {(parsedHl.description || parsedHl.learned || parsedHl.insight) && (
                            <p className="text-slate-500 font-medium text-sm leading-relaxed whitespace-pre-wrap break-words">
                              {parsedHl.description || parsedHl.learned || parsedHl.insight}
                            </p>
                          )}
                        </div>
                      </div>
                    ))
                ) : (
                  <div className="text-slate-500 italic text-sm py-2">Core concepts and practical exercises completed during session.</div>
                )}
              </div>
            </div>

            {/* Homework & Announcements */}
            {(report.homeworkInstructions || report.parent_announcement || report.parentCommAnnouncement) && (
              <div className="space-y-3 border-t md:border-t-0 md:border-l border-slate-100 md:pl-8 pt-6 md:pt-0">
                <div className="flex items-center gap-2.5 text-purple-700">
                  <MessageSquare className="w-5 h-5" />
                  <h3 className="text-lg font-bold text-slate-900">Home Study & Parent Updates</h3>
                </div>

                <div className="space-y-3 text-sm text-slate-700">
                  {report.homeworkInstructions && (
                    <div>
                      <span className="font-bold text-slate-900 block mb-0.5">Homework Assignment:</span>
                      <p className="leading-relaxed text-slate-600">{report.homeworkInstructions}</p>
                    </div>
                  )}

                  {(report.parent_announcement || report.parentCommAnnouncement) && (
                    <div>
                      <span className="font-bold text-slate-900 block mb-0.5 font-sans">Announcement:</span>
                      <p className="leading-relaxed text-slate-600">{report.parent_announcement || report.parentCommAnnouncement}</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* STEM Camps Promo Banner (Optional) - Positioned at top of Feedback section */}
        {(report.banner_image_url || report.bannerImageUrl) && (
          <div className="pt-2">
            <div className="bg-gradient-to-r from-blue-50/80 via-white to-blue-50/90 border border-blue-200/90 rounded-full px-5 sm:px-8 py-3.5 shadow-sm hover:shadow-md hover:border-blue-300 transition-all duration-300 flex items-center justify-between gap-4 flex-wrap sm:flex-nowrap">
              <div className="flex items-center gap-3.5 min-w-0">
                <img
                  src={codieHighLogo}
                  alt="Codie High Logo"
                  className="w-12 h-12 sm:w-14 sm:h-14 object-contain shrink-0"
                />
                <span className="text-sm sm:text-base font-extrabold text-slate-800 tracking-tight">
                  Looking for cool STEM programs?
                </span>
              </div>

              <button
                type="button"
                onClick={() => setShowPromoModal(true)}
                className="group shrink-0 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1865F2] hover:bg-blue-600 text-white font-extrabold text-xs sm:text-sm shadow-md hover:scale-105 active:scale-95 transition-all cursor-pointer border-0"
              >
                <span>Check out here</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>
          </div>
        )}

        {/* Integrated Parent Engagement & Feedback Section */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 lg:p-10 shadow-sm border border-slate-200/90 space-y-6">
          {isAdminView && (
            <div className="bg-amber-50 text-amber-800 text-xs font-bold p-3 rounded-xl border border-amber-200 text-center">
              Logged in as Admin/Teacher Preview Mode (Feedback Submission Disabled)
            </div>
          )}

          <div className={isAdminView ? "opacity-60 pointer-events-none" : "space-y-6"}>
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="p-3 rounded-2xl bg-teal-50 text-teal-800">
                <MessageSquare className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-2xl font-black text-slate-900">Parent Feedback & Communication</h2>
                <p className="text-sm text-slate-500 mt-0.5">Please rate today&apos;s academic session and send messages directly to the lead instructor.</p>
              </div>
            </div>

            <AnimatePresence mode="wait">
              {!feedbackSent ? (
                <motion.form
                  key="form"
                  onSubmit={handleFeedbackSubmit}
                  className="space-y-6"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {[
                      { key: 'curriculum', label: 'Curriculum & Learning' },
                      { key: 'activities', label: 'Classroom Activities' },
                      { key: 'teacher', label: 'Teacher Engagement' },
                      { key: 'updates', label: 'Updates & Communication' }
                    ].map(item => (
                      <div key={item.key} className="bg-slate-50/90 p-5 rounded-xl border border-slate-200 flex flex-col justify-between gap-3">
                        <span className="text-xs font-black text-slate-800 uppercase tracking-wider">{item.label}</span>
                        <div className="flex items-center gap-1.5 pt-1">
                          {[1, 2, 3, 4, 5].map(star => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => handleRatingChange(item.key, star)}
                              className="focus:outline-none transition-transform hover:scale-110 active:scale-95"
                            >
                              <Star className={`w-7 h-7 ${ratings[item.key] >= star ? 'text-amber-400 fill-amber-400 drop-shadow-2xs' : 'text-slate-300 hover:text-amber-300'}`} />
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-black text-slate-800 uppercase tracking-wider block">
                      Parent Comments / Messages for Instructor
                    </label>
                    <textarea
                      value={feedbackText}
                      onChange={e => setFeedbackText(e.target.value)}
                      placeholder="Type your questions or comments here..."
                      disabled={isAdminView}
                      className="w-full p-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:bg-white focus:outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-600 font-medium min-h-[120px]"
                    />
                  </div>

                  <div>
                    <button
                      type="submit"
                      disabled={isAdminView || (Object.values(ratings).every(r => r === 0) && !feedbackText.trim())}
                      className="w-full sm:w-auto px-10 py-3.5 rounded-xl bg-teal-800 text-white font-extrabold text-xs tracking-widest uppercase hover:bg-teal-900 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 shadow-md"
                    >
                      <Send className="w-4 h-4" />
                      Submit Feedback
                    </button>
                  </div>
                </motion.form>
              ) : (
                <div className="p-6 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-4 text-base font-bold">
                  <Check className="w-6 h-6 text-emerald-600 shrink-0" />
                  <div>
                    <p className="font-black text-emerald-900">Feedback Submitted Successfully!</p>
                    <p className="text-xs text-emerald-700 font-medium mt-0.5">Your message and rating have been delivered to the lead instructor.</p>
                  </div>
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>

      {/* Image Lightbox Modal */}
      {activeImage && (
        <div 
          className="fixed inset-0 bg-slate-900/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
          onClick={() => setActiveImage(null)}
        >
          <div className="relative max-w-5xl max-h-[90vh] w-full flex items-center justify-center">
            <button 
              className="absolute -top-10 right-0 p-1.5 bg-white/20 text-white rounded-full hover:bg-white/40 transition-colors"
              onClick={() => setActiveImage(null)}
            >
              <X className="w-5 h-5" />
            </button>
            <img src={activeImage} alt="Enlarged media" className="max-w-full max-h-[90vh] object-contain rounded-xl border border-white/20 shadow-2xl" />
          </div>
        </div>
      )}

      {/* Special Offer Promo Image Modal */}
      <AnimatePresence>
        {showPromoModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9999] bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-2 sm:p-4"
            onClick={() => setShowPromoModal(false)}
          >
            <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-10">
              <button
                type="button"
                onClick={() => setShowPromoModal(false)}
                className="text-white bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-2 rounded-full font-bold text-xs flex items-center gap-2 transition-all cursor-pointer backdrop-blur-md shadow-lg"
              >
                <X className="w-4 h-4" />
                Close
              </button>
            </div>

            {(() => {
              const campusNameStr = (
                report.campusName ||
                report.campus_name ||
                report.campus_slug ||
                sessionStorage.getItem("activeCampusName") ||
                ""
              ).toLowerCase();

              const isSammamish = campusNameStr.includes("sammamish");
              const isBothell = campusNameStr.includes("bothell");

              const customBanner = report.banner_image_url || report.bannerImageUrl;

              let promoImg = customBanner || lynwoodImg;
              let promoLink = "https://levelUpschool.com/lynnwood/camps/";
              let campusTitle = "Lynnwood";

              if (isBothell) {
                promoImg = customBanner || bothellImg;
                promoLink = "https://levelUpschool.com/lynnwood/camps/";
                campusTitle = "Bothell";
              } else if (isSammamish) {
                promoImg = customBanner || sammaishImg;
                promoLink = "https://levelUpschool.com/sammamish/camps/";
                campusTitle = "Sammamish";
              }

              return (
                <div
                  className="relative max-w-[95vw] max-h-[92vh] flex items-center justify-center"
                  onClick={(e) => e.stopPropagation()}
                >
                  <a
                    href={promoLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block relative overflow-hidden rounded-2xl sm:rounded-3xl border border-white/20 shadow-2xl transition-transform hover:scale-[1.005]"
                  >
                    <img
                      src={promoImg}
                      alt={`${campusTitle} Special Offer`}
                      className="w-full max-w-[95vw] h-auto max-h-[90vh] object-contain rounded-2xl sm:rounded-3xl cursor-pointer"
                    />
                  </a>
                </div>
              );
            })()}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
