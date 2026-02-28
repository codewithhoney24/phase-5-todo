// [Task: T-005] [Spec: §REQ-005-SORT]
// SortDropdown Component - Dropdown with multiple sort options for tasks

'use client';
import React, { useState, useRef, useEffect } from 'react';
import { ArrowUpDown, ArrowUpAZ, ArrowDownAZ, Calendar, Clock, TrendingUp, TrendingDown, Check, ChevronDown } from 'lucide-react';

interface SortOption {
  value: string;
  label: string;
  icon: React.ReactNode;
  by: string;
  order: 'asc' | 'desc';
}

interface SortDropdownProps {
  sortBy: string;
  sortOrder: 'asc' | 'desc';
  onSortChange: (by: string, order: 'asc' | 'desc') => void;
  theme: 'dark' | 'light';
}

const SORT_OPTIONS: SortOption[] = [
  {
    value: 'newest',
    label: 'Newest First',
    icon: <Clock className="w-4 h-4" />,
    by: 'created_at',
    order: 'desc',
  },
  {
    value: 'oldest',
    label: 'Oldest First',
    icon: <Clock className="w-4 h-4" />,
    by: 'created_at',
    order: 'asc',
  },
  {
    value: 'priority-high',
    label: 'Priority (High-Low)',
    icon: <TrendingDown className="w-4 h-4" />,
    by: 'priority',
    order: 'desc',
  },
  {
    value: 'priority-low',
    label: 'Priority (Low-High)',
    icon: <TrendingUp className="w-4 h-4" />,
    by: 'priority',
    order: 'asc',
  },
  {
    value: 'due-date-soon',
    label: 'Due Date (Soonest)',
    icon: <Calendar className="w-4 h-4" />,
    by: 'due_date',
    order: 'asc',
  },
  {
    value: 'due-date-latest',
    label: 'Due Date (Latest)',
    icon: <Calendar className="w-4 h-4" />,
    by: 'due_date',
    order: 'desc',
  },
  {
    value: 'title-az',
    label: 'Title (A-Z)',
    icon: <ArrowUpAZ className="w-4 h-4" />,
    by: 'title',
    order: 'asc',
  },
  {
    value: 'title-za',
    label: 'Title (Z-A)',
    icon: <ArrowDownAZ className="w-4 h-4" />,
    by: 'title',
    order: 'desc',
  },
];

export default function SortDropdown({ sortBy, sortOrder, onSortChange, theme }: SortDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Get current sort option label
  const currentOption = SORT_OPTIONS.find(
    opt => opt.by === sortBy && opt.order === sortOrder
  ) || SORT_OPTIONS[0];

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleSelect = (option: SortOption) => {
    onSortChange(option.by, option.order);
    setIsOpen(false);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <div className="flex items-center gap-2 mb-2">
        <ArrowUpDown className={`w-3.5 h-3.5 ${theme === 'dark' ? 'text-amber-400/60' : 'text-amber-500/60'}`} />
        <span className={`text-xs font-bold uppercase tracking-wider ${theme === 'dark' ? 'text-white/40' : 'text-gray-500'}`}>
          Sort By
        </span>
      </div>

      {/* Dropdown Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full sm:w-48 px-3 py-2.5 rounded-xl border text-sm font-semibold transition-all flex items-center justify-between ${
          theme === 'dark'
            ? 'bg-[#1a1a1a] border-amber-500/20 text-white hover:border-amber-500/40'
            : 'bg-white border-amber-200 text-gray-900 hover:border-amber-300'
        } ${isOpen ? (theme === 'dark' ? 'border-amber-500/40' : 'border-amber-400') : ''}`}
      >
        <span className="flex items-center gap-2 truncate">
          {currentOption.icon}
          {currentOption.label}
        </span>
        <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className={`absolute right-0 mt-2 w-56 rounded-xl border shadow-xl z-50 overflow-hidden ${
          theme === 'dark'
            ? 'bg-[#1a1a1a] border-amber-500/20'
            : 'bg-white border-amber-200'
        }`}>
          <div className="py-1 max-h-80 overflow-y-auto">
            {SORT_OPTIONS.map((option) => {
              const isSelected = option.by === sortBy && option.order === sortOrder;
              return (
                <button
                  key={option.value}
                  onClick={() => handleSelect(option)}
                  className={`w-full px-3 py-2.5 text-left text-sm transition-all flex items-center justify-between ${
                    isSelected
                      ? theme === 'dark'
                        ? 'bg-amber-500/20 text-amber-400'
                        : 'bg-amber-50 text-amber-700'
                      : theme === 'dark'
                        ? 'text-white/70 hover:bg-white/5 hover:text-white'
                        : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    {option.icon}
                    {option.label}
                  </span>
                  {isSelected && (
                    <Check className={`w-4 h-4 ${isSelected ? (theme === 'dark' ? 'text-amber-400' : 'text-amber-600') : ''}`} />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
