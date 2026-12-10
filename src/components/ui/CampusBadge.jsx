import PropTypes from 'prop-types';
import { useActiveCampus } from '../../hooks/useActiveCampus';

export default function CampusBadge({ name, className = '' }) {
  const { activeCampusName } = useActiveCampus();
  const displayName = name || activeCampusName;

  if (!displayName) return null;

  return (
    <div className={`flex items-center gap-1.5 mb-1 ${className}`}>
      <span className="w-2 h-2 rounded-full bg-[#1865F2] animate-pulse shrink-0" />
      <span className="text-[11px] font-black tracking-wider uppercase text-[#1865F2]">
        {displayName}
      </span>
    </div>
  );
}

CampusBadge.propTypes = {
  name: PropTypes.string,
  className: PropTypes.string,
};
