import { forwardRef } from 'react';
import { cn } from '../../utils/cn';

export const Skeleton = forwardRef(({
  className = '',
  variant = 'default',
  ...props
}, ref) => {
  const variants = {
    default: 'animate-pulse bg-gray-200',
    circular: 'animate-pulse rounded-full bg-gray-200',
    text: 'animate-pulse h-4 bg-gray-200 rounded',
  };

  return (
    <div
      ref={ref}
      className={cn(variants[variant], className)}
      {...props}
    />
  );
});

Skeleton.displayName = 'Skeleton';

export function SkeletonCard() {
  return (
    <div className="p-6 bg-white rounded-2xl shadow-soft">
      <div className="flex items-center gap-4 mb-4">
        <Skeleton variant="circular" className="w-12 h-12" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-3 w-1/4" />
        </div>
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4" />
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-4 w-3/5" />
      </div>
    </div>
  );
}

export function SkeletonTable({ rows = 5, cols = 4 }) {
  return (
    <div className="space-y-3">
      <div className="flex gap-4">
        {Array.from({ length: cols }).map((_, i) => (
          <Skeleton key={i} className="h-4 flex-1" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-4">
          {Array.from({ length: cols }).map((_, j) => (
            <Skeleton key={j} className="h-8 flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}
