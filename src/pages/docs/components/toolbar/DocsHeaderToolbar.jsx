import React, { useState, useRef, useEffect } from 'react';
import {
  FolderPlus,
  Upload,
  ArrowLeft,
  FolderOpen,
  Search,
  Laptop,
  Check,
  X,
  CheckSquare,
  Square,
  LayoutGrid,
  List,
  ArrowUpDown,
  ChevronDown,
  Clock,
  Calendar,
  ArrowDownAZ,
  ArrowUpZA,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import CampusBadge from '../../../../components/ui/CampusBadge';

export default function DocsHeaderToolbar({
  itemCountText = '0 items',
  searchQuery = '',
  onSearchChange,
  onClearSearch,
  onOpenFolderModal,
  onUploadClick,
  uploadProgress = null,
  campusDisplayName = 'Campus',
  breadcrumbTrail = [],
  currentFolderId = null,
  onNavigateToFolder,
  isSelectionMode = false,
  selectedCount = 0,
  totalVisibleItems = 0,
  onToggleSelectionMode,
  onToggleSelectAll,
  hasSearchResults = false,
  viewMode = 'grid',
  onViewModeChange,
  sortBy = 'date',
  sortOrder = 'desc',
  onSortChange,
}) {
  const [isSortOpen, setIsSortOpen] = useState(false);
  const sortDropdownRef = useRef(null);

  // Close sort menu on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (sortDropdownRef.current && !sortDropdownRef.current.contains(e.target)) {
        setIsSortOpen(false);
      }
    };
    if (isSortOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isSortOpen]);

  const sortOptions = [
    {
      value: 'date-desc',
      field: 'date',
      order: 'desc',
      label: 'Newest first',
      icon: Clock,
    },
    {
      value: 'date-asc',
      field: 'date',
      order: 'asc',
      label: 'Oldest first',
      icon: Calendar,
    },
    {
      value: 'name-asc',
      field: 'name',
      order: 'asc',
      label: 'Name (A to Z)',
      icon: ArrowDownAZ,
    },
    {
      value: 'name-desc',
      field: 'name',
      order: 'desc',
      label: 'Name (Z to A)',
      icon: ArrowUpZA,
    },
  ];

  const currentSortOption = sortOptions.find(
    (opt) => opt.value === `${sortBy}-${sortOrder}`
  ) || sortOptions[0];

  const currentSortLabel = currentSortOption.label;
  return (
    <div className="space-y-4">
      {/* Top Header Bar */}
      <div
        className="flex flex-col md:flex-row md:items-center justify-between gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          <CampusBadge />
          <div className="flex items-center gap-3">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              Docs
            </h2>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50/80 shadow-2xs">
              <span className="w-1.5 h-1.5 rounded-full bg-[#1865F2] animate-pulse" />
              <span className="text-xs font-black text-[#1865F2] tracking-tight">
                {itemCountText}
              </span>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
          {/* Drive-Wide Search */}
          <div className="relative w-full sm:w-[260px]">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1865F2]/70" />
            <input
              type="text"
              placeholder="Search across Drive..."
              value={searchQuery}
              onChange={onSearchChange}
              className="w-full pl-9 pr-8 py-2 h-11 bg-white hover:bg-slate-50/60 border-0 focus:bg-white focus:ring-2 focus:ring-[#1865F2]/20 focus:outline-none transition-all text-xs text-slate-800 rounded-xl placeholder-slate-400 shadow-xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={onClearSearch}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-md cursor-pointer"
                title="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* New Folder Button */}
          <button
            type="button"
            onClick={onOpenFolderModal}
            className="h-11 px-4 rounded-xl bg-[#1865F2]/10 hover:bg-[#1865F2]/18 text-[#1865F2] font-bold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-2xs active:scale-[0.98]"
          >
            <div className="w-6 h-6 rounded-lg bg-white flex items-center justify-center shadow-2xs text-[#1865F2] shrink-0">
              <FolderPlus className="w-3.5 h-3.5 stroke-[2.5]" />
            </div>
            <span>New Folder</span>
          </button>

          {/* Upload File Button */}
          <button
            type="button"
            onClick={onUploadClick}
            className="h-11 px-5 rounded-xl bg-gradient-to-r from-[#1865F2] to-blue-600 hover:from-blue-600 hover:to-[#1865F2] text-white font-bold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-blue-500/25 active:scale-[0.98]"
          >
            <div className="w-6 h-6 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
              <Upload className="w-3.5 h-3.5 stroke-[2.5] text-white" />
            </div>
            <span>Upload File</span>
          </button>

          {/* Enhanced Sort By Dropdown */}
          {onSortChange && (
            <div className="relative shrink-0" ref={sortDropdownRef}>
              <button
                type="button"
                onClick={() => setIsSortOpen((prev) => !prev)}
                className={`h-11 px-3.5 rounded-xl bg-white border text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow-2xs select-none ${
                  isSortOpen
                    ? 'border-[#1865F2] ring-2 ring-[#1865F2]/20 text-[#1865F2] shadow-xs'
                    : 'border-slate-200/90 text-slate-700 hover:border-slate-300 hover:text-slate-900 hover:bg-slate-50/50'
                }`}
                title="Sort items"
              >
                <div className="w-6 h-6 rounded-lg bg-blue-50 text-[#1865F2] flex items-center justify-center shrink-0">
                  <ArrowUpDown className="w-3.5 h-3.5 stroke-[2.2]" />
                </div>
                <div className="flex flex-col text-left leading-tight">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Sort by</span>
                  <span className="text-xs font-extrabold text-slate-800 tracking-tight">
                    {currentSortLabel}
                  </span>
                </div>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ml-1 shrink-0 ${
                    isSortOpen ? 'rotate-180 text-[#1865F2]' : ''
                  }`}
                />
              </button>

              {/* Animated Floating Dropdown Menu */}
              <AnimatePresence>
                {isSortOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.96 }}
                    transition={{ duration: 0.14, ease: 'easeOut' }}
                    className="absolute right-0 top-full mt-1.5 w-52 bg-white rounded-2xl border border-slate-100 shadow-xl shadow-slate-900/10 py-1.5 z-50 overflow-hidden"
                  >
                    <div className="px-3 py-1.5 mb-1 border-b border-slate-100 flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                        Sort Options
                      </span>
                      <span className="text-[10px] font-semibold text-[#1865F2] bg-blue-50 px-1.5 py-0.5 rounded">
                        {currentSortLabel}
                      </span>
                    </div>

                    <div className="space-y-0.5 px-1">
                      {sortOptions.map((opt) => {
                        const isSelected = `${sortBy}-${sortOrder}` === opt.value;
                        const OptIcon = opt.icon;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              onSortChange(opt.field, opt.order);
                              setIsSortOpen(false);
                            }}
                            className={`w-full flex items-center justify-between px-3 py-2 text-xs rounded-xl font-medium transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-[#1865F2]/10 text-[#1865F2] font-bold shadow-2xs'
                                : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              <div
                                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                                  isSelected
                                    ? 'bg-[#1865F2] text-white shadow-xs'
                                    : 'bg-slate-100 text-slate-500'
                                }`}
                              >
                                <OptIcon className="w-3.5 h-3.5 stroke-[2]" />
                              </div>
                              <span className="tracking-tight">{opt.label}</span>
                            </div>
                            {isSelected && (
                              <Check className="w-4 h-4 text-[#1865F2] stroke-[2.5] shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* Grid / List Layout Switcher */}
          {onViewModeChange && (
            <div className="flex items-center bg-slate-100/90 p-1 rounded-xl border border-slate-200/60 shrink-0 h-11">
              <button
                type="button"
                onClick={() => onViewModeChange('grid')}
                className={`p-2 rounded-lg transition-all cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-white text-[#1865F2] shadow-xs font-semibold'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
                title="Grid View"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onViewModeChange('list')}
                className={`p-2 rounded-lg transition-all cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-white text-[#1865F2] shadow-xs font-semibold'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
                title="List View"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Upload Progress Indicator */}
      {uploadProgress !== null && (
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl flex items-center justify-between text-xs font-bold text-[#1865F2] shadow-xs animate-pulse">
          <span>Uploading file... {uploadProgress}%</span>
          <div className="w-32 h-1.5 bg-blue-200 rounded-full overflow-hidden">
            <div className="h-full bg-[#1865F2] transition-all" style={{ width: `${uploadProgress}%` }} />
          </div>
        </div>
      )}

      {/* Address & Breadcrumbs Bar */}
      <div
        className="flex items-center justify-between bg-white px-4 py-2.5 rounded-2xl shadow-xs text-xs"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-1.5 flex-wrap min-w-0">
          <div className="flex items-center gap-1.5 text-slate-400 font-bold select-none shrink-0 pl-1">
            <Laptop className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-[11px] font-extrabold tracking-wider uppercase text-slate-400">Drive</span>
            <span className="text-slate-300 font-bold">›</span>
          </div>

          <button
            type="button"
            onClick={() => onNavigateToFolder(null)}
            className={`flex items-center gap-1.5 py-1 px-2 rounded-lg transition-all cursor-pointer ${
              currentFolderId === null
                ? 'text-[#1865F2] font-black'
                : 'text-slate-600 font-bold hover:text-[#1865F2] hover:bg-slate-50'
            }`}
          >
            <FolderOpen className="w-3.5 h-3.5 text-[#1865F2] shrink-0" />
            <span className="truncate">{campusDisplayName}</span>
          </button>

          {breadcrumbTrail.map((folder, idx) => {
            const folderName = (folder.name || folder.folder_name || folder.title || '').trim();
            const folderId = folder.id || folder.folder_id;

            if (!folderName) return null;
            const lower = folderName.toLowerCase();
            if (
              lower === campusDisplayName.toLowerCase() ||
              lower === 'root' ||
              lower === 'drive'
            ) {
              return null;
            }

            return (
              <React.Fragment key={folderId || `bc-${idx}`}>
                <span className="text-slate-300 font-bold select-none">›</span>
                <button
                  type="button"
                  onClick={() => onNavigateToFolder(folderId, folderName)}
                  className={`flex items-center gap-1.5 py-1 px-2 rounded-lg transition-all cursor-pointer truncate max-w-[200px] ${
                    String(currentFolderId) === String(folderId)
                      ? 'text-[#1865F2] font-black'
                      : 'text-slate-600 font-bold hover:text-[#1865F2] hover:bg-slate-50'
                  }`}
                  title={folderName}
                >
                  <FolderOpen className="w-3.5 h-3.5 text-[#1865F2] shrink-0" />
                  <span className="truncate">{folderName}</span>
                </button>
              </React.Fragment>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Multiple Select Toggle Button */}
          {totalVisibleItems > 0 && !hasSearchResults && (
            <button
              type="button"
              onClick={onToggleSelectionMode}
              className={`text-xs font-semibold flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition-all cursor-pointer shadow-2xs ${
                isSelectionMode || selectedCount > 0
                  ? 'bg-[#1865F2] text-white font-bold shadow-blue-500/20'
                  : 'text-slate-600 hover:text-[#1865F2] hover:bg-slate-50 border border-slate-200/80 bg-white'
              }`}
              title={isSelectionMode || selectedCount > 0 ? 'Exit Multiple Select Mode' : 'Select Multiple Files or Folders'}
            >
              {isSelectionMode || selectedCount > 0 ? (
                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
              ) : (
                <CheckSquare className="w-3.5 h-3.5 text-[#1865F2]" />
              )}
              <span>
                {isSelectionMode || selectedCount > 0
                  ? selectedCount > 0
                    ? `Done (${selectedCount})`
                    : 'Done'
                  : 'Multiple Select'}
              </span>
            </button>
          )}

          {/* Select All Toggle Button (Only visible in Multiple Select Mode) */}
          {(isSelectionMode || selectedCount > 0) && totalVisibleItems > 0 && !hasSearchResults && (
            <button
              type="button"
              onClick={onToggleSelectAll}
              className="text-xs font-bold text-[#1865F2] hover:text-blue-700 bg-blue-50 hover:bg-blue-100/80 flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition-all cursor-pointer shadow-2xs border border-blue-200/50"
              title="Select / Deselect All visible items"
            >
              {selectedCount > 0 && selectedCount === totalVisibleItems ? (
                <CheckSquare className="w-4 h-4 text-[#1865F2]" />
              ) : (
                <Square className="w-4 h-4 text-[#1865F2]/70" />
              )}
              <span>
                {selectedCount > 0 && selectedCount === totalVisibleItems
                  ? 'Deselect All'
                  : 'Select All'}
              </span>
            </button>
          )}

          {currentFolderId && (
            <button
              type="button"
              onClick={() => {
                if (breadcrumbTrail.length >= 2) {
                  const parent = breadcrumbTrail[breadcrumbTrail.length - 2];
                  onNavigateToFolder(parent.id || null, parent.name || null);
                } else {
                  onNavigateToFolder(null);
                }
              }}
              className="text-xs font-bold text-slate-600 hover:text-slate-900 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 transition-all cursor-pointer shadow-2xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Up one level</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
