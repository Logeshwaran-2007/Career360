import { useCallback, useEffect, useState } from 'react';
import { Eye, EyeOff, Plus, Puzzle, Trash2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { EmptyState, FilterBar, Modal, PageHeader, SkeletonTable, StatusBadge } from '@/components/ui';

interface AdminPuzzleRow {
  id: string;
  title: string;
  category: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  question: string;
  options: string[];
  correct_answer: string;
  hint: string | null;
  explanation: string;
  points: number;
  scheduled_date: string | null;
  is_published: boolean;
}

const CATEGORIES = [
  'Logical reasoning',
  'Mathematical aptitude',
  'Programming puzzles',
  'Pattern recognition',
  'Database puzzles',
  'Output prediction',
  'Debugging challenges',
  'General technical knowledge',
];

export function AdminPuzzlesPage() {
  const { user } = useAuth();
  const [puzzles, setPuzzles] = useState<AdminPuzzleRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [difficulty, setDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium');
  const [question, setQuestion] = useState('');
  const [optionsStr, setOptionsStr] = useState('');
  const [correctAnswer, setCorrectAnswer] = useState('');
  const [hint, setHint] = useState('');
  const [explanation, setExplanation] = useState('');
  const [points, setPoints] = useState(15);
  const [scheduledDate, setScheduledDate] = useState(() => new Date().toISOString().slice(0, 10));

  const loadAll = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('daily_puzzles')
      .select('*')
      .order('scheduled_date', { ascending: false });
    setPuzzles((data as AdminPuzzleRow[]) || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const opts = optionsStr
      .split('|')
      .map((s) => s.trim())
      .filter(Boolean);
    await supabase.from('daily_puzzles').insert({
      title: title.trim(),
      category,
      difficulty,
      question: question.trim(),
      options: opts,
      correct_answer: correctAnswer.trim(),
      hint: hint.trim() || null,
      explanation: explanation.trim(),
      points,
      scheduled_date: scheduledDate || null,
      is_published: true,
      created_by: user?.id || null,
    });
    setModalOpen(false);
    setTitle('');
    setQuestion('');
    setOptionsStr('');
    setCorrectAnswer('');
    setExplanation('');
    await loadAll();
  };

  const visible = puzzles.filter(
    (p) =>
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="PUZZLE MANAGEMENT"
        title="Daily Puzzles & Scheduling"
        description="Create, schedule, publish, and manage Daily Brain Challenges."
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className="btn-primary">
            <Plus className="h-4 w-4" /> Create Puzzle
          </button>
        }
      />

      <FilterBar search={search} onSearchChange={setSearch} placeholder="Search puzzles by title or category..." />

      {loading ? (
        <SkeletonTable />
      ) : visible.length === 0 ? (
        <EmptyState icon={Puzzle} title="No puzzles found" description="Create and schedule puzzles above." />
      ) : (
        <div className="glass-card rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0B0B0B] border-b border-[#242424] font-mono text-[#A0A0A0]">
              <tr>
                <th className="p-3.5">Title</th>
                <th className="p-3.5">Category</th>
                <th className="p-3.5">Difficulty</th>
                <th className="p-3.5">Scheduled</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A1A1A]">
              {visible.map((p) => (
                <tr key={p.id} className="hover:bg-[#141414]/60">
                  <td className="p-3.5 font-medium">{p.title}</td>
                  <td className="p-3.5 text-[#A0A0A0]">{p.category}</td>
                  <td className="p-3.5">
                    <StatusBadge tone={p.difficulty === 'Hard' ? 'red' : 'green'}>
                      {p.difficulty} ({p.points} pts)
                    </StatusBadge>
                  </td>
                  <td className="p-3.5 font-mono">{p.scheduled_date || 'Unscheduled'}</td>
                  <td className="p-3.5">
                    <StatusBadge tone={p.is_published ? 'green' : 'amber'}>
                      {p.is_published ? 'Published' : 'Draft'}
                    </StatusBadge>
                  </td>
                  <td className="p-3.5 text-right space-x-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await supabase
                          .from('daily_puzzles')
                          .update({ is_published: !p.is_published })
                          .eq('id', p.id);
                        await loadAll();
                      }}
                      className="text-[#A0A0A0] hover:text-white"
                    >
                      {p.is_published ? <EyeOff className="h-4 w-4 inline" /> : <Eye className="h-4 w-4 inline" />}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await supabase.from('daily_puzzles').delete().eq('id', p.id);
                        await loadAll();
                      }}
                      className="text-[#FF1744]"
                    >
                      <Trash2 className="h-4 w-4 inline" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Daily Puzzle" maxWidthClass="max-w-xl">
        <form onSubmit={handleCreate} className="space-y-3">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Puzzle Title" className="input-field" required />
          <div className="grid grid-cols-3 gap-2">
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-field col-span-2">
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as 'Easy' | 'Medium' | 'Hard')} className="input-field">
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
          </div>
          <textarea rows={2} value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Question statement..." className="input-field" required />
          <input value={optionsStr} onChange={(e) => setOptionsStr(e.target.value)} placeholder="Options separated by | (leave blank for free-text answer)" className="input-field" />
          <div className="grid grid-cols-3 gap-2">
            <input value={correctAnswer} onChange={(e) => setCorrectAnswer(e.target.value)} placeholder="Exact Correct Answer" className="input-field col-span-2" required />
            <input type="number" min={5} value={points} onChange={(e) => setPoints(Number(e.target.value))} placeholder="Points" className="input-field" required />
          </div>
          <input type="date" value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} className="input-field" />
          <input value={hint} onChange={(e) => setHint(e.target.value)} placeholder="Hint (optional)" className="input-field" />
          <textarea rows={2} value={explanation} onChange={(e) => setExplanation(e.target.value)} placeholder="Post-submit explanation..." className="input-field" required />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Create & Publish</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
