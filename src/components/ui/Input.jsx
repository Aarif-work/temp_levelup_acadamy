import { forwardRef, useRef, useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Calendar } from 'lucide-react';

const formatDateToUS = (val) => {
  if (!val) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
    const [y, m, d] = val.split('-');
    return `${m}/${d}/${y}`;
  }
  return val;
};

const parseUSToISO = (val) => {
  if (!val) return '';
  const parts = val.split(/[-/]/);
  if (parts.length === 3) {
    let [m, d, y] = parts;
    if (m.length === 1) m = '0' + m;
    if (d.length === 1) d = '0' + d;
    if (y.length === 2) y = '20' + y;
    if (y.length === 4 && m.length === 2 && d.length === 2) {
      const yearNum = parseInt(y, 10);
      const monthNum = parseInt(m, 10);
      const dayNum = parseInt(d, 10);
      if (monthNum >= 1 && monthNum <= 12 && dayNum >= 1 && dayNum <= 31 && yearNum > 1900) {
        return `${y}-${m}-${d}`;
      }
    }
  }
  return val;
};

const formatDateTimeToUS = (val) => {
  if (!val) return '';
  const clean = val.replace(' ', 'T');
  const parts = clean.split('T');
  if (parts.length === 2) {
    const [dateStr, timeStr] = parts;
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const [y, m, d] = dateStr.split('-');
      return `${m}-${d}-${y} ${timeStr.slice(0, 5)}`;
    }
  }
  return val;
};

const parseUSToISODateTime = (val) => {
  if (!val) return '';
  const trimmed = val.trim();
  const parts = trimmed.split(/\s+/);
  if (parts.length === 2) {
    const [datePart, timePart] = parts;
    const dateParts = datePart.split(/[-/]/);
    if (dateParts.length === 3) {
      let [m, d, y] = dateParts;
      if (m.length === 1) m = '0' + m;
      if (d.length === 1) d = '0' + d;
      if (y.length === 2) y = '20' + y;
      if (y.length === 4 && m.length === 2 && d.length === 2) {
        const yearNum = parseInt(y, 10);
        const monthNum = parseInt(m, 10);
        const dayNum = parseInt(d, 10);
        if (monthNum >= 1 && monthNum <= 12 && dayNum >= 1 && dayNum <= 31 && yearNum > 1900) {
          if (/^\d{1,2}:\d{2}$/.test(timePart)) {
            let [hours, minutes] = timePart.split(':');
            if (hours.length === 1) hours = '0' + hours;
            return `${y}-${m}-${d}T${hours}:${minutes}`;
          }
        }
      }
    }
  }
  return val;
};

const DateTimeInput = forwardRef(({
  label,
  error,
  inputClasses,
  ...props
}, ref) => {
  const pickerRef = useRef(null);
  const [displayVal, setDisplayVal] = useState('');

  useEffect(() => {
    setDisplayVal(formatDateTimeToUS(props.value || props.defaultValue || ''));
  }, [props.value, props.defaultValue]);

  const handleTextChange = (e) => {
    const txt = e.target.value;
    setDisplayVal(txt);
    const iso = parseUSToISODateTime(txt);
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(iso)) {
      if (props.onChange) {
        props.onChange({
          target: {
            name: props.name,
            value: iso,
          },
        });
      }
    }
  };

  const handlePickerChange = (e) => {
    const iso = e.target.value;
    setDisplayVal(formatDateTimeToUS(iso));
    if (props.onChange) {
      props.onChange({
        target: {
          name: props.name,
          value: iso,
        },
      });
    }
  };

  const triggerDatePicker = () => {
    if (pickerRef.current) {
      try {
        pickerRef.current.showPicker();
      } catch (err) {
        console.warn('Failed to call showPicker:', err);
      }
    }
  };

  const restProps = { ...props };
  delete restProps.value;
  delete restProps.defaultValue;
  delete restProps.onChange;
  delete restProps.variant;
  delete restProps.type;
  delete restProps.name;

  return (
    <motion.div className="w-full">
      {label && (
        <label
          htmlFor={props.id}
          className="block text-[12px] font-semibold text-slate-600 mb-1.5 tracking-tight"
        >
          {label} {props.required && <span className="text-red-500 ml-0.5 font-bold">*</span>}
        </label>
      )}
      <div className="relative">
        <div 
          onClick={triggerDatePicker}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer z-20"
        >
          <Calendar className="w-4 h-4" />
        </div>
        <input
          type="text"
          className={inputClasses}
          value={displayVal}
          onChange={handleTextChange}
          onClick={triggerDatePicker}
          placeholder="MM-DD-YYYY HH:MM"
          {...restProps}
        />
        <button
          type="button"
          onClick={triggerDatePicker}
          data-allow-fast-click="true"
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 z-20 cursor-pointer"
        >
          <Calendar className="w-4 h-4" />
        </button>
        <input
          ref={(el) => {
            pickerRef.current = el;
            if (typeof ref === 'function') ref(el);
            else if (ref) ref.current = el;
          }}
          type="datetime-local"
          name={props.name}
          min={props.min}
          max={props.max}
          value={props.value || props.defaultValue || ''}
          onChange={handlePickerChange}
          className="absolute right-0 top-0 bottom-0 opacity-0 cursor-pointer w-10 z-10"
        />
      </div>
      {error && (
        <motion.p
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-1 text-[12px] text-red-500 font-medium"
        >
          {error}
        </motion.p>
      )}
    </motion.div>
  );
});
DateTimeInput.displayName = 'DateTimeInput';

