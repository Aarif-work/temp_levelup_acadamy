
// Layered 3D Frosted Glossy Folder Icon matching reference SaaS design
// Supports: My Files (Blue), Shared Files (Orange + Users), Favorites (Pink + Star),
// Class Materials (Green + GraduationCap), Reports (Purple + Document), and General folders
export default function PremiumFolderIcon({ folderName = '', className = 'w-24 h-20', isGroupAdmin = false }) {
  const lower = (folderName || '').toLowerCase();

  // Category Configuration - Default is Warm Golden Yellow Design matching reference
  let theme = {
    key: 'yellow',
    backStart: '#D97706',
    backEnd: '#F59E0B',
    frontStart: '#FDE047',
    frontMid: '#FBBF24',
    frontEnd: '#F59E0B',
    glowColor: '#FEF08A',
    shadowRgba: 'rgba(245, 158, 11, 0.28)',
    emblem: null,
  };

  if (isGroupAdmin || lower.includes('group admin') || lower.includes('group_admin') || lower.includes('admin upload')) {
    theme = {
      key: 'indigo',
      backStart: '#3730A3',
      backEnd: '#4F46E5',
      frontStart: '#818CF8',
      frontMid: '#6366F1',
      frontEnd: '#4F46E5',
      glowColor: '#C7D2FE',
      shadowRgba: 'rgba(79, 70, 229, 0.38)',
      emblem: 'users',
    };
  } else if (lower.includes('blue')) {
    theme = {
      key: 'blue',
      backStart: '#1D4ED8',
      backEnd: '#2563EB',
      frontStart: '#60A5FA',
      frontMid: '#3B82F6',
      frontEnd: '#2563EB',
      glowColor: '#93C5FD',
      shadowRgba: 'rgba(37, 99, 235, 0.32)',
      emblem: null,
    };
  } else if (lower.includes('share') || lower.includes('partner') || lower.includes('team') || lower.includes('public')) {
    theme = {
      key: 'orange',
      backStart: '#C2410C',
      backEnd: '#EA580C',
      frontStart: '#FBBF24',
      frontMid: '#F59E0B',
      frontEnd: '#EA580C',
      glowColor: '#FDE68A',
      shadowRgba: 'rgba(234, 88, 12, 0.35)',
      emblem: 'users',
    };
  } else if (lower.includes('fav') || lower.includes('star') || lower.includes('pinned')) {
    theme = {
      key: 'pink',
      backStart: '#9F1239',
      backEnd: '#E11D48',
      frontStart: '#F472B6',
      frontMid: '#EC4899',
      frontEnd: '#E11D48',
      glowColor: '#FBCFE8',
      shadowRgba: 'rgba(225, 29, 72, 0.35)',
      emblem: 'star',
    };
  } else if (lower.includes('class') || lower.includes('material') || lower.includes('curriculum') || lower.includes('lesson') || lower.includes('student')) {
    theme = {
      key: 'green',
      backStart: '#065F46',
      backEnd: '#059669',
      frontStart: '#34D399',
      frontMid: '#10B981',
      frontEnd: '#059669',
      glowColor: '#A7F3D0',
      shadowRgba: 'rgba(5, 150, 105, 0.35)',
      emblem: 'grad',
    };
  } else if (lower.includes('report') || lower.includes('exam') || lower.includes('grade') || lower.includes('assessment') || lower.includes('test')) {
    theme = {
      key: 'purple',
      backStart: '#581C87',
      backEnd: '#7C3AED',
      frontStart: '#A78BFA',
      frontMid: '#8B5CF6',
      frontEnd: '#6366F1',
      glowColor: '#DDD6FE',
      shadowRgba: 'rgba(124, 58, 237, 0.35)',
      emblem: 'report',
    };
  }

  const cleanName = folderName.replace(/[^a-zA-Z0-9]/g, '') || theme.key;
  const backGradId = `pf-back-${theme.key}-${cleanName}`;
  const frontGradId = `pf-front-${theme.key}-${cleanName}`;
  const glossGradId = `pf-gloss-${theme.key}-${cleanName}`;
  const shadowFilterId = `pf-shadow-${theme.key}-${cleanName}`;

  return (
    <svg
      viewBox="0 0 96 80"
      fill="none"
      className={`${className} select-none shrink-0 overflow-visible transition-transform duration-200`}
      style={{ filter: `drop-shadow(0 10px 14px ${theme.shadowRgba})` }}
    >
      <defs>
        {/* Back Tab Gradient */}
        <linearGradient id={backGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={theme.backStart} />
          <stop offset="100%" stopColor={theme.backEnd} />
        </linearGradient>

        {/* Front Body Gradient with subtle depth */}
        <linearGradient id={frontGradId} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor={theme.frontStart} />
          <stop offset="50%" stopColor={theme.frontMid} />
          <stop offset="100%" stopColor={theme.frontEnd} />
        </linearGradient>

        {/* Gloss Reflection Gradient */}
        <linearGradient id={glossGradId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.8" />
          <stop offset="35%" stopColor="#FFFFFF" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.05" />
        </linearGradient>

        {/* Subtle drop shadow filter for layered pocket */}
        <filter id={shadowFilterId} x="-10%" y="-10%" width="120%" height="130%">
          <feDropShadow dx="0" dy="4" stdDeviation="3" floodColor="#000000" floodOpacity="0.15" />
        </filter>
      </defs>

      {/* 1. Back Folder Body with Top Tab */}
      <path
        d="M10 16 C10 11.58 13.58 8 18 8 H38 C40.8 8 43.4 9.4 45 11.8 L48 16 H80 C84.42 16 88 19.58 88 24 V62 C88 66.42 84.42 70 80 70 H18 C13.58 70 10 66.42 10 62 Z"
        fill={`url(#${backGradId})`}
      />

      {/* 2. Inside Dummy Files that pop up and fan out on hover */}
      <g className="folder-dummy-files-layer pointer-events-none">
        {/* Left Dummy File */}
        <g className="folder-dummy-file-1">
          <rect x="16" y="16" width="28" height="38" rx="3.5" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="0.8" />
          <rect x="20" y="20" width="12" height="3" rx="1.5" fill="#38BDF8" />
          <line x1="20" y1="27" x2="38" y2="27" stroke="#CBD5E1" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="20" y1="32" x2="34" y2="32" stroke="#E2E8F0" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="20" y1="37" x2="30" y2="37" stroke="#E2E8F0" strokeWidth="1.5" strokeLinecap="round" />
        </g>

        {/* Right Dummy File */}
        <g className="folder-dummy-file-3">
          <rect x="52" y="16" width="28" height="38" rx="3.5" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="0.8" />
          <rect x="56" y="20" width="12" height="3" rx="1.5" fill="#A855F7" />
          <line x1="56" y1="27" x2="74" y2="27" stroke="#CBD5E1" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="56" y1="32" x2="70" y2="32" stroke="#E2E8F0" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="56" y1="37" x2="66" y2="37" stroke="#E2E8F0" strokeWidth="1.5" strokeLinecap="round" />
        </g>

        {/* Center Main Dummy File */}
        <g className="folder-dummy-file-2">
          <rect x="29" y="13" width="38" height="42" rx="4" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.9" />
          {/* Folded Top-Right Corner */}
          <path d="M59 13 L67 21 H61 C59.9 21 59 20.1 59 19 Z" fill="#E2E8F0" />
          {/* Top category/type pill */}
          <rect x="34" y="18" width="15" height="3.5" rx="1.75" fill="#F59E0B" />
          {/* Text lines */}
          <line x1="34" y1="26" x2="56" y2="26" stroke="#94A3B8" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="34" y1="31" x2="61" y2="31" stroke="#CBD5E1" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="34" y1="36" x2="53" y2="36" stroke="#E2E8F0" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="34" y1="41" x2="45" y2="41" stroke="#E2E8F0" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      </g>

      {/* 3. Front Folder Body (Frosted pocket with smooth 3D opening animation) */}
      <g className="folder-front-flap pointer-events-none">
        <path
          d="M6 24 C6 18.5 10.5 14 16 14 H80 C85.5 14 90 18.5 90 24 V64 C90 69.5 85.5 74 80 74 H16 C10.5 74 6 69.5 6 64 Z"
          fill={`url(#${frontGradId})`}
          filter={`url(#${shadowFilterId})`}
        />

        {/* Top Rim Gloss Specular Shine */}
        <path
          d="M16 15 H80"
          stroke={`url(#${glossGradId})`}
          strokeWidth="1.8"
          strokeLinecap="round"
        />

        {/* Subtle Inner Pocket Curve Highlights */}
        <path
          d="M8 25 C8 20 12 16 17 16 H79 C84 16 88 20 88 25"
          stroke="#FFFFFF"
          strokeWidth="0.8"
          strokeOpacity="0.35"
          strokeLinecap="round"
        />

        {/* Category Center Emblems matching reference screenshot */}
        {theme.emblem === 'users' && (
          <g transform="translate(38, 38)" fill="#FFFFFF" fillOpacity="0.95">
            <circle cx="8" cy="5" r="3.5" />
            <path d="M1.5 17 C1.5 13 4.5 10.5 8 10.5 C11.5 10.5 14.5 13 14.5 17 Z" />
            <circle cx="16" cy="6" r="2.8" fillOpacity="0.85" />
            <path d="M14.5 16 C15 13.5 17 12 19.5 12 C21.5 12 23 13.2 23.5 15" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.85" />
          </g>
        )}

        {theme.emblem === 'star' && (
          <g transform="translate(38, 36)" fill="#FFFFFF" fillOpacity="0.95">
            <path d="M10 2 L12.6 7.6 L18.6 8.3 L14.1 12.4 L15.3 18.3 L10 15.3 L4.7 18.3 L5.9 12.4 L1.4 8.3 L7.4 7.6 Z" />
          </g>
        )}

        {theme.emblem === 'grad' && (
          <g transform="translate(36, 37)" fill="#FFFFFF" fillOpacity="0.95">
            <path d="M12 3 L1 9 L12 15 L23 9 Z" />
            <path d="M5 11.5 V16.5 C5 19.5 8 21.5 12 21.5 C16 21.5 19 19.5 19 16.5 V11.5" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" fill="none" />
            <path d="M22 10 V17.5" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="22" cy="18" r="1.2" />
          </g>
        )}

        {theme.emblem === 'report' && (
          <g transform="translate(39, 36)" fill="#FFFFFF" fillOpacity="0.95">
            <rect x="2" y="1" width="14" height="18" rx="2.5" fill="none" stroke="#FFFFFF" strokeWidth="1.8" />
            <line x1="5.5" y1="5.5" x2="12.5" y2="5.5" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="5.5" y1="9.5" x2="12.5" y2="9.5" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="5.5" y1="13.5" x2="9.5" y2="13.5" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
          </g>
        )}
      </g>
    </svg>
  );
}
