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

export default function FolderTableRow({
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
    <tr
      draggable
      onDragStart={(e) => onDragStart && onDragStart(e, folder)}
      onDragOver={(e) => onDragOver && onDragOver(e, folder.id)}
      onDragLeave={onDragLeave}
      onDrop={(e) => onDrop && onDrop(e, folder.id)}
      onClick={(e) => onClick && onClick(folder, e)}
      onDoubleClick={(e) => onDoubleClick && onDoubleClick(folder, e)}
      className={`group transition-colors duration-150 cursor-pointer select-none border-b border-gray-100 ${
        isDragOver
          ? 'bg-blue-50/70'
          : isSelected
          ? 'bg-[#F0F6FF]'
          : isActive
          ? 'bg-slate-50/90'
          : 'hover:bg-slate-50/70'
      }`}
    >
      {/* Checkbox column */}
      <td className="py-3 px-4 w-10 text-center" onClick={(e) => e.stopPropagation()}>
        {isSelectionMode || isSelected ? (
          <button
            type="button"
            onClick={(e) => onSelect && onSelect(folder, e)}
            className="p-1 rounded-md text-slate-400 hover:text-slate-700 transition-colors cursor-pointer inline-flex items-center justify-center"
            title={isSelected ? 'Deselect folder' : 'Select folder'}
          >
            {isSelected ? (
              <div className="w-4.5 h-4.5 rounded-md bg-[#1865F2] flex items-center justify-center text-white shadow-2xs">
                <Check className="w-3 h-3 stroke-[3]" />
              </div>
            ) : (
              <div className="w-4.5 h-4.5 rounded-md border-2 border-slate-300 hover:border-[#1865F2] bg-white transition-colors" />
            )}
          </button>
        ) : (
          <div className="w-4.5 h-4.5 mx-auto" />
        )}
      </td>

      {/* Name Column with Premium 3D Folder Icon */}
      <td className="py-3 px-4 min-w-[240px]">
        <div className="flex items-center gap-3">
          <div className="shrink-0 flex items-center justify-center w-8 h-8">
            <PremiumFolderIcon
              folderName={folder.name}
              isGroupAdmin={Boolean(folder.isVirtualGroupAdminFolder || folder.createdByRole === 'group_admin')}
              className="w-8 h-7 drop-shadow-xs"
            />
          </div>
          <div className="min-w-0">
            <span
              className="font-bold text-xs sm:text-[13px] text-slate-800 group-hover:text-[#1865F2] transition-colors truncate block"
              title={folder.name}
            >
              {folder.name}
            </span>
          </div>
        </div>
      </td>

      {/* Type Badge */}
      <td className="py-3 px-4 whitespace-nowrap">
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-extrabold uppercase tracking-wider bg-blue-50 text-[#1865F2] border border-blue-100 shadow-2xs">
          <Folder className="w-3 h-3" />
          <span>Folder</span>
        </span>
      </td>

      {/* Size / Items */}
      <td className="py-3 px-4 text-xs font-semibold text-slate-600 whitespace-nowrap">
        {typeof itemsCount === 'number' && itemsCount > 0
          ? `${itemsCount} ${itemsCount === 1 ? 'item' : 'items'}`
          : folderStats && (folderStats.files_count > 0 || folderStats.subfolder_count > 0)
          ? `${(folderStats.files_count || 0) + (folderStats.subfolder_count || 0)} items`
          : '—'}
      </td>

      {/* Owner / Location */}
      <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
        <span className="px-2 py-0.5 rounded-md bg-slate-100/80 text-[11px] font-semibold text-slate-600">
          {folder.isVirtualGroupAdminFolder ? 'Admin Drive' : folder.ownerName || 'Drive'}
        </span>
      </td>

      {/* Modified Date */}
      <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap font-medium">
        {formatUpdatedAgo(folder.createdAt)}
      </td>

      {/* Actions Menu */}
      <td className="py-3 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
        {!folder.isVirtualGroupAdminFolder ? (
          <div className="relative inline-block text-left">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleMenu && onToggleMenu(folder.id, e);
              }}
              className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                isMenuOpen
                  ? 'text-[#1865F2] bg-blue-50'
                  : 'text-slate-400 group-hover:text-slate-600 hover:bg-slate-100'
              }`}
              title="Folder Actions"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {/* Dropdown Menu */}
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
        ) : (
          <div className="w-8 h-8 inline-block" />
        )}
      </td>
    </tr>
  );
}
