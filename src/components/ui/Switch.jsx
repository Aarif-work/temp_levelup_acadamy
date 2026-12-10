import { forwardRef } from 'react';
import { motion } from 'framer-motion';

export const Switch = forwardRef(({
  checked = false,
  onChange,
  disabled = false,
  className = '',
  ...props
}, ref) => {
  return (
    <div className={className}>
      <button
        ref={ref}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={onChange}
        className={`
          relative inline-flex h-6 w-11 items-center rounded-full transition-colors
          ${checked ? 'bg-primary' : 'bg-gray-200'}
          ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
        `}
        {...props}
      >
        <motion.span
          initial={false}
          animate={{ x: checked ? 20 : 0 }}
          className="inline-block h-4 w-4 transform rounded-full bg-white transition"
        />
      </button>
    </div>
  );
});

Switch.displayName = 'Switch';
