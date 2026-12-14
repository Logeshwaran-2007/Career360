export function SkeletonCard({ rows = 3 }: { rows?: number }) {
  return (
    <div className="glass-card rounded-2xl p-5 space-y-3 animate-pulse">
      <div className="h-4 w-1/3 rounded bg-[#1B1B1B]" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-3.5 w-full rounded bg-[#151515]" />
      ))}
    </div>
  );
}

export function SkeletonTable({ rows = 5 }: { rows?: number }) {
  return (
    <div className="glass-card rounded-2xl overflow-hidden animate-pulse">
      <div className="h-10 bg-[#0B0B0B] border-b border-[#242424]" />
      <div className="divide-y divide-[#1A1A1A]">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="p-4 flex gap-4">
            <div className="h-3.5 w-1/4 rounded bg-[#181818]" />
            <div className="h-3.5 w-1/3 rounded bg-[#151515]" />
            <div className="h-3.5 w-1/5 rounded bg-[#181818] ml-auto" />
          </div>
        ))}
      </div>
    </div>
  );
}
