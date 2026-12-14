type BadgeTone = 'green' | 'red' | 'neutral' | 'amber';

interface StatusBadgeProps {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}

const TONE_MAP: Record<BadgeTone, string> = {
  green: 'bg-[#39FF88]/10 text-[#39FF88] border-[#39FF88]/30',
  red: 'bg-[#FF1744]/10 text-[#FF1744] border-[#FF1744]/30',
  amber: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
  neutral: 'bg-[#181818] text-[#A0A0A0] border-[#242424]',
};

export function StatusBadge({ children, tone = 'neutral', className = '' }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-mono uppercase tracking-wide ${TONE_MAP[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
