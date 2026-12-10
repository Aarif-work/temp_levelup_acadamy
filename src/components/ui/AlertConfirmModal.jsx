import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, Info, CheckCircle2, XCircle, X } from 'lucide-react';
import { Button } from './Button';

export function AlertConfirmModal({
  open,
  title,
  message,
  type = 'confirm', // 'confirm' | 'alert' | 'error' | 'success'
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  onConfirm,
  onCancel,
  isDanger = false,
  isLoading = false
}) {
  if (!open) return null;

  const icons = {
    confirm: <AlertTriangle className={`w-6 h-6 ${isDanger ? 'text-red-500' : 'text-[#1865F2]'}`} />,
    alert: <Info className="w-6 h-6 text-[#1865F2]" />,
    error: <XCircle className="w-6 h-6 text-red-500" />,
    success: <CheckCircle2 className="w-6 h-6 text-emerald-500" />,
  };

  const gradientColors = isDanger
    ? 'from-red-500/10 via-red-500/5 to-transparent'
    : type === 'success'
    ? 'from-emerald-500/10 via-emerald-500/5 to-transparent'
    : 'from-[#1865F2]/10 via-[#1865F2]/5 to-transparent';

  const glowColors = isDanger
    ? 'bg-red-500/10 border-red-500/20 text-red-500'
    : type === 'success'
    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500'
    : 'bg-[#1865F2]/10 border-[#1865F2]/20 text-[#1865F2]';

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[150] flex items-end sm:items-center justify-center p-0 sm:p-4">
        {/* Backdrop Overlay */}
        <motion.div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onCancel}
        />

        {/* Modal Window */}
        <motion.div
          className="relative w-full max-w-md bg-white/80 backdrop-blur-2xl border border-white/80 shadow-[0_24px_50px_-12px_rgba(24,101,242,0.15)] rounded-t-3xl sm:rounded-3xl overflow-hidden z-10"
          initial={{ scale: 0.92, opacity: 0, y: 15 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.92, opacity: 0, y: 15 }}
          transition={{ type: 'spring', damping: 25, stiffness: 350 }}
        >
          {/* Subtle Top Decorative Gradient */}
          <div className={`absolute inset-x-0 top-0 h-32 bg-gradient-to-b ${gradientColors} pointer-events-none`} />

          {/* Close Button */}
          {type !== 'confirm' && (
            <button
              onClick={onCancel}
              className="absolute top-4 right-4 p-2 hover:bg-slate-100/60 rounded-xl transition-all text-slate-400 hover:text-slate-600"
            >
              <X className="w-4.5 h-4.5" />
            </button>
          )}

          {/* Content */}
          <div className="relative p-6 pt-8 text-center flex flex-col items-center">
            {/* Icon Wrapper */}
            <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center shadow-[0_8px_20px_rgba(0,0,0,0.02)] mb-4 ${glowColors}`}>
              {icons[type]}
            </div>

            {/* Title */}
            {title && (
              <h3 className="text-lg font-black text-slate-800 tracking-tight mb-2">
                {title}
              </h3>
            )}

            {/* Message */}
            <p className="text-[13px] font-semibold text-slate-500 leading-relaxed max-w-[280px]">
              {message}
            </p>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full mt-7">
              {type === 'confirm' ? (
                <>
                  <Button
                    variant="ghost"
                    type="button"
                    onClick={onCancel}
                    disabled={isLoading}
                    className="flex-1 py-3 text-[12px] font-extrabold border border-slate-200/80 hover:bg-slate-50 text-slate-500 rounded-2xl transition-all"
                  >
                    {cancelText}
                  </Button>
                  <Button
                    type="button"
                    onClick={onConfirm}
                    loading={isLoading}
                    disabled={isLoading}
                    className={`flex-1 py-3 text-[12px] font-extrabold text-white rounded-2xl shadow-lg transition-all duration-200 ${
                      isDanger
                        ? 'bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 shadow-red-500/25 hover:shadow-red-500/35'
                        : 'bg-gradient-to-r from-[#1865F2] to-blue-600 hover:from-blue-600 hover:to-blue-700 shadow-[#1865F2]/25 hover:shadow-[#1865F2]/35'
                    }`}
                  >
                    {confirmText}
                  </Button>
                </>
              ) : (
                <Button
                  type="button"
                  onClick={onCancel}
                  className="w-full py-3 text-[12px] font-extrabold text-white bg-gradient-to-r from-[#1865F2] to-blue-600 hover:from-blue-600 hover:to-blue-700 shadow-lg shadow-[#1865F2]/25 rounded-2xl transition-all"
                >
                  OK
                </Button>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
