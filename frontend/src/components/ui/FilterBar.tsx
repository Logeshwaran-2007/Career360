import { Search } from 'lucide-react';
import React from 'react';

interface FilterBarProps {
  search: string;
  onSearchChange: (val: string) => void;
  placeholder?: string;
  children?: React.ReactNode;
}

export function FilterBar({
  search,
  onSearchChange,
  placeholder = 'Search...',
  children,
}: FilterBarProps) {
  return (
    <div className="glass-card rounded-xl p-3 flex flex-col md:flex-row md:items-center gap-3">
      <div className="relative flex-1">
        <Search className="h-4 w-4 text-[#A0A0A0] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={placeholder}
          className="input-field pl-10"
        />
      </div>
      {children && <div className="flex flex-wrap items-center gap-2.5">{children}</div>}
    </div>
  );
}
