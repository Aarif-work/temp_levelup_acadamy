import {
  FolderOpen,
  MoreVertical,
  CheckSquare,
  Edit2,
  FolderInput,
  Trash2,
  Check,
  Folder,
} from 'lucide-react';
import PremiumFolderIcon from '../icons/PremiumFolderIcon';
import { formatUpdatedAgo } from '../../utils/docsUtils';

export default function FolderCard({
  folder,
  isSelected = false,
  isDragOver = false,
  isMenuOpen = false,
  isActive = false,
  isSelectionMode = false,
  itemsCount = 0,
  folderStats = null,
  onSelect,
  onClick,
  onDoubleClick,
  onDragStart,
  onDragOver,
  onDragLeave,
  onDrop,
  onToggleMenu,
  onOpen,
  onRename,
  onMove,
  onDelete,
}) {
  return (
    <div
      draggable
      onDragStart={(e) => onDragStart && onDragStart(e, folder)}
      onDragOver={(e) => onDragOver && onDragOver(e, folder.id)}
      onDragLeave={onDragLeave}
      onDrop={(e) => onDrop && onDrop(e, folder.id)}
      onClick={(e) => onClick && onClick(folder, e)}
      onDoubleClick={(e) => onDoubleClick && onDoubleClick(folder, e)}
      className={`rounded-2xl border transition-all duration-200 ease-out p-3.5 sm:p-4 flex flex-col justify-between items-center text-center relative cursor-pointer min-h-[160px] sm:min-h-[165px] group select-none ${
        isDragOver
          ? 'border-[#1865F2] ring-4 ring-[#1865F2]/20 bg-blue-50/50 scale-[1.02]'
          : isSelected
          ? 'border-[#1865F2] ring-1 ring-[#1865F2] bg-[#F0F6FF] shadow-[0_8px_20px_rgba(24,101,242,0.1)]'
          : isActive
          ? 'border-blue-300 bg-slate-50/60 shadow-xs'
          : 'bg-white border-slate-200/80 shadow-[0_2px_12px_rgba(0,0,0,0.02)] hover:-translate-y-1 hover:border-blue-200 hover:shadow-[0_12px_28px_rgba(24,101,242,0.08)]'
      }`}
    >
      {/* Top Row: Checkbox on left (only visible in selection mode or when selected), three-dot menu on right */}
      <div className="w-full flex items-center justify-between z-10 min-h-[20px]">
        {isSelectionMode || isSelected ? (
          <button
            type="button"
            onClick={(e) => onSelect && onSelect(folder, e)}
            className="p-0.5 rounded-md text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
            title={isSelected ? 'Deselect folder' : 'Select folder'}
          >
            {isSelected ? (
              <div className="w-4.5 h-4.5 rounded-md bg-[#1865F2] flex items-center justify-center text-white shadow-2xs">
                <Check className="w-3 h-3 stroke-[3]" />
              </div>
            ) : (
              <div className="w-4.5 h-4.5 rounded-md border-2 border-slate-300/90 hover:border-[#1865F2] bg-white transition-colors" />
            )}
          </button>
        ) : (
          <div className="w-4.5 h-4.5" />
        )}

        {!folder.isVirtualGroupAdminFolder && (
          <div className="relative">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleMenu && onToggleMenu(folder.id, e);
              }}
              className={`w-6 h-6 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
                isMenuOpen
                  ? 'text-[#1865F2] bg-blue-50'
                  : 'text-slate-400 group-hover:text-slate-600 hover:bg-slate-100'
              }`}
              title="Folder Actions"
            >
              <MoreVertical className="w-3.5 h-3.5" />
            </button>

            {/* Three-Dot Dropdown Menu for Folder */}
            {isMenuOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute right-0 top-full mt-1.5 w-44 bg-white rounded-2xl shadow-xl border border-slate-200 py-1.5 z-50 text-left animate-in fade-in zoom-in-95 duration-100"
              >
                <button
                  type="button"
                  onClick={() => onOpen && onOpen(folder)}
                  className="w-full px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
                >
                  <FolderOpen className="w-4 h-4 text-blue-500" />
                  <span>Open</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    onSelect && onSelect(folder, e);
                    onToggleMenu && onToggleMenu(null);
                  }}
                  className="w-full px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
                >
                  <CheckSquare className="w-4 h-4 text-blue-500" />
                  <span>Select</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRename && onRename(folder)}
                  className="w-full px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
                >
                  <Edit2 className="w-4 h-4 text-slate-500" />
                  <span>Rename</span>
                </button>
                <button
                  type="button"
                  onClick={() => onMove && onMove(folder)}
                  className="w-full px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
                >
                  <FolderInput className="w-4 h-4 text-amber-500" />
                  <span>Move to...</span>
                </button>
                <div className="h-px bg-slate-100 my-1" />
                <button
                  type="button"
                  onClick={(e) => onDelete && onDelete(folder, e)}
                  className="w-full px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4 text-rose-500" />
                  <span>Delete</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Center 3D Layered Folder Icon with Animation & Multi-Select Badge */}
      <div className="w-full flex items-center justify-center py-1.5 relative my-auto">
        <PremiumFolderIcon
          folderName={folder.name}
          isGroupAdmin={Boolean(folder.isVirtualGroupAdminFolder || folder.createdByRole === 'group_admin')}
          className="w-20 h-16 sm:w-[86px] sm:h-[70px] group-hover:scale-[1.03] transition-transform duration-200 ease-out"
        />

        {/* Floating Folder Count Badge on Multi-Select */}
        {isSelected && isSelectionMode && (
          <div className="absolute bottom-0 right-1 px-2 py-0.5 rounded-lg bg-white/95 backdrop-blur-xs border border-blue-100 shadow-md text-slate-700 text-[11px] font-black flex items-center gap-1 animate-in zoom-in-75 duration-150">
            <Folder className="w-3 h-3 text-[#1865F2]" />
            <span>{itemsCount || 1}</span>
          </div>
        )}
      </div>

      {/* Bottom Info: Centered Bold Title + Subtitle */}
      <div className="w-full pt-1 flex flex-col items-center text-center">
        <h4
          className="font-bold text-slate-900 text-xs sm:text-[13px] truncate w-full text-center group-hover:text-[#1865F2] transition-colors leading-snug"
          title={folder.name}
        >
          {folder.name}
        </h4>
        <p
          className="text-[11px] text-slate-400 font-medium truncate w-full mt-0.5 text-center flex items-center justify-center gap-1"
          title={
            folderStats && (folderStats.files_count !== undefined || folderStats.subfolder_count !== undefined)
              ? `${folderStats.files_count || 0} ${folderStats.files_count === 1 ? 'file' : 'files'}, ${folderStats.subfolder_count || 0} ${folderStats.subfolder_count === 1 ? 'subfolder' : 'subfolders'}`
              : undefined
          }
        >
          <span>
            {typeof itemsCount === 'number' && itemsCount > 0
              ? `${itemsCount} ${itemsCount === 1 ? 'item' : 'items'}`
              : folderStats && (folderStats.files_count > 0 || folderStats.subfolder_count > 0)
              ? `${(folderStats.files_count || 0) + (folderStats.subfolder_count || 0)} items`
              : 'Folder'}
          </span>
          <span className="text-slate-300">•</span>
          <span>{formatUpdatedAgo(folder.createdAt)}</span>
        </p>
      </div>
    </div>
  );
}
