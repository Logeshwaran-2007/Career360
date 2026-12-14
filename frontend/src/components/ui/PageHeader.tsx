import React from 'react';

interface PageHeaderProps {
  title: string;
  description?: string;
  tag?: string;
  actions?: React.ReactNode;
}

export function PageHeader({ title, description, tag, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-[#242424]">
      <div className="space-y-1">
        {tag && (
          <span className="inline-block text-[11px] font-mono uppercase tracking-widest text-[#39FF88]">
            {tag}
          </span>
        )}
        <h1 className="text-2xl font-display font-bold tracking-tight text-white">{title}</h1>
        {description && <p className="text-sm text-[#A0A0A0]">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}
