import { createPortal } from "react-dom";
import {
  X,
  Calendar,
  Building,
  MailOpen,
  MousePointerClick,
  KeyRound,
} from "lucide-react";
import { useAuthStore } from "../../../store/useAuthStore";

function FunnelTimelineRow({ log, formatDateTime, label }) {
  const isEmailOpened = Boolean(log.email_opened_at || (log.email_open_count && log.email_open_count > 0));
  const isButtonClicked = Boolean(log.button_clicked_at || (log.button_click_count && log.button_click_count > 0));
  const isSiteLoggedIn = Boolean(log.is_opened || log.isOpened);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 bg-slate-50 border border-slate-150 rounded-2xl gap-2.5 text-xs font-bold">
      <div className="flex items-center gap-2">
        <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
        <span className="text-slate-700">{label}</span>
      </div>

      <div className="flex items-center gap-1.5 flex-wrap">
        {/* Email Stage */}
        <span
          title={
            isEmailOpened
              ? `Email opened ${log.email_open_count || 1}x at ${formatDateTime(log.email_opened_at)}`
              : "Email not opened in inbox yet"
          }
          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border ${
            isEmailOpened
              ? 'bg-sky-50 text-sky-700 border-sky-200'
              : 'bg-white text-slate-400 border-slate-200 opacity-60'
          }`}
        >
          <MailOpen className="w-2.5 h-2.5" />
          Email {isEmailOpened && log.email_open_count > 1 ? `${log.email_open_count}x` : ''}
        </span>

        {/* Button Stage */}
        <span
          title={
            isButtonClicked
              ? `CTA clicked ${log.button_click_count || 1}x at ${formatDateTime(log.button_clicked_at)}`
              : "CTA button not clicked yet"
          }
          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border ${
            isButtonClicked
              ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
              : 'bg-white text-slate-400 border-slate-200 opacity-60'
          }`}
        >
          <MousePointerClick className="w-2.5 h-2.5" />
          Button {isButtonClicked && log.button_click_count > 1 ? `${log.button_click_count}x` : ''}
        </span>

        {/* Site Login Stage */}
        <span
          title={
            isSiteLoggedIn
              ? `Logged in at ${formatDateTime(log.opened_at)}`
              : "Parent not logged into portal yet"
          }
          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border ${
            isSiteLoggedIn
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 shadow-3xs'
              : 'bg-white text-slate-400 border-slate-200 opacity-60'
          }`}
        >
          <KeyRound className="w-2.5 h-2.5" />
          Login
        </span>
      </div>
    </div>
  );
}

export default function EngagementSummaryModal({
  selectedStudent,
  setSelectedStudent,
  formatDateTime,
}) {
  const { user } = useAuthStore();
  const isTeacher = user?.role === 'teacher';

  if (!selectedStudent) return null;

  const dailyLogs = selectedStudent.daily_logs || selectedStudent.daily_reports_detail || [];
  const weeklyLogs = selectedStudent.weekly_logs || (!selectedStudent.is_belt && selectedStudent.weekly_reports_detail) || [];
  const beltLogs = selectedStudent.belt_logs || selectedStudent.belt_reports_detail || (selectedStudent.is_belt && selectedStudent.weekly_reports_detail) || [];
  const partnershipLogs = selectedStudent.partnership_logs || selectedStudent.partnership_reports_detail || (selectedStudent.is_partnership && selectedStudent.weekly_reports_detail) || [];

  return createPortal(
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-[9999] flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[85vh]">
        {/* Modal Header */}
        <div className="p-6 border-b border-slate-100 flex items-start justify-between gap-4 text-left">
          <div>
            <h3 className="text-lg font-black text-slate-800">{selectedStudent.student_name}</h3>
            <div className="text-xs text-slate-500 font-bold space-y-0.5 mt-1">
              <p>Parent: {selectedStudent.parent_name}</p>
              {!isTeacher && <p className="font-semibold text-slate-400">{selectedStudent.parent_email}</p>}
              {selectedStudent.camp_name && (
                <div className="pt-1 space-y-0.5">
                  <div className="flex items-center gap-1">
                    <Building className="w-3.5 h-3.5 text-slate-400" />
                    <span className="text-[11px] font-bold text-slate-500">{selectedStudent.camp_name}</span>
                  </div>
                  {(selectedStudent.camp_start_date || selectedStudent.camp_end_date) && (
                    <div className="text-[10px] text-slate-400 font-bold pl-4.5">
                      {selectedStudent.camp_start_date && new Date(selectedStudent.camp_start_date + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                      {selectedStudent.camp_start_date && selectedStudent.camp_end_date && ' - '}
                      {selectedStudent.camp_end_date && new Date(selectedStudent.camp_end_date + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                    </div>
                  )}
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

        {/* Scrollable Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-left">
          {/* Daily Logs Timeline */}
          <div className="space-y-4">
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">Daily Reports Delivery & Funnel</h4>
            {dailyLogs.length === 0 ? (
              <p className="text-xs font-semibold text-slate-400 italic">No daily report records found.</p>
            ) : (
              <div className="space-y-3">
                {dailyLogs.map((log, lIdx) => (
                  <FunnelTimelineRow
                    key={lIdx}
                    log={log}
                    formatDateTime={formatDateTime}
                    label={log.report_date ? (typeof log.report_date === 'string' ? log.report_date.split('T')[0] : String(log.report_date)) : 'Daily Report'}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Weekly Logs Timeline */}
          <div className="space-y-4 pt-2 border-t border-slate-100">
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">Weekly Reports Delivery & Funnel</h4>
            {weeklyLogs.length === 0 ? (
              <p className="text-xs font-semibold text-slate-400 italic">No weekly report records found.</p>
            ) : (
              <div className="space-y-3">
                {weeklyLogs.map((log, lIdx) => (
                  <FunnelTimelineRow
                    key={lIdx}
                    log={log}
                    formatDateTime={formatDateTime}
                    label={log.report_date ? (typeof log.report_date === 'string' ? log.report_date.split('T')[0] : String(log.report_date)) : (log.weekly_report_id ? `Report #${log.weekly_report_id.substring(0,8)}` : 'Weekly Report')}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Belt Logs Timeline */}
          {selectedStudent.is_belt && (
            <div className="space-y-4 pt-2 border-t border-slate-100">
              <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">Belt Reports Delivery & Funnel</h4>
              {beltLogs.length === 0 ? (
                <p className="text-xs font-semibold text-slate-400 italic">No belt report records found.</p>
              ) : (
                <div className="space-y-3">
                  {beltLogs.map((log, lIdx) => (
                    <FunnelTimelineRow
                      key={lIdx}
                      log={log}
                      formatDateTime={formatDateTime}
                      label={log.report_date ? (typeof log.report_date === 'string' ? log.report_date.split('T')[0] : String(log.report_date)) : (log.weekly_report_id || log.report_id ? `Report #${(log.weekly_report_id || log.report_id).substring(0,8)}` : 'Belt Report')}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Partnership Logs Timeline */}
          {selectedStudent.is_partnership && (
            <div className="space-y-4 pt-2 border-t border-slate-100">
              <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">Partnership Reports Delivery & Funnel</h4>
              {partnershipLogs.length === 0 ? (
                <p className="text-xs font-semibold text-slate-400 italic">No partnership report records found.</p>
              ) : (
                <div className="space-y-3">
                  {partnershipLogs.map((log, lIdx) => (
                    <FunnelTimelineRow
                      key={lIdx}
                      log={log}
                      formatDateTime={formatDateTime}
                      label={log.report_date ? (typeof log.report_date === 'string' ? log.report_date.split('T')[0] : String(log.report_date)) : (log.weekly_report_id || log.report_id ? `Report #${(log.weekly_report_id || log.report_id).substring(0,8)}` : 'Partnership Report')}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button
            type="button"
            onClick={() => setSelectedStudent(null)}
            className="px-5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 font-bold rounded-2xl text-xs shadow-3xs cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
