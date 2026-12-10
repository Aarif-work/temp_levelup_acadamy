import { useState, useEffect, useRef, forwardRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check, Lock, Search } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export const Select = forwardRef(({
  label,
  error,
  options = [],
  placeholder = 'Select an option',
  className = '',
  buttonClassName = '',
  menuClassName = '',
  value,
  onChange,
  name,
  size = 'md',
  icon: Icon,
  direction = 'down',
  disabled = false,
  searchable = false,
  portal = false,
  closeOnScroll = true,
  ...props
}, ref) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedValue, setSelectedValue] = useState(value || props.defaultValue || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [openDirection, setOpenDirection] = useState(direction);
  const [coords, setCoords] = useState(null);
  const containerRef = useRef(null);
  const internalButtonRef = useRef(null);
  const menuRef = useRef(null);

  const setButtonRefs = (el) => {
    internalButtonRef.current = el;
    if (typeof ref === 'function') {
      ref(el);
    } else if (ref) {
      ref.current = el;
    }
  };

  const calculatePlacement = useCallback(() => {
    const el = internalButtonRef.current || containerRef.current;
    if (!el) return { openUp: direction === 'up', top: undefined, left: 0, width: 200, maxHeight: 240 };
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUp = direction === 'up' || (direction !== 'down' && spaceBelow < 220 && spaceAbove > spaceBelow);
    const maxHeight = Math.max(120, Math.min(280, openUp ? spaceAbove - 20 : spaceBelow - 20));

    return {
      openUp,
      anchorTop: rect.top,
      anchorBottom: rect.bottom,
      top: rect.bottom + 6,
      left: Math.max(8, Math.min(rect.left, window.innerWidth - rect.width - 8)),
      width: rect.width,
      maxHeight
    };
  }, [direction]);

  useEffect(() => {
    if (value !== undefined) {
      setSelectedValue(value);
    }
  }, [value]);

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (event) => {
      const isInsideContainer = containerRef.current && containerRef.current.contains(event.target);
      const isInsideMenu = menuRef.current && menuRef.current.contains(event.target);
      if (!isInsideContainer && !isInsideMenu) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Handle scrolling: if user scrolls outside the menu, auto-close smoothly
  useEffect(() => {
    if (!isOpen) {
      setSearchQuery('');
      return;
    }

    const placement = calculatePlacement();
    setOpenDirection(placement.openUp ? 'up' : 'down');
    if (portal) {
      setCoords(placement);
    }

    const handleScroll = (event) => {
      // If the scroll happened inside the dropdown menu list itself (scrolling options), do NOT close
      if (menuRef.current && menuRef.current.contains(event.target)) {
        return;
      }
      if (closeOnScroll) {
        setIsOpen(false);
      } else if (portal) {
        setCoords(calculatePlacement());
      }
    };

    const handleResize = () => {
      setIsOpen(false);
    };

    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', handleResize);
    };
  }, [isOpen, portal, closeOnScroll, calculatePlacement]);

  const selectedOption = options.find(opt => String(opt.value) === String(selectedValue));

  const filteredOptions = searchable 
    ? options.filter(opt => opt.isHeader || opt.label.toLowerCase().includes(searchQuery.toLowerCase()))
    : options;

  const handleSelect = (optValue) => {
    setIsOpen(false);
    setSelectedValue(optValue);
    if (onChange) {
      onChange({ target: { name, value: optValue } });
    }
  };

  const handleToggle = () => {
    if (disabled) return;
    if (!isOpen) {
      const placement = calculatePlacement();
      setOpenDirection(placement.openUp ? 'up' : 'down');
      if (portal) {
        setCoords(placement);
      }
      setIsOpen(true);
    } else {
      setIsOpen(false);
    }
  };

  const isUp = openDirection === 'up';

  const menuContent = (
    <motion.div
      key="select-dropdown-menu"
      ref={menuRef}
      initial={{ opacity: 0, y: isUp ? -4 : 4, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: isUp ? -4 : 4, scale: 0.98 }}
      transition={{ duration: 0.12, ease: "easeOut" }}
      style={portal && coords ? {
        position: 'fixed',
        ...(coords.openUp
          ? { bottom: `${Math.max(8, window.innerHeight - coords.anchorTop + 6)}px` }
          : { top: `${coords.top}px` }
        ),
        left: `${coords.left}px`,
        width: `${coords.width}px`,
        maxHeight: `${coords.maxHeight}px`,
        zIndex: 999999,
      } : undefined}
      className={`
        ${portal ? 'fixed z-[999999] shadow-2xl' : `absolute z-50 w-full min-w-full shadow-xl max-h-60 ${isUp ? 'bottom-full mb-1.5' : 'top-full mt-1.5'}`}
        bg-white rounded-xl border border-slate-200/90 py-1.5 overflow-y-auto focus:outline-none custom-scrollbar
        ${menuClassName}
      `}
    >
      {searchable && (
        <div className="sticky top-0 z-10 bg-white px-2 pt-1.5 pb-1.5 border-b border-slate-100 -mt-1.5 mb-1 rounded-t-xl">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              autoFocus
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1865F2]/20 focus:border-[#1865F2] focus:bg-white text-slate-700 placeholder-slate-400 transition-all font-medium"
              placeholder="Search options..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}
      {filteredOptions.length > 0 ? (
        filteredOptions.map((option) => {
          if (option.isHeader) {
            return (
              <div
                key={option.value || option.label}
                className="px-3 py-1 text-[10px] font-black text-slate-400 uppercase tracking-wider select-none pointer-events-none mt-1.5 first:mt-0 mb-0.5 bg-slate-50/80"
              >
                {option.label}
              </div>
            );
          }
          const isSelected = String(option.value) === String(selectedValue);
          const isDisabled = option.disabled;
          return (
            <div
              key={option.value}
              onClick={() => {
                if (!isDisabled) {
                  handleSelect(option.value);
                }
              }}
              className={`
                flex items-center justify-between transition-colors duration-120 cursor-pointer mx-1 rounded-lg px-3 py-2 text-xs font-semibold mb-0.5
                ${isDisabled
                  ? 'bg-slate-50/50 text-slate-400 cursor-not-allowed'
                  : isSelected
                    ? 'bg-[#1865F2]/10 text-[#1865F2] font-bold'
                    : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                }
              `}
            >
              <span className="truncate leading-snug">{option.label}</span>
              {isDisabled ? (
                <Lock className="w-3.5 h-3.5 text-slate-350 shrink-0 ml-2" />
              ) : isSelected ? (
                <Check className="w-4 h-4 text-[#1865F2] stroke-[2.5] shrink-0 ml-2" />
              ) : null}
            </div>
          );
        })
      ) : (
        <div className="px-4 py-3 text-xs text-slate-400 italic text-center font-medium">No options available</div>
      )}
    </motion.div>
  );

  return (
    <div className={`w-full relative ${className}`} ref={containerRef}>
      <input type="hidden" name={name} value={selectedValue} />
      {label && (
        <label className="block text-sm font-bold text-slate-700 mb-1.5 tracking-tight">
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#1865F2] z-10">
            <Icon className="w-4.5 h-4.5 stroke-[2]" />
          </div>
        )}
        <button
          ref={setButtonRefs}
          type="button"
          onClick={handleToggle}
          disabled={disabled}
          className={`
            w-full rounded-xl border bg-white flex items-center justify-between text-left font-semibold
            transition-all duration-200 shadow-2xs hover:shadow-xs
            focus:outline-none focus:ring-2 focus:ring-[#1865F2]/20 focus:border-[#1865F2]
            ${disabled ? 'cursor-not-allowed opacity-60 bg-slate-50' : 'cursor-pointer'}
            ${size === 'sm' ? 'px-3 py-1.5 text-xs h-9' : 'px-3.5 py-2.5 text-xs h-11'}
            ${Icon ? 'pl-10' : ''}
            ${error ? 'border-red-500 focus:ring-red-500/20' : isOpen ? 'border-[#1865F2] ring-2 ring-[#1865F2]/20' : 'border-slate-200 hover:border-slate-350'}
            ${buttonClassName}
          `}
          {...props}
        >
          <span className={`truncate mr-1 ${selectedOption && selectedOption.value !== '' ? 'text-slate-800 font-bold' : 'text-slate-400 font-medium'}`}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          <motion.div
            animate={{ rotate: isOpen ? 180 : 0 }}
            transition={{ duration: 0.18, ease: "easeInOut" }}
            className="flex items-center shrink-0 ml-1.5"
          >
            <ChevronDown className="w-4 h-4 text-slate-400" />
          </motion.div>
        </button>

        {portal ? (
          typeof document !== 'undefined' ? (
            createPortal(
              <AnimatePresence>
                {isOpen && menuContent}
              </AnimatePresence>,
              document.body
            )
          ) : null
        ) : (
          <AnimatePresence>
            {isOpen && menuContent}
          </AnimatePresence>
        )}
      </div>
      {error && <p className="mt-1 text-xs text-red-500 font-semibold pl-0.5">{error}</p>}
    </div>
  );
});

Select.displayName = 'Select';