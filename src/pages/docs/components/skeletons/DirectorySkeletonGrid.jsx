// Premium Folder Card Skeleton (matches reference target UI)
export function FolderCardSkeleton() {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 sm:p-4 flex flex-col justify-between items-center text-center min-h-[160px] sm:min-h-[165px] relative select-none LevelUp Academy-skeleton-card">
      {/* Top Row: Spacer & Placeholder Three-dot */}
      <div className="w-full flex items-center justify-between z-10 min-h-[20px]">
        <div className="w-4.5 h-4.5" />
        <div className="flex flex-col gap-0.5 items-center justify-center p-1">
          <span className="w-1 h-1 rounded-full bg-slate-300" />
          <span className="w-1 h-1 rounded-full bg-slate-300" />
          <span className="w-1 h-1 rounded-full bg-slate-300" />
        </div>
      </div>

      {/* Center: Softly Blurred Folder Silhouette */}
      <div className="relative my-auto py-1.5 w-full flex items-center justify-center pointer-events-none">
        <svg viewBox="0 0 88 72" fill="none" className="w-20 h-16 sm:w-[86px] sm:h-[70px] filter blur-[2px] opacity-80 select-none">
          <defs>
            <linearGradient id="folder-skel-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
          </defs>
          <path
            d="M8 14 C8 9.6 11.6 6 16 6 H34 C37 6 39.8 7.6 41.4 10.2 L44.5 15 H74 C78.4 15 82 18.6 82 23 V52 C82 56.4 78.4 60 74 60 H16 C11.6 60 8 56.4 8 52 Z"
            fill="#FBBF24"
          />
          <path
            d="M4 22 C4 17.6 7.6 14 12 14 H76 C80.4 14 84 17.6 84 22 V56 C84 60.4 80.4 64 76 64 H12 C7.6 64 4 60.4 4 56 Z"
            fill="url(#folder-skel-grad)"
          />
        </svg>
      </div>

      {/* Bottom: Folder Name & Metadata Placeholders (Centered) */}
      <div className="w-full pt-1 flex flex-col items-center">
        <div className="h-3.5 w-3/4 max-w-[110px] rounded-md bg-slate-200/90 mx-auto" />
        <div className="flex items-center justify-center gap-1.5 w-full mt-1.5">
          <div className="h-2.5 w-10 rounded-md bg-slate-200/70" />
          <span className="text-slate-300">•</span>
          <div className="h-2.5 w-14 rounded-md bg-slate-200/70" />
        </div>
      </div>
    </div>
  );
}

// Color palettes for file skeleton silhouettes matching reference target UI
const FILE_SKELETON_PALETTES = {
  red: { gradStart: '#FCA5A5', gradEnd: '#EF4444' },     // PDF
  blue: { gradStart: '#93C5FD', gradEnd: '#3B82F6' },    // Word / Image
  green: { gradStart: '#6EE7B7', gradEnd: '#10B981' },   // Excel
  orange: { gradStart: '#FDBA74', gradEnd: '#F97316' },  // PowerPoint
  purple: { gradStart: '#C4B5FD', gradEnd: '#8B5CF6' },  // Zip / Code
  slate: { gradStart: '#CBD5E1', gradEnd: '#64748B' },   // Text / Notes
};

