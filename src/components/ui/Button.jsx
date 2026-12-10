import { forwardRef } from 'react';
import { motion } from 'framer-motion';

const variants = {
  primary: 'bg-[#1865F2]/8 text-[#1865F2] hover:bg-[#1865F2]/12 border border-[#1865F2]/20 shadow-[0_1px_2px_rgba(24,101,242,0.04)] font-bold',
  secondary: 'bg-secondary text-white hover:bg-secondary/90',
  accent: 'bg-[#1865F2]/8 text-[#1865F2] hover:bg-[#1865F2]/12 border border-[#1865F2]/20 shadow-[0_1px_2px_rgba(24,101,242,0.04)] font-bold',
  outline: 'border-2 border-primary text-primary hover:bg-primary hover:text-white',
  ghost: 'text-gray-600 hover:bg-gray-100',
  danger: 'bg-red-500/8 text-red-600 hover:bg-red-500/12 border border-red-500/20 font-bold',
  success: 'bg-emerald-500/8 text-emerald-600 hover:bg-emerald-500/12 border border-emerald-500/20 font-bold',
  warning: 'bg-orange-500/8 text-orange-600 hover:bg-orange-500/12 border border-orange-500/20 font-bold',
};

const sizes = {
  sm: 'px-2.5 py-1 h-9 text-[11px]',
  md: 'px-4 py-2 h-11 text-xs',
  lg: 'px-6 py-2.5 h-12 text-sm',
};

export const Button = forwardRef(({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  disabled = false,
  loading = false,
  isLoading = false,
  icon: Icon,
  ...props
}, ref) => {
  const isSpecialVariant = ['primary', 'accent', 'danger', 'success', 'warning'].includes(variant);
  const hasCustomRounded = className.includes('rounded-');
  const isCurrentlyLoading = loading || isLoading;

  return (
    <motion.button
      ref={ref}
      whileTap={{ scale: 0.98 }}
      disabled={disabled || isCurrentlyLoading}
      className={`
        inline-flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer
        disabled:opacity-50 disabled:cursor-not-allowed
        ${hasCustomRounded ? '' : 'rounded-xl'}
        ${variants[variant]} ${sizes[size]} ${className}
      `}
      {...props}
    >
      {isCurrentlyLoading ? (
        <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      ) : Icon && (
        isSpecialVariant ? (
          <div className="w-7 h-7 rounded-full bg-white flex items-center justify-center shadow-xs text-inherit shrink-0">
            <Icon className="w-4 h-4 stroke-[3]" />
          </div>
        ) : (
          <Icon className="w-4 h-4" />
        )
      )}
      <span className={Icon && isSpecialVariant ? 'pr-1 font-bold' : ''}>{children}</span>
    </motion.button>
  );
});

Button.displayName = 'Button';
