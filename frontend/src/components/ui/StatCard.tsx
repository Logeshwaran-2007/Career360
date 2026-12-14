import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon: LucideIcon;
  tone?: 'green' | 'red' | 'neutral';
  loading?: boolean;
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'neutral',
  loading = false,
}: StatCardProps) {
  const toneClasses =
    tone === 'green'
      ? 'text-[#39FF88] bg-[#39FF88]/10 border-[#39FF88]/30'
      : tone === 'red'
      ? 'text-[#FF1744] bg-[#FF1744]/10 border-[#FF1744]/30'
      : 'text-white bg-[#0B0B0B] border-[#242424]';

  if (loading) {
    return (
      <div className="glass-card rounded-2xl p-5 space-y-3 animate-pulse">
        <div className="h-4 w-24 rounded bg-[#1A1A1A]" />
        <div className="h-7 w-16 rounded bg-[#1A1A1A]" />
        <div className="h-3 w-32 rounded bg-[#1A1A1A]" />
      </div>
    );
  }

  return (
    <div className="glass-card rounded-2xl p-5 flex items-start justify-between gap-4">
      <div className="space-y-1.5 min-w-0">
        <p className="text-xs font-medium text-[#A0A0A0] truncate">{label}</p>
        <p className="text-2xl font-display font-bold tracking-tight text-white">{value}</p>
        {hint && <p className="text-xs text-[#A0A0A0] truncate">{hint}</p>}
      </div>
      <div className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 ${toneClasses}`}>
        <Icon className="h-5 w-5" />
      </div>
    </div>
  );
}
