import { useState, useEffect, useCallback } from 'react';
import { WifiOff, RefreshCw, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { subscribeNetworkError } from '../../utils/networkError';

export default function NetworkErrorPopup() {
  const [visible, setVisible] = useState(false);

  const showPopup = useCallback(() => {
    setVisible(true);
  }, []);

  useEffect(() => {
    return subscribeNetworkError(showPopup);
  }, [showPopup]);

  // Also listen for browser offline event
  useEffect(() => {
    const handleOffline = () => setVisible(true);
    window.addEventListener('offline', handleOffline);
    return () => window.removeEventListener('offline', handleOffline);
  }, []);

  const handleRetry = () => {
    setVisible(false);
    window.location.reload();
  };

  const handleDismiss = () => {
    setVisible(false);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-[99999] flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 20 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="bg-white w-full max-w-sm rounded-3xl shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="relative px-6 pt-8 pb-5 text-center">
              <button
                type="button"
                onClick={handleDismiss}
                className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-slate-100 transition-colors text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="w-16 h-16 rounded-2xl bg-red-50 border border-red-100 flex items-center justify-center mx-auto mb-4 shadow-3xs">
                <WifiOff className="w-8 h-8 text-red-500" />
              </div>

              <h3 className="text-lg font-black text-slate-800">
                Network Error
              </h3>
              <p className="text-xs text-slate-500 mt-2 max-w-[260px] mx-auto leading-relaxed">
                Unable to connect to the server. Please check your internet connection and try again.
              </p>
            </div>

            {/* Actions */}
            <div className="px-6 pb-6 flex gap-3">
              <button
                type="button"
                onClick={handleDismiss}
                className="flex-1 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-all cursor-pointer"
              >
                Dismiss
              </button>
              <button
                type="button"
                onClick={handleRetry}
                className="flex-1 px-4 py-2.5 rounded-xl bg-[#1865F2] text-white text-xs font-bold hover:bg-[#1455D1] transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[0_4px_12px_rgba(24,101,242,0.3)]"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Retry
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
