import { useEffect, useState } from 'react';
import { CheckCircle2, MessageSquare, Save } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { PageHeader, StatusBadge } from '@/components/ui';
import type { InterviewPrepState } from '@/types/database';

const PREP_TRACKS = [
  {
    category: 'DSA & Problem Solving',
    items: [
      { id: 'dsa-arrays', title: 'Sliding Window, Two Pointers & Prefix Sums', hint: 'Practice subarray & string window problems' },
      { id: 'dsa-trees', title: 'Binary Trees, BST & LCA Traversals', hint: 'BFS, DFS, iterative inorder & height-balanced trees' },
      { id: 'dsa-graphs', title: 'Graphs: BFS, DFS, Topological Sort & Dijkstra', hint: 'Shortest path & cycle detection' },
      { id: 'dsa-dp', title: 'Dynamic Programming: Knapsack, LIS & Grid DP', hint: 'State transition + memoization to tabulation' },
    ],
  },
  {
    category: 'Core CS (DBMS, OS, CN)',
    items: [
      { id: 'cs-sql', title: 'SQL Joins, Window Functions & Query Optimization', hint: 'Practice indexes, B+ trees, and ACID properties' },
      { id: 'cs-os', title: 'Processes vs Threads, Deadlocks & Virtual Memory', hint: 'Paging, scheduling algorithms, mutex/semaphores' },
      { id: 'cs-cn', title: 'HTTP/HTTPS, TCP 3-Way Handshake, DNS & TLS', hint: 'Latency, REST statelessness & status codes' },
    ],
  },
  {
    category: 'System Design & Behavioral (STAR)',
    items: [
      { id: 'sd-url', title: 'Design Scalable URL Shortener / Rate Limiter', hint: 'Hashing, Redis cache, DB sharding, TTL' },
      { id: 'bh-star', title: 'Prepare 3 STAR Stories (Ownership, Conflict, Failure)', hint: 'Situation, Task, Action, Quantified Result' },
      { id: 'bh-proj', title: '2-Minute Deep Dive on Flagship Project Architecture', hint: 'Trade-offs, security, and scaling bottlenecks' },
    ],
  },
];

export function StudentInterviewPrepPage() {
  const { user, studentProfile, refreshProfile } = useAuth();
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    const prep = (studentProfile?.interview_prep || {}) as InterviewPrepState;
    setCompletedIds(prep.completedIds || []);
    setNotes(prep.notes || {});
  }, [studentProfile]);

  const totalItems = PREP_TRACKS.reduce((acc, t) => acc + t.items.length, 0);
  const pct = Math.round((completedIds.length / totalItems) * 100);

  const toggleItem = (id: string) => {
    setCompletedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSave = async () => {
    if (!user?.id) return;
    setSaving(true);
    setSavedMsg(null);
    const { error } = await supabase
      .from('student_profiles')
      .update({ interview_prep: { completedIds, notes } })
      .eq('user_id', user.id);

    if (!error) {
      await refreshProfile();
      setSavedMsg('Interview preparation progress saved.');
    }
    setSaving(false);
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="INTERVIEW PREP"
        title="Interview Preparation Hub"
        description="Check off core technical topics and record personal STAR & architecture revision notes."
        actions={
          <div className="flex items-center gap-3">
            <StatusBadge tone={pct >= 70 ? 'green' : 'amber'}>
              {completedIds.length}/{totalItems} ({pct}%)
            </StatusBadge>
            <button type="button" onClick={() => void handleSave()} disabled={saving} className="btn-primary">
              <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Progress'}
            </button>
          </div>
        }
      />

      {savedMsg && (
        <div className="rounded-xl p-3 bg-[#39FF88]/10 border border-[#39FF88]/40 text-xs text-[#39FF88]">
          {savedMsg}
        </div>
      )}

      <div className="space-y-6">
        {PREP_TRACKS.map((track) => (
          <div key={track.category} className="glass-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-[#39FF88]" />
              <h2 className="text-base font-display font-semibold">{track.category}</h2>
            </div>

            <div className="space-y-3">
              {track.items.map((item) => {
                const done = completedIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border p-4 space-y-2 transition ${
                      done ? 'bg-[#39FF88]/5 border-[#39FF88]/30' : 'bg-[#0B0B0B] border-[#242424]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <label className="flex items-start gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={done}
                          onChange={() => toggleItem(item.id)}
                          className="mt-1 accent-[#39FF88]"
                        />
                        <div>
                          <p className="text-sm font-medium text-white">{item.title}</p>
                          <p className="text-xs text-[#A0A0A0]">{item.hint}</p>
                        </div>
                      </label>
                      {done && (
                        <StatusBadge tone="green">
                          <CheckCircle2 className="h-3 w-3" /> Ready
                        </StatusBadge>
                      )}
                    </div>

                    <textarea
                      rows={2}
                      value={notes[item.id] || ''}
                      onChange={(e) => setNotes({ ...notes, [item.id]: e.target.value })}
                      placeholder="Write your revision notes, key patterns, or STAR bullet points..."
                      className="input-field text-xs"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
