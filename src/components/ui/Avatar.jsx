import { forwardRef } from 'react';

const sizes = {
  xs: 'w-6 h-6 text-xs',
  sm: 'w-8 h-8 text-sm',
  md: 'w-10 h-10 text-base',
  lg: 'w-12 h-12 text-lg',
  xl: 'w-16 h-16 text-xl',
  '2xl': 'w-20 h-20 text-2xl',
};

const initials = (name) => {
  if (!name) return '?';
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
};

export const Avatar = forwardRef(({
  src,
  alt = '',
  name,
  size = 'md',
  status,
  className = '',
  ...props
}, ref) => {
  const sizeClass = sizes[size];
  const isDicebear = src && src.includes('dicebear.com');
  const showImage = src && !isDicebear;

  return (
    <div ref={ref} className={`relative inline-flex ${className}`} {...props}>
      {showImage ? (
        <img
          src={src}
          alt={alt || name}
          className={`${sizeClass} rounded-full object-cover ring-2 ring-white`}
        />
      ) : (
        <div
          className={`
            ${sizeClass} rounded-full bg-primary/10 text-primary
            flex items-center justify-center font-medium
            ring-2 ring-white
          `}
        >
          {initials(name)}
        </div>
      )}
      {status && (
        <span
          className={`
            absolute bottom-0 right-0 w-3 h-3 rounded-full ring-2 ring-white
            ${status === 'online' ? 'bg-green-500' : ''}
            ${status === 'away' ? 'bg-yellow-500' : ''}
            ${status === 'offline' ? 'bg-gray-400' : ''}
          `}
        />
      )}
    </div>
  );
});

Avatar.displayName = 'Avatar';

export function AvatarGroup({ avatars, max = 4, size = 'sm' }) {
  const visible = avatars.slice(0, max);
  const remaining = avatars.length - max;

  return (
    <div className="flex -space-x-2">
      {visible.map((avatar, index) => (
        <Avatar
          key={index}
          src={avatar.src}
          name={avatar.name}
          size={size}
          className="ring-2 ring-white"
        />
      ))}
      {remaining > 0 && (
        <div
          className={`
            ${sizes[size]} rounded-full bg-gray-200 text-gray-600
            flex items-center justify-center text-xs font-medium
            ring-2 ring-white
          `}
        >
          +{remaining}
        </div>
      )}
    </div>
  );
}
