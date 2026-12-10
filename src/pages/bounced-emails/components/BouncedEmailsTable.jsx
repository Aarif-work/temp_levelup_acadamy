import { User, BookOpen, Building, Calendar, AlertOctagon, Trash2 } from 'lucide-react';
import { formatAmericanDate } from '../../../utils/date';

export default function BouncedEmailsTable({
  rowsToDisplay,
  students,
  currentUser,
  allowedCampuses,
  formatDateTime,
  setSelectedLog,
  setEditedEmail,
  setIsFixMode,
  handleDeleteLog,
}) {
  return (
    <div className="flex-1 overflow-auto relative">
      <table className="w-full border-collapse text-left min-w-[950px]">
        <thead>
          <tr className="bg-slate-50 border-b border-slate-150 text-[10px] font-black text-slate-400 uppercase tracking-widest">
            <th className="py-4 px-6 bg-slate-50 sticky top-0 z-10 before:absolute before:inset-x-0 before:-bottom-px before:border-b before:border-slate-150">Parent & Student Info</th>
            <th className="py-4 px-6 bg-slate-50 sticky top-0 z-10 before:absolute before:inset-x-0 before:-bottom-px before:border-b before:border-slate-150">Camp Location</th>
            <th className="py-4 px-6 bg-slate-50 sticky top-0 z-10 before:absolute before:inset-x-0 before:-bottom-px before:border-b before:border-slate-150">Report Date</th>
            <th className="py-4 px-6 bg-slate-50 sticky top-0 z-10 before:absolute before:inset-x-0 before:-bottom-px before:border-b before:border-slate-150">Failed Sent Time</th>
            <th className="py-4 px-6 bg-slate-50 sticky top-0 z-10 before:absolute before:inset-x-0 before:-bottom-px before:border-b before:border-slate-150 text-center">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-xs font-semibold text-slate-700">
          {rowsToDisplay.map((log) => {
            const parentStudents = students.filter(s => 
              String(s.parentId || s.parent_id) === String(log.parent_id) && 
              ((s.campIds && s.campIds.map(String).includes(String(log.camp_id))) || String(s.campId) === String(log.camp_id))
            );

            return (
              <tr
                key={log.log_id || log.bounced_email_id}
                className="hover:bg-slate-50/50 transition-colors"
              >
                <td className="py-4 px-6">
                  <div className="flex flex-col min-w-0">
                    <span className="font-extrabold text-slate-800 text-[12px] truncate flex items-center gap-1">
                      <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {log.parent_name || 'Unknown Parent'}
                    </span>
                    <span className="text-[10px] text-slate-500 font-bold truncate mt-0.5">
                      Student: {log.student_names || (parentStudents.length > 0 ? parentStudents.map(s => s.name).join(', ') : 'Unknown Student')}
                    </span>
                    {currentUser?.role !== 'teacher' && (
                      <div className="flex flex-col items-start gap-1 mt-0.5">
                        <span className="text-[9.5px] text-red-500 font-bold truncate flex items-center gap-1 bg-red-50 px-2 py-0.5 rounded-md border border-red-100 w-fit">
                          <AlertOctagon className="w-3 h-3 text-red-400 shrink-0" />
                          Bounced: {log.bounced_email || 'Unknown Email'}
                        </span>
                        <span className={`text-[8.5px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md border ${
                          String(log.bounced_email_type).toLowerCase().includes('secondary')
                            ? 'bg-amber-50 text-amber-700 border-amber-100'
                            : 'bg-blue-50 text-blue-700 border-blue-100'
                        }`}>
                          {log.bounced_email_type}
                        </span>
                      </div>
                    )}
                  </div>
                </td>
                <td className="py-4 px-6">
                  <div className="flex flex-col">
                    <span className="text-slate-800 font-bold text-[11px] flex items-center gap-1 leading-normal">
                      <BookOpen className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {log.camp_name || 'Unknown Camp'}
                    </span>
                    {allowedCampuses.length > 1 && (
                      <span className="text-[9px] text-[#1865F2] font-black uppercase tracking-wider flex items-center gap-1 mt-0.5">
                        <Building className="w-3 h-3 text-blue-400 shrink-0" />
                        {log.campus_name || 'Unknown Campus'}
                      </span>
                    )}
                  </div>
                </td>
                <td className="py-4 px-6 text-slate-655 font-bold text-[11px] whitespace-nowrap">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    {formatAmericanDate(log.report_date)}
                  </span>
                </td>
                <td className="py-4 px-6 text-slate-500 text-[11px] whitespace-nowrap">
                  {formatDateTime(log.bounced_at)}
                </td>

                <td className="py-4 px-6 text-center whitespace-nowrap">
                  <div className="flex items-center justify-center gap-2">
                    {currentUser?.role !== 'teacher' && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedLog(log);
                            setEditedEmail(log.bounced_email || '');
                            setIsFixMode(true);
                          }}
                          className="inline-flex items-center justify-center px-2.5 py-1.5 bg-rose-50 hover:bg-rose-500 border border-rose-200 hover:border-transparent text-rose-700 hover:text-white text-[10px] font-black uppercase tracking-wider rounded-lg transition-all shadow-3xs"
                        >
                          Fix Email
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteLog(log.log_id || log.bounced_email_id)}
                          className="inline-flex items-center justify-center p-1.5 bg-slate-50 hover:bg-red-500 hover:text-white border border-slate-200 text-slate-500 rounded-lg transition-all shrink-0 hover:border-transparent cursor-pointer shadow-3xs"
                          title="Delete Bounced Log"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
