// [Task: T-005] [Spec: §REQ-005-SEARCH]
// SearchBar Component - Real-time search with debouncing for task management dashboard

'use client';
import React, { useState, useEffect, useRef } from 'react';
import { Search, X } from 'lucide-react';

interface SearchBarProps {
  onSearch: (query: string) => void;
  placeholder?: string;
  theme: 'dark' | 'light';
}

export default function SearchBar({ onSearch, placeholder = 'Search tasks...', theme }: SearchBarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const debounceTimeout = useRef<NodeJS.Timeout | null>(null);

  // Handle search input change with debouncing
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchQuery(value);

    // Clear existing timeout
    if (debounceTimeout.current) {
      clearTimeout(debounceTimeout.current);
    }

    // Set new timeout for debounced search (300ms)
    debounceTimeout.current = setTimeout(() => {
      onSearch(value);
    }, 300);
  };

  // Clear search
  const handleClear = () => {
    setSearchQuery('');
    onSearch('');
  };

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (debounceTimeout.current) {
        clearTimeout(debounceTimeout.current);
      }
    };
  }, []);

  return (
    <div className="relative w-full max-w-md">
      <div className={`relative flex items-center rounded-xl border transition-all ${
        theme === 'dark' 
          ? 'bg-[#1a1a1a] border-amber-500/20 focus-within:border-amber-500/40' 
          : 'bg-white border-amber-200 focus-within:border-amber-400'
      }`}>
        <Search className={`w-4 h-4 ml-3 ${theme === 'dark' ? 'text-amber-400/60' : 'text-amber-500/60'}`} />
        <input
          type="text"
          value={searchQuery}
          onChange={handleSearchChange}
          placeholder={placeholder}
          className={`w-full px-3 py-2.5 bg-transparent text-sm font-medium outline-none ${
            theme === 'dark' 
              ? 'text-white placeholder-white/30' 
              : 'text-gray-900 placeholder-gray-400'
          }`}
        />
        {searchQuery && (
          <button
            onClick={handleClear}
            className={`mr-2 p-1 rounded-full transition-all ${
              theme === 'dark' 
                ? 'hover:bg-amber-500/20 text-amber-400/60 hover:text-amber-300' 
                : 'hover:bg-amber-100 text-amber-500/60 hover:text-amber-700'
            }`}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
