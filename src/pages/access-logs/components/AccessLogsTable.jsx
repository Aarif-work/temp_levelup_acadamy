import {
  User,
  BookOpen,
  Building,
  Calendar,
  Clock,
  Eye,
  MailOpen,
  MousePointerClick,
  KeyRound,
} from 'lucide-react';
import { formatAmericanDate } from '../../../utils/date';

export default function AccessLogsTable({
  activeTab,
  rowsToDisplay,
  students,
  currentUser,
  allowedCampuses,
  formatDateTime,
}) {
  return (
    <div className="flex-1 overflow-auto relative flex flex-col">
      <table className="w-full border-collapse text-left min-w-[950px]">
        <thead>
          <tr className="bg-slate-50 border-b border-slate-150 text-[10px] font-black text-slate-400 uppercase tracking-widest">
            <th className="py-4 px-6 bg-slate-50 sticky top-0 z-10 before:absolute before:inset-x-0 before:-bottom-px before:border-b before:border-slate-150">Student & Parent</th>
            <th className="py-4 px-6 bg-slate-50 sticky top-0 z-10 before:absolute before:inset-x-0 before:-bottom-px before:border-b before:border-slate-150">{activeTab === 'belt' ? 'Class' : 'Camp'}</th>
            <th className="py-4 px-6 bg-slate-50 sticky top-0 z-10 before:absolute before:inset-x-0 before:-bottom-px before:border-b before:border-slate-150">Report & Sent / Open Date</th>
            <th className="py-4 px-6 bg-slate-50 sticky top-0 z-10 before:absolute before:inset-x-0 before:-bottom-px before:border-b before:border-slate-150">Status</th>
            <th className="py-4 px-6 bg-slate-50 sticky top-0 z-10 before:absolute before:inset-x-0 before:-bottom-px before:border-b before:border-slate-150 text-center">View</th>
          </tr>
        </thead>
        {rowsToDisplay && rowsToDisplay.length > 0 ? (
          <tbody className="divide-y divide-slate-100 text-xs font-semibold text-slate-700">
            {rowsToDisplay.map((log) => {
              const parentStudents = students.filter(s => 
                String(s.parentId || s.parent_id) === String(log.parent_id) && 
                ((s.campIds && s.campIds.map(String).includes(String(log.camp_id))) || String(s.campId) === String(log.camp_id))
              );

              return (
                <tr
                  key={log.log_id}
                  className="hover:bg-slate-50/50 transition-colors"
                >
                  <td className="py-4 px-6">
                    <div className="flex flex-col min-w-0">
                      <span className="font-extrabold text-slate-800 text-[12px] truncate flex items-center gap-1">
                        <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        {log.student_name || (parentStudents.length > 0 ? parentStudents.map(s => s.name).join(', ') : 'Unknown Student')}
                      </span>
                      <span className="text-[10px] text-slate-500 font-bold truncate mt-0.5">
                        Parent: {log.parent_name || log.parentName || 'Unknown Parent'}
                      </span>
                      {currentUser?.role !== 'teacher' && (
                        <span className="text-[9px] text-slate-400 font-medium truncate mt-0.5">
                          {log.parent_email || log.parentEmail || 'Unknown Email'}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex flex-col">
                      <span className="text-slate-800 font-bold text-[11px] flex items-center gap-1 leading-normal">
                        <BookOpen className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        {log.camp_name || log.className || log.class_name || 'Unknown Camp'}
                      </span>
                      {allowedCampuses && allowedCampuses.length > 1 && (
                        <span className="text-[9px] text-[#1865F2] font-black uppercase tracking-wider flex items-center gap-1 mt-0.5">
                          <Building className="w-3 h-3 text-blue-400 shrink-0" />
                          {log.campus_name || log.campusName || 'Unknown Campus'}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-4 px-6 whitespace-nowrap">
                    <div className="flex flex-col gap-0.5">
                      <span className="flex items-center gap-1 text-slate-700 font-bold text-[11.5px]">
                        <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        {formatAmericanDate(log.report_date)}
                      </span>
                      <span className="flex items-center gap-1 text-[10px] text-slate-400 font-semibold pl-4.5">
                        <Clock className="w-3 h-3 text-slate-300 shrink-0 -ml-4" />
                        Sent: {formatDateTime(log.email_sent_at)}
                      </span>
                      <span className={`flex items-center gap-1 text-[10px] font-semibold pl-4.5 ${
                        (log.is_opened || log.isOpened || log.opened_at || log.email_opened_at) 
                          ? 'text-emerald-600' 
                          : 'text-slate-300'
                      }`}>
                        <MailOpen className="w-3 h-3 shrink-0 -ml-4" />
                        Opened: {formatDateTime(log.opened_at || log.email_opened_at) || 'Pending'}
                      </span>
                    </div>
                  </td>
                  <td className="py-4 px-6 min-w-[280px]">
                    {(() => {
                      const isSiteLoggedIn = Boolean(log.is_opened || log.isOpened);
                      const isButtonClicked = isSiteLoggedIn || Boolean(log.button_clicked_at || (log.button_click_count && log.button_click_count > 0));
                      const isEmailOpened = isSiteLoggedIn || isButtonClicked || Boolean(log.email_opened_at || (log.email_open_count && log.email_open_count > 0));

                      return (
                        <div className="flex flex-col gap-1.5">
                          {/* Milestone Tag */}
                          <div className="flex items-center gap-2">
                            {isSiteLoggedIn ? (
                              <span className="w-fit inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200/90 shadow-3xs">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                <KeyRound className="w-3 h-3 text-emerald-600" />
                                Site Logged In
                              </span>
                            ) : isButtonClicked ? (
                              <span className="w-fit inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200/90 shadow-3xs">
                                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                                <MousePointerClick className="w-3 h-3 text-indigo-600" />
                                Button Clicked
                              </span>
                            ) : isEmailOpened ? (
                              <span className="w-fit inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-sky-50 text-sky-700 border border-sky-200/90 shadow-3xs">
                                <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
                                <MailOpen className="w-3 h-3 text-sky-600" />
                                Email Opened
                              </span>
                            ) : (
                              <span className="w-fit inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-slate-100 text-slate-500 border border-slate-200">
                                <Clock className="w-3 h-3 text-slate-400" />
                                Unopened
                              </span>
                            )}
                          </div>

                          {/* 3-Stage Visual Pipeline Bar */}
                          <div className="flex items-center gap-1">
                            {/* Step 1: Email Open */}
                            <div
                              title={
                                isEmailOpened
                                  ? `Email opened ${log.email_open_count || 1}x at ${formatDateTime(log.email_opened_at)}`
                                  : 'Email not opened in inbox yet'
                              }
                              className={`flex items-center gap-1 px-2 py-0.5 rounded-md text-[9.5px] font-extrabold border transition-all ${
                                isEmailOpened
                                  ? 'bg-sky-50 text-sky-700 border-sky-200 shadow-3xs'
                                  : 'bg-slate-50 text-slate-400 border-slate-200/60 opacity-60'
                              }`}
                            >
                              <MailOpen className="w-3 h-3 shrink-0" />
                              <span>Email</span>
                              {log.email_open_count > 1 && (
                                <span className="px-1 rounded-full bg-sky-100 text-sky-800 text-[8.5px]">
                                  {log.email_open_count}x
                                </span>
                              )}
                            </div>

                            {/* Connector 1 */}
                            <div className={`w-2.5 h-0.5 rounded-full ${isButtonClicked ? 'bg-indigo-400' : 'bg-slate-200'}`} />

                            {/* Step 2: Button Click */}
                            <div
                              title={
                                isButtonClicked
                                  ? `CTA button clicked ${log.button_click_count || 1}x at ${formatDateTime(log.button_clicked_at)}`
                                  : 'Button not clicked yet'
                              }
                              className={`flex items-center gap-1 px-2 py-0.5 rounded-md text-[9.5px] font-extrabold border transition-all ${
                                isButtonClicked
                                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200 shadow-3xs'
                                  : 'bg-slate-50 text-slate-400 border-slate-200/60 opacity-60'
                              }`}
                            >
                              <MousePointerClick className="w-3 h-3 shrink-0" />
                              <span>Button</span>
                              {log.button_click_count > 1 && (
                                <span className="px-1 rounded-full bg-indigo-100 text-indigo-800 text-[8.5px]">
                                  {log.button_click_count}x
                                </span>
                              )}
                            </div>

                            {/* Connector 2 */}
                            <div className={`w-2.5 h-0.5 rounded-full ${isSiteLoggedIn ? 'bg-emerald-400' : 'bg-slate-200'}`} />

                            {/* Step 3: Site Login */}
                            <div
                              title={
                                isSiteLoggedIn
                                  ? `Logged in & viewed report at ${formatDateTime(log.opened_at)}`
                                  : 'Parent has not logged into portal yet'
                              }
                              className={`flex items-center gap-1 px-2 py-0.5 rounded-md text-[9.5px] font-extrabold border transition-all ${
                                isSiteLoggedIn
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 shadow-3xs'
                                  : 'bg-slate-50 text-slate-400 border-slate-200/60 opacity-60'
                              }`}
                            >
                              <KeyRound className="w-3 h-3 shrink-0" />
                              <span>Login</span>
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </td>
                  <td className="py-4 px-6 text-center whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => {
                        let url;
                        if (activeTab === 'belt' || log.report_type === 'belt') {
                          url = `/teacher/belt-report/preview/${encodeURIComponent(log.className || log.class_name || log.camp_name || "class")}/${log.weekly_report_id || log.report_id || log.log_id || log.id}?classId=${log.class_id || log.camp_id}&preview=true`;
                        } else if (log.report_type === 'weekly') {
                          url = `/teacher/weekly-report/${log.camp_id}?preview=true`;
                        } else {
                          url = `/teacher/camp-report/preview/${encodeURIComponent(log.className || log.camp_name || "camp")}/${log.report_date}?campId=${log.camp_id}&preview=true`;
                        }
                        window.open(url, "_blank");
                      }}
                      className="inline-flex items-center justify-center p-1.5 bg-slate-50 hover:bg-[#1865F2] hover:text-white border border-slate-200 text-slate-500 rounded-lg transition-all shrink-0 hover:border-transparent cursor-pointer shadow-3xs"
                      title="View Report Preview"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        ) : null}
      </table>
    </div>
  );
}
