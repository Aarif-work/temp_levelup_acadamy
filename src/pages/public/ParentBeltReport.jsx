import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, CalendarClock, MessageSquare, Send, Check, Star, Palette, User, Lock, Loader2, X, FileText } from 'lucide-react';
import api, { API_BASE_URL } from '../../utils/api';
import { useAuthStore } from '../../store/useAuthStore';

export default function ParentBeltReport() {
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

  const handleRatingChange = (category, value) => {
    setRatings(prev => ({ ...prev, [category]: value }));
  };

  const checkExistingFeedback = async (token, wId) => {
    try {
      const res = await api.get(`/parent-portal/belt-weekly-reports/${wId}/feedback`, {
        headers: { Authorization: `Bearer ${token}` }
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

      const targetClassId = classId || urlParams.get('classId');
      const targetReportId = weeklyReportId || reportId;

      if (urlToken) {
        setIsLoading(true);
        try {
          let reportObj = null;
          if (targetClassId && targetClassId !== targetReportId) {
            const endpoint = `/parent-portal/belt-classes/${targetClassId}/weekly-reports/${targetReportId}`;
            try {
              const res = await api.get(endpoint, {
                headers: { Authorization: `Bearer ${urlToken}` }
              });
              reportObj = res.data;
            } catch {
              const res = await api.get(`/belt-weekly-reports/${targetReportId}`, {
                headers: { Authorization: `Bearer ${urlToken}` }
              });
              reportObj = res.data;
            }
          } else {
            try {
              const res = await api.get(`/belt-weekly-reports/${targetReportId}`, {
                headers: { Authorization: `Bearer ${urlToken}` }
              });
              reportObj = res.data;
            } catch {
              const res = await api.get('/belt-weekly-reports', {
                headers: { Authorization: `Bearer ${urlToken}` }
              });
              if (Array.isArray(res.data)) {
                reportObj = res.data.find(r => 
                  r.weekly_report_id === targetReportId || 
                  r.report_id === targetReportId || 
                  r.id === targetReportId
                ) || res.data[0];
              }
            }
          }

          if (reportObj) {
            setReportData(reportObj);
            setIsAdminView(true);
            setIsAuthenticated(true);
            return;
          } else {
            if (isExplicitPreview || adminTokenParam || teacherTokenParam) {
              setError("Report not found.");
              setIsLoading(false);
              return;
            }
          }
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

      const token = sessionStorage.getItem('belt_report_token');
      if (token) {
        setIsLoading(true);
        try {
          const endpoint = (targetClassId && targetClassId !== targetReportId)
            ? `/parent-portal/belt-classes/${targetClassId}/weekly-reports/${targetReportId}`
            : `/parent-portal/belt-classes/${targetReportId}/weekly-reports/${targetReportId}`;
          const res = await api.get(endpoint, {
            headers: { Authorization: `Bearer ${token}` }
          });
          setReportData(res.data);
          setIsAuthenticated(true);
          await checkExistingFeedback(token, targetReportId);
        } catch {
          sessionStorage.removeItem('belt_report_token');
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
        <div className="flex flex-col gap-3 mt-2">
          {sortedSprints.map(([sprint, sprintLessons], idx) => {
            const sortedLessons = [...sprintLessons].sort((a, b) => {
              const numA = parseInt(a.match(/^\d+/)?.[0] || '0', 10);
              const numB = parseInt(b.match(/^\d+/)?.[0] || '0', 10);
              return numA - numB;
            });
            
            return (
              <div key={idx} className="flex flex-col">
                <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-[#1865F2]" />
                <span className="text-slate-700 font-bold text-sm">{sprint}</span>
              </div>
              {sortedLessons.length > 0 && (
                <div className="flex flex-col ml-[3px] mt-1.5 border-l-2 border-slate-100 pl-4 gap-1">
                  {sortedLessons.map((l, i) => (
                    <span key={i} className="text-slate-500 text-sm font-medium leading-relaxed">
                      {l.toLowerCase().startsWith('lesson') ? l : `Lesson ${l}`}
                    </span>
                  ))}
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



  const getPrimarySprintCompletion = (report) => {
    // Rely exclusively on dynamic frontend calculation to ensure consistency with admin panel

    try {
      let lessons = [];
      const selectedLessons = report.selectedLessons || report.selected_lessons;
      if (typeof selectedLessons === 'string') {
        try { lessons = JSON.parse(selectedLessons); } catch { /* ignore */ }
      } else if (Array.isArray(selectedLessons)) {
        lessons = selectedLessons;
      }
      
      if (lessons.length > 0) {
        let maxSprintNum = 1;
        let maxLessonNum = 1;

        lessons.forEach(l => {
          const sName = l.sprint || '';
          const lName = l.lessonText || '';
          
          const sMatch = sName.match(/sprint\s*(\d+)/i);
          const lMatch = lName.match(/(?:lesson\s*)?(\d+)/i);
          
          const sNum = sMatch ? parseInt(sMatch[1], 10) : 1;
          const lNum = lMatch ? parseInt(lMatch[1], 10) : 1;
          
          if (sNum > maxSprintNum || (sNum === maxSprintNum && lNum > maxLessonNum)) {
            maxSprintNum = sNum;
            maxLessonNum = lNum;
          }
        });

        // 9 sprints, 8 lessons each = 72 lessons total
        const totalLessonsCompleted = ((maxSprintNum - 1) * 8) + maxLessonNum;
        return Math.min(Math.round((totalLessonsCompleted / 72) * 100), 100);
      }
    } catch { /* ignore */ }
    
    return 65;
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      // 1. Try direct access endpoint (authenticates Parents, Teachers, and Admins)
      try {
        const directRes = await api.post('/parent-portal/belt-weekly-reports/direct-access', {
          username: loginCreds.username,
          password: loginCreds.password,
          class_id: classId || reportId,
          weekly_report_id: weeklyReportId || reportId,
        });
        if (directRes.data && directRes.data.access_token) {
          const token = directRes.data.access_token;
          sessionStorage.setItem('belt_report_token', token);
          if (directRes.data.report) {
            setReportData(directRes.data.report);
          }
          setIsAuthenticated(true);
          await checkExistingFeedback(token, weeklyReportId || reportId);
          return;
        }
      } catch (directErr) {
        if (directErr.response?.data?.detail) {
          setError(typeof directErr.response.data.detail === 'string' ? directErr.response.data.detail : JSON.stringify(directErr.response.data.detail));
          return;
        }
      }

      // 2. Fallback to /auth/parent/login-json
      const loginRes = await api.post('/auth/parent/login-json', {
        username: loginCreds.username,
        password: loginCreds.password,
      });

      if (loginRes.data && loginRes.data.access_token) {
        const token = loginRes.data.access_token;
        sessionStorage.setItem('belt_report_token', token);

        const repRes = await api.get(`/parent-portal/belt-classes/${classId || reportId}/weekly-reports/${weeklyReportId || reportId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        setReportData(repRes.data);
        setIsAuthenticated(true);
        try {
          const feedbackRes = await api.get(`/parent-portal/belt-weekly-reports/${weeklyReportId || reportId}/feedback`, {
            headers: { Authorization: `Bearer ${token}` }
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
      const token = sessionStorage.getItem('belt_report_token');
      await api.post(`/parent-portal/belt-weekly-reports/${weeklyReportId || reportId}/feedback`, {
        learning_curriculum: ratings.curriculum || 0,
        classroom_activities: ratings.activities || 0,
        teacher_engagement: ratings.teacher || 0,
        communication_updates: ratings.updates || 0,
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
    <div className="min-h-screen bg-[#F8FAFC] py-10 px-4 sm:px-6 lg:px-8 font-sans text-slate-800">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-5xl mx-auto space-y-6"
      >
        {/* Header Section */}
        <div className="bg-white rounded-[2rem] p-8 md:p-10 shadow-sm border border-slate-100 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-3 bg-gradient-to-r from-[#1865F2] to-blue-600" />
          <div className="absolute -top-24 -right-24 w-48 h-48 bg-blue-50 rounded-full blur-3xl" />
          
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 relative z-10">
            <div className="flex-1">
              <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-2">Weekly Progress Report</h1>
              <div className="text-slate-500 font-bold text-sm flex flex-col gap-1">
                <p className="flex items-center gap-2">
                  <CalendarClock className="w-4 h-4 text-slate-400" />
                  Week of {report.weekDate || report.report_date || report.attendance_date || 'Current Week'}
                </p>
                <div className="mt-1">
                  {renderLessonsList(report)}
                </div>
              </div>
              
              {/* Belt Progress Bar */}
              <div className="mt-6 max-w-lg">
                <div className="flex items-center justify-between mb-3">
                   <span className="text-sm font-black text-slate-800 uppercase tracking-widest">{report.beltName || report.belt_name || report.subject?.replace('Weekly Report: ', '') || 'Belt'} Completion</span>
                   <span className="text-xl font-black text-[#1865F2]">{getPrimarySprintCompletion(report)}%</span>
                </div>
                <div className="h-5 w-full bg-slate-100 rounded-full overflow-hidden">
                   <motion.div
                     initial={{ width: 0 }}
                     animate={{ width: `${getPrimarySprintCompletion(report)}%` }}
                     transition={{ duration: 1.5, ease: "easeOut", delay: 0.2 }}
                     className="h-full rounded-full relative overflow-hidden"
                     style={{ background: 'linear-gradient(90deg, #1865F2 0%, #3b82f6 100%)' }}
                   >
                     <div className="absolute inset-0 opacity-30"
                       style={{ backgroundImage: 'linear-gradient(45deg, rgba(255,255,255,.25) 25%, transparent 25%, transparent 50%, rgba(255,255,255,.25) 50%, rgba(255,255,255,.25) 75%, transparent 75%, transparent)', backgroundSize: '24px 24px' }}
                     />
                   </motion.div>
                </div>
                <div className="flex justify-between mt-2">
                   <span className="text-[10px] font-bold text-slate-400">Started</span>
                   <span className="text-[10px] font-bold text-[#1865F2]">{report.sprintsCompletedText || report.sprints_completed_text || "In Progress"}</span>
                   <span className="text-[10px] font-bold text-slate-400">Complete</span>
                </div>
              </div>
            </div>
              <div className="flex items-center gap-3 shrink-0 flex-wrap">
                <div className="bg-slate-50 px-5 py-4 rounded-2xl border border-slate-100 md:text-right flex items-center gap-4">
                  <div className="text-right">
                  <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-0.5">Instructor</p>
                  <p className="text-slate-800 font-black text-sm">
                    {report.teacherName || report.teacher_name || report.instructorName || report.instructor_name || report.instructor || report.teacher || (report.created_by && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(report.created_by) ? report.created_by : 'Instructor')}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-full bg-[#1865F2]/10 flex items-center justify-center text-[#1865F2] font-black text-lg border-2 border-white shadow-sm">
                  {(report.teacherName || report.teacher_name || report.instructorName || report.instructor_name || report.instructor || report.teacher || (report.created_by && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(report.created_by) ? report.created_by : 'Instructor')).charAt(0)}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Summary and Highlights Combined Box */}
        <div className="bg-white rounded-[2rem] p-8 md:p-10 shadow-sm border border-slate-100 mt-6">
          <h2 className="text-xl font-black text-slate-900 tracking-tight mb-5 flex items-center gap-3">
            Lesson Summary
          </h2>
          <div 
            className="text-slate-600 font-medium leading-relaxed text-[15px] break-words"
            dangerouslySetInnerHTML={{ __html: report.lessonSummary || report.body_content || report.summary || 'No summary provided.' }}
          />

          {ensureArray(report.highlights).length > 0 && (
            <div className="mt-10 pt-10 border-t border-slate-100">
              <h2 className="text-xl font-black text-slate-900 tracking-tight mb-6 flex items-center gap-3">
                Highlights
              </h2>
              <div className="relative space-y-8 mt-4">
                {/* Vertical line connecting the timeline items */}
                <div className="absolute left-[11px] top-3 bottom-3 w-0.5 bg-slate-200/80 rounded-full" />
                
                {ensureArray(report.highlights).map((highlight, idx) => {
                  const isBeltHighlight = highlight.title !== undefined;
                  return (
                    <div key={idx} className="relative flex items-start group pl-10">
                      {/* Timeline Node */}
                      <div className="absolute left-0 top-1">
                        <div className="w-6 h-6 rounded-full bg-white border-2 border-[#1865F2] flex items-center justify-center shadow-sm z-10 relative">
                          <div className="w-2.5 h-2.5 rounded-full bg-[#1865F2]" />
                        </div>
                      </div>

                      <div className="flex-1 bg-white">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-2">
                          <h3 className="font-extrabold text-slate-800 text-base">
                            {isBeltHighlight ? highlight.title : highlight.subject}
                          </h3>
                        </div>
                        <p className="text-slate-500 font-medium text-sm leading-relaxed whitespace-pre-wrap break-words">
                          {isBeltHighlight ? highlight.description : `${highlight.learned}\n\n${highlight.insight}`}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Activity Section */}
        {(report.projectCompleted || report.project_completed) && (
          <div className="bg-white rounded-[2rem] p-8 md:p-10 shadow-sm border border-slate-100 flex flex-col lg:flex-row gap-8 items-center mt-6">
            
            {/* Left Column: Title and Notes */}
            <div className={`flex flex-col gap-6 w-full ${ensureArray(report.mediaFiles || report.media_files).length > 0 ? 'lg:w-7/12' : ''}`}>
              <div>
                <h2 className="text-sm font-black text-[#1865F2] uppercase tracking-widest mb-2">Activity Completed</h2>
                <h3 className="text-2xl font-extrabold text-slate-900 tracking-tight leading-tight">
                  {report.projectCompleted || report.project_completed}
                </h3>
              </div>
              
              <div>
                <h4 className="text-lg font-bold text-slate-800 tracking-tight mb-3">
                  Instructor Notes
                </h4>
                <div className="bg-amber-50/40 border border-amber-100/50 rounded-2xl p-5 shadow-sm">
                  <p className="text-amber-900 font-medium leading-relaxed text-[14px]">
                    {report.instructorNotes || report.instructor_notes || 'No instructor notes.'}
                  </p>
                </div>
              </div>
            </div>

            {/* Right Column: File Cards */}
            {ensureArray(report.mediaFiles || report.media_files).length > 0 && (
              <div className="lg:w-5/12 w-full flex flex-row flex-wrap gap-3 py-2">
                  <h4 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-1 lg:hidden w-full">
                    Attached Files
                  </h4>
                  {ensureArray(report.mediaFiles || report.media_files).map((media, idx) => {
                    const fullUrl = media.url?.startsWith('http') || media.url?.startsWith('blob:') || media.url?.startsWith('data:') ? media.url : `${API_BASE_URL}/${media.url?.startsWith('/') ? media.url.substring(1) : media.url}`;
                    const isImageOrVideo = media.type?.startsWith('image/') || media.type?.startsWith('video/') || media.url?.match(/\.(mp4|webm|mov)$/i) || media.url?.match(/\.(png|jpg|jpeg|gif|webp)$/i) || (!media.type && media.url?.match(/\.(png|jpg|jpeg|gif|webp)$/i));

                    if (isImageOrVideo) {
                      return (
                        <div
                          key={idx}
                          onClick={() => setActiveImage(fullUrl)}
                          className="w-[calc(50%-0.375rem)] bg-white p-2 pb-3 rounded-2xl cursor-pointer border border-slate-200 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all group flex flex-col gap-2"
                        >
                          <div className="w-full aspect-square rounded-xl overflow-hidden relative bg-slate-50">
                            {media.type?.startsWith('video/') || media.url?.match(/\.(mp4|webm|mov)$/i) ? (
                              <div className="w-full h-full relative">
                                <video src={fullUrl} className="w-full h-full object-cover" />
                                <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/10 transition-colors">
                                  <div className="w-10 h-10 rounded-full bg-white/90 shadow-sm flex items-center justify-center">
                                    <div className="w-0 h-0 border-t-[6px] border-t-transparent border-l-[10px] border-l-[#1865F2] border-b-[6px] border-b-transparent ml-1" />
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <img src={fullUrl} alt={media.name || `Activity Media ${idx + 1}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                            )}
                          </div>
                          <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest text-center truncate px-1" title={media.name}>
                            {media.name || `Media ${idx + 1}`}
                          </p>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={idx}
                        onClick={() => window.open(fullUrl, '_blank')}
                        className="w-full p-3 bg-white border border-slate-200/90 rounded-2xl flex items-center justify-between gap-3 shadow-sm group hover:border-[#1865F2]/40 transition-all cursor-pointer relative overflow-hidden"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className="w-12 h-12 rounded-xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center shrink-0 font-black text-xs shadow-sm">
                            FILE
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-slate-800 truncate" title={media.name || `File ${idx + 1}`}>
                              {media.name || `Activity Media ${idx + 1}`}
                            </p>
                            <span className="text-[10px] font-semibold text-slate-400 block mt-0.5">
                              {media.size || "Click to view"}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <div className="p-2 bg-blue-50 text-blue-600 group-hover:bg-blue-100 rounded-xl transition-colors text-xs font-bold flex items-center gap-1.5">
                            <FileText className="w-4 h-4" />
                            <span className="hidden sm:inline">View</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
            
          </div>
        )}

        {/* Homework & Communication Section */}
        {(report.homeworkTitle || report.parentCommAnnouncement || report.parentCommUpcoming || report.nextWeekPreview || report.next_week_preview || report.whats_coming_next || report.whatsComingNext) && (
          <div className="flex flex-col gap-6 mt-6">
            {(report.homeworkTitle || report.homeworkInstructions) && (
              <div className="bg-white rounded-[2rem] p-8 md:p-10 shadow-sm border border-slate-100 flex flex-col">
                <h2 className="text-xl font-black text-slate-900 tracking-tight mb-6 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center">
                    <BookOpen className="w-4 h-4 text-slate-600" />
                  </div>
                  Homework
                </h2>
                <div className="flex-1 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                  <div className="flex flex-col gap-5">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0">
                        <BookOpen className="w-4 h-4 text-slate-500" />
                      </div>
                      <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Assignment</p>
                        <h3 className="text-base font-black text-slate-800 leading-tight">{report.homeworkTitle || "Homework Assignment"}</h3>
                      </div>
                    </div>
                    {report.homeworkDueDate && (
                      <div>
                        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-600">
                          <CalendarClock className="w-3.5 h-3.5" /> Due: {report.homeworkDueDate}
                        </div>
                      </div>
                    )}
                    <div className="pt-4 border-t border-slate-100">
                      <p className="text-slate-600 font-medium leading-relaxed text-[15px] whitespace-pre-wrap break-words">
                        {report.homeworkInstructions}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {(report.parentCommAnnouncement || report.parentCommUpcoming || report.nextWeekPreview || report.next_week_preview || report.whats_coming_next || report.whatsComingNext) && (
              <div className="bg-white rounded-[2rem] p-8 md:p-10 shadow-sm border border-slate-100 flex flex-col">
                <h2 className="text-xl font-black text-slate-900 tracking-tight mb-6 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center">
                    <MessageSquare className="w-4 h-4 text-slate-600" />
                  </div>
                  Parents Communication
                </h2>
                <div className="flex-1 space-y-4">
                  {(report.parentCommAnnouncement || report.parentCommUpcoming) && (
                    <div className="flex flex-col md:flex-row gap-4">
                      {report.parentCommAnnouncement && (
                        <div className="flex-1 bg-slate-50 border border-slate-200 rounded-2xl p-6 shadow-sm">
                          <div className="flex flex-col gap-4">
                             <div className="flex items-center gap-3">
                               <div className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center shrink-0">
                                 <MessageSquare className="w-3.5 h-3.5 text-slate-500" />
                               </div>
                               <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Draft bulletins</p>
                             </div>
                             <p className="text-slate-600 font-medium leading-relaxed text-[15px] whitespace-pre-wrap break-words">
                               {report.parentCommAnnouncement}
                             </p>
                          </div>
                        </div>
                      )}
                      {report.parentCommUpcoming && (
                        <div className="flex-1 bg-slate-50 border border-slate-200 rounded-2xl p-6 shadow-sm">
                          <div className="flex flex-col gap-4">
                             <div className="flex items-center gap-3">
                               <div className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center shrink-0">
                                 <BookOpen className="w-3.5 h-3.5 text-slate-500" />
                               </div>
                               <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Upcoming Materials</p>
                             </div>
                             <p className="text-slate-600 font-medium leading-relaxed text-[15px] whitespace-pre-wrap break-words">
                               {report.parentCommUpcoming}
                             </p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                  {(report.nextWeekPreview || report.next_week_preview || report.whats_coming_next || report.whatsComingNext) && (
                    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 shadow-sm">
                      <div className="flex flex-col gap-4">
                         <div className="flex items-center gap-3">
                           <div className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center shrink-0">
                             <Star className="w-3.5 h-3.5 text-slate-500" />
                           </div>
                           <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Next Week Preview</p>
                         </div>
                         <p className="text-slate-600 font-medium leading-relaxed text-[15px] whitespace-pre-wrap break-words">
                           {report.nextWeekPreview || report.next_week_preview || report.whats_coming_next || report.whatsComingNext}
                         </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Parent Feedback Section */}
        <div className="bg-white rounded-[2rem] p-8 md:p-10 shadow-sm border border-slate-100 mt-6 relative overflow-hidden">
          {isAdminView && (
            <div className="absolute top-0 left-0 w-full bg-slate-100/80 backdrop-blur-sm text-slate-500 font-bold text-xs py-2 text-center border-b border-slate-200 z-10">
              Logged in as Admin/Teacher (Feedback disabled)
            </div>
          )}
          <div className={isAdminView ? "opacity-75 pointer-events-none mt-4" : ""}>
           <h2 className="text-xl font-black text-slate-900 tracking-tight mb-6 flex items-center gap-3">
             <div className="w-8 h-8 rounded-xl bg-purple-50 flex items-center justify-center">
               <MessageSquare className="w-4 h-4 text-purple-600" />
             </div>
             Leave Feedback
           </h2>
           <AnimatePresence mode="wait">
             {!feedbackSent ? (
               <motion.form 
                 key="form"
                 initial={{ opacity: 0 }}
                 animate={{ opacity: 1 }}
                 exit={{ opacity: 0, height: 0 }}
                 onSubmit={handleFeedbackSubmit} 
                 className="space-y-6"
               >
                 <p className="text-slate-500 font-medium text-sm">Your quick ratings help us continuously enhance the classroom experience. Let us know how we did today!</p>
                 
                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                   {[
                     { key: 'curriculum', label: 'Learning & Curriculum', icon: <BookOpen className="w-5 h-5 text-[#1865F2]" />, bg: 'bg-blue-50/50' },
                     { key: 'activities', label: 'Classroom Activities', icon: <Palette className="w-5 h-5 text-indigo-500" />, bg: 'bg-indigo-50/30' },
                     { key: 'teacher', label: 'Teacher Engagement', icon: <User className="w-5 h-5 text-emerald-500" />, bg: 'bg-emerald-50/30' },
                     { key: 'updates', label: 'Communication & Updates', icon: <MessageSquare className="w-5 h-5 text-blue-500" />, bg: 'bg-blue-50/30' }
                   ].map((topic) => (
                     <motion.div 
                       key={topic.key}
                       whileHover={{ y: -2 }}
                       className={`${topic.bg} border border-slate-100/80 p-5 rounded-2xl flex flex-col justify-between gap-3 shadow-sm hover:shadow-md transition-all duration-300`}
                     >
                       <div className="flex items-center gap-3">
                         <div className="p-2 bg-white rounded-xl shadow-sm">
                           {topic.icon}
                         </div>
                         <span className="text-sm font-black text-slate-800">
                           {topic.label}
                         </span>
                       </div>
                       
                       <div className="flex items-center gap-2 pt-1">
                         {[1, 2, 3, 4, 5].map((starValue) => {
                           const isSelected = ratings[topic.key] >= starValue;
                           return (
                             <button
                               key={starValue}
                               type="button"
                               onClick={() => handleRatingChange(topic.key, starValue)}
                               className={`focus:outline-none transition-transform hover:scale-110 active:scale-95 ${isAdminView ? 'opacity-50 cursor-not-allowed' : ''}`}
                             >
                               <Star 
                                 className={`w-6 h-6 transition-all duration-300 ${
                                   isSelected 
                                     ? 'text-amber-400 fill-amber-400 drop-shadow-sm' 
                                     : 'text-slate-300 hover:text-amber-300'
                                 }`} 
                               />
                             </button>
                           );
                         })}
                       </div>
                     </motion.div>
                   ))}
                 </div>

                 <div className="space-y-2">
                   <label className="text-xs font-black text-slate-700 uppercase tracking-widest flex items-center gap-2">
                     <MessageSquare className="w-4 h-4 text-[#1865F2]" /> Additional Comments
                   </label>
                   <textarea 
                     value={feedbackText}
                     onChange={(e) => setFeedbackText(e.target.value)}
                     placeholder="Write your feedback, requests, or questions here..."
                     disabled={isAdminView}
                     className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-[#1865F2] focus:ring-1 focus:ring-[#1865F2] transition-all outline-none font-medium text-sm min-h-[100px] resize-y disabled:opacity-50"
                   />
                 </div>
                 
                 <div className="pt-2">
                   <button 
                     type="submit"
                     disabled={isAdminView || (Object.values(ratings).every(r => r === 0) && !feedbackText.trim())}
                     className={`w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-3 font-black rounded-xl shadow-md transition-all text-sm disabled:opacity-50 disabled:pointer-events-none ${isAdminView ? 'bg-slate-300 text-slate-500' : 'bg-[#1865F2] text-white hover:bg-blue-700'}`}
                   >
                     <Send className="w-4 h-4" />
                     Submit Feedback
                   </button>
                 </div>
               </motion.form>
             ) : (
               <motion.div 
                 key="success"
                 initial={{ opacity: 0, y: 10 }}
                 animate={{ opacity: 1, y: 0 }}
                 className="bg-emerald-50 text-emerald-700 p-6 rounded-2xl border border-emerald-100 flex items-center gap-4"
               >
                 <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                    <Check className="w-6 h-6 text-emerald-600 stroke-[3px]" />
                 </div>
                 <div>
                    <h3 className="font-black text-lg">Feedback Sent!</h3>
                    <p className="text-sm font-medium opacity-90 mt-1">Thank you! The instructor has received your message and will review it shortly.</p>
                 </div>
               </motion.div>
             )}
           </AnimatePresence>
          </div>
        </div>
        

      </motion.div>
      {/* Image Lightbox Modal */}
      {activeImage && (
        <div 
          className="fixed inset-0 bg-slate-900/90 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
          onClick={() => setActiveImage(null)}
        >
          <div className="relative max-w-4xl max-h-[85vh] w-full flex items-center justify-center">
            <button 
              className="absolute -top-12 right-0 p-2 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors"
              onClick={() => setActiveImage(null)}
            >
              <X className="w-6 h-6" />
            </button>
            {activeImage?.match(/\.(mp4|webm|mov)$/i) ? (
              <video 
                src={activeImage} 
                controls
                autoPlay
                className="max-w-full max-h-[85vh] object-contain rounded-2xl shadow-2xl border border-white/10" 
              />
            ) : (
              <img 
                src={activeImage} 
                alt="Preview Full" 
                className="max-w-full max-h-[85vh] object-contain rounded-2xl shadow-2xl border border-white/10" 
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
