import React from 'react';

interface PageHeaderProps {
  title: string;
  description?: string;
  tag?: string;
  accent?: 'green' | 'blue' | 'violet' | 'amber';
  actions?: React.ReactNode;
}

const ACCENT_MAP: Record<NonNullable<PageHeaderProps['accent']>, string> = {
  green: 'text-[#39FF88]',
  blue: 'text-sky-400',
  violet: 'text-violet-400',
  amber: 'text-amber-400',
};

export function PageHeader({
  title,
  description,
  tag,
  accent = 'green',
  actions,
}: PageHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-[#242424]">
      <div className="space-y-1">
        {tag && (
          <span className={`inline-block text-[11px] font-mono uppercase tracking-widest ${ACCENT_MAP[accent]}`}>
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
