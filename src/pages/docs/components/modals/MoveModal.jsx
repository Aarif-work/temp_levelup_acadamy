
import {
  Folder,
  FolderInput,
  ArrowLeft,
  ChevronRight,
  RotateCcw,
  Loader2,
} from 'lucide-react';
import { Modal } from '../../../../components/ui/Modal';
import PremiumFolderIcon from '../icons/PremiumFolderIcon';

export default function MoveModal({
  isOpen,
  onClose,
  items = [],
  targetFolderId,
  breadcrumbs = [],
  folders = [],
  isLoadingFolders = false,
  isMoving = false,
  campusDisplayName = 'Campus',
  onSelectFolder,
  onNavigateUp,
  onResetToRoot,
  onConfirmMove,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Move ${items.length} ${items.length === 1 ? 'item' : 'items'}`}
      subtitle="Select a destination folder or move to root"
      icon={FolderInput}
      size="md"
    >
      <div className="space-y-4">
        <div className="p-3 bg-blue-50/60 border border-blue-100 rounded-2xl flex items-center justify-between text-xs font-medium">
          <div className="flex items-center gap-2 truncate">
            <span className="text-slate-400 font-semibold">Destination:</span>
            <span className="text-[#1865F2] font-bold truncate flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-lg border border-blue-100/80 shadow-2xs">
              <Folder className="w-3.5 h-3.5 text-[#1865F2]" />
              {targetFolderId
                ? breadcrumbs[breadcrumbs.length - 1]?.name || 'Selected Folder'
                : `${campusDisplayName} (Drive Root)`}
            </span>
          </div>
          {targetFolderId && (
            <button
              type="button"
              onClick={onNavigateUp}
              className="text-xs font-bold text-slate-700 hover:text-slate-900 flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200/90 shadow-2xs hover:bg-slate-50 transition-all cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3 h-3 text-slate-500" />
              <span>Up</span>
            </button>
          )}
        </div>

        <div className="max-h-60 overflow-y-auto border border-slate-200/80 rounded-2xl divide-y divide-slate-100 bg-white shadow-2xs">
          {isLoadingFolders ? (
            <div className="p-6 flex flex-col items-center justify-center gap-2 text-xs text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin text-[#1865F2]" />
              <span>Loading folders...</span>
            </div>
          ) : folders.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400">No subfolders here.</div>
          ) : (
            folders.map((f) => {
              const isSelectedMovingFolder = items.some(
                (item) => item.type === 'folder' && String(item.id) === String(f.id)
              );

              return (
                <div
                  key={f.id}
                  onClick={() => {
                    if (!isSelectedMovingFolder) {
                      onSelectFolder(f);
                    }
                  }}
                  className={`p-3 flex items-center justify-between transition-colors ${
                    isSelectedMovingFolder
                      ? 'opacity-40 bg-slate-50 cursor-not-allowed'
                      : 'hover:bg-blue-50/50 cursor-pointer'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <PremiumFolderIcon folderName={f.name} className="w-6 h-5 shrink-0" />
                    <span className="text-xs font-bold text-slate-700 truncate">{f.name}</span>
                  </div>
                  {isSelectedMovingFolder ? (
                    <span className="text-[10px] text-slate-400 font-medium bg-slate-100 px-2 py-0.5 rounded-md">(Self)</span>
                  ) : (
                    <span className="text-[11px] font-bold text-[#1865F2] flex items-center gap-0.5 hover:underline">
                      Open <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="flex justify-between items-center pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onResetToRoot}
            className="text-xs font-semibold text-slate-500 hover:text-[#1865F2] flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hover:bg-blue-50/70 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
            <span>Reset to Root</span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isMoving}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200/80 rounded-xl transition-all cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onConfirmMove}
              disabled={isMoving}
              className="px-4.5 py-2 text-xs font-bold text-white bg-[#1865F2] hover:bg-[#1557d0] active:scale-[0.98] rounded-xl shadow-[0_2px_8px_rgba(24,101,242,0.25)] hover:shadow-[0_4px_12px_rgba(24,101,242,0.35)] transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isMoving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Moving...</span>
                </>
              ) : (
                <>
                  <FolderInput className="w-3.5 h-3.5" />
                  <span>Move Here</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
