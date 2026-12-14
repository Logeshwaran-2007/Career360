import { useCallback, useEffect, useState } from 'react';
import { Award, CheckCircle2, Clock, Flame, Lightbulb, Puzzle, Send, Trophy, XCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { EmptyState, PageHeader, SkeletonCard, StatCard, StatusBadge } from '@/components/ui';
import type { AchievementRow, DailyPuzzleViewRow } from '@/types/database';

const PUZZLE_CATEGORIES = [
  'Logical reasoning',
  'Mathematical aptitude',
  'Programming puzzles',
  'Pattern recognition',
  'Database puzzles',
  'Output prediction',
  'Debugging challenges',
  'General technical knowledge',
];

export function StudentPuzzlesPage() {
  const { user } = useAuth();
  const [puzzles, setPuzzles] = useState<DailyPuzzleViewRow[]>([]);
  const [achievements, setAchievements] = useState<AchievementRow[]>([]);
  const [streak, setStreak] = useState(0);
  const [puzzlePoints, setPuzzlePoints] = useState(0);
  const [loading, setLoading] = useState(true);

  const [categoryFilter, setCategoryFilter] = useState('');
  const [activePuzzleId, setActivePuzzleId] = useState<string | null>(null);
  const [selectedAnswer, setSelectedAnswer] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitFeedback, setSubmitFeedback] = useState<{
    is_correct: boolean;
    points_awarded: number;
    already_attempted: boolean;
    explanation: string;
    correct_answer: string;
  } | null>(null);

  const loadAll = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    const [puzRes, lbRes, achRes] = await Promise.all([
      supabase.rpc('get_puzzles_for_user'),
      supabase.from('leaderboards').select('current_streak, puzzle_points').eq('user_id', user.id).maybeSingle(),
      supabase.from('achievements').select('*').eq('user_id', user.id).order('earned_at', { ascending: false }),
    ]);

    const list = (puzRes.data as DailyPuzzleViewRow[]) || [];
    setPuzzles(list);
    setStreak(lbRes.data?.current_streak ?? 0);
    setPuzzlePoints(lbRes.data?.puzzle_points ?? 0);
    setAchievements((achRes.data as AchievementRow[]) || []);

    if (list.length > 0 && !activePuzzleId) {
      setActivePuzzleId(list[0].id);
    }
    setLoading(false);
  }, [user?.id, activePuzzleId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const activePuzzle = puzzles.find((p) => p.id === activePuzzleId) || puzzles[0] || null;

  useEffect(() => {
    if (!activePuzzle || activePuzzle.attempted) return;
    setElapsedSec(0);
    const timer = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [activePuzzle?.id, activePuzzle?.attempted]);

  const selectPuzzle = (p: DailyPuzzleViewRow) => {
    setActivePuzzleId(p.id);
    setSelectedAnswer(p.submitted_answer || '');
    setShowHint(false);
    setSubmitFeedback(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePuzzle || !selectedAnswer.trim()) return;
    setSubmitting(true);
    const { data, error } = await supabase.rpc('submit_puzzle_attempt', {
      p_puzzle_id: activePuzzle.id,
      p_answer: selectedAnswer,
      p_time_taken_seconds: elapsedSec,
    });
    if (!error && data) {
      setSubmitFeedback(data);
      await loadAll();
    }
    setSubmitting(false);
  };

  const attemptedList = puzzles.filter((p) => p.attempted);
  const correctCount = attemptedList.filter((p) => p.is_correct).length;
  const accuracy = attemptedList.length > 0 ? Math.round((correctCount / attemptedList.length) * 100) : 0;

  const filteredPuzzles = puzzles.filter(
    (p) => !categoryFilter || p.category === categoryFilter
  );

  if (loading) return <SkeletonCard rows={6} />;

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="DAILY BRAIN CHALLENGE"
        title="Daily Puzzles & Streaks"
        description="Server-scored challenges across 8 categories. Each puzzle awards points once—no repeat farming."
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard label="Current Streak" value={`${streak} day(s)`} icon={Flame} tone="red" />
        <StatCard label="Puzzle Points" value={puzzlePoints} icon={Trophy} tone="green" />
        <StatCard label="Solved" value={`${correctCount}/${puzzles.length}`} icon={Puzzle} tone="green" />
        <StatCard label="Accuracy" value={`${accuracy}%`} icon={Award} tone="neutral" />
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setCategoryFilter('')}
          className={!categoryFilter ? 'btn-primary py-1.5 px-3 text-xs' : 'btn-secondary py-1.5 px-3 text-xs'}
        >
          All ({puzzles.length})
        </button>
        {PUZZLE_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={
              categoryFilter === cat
                ? 'btn-primary py-1.5 px-3 text-xs'
                : 'btn-secondary py-1.5 px-3 text-xs'
            }
          >
            {cat}
          </button>
        ))}
      </div>

      {puzzles.length === 0 ? (
        <EmptyState
          icon={Puzzle}
          title="No published puzzles yet"
          description="Administrators can create and schedule daily puzzles from the Admin Panel."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Active Puzzle Workspace */}
          <div className="lg:col-span-8 glass-card glow-border-green rounded-2xl p-6 space-y-5">
            {activePuzzle && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#242424] pb-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge tone="green">{activePuzzle.category}</StatusBadge>
                    <StatusBadge
                      tone={
                        activePuzzle.difficulty === 'Hard'
                          ? 'red'
                          : activePuzzle.difficulty === 'Medium'
                          ? 'amber'
                          : 'green'
                      }
                    >
                      {activePuzzle.difficulty} • {activePuzzle.points} pts
                    </StatusBadge>
                    {activePuzzle.scheduled_date && (
                      <StatusBadge tone="neutral">{activePuzzle.scheduled_date}</StatusBadge>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-mono text-[#A0A0A0]">
                    <Clock className="h-3.5 w-3.5 text-[#39FF88]" />
                    {activePuzzle.attempted
                      ? `${activePuzzle.time_taken_seconds ?? 0}s`
                      : `${elapsedSec}s`}
                  </div>
                </div>

                <div className="space-y-2">
                  <h2 className="text-xl font-display font-bold">{activePuzzle.title}</h2>
                  <p className="text-sm text-[#FFFFFF] leading-relaxed">{activePuzzle.question}</p>
                </div>

                {activePuzzle.hint && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setShowHint((v) => !v)}
                      className="btn-secondary py-1.5 px-3 text-xs"
                    >
                      <Lightbulb className="h-3.5 w-3.5 text-amber-300" />
                      {showHint ? 'Hide Hint' : 'Show Hint'}
                    </button>
                    {showHint && (
                      <p className="mt-2 p-3 rounded-xl bg-[#0B0B0B] border border-[#242424] text-xs text-amber-200">
                        {activePuzzle.hint}
                      </p>
                    )}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-3">
                  {Array.isArray(activePuzzle.options) && activePuzzle.options.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {activePuzzle.options.map((opt) => {
                        const chosen = (activePuzzle.attempted ? activePuzzle.submitted_answer : selectedAnswer) === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={activePuzzle.attempted}
                            onClick={() => setSelectedAnswer(opt)}
                            className={`p-3.5 rounded-xl border text-left text-xs transition ${
                              chosen
                                ? 'bg-[#39FF88]/15 border-[#39FF88] text-white'
                                : 'bg-[#0B0B0B] border-[#242424] text-[#A0A0A0] hover:text-white'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <input
                      value={activePuzzle.attempted ? activePuzzle.submitted_answer || '' : selectedAnswer}
                      disabled={activePuzzle.attempted}
                      onChange={(e) => setSelectedAnswer(e.target.value)}
                      placeholder="Type your answer..."
                      className="input-field"
                    />
                  )}

                  {!activePuzzle.attempted && (
                    <button
                      type="submit"
                      disabled={submitting || !selectedAnswer.trim()}
                      className="btn-primary"
                    >
                      <Send className="h-4 w-4" /> {submitting ? 'Scoring...' : 'Submit Answer'}
                    </button>
                  )}
                </form>

                {(activePuzzle.attempted || submitFeedback) && (
                  <div
                    className={`rounded-xl p-4 border space-y-2 text-xs ${
                      (submitFeedback?.is_correct ?? activePuzzle.is_correct)
                        ? 'bg-[#39FF88]/10 border-[#39FF88]/40'
                        : 'bg-[#FF1744]/10 border-[#FF1744]/40'
                    }`}
                  >
                    <div className="flex items-center justify-between font-semibold">
                      <span className="flex items-center gap-1.5">
                        {(submitFeedback?.is_correct ?? activePuzzle.is_correct) ? (
                          <>
                            <CheckCircle2 className="h-4 w-4 text-[#39FF88]" /> Correct Answer!
                          </>
                        ) : (
                          <>
                            <XCircle className="h-4 w-4 text-[#FF1744]" /> Incorrect
                          </>
                        )}
                      </span>
                      <span className="font-mono text-[#39FF88]">
                        +{submitFeedback?.points_awarded ?? activePuzzle.points_awarded ?? 0} pts
                      </span>
                    </div>
                    <p className="text-white">
                      Correct Answer:{' '}
                      <strong className="text-[#39FF88]">
                        {submitFeedback?.correct_answer ?? activePuzzle.correct_answer}
                      </strong>
                    </p>
                    <p className="text-[#A0A0A0] leading-relaxed">
                      {submitFeedback?.explanation ?? activePuzzle.explanation}
                    </p>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Right Column: Puzzle Archive + Badges */}
          <div className="lg:col-span-4 space-y-4">
            <div className="glass-card rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-display font-semibold">Achievement Badges ({achievements.length})</h3>
              {achievements.length === 0 ? (
                <p className="text-xs text-[#A0A0A0]">Solve puzzles to unlock achievement badges.</p>
              ) : (
                <div className="space-y-2">
                  {achievements.map((a) => (
                    <div key={a.id} className="p-2.5 rounded-xl bg-[#0B0B0B] border border-[#39FF88]/30 text-xs">
                      <p className="font-semibold text-[#39FF88]">{a.title}</p>
                      <p className="text-[#A0A0A0] text-[11px]">{a.description}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="glass-card rounded-2xl p-5 space-y-3 max-h-[420px] overflow-y-auto">
              <h3 className="text-sm font-display font-semibold">Challenge Queue ({filteredPuzzles.length})</h3>
              <div className="space-y-2">
                {filteredPuzzles.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => selectPuzzle(p)}
                    className={`w-full p-3 rounded-xl border text-left text-xs transition flex items-center justify-between gap-2 ${
                      activePuzzle?.id === p.id
                        ? 'bg-[#39FF88]/10 border-[#39FF88]'
                        : 'bg-[#0B0B0B] border-[#242424] hover:border-white/20'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-white truncate">{p.title}</p>
                      <p className="text-[11px] text-[#A0A0A0]">
                        {p.category} • {p.points} pts
                      </p>
                    </div>
                    {p.attempted && (
                      <StatusBadge tone={p.is_correct ? 'green' : 'red'}>
                        {p.is_correct ? 'Solved' : 'Tried'}
                      </StatusBadge>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
