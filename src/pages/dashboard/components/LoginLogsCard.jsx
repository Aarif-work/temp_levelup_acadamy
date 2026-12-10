import { ShieldAlert, ChevronRight, Trash2 } from 'lucide-react';
import { Card } from '../../../components/ui/Card';
import { useAuthStore } from '../../../store/useAuthStore';

const TableSkeleton = () => (
  <div className="w-full h-full flex flex-col p-2 gap-4">
    {[1, 2, 3, 4].map((i) => (
      <div 
        key={i} 
        className="flex items-center gap-4 p-3 rounded-2xl bg-slate-50/50 border border-slate-100/30 animate-pulse"
      >
        <div className="w-10 h-10 rounded-xl bg-slate-200/50 shrink-0" />
        <div className="flex-1 space-y-2.5">
          <div className="h-3 bg-slate-200/60 rounded-full w-2/3" />
          <div className="h-2 bg-slate-200/40 rounded-full w-1/3" />
        </div>
        <div className="flex flex-col items-end space-y-2">
          <div className="h-3 bg-slate-200/50 rounded-full w-16" />
          <div className="h-6 w-16 bg-slate-200/30 rounded-lg" />
        </div>
      </div>
    ))}
  </div>
);

export default function LoginLogsCard({
  loginLogs,
  dashboardLoading,
  isLoading,
  navigate,
  formatDateTime,
  onDeleteLog,
  currentUser,
}) {
  const isTeacher = (currentUser?.role || useAuthStore.getState().user?.role) === 'teacher';

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <h3 className="text-xs font-black text-slate-800 tracking-wider uppercase">
          Login Logs
        </h3>
      </div>

      <Card 
        className="bg-gradient-to-b from-white to-slate-50/50 border border-slate-200/70 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] pt-4 px-4 pb-4 h-[340px] flex flex-col justify-between transition-all hover:border-slate-300/80"
      >

        {(dashboardLoading || isLoading) ? (
          <TableSkeleton />
        ) : loginLogs.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-100">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div className="space-y-1 text-center">
              <h4 className="text-xs font-black text-slate-800">No login logs</h4>
              <p className="text-[10px] text-slate-450 max-w-xs mx-auto font-medium">Recent login attempts will appear here.</p>
            </div>
          </div>
        ) : (
          <div className="flex-grow overflow-auto custom-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100/80 text-[10px] font-bold text-slate-400 uppercase tracking-wider sticky top-0 bg-white/95 backdrop-blur-xs z-10">
                  <th className="pb-3 px-3">Parent Name{isTeacher ? '' : ' / Entered'}</th>
                  <th className="pb-3 px-3">Context / Class</th>
                  <th className="pb-3 px-3">Attempted At</th>
                  <th className="pb-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100/60 text-xs">
                {(loginLogs || []).map((log, index) => {
                  const cat = (log.program_category || 'daily').toLowerCase();
                  const categoryLabel = cat === 'partner' || cat === 'partnership'
                    ? 'Partnership Report'
                    : cat === 'belt' 
                    ? 'Belt Report' 
                    : cat === 'weekly' 
                    ? 'Camp Weekly Report' 
                    : 'Camp Daily Report';

                  const displayContext = log.report_context 
                    ? log.report_context 
                    : categoryLabel;

                  const uniqueKey = `${log.program_category || 'log'}-${log.log_id || index}-${index}`;

                  return (
                    <tr 
                      key={uniqueKey} 
                      onClick={(e) => {
                        e.stopPropagation();
                        if (log.campus_id) sessionStorage.setItem('activeCampusId', log.campus_id);
                        const activeCampusId = log.campus_id || sessionStorage.getItem('activeCampusId') || "";
                        const activeCampusName = sessionStorage.getItem('activeCampusName') || "";
                        const slug = activeCampusName ? activeCampusName.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]+/g, '').replace(/--+/g, '-').replace(/^-+/, '').replace(/-+$/, '') : 'campus';
                        const campusPrefix = activeCampusId ? `/${slug}/${activeCampusId}` : "";
                        navigate(`${campusPrefix}/login-logs`);
                      }}
                      className="hover:bg-slate-50/70 transition-all cursor-pointer group"
                    >
                      <td className="py-3 px-3 font-semibold text-slate-800 max-w-[150px] truncate">
                        <div className="truncate">
                          {log.parent_name && !log.parent_name.toLowerCase().includes('unknown')
                            ? log.parent_name
                            : (log.student_name ? `Parent of ${log.student_name}` : (isTeacher ? 'Parent' : (log.username_entered || 'Unknown Parent')))}
                        </div>
                        {!isTeacher && log.username_entered && log.parent_name !== log.username_entered && (
                          <div className="text-slate-500 font-normal text-[11px] truncate mt-0.5">
                            {log.username_entered}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-slate-500 font-medium max-w-[160px] truncate">
                        <div className="truncate">{log.camp_name || 'General Login'}</div>
                        <div className="text-[10px] text-slate-400 font-normal truncate mt-0.5">
                          {displayContext}
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="text-amber-600 font-bold text-[11px]">
                          {formatDateTime(log.attempted_at)}
                        </div>
                        {log.failure_reason && (
                          <div className="text-[10px] text-red-500 font-medium truncate max-w-[130px]">
                            {log.failure_reason}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          {onDeleteLog && (
                            <button
                              type="button"
                              onClick={() => onDeleteLog(log.log_id || log.id)}
                              className="p-1.5 bg-slate-50 hover:bg-rose-50 hover:text-rose-600 text-slate-400 rounded-lg transition-colors cursor-pointer inline-flex items-center border border-slate-200/70 shadow-3xs"
                              title="Delete Log"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              if (log.campus_id) sessionStorage.setItem('activeCampusId', log.campus_id);
                              const activeCampusId = log.campus_id || sessionStorage.getItem('activeCampusId') || "";
                              const activeCampusName = sessionStorage.getItem('activeCampusName') || "";
                              const slug = activeCampusName ? activeCampusName.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]+/g, '').replace(/--+/g, '-').replace(/^-+/, '').replace(/-+$/, '') : 'campus';
                              const campusPrefix = activeCampusId ? `/${slug}/${activeCampusId}` : "";
                              navigate(`${campusPrefix}/login-logs`);
                            }}
                            className="p-1.5 bg-slate-50 hover:bg-slate-200 text-slate-600 rounded-lg transition-colors cursor-pointer inline-flex items-center border border-slate-200/70 shadow-3xs"
                            title="View Login Logs"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
