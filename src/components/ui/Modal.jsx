import { forwardRef } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';

export const Modal = forwardRef(({
  children,
  open,
  isOpen,
  onClose,
  title,
  subtitle,
  icon: TitleIcon,
  headerRight,
  footer,
  noPadding = false,
  size = 'md',
  className = '',
  contentClassName = '',
  closable = true,
  zIndex = 100,
  ...props
}, ref) => {
  const sizes = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
    '2xl': 'max-w-5xl',
    '3xl': 'max-w-6xl',
    full: 'max-w-[97vw] w-[97vw] sm:max-w-[97vw]',
  };

  const isModalOpen = open !== undefined ? open : isOpen;

  if (!isModalOpen) return null;

  return createPortal(
    <motion.div
      ref={ref}
      style={{ zIndex }}
      className={`fixed inset-0 flex items-center justify-center ${size === 'full' ? 'p-2 sm:p-3' : 'p-4 sm:p-6'}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={(e) => {
        if (e.target === e.currentTarget && closable) {
          onClose?.();
        }
      }}
    >
      {/* Backdrop */}
      <motion.div
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-md"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      />

      {/* Modal Panel */}
      <motion.div
        className={`
          relative w-full overflow-hidden flex flex-col
          ${size === 'full' ? `rounded-[24px] max-h-[96vh] ${className.includes('h-') ? '' : 'h-auto'}` : 'rounded-[24px] max-h-[90vh] sm:max-h-[90vh]'}
          bg-gradient-to-b from-white to-slate-50/80
          shadow-[0_32px_64px_-16px_rgba(16,42,67,0.25),0_0_0_1px_rgba(16,42,67,0.04)]
          ${sizes[size]}
          ${className}
        `}
        initial={{ scale: 0.96, opacity: 0, y: 30 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.96, opacity: 0, y: 30 }}
        transition={{ type: 'spring', damping: 28, stiffness: 380 }}
        onClick={(e) => e.stopPropagation()}
        {...props}
      >
        {/* Header */}
        {title && (
          <div className="sticky top-0 z-10 bg-gradient-to-b from-white via-white to-white/95 backdrop-blur-xl shrink-0 rounded-t-[24px]">
            {/* Decorative gradient line at top */}
            <div className="h-[2px] bg-gradient-to-r from-transparent via-[#1865F2]/40 to-transparent" />
            
            <div className="flex items-center justify-between px-5 sm:px-7 pt-5 pb-4">
              <div className={`flex gap-3.5 ${subtitle ? 'items-start' : 'items-center'}`}>
                {TitleIcon && (
                  <div className={`w-10 h-10 rounded-2xl bg-[#1865F2]/8 border border-[#1865F2]/20 flex items-center justify-center shadow-[0_1px_2px_rgba(24,101,242,0.04)] shrink-0 ${subtitle ? 'mt-0.5' : ''}`}>
                    <TitleIcon className="w-5 h-5 text-[#1865F2] stroke-[2.5]" />
                  </div>
                )}
                <div>
                  <h3 className="text-[17px] sm:text-lg font-bold text-slate-900 tracking-tight leading-tight">{title}</h3>
                  {subtitle && (
                    <p className="text-[12px] text-slate-400 font-medium mt-0.5">{subtitle}</p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-4.5 shrink-0 self-center">
                {headerRight && <div className="flex items-center">{headerRight}</div>}
                {closable && (
                  <button
                    onClick={onClose}
                    className="p-1.5 -mr-1 hover:bg-slate-100 rounded-xl transition-all duration-200 group"
                  >
                    <X className="w-4.5 h-4.5 text-slate-400 group-hover:text-slate-600 transition-colors" />
                  </button>
                )}
              </div>
            </div>
            
            {/* Subtle separator */}
            <div className="h-px bg-gradient-to-r from-transparent via-slate-200/80 to-transparent mx-5 sm:mx-7" />
          </div>
        )}

        {/* Content */}
        <div
          className={
            contentClassName ||
            `${noPadding ? '' : 'pt-5 px-5 pb-5 sm:px-7 sm:pt-6 sm:pb-6'} flex-1 overflow-y-auto ${
              size === 'full'
                ? 'max-h-[calc(95vh-40px)]'
                : !title && !footer
                ? 'max-h-[90vh]'
                : 'max-h-[calc(90vh-130px)] sm:max-h-[calc(90vh-130px)]'
            } custom-scrollbar`
          }
        >
          {children}
        </div>
        
        {/* Footer */}
        {footer && (
          <div className="sticky bottom-0 z-10 bg-white border-t border-slate-100/60 px-5 sm:px-7 py-4 flex items-center justify-end shrink-0">
            {footer}
          </div>
        )}
      </motion.div>
    </motion.div>,
    document.body
  );
});

Modal.displayName = 'Modal';
