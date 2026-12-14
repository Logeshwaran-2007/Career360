import type { LucideIcon } from 'lucide-react';
import React from 'react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="glass-card rounded-2xl p-8 sm:p-10 text-center flex flex-col items-center justify-center space-y-3">
      <div className="h-12 w-12 rounded-2xl bg-[#0B0B0B] border border-[#242424] flex items-center justify-center text-[#A0A0A0]">
        <Icon className="h-5 w-5" />
      </div>
      <div className="space-y-1 max-w-md">
        <h3 className="text-sm font-display font-semibold text-white">{title}</h3>
        <p className="text-xs text-[#A0A0A0] leading-relaxed">{description}</p>
      </div>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}
