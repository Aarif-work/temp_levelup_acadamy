import { Mail, Eye } from 'lucide-react';
import { Card } from '../../../components/ui/Card';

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

export default function BouncedMissingEmailsCard({
  resolvedBouncesAndMissing,
  dashboardLoading,
  isLoading,
  currentUser,
  students,
  navigate,
  setEditingStudent,
  setShowStudentEditModal,
  setFixMissingEmailState,
  reportType,
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <h3 className="text-xs font-black text-slate-800 tracking-wider uppercase">
          Bounced / Missing Emails
        </h3>
      </div>

      <Card 
        className="bg-gradient-to-b from-white to-slate-50/50 border border-slate-200/70 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] pt-4 px-4 pb-4 h-[340px] flex flex-col justify-between transition-all hover:border-slate-300/80"
      >

        {(dashboardLoading || isLoading) ? (
          <TableSkeleton />
        ) : resolvedBouncesAndMissing.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-100">
              <Mail className="w-6 h-6" />
            </div>
            <div className="space-y-1 text-center">
              <h4 className="text-xs font-black text-slate-800">No delivery failures</h4>
              <p className="text-[10px] text-slate-450 max-w-xs mx-auto">All report emails delivered successfully to parent inboxes.</p>
            </div>
          </div>
        ) : (
          <div className="flex-grow overflow-auto custom-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100/80 text-[10px] font-bold text-slate-400 uppercase tracking-wider sticky top-0 bg-white/95 backdrop-blur-xs z-10">
                  <th className="pb-3 px-3">Parent / Student</th>
                  <th className="pb-3 px-3">Email Status</th>
                  <th className="pb-3 px-3">Class / Camp</th>
                  {reportType !== 'belt' && currentUser?.role !== 'teacher' && <th className="pb-3 px-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100/60 text-xs">
                {resolvedBouncesAndMissing.map((log) => {
                  const cat = (log.program_category || 'daily').toLowerCase();
                  const categoryLabel = cat === 'partner' || cat === 'partnership'
                    ? 'Partnership Program'
                    : cat === 'belt' 
                    ? 'Belt Program' 
                    : cat === 'weekly' 
                    ? 'Camp Weekly' 
                    : 'Camp Daily';

                  if (log.type === 'bounced') {
                    return (
                      <tr 
                        key={log.log_id} 
                        onClick={(e) => {
                          if (currentUser?.role === 'teacher') return;
                          e.stopPropagation();
                          sessionStorage.setItem('activeCampusId', log.campusId);
                          sessionStorage.setItem('activeCampId', log.camp_id);
                          const targetType = (cat === 'partner' || cat === 'partnership') ? 'partnership' : (log.program_category || (reportType === 'all' ? 'daily' : reportType));
                          const activeCampusId = log.campusId || sessionStorage.getItem('activeCampusId') || "";
                          const activeCampusName = sessionStorage.getItem('activeCampusName') || "";
                          const slug = activeCampusName ? activeCampusName.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]+/g, '').replace(/--+/g, '-').replace(/^-+/, '').replace(/-+$/, '') : 'campus';
                          const campusPrefix = activeCampusId ? `/${slug}/${activeCampusId}` : "";
                          const queryParams = targetType !== 'belt' && targetType !== 'partnership' && log.camp_id ? `?campus_id=${log.campusId || ""}&camp_id=${log.camp_id || ""}` : '';
                          navigate(`${campusPrefix}/bounced-emails/${targetType || 'daily'}${queryParams}`);
                        }}
                        className={`hover:bg-slate-50/70 transition-all group ${currentUser?.role === 'teacher' ? 'cursor-default' : 'cursor-pointer'}`}
                      >
                        <td className="py-3 px-3 font-semibold text-slate-800 max-w-[170px]">
                          <div className="truncate text-slate-900">{log.parentName}</div>
                          <div className="text-[10px] text-slate-500 font-normal truncate mt-0.5">
                            {log.studentNames ? `${log.studentNames} • ` : ''}
                            <span className="font-semibold text-slate-600">{categoryLabel}</span>
                          </div>
                        </td>
                        <td className="py-3 px-3 max-w-[150px] truncate">
                          <div className="text-slate-600 font-mono text-[10px] truncate">
                            {currentUser?.role === 'teacher' ? '********@****.***' : (log.bounced_email || log.parentEmail)}
                          </div>
                          <span className="inline-block text-[9px] font-bold text-rose-600 uppercase tracking-tight">Bounced</span>
                        </td>
                        <td className="py-3 px-3 text-slate-600 font-medium max-w-[160px]">
                          <div className="truncate" title={log.className}>{log.className}</div>
                          <span className="inline-block text-[9px] font-medium text-slate-400 mt-0.5">{categoryLabel}</span>
                        </td>
                        {reportType !== 'belt' && currentUser?.role !== 'teacher' && (
                          <td className="py-3 px-3 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                            <div className="flex justify-end items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  sessionStorage.setItem('activeCampusId', log.campusId);
                                  sessionStorage.setItem('activeCampId', log.camp_id);
                                  const targetType = (cat === 'partner' || cat === 'partnership') ? 'partnership' : (log.program_category || (reportType === 'all' ? 'daily' : reportType));
                                  const activeCampusId = log.campusId || sessionStorage.getItem('activeCampusId') || "";
                                  const activeCampusName = sessionStorage.getItem('activeCampusName') || "";
                                  const slug = activeCampusName ? activeCampusName.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]+/g, '').replace(/--+/g, '-').replace(/^-+/, '').replace(/-+$/, '') : 'campus';
                                  const campusPrefix = activeCampusId ? `/${slug}/${activeCampusId}` : "";
                                  const queryParams = targetType !== 'belt' && targetType !== 'partnership' && log.camp_id ? `?campus_id=${log.campusId || ""}&camp_id=${log.camp_id || ""}` : '';
                                  navigate(`${campusPrefix}/bounced-emails/${targetType || 'daily'}${queryParams}`);
                                }}
                                className="p-1.5 bg-slate-50 hover:bg-slate-200 text-slate-600 rounded-lg transition-colors cursor-pointer inline-flex items-center border border-slate-200/70 shadow-3xs"
                                title="View Details"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  sessionStorage.setItem('activeCampusId', log.campusId);
                                  sessionStorage.setItem('activeCampId', log.camp_id);
                                  const targetType = (cat === 'partner' || cat === 'partnership') ? 'partnership' : (log.program_category || (reportType === 'all' ? 'daily' : reportType));
                                  const activeCampusId = log.campusId || sessionStorage.getItem('activeCampusId') || "";
                                  const activeCampusName = sessionStorage.getItem('activeCampusName') || "";
                                  const slug = activeCampusName ? activeCampusName.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]+/g, '').replace(/--+/g, '-').replace(/^-+/, '').replace(/-+$/, '') : 'campus';
                                  const campusPrefix = activeCampusId ? `/${slug}/${activeCampusId}` : "";
                                  const queryParams = targetType !== 'belt' && targetType !== 'partnership' && log.camp_id ? `?campus_id=${log.campusId || ""}&camp_id=${log.camp_id || ""}` : '';
                                  navigate(`${campusPrefix}/bounced-emails/${targetType || 'daily'}${queryParams}`);
                                }}
                                className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[10px] font-black transition-colors cursor-pointer shadow-xs"
                              >
                                Fix
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  } else {
                    // type === 'missing'
                    return (
                      <tr 
                        key={log.log_id} 
                        onClick={(e) => {
                          if (currentUser?.role === 'teacher') return;
                          e.stopPropagation();
                          const matchedStudent = (students || []).find(s => String(s.id) === String(log.studentId));
                          if (matchedStudent) {
                            setEditingStudent(matchedStudent);
                            setShowStudentEditModal(true);
                          } else {
                            setFixMissingEmailState({
                              open: true,
                              studentId: log.studentId,
                              studentName: log.studentNames,
                              parentName: log.parentName,
                              email: '',
                            });
                          }
                        }}
                        className={`hover:bg-slate-50/70 transition-all group ${currentUser?.role === 'teacher' ? 'cursor-default' : 'cursor-pointer'}`}
                      >
                        <td className="py-3 px-3 font-semibold text-slate-800 max-w-[170px]">
                          <div className="truncate text-slate-900">{log.parentName || 'No Parent Name'}</div>
                          <div className="text-[10px] text-slate-500 font-normal truncate mt-0.5">
                            {log.studentNames ? `${log.studentNames} • ` : ''}
                            <span className="font-semibold text-slate-600">{categoryLabel}</span>
                          </div>
                        </td>
                        <td className="py-3 px-3 max-w-[150px] truncate">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-rose-50 text-rose-700 border border-rose-200/80 uppercase">
                            Missing Email
                          </span>
                        </td>
                        <td className="py-3 px-3 text-slate-600 font-medium max-w-[160px]">
                          <div className="truncate" title={log.className}>{log.className}</div>
                          <span className="inline-block text-[9px] font-medium text-slate-400 mt-0.5">{categoryLabel}</span>
                        </td>
                        {reportType !== 'belt' && currentUser?.role !== 'teacher' && (
                          <td className="py-3 px-3 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                            <div className="flex justify-end items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  const matchedStudent = (students || []).find(s => String(s.id) === String(log.studentId));
                                  if (matchedStudent) {
                                    setEditingStudent(matchedStudent);
                                    setShowStudentEditModal(true);
                                  } else {
                                    setFixMissingEmailState({
                                      open: true,
                                      studentId: log.studentId,
                                      studentName: log.studentNames,
                                      parentName: log.parentName,
                                      email: '',
                                    });
                                  }
                                }}
                                className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[10px] font-black transition-colors cursor-pointer shadow-xs"
                              >
                                Fix
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  }
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
