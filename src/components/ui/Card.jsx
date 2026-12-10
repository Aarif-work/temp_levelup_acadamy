import { forwardRef } from 'react';
import { motion } from 'framer-motion';

export const Card = forwardRef(({
  children,
  className = '',
  variant = 'default',
  hover = false,
  padding = 'p-6',
  ...props
}, ref) => {
  const cardClasses = `
    rounded-2xl bg-white border border-[#1865F2]/10
    ${variant === 'glass' ? 'glass-morphism' : ''}
    ${variant === 'bordered' ? 'border border-gray-200' : ''}
    ${hover ? 'hover-lift' : ''}
    ${padding}
    ${className}
  `;

  return (
    <motion.div
      ref={ref}
      className={cardClasses}
      style={{ boxShadow: '0 8px 32px rgba(24, 101, 242, 0.08)', ...props.style }}
      initial={hover ? { opacity: 0, y: 10 } : undefined}
      animate={hover ? { opacity: 1, y: 0 } : undefined}
      transition={hover ? { duration: 0.2 } : undefined}
      {...props}
    >
      {children}
    </motion.div>
  );
});

Card.displayName = 'Card';