const DateInput = forwardRef(({
  label,
  error,
  inputClasses,
  ...props
}, ref) => {
  const pickerRef = useRef(null);
  const [displayVal, setDisplayVal] = useState('');

  useEffect(() => {
    setDisplayVal(formatDateToUS(props.value || props.defaultValue || ''));
  }, [props.value, props.defaultValue]);

  const handleTextChange = (e) => {
    const txt = e.target.value;
    setDisplayVal(txt);
    const iso = parseUSToISO(txt);
    if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
      if (props.onChange) {
        props.onChange({
          target: {
            name: props.name,
            value: iso,
          },
        });
      }
    }
  };

  const handlePickerChange = (e) => {
    const iso = e.target.value;
    setDisplayVal(formatDateToUS(iso));
    if (props.onChange) {
      props.onChange({
        target: {
          name: props.name,
          value: iso,
        },
      });
    }
  };



  const triggerDatePicker = () => {
    if (pickerRef.current) {
      try {
        pickerRef.current.showPicker();
      } catch (err) {
        console.warn('Failed to call showPicker:', err);
      }
    }
  };

  const restProps = { ...props };
  delete restProps.value;
  delete restProps.defaultValue;
  delete restProps.onChange;
  delete restProps.variant;
  delete restProps.type;
  delete restProps.name;

  return (
    <motion.div className="w-full">
      {label && (
        <label
          htmlFor={props.id}
          className="block text-[12px] font-semibold text-slate-600 mb-1.5 tracking-tight"
        >
          {label} {props.required && <span className="text-red-500 ml-0.5 font-bold">*</span>}
        </label>
      )}
      <div className="relative">
        <div 
          onClick={triggerDatePicker}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer z-20"
        >
          <Calendar className="w-4 h-4" />
        </div>
        <input
          type="text"
          className={inputClasses}
          value={displayVal}
          onChange={handleTextChange}
          onClick={triggerDatePicker}
          placeholder="MM/DD/YYYY"
          {...restProps}
        />
        <button
          type="button"
          onClick={triggerDatePicker}
          data-allow-fast-click="true"
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 z-20 cursor-pointer"
        >
          <Calendar className="w-4 h-4" />
        </button>
        <input
          ref={(el) => {
            pickerRef.current = el;
            if (typeof ref === 'function') ref(el);
            else if (ref) ref.current = el;
          }}
          type="date"
          name={props.name}
          min={props.min}
          max={props.max}
          value={props.value || props.defaultValue || ''}
          onChange={handlePickerChange}
          className="absolute right-0 top-0 bottom-0 opacity-0 cursor-pointer w-10 z-10"
        />
      </div>
      {error && (
        <motion.p
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-1 text-[12px] text-red-500 font-medium"
        >
          {error}
        </motion.p>
      )}
    </motion.div>
  );
});
DateInput.displayName = 'DateInput';

export const Input = forwardRef(({
  label,
  error,
  className = '',
  variant = 'default',
  icon: Icon,
  rightElement,
  ...props
}, ref) => {
  const isDateOrDateTime = props.type === 'date' || props.type === 'datetime-local';
  const inputClasses = `
    w-full ${Icon || isDateOrDateTime ? 'pl-10' : 'px-4'} ${rightElement || isDateOrDateTime ? 'pr-10' : 'pr-4'} py-2.5 rounded-xl border transition-all duration-200
    focus:outline-none focus:ring-2 focus:ring-[#1865F2]/15 focus:border-[#1865F2]/40
    hover:border-slate-300
    disabled:opacity-50 disabled:cursor-not-allowed
    text-sm text-slate-800 placeholder:text-slate-400
    ${error ? 'border-red-400 focus:border-red-500 focus:ring-red-500/15' : 'border-slate-200'}
    ${variant === 'filled' ? 'bg-slate-50 border-transparent' : 'bg-white'}
    shadow-[0_1px_2px_rgba(0,0,0,0.04)]
    ${className}
  `;

  if (props.type === 'date') {
    return (
      <DateInput
        ref={ref}
        label={label}
        error={error}
        inputClasses={inputClasses}
        variant={variant}
        {...props}
      />
    );
  }

  if (props.type === 'datetime-local') {
    return (
      <DateTimeInput
        ref={ref}
        label={label}
        error={error}
        inputClasses={inputClasses}
        variant={variant}
        {...props}
      />
    );
  }

  return (
    <motion.div className="w-full">
      {label && (
        <label
          htmlFor={props.id}
          className="block text-[12px] font-semibold text-slate-600 mb-1.5 tracking-tight"
        >
          {label} {props.required && <span className="text-red-500 ml-0.5 font-bold">*</span>}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
            <Icon className="w-4 h-4" />
          </div>
        )}
        <input
          ref={ref}
          className={inputClasses}
          {...props}
        />
        {rightElement && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center justify-center">
            {rightElement}
          </div>
        )}
      </div>
      {error && (
        <motion.p
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-1 text-[12px] text-red-500 font-medium"
        >
          {error}
        </motion.p>
      )}
    </motion.div>
  );
});

Input.displayName = 'Input';