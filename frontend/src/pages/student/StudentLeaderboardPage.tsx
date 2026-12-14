import { useEffect, useState } from 'react';
import { Flame, Trophy } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { EmptyState, PageHeader, SkeletonTable, StatusBadge } from '@/components/ui';
import type { LeaderboardEntry } from '@/types/database';

export function StudentLeaderboardPage() {
  const { user } = useAuth();
  const [rows, setRows] = useState<LeaderboardEntry[]>([]);
  const [mode, setMode] = useState<'overall' | 'weekly'>('overall');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.rpc('get_leaderboard_entries').then(({ data }) => {
      setRows((data as LeaderboardEntry[]) || []);
      setLoading(false);
    });
  }, []);

  const sorted = [...rows].sort((a, b) =>
    mode === 'weekly' ? b.weekly_points - a.weekly_points : b.total_points - a.total_points
  );

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="RANKINGS"
        title="Campus Leaderboard"
        description="Combined rankings across Coding Practice and Daily Brain Challenges."
        actions={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setMode('overall')}
              className={mode === 'overall' ? 'btn-primary' : 'btn-secondary'}
            >
              Overall Rankings
            </button>
            <button
              type="button"
              onClick={() => setMode('weekly')}
              className={mode === 'weekly' ? 'btn-primary' : 'btn-secondary'}
            >
              Weekly Rankings
            </button>
          </div>
        }
      />

      {loading ? (
        <SkeletonTable />
      ) : sorted.length === 0 ? (
        <EmptyState
          icon={Trophy}
          title="No leaderboard entries yet"
          description="Solve coding problems or daily puzzles to earn points and claim a rank."
        />
      ) : (
        <div className="glass-card rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0B0B0B] border-b border-[#242424] font-mono text-[#A0A0A0]">
              <tr>
                <th className="p-3.5">Rank</th>
                <th className="p-3.5">Student</th>
                <th className="p-3.5">Coding Solved</th>
                <th className="p-3.5">Puzzles Solved</th>
                <th className="p-3.5">Streak</th>
                <th className="p-3.5 text-right">{mode === 'weekly' ? 'Weekly Pts' : 'Total Pts'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A1A1A]">
              {sorted.map((r, idx) => {
                const isMe = r.user_id === user?.id;
                return (
                  <tr key={r.user_id} className={isMe ? 'bg-[#39FF88]/10' : 'hover:bg-[#141414]/60'}>
                    <td className="p-3.5 font-mono font-bold text-[#39FF88]">#{idx + 1}</td>
                    <td className="p-3.5 font-medium">
                      {r.full_name} {isMe && <StatusBadge tone="green">You</StatusBadge>}
                    </td>
                    <td className="p-3.5 font-mono">{r.problems_solved}</td>
                    <td className="p-3.5 font-mono">{r.puzzles_solved}</td>
                    <td className="p-3.5 font-mono">
                      <span className="inline-flex items-center gap-1 text-[#FF1744]">
                        <Flame className="h-3.5 w-3.5" /> {r.current_streak}d
                      </span>
                    </td>
                    <td className="p-3.5 text-right font-mono font-bold text-white">
                      {mode === 'weekly' ? r.weekly_points : r.total_points}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
