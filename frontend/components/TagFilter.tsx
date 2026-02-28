// [Task: T-005] [Spec: §REQ-005-TAGS]
// TagFilter Component - Horizontal scrollable tag buttons for filtering tasks

'use client';
import React from 'react';
import { Tag, X } from 'lucide-react';

interface TagFilterProps {
  selectedTag: string | null;
  onTagSelect: (tag: string | null) => void;
  theme: 'dark' | 'light';
  availableTags?: string[];
}

// Common predefined tags
const COMMON_TAGS = [
  'Work',
  'Study',
  'Personal',
  'Finance',
  'Health',
  'Shopping',
  'Bills',
  'Investment',
  'Savings',
  'Emergency',
];

// Tag colors for visual distinction
const TAG_COLORS: Record<string, string> = {
  Work: 'bg-blue-500',
  Study: 'bg-purple-500',
  Personal: 'bg-green-500',
  Finance: 'bg-amber-500',
  Health: 'bg-red-500',
  Shopping: 'bg-pink-500',
  Bills: 'bg-orange-500',
  Investment: 'bg-indigo-500',
  Savings: 'bg-emerald-500',
  Emergency: 'bg-rose-500',
};

export default function TagFilter({ 
  selectedTag, 
  onTagSelect, 
  theme,
  availableTags = [] 
}: TagFilterProps) {
  // Combine common tags with any additional available tags from tasks
  const allTags = Array.from(new Set([...COMMON_TAGS, ...availableTags]));

  return (
    <div className="w-full">
      <div className="flex items-center gap-2 mb-2">
        <Tag className={`w-3.5 h-3.5 ${theme === 'dark' ? 'text-amber-400/60' : 'text-amber-500/60'}`} />
        <span className={`text-xs font-bold uppercase tracking-wider ${theme === 'dark' ? 'text-white/40' : 'text-gray-500'}`}>
          Filter by Tags
        </span>
      </div>
      
      {/* Horizontal scrollable tag list */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-amber-500/30 scrollbar-track-transparent">
        {/* All Tags button */}
        <button
          onClick={() => onTagSelect(null)}
          className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-all border ${
            selectedTag === null
              ? theme === 'dark'
                ? 'bg-amber-500 text-black border-amber-500'
                : 'bg-amber-500 text-white border-amber-500'
              : theme === 'dark'
                ? 'bg-white/5 text-white/60 border-amber-500/20 hover:border-amber-500/40 hover:text-white'
                : 'bg-gray-100 text-gray-600 border-amber-200 hover:border-amber-300 hover:text-gray-800'
          }`}
        >
          All Tags
        </button>

        {/* Individual tag buttons */}
        {allTags.map((tag) => {
          const isSelected = selectedTag === tag;
          const baseColor = TAG_COLORS[tag] || 'bg-gray-500';
          
          return (
            <button
              key={tag}
              onClick={() => onTagSelect(isSelected ? null : tag)}
              className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-all border flex items-center gap-1.5 ${
                isSelected
                  ? `${baseColor} text-white border-transparent shadow-lg shadow-${baseColor.replace('bg-', '')}/30`
                  : theme === 'dark'
                    ? 'bg-white/5 text-white/60 border-amber-500/20 hover:border-amber-500/40 hover:text-white'
                    : 'bg-gray-100 text-gray-600 border-amber-200 hover:border-amber-300 hover:text-gray-800'
              }`}
            >
              {isSelected && <X className="w-3 h-3" />}
              {tag}
            </button>
          );
        })}
      </div>
    </div>
  );
}
