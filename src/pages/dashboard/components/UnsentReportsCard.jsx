import { Clock, Eye, Send } from 'lucide-react';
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

export default function UnsentReportsCard({
  unsentReportsRecent,
  reportType,
  dashboardLoading,
  isLoading,
  camps,
  currentUser,
  searchParams,
  navigate,
  formatAmericanDate,
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <h3 className="text-xs font-black text-slate-800 tracking-wider uppercase">
          {reportType === 'weekly' ? 'Unsent Weekly Reports' : reportType === 'all' ? 'All Unsent Reports' : 'Unsent Reports'}
        </h3>
      </div>

      <Card 
        className="bg-gradient-to-b from-white to-slate-50/50 border border-slate-200/70 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] pt-4 px-4 pb-4 h-[340px] flex flex-col justify-between transition-all hover:border-slate-300/80"
      >

        {(dashboardLoading || isLoading) ? (
          <TableSkeleton />
        ) : unsentReportsRecent.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-655 flex items-center justify-center border border-rose-100">
              <Clock className="w-6 h-6" />
            </div>
            <div className="space-y-1 text-center">
              <h4 className="text-xs font-black text-slate-800">No unsent {reportType === 'weekly' ? 'weekly ' : ''}reports</h4>
              <p className="text-[10px] text-slate-450 max-w-xs mx-auto">
                All logged reports across {
                  reportType === 'all' 
                    ? 'all programs' 
                    : (reportType === 'partnership' || reportType === 'partner')
                    ? 'partnership programs'
                    : reportType === 'belt'
                    ? 'belt programs'
                    : 'camp programs'
                } have been sent to parents.
              </p>
            </div>
          </div>
        ) : (
          <div className="flex-grow overflow-auto custom-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100/80 text-[10px] font-bold text-slate-400 uppercase tracking-wider sticky top-0 bg-white/95 backdrop-blur-xs z-10">
                  <th className="pb-3 px-3 text-center">Actions</th>
                  <th className="pb-3 px-3">Report Details</th>
                  <th className="pb-3 px-3">Class / Camp</th>
                  <th className="pb-3 px-3">Date</th>
                  <th className="pb-3 px-3">Teacher</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100/60 text-xs">
                {unsentReportsRecent.map((report) => {
                  const cat = (report.program_category || 'daily').toLowerCase();
                  const categoryLabel = cat === 'partner' || cat === 'partnership'
                    ? 'Partnership Report'
                    : cat === 'belt' 
                    ? 'Belt Report' 
                    : cat === 'weekly' 
                    ? 'Camp Weekly Report' 
                    : 'Camp Daily Report';

                  return (
                    <tr 
                      key={report.id} 
                      onClick={(e) => {
                        e.stopPropagation();
                        const activeId = report.campId || report.camp_id || report.class_id || "";
                        const matchingClass = camps.find((c) => String(c.id || c.camp_id) === String(activeId));
                        const campusId = report.campusId || matchingClass?.campusId || matchingClass?.campus_id || searchParams.get('campusId') || sessionStorage.getItem('activeCampusId') || "";
                        const beltId = matchingClass?.beltId || matchingClass?.belt_id || report.beltId || report.belt_id;
                        const partnershipId = report.partnershipId || report.partnership_id;
                        const isPartner = report.program_category === 'partner' || report.program_category === 'partnership';
                        const isBelt = beltId || report.program_category === 'belt';

                        if (campusId && activeId) {
                          if (isPartner) {
                            navigate(`/campus/${campusId}/partnerships/${partnershipId || activeId}/classes/${activeId}/reports`);
                          } else if (isBelt) {
                            navigate(`/campus/${campusId}/belts/${beltId || activeId}/classes/${activeId}/reports`);
                          } else {
                            navigate(`/campus/${campusId}/camp/${activeId}/reports`);
                          }
                        } else if (campusId) {
                          navigate(`/campus/${campusId}`);
                        } else {
                          navigate(`/campus`);
                        }
                      }}
                      className="hover:bg-slate-50/70 transition-all cursor-pointer group"
                    >
                        <td className="py-3 px-3 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                const activeId = report.campId || report.camp_id || report.class_id || "";
                                const matchingClass = camps.find((c) => String(c.id || c.camp_id) === String(activeId));
                                const beltId = matchingClass?.beltId || matchingClass?.belt_id || report.beltId || report.belt_id;
                                const isPartner = report.program_category === 'partner' || report.program_category === 'partnership';
                                const isBelt = beltId || report.program_category === 'belt';
                                
                                if (isPartner) {
                                  window.open(
                                    `/teacher/partnership-report/preview/${encodeURIComponent(report.className)}/${report.id}?classId=${activeId}&preview=true`,
                                    "_blank"
                                  );
                                } else if (isBelt) {
                                  window.open(
                                    `/teacher/belt-report/preview/${encodeURIComponent(report.className)}/${report.id}?classId=${activeId}&preview=true`,
                                    "_blank"
                                  );
                                } else {
                                  window.open(
                                    `/teacher/camp-report/preview/${encodeURIComponent(report.className)}/${report.date}?campId=${activeId}&preview=true`,
                                    "_blank"
                                  );
                                }
                              }}
                              className="p-1.5 bg-slate-50 hover:bg-slate-200 text-slate-600 rounded-lg transition-colors cursor-pointer inline-flex items-center border border-slate-200/70 shadow-3xs"
                              title="View Preview"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            {currentUser?.role !== "teacher" && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const activeId = report.campId || report.camp_id || report.class_id || "";
                                  const matchingClass = camps.find((c) => String(c.id || c.camp_id) === String(activeId));
                                  const beltId = matchingClass?.beltId || matchingClass?.belt_id || report.beltId || report.belt_id;
                                  const partnershipId = report.partnershipId || report.partnership_id;
                                  const campusId = report.campusId || matchingClass?.campusId || matchingClass?.campus_id || searchParams.get('campusId') || sessionStorage.getItem('activeCampusId') || "";
                                  const isPartner = report.program_category === 'partner' || report.program_category === 'partnership';
                                  const isBelt = beltId || report.program_category === 'belt';

                                  if (campusId && activeId) {
                                    if (isPartner) {
                                      navigate(`/campus/${campusId}/partnerships/${partnershipId || activeId}/classes/${activeId}/reports`);
                                    } else if (isBelt) {
                                      navigate(`/campus/${campusId}/belts/${beltId || activeId}/classes/${activeId}/reports`);
                                    } else {
                                      navigate(`/campus/${campusId}/camp/${activeId}/reports`);
                                    }
                                  } else if (campusId) {
                                    navigate(`/campus/${campusId}`);
                                  } else {
                                    navigate(`/campus`);
                                  }
                                }}
                                className="p-1.5 bg-[#1865F2] hover:bg-blue-700 text-white rounded-lg transition-colors cursor-pointer inline-flex items-center shadow-xs"
                                title="Send Report"
                              >
                                <Send className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      <td className="py-3 px-3 font-semibold text-slate-800 group-hover:text-[#1865F2] transition-colors max-w-[190px]">
                        <div className="truncate" title={report.title}>{report.title}</div>
                        <div className="text-[10px] text-slate-400 font-medium mt-0.5">
                          {categoryLabel}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-500 font-medium max-w-[160px] truncate">
                        <span title={report.className}>{report.className}</span>
                      </td>
                      <td className="py-3 px-3 text-rose-500 font-bold whitespace-nowrap text-[11px]">
                        {formatAmericanDate(report.date)}
                      </td>
                      <td className="py-3 px-3 text-slate-600 font-medium max-w-[130px] truncate">
                        {report.teacherName || '—'}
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
