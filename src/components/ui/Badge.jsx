import { forwardRef } from 'react';
import { motion } from 'framer-motion';

const variants = {
  default: 'bg-gray-100 text-gray-800',
  primary: 'bg-primary text-white',
  secondary: 'bg-secondary text-white',
  accent: 'bg-accent text-white',
  success: 'bg-green-100 text-green-800',
  warning: 'bg-yellow-100 text-yellow-800',
  danger: 'bg-red-100 text-red-800',
  outline: 'border border-gray-300 text-gray-700',
};

const sizes = {
  sm: 'px-2 py-1 text-xs',
  md: 'px-3 py-1.5 text-sm',
  lg: 'px-4 py-2 text-sm',
};

export const Badge = forwardRef(({
  children,
  variant = 'default',
  size = 'md',
  rounded = false,
  className = '',
  ...props
}, ref) => {
  const isCircle = children === '✓';
  const pillClass = rounded || isCircle ? 'rounded-full' : 'rounded-xl';

  return (
    <motion.span
      ref={ref}
      className={`
        inline-flex items-center font-medium
        ${variants[variant]} ${sizes[size]} ${pillClass} ${className}
      `}
      {...props}
    >
      {children}
    </motion.span>
  );
});

Badge.displayName = 'Badge';
