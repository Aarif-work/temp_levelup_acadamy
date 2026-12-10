
import {
  Folder,
  Trash2,
  Clock,
  AlertTriangle,
  FileText,
  Loader2,
} from 'lucide-react';
import { Modal } from '../../../../components/ui/Modal';
import PremiumFolderIcon from '../icons/PremiumFolderIcon';

export default function DeleteConfirmModal({
  isOpen,
  onClose,
  type,
  targetName = '',
  items = [],
  cooldown = 0,
  isDeleting = false,
  onConfirmDelete,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (!isDeleting) {
          onClose();
        }
      }}
      size="sm"
    >
      <div className="space-y-4">
        {/* Header Icon + Title */}
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-rose-50 border border-rose-200/80 flex items-center justify-center text-rose-600 shadow-[0_2px_8px_rgba(244,63,94,0.12)] shrink-0">
            <Trash2 className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-bold text-slate-900 tracking-tight leading-snug">
              {type === 'folder'
                ? 'Delete Folder & Contents?'
                : type === 'bulk'
                ? `Delete ${items.length} Selected Items?`
                : 'Delete File?'}
            </h3>
            <p className="text-xs text-rose-600/90 font-medium mt-0.5">
              This action is permanent and cannot be undone.
            </p>
          </div>
        </div>

        {/* Item details preview */}
        <div className="p-3 bg-slate-50/90 border border-slate-200/70 rounded-2xl">
          {type === 'bulk' ? (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span>Selected items to be removed:</span>
                <span className="text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md text-[11px]">
                  {items.length} Total
                </span>
              </div>
              <div className="max-h-24 overflow-y-auto divide-y divide-slate-100 text-xs text-slate-600 pt-1">
                {items.slice(0, 4).map((item) => (
                  <div key={item.id} className="py-1 flex items-center gap-2 truncate">
                    {item.type === 'folder' ? (
                      <Folder className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    ) : (
                      <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    )}
                    <span className="truncate">{item.name}</span>
                  </div>
                ))}
                {items.length > 4 && (
                  <div className="pt-1 text-[11px] text-slate-400 font-medium">
                    + {items.length - 4} more items
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2.5 min-w-0">
              {type === 'folder' ? (
                <PremiumFolderIcon folderName={targetName} className="w-6 h-5 shrink-0" />
              ) : (
                <div className="w-7 h-7 rounded-lg bg-white border border-slate-200/80 flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4 text-slate-500" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-800 truncate">{targetName}</p>
                <p className="text-[11px] text-slate-400">
                  {type === 'folder' ? 'Folder and all its files' : 'Document file'}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Warning Message */}
        <p className="text-xs text-slate-500 leading-relaxed">
          {type === 'folder'
            ? 'Are you sure you want to permanently delete this folder? All contained subfolders and documents will also be immediately deleted.'
            : type === 'bulk'
            ? 'Are you sure you want to permanently remove these files and folders from your campus drive?'
            : 'Are you sure you want to permanently delete this file from your campus drive?'}
        </p>

        {/* 3-Second Cooldown Card */}
        {cooldown > 0 ? (
          <div className="p-3 rounded-2xl bg-amber-50/80 border border-amber-200/60 flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs font-semibold text-amber-800">
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-600 animate-spin" style={{ animationDuration: '3s' }} />
                Safety Cooldown Active
              </span>
              <span className="font-bold text-amber-700 bg-amber-100/80 px-2 py-0.5 rounded-md text-[11px]">
                Unlocks in {cooldown}s
              </span>
            </div>
            <div className="w-full bg-amber-200/60 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-amber-500 h-full rounded-full transition-all duration-1000 ease-linear"
                style={{ width: `${((3 - cooldown) / 3) * 100}%` }}
              />
            </div>
          </div>
        ) : (
          <div className="p-2.5 rounded-2xl bg-rose-50/60 border border-rose-200/60 flex items-center gap-2 text-xs font-medium text-rose-700 animate-in fade-in duration-200">
            <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
            <span>Safety lock released. Click Delete to confirm.</span>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
          <button
            type="button"
            disabled={isDeleting}
            onClick={onClose}
            className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200/80 rounded-xl transition-all cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={cooldown > 0 || isDeleting}
            onClick={onConfirmDelete}
            className={`px-5 py-2.5 text-xs font-bold rounded-xl transition-all flex items-center gap-2 ${
              cooldown > 0
                ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed opacity-75'
                : 'bg-rose-600 hover:bg-rose-700 text-white shadow-[0_2px_10px_rgba(225,29,72,0.3)] hover:shadow-[0_4px_14px_rgba(225,29,72,0.4)] active:scale-[0.98] cursor-pointer'
            } disabled:cursor-not-allowed`}
          >
            {isDeleting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Deleting...</span>
              </>
            ) : cooldown > 0 ? (
              <>
                <Clock className="w-3.5 h-3.5" />
                <span>Delete ({cooldown}s)</span>
              </>
            ) : (
              <>
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Permanently</span>
              </>
            )}
          </button>
        </div>
      </div>
    </Modal>
  );
}
