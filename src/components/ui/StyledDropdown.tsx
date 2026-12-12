'use client';

import { useEffect, useRef, useState } from 'react';

export interface StyledDropdownOption<T extends string> {
  value: T;
  label: string;
}

interface StyledDropdownProps<T extends string> {
  value: T;
  options: StyledDropdownOption<T>[];
  onChange: (value: T) => void;
  prefix?: string;
  iconClass?: string;
  ariaLabel: string;
  align?: 'left' | 'right';
  className?: string;
}

/** Accessible custom dropdown trigger + elevated popover listbox for civic filters and sorting. */
export default function StyledDropdown<T extends string>({
  value,
  options,
  onChange,
  prefix,
  iconClass,
  ariaLabel,
  align = 'left',
  className = '',
}: StyledDropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function handleMouseDown(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const selectedOption = options.find((opt) => opt.value === value) ?? options[0];

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex items-center justify-between gap-2 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 hover:border-primary/40 dark:hover:border-blue-400/50 hover:bg-slate-50/70 dark:hover:bg-slate-800 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold text-site-text shadow-sm transition-all cursor-pointer ${
          open ? 'border-primary/50 ring-2 ring-primary/15' : ''
        }`}
      >
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          {iconClass && <i className={`bi ${iconClass} text-primary/80 dark:text-blue-400 text-xs`} />}
          {prefix && <span className="text-gray-500 dark:text-slate-400 font-medium">{prefix}</span>}
          <span>{selectedOption?.label}</span>
        </span>
        <i
          className={`bi bi-chevron-down text-[11px] text-gray-500 dark:text-slate-400 transition-transform duration-150 ${
            open ? 'rotate-180 text-primary dark:text-blue-400' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={ariaLabel}
          className={`absolute top-full mt-1.5 min-w-[210px] z-40 rounded-2xl bg-white/[0.98] dark:bg-slate-900/[0.98] backdrop-blur-md border border-gray-200/80 dark:border-slate-700/80 shadow-xl p-1.5 space-y-0.5 ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left text-xs sm:text-sm transition-colors ${
                  isSelected
                    ? 'bg-primary/10 dark:bg-blue-500/20 text-primary dark:text-blue-300 font-semibold'
                    : 'text-site-text hover:bg-slate-100/80 dark:hover:bg-slate-800 font-medium'
                }`}
              >
                <span>{opt.label}</span>
                {isSelected && <i className="bi bi-check2 text-sm text-primary dark:text-blue-300 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
