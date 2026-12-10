
// Premium Folded-Corner Document Icon matching reference SaaS design
// PDF (Red with bold PDF), Word (Blue with bold W), Excel (Green with bold X),
// PowerPoint (Orange with bold P), Images (Sky with Photo), Generic (Slate with Lines)
export default function FlatDocIcon({ file = null, fileName = '', className = 'w-18 h-22' }) {
  const name = file?.name || file?.document_name || file?.file_name || file?.original_name || fileName || '';
  const cleanName = name.split('?')[0].split('#')[0];
  const ext = cleanName.includes('.') ? cleanName.split('.').pop()?.toLowerCase() || '' : '';
  const mime = (file?.type || file?.mimeType || file?.mime_type || '').toLowerCase();

  let theme;

  if (ext === 'pdf' || mime.includes('pdf')) {
    theme = {
      key: 'pdf',
      bgStart: '#EF4444',
      bgEnd: '#DC2626',
      foldColor: '#FCA5A5',
      shadowRgba: 'rgba(239, 68, 68, 0.32)',
      content: (
        <text
          x="36"
          y="56"
          fill="#FFFFFF"
          fontSize="16"
          fontWeight="900"
          letterSpacing="-0.5"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, sans-serif"
        >
          PDF
        </text>
      ),
    };
  } else if (['doc', 'docx'].includes(ext) || mime.includes('word') || mime.includes('officedocument.word')) {
    theme = {
      key: 'word',
      bgStart: '#2563EB',
      bgEnd: '#1D4ED8',
      foldColor: '#93C5FD',
      shadowRgba: 'rgba(37, 99, 235, 0.30)',
      content: (
        <text
          x="36"
          y="58"
          fill="#FFFFFF"
          fontSize="28"
          fontWeight="900"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, sans-serif"
        >
          W
        </text>
      ),
    };
  } else if (['xls', 'xlsx', 'csv'].includes(ext) || mime.includes('sheet') || mime.includes('excel') || mime.includes('csv')) {
    theme = {
      key: 'excel',
      bgStart: '#10B981',
      bgEnd: '#059669',
      foldColor: '#A7F3D0',
      shadowRgba: 'rgba(16, 185, 129, 0.30)',
      content: (
        <text
          x="36"
          y="58"
          fill="#FFFFFF"
          fontSize="28"
          fontWeight="900"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, sans-serif"
        >
          X
        </text>
      ),
    };
  } else if (['ppt', 'pptx', 'key'].includes(ext) || mime.includes('presentation') || mime.includes('powerpoint')) {
    theme = {
      key: 'ppt',
      bgStart: '#F97316',
      bgEnd: '#EA580C',
      foldColor: '#FDBA74',
      shadowRgba: 'rgba(249, 115, 22, 0.32)',
      content: (
        <text
          x="36"
          y="58"
          fill="#FFFFFF"
          fontSize="28"
          fontWeight="900"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, sans-serif"
        >
          P
        </text>
      ),
    };
  } else if (
    ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'bmp', 'ico', 'avif'].includes(ext) ||
    mime.startsWith('image/')
  ) {
    theme = {
      key: 'image',
      bgStart: '#0284C7',
      bgEnd: '#0369A1',
      foldColor: '#BAE6FD',
      shadowRgba: 'rgba(2, 132, 199, 0.28)',
      content: (
        <g transform="translate(22, 36)" fill="#FFFFFF">
          <rect x="0" y="0" width="28" height="20" rx="3.5" fill="#FFFFFF" fillOpacity="0.9" />
          <circle cx="8" cy="6.5" r="2.5" fill="#0284C7" />
          <path d="M4 17 L12 9 L18 15 L23 10 L26 17 Z" fill="#0284C7" />
        </g>
      ),
    };
  } else {
    theme = {
      key: 'generic',
      bgStart: '#64748B',
      bgEnd: '#475569',
      foldColor: '#CBD5E1',
      shadowRgba: 'rgba(100, 116, 139, 0.25)',
      content: (
        <g transform="translate(20, 38)" fill="#FFFFFF" fillOpacity="0.95">
          <rect x="0" y="0" width="32" height="3.5" rx="1.75" />
          <rect x="0" y="7" width="32" height="3.5" rx="1.75" />
          <rect x="0" y="14" width="20" height="3.5" rx="1.75" />
        </g>
      ),
    };
  }

  const gradId = `doc-grad-${theme.key}-${name.replace(/[^a-zA-Z0-9]/g, '') || 'file'}`;

  return (
    <svg
      viewBox="0 0 72 88"
      fill="none"
      className={`${className} select-none shrink-0 overflow-visible transition-transform duration-200`}
      style={{ filter: `drop-shadow(0 10px 14px ${theme.shadowRgba})` }}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0%" stopColor={theme.bgStart} />
          <stop offset="100%" stopColor={theme.bgEnd} />
        </linearGradient>
      </defs>

      {/* 1. Behind Document Sheets (Stack fan-out animation on hover) */}
      {/* Back Sheet 1 (Lifts and fans left) */}
      <g className="doc-sheet-back-1 pointer-events-none">
        <rect
          x="6"
          y="6"
          width="56"
          height="76"
          rx="6"
          fill="#FFFFFF"
          stroke="#E2E8F0"
          strokeWidth="1"
          fillOpacity="0.92"
        />
        {/* Subtle mini preview lines on back sheet */}
        <line x1="14" y1="18" x2="38" y2="18" stroke="#CBD5E1" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="14" y1="24" x2="32" y2="24" stroke="#E2E8F0" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="14" y1="30" x2="26" y2="30" stroke="#E2E8F0" strokeWidth="1.5" strokeLinecap="round" />
      </g>

      {/* Back Sheet 2 (Lifts and fans right) */}
      <g className="doc-sheet-back-2 pointer-events-none">
        <rect
          x="8"
          y="8"
          width="54"
          height="74"
          rx="6"
          fill={theme.foldColor}
          fillOpacity="0.35"
          stroke="#FFFFFF"
          strokeWidth="1"
        />
        <line x1="16" y1="20" x2="42" y2="20" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.7" />
        <line x1="16" y1="26" x2="36" y2="26" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.5" />
      </g>

      {/* 2. Main Foreground Sheet Body with Folded Top-Right Corner */}
      <g className="doc-sheet-main pointer-events-none">
        <path
          d="M8 2 H48 L68 22 V80 C68 84.42 64.42 88 60 88 H8 C3.58 88 0 84.42 0 80 V10 C0 5.58 3.58 2 8 2 Z"
          fill={`url(#${gradId})`}
        />

        {/* Folded Corner Triangle Flap with Interactive Peel */}
        <path
          className="doc-folded-corner"
          d="M48 2 V18 C48 20.21 49.79 22 52 22 H68 Z"
          fill="#FFFFFF"
          fillOpacity="0.4"
        />

        {/* Top Gloss Edge */}
        <path
          d="M9 3 H47"
          stroke="#FFFFFF"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeOpacity="0.5"
        />

        {/* Left Highlight Edge */}
        <path
          d="M2 11 V78"
          stroke="#FFFFFF"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeOpacity="0.3"
        />

        {/* Center File Type Badge/Text with Subtle Float */}
        <g className="doc-content-badge">
          {theme.content}
        </g>
      </g>
    </svg>
  );
}
