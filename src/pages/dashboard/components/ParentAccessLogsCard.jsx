import { Clock, Eye } from 'lucide-react';
import { Card } from '../../../components/ui/Card';
import { formatAmericanDate } from '../../../utils/date';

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

export default function ParentAccessLogsCard({
  resolvedAccessLogs,
  dashboardLoading,
  isLoading,
  navigate,
  formatDateTime,
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <h3 className="text-xs font-black text-slate-800 tracking-wider uppercase">
          Parent Access Logs
        </h3>
      </div>

      <Card 
        className="bg-gradient-to-b from-white to-slate-50/50 border border-slate-200/70 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] pt-4 px-4 pb-4 h-[340px] flex flex-col justify-between transition-all hover:border-slate-300/80"
      >

        {(dashboardLoading || isLoading) ? (
          <TableSkeleton />
        ) : resolvedAccessLogs.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-655 flex items-center justify-center border border-emerald-100">
              <Clock className="w-6 h-6" />
            </div>
            <div className="space-y-1 text-center">
              <h4 className="text-xs font-black text-slate-800">No access logs</h4>
              <p className="text-[10px] text-slate-450 max-w-xs mx-auto font-medium">Logs will appear here once parents open report emails.</p>
            </div>
          </div>
        ) : (
          <div className="flex-grow overflow-auto custom-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100/80 text-[10px] font-bold text-slate-400 uppercase tracking-wider sticky top-0 bg-white/95 backdrop-blur-xs z-10">
                  <th className="pb-3 px-3">Parent Name</th>
                  <th className="pb-3 px-3">Class / Camp</th>
                  <th className="pb-3 px-3">Accessed At</th>
                  <th className="pb-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100/60 text-xs">
                {resolvedAccessLogs.map((log) => {
                  const cat = (log.program_category || 'daily').toLowerCase();
                  const categoryLabel = cat === 'partner' || cat === 'partnership'
                    ? 'Partnership Report'
                    : cat === 'belt' 
                    ? 'Belt Report' 
                    : cat === 'weekly' 
                    ? 'Camp Weekly Report' 
                    : 'Camp Daily Report';

                  return (
                    <tr 
                      key={log.log_id} 
                      onClick={(e) => {
                        e.stopPropagation();
                        const activeCampusId = log.campusId || sessionStorage.getItem('activeCampusId') || "";
                        const activeCampusName = sessionStorage.getItem('activeCampusName') || "";
                        const slug = activeCampusName ? activeCampusName.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]+/g, '').replace(/--+/g, '-').replace(/^-+/, '').replace(/-+$/, '') : 'campus';
                        const campusPrefix = activeCampusId ? `/${slug}/${activeCampusId}` : "";
                        const targetTab = (cat === 'partner' || cat === 'partnership') ? 'partnership' : cat === 'belt' ? 'belt' : cat === 'weekly' ? 'weekly' : 'daily';
                        const queryParams = targetTab !== 'belt' && targetTab !== 'partnership' && log.camp_id ? `?campus_id=${log.campusId || ""}&camp_id=${log.camp_id || ""}` : '';
                        navigate(`${campusPrefix}/access-logs/${targetTab}${queryParams}`);
                      }}
                      className="hover:bg-slate-50/70 transition-all cursor-pointer group"
                    >
                      <td className="py-3 px-3 font-semibold text-slate-800 max-w-[150px]">
                        <div className="truncate">{log.parentName}</div>
                        <div className="text-[10px] text-slate-400 font-normal truncate mt-0.5">
                          {log.studentName ? `${log.studentName} • ${categoryLabel}` : categoryLabel}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-500 font-medium max-w-[160px] truncate">
                        <span title={log.className}>{log.className}</span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="text-emerald-600 font-bold text-[11px]">
                          {formatDateTime(log.opened_at)}
                        </div>
                        {log.report_date && (
                          <div className="text-[10px] text-slate-400 font-medium">
                            Report: {formatAmericanDate(log.report_date)}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => {
                            const activeId = log.camp_id || log.class_id || "";
                            let url;
                            if (cat === 'partner' || cat === 'partnership') {
                              url = `/teacher/partnership-report/preview/${encodeURIComponent(log.className)}/${log.report_id || log.log_id || log.id}?classId=${activeId}&preview=true`;
                            } else if (cat === 'belt') {
                              url = `/teacher/belt-report/preview/${encodeURIComponent(log.className)}/${log.report_id || log.log_id || log.id}?classId=${activeId}&preview=true`;
                            } else if (cat === 'weekly') {
                              url = `/teacher/weekly-report/${activeId}?preview=true`;
                            } else {
                              url = `/teacher/camp-report/preview/${encodeURIComponent(log.className)}/${log.report_date}?campId=${activeId}&preview=true`;
                            }
                            window.open(url, "_blank");
                          }}
                          className="p-1.5 bg-slate-50 hover:bg-slate-200 text-slate-600 rounded-lg transition-colors cursor-pointer inline-flex items-center border border-slate-200/70 shadow-3xs"
                          title="View Report Preview"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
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
