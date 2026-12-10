import { useEffect, useState, useRef } from "react";
import { createPortal } from "react-dom";
import { useDataStore } from "../../store/useDataStore";
import { useAuthStore } from "../../store/useAuthStore";
import {
  ChevronRight,
  X,
  Calendar,
  Award,
  Mail,
  MessageSquare,
  TrendingUp,
  RotateCw
} from "lucide-react";
import noEngagementIllustration from "../../assets/student-no-data.png";

export default function PartnershipEngagementSummary({ classId, campusId }) {
  const {
    partnershipParentEngagementSummary,
    fetchPartnershipParentEngagementSummary
  } = useDataStore();
  const isTeacher = useAuthStore.getState().user?.role === 'teacher';

  const [selectedStudent, setSelectedStudent] = useState(null);
  const [isLocalLoading, setIsLocalLoading] = useState(true);
  const fetchIdRef = useRef(0);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const currentFetchId = ++fetchIdRef.current;
    setIsLocalLoading(true);

    fetchPartnershipParentEngagementSummary(classId, campusId).finally(() => {
      if (currentFetchId === fetchIdRef.current) {
        setIsLocalLoading(false);
      }
    });
  }, [classId, campusId, fetchPartnershipParentEngagementSummary]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const formatDateTime = (dtStr) => {
    if (!dtStr) return "";
    try {
      const d = new Date(dtStr);
      return d.toLocaleDateString(undefined, { month: "short", day: "numeric" }) + " " + d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    } catch {
      return dtStr;
    }
  };

  const displayData = Array.isArray(partnershipParentEngagementSummary) ? partnershipParentEngagementSummary : [];

  return (
    <div className="space-y-6 w-full font-sans animate-in fade-in duration-200">

      {/* Main Grid View */}
      {isLocalLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div
              key={i}
              className="bg-white border border-slate-150 rounded-2xl shadow-3xs flex flex-col justify-between overflow-hidden animate-pulse"
            >
              {/* Card Body Skeleton */}
              <div className="p-5 space-y-4 text-left">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-2.5 min-w-0 flex-1">
                    <div className="h-4 bg-slate-200 rounded-md w-2/3" />
                    <div className="space-y-1.5 pt-1">
                      <div className="h-3 bg-slate-150 rounded-md w-1/2" />
                      <div className="h-3 bg-slate-150 rounded-md w-4/5" />
                    </div>
                  </div>
                  <div className="flex flex-col items-center shrink-0">
                    <div className="w-11 h-11 rounded-full bg-slate-150" />
                    <div className="h-2 bg-slate-100 rounded-md w-6 mt-2" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3.5 mt-4 text-center">
                  <div className="space-y-1.5">
                    <div className="h-2 bg-slate-100 rounded-md w-10 mx-auto" />
                    <div className="h-3.5 bg-slate-250/80 rounded-md w-8 mx-auto" />
                  </div>
                  <div className="space-y-1.5 border-l border-slate-100">
                    <div className="h-2 bg-slate-100 rounded-md w-10 mx-auto" />
                    <div className="h-3.5 bg-slate-250/80 rounded-md w-8 mx-auto" />
                  </div>
                </div>
              </div>

              <div className="border-t border-black/5 bg-black/[0.01] h-11 flex items-center justify-between px-5">
                <div className="h-3 bg-slate-200 rounded-md w-24" />
                <div className="w-4 h-4 rounded bg-slate-150" />
              </div>
            </div>
          ))}
        </div>
      ) : displayData.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-100/90 shadow-[0_4px_30px_-4px_rgba(0,0,0,0.03)] p-8 sm:p-12 md:p-16 flex flex-col items-center justify-center text-center relative overflow-hidden">
          {/* Illustration */}
          <div className="relative mb-6 flex justify-center items-center">
            <img
              src={noEngagementIllustration}
              alt="No engagement data found"
              className="w-72 sm:w-80 md:w-96 max-w-full h-auto object-contain select-none pointer-events-none"
              draggable="false"
            />
          </div>

          {/* Heading */}
          <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-2">
            No engagement data found
          </h3>

          {/* Subtitle */}
          <p className="text-slate-500 text-sm sm:text-base max-w-lg mx-auto mb-8 leading-relaxed font-normal">
            We couldn't find any parent engagement, email delivery, or report metrics for this selection.
          </p>

          {/* Action Button */}
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 mb-14">
            <button
              type="button"
              onClick={() => {
                setIsLocalLoading(true);
                fetchPartnershipParentEngagementSummary(classId, campusId).finally(() => setIsLocalLoading(false));
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1865F2] hover:bg-blue-600 text-white font-semibold text-sm shadow-md shadow-blue-500/20 active:scale-[0.98] transition-all cursor-pointer"
            >
              <RotateCw className="w-4 h-4" />
              <span>Refresh Engagement</span>
            </button>
          </div>

          {/* Bottom Quick-Guide / Feature Highlights */}
          <div className="w-full max-w-4xl pt-8 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-6 text-left">
            {/* Report Delivery */}
            <div className="flex items-center gap-3.5 p-3 rounded-2xl hover:bg-slate-50/70 transition-all cursor-default group">
              <div className="w-12 h-12 rounded-2xl bg-blue-50/90 text-[#1865F2] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Mail className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 group-hover:text-[#1865F2] transition-colors">School Reports</div>
                <div className="text-xs text-slate-500 truncate">Partnership reports and parent delivery rates</div>
              </div>
            </div>

            {/* Parent Feedback */}
            <div className="flex items-center gap-3.5 p-3 rounded-2xl hover:bg-slate-50/70 transition-all cursor-default group">
              <div className="w-12 h-12 rounded-2xl bg-purple-50/90 text-purple-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 group-hover:text-purple-600 transition-colors">Feedback & Notes</div>
                <div className="text-xs text-slate-500 truncate">Parent responses and engagement scores</div>
              </div>
            </div>

            {/* Analytics */}
            <div className="flex items-center gap-3.5 p-3 rounded-2xl hover:bg-slate-50/70 transition-all cursor-default group">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50/90 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">Participation</div>
                <div className="text-xs text-slate-500 truncate">School & parent interaction metrics</div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-start">
          {displayData.map((item, idx) => {
            const cardKey = `${item.student_id || 'student'}-${item.class_name || 'class'}-${idx}`;
            const weeklyOpenRate = item.weekly_emails_sent > 0 ? Math.round((item.weekly_emails_opened / item.weekly_emails_sent) * 100) : 0;
            const radius = 16;
            const circumference = 2 * Math.PI * radius;
            const strokeDashoffset = circumference - (weeklyOpenRate / 100) * circumference;

            return (
              <div
                key={cardKey}
                className="bg-white border border-slate-150 rounded-2xl shadow-3xs hover:shadow-2xs transition-all duration-300 flex flex-col justify-between overflow-hidden"
              >
                <div className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="text-left min-w-0 space-y-1">
                      <h3 className="font-extrabold text-sm text-slate-800 leading-snug line-clamp-1">{item.student_name}</h3>
                      <div className="text-[10px] text-slate-500 font-bold space-y-0.5 mt-1.5">
                        <p>Parent: {item.parent_name}</p>
                        {!isTeacher && <p className="font-semibold text-slate-400 truncate">{item.parent_email || 'Unknown Email'}</p>}
                      </div>
                      {!classId && (
                        <div className="flex items-center gap-1 text-left pt-1.5">
                          <Award className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                          <span className="text-[10px] font-bold text-slate-500 truncate">{item.class_name || "Unknown Class"}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col items-center shrink-0">
                      <div className="relative w-11 h-11 flex items-center justify-center">
                        <svg className="w-full h-full transform -rotate-90">
                          <circle
                            cx="22"
                            cy="22"
                            r={radius}
                            className="stroke-slate-100"
                            strokeWidth="3"
                            fill="transparent"
                          />
                          <circle
                            cx="22"
                            cy="22"
                            r={radius}
                            className="stroke-indigo-500 transition-all duration-500 ease-out"
                            strokeWidth="3"
                            fill="transparent"
                            strokeDasharray={circumference}
                            strokeDashoffset={strokeDashoffset}
                            strokeLinecap="round"
                          />
                        </svg>
                        <span className="absolute text-[9px] font-black text-slate-805">{weeklyOpenRate}%</span>
                      </div>
                      <span className="text-[8px] font-black uppercase tracking-wider text-slate-400 mt-1">Weekly</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3.5 mt-4 text-center">
                    <div className="space-y-0.5">
                      <div className="text-[8px] font-black uppercase tracking-wider text-slate-400">Weekly Emails</div>
                      <div className="text-xs font-black text-slate-800">{item.weekly_emails_opened}/{item.weekly_emails_sent}</div>
                    </div>
                    <div className="space-y-0.5 border-l border-slate-100">
                      <div className="text-[8px] font-black uppercase tracking-wider text-slate-400">Feedbacks</div>
                      <span className={`inline-flex items-center justify-center px-1.5 py-0.5 rounded-md text-xs font-black ${item.feedback_count > 0 ? "bg-indigo-50 text-indigo-700" : "text-slate-800"}`}>
                        {item.feedback_count}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="border-t border-black/5 bg-black/[0.01]">
                  <button
                    type="button"
                    onClick={() => setSelectedStudent(item)}
                    className="w-full py-3 px-5 flex items-center justify-between text-xs font-bold text-slate-700 hover:text-indigo-600 transition-colors cursor-pointer"
                  >
                    <span>View Detailed Logs</span>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedStudent && createPortal(
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-[9999] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[85vh]">
            <div className="p-6 border-b border-slate-100 flex items-start justify-between gap-4 text-left">
              <div>
                <h3 className="text-lg font-black text-slate-800">{selectedStudent.student_name}</h3>
                <div className="text-xs text-slate-500 font-bold space-y-0.5 mt-1">
                  <p>Parent: {selectedStudent.parent_name}</p>
                  {!isTeacher && <p className="font-semibold text-slate-400">{selectedStudent.parent_email}</p>}
                  {selectedStudent.class_name && (
                    <div className="flex items-center gap-1 pt-1">
                      <Award className="w-3.5 h-3.5 text-indigo-500" />
                      <span className="text-[11px] font-bold text-slate-500">{selectedStudent.class_name}</span>
                    </div>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="p-1 rounded-full hover:bg-slate-100 transition-colors text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6 text-left">
              <div className="space-y-3">
                <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-550 flex items-center gap-1.5 border-b border-slate-50 pb-1.5">
                  <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                  Weekly Reports Log
                </h4>
                {(!selectedStudent.weekly_reports_detail || selectedStudent.weekly_reports_detail.length === 0) ? (
                  <p className="text-[11px] text-slate-400 italic">No weekly reports sent yet.</p>
                ) : (
                  <div className="space-y-2">
                    {selectedStudent.weekly_reports_detail.map((wrep, wrIdx) => (
                      <div key={wrIdx} className="bg-slate-50 border border-slate-100 rounded-xl p-3 flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-700">Weekly Report</span>
                        <span className={`font-black ${wrep.is_opened ? "text-emerald-600" : "text-slate-400"}`}>
                          {wrep.is_opened ? `Opened ${formatDateTime(wrep.opened_at)}` : "Unopened"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="px-4 py-2 bg-slate-800 text-white rounded-xl text-xs font-bold hover:bg-slate-700 transition-colors cursor-pointer"
              >
                Close Logs
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
