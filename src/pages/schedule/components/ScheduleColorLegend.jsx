
export default function ScheduleColorLegend({ isOpen }) {
  if (!isOpen) return null;

  const items = [
    { label: 'Belt Program', color: 'bg-[#FEF08A] border-[#FDE047] text-amber-950' },
    { label: 'Camp', color: 'bg-[#A5F3FC] border-[#67E8F9] text-cyan-950' },
    { label: 'Partnership', color: 'bg-[#99F6E4] border-[#5EEAD4] text-teal-950' },
    { label: 'Change/New', color: 'bg-[#FED7AA] border-[#FDBA74] text-orange-950' },
    { label: 'Pending', color: 'bg-[#FCE7F3] border-[#FBCFE8] text-pink-950' },
    { label: 'Tech Clubs', color: 'bg-[#E2E8F0] border-[#CBD5E1] text-slate-900' },
    { label: 'Event', color: 'bg-[#FBCFE8] border-[#F472B6] text-pink-950' },
    { label: 'Makeup Lesson', color: 'bg-[#FED7AA] border-[#FDBA74] text-orange-950' },
    { label: 'Training', color: 'bg-[#BBF7D0] border-[#86EFAC] text-emerald-950' },
    { label: 'Trial', color: 'bg-[#E9D5FF] border-[#D8B4FE] text-purple-950' },
    { label: 'Available', color: 'bg-[#F0FDF4] border-emerald-300 text-emerald-800' },
    { label: 'Unavailable', color: 'bg-[#F1F5F9] border-slate-300 text-slate-500' },
    { label: 'Conflict', color: 'bg-[#FEE2E2] border-rose-400 text-rose-800' },
  ];

  return (
    <div className="bg-white rounded-2xl p-3 border border-slate-200/80 shadow-xs">
      <div className="flex items-center gap-2 mb-2">
        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
          Color Legend
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {items.map(item => (
          <div
            key={item.label}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 rounded-lg border border-slate-200/60 text-xs font-semibold text-slate-700"
          >
            <div className={`w-3.5 h-3.5 rounded-sm border ${item.color} shadow-2xs`} />
            <span className="text-[11px]">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
