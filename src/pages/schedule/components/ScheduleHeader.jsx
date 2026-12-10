import PropTypes from 'prop-types';

export default function ScheduleHeader({
  activeCampusName,
  children
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1">
      {/* Left side: Campus chip & Title */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-black tracking-wider uppercase text-[#1865F2]">
            <span className="w-2 h-2 rounded-full bg-[#1865F2] animate-pulse" />
            {activeCampusName || "All Campuses"}
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          Instructor Schedule
        </h1>
      </div>

      {/* Right side: View Switcher or custom controls */}
      {children && (
        <div className="flex items-center gap-2 flex-wrap sm:justify-end">
          {children}
        </div>
      )}
    </div>
  );
}

ScheduleHeader.propTypes = {
  activeCampusName: PropTypes.string,
  children: PropTypes.node
};


