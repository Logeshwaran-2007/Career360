import { Cpu } from 'lucide-react';
import { Link } from 'react-router-dom';

interface BrandLogoProps {
  to?: string;
  size?: 'sm' | 'md' | 'lg';
  subtitle?: string;
}

export function BrandLogo({ to = '/', size = 'md', subtitle }: BrandLogoProps) {
  const iconBox =
    size === 'lg' ? 'h-11 w-11' : size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';
  const textSize =
    size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-base' : 'text-lg';

  const content = (
    <div className="inline-flex items-center gap-2.5 group">
      <div
        className={`${iconBox} relative rounded-xl bg-[#101010] border border-[#242424] group-hover:border-[#39FF88]/50 flex items-center justify-center transition shadow-glow-green`}
      >
        <Cpu className="h-4 w-4 text-[#39FF88] animate-pulse-subtle" />
        <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-[#FF1744]" />
      </div>
      <div>
        <div className={`${textSize} font-display font-bold tracking-tight text-white leading-none`}>
          CAREER<span className="text-[#39FF88]">360</span>
        </div>
        {subtitle && (
          <div className="text-[10px] font-mono uppercase tracking-widest text-[#A0A0A0] mt-0.5">
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );

  return to ? <Link to={to}>{content}</Link> : content;
}
