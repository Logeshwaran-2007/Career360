import { useCallback, useEffect, useState } from 'react';
import { Code2, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { EmptyState, FilterBar, Modal, PageHeader, SkeletonTable, StatusBadge } from '@/components/ui';
import { ALL_CODING_LANGUAGES } from '@/lib/codingLanguages';
import type { CodingCategory, CodingProblemRow } from '@/types/database';

const CATS: CodingCategory[] = ['DSA', 'OOPS', 'DBMS', 'OS', 'CN', 'Languages'];

export function AdminCodingPage() {
  const { user } = useAuth();
  const [problems, setProblems] = useState<CodingProblemRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CodingCategory>('DSA');
  const [topic, setTopic] = useState('Arrays');
  const [difficulty, setDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Easy');
  const [description, setDescription] = useState('');
  const [sampleInput, setSampleInput] = useState('');
  const [sampleExpected, setSampleExpected] = useState('');
  const [isSql, setIsSql] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('coding_problems')
      .select('*')
      .order('subject_category')
      .order('created_at', { ascending: false });
    setProblems((data as CodingProblemRow[]) || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const slug = `${category.toLowerCase()}-${title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')}-${Date.now()}`;

    await supabase.from('coding_problems').insert({
      slug,
      title: title.trim(),
      subject_category: category,
      topic: topic.trim(),
      difficulty,
      description: description.trim(),
      examples: [{ input: sampleInput, output: sampleExpected }],
      test_cases: [{ input: sampleInput, expected: sampleExpected }],
      supported_languages: isSql ? ['sql'] : [...ALL_CODING_LANGUAGES],
      starter_code: isSql
        ? { sql: 'SELECT * FROM employees LIMIT 5;' }
        : { python: 'def solve():\n    pass', javascript: 'function solve() {\n}' },
      is_sql: isSql,
      is_published: true,
      created_by: user?.id || null,
    });
    setModalOpen(false);
    setTitle('');
    setDescription('');
    await loadAll();
  };

  const visible = problems.filter(
    (p) =>
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.subject_category.toLowerCase().includes(search.toLowerCase()) ||
      p.topic.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="CODING BANK"
        accent="violet"
        title="Coding Question Management"
        description={`Manage ${problems.length} coding and SQL problems across DSA, OOPS, DBMS, OS, CN, and Languages.`}
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className="btn-admin">
            <Plus className="h-4 w-4" /> Add Problem
          </button>
        }
      />

      <FilterBar search={search} onSearchChange={setSearch} placeholder="Search title, category, or topic..." />

      {loading ? (
        <SkeletonTable />
      ) : visible.length === 0 ? (
        <EmptyState icon={Code2} title="No problems match" description="Add coding questions above." />
      ) : (
        <div className="glass-card rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0B0B0B] border-b border-[#242424] font-mono text-[#A0A0A0]">
              <tr>
                <th className="p-3.5">Title</th>
                <th className="p-3.5">Category</th>
                <th className="p-3.5">Topic</th>
                <th className="p-3.5">Difficulty</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A1A1A]">
              {visible.map((p) => (
                <tr key={p.id} className="hover:bg-[#141414]/60">
                  <td className="p-3.5 font-medium">{p.title}</td>
                  <td className="p-3.5 font-mono text-[#39FF88]">{p.subject_category}</td>
                  <td className="p-3.5 text-[#A0A0A0]">{p.topic}</td>
                  <td className="p-3.5">
                    <StatusBadge tone={p.difficulty === 'Hard' ? 'red' : 'green'}>
                      {p.difficulty}
                    </StatusBadge>
                  </td>
                  <td className="p-3.5">
                    <StatusBadge tone={p.is_published ? 'green' : 'amber'}>
                      {p.is_published ? 'Published' : 'Hidden'}
                    </StatusBadge>
                  </td>
                  <td className="p-3.5 text-right space-x-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await supabase
                          .from('coding_problems')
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
                        await supabase.from('coding_problems').delete().eq('id', p.id);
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Coding Problem" maxWidthClass="max-w-xl">
        <form onSubmit={handleCreate} className="space-y-3">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Problem Title" className="input-field" required />
          <div className="grid grid-cols-3 gap-2">
            <select value={category} onChange={(e) => setCategory(e.target.value as CodingCategory)} className="input-field">
              {CATS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Topic" className="input-field" required />
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as 'Easy' | 'Medium' | 'Hard')} className="input-field">
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
          </div>
          <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Problem statement..." className="input-field" required />
          <div className="grid grid-cols-2 gap-2">
            <input value={sampleInput} onChange={(e) => setSampleInput(e.target.value)} placeholder="Sample Input" className="input-field" />
            <input value={sampleExpected} onChange={(e) => setSampleExpected(e.target.value)} placeholder="Expected Output" className="input-field" required />
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-white">
            <input type="checkbox" checked={isSql} onChange={(e) => setIsSql(e.target.checked)} className="accent-[#39FF88]" />
            Execute as DBMS SQL Sandbox Problem
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Create Problem</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
