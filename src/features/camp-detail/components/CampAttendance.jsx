import {
  Users,
  FileText,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';

export default function CampAttendance({
  classStudents,
  classActivities,
  attendanceRate,
  isActive,
}) {
  const stats = [
    {
      label: 'Students',
      value: classStudents.length,
      icon: Users,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
      border: 'border-blue-100',
    },
    {
      label: 'Reports',
      value: classActivities.length,
      icon: FileText,
      color: 'text-violet-600',
      bg: 'bg-violet-50',
      border: 'border-violet-100',
    },
    {
      label: 'Attendance',
      value: attendanceRate !== null ? `${attendanceRate}%` : 'N/A',
      icon: CheckCircle,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
      border: 'border-emerald-100',
    },
    {
      label: 'Status',
      value: isActive ? 'Active' : 'Ended',
      icon: isActive ? CheckCircle : AlertCircle,
      color: isActive ? 'text-emerald-600' : 'text-gray-400',
      bg: isActive ? 'bg-emerald-50' : 'bg-gray-50',
      border: isActive ? 'border-emerald-100' : 'border-gray-100',
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className={`flex items-center gap-3 bg-white border ${stat.border} rounded-xl px-3.5 py-3 shadow-xs`}
        >
          <div
            className={`w-8 h-8 ${stat.bg} rounded-lg flex items-center justify-center shrink-0`}
          >
            <stat.icon className={`w-4 h-4 ${stat.color}`} />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              {stat.label}
            </p>
            <p className="text-base font-black text-slate-850 leading-tight">
              {stat.value}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
