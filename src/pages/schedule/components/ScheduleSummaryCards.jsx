import { Calendar, UserCheck, Clock, Users, AlertTriangle } from 'lucide-react';

export default function ScheduleSummaryCards({
  stats = {
    totalClasses: 0,
    assignedCount: 0,
    unassignedCount: 0,
    availableInstructors: 0,
    conflictCount: 0
  },
  activeFilter,
  onFilterChange
}) {
  const cards = [
    {
      id: 'all',
      title: 'Total Classes',
      value: stats.totalClasses,
      badge: null,
      icon: Calendar,
      iconBg: 'bg-blue-50 text-blue-600 border-blue-200',
      activeBorder: 'border-blue-500 shadow-sm shadow-blue-100',
      sparkColor: 'bg-blue-500',
      sparkHeights: [35, 50, 45, 60, 75, 70, 90]
    },
    {
      id: 'assigned',
      title: 'Assigned',
      value: stats.assignedCount,
      badge: null,
      icon: UserCheck,
      iconBg: 'bg-emerald-50 text-emerald-600 border-emerald-200',
      activeBorder: 'border-emerald-500 shadow-sm shadow-emerald-100',
      sparkColor: 'bg-emerald-500',
      sparkHeights: [40, 45, 60, 55, 70, 80, 85]
    },
    {
      id: 'unassigned',
      title: 'Needs Instructor',
      value: stats.unassignedCount,
      badge: stats.unassignedCount > 0 ? `${stats.unassignedCount} pending` : null,
      isWarning: stats.unassignedCount > 0,
      icon: Clock,
      iconBg: 'bg-amber-50 text-amber-600 border-amber-200',
      activeBorder: 'border-amber-500 shadow-sm shadow-amber-100',
      sparkColor: 'bg-amber-500',
      sparkHeights: [30, 40, 20, 45, 30, 25, 20]
    },
    {
      id: 'available',
      title: 'Available Instructors',
      value: stats.availableInstructors,
      badge: null,
      icon: Users,
      iconBg: 'bg-purple-50 text-purple-600 border-purple-200',
      activeBorder: 'border-purple-500 shadow-sm shadow-purple-100',
      sparkColor: 'bg-purple-500',
      sparkHeights: [50, 60, 55, 70, 75, 80, 85]
    },
    {
      id: 'conflict',
      title: 'Conflicts',
      value: stats.conflictCount,
      badge: stats.conflictCount > 0 ? `${stats.conflictCount} action` : null,
      isDanger: stats.conflictCount > 0,
      icon: AlertTriangle,
      iconBg: stats.conflictCount > 0 
        ? 'bg-rose-50 text-rose-600 border-rose-200 animate-pulse'
        : 'bg-rose-50/60 text-rose-400 border-rose-100',
      activeBorder: 'border-rose-500 shadow-sm shadow-rose-100',
      sparkColor: 'bg-rose-500',
      sparkHeights: [15, 10, 20, 10, 15, 25, 30]
    }
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      {cards.map(card => {
        const Icon = card.icon;
        const isSelected = activeFilter === card.id;

        return (
          <button
            key={card.id}
            type="button"
            onClick={() => onFilterChange && onFilterChange(card.id)}
            className={`flex flex-col justify-between p-3.5 bg-white rounded-2xl border transition-all text-left cursor-pointer hover:shadow-md ${
              isSelected
                ? `${card.activeBorder} ring-2 ring-blue-500/20 bg-blue-50/10`
                : 'border-slate-200/80 hover:border-slate-300 shadow-xs'
            }`}
          >
            {/* Top row: Icon and optional clean badge without arrows */}
            <div className="flex items-center justify-between gap-2">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center border shadow-xs ${card.iconBg}`}>
                <Icon className="w-4.5 h-4.5" />
              </div>

              {card.badge && (
                <span className={`inline-flex items-center text-[10.5px] font-extrabold px-2 py-0.5 rounded-md ${
                  card.isDanger
                    ? 'bg-rose-100 text-rose-700'
                    : card.isWarning
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-slate-100 text-slate-600'
                }`}>
                  {card.badge}
                </span>
              )}
            </div>

            {/* Middle row: Number and Label */}
            <div className="mt-3">
              <div className="text-2xl font-black text-slate-900 tracking-tight leading-none">
                {card.value}
              </div>
              <div className="text-xs font-semibold text-slate-500 mt-1 truncate">
                {card.title}
              </div>
            </div>

            {/* Bottom mini sparkline */}
            <div className="flex items-end gap-1 h-3 mt-3 pt-1 border-t border-slate-100">
              {card.sparkHeights.map((h, i) => (
                <div
                  key={i}
                  className={`flex-1 rounded-xs transition-all ${card.sparkColor} ${
                    isSelected ? 'opacity-90' : 'opacity-40'
                  }`}
                  style={{ height: `${h}%` }}
                />
              ))}
            </div>
          </button>
        );
      })}
    </div>
  );
}
