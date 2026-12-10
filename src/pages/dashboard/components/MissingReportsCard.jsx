import { Send } from 'lucide-react';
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

export default function MissingReportsCard({
  missingReportsRecent,
  reportType,
  dashboardLoading,
  isLoading,
  camps,
  searchParams,
  navigate,
  formatAmericanDate,
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <h3 className="text-xs font-black text-slate-800 tracking-wider uppercase">
          {reportType === 'weekly' ? 'Missing Weekly Reports' : reportType === 'all' ? 'All Missing Reports' : 'Missing Reports'}
        </h3>
      </div>

      <Card 
        className="bg-gradient-to-b from-white to-slate-50/50 border border-slate-200/70 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] pt-4 px-4 pb-4 h-[340px] flex flex-col justify-between transition-all hover:border-slate-300/80"
      >

        {(dashboardLoading || isLoading) ? (
          <TableSkeleton />
        ) : missingReportsRecent.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
              <Send className="w-6 h-6" />
            </div>
            <div className="space-y-1 text-center">
              <h4 className="text-xs font-black text-slate-800">All {reportType === 'weekly' ? 'weekly ' : ''}reports created!</h4>
              <p className="text-[10px] text-slate-450 max-w-xs mx-auto">{reportType === 'weekly' ? 'Every active camp has a weekly report.' : 'Every active class or camp has recent reports logged.'}</p>
            </div>
          </div>
        ) : (
          <div className="flex-grow overflow-auto custom-scrollbar">
            <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100/80 text-[10px] font-bold text-slate-400 uppercase tracking-wider sticky top-0 bg-white/95 backdrop-blur-xs z-10">
                    <th className="pb-3 px-3">Class / Camp</th>
                    <th className="pb-3 px-3">Teacher</th>
                    <th className="pb-3 px-3">Missing Date</th>
                  </tr>
                </thead>
              <tbody className="divide-y divide-slate-100/60 text-xs">
                {missingReportsRecent.map((cls) => {
                  const cat = (cls.program_category || 'daily').toLowerCase();
                  const categoryLabel = cat === 'partner' || cat === 'partnership'
                    ? 'Partnership Program'
                    : cat === 'belt' 
                    ? 'Belt Program' 
                    : cat === 'weekly' 
                    ? 'Camp Weekly' 
                    : 'Camp Daily';

                  return (
                    <tr 
                      key={cls.uniqueKey} 
                      onClick={(e) => {
                        e.stopPropagation();
                        const activeId = cls.id || cls.campId || cls.class_id || "";
                        const matchingClass = camps.find((c) => String(c.id || c.camp_id) === String(activeId));
                        const campusId = cls.campusId || matchingClass?.campusId || matchingClass?.campus_id || searchParams.get('campusId') || sessionStorage.getItem('activeCampusId') || "";
                        const beltId = matchingClass?.beltId || matchingClass?.belt_id || cls.beltId || cls.belt_id;
                        const partnershipId = cls.partnershipId || cls.partnership_id;
                        const isPartner = cls.program_category === 'partner' || cls.program_category === 'partnership';
                        const isBelt = beltId || cls.program_category === 'belt';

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
                      <td className="py-3 px-3 font-semibold text-slate-800 group-hover:text-[#1865F2] transition-colors max-w-[190px]">
                        <div className="truncate" title={cls.name}>{cls.name}</div>
                        <div className="text-[10px] text-slate-400 font-normal truncate mt-0.5">
                          {categoryLabel}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-600 font-medium max-w-[140px] truncate">
                        {cls.teacherName}
                      </td>
                      <td className="py-3 px-3 text-amber-600 font-bold whitespace-nowrap text-[11px]">
                        {formatAmericanDate(cls.missingDate)}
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
