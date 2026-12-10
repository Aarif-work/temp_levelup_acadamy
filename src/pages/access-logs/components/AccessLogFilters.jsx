import { Select } from '../../../components/ui/Select';
import { BookOpen, Calendar } from 'lucide-react';

export default function AccessLogFilters({
  activeTab,
  allowedCampuses,
  isContextCampus,
  selectedCampusId,
  setSelectedCampusId,
  setSelectedClassId,
  selectedCampId,
  isContextClass,
  filteredClasses,
  fromDate,
  setFromDate,
  toDate,
  setToDate,
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {allowedCampuses.length > 1 && !isContextCampus && (
        <div className="w-[180px]">
          <Select
            size="sm"
            buttonClassName="!h-11 !rounded-xl"
            value={selectedCampusId}
            onChange={(e) => {
              setSelectedCampusId(e.target.value);
              setSelectedClassId('');
              sessionStorage.setItem('activeCampusId', e.target.value);
            }}
            options={[
              { value: '', label: 'All Campuses' },
              ...allowedCampuses.map((camp) => ({
                value: String(camp.campus_id || camp.id),
                label: camp.name,
              })),
            ]}
          />
        </div>
      )}

      <div className="w-[200px]">
        <Select
          size="sm"
          icon={BookOpen}
          buttonClassName="!h-11 !rounded-xl"
          value={selectedCampId}
          onChange={(e) => setSelectedClassId(e.target.value)}
          disabled={isContextClass}
          options={[
            { value: '', label: activeTab === 'belt' ? 'All Classes' : 'All Camps' },
            ...filteredClasses.map((c) => ({
              value: String(c.id || c.camp_id || c.class_id),
              label: c.name || c.camp_name || c.class_name,
            })),
          ]}
        />
      </div>

      <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3.5 h-11 hover:border-slate-350 transition-all shadow-3xs">
        <Calendar className="w-4 h-4 text-[#1865F2] shrink-0" />
        <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest whitespace-nowrap">
          DATE RANGE:
        </span>
        <input
          type="date"
          value={fromDate}
          onChange={(e) => setFromDate(e.target.value)}
          className="text-xs font-bold text-slate-700 bg-transparent border-none outline-none focus:border-none focus:outline-none focus:ring-0 shadow-none appearance-none cursor-pointer p-0 w-[110px]"
        />
        <span className="text-xs font-bold text-slate-400 mx-1">—</span>
        <input
          type="date"
          value={toDate}
          onChange={(e) => setToDate(e.target.value)}
          className="text-xs font-bold text-slate-700 bg-transparent border-none outline-none focus:border-none focus:outline-none focus:ring-0 shadow-none appearance-none cursor-pointer p-0 w-[110px]"
        />
      </div>
    </div>
  );
}


