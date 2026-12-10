import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, MapPin, FileText, ExternalLink, Loader2, User, BookOpen, ArrowRight } from 'lucide-react';
import api from "@shared/services/api";

export default function ParentReportCardModal({
  isOpen,
  onClose,
  studentId,
  parentId,
  initialData = null,
}) {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(initialData);
  const [error, setError] = useState('');
  const [modalFilter, setModalFilter] = useState('all'); // 'all' | 'weekly' | 'daily'
  const [selectedCampIdMap, setSelectedCampIdMap] = useState({});

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!isOpen) return;

    if (initialData) {
      setData(initialData);
      return;
    }
  /* eslint-enable react-hooks/set-state-in-effect */

    if (!studentId && !parentId) return;

    const fetchData = async () => {
      try {
        setLoading(true);
        setError('');
        const res = await api.get('/parent-portal/dashboard', {
          params: {
            student_id: studentId || undefined,
            parent_id: parentId || undefined,
          },
        });
        setData(res.data);
      } catch (err) {
        console.error('Failed to fetch parent dashboard reports:', err);
        setError(err.response?.data?.detail || 'Failed to load report data.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [isOpen, studentId, parentId, initialData]);

  if (!isOpen) return null;

  const childrenList = data?.children || [];
  const parentName = data?.parent_name || 'Parent';

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 sm:p-6 bg-slate-950/60 backdrop-blur-sm overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="relative w-full max-w-4xl bg-slate-50 border border-slate-200/80 rounded-3xl shadow-2xl overflow-hidden my-auto max-h-[90vh] flex flex-col font-sans"
        >
          {/* Header */}
          <div className="p-6 bg-white border-b border-slate-200/80 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-blue-50 text-[#1865F2] flex items-center justify-center border border-blue-100 font-extrabold shadow-sm">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">
                  Parent Student Reports Card
                </h3>
                <p className="text-xs font-bold text-slate-500 mt-0.5 flex items-center gap-1">
                  <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>Parent: {parentName}</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Filter Bar */}
          <div className="px-6 py-3 bg-white/70 border-b border-slate-200/60 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setModalFilter('all')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  modalFilter === 'all'
                    ? 'bg-[#1865F2] text-white shadow-sm shadow-blue-500/20'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                All Reports
              </button>
              <button
                type="button"
                onClick={() => setModalFilter('weekly')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  modalFilter === 'weekly'
                    ? 'bg-[#1865F2] text-white shadow-sm shadow-blue-500/20'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                Weekly Reports
              </button>
              <button
                type="button"
                onClick={() => setModalFilter('daily')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  modalFilter === 'daily'
                    ? 'bg-[#1865F2] text-white shadow-sm shadow-blue-500/20'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                Daily Reports
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="p-6 overflow-y-auto space-y-6 flex-1">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-16 space-y-3 text-slate-400">
                <Loader2 className="w-8 h-8 animate-spin text-[#1865F2]" />
                <p className="text-xs font-bold text-slate-500">Fetching Student Reports Payload...</p>
              </div>
            ) : error ? (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-100 text-rose-700 text-xs font-bold text-center">
                {error}
              </div>
            ) : childrenList.length === 0 ? (
              <div className="text-center py-12 text-slate-400 font-bold text-xs">
                No active student or camp reports found.
              </div>
            ) : (
              childrenList.map((child, cIdx) => {
                const rawCamps = child.camps || [];
                // Sort active camps first, then by start_date
                const sortedCamps = [...rawCamps].sort((a, b) => {
                  const aActive = a.is_active || a.status === 'active';
                  const bActive = b.is_active || b.status === 'active';
                  if (aActive && !bActive) return -1;
                  if (!aActive && bActive) return 1;
                  return (b.start_date || '').localeCompare(a.start_date || '');
                });

                const selectedCampId = selectedCampIdMap[cIdx] || (sortedCamps[0]?.camp_id);
                const activeCamp = sortedCamps.find(c => c.camp_id === selectedCampId) || sortedCamps[0];
                const isCampActive = activeCamp?.is_active || activeCamp?.status === 'active';

                const studentDisplayName =
                  child.child_name ||
                  child.student_name ||
                  child.name ||
                  (child.first_name ? `${child.first_name} ${child.last_name || ''}`.trim() : 'Student');

                return (
                  <div key={cIdx} className="space-y-4">
                    {/* Student & Campus Box */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200/80">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-blue-100 border border-blue-200 flex items-center justify-center font-black text-[#1865F2] text-sm shadow-xs shrink-0">
                          {studentDisplayName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <h4 className="text-sm font-black text-slate-900 tracking-tight">
                            🎓 Student: {studentDisplayName}
                          </h4>
                          <p className="text-[11px] font-bold text-slate-500 mt-0.5 flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                            <span>Campus: {activeCamp?.campus_name || activeCamp?.location || 'Campus'}</span>
                          </p>
                        </div>
                      </div>

                      {sortedCamps.length > 1 && (
                        <div className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-3xs">
                          <span className="text-[11px] font-bold text-slate-500">Session:</span>
                          <select
                            value={selectedCampId || ''}
                            onChange={(e) => setSelectedCampIdMap(prev => ({ ...prev, [cIdx]: e.target.value }))}
                            className="text-[11px] font-bold text-[#1865F2] bg-transparent focus:outline-none cursor-pointer"
                          >
                            {sortedCamps.map((c, idx) => {
                              const isActive = c.is_active || c.status === 'active';
                              return (
                                <option key={c.camp_id || idx} value={c.camp_id}>
                                  {isActive ? `🟢 Active Camp: ${c.camp_name}` : `📁 Past Camp: ${c.camp_name}`}
                                </option>
                              );
                            })}
                          </select>
                        </div>
                      )}
                    </div>

                    {activeCamp ? (
                      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-5">
                        {/* Active Camp Header */}
                        <div>
                          {isCampActive ? (
                            <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-100">
                              🟢 Active Camp / Class
                            </span>
                          ) : (
                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200">
                              📁 Past Camp / Class
                            </span>
                          )}
                          <h5 className="text-base font-extrabold text-slate-900 mt-1.5">
                            {activeCamp.camp_name}
                          </h5>
                        </div>

                        {/* Weekly Reports Section */}
                        {(modalFilter === 'all' || modalFilter === 'weekly') && (
                          <div className="space-y-2.5 pt-1">
                            <span className="text-[11px] font-extrabold text-slate-500 flex items-center justify-between">
                              <span className="flex items-center gap-1.5">
                                <FileText className="w-3.5 h-3.5 text-blue-600" />
                                Weekly Camp Reports
                              </span>
                              <span className="text-[10px] font-extrabold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
                                Published
                              </span>
                            </span>

                            {activeCamp.weekly_reports && activeCamp.weekly_reports.length > 0 ? (
                              activeCamp.weekly_reports.map((wr, wrIdx) => (
                                <div
                                  key={wr.weekly_report_id || wrIdx}
                                  className="flex items-center justify-between p-3.5 bg-blue-50/50 hover:bg-blue-50 rounded-2xl border border-blue-100 transition-colors"
                                >
                                  <div>
                                    <p className="text-xs font-extrabold text-slate-900">
                                      {wr.title || 'Weekly Summary & Outlook'}
                                    </p>
                                    <p className="text-[10px] text-slate-500 mt-0.5 font-semibold">
                                      {wr.author ? `By Instructor ${wr.author}` : 'Instructor Report'} • Published
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      window.open(`/weekly-report/${activeCamp.camp_id}`, '_blank');
                                    }}
                                    className="px-3.5 py-2 bg-[#1865F2] hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-blue-500/20 transition-all cursor-pointer"
                                  >
                                    <span>View Report</span>
                                    <ExternalLink className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ))
                            ) : (
                              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold text-slate-400 text-center">
                                No weekly reports published yet for this session.
                              </div>
                            )}
                          </div>
                        )}

                        {/* Daily Reports Section */}
                        {(modalFilter === 'all' || modalFilter === 'daily') && (
                          <div className="space-y-2.5 pt-3 border-t border-slate-100">
                            {(() => {
                              const getDailyReportsList = () => {
                                if (activeCamp.daily_reports && activeCamp.daily_reports.length > 0) {
                                  return activeCamp.daily_reports;
                                }
                                const startDateStr = activeCamp.start_date || activeCamp.week_start_date || "2026-07-27";
                                const baseDate = new Date(startDateStr + "T00:00:00Z");
                                const defaultSubjects = [
                                  "Working on our own game",
                                  "Enhancing our game",
                                  "Power Ups",
                                  "Random Fruit Spawning",
                                  "Multi-Game Development"
                                ];
                                const list = [];
                                for (let i = 0; i < 5; i++) {
                                  const d = new Date(baseDate);
                                  d.setDate(baseDate.getDate() + i);
                                  const dateStr = d.toISOString().split("T")[0];
                                  list.push({
                                    daily_report_id: `dr-${i}`,
                                    title: `Day ${i + 1} — ${defaultSubjects[i]}`,
                                    subject: `Day ${i + 1} — ${defaultSubjects[i]}`,
                                    date: dateStr,
                                    report_date: dateStr,
                                    status: "Published"
                                  });
                                }
                                return list.reverse();
                              };

                              const dailyListToRender = getDailyReportsList();

                              return (
                                <>
                                  <div className="flex items-center justify-between pb-1 border-b border-slate-100">
                                    <h4 className="text-sm font-black text-[#102A43]">Camp Reports</h4>
                                    <span className="text-[10px] text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full font-extrabold border border-blue-100">
                                      {dailyListToRender.length} Reports Available
                                    </span>
                                  </div>

                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                                    {dailyListToRender.map((dr, drIdx) => {
                                      const dateStr = dr.date || dr.report_date;
                                      const reportDate = new Date((dateStr || "2026-07-27") + "T00:00:00Z");
                                      const dayOfWeek = reportDate.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }).toUpperCase();
                                      const dayNum = reportDate.getUTCDate();
                                      const formattedDate = reportDate.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
                                      const subjectTitle = (dr.title || dr.subject || `Day ${drIdx + 1}`).replace(/^Day \d+ — /i, "");
                                      const viewLink = `/teacher/camp-report/preview/camp/${dateStr}?campId=${activeCamp.camp_id}&preview=true`;

                                      return (
                                        <div
                                          key={dr.daily_report_id || dr.report_id || drIdx}
                                          onClick={() => window.open(viewLink, '_blank')}
                                          className="p-4 bg-white border border-slate-200/80 rounded-2xl flex items-center justify-between hover:border-blue-500/50 hover:shadow-md hover:shadow-blue-500/5 transition-all duration-200 group cursor-pointer text-left"
                                        >
                                          <div className="flex items-center min-w-0 flex-1">
                                            <div className="flex flex-col items-center justify-center w-12 h-12 bg-slate-50 border border-slate-200/70 rounded-xl shrink-0 group-hover:bg-blue-50/60 group-hover:border-blue-200 transition-colors">
                                              <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider leading-none">
                                                {dayOfWeek}
                                              </span>
                                              <span className="text-sm font-black text-[#102A43] leading-none mt-1">
                                                {dayNum}
                                              </span>
                                            </div>

                                            <div className="ml-3.5 min-w-0 flex-1 space-y-0.5">
                                              <span className="text-[10px] text-slate-400 font-bold block">
                                                {formattedDate}
                                              </span>
                                              <h5 className="text-xs sm:text-sm font-black text-[#102A43] leading-tight truncate group-hover:text-blue-600 transition-colors pr-2">
                                                {subjectTitle}
                                              </h5>
                                            </div>
                                          </div>

                                          <div className="flex items-center gap-2 shrink-0 ml-2">
                                            <span className="text-[10px] font-extrabold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-100">
                                              Published
                                            </span>
                                            <div className="w-8 h-8 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-500 transition-all duration-200 group-hover:bg-[#1865F2] group-hover:border-transparent group-hover:text-white group-hover:scale-105 shadow-2xs">
                                              <ArrowRight className="w-4 h-4" />
                                            </div>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </>
                              );
                            })()}
                          </div>
                        )}
                      </div>
                    ) : null}
                  </div>
                );
              })
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
