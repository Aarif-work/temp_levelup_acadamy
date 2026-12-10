import { motion } from 'framer-motion';
import { Calendar, Users, LayoutList } from 'lucide-react';

export default function ScheduleViewSwitcher({
  currentView = 'grid', // 'grid' | 'instructor' | 'list'
  onViewChange
}) {
  const views = [
    { 
      id: 'grid', 
      label: 'Weekly Grid', 
      icon: Calendar 
    },
    { 
      id: 'instructor', 
      label: 'Instructor View', 
      icon: Users 
    },
    { 
      id: 'list', 
      label: 'Class List', 
      icon: LayoutList 
    }
  ];

  return (
    <div className="inline-flex items-center p-1 bg-slate-100/90 backdrop-blur-xs rounded-xl border border-slate-200/80 shadow-inner">
      {views.map(v => {
        const Icon = v.icon;
        const isActive = currentView === v.id;

        return (
          <button
            key={v.id}
            type="button"
            onClick={() => onViewChange && onViewChange(v.id)}
            className="relative px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer group flex items-center gap-2 select-none"
          >
            {/* Smooth animated active pill background */}
            {isActive && (
              <motion.div
                layoutId="activeScheduleViewPill"
                className="absolute inset-0 bg-white rounded-lg shadow-sm border border-slate-200/90"
                transition={{ type: 'spring', stiffness: 450, damping: 32 }}
              />
            )}

            {/* Inactive tab hover highlight */}
            {!isActive && (
              <div className="absolute inset-0 rounded-lg group-hover:bg-slate-200/50 transition-colors" />
            )}

            {/* Icon + Label content */}
            <span className={`relative z-10 flex items-center gap-2 transition-colors ${
              isActive 
                ? 'text-blue-600 font-extrabold' 
                : 'text-slate-600 group-hover:text-slate-900 font-semibold'
            }`}>
              <Icon className={`w-3.5 h-3.5 transition-transform group-hover:scale-105 ${
                isActive ? 'text-blue-600' : 'text-slate-400 group-hover:text-slate-600'
              }`} />
              <span className={isActive ? 'text-slate-900' : ''}>{v.label}</span>
              {isActive && (
                <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse" />
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