// Premium File Card Skeleton Component with Restrained Color Tints
export function FileCardSkeleton({ variant = 'blue' }) {
  const palette = FILE_SKELETON_PALETTES[variant] || FILE_SKELETON_PALETTES.blue;
  const gradId = `file-skel-grad-${variant}`;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 sm:p-4 flex flex-col justify-between items-center text-center min-h-[160px] sm:min-h-[165px] relative select-none LevelUp Academy-skeleton-card">
      {/* Top Row: Spacer & Placeholder Three-dot */}
      <div className="w-full flex items-center justify-between z-10 min-h-[20px]">
        <div className="w-4.5 h-4.5" />
        <div className="flex flex-col gap-0.5 items-center justify-center p-1">
          <span className="w-1 h-1 rounded-full bg-slate-300" />
          <span className="w-1 h-1 rounded-full bg-slate-300" />
          <span className="w-1 h-1 rounded-full bg-slate-300" />
        </div>
      </div>

      {/* Center: Softly Blurred Folded-Corner Document Silhouette */}
      <div className="relative my-auto py-1.5 w-full flex items-center justify-center pointer-events-none">
        <svg viewBox="0 0 64 80" fill="none" className="w-12 h-15 sm:w-13 sm:h-16 filter blur-[2px] opacity-80 select-none">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={palette.gradStart} />
              <stop offset="100%" stopColor={palette.gradEnd} />
            </linearGradient>
          </defs>
          <path
            d="M8 0 H42 L64 22 V72 C64 76.4 60.4 80 56 80 H8 C3.6 80 0 76.4 0 72 V8 C0 3.6 3.6 0 8 0 Z"
            fill={`url(#${gradId})`}
          />
          <path
            d="M42 0 V16 C42 19.3 44.7 22 48 22 H64 Z"
            fill="white"
            fillOpacity="0.45"
          />
        </svg>
      </div>

      {/* Bottom: Filename & Metadata Placeholders (Centered) */}
      <div className="w-full pt-1 flex flex-col items-center">
        <div className="h-3.5 w-3/4 max-w-[110px] rounded-md bg-slate-200/90 mx-auto" />
        <div className="flex items-center justify-center gap-1.5 w-full mt-1.5">
          <div className="h-2.5 w-10 rounded-md bg-slate-200/70" />
          <span className="text-slate-300">•</span>
          <div className="h-2.5 w-14 rounded-md bg-slate-200/70" />
        </div>
      </div>
    </div>
  );
}

// 18 items pattern matching 3 rows of 6
const SKELETON_ITEMS = [
  // Row 1: Folders
  { type: 'folder' },
  { type: 'folder' },
  { type: 'folder' },
  { type: 'folder' },
  { type: 'folder' },
  { type: 'folder' },
  // Row 2: Colorful File Silhouettes
  { type: 'file', variant: 'red' },
  { type: 'file', variant: 'blue' },
  { type: 'file', variant: 'green' },
  { type: 'file', variant: 'orange' },
  { type: 'file', variant: 'purple' },
  { type: 'file', variant: 'slate' },
  // Row 3: Mixed Folders & Files
  { type: 'folder' },
  { type: 'folder' },
  { type: 'file', variant: 'red' },
  { type: 'file', variant: 'blue' },
  { type: 'folder' },
  { type: 'file', variant: 'green' },
];

export default function DirectorySkeletonGrid({ count = 18, viewMode = 'grid' }) {
  const items = SKELETON_ITEMS.slice(0, count);

  if (viewMode === 'list') {
    return (
      <div className="space-y-2 pt-1 animate-in fade-in duration-200">
        {items.map((item, index) => (
          <div
            key={`skel-list-${index}`}
            className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border border-slate-200/80 bg-white shadow-2xs"
          >
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-slate-200/70 animate-pulse shrink-0" />
              <div className="space-y-1.5 flex-1 min-w-0 max-w-[200px]">
                <div className="h-3 rounded bg-slate-200/80 animate-pulse w-3/4" />
                <div className="h-2 rounded bg-slate-200/50 animate-pulse w-1/2 sm:hidden" />
              </div>
            </div>
            <div className="hidden sm:flex items-center gap-6">
              <div className="w-16 h-2.5 rounded bg-slate-200/60 animate-pulse" />
              <div className="w-20 h-2.5 rounded bg-slate-200/60 animate-pulse" />
            </div>
            <div className="w-6 h-6 rounded-md bg-slate-200/60 animate-pulse shrink-0" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5 sm:gap-4 pt-1 animate-in fade-in duration-200">
      {items.map((item, index) =>
        item.type === 'folder' ? (
          <FolderCardSkeleton key={`skel-folder-${index}`} />
        ) : (
          <FileCardSkeleton key={`skel-file-${index}`} variant={item.variant} />
        )
      )}
    </div>
  );
}
