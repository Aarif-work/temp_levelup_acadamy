import { useEngagement } from './hooks/useEngagement';
import EngagementCards from './components/EngagementCards';
import EngagementSummaryModal from './components/EngagementSummary';
import { Mail, MessageSquare, RotateCw, TrendingUp } from 'lucide-react';
import noEngagementIllustration from '../../assets/student-no-data.png';

export default function EngagementSummary({ campId, campusId, fromDate, toDate }) {
  const {
    selectedStudent,
    setSelectedStudent,
    isLocalLoading,
    displayData,
    refetch,
  } = useEngagement({ campId, campusId, fromDate, toDate });

  const formatDateTime = (dtStr) => {
    if (!dtStr) return "";
    try {
      const d = new Date(dtStr);
      return d.toLocaleDateString(undefined, { month: "short", day: "numeric" }) + " " + d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    } catch {
      return dtStr;
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-56px)] space-y-6 w-full font-sans animate-in fade-in duration-200 overflow-hidden">
      <div className="flex-1 overflow-auto pr-2 pb-6">
      {isLocalLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div
              key={i}
              className="bg-white border border-slate-150 rounded-2xl shadow-3xs flex flex-col justify-between overflow-hidden animate-pulse"
            >
              <div className="p-5 space-y-4 text-left">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-2.5 min-w-0 flex-1">
                    <div className="h-4 bg-slate-200 rounded-md w-2/3" />
                    <div className="space-y-1.5 pt-1">
                      <div className="h-3 bg-slate-150 rounded-md w-1/2" />
                      <div className="h-3 bg-slate-150 rounded-md w-4/5" />
                    </div>
                    {!campId && (
                      <div className="h-3.5 bg-slate-100 rounded-md w-2/3 mt-2" />
                    )}
                  </div>
                  <div className="flex flex-col items-center shrink-0">
                    <div className="w-11 h-11 rounded-full bg-slate-150" />
                    <div className="h-2 bg-slate-100 rounded-md w-6 mt-2" />
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2 border-t border-slate-100 pt-3.5 mt-4 text-center">
                  <div className="space-y-1.5">
                    <div className="h-2 bg-slate-100 rounded-md w-10 mx-auto" />
                    <div className="h-3.5 bg-slate-250/80 rounded-md w-8 mx-auto" />
                  </div>
                  <div className="space-y-1.5 border-x border-slate-100">
                    <div className="h-2 bg-slate-100 rounded-md w-10 mx-auto" />
                    <div className="h-3.5 bg-slate-250/80 rounded-md w-8 mx-auto" />
                  </div>
                  <div className="space-y-1.5 border-r border-slate-100">
                    <div className="h-2 bg-slate-100 rounded-md w-10 mx-auto" />
                    <div className="h-3.5 bg-slate-250/80 rounded-md w-8 mx-auto" />
                  </div>
                  <div className="space-y-1.5">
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
              onClick={refetch}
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
                <div className="text-sm font-bold text-slate-900 group-hover:text-[#1865F2] transition-colors">Report Delivery</div>
                <div className="text-xs text-slate-500 truncate">Track report sends, opens & delivery times</div>
              </div>
            </div>

            {/* Parent Feedback */}
            <div className="flex items-center gap-3.5 p-3 rounded-2xl hover:bg-slate-50/70 transition-all cursor-default group">
              <div className="w-12 h-12 rounded-2xl bg-purple-50/90 text-purple-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 group-hover:text-purple-600 transition-colors">Parent Feedback</div>
                <div className="text-xs text-slate-500 truncate">Review ratings and comments left by parents</div>
              </div>
            </div>

            {/* Engagement Analytics */}
            <div className="flex items-center gap-3.5 p-3 rounded-2xl hover:bg-slate-50/70 transition-all cursor-default group">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50/90 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">Engagement Rates</div>
                <div className="text-xs text-slate-500 truncate">Monitor parent participation and activity</div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <EngagementCards
          displayData={displayData}
          campId={campId}
          setSelectedStudent={setSelectedStudent}
        />
      )}

      </div>

      <EngagementSummaryModal
        selectedStudent={selectedStudent}
        setSelectedStudent={setSelectedStudent}
        formatDateTime={formatDateTime}
      />
    </div>
  );
}
