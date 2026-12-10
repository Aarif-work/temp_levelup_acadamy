import { Building, ChevronRight } from 'lucide-react';
import { useAuthStore } from "../../../store/useAuthStore";

export default function EngagementCards({
  displayData,
  campId,
  setSelectedStudent,
}) {
  const { user } = useAuthStore();
  const isTeacher = user?.role === 'teacher';

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-start">
      {displayData.map((item, idx) => {
        const cardKey = `${item.student_id || 'student'}-${item.camp_name || 'camp'}-${idx}`;
        const totalSent = (item.daily_emails_sent || 0) + (item.weekly_emails_sent || 0) + (item.belt_reports_sent || 0) + (item.partnership_reports_sent || 0);
        const totalOpened = (item.daily_emails_opened || 0) + (item.weekly_emails_opened || 0) + (item.belt_reports_opened || 0) + (item.partnership_reports_opened || 0);
        const overallOpenRate = totalSent > 0 ? Math.round((totalOpened / totalSent) * 100) : 0;
        const radius = 16;
        const circumference = 2 * Math.PI * radius;
        const strokeDashoffset = circumference - (overallOpenRate / 100) * circumference;

        return (
          <div
            key={cardKey}
            className="bg-white border border-slate-150 rounded-2xl shadow-3xs hover:shadow-2xs transition-all duration-300 flex flex-col justify-between overflow-hidden"
          >
            {/* Card Main Body */}
            <div className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-4">
                {/* Left: Info */}
                <div className="text-left min-w-0 space-y-1">
                  <h3 className="font-extrabold text-sm text-slate-800 leading-snug line-clamp-1">{item.student_name}</h3>
                  <div className="text-[10px] text-slate-500 font-bold space-y-0.5 mt-1.5">
                    <p>Parent: {item.parent_name}</p>
                    {!isTeacher && <p className="font-semibold text-slate-400 truncate">{item.parent_email || 'Unknown Email'}</p>}
                  </div>
                  {!campId && (
                    <div className="pt-1.5 space-y-0.5">
                      <div className="flex items-center gap-1 text-left">
                        <Building className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="text-[10px] font-bold text-slate-500 truncate">{item.camp_name || "Unknown Program"}</span>
                      </div>
                      {(item.camp_start_date || item.camp_end_date) && (
                        <div className="text-[9px] text-slate-400 font-bold pl-4.5">
                          {item.camp_start_date && new Date(item.camp_start_date + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                          {item.camp_start_date && item.camp_end_date && ' - '}
                          {item.camp_end_date && new Date(item.camp_end_date + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Right: Circular Progress for Daily Updates */}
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
                        className="stroke-emerald-500 transition-all duration-500 ease-out"
                        strokeWidth="3"
                        fill="transparent"
                        strokeDasharray={circumference}
                        strokeDashoffset={strokeDashoffset}
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="absolute text-[9px] font-black text-slate-805">{overallOpenRate}%</span>
                  </div>
                  <span className="text-[8px] font-black uppercase tracking-wider text-slate-400 mt-1">Overall</span>
                </div>
              </div>

              {/* Footer Stats Grid */}
              <div className={`grid ${item.is_belt || item.is_partnership ? 'grid-cols-2' : 'grid-cols-3'} gap-2 border-t border-slate-100 pt-3.5 mt-4 text-center`}>
                {!item.is_belt && !item.is_partnership && (
                  <>
                    <div className="space-y-0.5">
                      <div className="text-[8px] font-black uppercase tracking-wider text-slate-400">Daily Emails</div>
                      <div className="text-xs font-black text-slate-800">{item.daily_emails_opened}/{item.daily_emails_sent}</div>
                    </div>
                    <div className="space-y-0.5 border-l border-slate-100">
                      <div className="text-[8px] font-black uppercase tracking-wider text-slate-400">Weekly Emails</div>
                      <div className="text-xs font-black text-slate-800">{item.weekly_emails_opened}/{item.weekly_emails_sent}</div>
                    </div>
                  </>
                )}
                
                {item.is_belt && (
                  <div className="space-y-0.5">
                    <div className="text-[8px] font-black uppercase tracking-wider text-slate-400">Belt Reports</div>
                    <div className="text-xs font-black text-slate-800">{item.belt_reports_opened || 0}/{item.belt_reports_sent || 0}</div>
                  </div>
                )}

                {item.is_partnership && (
                  <div className="space-y-0.5">
                    <div className="text-[8px] font-black uppercase tracking-wider text-slate-400">Partnership Reports</div>
                    <div className="text-xs font-black text-slate-800">{item.partnership_reports_opened || 0}/{item.partnership_reports_sent || 0}</div>
                  </div>
                )}

                <div className="space-y-0.5 border-l border-slate-100">
                  <div className="text-[8px] font-black uppercase tracking-wider text-slate-400">Feedbacks</div>
                  <span className={`inline-flex items-center justify-center px-1.5 py-0.5 rounded-md text-xs font-black ${item.feedback_count > 0 ? "bg-emerald-50 text-emerald-700" : "text-slate-800"}`}>
                    {item.feedback_count}
                  </span>
                </div>
              </div>
            </div>

            {/* Drilldown details footer button */}
            <div className="border-t border-black/5 bg-black/[0.01]">
              <button
                type="button"
                onClick={() => setSelectedStudent(item)}
                className="w-full py-3 px-5 flex items-center justify-between text-xs font-bold text-slate-700 hover:text-blue-600 transition-colors cursor-pointer"
              >
                <span>View Detailed Logs</span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
